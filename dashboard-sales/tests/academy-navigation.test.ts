import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const tabs = ['home', 'games', 'products', 'progress'];
function element() {
  const classes = new Set<string>(['active']);
  return {
    style: { display: 'block' },
    classList: { add: (name: string) => classes.add(name), remove: (name: string) => classes.delete(name), contains: (name: string) => classes.has(name) },
  };
}
function fixture(source: string, { baseURI = 'https://hub.test/?hubView=academy', standalone = false, throwTelemetry = false } = {}) {
  const nodes = new Map([...tabs.map(tab => 'tab-' + tab), 'lesson-view', 'quiz-view', 'flashcard-view', 'product-view'].map(id => [id, element()]));
  const navigation = tabs.map(() => element());
  const messages: { message: unknown; targetOrigin: string }[] = [];
  const scrolls: number[][] = [];
  let achievements = 0, products = 0;
  const host = {
    postMessage(message: unknown, targetOrigin: string) {
      if (targetOrigin === 'null' || targetOrigin === '*') throw new SyntaxError('Invalid target origin');
      if (throwTelemetry) throw new Error('Telemetry unavailable');
      messages.push({ message, targetOrigin });
    },
  };
  const window = { scrollTo: (...coordinates: number[]) => scrolls.push(coordinates) };
  const context = {
    window, parent: standalone ? window : host, location: { origin: standalone ? 'https://hub.test' : 'null' }, URL,
    document: {
      baseURI,
      querySelectorAll: (selector: string) => selector === '.nav-item' ? navigation : tabs.map(tab => nodes.get('tab-' + tab)),
      getElementById: (id: string) => nodes.get(id),
    },
    renderAchievements: () => { achievements++; },
    renderProductAcademies: () => { products++; },
  };
  const code = source.match(/function switchTab\(tab\) \{[\s\S]*?\n\}/)?.[0];
  if (!code) throw new Error('Academy switchTab was not found');
  const switchTab = (tab: string) => runInNewContext(code + '\nswitchTab(' + JSON.stringify(tab) + ')', context);
  function expectSelected(tab: string) {
    for (const other of tabs) expect(nodes.get('tab-' + other)?.style.display).toBe(other === tab ? 'block' : 'none');
    navigation.forEach((node, index) => expect(node.classList.contains('active')).toBe(tabs[index] === tab));
    for (const id of ['lesson-view', 'quiz-view', 'flashcard-view', 'product-view']) {
      expect(nodes.get(id)?.style.display).toBe('none');
      expect(nodes.get(id)?.classList.contains('active')).toBe(false);
    }
  }
  return { switchTab, expectSelected, messages, scrolls, calls: () => ({ achievements, products }) };
}

for (const file of ['academy/index.html', 'index.html']) {
  const source = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');

  test(file + ': srcdoc null location origin still changes tabs and reports only to its inherited Hub origin', () => {
    const f = fixture(source);
    for (const tab of tabs) { f.switchTab(tab); f.expectSelected(tab); }
    expect(f.messages.map(entry => entry.targetOrigin)).toEqual(tabs.map(() => 'https://hub.test'));
    expect(f.messages.map(entry => entry.message)).toEqual(tabs.map(target => ({ type: 'adereso:usage/v1', source: 'academy', kind: 'academy_view', target })));
    expect(f.calls()).toEqual({ achievements: 1, products: 1 });
    expect(f.scrolls).toEqual(tabs.map(() => [0, 0]));
  });

  test(file + ': standalone navigation does not send a parent message', () => {
    const f = fixture(source, { standalone: true });
    f.switchTab('games'); f.expectSelected('games');
    expect(f.messages).toEqual([]);
  });

  test(file + ': invalid or non-HTTP base cannot send telemetry or prevent navigation', () => {
    for (const baseURI of ['not a URL', 'about:srcdoc', 'data:text/html,hello', 'file:///private/academy/index.html']) {
      const f = fixture(source, { baseURI });
      f.switchTab('games'); f.expectSelected('games');
      expect(f.messages).toEqual([]);
    }
  });

  test(file + ': an optional telemetry failure cannot prevent the selected tab', () => {
    const f = fixture(source, { throwTelemetry: true });
    f.switchTab('products'); f.expectSelected('products');
    expect(f.calls().products).toBe(1);
  });
}
