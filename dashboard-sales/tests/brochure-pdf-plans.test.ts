import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { load } from 'cheerio';

const brochure = readFileSync(new URL('../../brochure.js', import.meta.url), 'utf8');
const entry = readFileSync(new URL('../../scripts/brochure-pdf.entry.js', import.meta.url), 'utf8');
const catalogue = JSON.parse(readFileSync(new URL('../../brochure-releases.json', import.meta.url), 'utf8'));
const planCode = entry.slice(entry.indexOf(' const plans=['), entry.indexOf('\n let releaseData'));
type Plan = { title: string; parts?: string[]; releases?: boolean; releaseItems?: { id: string }[] };

function documentFor(publicView: boolean) {
  let html = '';
  const element = { setAttribute() {}, innerHTML: '' };
  const document = {
    currentScript: { src: 'https://hub.test/brochure/brochure.js' },
    documentElement: { dataset: { brochurePublic: String(publicView) } },
    createElement: () => element,
    body: { append: (node: typeof element) => { html = node.innerHTML; } },
  };
  runInNewContext(brochure.slice(0, brochure.indexOf('if(publicView)')) + '})();', { document, URL });
  return load(html);
}

test('every PDF section exists in the current public and integrated brochure', () => {
  const plans = runInNewContext(planCode + '\nplans;') as Plan[];
  for (const publicView of [true, false]) {
    const $ = documentFor(publicView);
    for (const plan of plans) for (const selector of plan.parts ?? []) {
      expect($(selector).length, plan.title + ': ' + selector).toBe(1);
    }
    expect(plans.flatMap(plan => plan.parts ?? []).filter(selector => selector.startsWith('#br-journey-')))
      .toEqual($('#br-platform [id^="br-journey-"]').map((_, element) => '#' + $(element).attr('id')).get());
  }
});

test('PDF copy exposes the existing security evidence without opening or changing the live dialog', () => {
  const $ = documentFor(true);
  const selector = '#br-credentials > .br-certification-scope';
  const original = $(selector);
  expect(original.is('[hidden]')).toBe(true);
  const wrap = (node: ReturnType<typeof $>): any => ({
    cloneNode: () => wrap(node.clone()),
    removeAttribute: (name: string) => { node.removeAttr(name); },
    classList: { add: (name: string) => { node.addClass(name); } },
    querySelectorAll: (query: string) => node.find(query).toArray().map(element => wrap($(element))),
    html: () => $.html(node),
  });
  const copyCode = entry.slice(entry.indexOf(' function copy('), entry.indexOf('\n const plans=['));
  const clone = runInNewContext(copyCode + '\ncopy(' + JSON.stringify(selector) + ');', {
    root: { querySelector: (query: string) => $(query).length ? wrap($(query)) : null },
    location: { href: 'https://hub.test/brochure/' }, URL,
  });
  const copy = load(clone.html());
  expect(copy('.br-certification-scope').is('[hidden]')).toBe(false);
  expect(original.is('[hidden]')).toBe(true);
  expect(copy('.br-resource-grid article')).toHaveLength(3);
  for (const text of ['Producto, Customer Success y People', '5 de febrero de 2029', '1 de junio de 2026', '17 de diciembre de 2025']) {
    expect(copy.root().text()).toContain(text);
  }
});

test('the current eight announcements export as two complete four-item pages', async () => {
  const loader = entry.slice(entry.indexOf(' let releaseData=null;'), entry.indexOf('\n const images=[]'));
  const plans = await runInNewContext('(async()=>{' + planCode + loader + '\nreturn plans;})()', {
    document: { querySelector: () => ({ src: 'https://hub.test/brochure/brochure-releases.js' }) },
    fetch: async () => ({ ok: true, json: async () => catalogue }), URL,
  }) as Plan[];
  const news = plans.filter(plan => plan.releases);
  expect(news.map(plan => plan.releaseItems?.length)).toEqual([4, 4]);
  expect(news.flatMap(plan => plan.releaseItems ?? []).map(item => item.id)).toEqual(catalogue.releases.map((item: { id: string }) => item.id));
});
