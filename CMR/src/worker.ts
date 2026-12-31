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

async function insertMessage(env: Env, payload: unknown): Promise<{ conversation_id: string } | null> {
  const supabaseUrl = env.SUPABASE_URL;
  const serviceKey = env.SUPABASE_SERVICE_KEY;
  const conversationId = payload?.conversation_id || payload?.message?.conversation_id || 'conv-auto';

  try {
    await fetch(`${supabaseUrl}/rest/v1/cmr_messages`, {
      method: 'POST',
      headers: {
        'apikey': serviceKey,
        'Authorization': `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal',
      },
      body: JSON.stringify({
        company_id: env.COMPANY_ID,
        conversation_id: conversationId,
        direction: 'inbound',
        sender_type: 'contact',
        content: payload?.text || payload?.message?.text || JSON.stringify(payload),
        content_type: 'text',
        external_id: payload?.message_id || payload?.message?.message_id || null,
      }),
    });
    return { conversation_id: conversationId };
  } catch (e) {
    console.error('[CMR Webhook] Insert failed:', e);
    return null;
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
