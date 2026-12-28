import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { setup as pricing } from './pricing-crm-parity.test';

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const start = html.indexOf('<template id="ppTpl">');
const partners = html.slice(start, html.indexOf('</template>', start));
function fn(name: string) {
  const start = partners.indexOf('function ' + name + '(');
  if (start < 0) throw Error('Missing Partners function: ' + name);
  let end = partners.indexOf('{', start), depth = 1;
  while (depth) { end++; if (partners[end] === '{') depth++; if (partners[end] === '}') depth--; }
  return partners.slice(start, end + 1);
}
function partner(overrides = {}) {
  const S = { desk: true, studio: true, kind: 'Agent', bolsa: 2000, agents: 1, plan: 'p2', setup: 990, setupTouched: false, implementer: 'adereso', country: 'cl', wallet: 'spot', qty: { service: 0, marketing: 0, utility: 0, auth: 0, min: 0 }, ptype: 'reseller', tier: 'basic', rebase: true, soporte: false, term: 1, adv: false, mrr: 558, customService: false, customAmount: 0, ...overrides };
  const node = { textContent: '' };
  const context = createContext({ S, $: () => node, redraw() {}, upd() {} });
  const tables = ['DESK_BAG', 'AGENT_BAG', 'STUDIO_FLOW_BAG'].map(name => {
    const declaration = partners.match(new RegExp('var ' + name + '=.*'))?.[0];
    if (!declaration) throw Error('Missing Partners table: ' + name);
    return declaration;
  });
  runInContext(tables.join('\n') + '\n' + partners.slice(partners.indexOf('var TIERS_BY='), partners.indexOf('var TKEYS=')) +
    partners.slice(partners.indexOf('var PLANS='), partners.indexOf('var COUNTRY=')) +
    partners.slice(partners.indexOf('var COUNTRY='), partners.indexOf('// ---------- Estado')) +
    partners.match(/var fmt=.*$/m)![0] + '\n' + partners.match(/var fmt2=.*$/m)![0] + '\n' + partners.match(/var AGENT_MRR=.*$/m)![0] + '\n' +
    ['tierFor', 'volumePrice', 'studioFactor', 'studioTable', 'knownMrr', 'agentMrr', 'extraRate', 'implementationPlans', 'plan', 'knownSetup', 'setupTotal', 'autoSetup', 'autoMrr', 'seg', 'modalBody', 'fee', 'meta', 'TI', 'isRef', 'disc', 'termDisc', 'calc', ...(partners.includes('function callSubtotal(') ? ['callSubtotal'] : [])].map(fn).join('\n'), context);
  return { run: (code: string) => runInContext(code, context), node, changeKind(kind: string) {
    const handler = partners.match(/else if\(t\.dataset\.kind\)\{[^}]+\}/)?.[0];
    if (!handler) throw Error('Missing actual Partners kind handler');
    runInContext(`var t={dataset:{kind:${JSON.stringify(kind)}}};` + handler.slice(handler.indexOf('{') + 1, -1), context);
  } };
}

test('Partners matches current Pricing for service and extra conversations across products and pack boundaries', () => {
  const caps = [2000, 5000, 15000, 45000, 135000, 405000, 1215000, 3645000];
  const volumes = [...new Set([...caps.flatMap(cap => [Math.max(2000, cap - 1), cap, cap + 1]), 3872, 12345, 30000, 4000000])];
  for (const [desk, studio, kind] of [[true, false, 'Agent'], [true, true, 'Agent'], [true, true, 'Flow'], [false, true, 'Agent'], [false, true, 'Flow']] as const) {
    // Reuse one isolated VM per product; only volume/agent inputs vary within its matrix.
    // Re-parsing both production calculators 405 times can exceed CI's per-test deadline.
    const actual = partner({ desk, studio, kind });
    const canonical = pricing({ desk, studio, studioType: kind.toLowerCase() });
    for (const bolsa of volumes) for (const agents of [1, 2, 4]) {
      actual.run(`S.bolsa=${bolsa};S.agents=${agents}`);
      canonical.setState({ vol: bolsa, extraAgents: agents - 1 });
      expect(actual.run('knownMrr()+agentMrr()')).toBeCloseTo(canonical('monthly()'), 7);
      // An extra conversation uses the active tier's markup, never agent maintenance or agent count.
      expect(actual.run('extraRate()')).toBeCloseTo(canonical('extraTicket().total'), 10);
    }
  }
});

test('Flow cannot waive Adereso setup through a rapid Agent selection or an implementer transition', () => {
  const canonical = pricing({ studioType: 'flow', vol: 2000, extraAgents: 1, setupMode: 'paquetizado' });
  const actual = partner({ plan: 'rap', setup: 0, agents: 2 });
  expect(actual.run('setupTotal()')).toBe(0);
  actual.changeKind('Flow');
  expect(actual.run('plan().id')).toBe('p2');
  expect(actual.run('setupTotal()')).toBe(canonical('setupCost()'));
  expect(actual.run('setupTotal()')).toBe(1980);
  expect(actual.run("modalBody('impl')")).not.toContain('data-plan="rap"');
  expect(actual.run("modalBody('impl')")).toContain('pchip on" data-plan="p2"');

  actual.run("S.implementer='partner'");
  actual.changeKind('Agent');
  actual.changeKind('Flow');
  expect(actual.run('setupTotal()')).toBe(0);
  expect(actual.run("modalBody('impl')")).toContain('máximo 60 días');
  actual.run("S.implementer='adereso'");
  expect(actual.run('setupTotal()')).toBe(1980);

  actual.run("S.plan='p3';autoSetup()");
  actual.changeKind('Agent');
  actual.changeKind('Flow');
  expect(actual.run('plan().id')).toBe('p3');
  expect(actual.run('setupTotal()')).toBe(3200);
});

test('Partners renders the quoted extra rate with four decimals, including low Flow rates', () => {
  const assignment = partners.split('\n').find(line => line.includes("$('#svcPre').textContent="));
  if (!assignment) throw Error('Missing visible Partners extra quote');
  for (const [settings, expected] of [
    [{}, 'Conversación extra: $0,2228 c/u'],
    [{ desk: false, kind: 'Flow' }, 'Conversación extra: $0,0503 c/u'],
    [{ studio: false, bolsa: 15000 }, 'Conversación extra: $0,0812 c/u'],
  ] as const) {
    const actual = partner(settings);
    actual.run(assignment);
    expect(actual.node.textContent).toBe(expected);
  }
});

function canonicalWhatsApp(country: string) {
  const takeFunction = (name: string) => {
    const start = html.indexOf('function ' + name + '(');
    let end = html.indexOf('{', start), depth = 1;
    while (depth) { end++; if (html[end] === '{') depth++; if (html[end] === '}') depth--; }
    return html.slice(start, end + 1);
  };
  const context = createContext({ state: { wa: { country } } });
  const start = html.indexOf('const WA_PRICES=');
  runInContext(html.slice(start, html.indexOf('const WA_TEMPLATE_TYPES=', start)) +
    html.match(/^const WA_SERVICE_FREE=.*$/m)![0] + '\n' + html.match(/^const CL_CALL_TIERS=.*$/m)![0] + '\n' +
    takeFunction('waP') + '\n' + takeFunction('callCost'), context);
  return (code: string) => runInContext(code, context);
}

test('Partners WhatsApp categories match Pricing by country and keep the authorized 10% Meta fee in both wallets', () => {
  for (const country of ['CL', 'AR', 'BR', 'CO', 'MX', 'PE', 'ES', 'XL']) {
    const canonical = canonicalWhatsApp(country), code = country === 'XL' ? 'la' : country.toLowerCase();
    for (const [id, property] of [['service', 'service'], ['marketing', 'marketing'], ['utility', 'utility'], ['auth', 'authentication'], ['min', 'call']]) {
      for (const quantity of [0, 999, 1000, 1001, 10_000]) {
        const actual = partner({ country: code, qty: { [id!]: quantity } });
        const rate = canonical(`waP().${property}`);
        const expected = id === 'min' ? canonical(`callCost(${quantity})`) : Math.max(0, quantity - (id === 'service' ? canonical('WA_SERVICE_FREE') : 0)) * rate;
        for (const wallet of ['spot', 'rec']) {
          actual.run(`S.wallet=${JSON.stringify(wallet)}`);
          expect(actual.run('meta().sub')).toBeCloseTo(expected, 7);
          expect(actual.run('meta().fee')).toBeCloseTo(expected * 0.10, 7);
          expect(actual.run('meta().total')).toBeCloseTo(expected * 1.10, 7);
          expect(actual.run('meta().missing')).toBe(quantity > 0 && rate == null ? 1 : 0);
        }
      }
    }
  }
});

test('Chile calling uses Pricing progressive tiers, while a manually edited unit rate remains an explicit flat override', () => {
  const canonical = canonicalWhatsApp('CL');
  for (const minutes of [49_999, 50_000, 50_001, 249_999, 250_000, 250_001, 999_999, 1_000_000, 1_000_001, 2_499_999, 2_500_000, 2_500_001, 4_999_999, 5_000_000, 5_000_001, 6_000_000]) {
    const actual = partner({ qty: { min: minutes } });
    expect(actual.run('meta().sub')).toBeCloseTo(canonical(`callCost(${minutes})`), 7);
  }
  const actual = partner({ qty: { min: 100_000 } });
  expect(actual.run('meta().sub')).toBe(1095);
  const handler = partners.match(/if\(t\.dataset\.rate\)\{[^}]+\}/)?.[0];
  if (!handler) throw Error('Missing actual unit rate input handler');
  actual.run("var t={dataset:{rate:'min'},value:'0.0121'};" + handler.slice(handler.indexOf('{') + 1, -1));
  expect(actual.run('meta().sub')).toBe(1210);
  actual.run("t.value='0.02';" + handler.slice(handler.indexOf('{') + 1, -1));
  expect(actual.run('meta().sub')).toBe(2000);
  actual.run("t.value='';" + handler.slice(handler.indexOf('{') + 1, -1));
  expect(actual.run('meta().missing')).toBe(1);
  expect(actual.run('meta().sub')).toBe(0);
});

test('Partners setup plan prices and Agent/Flow eligibility agree with Pricing; Partner implementation remains zero', () => {
  for (const [id, canonicalPlan] of [['rap', 'inteligente'], ['p1', 'esencial'], ['p2', 'inteligente'], ['p3', 'avanzado'], ['p4', 'enterprise']]) {
    for (const kind of ['Agent', 'Flow']) for (const agents of [1, 2, 4]) for (const implementer of ['adereso', 'partner']) {
      const actual = partner({ plan: id, kind, agents, implementer });
      actual.run('autoSetup()');
      const mode = id === 'rap' ? 'paquetizado' : 'acompanada';
      // Partners applies one selected implementation plan to every agent; Pricing stores their modes individually.
      const canonical = pricing({ vol: 2000, studioType: kind.toLowerCase(), extraAgents: agents - 1, setup: canonicalPlan, setupMode: mode, agentModes: Array(agents).fill(mode) });
      expect(actual.run('setupTotal()')).toBe(implementer === 'partner' ? 0 : canonical('setupCost()'));
      expect(actual.run('calc().setup')).toBe(implementer === 'partner' ? 0 : canonical('setupCost()'));
    }
  }
  expect(partner({ studio: false }).run('setupTotal()')).toBe(0);
  const manual = partner({ agents: 2, setup: 123.45, setupTouched: true });
  expect(manual.run('setupTotal()')).toBe(246.9);
  manual.changeKind('Flow');
  expect(manual.run('setupTotal()')).toBe(1980);
});

test('Custom monthly services use the existing Partner term/prepayment and fee rules; setup and Meta stay separate', () => {
  for (const customAmount of [0, 0.01, 123.45, 1000]) for (const term of [1, 2, 3]) for (const adv of [false, true]) {
    for (const [ptype, tier, rebase, soporte, rate] of [
      ['reseller', 'basic', false, false, 6], ['reseller', 'gold', true, true, 30], ['referido', 'advanced', true, true, 9],
    ] as const) {
      const actual = partner({ customService: true, customAmount, term, adv, ptype, tier, rebase, soporte, qty: { service: 2000 } });
      const expected = (pricing({ vol: 2000 })('monthly()') + customAmount) * (1 - ((term === 2 ? 3 : term === 3 ? 5 : 0) + (adv ? 6 : 0)) / 100);
      expect(actual.run('calc().cli')).toBeCloseTo(expected, 9);
      expect(actual.run('calc().pay')).toBeCloseTo(expected * (1 - rate / 100), 9);
      expect(actual.run('calc().margin')).toBeCloseTo(expected * rate / 100, 9);
      expect(actual.run('calc().setup')).toBe(990);
      expect(actual.run('calc().meta.total')).toBe(22);
    }
  }
});
