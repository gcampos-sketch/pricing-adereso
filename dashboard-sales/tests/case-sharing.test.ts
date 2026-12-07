import { expect, test } from 'bun:test';
import { createHash, randomUUID } from 'node:crypto';
import { handleCaseSharingRequest } from '../src/lib/case-sharing.server';

const origin = process.env['HUB_PUBLIC_ORIGIN'] || process.env['RENDER_EXTERNAL_URL'] || 'https://hub.example';

test('public case serves only the disclosed simulator wrapper and its hashed script', async () => {
 const response = (await handleCaseSharingRequest(new Request(origin + '/casos/automotriz/')))!;
 const html = await response.text();
 const script = html.match(/<script>([\s\S]*?)<\/script>/)![1]!;
 expect(response.status).toBe(200);
 expect(html).toContain('registra aperturas');
 expect(html).not.toContain('/api/hub/casos/');
 expect(response.headers.get('referrer-policy')).toBe('no-referrer');
 expect(response.headers.get('content-security-policy')).toContain("'sha256-" + createHash('sha256').update(script).digest('base64') + "'");
});

test('private activity and deal lists require a Hub session', async () => {
 for (const path of ['/api/hub/casos/shares','/api/hub/casos/deals?q=ejemplo']) {
  const response = (await handleCaseSharingRequest(new Request(origin + path)))!;
  expect(response.status).toBe(401);
 }
 expect((await handleCaseSharingRequest(new Request(origin + '/api/hub/casos/events')))?.status).toBe(404);
});

test('public events reject other origins and extra fields instead of retaining client inputs', async () => {
 const url = origin + '/api/casos/automotriz/eventos';
 const body = JSON.stringify({ token:'a'.repeat(64), sessionId:randomUUID(), eventId:randomUUID(), kind:'scenario',
  snapshot:{ changes:['contacto'], rates:{contacto:90,agenda:50,asistencia:50,compra:30}, sales:10,revenue:50,email:'extra@example.com' } });
 for (const [from,status] of [['https://another.example',403],[origin,400]] as const) {
  const response = await handleCaseSharingRequest(new Request(url,{method:'POST',headers:{origin:from},body}));
  expect(response?.status).toBe(status);
 }
});
