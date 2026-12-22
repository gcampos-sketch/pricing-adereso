import { describe, expect, test } from 'bun:test';
import { createWikiMediaGateway, wikiMediaIn } from '../src/lib/wiki-video.server';
import { HUB_COOKIE, readTicket } from '../src/lib/hub-gateway';

const id = '4399c274-7df5-81eb-932e-f6672443bb70';
const page = '3219c274-7df5-81a2-baeb-de4de645d487';
const original = 'https://www.notion.so/' + page.replaceAll('-', '') + '#' + id.replaceAll('-', '');
const signed = 'https://prod-files-secure.s3.us-west-2.amazonaws.com/demo.gif?signature=private';
const bytes = new Uint8Array([71, 73, 70, 56, 57, 97, 0, 255, 1, 0, 59]);
const cookie = HUB_COOKIE + '=' + encodeURIComponent(JSON.stringify({ accessToken: 'valid' }));
const url = 'https://hub/api/guides/wiki-image?id=' + id;
const headers = { cookie };

function fixture(options: {
  allowed?: boolean; expires?: number; mime?: string; origin?: string; status?: number;
  raw?: Record<string, unknown>; length?: string; stream?: () => ReadableStream<Uint8Array>;
} = {}) {
  const reads: Array<{ url: string; headers: Headers; redirect?: RequestRedirect }> = [];
  const fetcher = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const target = String(input);
    reads.push({ url: target, headers: new Headers(init?.headers), redirect: init?.redirect });
    if (target.startsWith('https://api.notion.com/')) return Response.json(options.raw ?? {
      id, type: 'image', image: { type: 'file', file: { url: options.origin ?? signed } },
    });
    return new Response(options.stream?.() ?? bytes, { status: options.status ?? 200, headers: {
      'Content-Type': options.mime ?? 'image/gif', ...(options.length ? { 'Content-Length': options.length } : {}),
    } });
  }) as typeof fetch;
  return { reads, handle: createWikiMediaGateway({ kind: 'image', readTicket, fetcher,
    verify: async token => token === 'valid' ? { expiresAt: options.expires ?? Date.now() + 60_000 } : null,
    allowed: async (block, kind) => options.allowed !== false && block === id && kind === 'image',
    notionToken: async () => 'server-only-grant',
  }) };
}

describe('private inline wiki images', () => {
  test('requires a current authenticated session and exact published image before any source fetch', async () => {
    const { handle, reads } = fixture();
    expect((await handle(new Request(url)))?.status).toBe(401);
    expect((await handle(new Request(url, { headers: { cookie: cookie.replace('valid', 'invalid') } })))?.status).toBe(401);
    expect((await fixture({ expires: Date.now() - 1 }).handle(new Request(url, { headers })))?.status).toBe(401);
    expect((await handle(new Request(url + 'x', { headers })))?.status).toBe(404);
    expect((await handle(new Request(url, { headers, method: 'POST' })))?.status).toBe(405);
    expect(reads).toHaveLength(0);
    const removed = fixture({ allowed: false });
    expect((await removed.handle(new Request(url, { headers })))?.status).toBe(404);
    expect(removed.reads).toHaveLength(0);
  });

  test('authorizes only stable Notion image blocks in the current published wiki, including nested blocks', () => {
    const image = { id, type: 'image', text: [], children: [], url: original };
    const document = { id: page, title: 'Synthetic wiki', url: original, sourceEditedAt: null, hash: '', blocks: [
      { id: page, type: 'toggle', text: [], children: [image] },
    ] };
    expect(wikiMediaIn([document], id, 'image')).toBe(true);
    expect(wikiMediaIn([document], id, 'video')).toBe(false);
    expect(wikiMediaIn([{ ...document, id }], id, 'image')).toBe(false);
    expect(wikiMediaIn([{ ...document, blocks: [{ ...image, url: signed }] }], id, 'image')).toBe(false);
  });

  test('returns original binary GIF bytes privately without exposing a signed URL, cookies or source grant', async () => {
    const { handle, reads } = fixture();
    const response = await handle(new Request(url, { headers }));
    expect(response?.status).toBe(200);
    expect(new Uint8Array(await response!.arrayBuffer())).toEqual(bytes);
    expect(response?.headers.get('content-type')).toBe('image/gif');
    expect(response?.headers.get('content-length')).toBe(String(bytes.byteLength));
    expect(response?.headers.get('cache-control')).toBe('private, no-store');
    expect(response?.headers.get('vary')).toBe('Cookie');
    expect(response?.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response?.headers.get('location')).toBeNull();
    expect(reads[0]?.headers.get('authorization')).toBe('Bearer server-only-grant');
    expect(reads[1]?.headers.get('authorization')).toBeNull();
    expect(reads[1]?.headers.get('cookie')).toBeNull();
    expect(reads[1]?.redirect).toBe('manual');
  });

  test('rejects external targets, redirects, active formats, partial images and changed/removed source blocks', async () => {
    for (const options of [
      { origin: 'https://example.com/private.gif' }, { origin: 'https://prod-files-secure.s3.us-west-2.amazonaws.com.evil.test/a.gif' },
      { origin: 'https://user:secret@prod-files-secure.s3.us-west-2.amazonaws.com/a.gif' },
      { status: 302 }, { status: 206 }, { mime: 'text/html' }, { mime: 'image/svg+xml' },
      { raw: { id, type: 'video', video: { type: 'file', file: { url: signed } } } },
      { raw: { id, type: 'image', archived: true, image: { type: 'file', file: { url: signed } } } },
      { raw: { id, type: 'image', image: { type: 'external', external: { url: signed } } } },
    ]) expect((await fixture(options).handle(new Request(url, { headers })))!.status).toBeGreaterThanOrEqual(400);
    const { handle, reads } = fixture();
    expect((await handle(new Request(url, { headers: { ...headers, range: 'bytes=0-3' } })))?.status).toBe(416);
    expect(reads).toHaveLength(0);
  });

  test('bounds declared and chunked images, cancels failed reads and never publishes a partial body', async () => {
    expect((await fixture({ length: '16000001' }).handle(new Request(url, { headers })))?.status).toBe(502);
    let cancelled = false;
    const chunked = fixture({ stream: () => new ReadableStream({
      start(controller) { controller.enqueue(new Uint8Array(16_000_001)); },
      cancel() { cancelled = true; },
    }) });
    expect((await chunked.handle(new Request(url, { headers })))?.status).toBe(502);
    expect(cancelled).toBe(true);
    const broken = fixture({ stream: () => new ReadableStream({
      start(controller) { controller.enqueue(bytes); controller.error(new Error('interrupted source')); },
    }) });
    expect((await broken.handle(new Request(url, { headers })))?.status).toBe(502);
  });

  test('resolves source metadata on every new read rather than persisting expiring URLs', async () => {
    const { handle, reads } = fixture();
    for (let i = 0; i < 2; i++) expect((await handle(new Request(url, { headers })))?.status).toBe(200);
    expect(reads.filter(read => read.url.startsWith('https://api.notion.com/'))).toHaveLength(2);
    expect(reads.filter(read => read.url.startsWith('https://prod-files-secure.'))).toHaveLength(2);
  });
});
