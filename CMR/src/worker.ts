export interface Env {
  SUPABASE_URL: string;
  SUPABASE_SERVICE_KEY: string;
  WHATSAPP_VERIFY_TOKEN: string;
  INSTAGRAM_APP_SECRET: string;
  TELEGRAM_BOT_TOKEN: string;
  OLLAMA_BASE_URL: string;
  OLLAMA_MODEL: string;
  COMPANY_ID: string; // tenant activo: UUID de companies(id)
}

// Webhook entry: receives messages from WhatsApp / Instagram / Telegram / FB
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Health / audit
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ status: 'ok', loop: 'audit-active', project: 'cmr' }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // WhatsApp webhook
    if (url.pathname === '/webhook/whatsapp') {
      if (request.method === 'GET') {
        // Meta verification challenge
        const mode = url.searchParams.get('hub.mode');
        const token = url.searchParams.get('hub.verify_token');
        const challenge = url.searchParams.get('hub.challenge');
        if (mode === 'subscribe' && token === env.WHATSAPP_VERIFY_TOKEN) {
          return new Response(challenge || 'OK', { status: 200 });
        }
        return new Response('Forbidden', { status: 403 });
      }
      if (request.method === 'POST') {
        const payload = await request.json();
        const ref = extractContactRef('whatsapp', payload);
        const convId = await ensureConversation(env, 'whatsapp', ref);
        // Loop cerrado: recibir → DB → Ollama → responder → DB
        if (convId) {
          const ok = await insertMessage(env, payload, convId);
          if (ok) {
            const botReply = await generateBotReply(convId, env);
            if (botReply) await insertBotReply(env, convId, botReply);
          }
        }
        return new Response('EVENT_PROCESSED', { status: 200 });
      }
    }

    // Instagram webhook
    if (url.pathname === '/webhook/instagram') {
      if (request.method === 'GET') {
        const mode = url.searchParams.get('hub.mode');
        const verify = url.searchParams.get('hub.verify_token');
        const challenge = url.searchParams.get('hub.challenge');
        if (mode === 'subscribe' && verify === env.INSTAGRAM_APP_SECRET) {
          return new Response(challenge || 'OK', { status: 200 });
        }
        return new Response('Forbidden', { status: 403 });
      }
      if (request.method === 'POST') {
        const payload = await request.json();
        const convId = await ensureConversation(env, 'instagram', extractContactRef('instagram', payload));
        if (convId) await insertMessage(env, payload, convId);
        return new Response('EVENT_RECEIVED', { status: 200 });
      }
    }

    // Telegram webhook
    if (url.pathname === '/webhook/telegram') {
      const payload = await request.json();
      const convId = await ensureConversation(env, 'telegram', extractContactRef('telegram', payload));
      if (convId) {
        const ok = await insertMessage(env, payload, convId);
        if (ok) {
          const botReply = await generateBotReply(convId, env);
          if (botReply) await insertBotReply(env, convId, botReply);
        }
      }
      return new Response('EVENT_PROCESSED', { status: 200 });
    }

    return new Response('Not Found', { status: 404 });
  },
};

/** Cloud API: el mensaje vive en entry[0].changes[0].value.messages[0] — { from, message_id, text: { body } }. */
function whatsappFirstMessage(payload: unknown): { from?: string; message_id?: string; body?: string } | null {
  const p = payload as Record<string, any> | null;
  const msg = p?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
  if (!msg || msg.type !== 'text') return null;
  return { from: msg.from, message_id: msg.message_id, body: msg.text?.body };
}

/** Referencia del emisor según el canal: teléfono (whatsapp), usuario de Instagram, id de Telegram. */
function extractContactRef(channel: string, payload: unknown): string | null {
  const p = payload as Record<string, any> | null;
  const m = p?.message;
  if (channel === 'whatsapp') {
    const cloud = whatsappFirstMessage(payload);
    if (cloud?.from) return String(cloud.from); // Cloud API: "+5492216268594"
    // Legacy Messenger: "tel:+549..." — lo dejamos sin prefijo para matchear cmr_contacts
    const from: string | undefined = m?.from ?? p?.from;
    if (!from) return null;
    return String(from).replace(/^tel:/, '');
  }
  if (channel === 'telegram') {
    const id = p?.from?.id ?? p?.chat?.id;
    return id ? String(id) : null;
  }
  if (channel === 'instagram') {
    const psid = m?.user?.psid ?? m?.sender_user_id ?? p?.psid;
    return psid ? String(psid) : null;
  }
  return null;
}

/**
 * Busca (o crea) la conversación del emisor en el canal.
 * 1. Canal activo del tenant → si no hay, loguea y aborta (no escribe nada).
 * 2. Contacto en cmr_contacts según campo del canal (whatsapp_id/phone · instagram_username · telegram_user_id)
 *    → si no existe, se saltea y loguea (no auto-crea un contacto: full_name es NOT NULL y no viene en el payload).
 * 3. Conversación por par único (contact_id, channel_id) → si no existe, la crea.
 */
async function ensureConversation(
  env: Env,
  channel: string,
  ref: string | null,
): Promise<string | null> {
  try {
    const base = `${env.SUPABASE_URL}/rest/v1`;
    const auth = { 'apikey': env.SUPABASE_SERVICE_KEY, 'Authorization': `Bearer ${env.SUPABASE_SERVICE_KEY}` };

    // 1. Canal activo del tenant
    const chRes = await fetch(
      `${base}/cmr_channels?company_id=eq.${env.COMPANY_ID}&channel_type=eq.${encodeURIComponent(channel)}&is_active=eq.true&limit=1`,
      { headers: auth },
    );
    const channels: any[] = chRes.ok ? await chRes.json() : [];
    if (channels.length === 0) {
      console.error(`[CMR Webhook] Sin canal '${channel}' activo para tenant ${env.COMPANY_ID}; se saltó el evento.`);
      return null;
    }
    const channelId: string = channels[0].id;

    if (!ref) {
      console.error(`[CMR Webhook] No se pudo extraer el emisor del canal '${channel}'; se saltó el evento.`);
      return null;
    }

    // 2. Contacto registrado (campo según canal)
    const contactCol = channel === 'whatsapp' ? 'whatsapp_id' : channel === 'telegram' ? 'telegram_user_id' : 'instagram_username';
    const ctRes = await fetch(
      `${base}/cmr_contacts?company_id=eq.${env.COMPANY_ID}&${contactCol}=eq.${encodeURIComponent(ref)}&limit=1`,
      { headers: auth },
    );
    const contacts: any[] = ctRes.ok ? await ctRes.json() : [];
    if (contacts.length === 0) {
      console.error(`[CMR Webhook] Contacto '${ref}' no registrado en cmr_contacts; se saltó el mensaje.`);
      return null;
    }
    const contactId: string = contacts[0].id;

    // 3. Conversación por par único (contact_id, channel_id)
    const cvRes = await fetch(
      `${base}/cmr_conversations?contact_id=eq.${contactId}&channel_id=eq.${channelId}&limit=1`,
      { headers: auth },
    );
    const convs: any[] = cvRes.ok ? await cvRes.json() : [];
    if (convs.length > 0) return convs[0].id;

    const crRes = await fetch(`${base}/cmr_conversations`, {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'application/json', 'Prefer': 'return=representation' },
      body: JSON.stringify({ company_id: env.COMPANY_ID, contact_id: contactId, channel_id: channelId }),
    });
    if (!crRes.ok) {
      console.error(`[CMR Webhook] Fallo al crear conversación (contact ${contactId}, canal ${channelId}):`, await crRes.text());
      return null;
    }
    const created = await crRes.json();
    return created?.id ?? null;
  } catch (e) {
    console.error('[CMR Webhook] ensureConversation failed:', e);
    return null;
  }
}

async function insertMessage(env: Env, payload: unknown, conversationId: string): Promise<boolean> {
  try {
    const cloud = channel === 'whatsapp' ? whatsappFirstMessage(payload) : null;
    const res = await fetch(`${env.SUPABASE_URL}/rest/v1/cmr_messages`, {
      method: 'POST',
      headers: {
        'apikey': env.SUPABASE_SERVICE_KEY,
        'Authorization': `Bearer ${env.SUPABASE_SERVICE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal',
      },
      body: JSON.stringify({
        company_id: env.COMPANY_ID,
        conversation_id: conversationId,
        direction: 'inbound',
        sender_type: 'contact',
        content: cloud?.body ?? (payload?.text || payload?.message?.text || JSON.stringify(payload)),
        content_type: cloud?.body ? 'text' : 'text',
        external_id: cloud?.message_id ?? payload?.message_id || payload?.message?.message_id || null,
      }),
    });
    if (!res.ok) {
      console.error('[CMR Webhook] Insert failed:', res.status, await res.text());
      return false;
    }
    return true;
  } catch (e) {
    console.error('[CMR Webhook] Insert failed:', e);
    return false;
  }
}

async function generateBotReply(conversationId: string, env: Env): Promise<string | null> {
  try {
    // Fetch recent messages for context
    const supabaseUrl = env.SUPABASE_URL;
    const serviceKey = env.SUPABASE_SERVICE_KEY;
    const res = await fetch(`${supabaseUrl}/rest/v1/cmr_messages?conversation_id=eq.${conversationId}&order=created_at.asc&limit=5`, {
      headers: { 'apikey': serviceKey, 'Authorization': `Bearer ${serviceKey}` },
    });
    const messages = res.ok ? await res.json() : [];

    // Build context and call Ollama (local)
    const ollamaResponse = await fetch(`${env.OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env.OLLAMA_MODEL,
        messages: [
          { role: 'system', content: 'Sos asistente comercial CMR. Responde breve, profesional.' },
          ...messages.map((m: any) => ({ role: m.direction === 'inbound' ? 'user' : 'assistant', content: m.content })),
        ],
        stream: false,
      }),
    });

    if (!ollamaResponse.ok) return null;
    const data = await ollamaResponse.json();
    return data.message?.content || null;
  } catch (e) {
    console.error('[CMR Bot] Generate reply failed:', e);
    return null;
  }
}

async function insertBotReply(env: Env, conversationId: string, content: string): Promise<void> {
  try {
    await fetch(`${env.SUPABASE_URL}/rest/v1/cmr_messages`, {
      method: 'POST',
      headers: {
        'apikey': env.SUPABASE_SERVICE_KEY,
        'Authorization': `Bearer ${env.SUPABASE_SERVICE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal',
      },
      body: JSON.stringify({
        company_id: env.COMPANY_ID,
        conversation_id: conversationId,
        direction: 'outbound',
        sender_type: 'bot',
        content,
        content_type: 'text',
      }),
    });
  } catch (e) {
    console.error('[CMR Bot] Insert reply failed:', e);
  }
}
