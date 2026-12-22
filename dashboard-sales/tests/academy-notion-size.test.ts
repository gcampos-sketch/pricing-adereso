import { expect, test } from 'bun:test';
import { ACADEMY_WIKI_ID } from '../src/lib/academy-content';
import { digest, fetchNotionSnapshot } from '../src/lib/academy-fetch.server';

/** Realistic rich-text block sizes, two native cursors and multibyte prose. */
function pagedSource(units: number) {
  const count = Math.ceil(units / 1900), contentUnits = units - (count - 1);
  const size = Math.floor(contentUnits / count), remainder = contentUnits % count;
  const texts = Array.from({ length: count }, (_, index) => {
    const marker = index === count - 1 ? 'FIN ÍNTEGRO 🧪' : '🧪';
    return 'á'.repeat(size + (index < remainder ? 1 : 0) - marker.length) + marker;
  });
  const blocks = texts.map((text, index) => ({
    id: '00000000-0000-4000-8000-' + String(index).padStart(12, '0'),
    type: 'paragraph', paragraph: { rich_text: [{ plain_text: text }] },
  }));
  const paths: string[] = [];
  const fetcher = (async (input: string) => {
    const url = new URL(input); paths.push(url.pathname + url.search);
    if (url.pathname === '/v1/pages/' + ACADEMY_WIKI_ID)
      return Response.json({ last_edited_time: '2026-12-22T12:56:00Z', properties: { title: { title: [{ plain_text: 'Wiki íntegra' }] } } });
    expect(url.pathname).toBe('/v1/blocks/' + ACADEMY_WIKI_ID + '/children');
    expect(url.searchParams.get('page_size')).toBe('100');
    const offset = Number(url.searchParams.get('start_cursor') ?? 0), more = offset + 100 < count;
    return Response.json({ results: blocks.slice(offset, offset + 100), has_more: more, ...(more ? { next_cursor: String(offset + 100) } : {}) });
  }) as typeof fetch;
  return { text: texts.join('\n'), blocks, paths, fetcher };
}

for (const units of [250_001, 300_000]) {
  test(`a complete ${units}-unit multibyte wiki retains the last cursor and exact text/hash`, async () => {
    const source = pagedSource(units);
    expect(source.text.length).toBe(units);
    expect(Buffer.byteLength(source.text, 'utf8')).toBeGreaterThan(300_000);
    const result = await fetchNotionSnapshot('synthetic-private-token', source.fetcher);
    const document = result.documents[0]!;
    expect(document.text).toBe(source.text);
    expect(document.text.endsWith('FIN ÍNTEGRO 🧪')).toBe(true);
    expect(document.hash).toBe(digest('Wiki íntegra\n' + source.text));
    expect(result.wiki![0]!.blocks).toHaveLength(source.blocks.length);
    expect(source.paths).toHaveLength(3);
    expect(source.paths.at(-1)).toContain('start_cursor=100');
    expect(JSON.stringify(result)).not.toContain('synthetic-private-token');
  }, 10_000);
}

test('a complete page above 300000 units rejects without returning a partial snapshot', async () => {
  const source = pagedSource(300_001), published: unknown[] = [];
  const reading = fetchNotionSnapshot('synthetic-private-token', source.fetcher).then(snapshot => { published.push(snapshot); });
  await expect(reading).rejects.toThrow('notion_content_invalid');
  expect(source.paths).toHaveLength(3);
  expect(source.paths.at(-1)).toContain('start_cursor=100');
  expect(published).toHaveLength(0);
}, 10_000);
