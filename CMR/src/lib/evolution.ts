// Evolution API / Baileys Wrapper (Self-hosted, gratuito)
// Conecta con WhatsApp Cloud o instancia local Evolution

export interface EvolutionEnv {
  EVOLUTION_API_URL: string; // http://localhost:8080 for self-hosted
  EVOLUTION_API_KEY: string;
  EVOLUTION_INSTANCE: string; // instance name: "cmr-main"
}

export async function sendWhatsAppText(
  env: EvolutionEnv,
  to: string,
  text: string
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const url = `${env.EVOLUTION_API_URL}/message/sendText/${env.EVOLUTION_INSTANCE}`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': env.EVOLUTION_API_KEY,
      },
      body: JSON.stringify({
        number: to,
        text,
        delay: 1000,
      }),
    });
    const data = await res.json();
    if (data.messageId) {
      return { success: true, messageId: data.messageId };
    }
    return { success: false, error: data.message || 'Unknown Evolution error' };
  } catch (e) {
    return { success: false, error: String(e) };
  }
}

export async function getInstanceStatus(env: EvolutionEnv): Promise<{ connected: boolean; number?: string }> {
  try {
    const res = await fetch(
      `${env.EVOLUTION_API_URL}/instance/connectionState/${env.EVOLUTION_INSTANCE}`,
      { headers: { 'apikey': env.EVOLUTION_API_KEY } }
    );
    const data = await res.json();
    return { connected: data.state === 'open', number: data.wid?.user };
  } catch {
    return { connected: false };
  }
}
