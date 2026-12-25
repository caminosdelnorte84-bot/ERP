import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleWhatsappWebhook, verifyWhatsappSignature } from './worker';

const secret = 'test-app-secret';
const body = JSON.stringify({
  entry: [{
    changes: [{
      value: {
        metadata: { display_phone_number: '+54 11 5555-0100' },
        messages: [{
          id: 'wamid.test-1',
          from: '5491155550200',
          timestamp: '1766685000',
          text: { body: 'Hola' },
        }],
      },
    }],
  }],
});

const signedHeader = (payload: string) =>
  `sha256=${createHmac('sha256', secret).update(payload).digest('hex')}`;

const makeEnv = () => ({
  GEMINI_API_KEY: '',
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_ANON_KEY: 'public-anon-key',
  SUPABASE_SERVICE_ROLE_KEY: 'service-role-secret',
  WHATSAPP_VERIFY_TOKEN: 'verify-token',
  WHATSAPP_APP_SECRET: secret,
  ASSETS: { fetch: vi.fn() },
});

const jsonResponse = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status });

describe('WhatsApp webhook security', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('rejects malformed or invalid signatures', async () => {
    await expect(verifyWhatsappSignature(body, 'sha256=bad', secret)).resolves.toBe(false);

    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const response = await handleWhatsappWebhook(
      new Request('https://erp.test/api/whatsapp/webhook', {
        method: 'POST',
        headers: { 'X-Hub-Signature-256': signedHeader(body) },
        body,
      }),
      { ...makeEnv(), WHATSAPP_APP_SECRET: 'wrong-secret' },
    );

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('does not route an unmapped WhatsApp number to an arbitrary company', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([]));
    vi.stubGlobal('fetch', fetchMock);
    const response = await handleWhatsappWebhook(
      new Request('https://erp.test/api/whatsapp/webhook', {
        method: 'POST',
        headers: { 'X-Hub-Signature-256': signedHeader(body) },
        body,
      }),
      makeEnv(),
    );

    expect(response.status).toBe(422);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain('companies?');
  });

  it('scopes writes to the uniquely mapped company and stores the Meta message id', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse([{ id: 'company-1' }]))
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(jsonResponse([{ id: 'customer-1' }], 201))
      .mockResolvedValueOnce(new Response(null, { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);

    const response = await handleWhatsappWebhook(
      new Request('https://erp.test/api/whatsapp/webhook', {
        method: 'POST',
        headers: { 'X-Hub-Signature-256': signedHeader(body) },
        body,
      }),
      makeEnv(),
    );

    expect(response.status).toBe(200);
    const customerQuery = new URL(String(fetchMock.mock.calls[1][0]));
    expect(customerQuery.searchParams.get('company_id')).toBe('eq.company-1');
    const createCustomer = JSON.parse(String(fetchMock.mock.calls[2][1]?.body));
    expect(createCustomer.company_id).toBe('company-1');
    const interactionUrl = new URL(String(fetchMock.mock.calls[3][0]));
    const interactionRequest = fetchMock.mock.calls[3][1];
    expect(interactionUrl.searchParams.get('on_conflict')).toBe('company_id,whatsapp_message_id');
    expect(new Headers(interactionRequest?.headers).get('Prefer'))
      .toBe('resolution=ignore-duplicates,return=minimal');
    expect(JSON.parse(String(interactionRequest?.body))).toMatchObject({
      company_id: 'company-1',
      customer_id: 'customer-1',
      whatsapp_message_id: 'wamid.test-1',
    });
    expect(new Headers(interactionRequest?.headers).get('Authorization'))
      .toBe('Bearer service-role-secret');
  });

  it('fails closed when privileged webhook credentials are missing', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const response = await handleWhatsappWebhook(
      new Request('https://erp.test/api/whatsapp/webhook', { method: 'POST', body }),
      { ...makeEnv(), SUPABASE_SERVICE_ROLE_KEY: '' },
    );

    expect(response.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
