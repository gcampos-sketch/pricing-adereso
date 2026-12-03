import { describe, expect, test } from 'bun:test';
import { createCommercialGuidesGateway } from '../src/lib/commercial-guides-gateway';
import { HUB_COOKIE, readTicket } from '../src/lib/hub-gateway';
import { createWikiVideoGateway, wikiVideoIn } from '../src/lib/wiki-video.server';

const id = '42b9c274-7df5-8172-9efc-f5a411e9efd9';
const other = '42b9c274-7df5-8172-9efc-f5a411e9efd8';
const page = '3219c274-7df5-81a2-baeb-de4de645d487';
const signed = 'https://prod-files-secure.s3.us-west-2.amazonaws.com/video.mp4?signed=secret';
const original = 'https://www.notion.so/' + page.replaceAll('-', '') + '#' + id.replaceAll('-', '');
const cookie = (token = 'valid') => HUB_COOKIE + '=' + encodeURIComponent(JSON.stringify({ accessToken: token }));
const url = (block = id) => 'https://hub/api/guides/wiki-video?id=' + block;
const verify = async (token: string) => token === 'valid' ? { expiresAt: Date.now() + 60_000 } : null;

function gateway(opts: { content?: string; origin?: string; status?: number } = {}) {
  const reads: Array<{ input: string; headers: Headers; redirect?: RequestRedirect }> = [];
  const fetcher = (async (input: string | URL | Request, init?: RequestInit) => {
    const uri = String(input);
    reads.push({ input: uri, headers: new Headers(init?.headers), redirect: init?.redirect });
    if (uri.startsWith('https://api.notion.com/')) return Response.json({ id, type: 'video', video: { type:'file', file: { url: opts.origin ?? signed } } });
    return new Response('demo', { status: opts.status ?? 206, headers: {
      'content-type': opts.content ?? 'video/mp4', 'content-range': 'bytes 0-3/650', 'accept-ranges': 'bytes',
    } });
  }) as typeof fetch;
  return { reads, handle: createWikiVideoGateway({ verify, readTicket, allowed: async block => block === id, notionToken: async () => 'private-notion-grant', fetcher }) };
}

describe('private wiki clips', () => {
  test('authenticates before reading media and refuses unknown blocks and methods', async () => {
    const { handle, reads } = gateway();
    expect((await handle(new Request(url())))?.status).toBe(401);
    expect((await handle(new Request(url(), { headers: { cookie: cookie('invalid') } })))?.status).toBe(401);
    expect((await handle(new Request(url(other), { headers: { cookie: cookie() } })))?.status).toBe(404);
    expect((await handle(new Request(url(), { method:'POST', headers: { cookie: cookie() } })))?.status).toBe(405);
    expect(reads).toHaveLength(0);
  });

  test('identifies Notion-hosted video blocks within the published wiki only', () => {
    const block = { id, type: 'video', text: [], children: [], url: original };
    const doc = { id: page, title: 'Wiki', url: original, sourceEditedAt: null, hash: '', blocks: [
      { id: other, type: 'toggle', text: [], children: [block] },
    ] };
    expect(wikiVideoIn([doc], id)).toBe(true);
    expect(wikiVideoIn([doc], other)).toBe(false);
    expect(wikiVideoIn([{ ...doc, id: other }], id)).toBe(false);
    expect(wikiVideoIn([{ ...doc, blocks: [{ ...block, url: signed }] }], id)).toBe(false);
  });

  test('streams a seekable range without yielding the signed URL or attaching the grant to the file request', async () => {
    const { handle, reads } = gateway();
    const response = await handle(new Request(url(), { headers: { cookie: cookie(), range: 'bytes=0-3' } }));
    expect(response?.status).toBe(206);
    expect(response?.headers.get('Cache-Control')).toBe('private, no-store');
    expect(response?.headers.get('Content-Range')).toBe('bytes 0-3/650');
    expect(response?.headers.get('Location')).toBeNull();
    expect(await response?.text()).toBe('demo');
    expect(reads[0]?.headers.get('Authorization')).toBe('Bearer private-notion-grant');
    expect(reads[1]?.headers.get('Authorization')).toBeNull();
    expect(reads[1]?.headers.get('Range')).toBe('bytes=0-3');
    expect(reads[1]?.redirect).toBe('manual');
  });

  test('rejects other hosts, external redirects, mixed ranges and nonvideo responses', async () => {
    for (const options of [{ origin: 'https://example.com/video.mp4' }, { status: 302 }, { content: 'text/html' }]) {
      const { handle } = gateway(options);
      expect((await handle(new Request(url(), { headers: { cookie: cookie() } })))?.status).toBe(502);
    }
    const { handle, reads } = gateway();
    expect((await handle(new Request(url(), { headers: { cookie: cookie(), range: 'bytes=0-3,7-9' } })))?.status).toBe(416);
    expect(reads).toHaveLength(0);
  });
});

test('progress is scoped to the verified user and supplied only for the wiki', async () => {
  const handle = createCommercialGuidesGateway({
    verify: async token => ({ expiresAt: Date.now() + 60_000, userId: token }),
    read: async () => ({ version: 'current' }),
  });
  const read = async (user: string, guide = 'wiki') => (await handle(new Request('https://hub/api/guides/content?guide=' + guide, {
    headers: { cookie: cookie(user) },
  })))?.json();
  const a = await read('first-account');
  const b = await read('second-account');
  expect(a.studyScope).toMatch(/^[0-9a-f]{64}$/);
  expect((await read('first-account')).studyScope).toBe(a.studyScope);
  expect(b.studyScope).not.toBe(a.studyScope);
  expect((await read('first-account', 'playbook')).studyScope).toBeUndefined();
});
