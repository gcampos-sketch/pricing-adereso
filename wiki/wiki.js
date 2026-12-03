/* The Wiki's navigation and examples are derived from the private Notion edition. */
window.mountCommercialWiki = ({ el, node, plain, setDocuments }) => {
  const byId = id => document.getElementById(id);
  const content = byId('wiki-content');
  const index = byId('wiki-index');
  const form = byId('wiki-search');
  const query = byId('wiki-query');
  const results = byId('wiki-results');
  const resultList = byId('wiki-result-list');
  const more = byId('wiki-more');
  const map = byId('wiki-map');
  const goals = byId('wiki-goals');
  const preview = byId('wiki-preview');
  const workflow = byId('wiki-workflow');
  const example = byId('wiki-example');
  const steps = byId('wiki-steps');
  const status = byId('wiki-status');
  const reload = byId('wiki-reload');
  const normalize = text => text.toLocaleLowerCase('es').normalize('NFD').replace(/\p{Mark}/gu, '');
  const stripIcon = text => text.replace(/^[^\p{L}\p{N}]+/u, '').trim();
  const jump = (id, label, cls) => {
    const link = el('a', cls, label);
    link.href = '#' + id;
    link.dataset.wikiJump = id;
    return link;
  };
  const blockId = block => 'guide-block-' + block.id;
  const formatter = new Intl.DateTimeFormat('es-CL', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Coyhaique',
  });
  const intents = [
    { label: 'Atender consultas', product: 'adereso desk' },
    { label: 'Automatizar con IA', product: 'adereso studio' },
    { label: 'Enviar campañas', product: 'adereso engage' },
    { label: 'Medir satisfacción', product: 'adereso experience' },
  ];
  let version = '', busy = false, product = '', activeQuery = '', terms = [], matches = [], shown = 0;

  function chapters(documents) {
    const [root, ...related] = documents;
    const overview = { id: 'guide-document-' + root.id, title: 'Panorama de productos', blocks: [] };
    const sections = [overview];
    for (const block of root.blocks) {
      const title = stripIcon(plain(block));
      if (block.type === 'heading_1' && title && !normalize(title).startsWith('suite de productos')) {
        sections.push({ id: blockId(block), title, blocks: [...block.children] });
      } else {
        sections.at(-1).blocks.push(block);
      }
    }
    for (const doc of related) sections.push({ id: 'guide-document-' + doc.id, title: doc.title, blocks: doc.blocks });
    return sections;
  }

  function renderMap(sections, overview) {
    const options = intents.flatMap(intent => {
      const section = sections.find(section => normalize(section.title) === intent.product);
      return section ? [{ ...intent, section }] : [];
    });
    map.hidden = !options.length;
    if (!options.length) return;
    const focused = document.activeElement?.dataset.wikiProduct;
    product = (options.find(option => option.product === product) ?? options[0]).product;
    const buttons = options.map(option => {
      const button = el('button', '', option.label);
      button.type = 'button';
      button.dataset.wikiProduct = option.product;
      button.addEventListener('click', () => {
        product = option.product;
        updatePreview();
      });
      return button;
    });
    goals.replaceChildren(...buttons);
    updatePreview();
    if (focused) buttons.find(button => button.dataset.wikiProduct === focused)?.focus({ preventScroll: true });

    function updatePreview() {
      const selected = options.find(option => option.product === product);
      const source = overview.blocks.find(block => block.type === 'bulleted_list_item' &&
        normalize(plain(block).split('→').at(-1).trim()) === product.replace('adereso ', ''));
      const description = source ? plain(source).split('→')[0].trim() : '';
      const title = el('h3', '', selected.section.title);
      for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.wikiProduct === product));
      preview.replaceChildren(title);
      if (description) preview.append(el('p', '', description));
      preview.append(jump(selected.section.id, 'Ver capítulo →', 'wiki-dive'));
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        preview.animate([{ opacity: .65 }, { opacity: 1 }], { duration: 240 });
      }
    }
  }

  function renderWorkflow(overview) {
    const start = overview.blocks.findIndex(block =>
      block.type === 'heading_3' && normalize(plain(block)).includes('combos tipicos'));
    const cases = [];
    if (start !== -1) {
      for (const block of overview.blocks.slice(start + 1)) {
        if (block.type.startsWith('heading_')) break;
        if (block.type !== 'bulleted_list_item') continue;
        const parts = plain(block).match(/^(.+?):\s*(.+?)\s*→\s*(.+)$/s);
        if (parts) cases.push({ id: blockId(block), goal: parts[1], products: parts[2], result: parts[3] });
      }
    }
    workflow.hidden = !cases.length;
    if (!cases.length) return;
    const previous = example.value;
    example.replaceChildren(...cases.map(item => {
      const option = el('option', '', item.goal);
      option.value = item.id;
      return option;
    }));
    if (cases.some(item => item.id === previous)) example.value = previous;
    example.onchange = updateSteps;
    updateSteps();

    function updateSteps() {
      const item = cases.find(item => item.id === example.value);
      const product = el('div', 'wiki-step');
      product.append(el('span', '', 'Productos'), el('strong', '', item.products));
      const arrow = el('span', 'wiki-step-arrow', '→');
      arrow.setAttribute('aria-hidden', 'true');
      const outcome = el('div', 'wiki-step');
      outcome.append(el('span', '', 'Qué puedes resolver'), el('strong', '', item.result));
      steps.replaceChildren(product, arrow, outcome, jump(item.id, 'Ver detalle en la guía', 'wiki-dive'));
    }
  }

  function addSearchEntries(section, blocks, heading) {
    for (const block of blocks) {
      const value = [plain(block), ...(block.cells ?? []).map(cell => cell.map(run => run.text).join(''))].join(' ').trim();
      if (value && block.type.startsWith('heading_')) heading = stripIcon(value);
      if (value) terms.push({ id: blockId(block), label: heading || section.title, section: section.title, value, search: normalize(value) });
      addSearchEntries(section, block.children ?? [], heading);
    }
  }

  function showResults(reset = true) {
    if (reset) {
      const words = normalize(activeQuery).split(/\s+/).filter(Boolean);
      matches = words.length ? terms.filter(term => words.every(word => term.search.includes(word))) : [];
      shown = 0;
      resultList.replaceChildren();
      results.hidden = !words.length;
      const count = matches.length;
      byId('wiki-result-count').textContent = count === 0 ? 'Sin resultados' : count === 1 ? '1 resultado' : count + ' resultados';
    }
    const row = document.createDocumentFragment();
    for (const result of matches.slice(shown, shown + 12)) {
      const item = el('li');
      const text = result.value.replace(/\s+/g, ' ');
      const firstWord = normalize(activeQuery).split(/\s+/)[0];
      const start = Math.max(0, normalize(text).indexOf(firstWord) - 45);
      const snippet = (start ? '…' : '') + text.slice(start, start + 190) + (text.length > start + 190 ? '…' : '');
      item.append(jump(result.id, result.section === result.label ? result.label : result.section + ' · ' + result.label));
      if (snippet !== result.label) item.append(el('p', '', snippet));
      row.append(item);
    }
    const firstNewResult = row.firstElementChild?.firstElementChild;
    resultList.append(row);
    shown = resultList.children.length;
    more.hidden = shown >= matches.length;
    if (!reset) firstNewResult?.focus();
  }

  function render(documents) {
    const oldAnchor = [...content.querySelectorAll('summary,.guide-heading')].find(element => {
      const rect = element.getBoundingClientRect();
      return rect.height && rect.top >= 0 && rect.top < innerHeight;
    });
    const oldTop = oldAnchor?.getBoundingClientRect().top;
    const active = document.activeElement;
    const activeId = active.closest('summary')?.parentElement.id || active.closest('[id]')?.id;
    const activeJump = active.dataset.wikiJump;
    const open = new Set([...content.querySelectorAll('details[open]')].map(detail => detail.id));
    const sections = chapters(documents);
    setDocuments(documents);
    terms = [];
    const navList = el('div', 'wiki-index-links');
    const fragment = document.createDocumentFragment();
    for (const [position, section] of sections.entries()) {
      const detail = el('details', 'wiki-chapter');
      detail.id = section.id;
      detail.open = version ? open.has(section.id) : position === 0;
      const summary = el('summary', '', section.title);
      const body = el('div', 'wiki-part');
      for (const block of section.blocks) body.append(node(block));
      detail.append(summary, body);
      fragment.append(detail);
      navList.append(jump(section.id, section.title));
      terms.push({ id: section.id, label: section.title, section: section.title, value: section.title, search: normalize(section.title) });
      addSearchEntries(section, section.blocks);
    }
    const latest = sections[0].blocks.find(block => block.type === 'callout' && normalize(plain(block)).includes('ultima actualizacion'));
    if (latest) navList.prepend(jump(blockId(latest), 'Últimas novedades'));
    index.replaceChildren(el('h2', '', 'Capítulos'), navList);
    index.hidden = false;
    content.replaceChildren(fragment);
    content.querySelectorAll('.guide-fold').forEach(detail => { detail.open = open.has(detail.id); });
    renderMap(sections, sections[0]);
    renderWorkflow(sections[0]);
    const source = byId('wiki-source');
    source.href = documents[0].url;
    source.hidden = false;
    form.hidden = false;
    if (activeQuery) showResults();
    if (activeJump) {
      [...document.querySelectorAll('[data-wiki-jump]')].find(link => link.dataset.wikiJump === activeJump)?.focus({ preventScroll: true });
    } else if (active.tagName === 'SUMMARY' && activeId) {
      byId(activeId)?.querySelector('summary')?.focus({ preventScroll: true });
    }
    if (oldAnchor && oldTop != null) {
      const replacement = oldAnchor.tagName === 'SUMMARY' ? byId(oldAnchor.parentElement.id)?.querySelector('summary') : byId(oldAnchor.id);
      if (replacement) scrollBy(0, replacement.getBoundingClientRect().top - oldTop);
    }
  }

  async function load() {
    if (busy) return;
    busy = true;
    reload.disabled = true;
    try {
      const url = new URL('/api/guides/content?guide=wiki', location.origin);
      if (version) url.searchParams.set('version', version);
      const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw Error('wiki unavailable');
      const data = await response.json();
      if (data.schema !== 'commercial-guide/v1' || data.guide !== 'wiki') throw Error('wiki format');
      const documents = data.snapshot?.documents;
      if (data.version !== version) {
        if (!documents?.length) throw Error('wiki edition unavailable');
        render(documents);
        version = data.version;
      }
      if (data.error) status.textContent = 'Última versión guardada. No se pudo consultar Notion.';
      else if (data.pending) status.textContent = 'Actualización en curso. Mientras tanto, puedes consultar la última versión.';
      else status.textContent = 'Verificado en Notion · ' + formatter.format(new Date(data.checkedAt));
      return true;
    } catch {
      status.textContent = version ? 'Sin conexión. Puedes seguir leyendo la última versión cargada.' : 'No se pudo cargar la wiki. Pulsa Recargar para reintentar.';
      return false;
    } finally {
      busy = false;
      reload.disabled = false;
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    activeQuery = query.value.trim();
    showResults();
  });
  query.addEventListener('input', () => {
    if (!query.value.trim() && activeQuery) {
      activeQuery = '';
      showResults();
    }
  });
  more.addEventListener('click', () => showResults(false));
  reload.addEventListener('click', load);
  document.addEventListener('click', event => {
    const anchor = event.target.closest('a[href^="#guide-"]');
    if (!anchor) return;
    const target = byId(anchor.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    for (let parent = target; parent; parent = parent.parentElement) {
      if (parent.tagName === 'DETAILS') parent.open = true;
    }
    const focus = target.tagName === 'DETAILS' ? target.querySelector('summary') : target;
    if (!focus.matches('summary')) focus.tabIndex = -1;
    focus.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  });
  window.aderesoContentReady = load();
  setInterval(() => {
    if (!document.hidden && (!window.frameElement || window.frameElement.getClientRects().length)) load();
  }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
  window.addEventListener('focus', load);
};
