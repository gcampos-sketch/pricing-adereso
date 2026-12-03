import { limitedFetch } from './academy-fetch.server';
import type { GuideBlock, GuideDocument } from './commercial-guides';

const privateHeaders = { 'Cache-Control': 'private, no-store', Vary: 'Cookie', 'X-Content-Type-Options': 'nosniff' };
const idPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const rangePattern = /^bytes=(?:\d{1,16}-\d{0,16}|-\d{1,16})$/;
const mediaTypes = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
const notionHost = 'prod-files-secure.s3.us-west-2.amazonaws.com';

export function wikiVideoIn(documents: GuideDocument[], id: string) {
  const walk = (blocks: GuideBlock[], page: string): boolean => blocks.some(block =>
    (block.id === id && block.type === 'video' && block.url === 'https://www.notion.so/' + page.replaceAll('-', '') + '#' + id.replaceAll('-', ''))
    || walk(block.children, page));
  return documents.some(doc => walk(doc.blocks, doc.id));
}

export function createWikiVideoGateway(deps: {
  verify: (token: string, trust?: string) => Promise<{ expiresAt: number } | null>;
  readTicket: (request: Request) => { accessToken: string; trustToken?: string } | null;
  allowed: (id: string) => Promise<boolean>;
  notionToken: () => Promise<string>;
  fetcher?: typeof fetch;
}) {
  const requestMedia = deps.fetcher ?? fetch;
  const error = (status: number, code: string) => Response.json({ error: code }, { status, headers: privateHeaders });
  return async (request: Request) => {
    const url = new URL(request.url);
    if (url.pathname !== '/api/guides/wiki-video') return null;
    if (request.method !== 'GET') return error(405, 'method_not_allowed');
    const ticket = deps.readTicket(request);
    const identity = ticket ? await deps.verify(ticket.accessToken, ticket.trustToken) : null;
    if (!identity || identity.expiresAt <= Date.now()) return error(401, 'authentication_required');
    const id = url.searchParams.get('id') ?? '';
    if (!idPattern.test(id)) return error(404, 'video_not_found');
    const range = request.headers.get('range');
    if (range && !rangePattern.test(range)) return error(416, 'range_not_supported');

    try {
      if (!await deps.allowed(id)) return error(404, 'video_not_found');
      const raw = await limitedFetch('https://api.notion.com/v1/blocks/' + id, { headers: {
        Authorization: 'Bearer ' + await deps.notionToken(), 'Notion-Version': '2022-06-28',
      } }, requestMedia, 200_000);
      const block = JSON.parse(raw);
      if (block.id !== id || block.type !== 'video' || block.archived || block.in_trash ||
          block.video?.type !== 'file' || typeof block.video.file?.url !== 'string') return error(404, 'video_not_found');

      // Private Notion uploads get fresh signed URLs. Never send the URL or the Notion grant to the browser.
      const signed = new URL(block.video.file.url);
      if (signed.origin !== 'https://' + notionHost || signed.username || signed.password) return error(502, 'video_unavailable');
      const upstream = await requestMedia(signed, {
        redirect: 'manual', signal: request.signal, headers: range ? { Range: range } : {},
      });
      const contentType = upstream.headers.get('content-type')?.split(';')[0]?.trim() ?? '';
      if (upstream.status === 416 || ![200, 206].includes(upstream.status) || !upstream.body || !mediaTypes.has(contentType)) {
        await upstream.body?.cancel();
        return upstream.status === 416 ? error(416, 'range_not_supported') : error(502, 'video_unavailable');
      }
      const headers = new Headers({ ...privateHeaders, 'Content-Type': contentType });
      for (const name of ['accept-ranges', 'content-length', 'content-range']) {
        const value = upstream.headers.get(name);
        if (value) headers.set(name, value);
      }
      return new Response(upstream.body, { status: upstream.status, headers });
    } catch {
      return error(502, 'video_unavailable');
    }
  };
}
