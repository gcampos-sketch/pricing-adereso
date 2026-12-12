import styles from './hub-navigation.css?raw';
import { matchesTool, readPreferences } from './hub-preferences';

export function installHubNavigation(doc: Document, account: string): (() => void) | undefined {
  const rail = doc.getElementById('apprail');
  const grid = doc.getElementById('homeGrid');
  if (!rail || !grid || !account || doc.body.classList.contains('shared-partners')) return;
  const key = 'hub-navigation:v1:' + account;
  let raw = null;
  try { raw = localStorage.getItem(key); } catch { /* Session only */ }
  const { favorites, pinned } = readPreferences(raw);
  const style = doc.createElement('style');
  style.textContent = styles;
  doc.head.append(style);
  doc.body.classList.toggle('hn-fixed', pinned);
  const controller = new AbortController();
  const options = { signal: controller.signal };
  // Paint one continuous backdrop across the rail and each internal document.
  const desktop = doc.defaultView?.matchMedia('(min-width:720px)');
  for (const key of ['pp', 'pb', 'arg', 'op', 'acad', 'wiki']) {
    const frame = doc.querySelector<HTMLIFrameElement>('#' + key + 'Frame');
    if (!frame || !desktop) continue;
    let sheet: HTMLStyleElement | undefined;
    const property = '--hn-' + key;
    const sync = () => {
      const page = frame.contentDocument;
      if (!page?.body || !page.defaultView || page.URL === 'about:blank' || page.readyState !== 'complete') return;
      if (sheet?.ownerDocument !== page) {
        const fill = page.defaultView.getComputedStyle(page.body).background;
        if (!fill || !CSS.supports('background', fill)) return;
        doc.body.style.setProperty(property, fill);
        sheet = page.createElement('style');
        sheet.textContent = '@media screen { body {background:transparent!important} }';
        page.head.append(sheet);
      }
      sheet.disabled = !desktop.matches;
    };
    frame.addEventListener('load', sync, options);
    desktop.addEventListener('change', sync, options);
    controller.signal.addEventListener('abort', () => {
      sheet?.remove();
      doc.body.style.removeProperty(property);
    });
    sync();
  }

  const embed = doc.querySelector<HTMLIFrameElement>('#evFrame');
  if (embed) {
    const syncReports = () => {
      const mode = embed.contentDocument?.body?.dataset['reportNavigation'];
      doc.body.classList.toggle('hn-reports-open', mode === 'embedded-panel' && embed.clientWidth >= 800);
    };
    const reports = new MutationObserver(syncReports);
    const size = new ResizeObserver(syncReports);
    size.observe(embed);
    const watchReports = () => {
      reports.disconnect();
      const body = embed.contentDocument?.body;
      if (body) reports.observe(body, { attributes: true, attributeFilter: ['data-report-navigation'] });
      syncReports();
    };
    embed.addEventListener('load', watchReports, options);
    watchReports();
    controller.signal.addEventListener('abort', () => {
      reports.disconnect();
      size.disconnect();
      doc.body.classList.remove('hn-reports-open');
    });
  }

  function save() {
    try { localStorage.setItem(key, JSON.stringify({ favorites: [...favorites], pinned: doc.body.classList.contains('hn-fixed') })); }
    catch { /* Private browsing can disable storage. */ }
  }
  function button(label: string, cls: string, action: () => void) {
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = label;
    b.onclick = action;
    return b;
  }
  // Mirror only tools mounted in the authenticated rail. Original buttons own routing.
  const catalog = () => Array.from(rail.querySelectorAll<HTMLButtonElement>('.ar-item[data-tool]:not(.soon):not([aria-disabled=true])'), target => ({
    target, id: target.dataset['tool']!, name: target.querySelector('b')?.textContent || target.ariaLabel || '',
    external: !!target.querySelector('.ar-ext'),
    group: target.closest('.ar-group')?.getAttribute('aria-label') || '',
  }));
  type Tool = ReturnType<typeof catalog>[number];
  const dialog = doc.createElement('dialog');
  dialog.className = 'hn-dialog';
  dialog.setAttribute('aria-label', 'Buscar en el Hub');
  const input = doc.createElement('input');
  input.type = 'search';
  input.placeholder = 'Buscar herramienta o guía…';
  input.setAttribute('aria-label', 'Buscar herramienta o guía');
  const results = doc.createElement('div');
  results.className = 'hn-results';
  const head = doc.createElement('div');
  head.className = 'hn-head';
  head.append(input, button('Cerrar', 'hn-control', () => dialog.close()));
  dialog.append(head, results);
  doc.body.append(dialog);
  const home = doc.createElement('div');
  home.className = 'hn-home';
  grid.before(home);
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
  const show = () => {
    if (dialog.open) return;
    input.value = '';
    populate();
    dialog.showModal();
    input.focus();
    results.scrollTop = 0;
  };
  const open = (tool: Tool) => {
    dialog.close();
    tool.target.click();
  };
  function bookmark(tool: Tool) {
    const b = button('', 'hn-bookmark', () => {
      if (favorites.has(tool.id)) favorites.delete(tool.id); else favorites.add(tool.id);
      save();
      for (const control of doc.querySelectorAll<HTMLButtonElement>('.hn-bookmark')) {
        if (control.dataset['favorite'] === tool.id) sync(control);
      }
      refreshFavorites();
    });
    function sync(control: HTMLButtonElement) {
      const selected = favorites.has(tool.id);
      control.title = (selected ? 'Quitar de favoritos · ' : 'Agregar a favoritos · ') + tool.name;
      control.setAttribute('aria-label', control.title);
      control.setAttribute('aria-pressed', String(selected));
    }
    b.dataset['favorite'] = tool.id;
    sync(b);
    return b;
  }
  function populate() {
    results.replaceChildren();
    for (const tool of catalog()) {
      if (!matchesTool(input.value, tool)) continue;
      const row = doc.createElement('div');
      row.className = 'hn-result';
      const link = button(tool.name + (tool.external ? ' ↗' : ''), 'hn-link', () => open(tool));
      const group = doc.createElement('small');
      group.textContent = tool.group;
      link.append(group);
      row.append(link, bookmark(tool));
      results.append(row);
    }
    if (!results.childElementCount) results.textContent = 'Sin resultados. Prueba con otro nombre.';
  }
  input.oninput = populate;
  dialog.onkeydown = e => {
    if (e.isComposing) return;
    const links = Array.from(results.querySelectorAll<HTMLButtonElement>('.hn-link'));
    if (e.key === 'Enter' && e.target === input) links[0]?.click();
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const index = links.findIndex(b => b === doc.activeElement);
    const next = index + (e.key === 'ArrowDown' ? 1 : -1);
    (links[next] ?? input).focus();
  };
  function refreshFavorites() {
    home.replaceChildren(button('Buscar en el Hub    ' + shortcut, 'hn-control', show));
    rail!.querySelector('.hn-favs')?.remove();
    const section = doc.createElement('div');
    section.className = 'hn-favs';
    const label = doc.createElement('span');
    label.className = 'ar-group-label';
    label.textContent = 'Favoritos';
    section.append(label);
    for (const tool of catalog()) {
      if (!favorites.has(tool.id)) continue;
      const link = button(tool.name + (tool.external ? ' ↗' : ''), 'hn-control hn-saved', () => open(tool));
      home.append(link);
      section.append(button(link.textContent!, 'hn-control hn-saved', () => open(tool)));
    }
    if (section.childElementCount > 1) rail!.querySelector('.ar-sections')?.prepend(section);
  }
  function decorate() {
    const brand = rail!.querySelector('.ar-brand');
    if (!brand || rail!.querySelector('.hn-top')) return;
    const top = doc.createElement('div');
    top.className = 'hn-top';
    brand.before(top);
    const pin = button('', 'hn-control hn-pin', () => {
      doc.body.classList.toggle('hn-fixed');
      syncPin();
      save();
    });
    function syncPin() {
      const fixed = doc.body.classList.contains('hn-fixed');
      pin.title = fixed ? 'Soltar barra' : 'Fijar barra';
      pin.setAttribute('aria-label', pin.title);
      pin.setAttribute('aria-pressed', String(fixed));
    }
    syncPin();
    top.append(brand, pin);
    const search = button('', 'hn-search', show);
    search.setAttribute('aria-label', 'Buscar en el Hub');
    const caption = doc.createElement('span');
    caption.textContent = 'Buscar    ' + shortcut;
    search.append(caption);
    top.after(search);
    for (const tool of catalog()) {
      const row = doc.createElement('div');
      row.className = 'hn-row';
      tool.target.before(row);
      const text = doc.createElement('span');
      text.className = 'hn-name';
      text.textContent = tool.name + (tool.external ? ' ↗' : '');
      tool.target.append(text);
      row.append(tool.target, bookmark(tool));
    }
    refreshFavorites();
    if (dialog.open) populate();
  }
  const observer = new MutationObserver(decorate);
  observer.observe(rail, { childList: true });
  decorate();
  let hoverTimer: ReturnType<typeof setTimeout> | undefined;
  rail.addEventListener('pointerleave', () => {
    clearTimeout(hoverTimer);
    if (!rail.matches(':focus-visible') && !rail.querySelector(':focus-visible')) rail.classList.add('hn-hide');
  }, options);
  rail.addEventListener('focusin', () => {
    if (rail.querySelector(':focus-visible')) rail.classList.remove('hn-hide');
  }, options);
  // Allow brief crossings from Reports without covering the active report menu.
  rail.addEventListener('pointerenter', event => {
    clearTimeout(hoverTimer);
    if (event.pointerType === 'mouse' && rail.querySelector('[data-tool="dashboard"][aria-current="page"]')
        && !rail.querySelector(':focus-visible')) {
      rail.classList.add('hn-hide');
      hoverTimer = setTimeout(() => rail.classList.remove('hn-hide'), 320);
    } else rail.classList.remove('hn-hide');
  }, options);
  rail.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      clearTimeout(hoverTimer);
      rail.querySelector<HTMLButtonElement>('.ar-brand')?.focus();
      rail.classList.add('hn-hide');
    } else rail.classList.remove('hn-hide');
  }, options);
  const shortcutHandler = (e: KeyboardEvent) => {
    if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'k') return;
    e.preventDefault();
    show();
  };
  // Keyboard events do not bubble from dashboard and guide frames.
  const seen = new WeakSet<Document>();
  function listen(child: Document | null) {
    if (!child || seen.has(child)) return;
    seen.add(child);
    child.addEventListener('keydown', shortcutHandler, options);
    child.addEventListener('load', e => {
      const frame = e.target as HTMLIFrameElement | null;
      if (frame?.tagName === 'IFRAME') listen(frame.contentDocument);
    }, { ...options, capture: true });
    child.querySelectorAll('iframe').forEach(f => listen(f.contentDocument));
  }
  listen(doc);
  window.addEventListener('keydown', shortcutHandler, options);
  return () => {
    clearTimeout(hoverTimer);
    controller.abort();
    observer.disconnect();
    dialog.remove();
    home.remove();
    style.remove();
    doc.body.classList.remove('hn-fixed');
    rail.querySelectorAll('.hn-row').forEach(row => row.replaceWith(...row.querySelectorAll('.ar-item')));
    rail.querySelectorAll('.hn-name,.hn-favs,.hn-search').forEach(el => el.remove());
    const top = rail.querySelector('.hn-top');
    if (top) top.replaceWith(...top.querySelectorAll('.ar-brand'));
  };
}
