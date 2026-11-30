const studio = 'https://studio.adere.so/#/studio/console/bot/';
const whatsapp = 'https://wa.me/56928704163?text=DEMO-';

const demos = [
  {title:'Ruta Motor · Voz', industry:'Automotriz', type:'Voz', id:2884, scopes:['Leads','Recomendaciones','Agendamiento','WhatsApp'],
    url:'https://ruta-motors-by-adereso.adereso-3974.chatgpt.site/', action:'Solicitar llamada',
    prompt:'Elige un modelo en la landing y pide un test drive durante la llamada.'},
  {title:'Ruta Motor · Ventas y test drive', industry:'Automotriz', type:'Personalizado', id:2876, scopes:['Catálogo','Cotización','Agendamiento'],
    code:'7183488d-ac24-4637-8af9-26874d01c0ba', prompt:'¿Tienes un Mazda 3? Quiero agendar un test drive.'},
  {title:'Shopify · Venta automatizada y postventa', industry:'Ecommerce', type:'Personalizado', id:2746, scopes:['Catálogo','Ventas','Postventa'],
    code:'92646ac1-6257-4665-8f0e-b345b9e020f0', prompt:'Recomiéndame un producto y dime cómo consultar mi pedido.'},
  {title:'Venta híbrida y postventa', industry:'Ecommerce', type:'Personalizado', id:2003, scopes:['Ventas','Postventa','Derivación'],
    code:'9c6b0e82-5051-41cd-b3a1-06bbd9d3b20a', prompt:'Quiero una recomendación y después hablar con un ejecutivo.'},
  {title:'Venta y postventa', industry:'Ecommerce', type:'Paquetizado', id:2844, scopes:['Catálogo','Ventas','Postventa'],
    code:'89e99cbe-dd86-4ab3-8356-60ef6bf16cc5', prompt:'¿Qué productos tienen disponibles?'},
  {title:'Jumpseller · Catálogo y pedidos', industry:'Ecommerce', type:'Personalizado', id:2851, scopes:['Catálogo','Pedidos'],
    prompt:'Busca un producto y consulta su disponibilidad.'},
  {title:'Magento · Catálogo y pedidos', industry:'Ecommerce', type:'Personalizado', id:2857, scopes:['Catálogo','Pedidos'],
    prompt:'Muéstrame productos y explícame cómo revisar mi pedido.'},
  {title:'WooCommerce · Catálogo y pedidos', industry:'Ecommerce', type:'Personalizado', id:2850, scopes:['Catálogo','Pedidos'],
    prompt:'Busca productos de una categoría y consulta su stock.'},
  {title:'Ecommerce · Voz', industry:'Ecommerce', type:'Voz', id:2749, scopes:['Ventas','Postventa'],
    prompt:'Pregunta por un producto y cómo seguir un pedido.'},
  {title:'Reservas y atención de salud', industry:'Salud', type:'Paquetizado', id:2843, scopes:['Atención','Agendamiento'],
    prompt:'¿Qué horas hay para agendar una consulta?'},
  {title:'Reservas y atención de turismo', industry:'Turismo', type:'Paquetizado', id:2842, scopes:['Atención','Agendamiento'],
    code:'d8a89c4f-7918-4433-8af5-af5dc6f10dca', prompt:'Quiero consultar disponibilidad y hacer una reserva.'},
  {title:'Calificación y derivación de leads', industry:'Transversal', type:'Paquetizado', id:2849, scopes:['Leads','Derivación'],
    prompt:'Quiero que me contacten para cotizar.'},
  {title:'Preguntas frecuentes', industry:'Transversal', type:'Paquetizado', id:2847, scopes:['Atención','Preguntas frecuentes'],
    prompt:'¿Qué servicios ofrecen y en qué horario atienden?'},
  {title:'Voz · Asistente comercial', industry:'Transversal', type:'Voz', id:2848, scopes:['Ventas','Agendamiento','Atención'],
    prompt:'Pide ayuda con un producto o consulta por una reserva.'},
];

const search = document.querySelector('#demoSearch');
const industry = document.querySelector('#demoIndustry');
const type = document.querySelector('#demoType');
const scope = document.querySelector('#demoScope');
const clientOnly = document.querySelector('#demoClientOnly');
const results = document.querySelector('#demoResults');
const count = document.querySelector('#demoCount');

function normalize(value) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

function addOptions(select, values) {
  for (const value of new Set(values)) select.add(new Option(value, value));
}

function element(tag, className, content) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (content) item.textContent = content;
  return item;
}

function card(demo) {
  const shareable = Boolean(demo.code || demo.url);
  const item = element('article', 'demo-card' + (demo.id === 2884 ? ' demo-card-voice' : ''));
  const channel = demo.url ? 'Llamada telefónica' : demo.code ? 'WhatsApp' : 'Prueba interna · Studio';
  item.append(element('span', 'demo-card-type', demo.type + ' · ' + channel), element('h3', '', demo.title));

  const tags = element('div', 'demo-tags');
  tags.append(...demo.scopes.map(label => element('span', 'demo-tag', label)));
  item.append(tags, element('p', 'demo-prompt', demo.prompt));
  if (!shareable) item.append(element('p', 'demo-prompt', 'En Studio, pulsa Probar.'));

  const action = element('a', 'demo-action', demo.action || (demo.code ? 'Probar en WhatsApp' : 'Abrir en Studio'));
  action.href = demo.url || (demo.code ? whatsapp + demo.code : studio + demo.id + '/dashboard');
  action.target = '_blank';
  action.rel = 'noopener noreferrer';
  action.setAttribute('aria-label', action.textContent + ' · ' + demo.title);
  item.append(action);
  return item;
}

function render() {
  const terms = normalize(search.value).split(/\s+/).filter(Boolean);
  const visible = demos.filter(demo =>
    (!industry.value || demo.industry === industry.value) &&
    (!type.value || demo.type === type.value) &&
    (!scope.value || demo.scopes.includes(scope.value)) &&
    (!clientOnly.checked || demo.code || demo.url) &&
    terms.every(term => normalize([demo.title, demo.industry, demo.type, ...demo.scopes, demo.prompt].join(' ')).includes(term))
  );
  count.textContent = visible.length === 1 ? '1 demo' : visible.length + ' demos';
  results.replaceChildren();

  for (const category of new Set(visible.map(demo => demo.industry))) {
    const group = element('section', 'demo-group');
    const grid = element('div', 'demo-card-grid');
    grid.append(...visible.filter(demo => demo.industry === category).map(card));
    group.append(element('h2', '', category), grid);
    results.append(group);
  }
  if (!visible.length) results.append(element('p', 'demo-prompt', 'No hay demos con estos filtros.'));
}

addOptions(industry, demos.map(demo => demo.industry));
addOptions(type, ['Personalizado', 'Paquetizado', 'Voz']);
addOptions(scope, [...new Set(demos.flatMap(demo => demo.scopes))].sort((a, b) => a.localeCompare(b, 'es')));
for (const control of [industry, type, scope, clientOnly]) control.addEventListener('change', render);
search.addEventListener('input', render);
const form = search.form;
form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('reset', () => {
  clientOnly.checked = false;
  queueMicrotask(render);
});
render();
