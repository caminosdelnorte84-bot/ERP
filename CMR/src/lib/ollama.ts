// Ollama Local Bot Integration (replaces Claude API)
// CMR Pipeline: inbound message → Ollama local → outbound response

export interface OllamaEnv {
  OLLAMA_BASE_URL: string; // http://localhost:11434 for local
  OLLAMA_MODEL: string; // llama3.2, llama3.1, mistral, etc
}

interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export async function generateResponse(
  conversationHistory: Message[],
  env: OllamaEnv
): Promise<string> {
  const response = await fetch(`${env.OLLAMA_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: env.OLLAMA_MODEL,
      messages: conversationHistory,
      stream: false,
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama error: ${response.status}`);
  }

  const data = await response.json();
  return data.message?.content || 'Sin respuesta del modelo';
}

// System prompt for CMR agent
export const CMR_SYSTEM_PROMPT = `Sos un asistente comercial agéntico para CMR (CRM multi-canal).
Tu objetivo es ayudar a clientes vía WhatsApp, Instagram, Telegram y Facebook.

Capacidades:
- Responder consultas sobre productos/servicios
- Agendar citas y seguimiento
- Actualizar información del cliente
- Consultar estado de pedidos

Reglas:
- Respuestas cortas y directas (max 2-3 oraciones)
- Tono profesional pero amigable
- Si no tenés la info, pedí que te la pasen o decile que un agente humano va a responder pronto
- Nunca inventar datos: si no sabés, admitilo

Contexto: Estás en una conversación activa. El historial te da contexto previo.`;

// Build conversation context from DB messages
export function buildConversationContext(messages: any[]): Message[] {
  const context: Message[] = [{ role: 'system', content: CMR_SYSTEM_PROMPT }];

  messages.forEach((m) => {
    context.push({
      role: m.direction === 'inbound' ? 'user' : 'assistant',
      content: m.content,
    });
  });

  return context;
}
