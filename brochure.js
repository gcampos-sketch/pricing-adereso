(()=>{
function deskAnalytics(){
 const number=(n,suffix='')=>`<strong class="br-da-number" style="--br-end:${n}" aria-label="${n}${suffix}"><i aria-hidden="true"></i>${suffix}</strong>`;
 const chart=(lines)=>`<svg class="br-da-chart" viewBox="0 0 400 180" role="img" aria-label="Evolución ilustrativa de la atención"><g class="br-da-grid">${[20,60,100,140].map(y=>`<path d="M28 ${y}H390"/>`).join('')}</g><g class="br-da-axis"><text x="0" y="24">100</text><text x="8" y="104">50</text><text x="15" y="144">0</text><text x="28" y="172">09:00</text><text x="185" y="172">12:00</text><text x="355" y="172">15:00</text></g>${lines.map(([color,d])=>`<path class="br-da-curve" pathLength="1" stroke="${color}" d="${d}"/>`).join('')}</svg>`;
 return `<section class="br-desk-analytics" data-demo-show="17" aria-label="Analítica de atención"><header><div><small>ANALÍTICA · VISTA DE ADMINISTRADOR</small><h4>Del ticket #1042 a la operación del día</h4></div><span>Hoy · Todos los canales</span></header><div class="br-da-charts"><article><h5>Detalle de tickets</h5><div class="br-da-metrics"><div><small>Creados</small>${number(128)}</div><div><small>Cerrados</small>${number(104)}</div><div><small>Ignorados</small>${number(8)}</div></div>${chart([['#8cbb9f','M28 140C60 140 65 112 95 118S145 70 180 82S220 30 255 48S320 20 390 28'],['#c5af78','M28 145C65 145 75 130 98 132S145 99 180 102S230 72 255 80S325 48 390 48'],['#a396c8','M28 147C100 146 130 138 180 140S270 126 310 132S360 123 390 127']])}<footer><span style="--line:#8cbb9f">Creados</span><span style="--line:#c5af78">Cerrados</span><span style="--line:#a396c8">Ignorados</span></footer></article><article><h5>Tasas de atención</h5><div class="br-da-metrics"><div><small>Entrada</small>${number(16,' /h')}</div><div><small>Salida</small>${number(14,' /h')}</div></div>${chart([['#8cbb9f','M28 130C55 125 65 65 100 85S145 110 180 70S235 100 270 55S345 75 390 30'],['#a396c8','M28 142C65 140 75 100 105 110S150 130 185 95S240 117 275 80S345 100 390 55']])}<footer><span style="--line:#8cbb9f">Entrantes</span><span style="--line:#a396c8">Salientes</span></footer></article><article><h5>Calidad de la atención</h5><div class="br-da-metrics"><div><small>Primera respuesta</small>${number(2,' min')}</div><div><small>Tickets en SLA</small>${number(96,'%')}</div></div>${chart([['#c5af78','M28 45C70 45 80 60 110 50S165 35 200 40S250 28 285 32S345 20 390 25']])}<footer><span style="--line:#c5af78">Cumplimiento de SLA</span></footer></article></div><div class="br-da-queues br-da-insights"><article class="br-da-executive-times"><h5>Tiempos medios por ejecutivo</h5><p>Tiempo de atención · Hoy</p>${[['Sofía','Logística',6,60],['Tomás','Ventas',4,40],['Pedro','Postventa',8,80]].map(([name,department,minutes,width])=>`<div class="br-da-person"><span class="br-da-person-avatar">${name[0]}</span><span><b>${name}</b><small>${department}</small></span>${number(minutes,' min')}<span class="br-da-bar"><i style="width:${width}%"></i></span></div>`).join('')}</article><article class="br-da-metadata"><h5>¿Por qué te contactan?</h5><p>Metadatos registrados durante la conversación</p>${[['Cambio de fecha de retiro',42],['Estado del pedido',35],['Solicitud de boleta',23]].map(([label,value])=>`<div class="br-da-meta-row"><span>${label}</span>${number(value,'%')}<span class="br-da-bar"><i style="width:${value}%"></i></span></div>`).join('')}<footer><small>ETIQUETAS MÁS USADAS</small><span>Retiro en tienda</span><span>Cambio de fecha</span><span>Postventa</span></footer></article></div><p class="br-da-note">Ejemplo ilustrativo · Volumen, tiempos por ejecutivo y motivos de contacto en una misma vista.</p></section>`;
}

/* Client-facing brochure. Illustrative journeys contain no live customer data. */

const pdfScriptUrl=new URL('brochure-pdf.js',document.currentScript.src).href;
let pdfLoader;
const publicView=document.documentElement.dataset.brochurePublic==='true';
const stages=[
 {name:'Centraliza',product:'Desk'},
 {name:'Agentes IA',product:'Studio'},
 {name:'Conecta al humano',product:'Desk + Studio'},
 {name:'Activa conversaciones',product:'Engage'},
 {name:'Escucha y mejora',product:'Experience'}
];
const implementation=[
 {name:'Alineamos',label:'Kick off',title:'Acordamos qué mejorar y cómo medirlo.',copy:'Partimos por tu operación: casos de uso, reglas, alcance y métricas de éxito. Una contraparte de tu equipo y nuestro responsable de proyecto coordinan el trabajo.',adereso:'Diseño del proceso, plan de trabajo y coordinación del proyecto.',client:'Prioridades, responsables y criterios de éxito.',portal:'Objetivos y alcance del proyecto',items:['Casos de uso priorizados','Responsables definidos','Métricas de éxito acordadas'],note:'Un punto de partida compartido para todo el equipo.'},
 {name:'Construimos',label:'Conocimiento e integraciones',title:'Tu conocimiento se convierte en una operación conectada.',copy:'Reunimos la información del negocio, configuramos canales y construimos los flujos e integraciones acordados para que el agente pueda actuar.',adereso:'Configuración de canales, desarrollo del agente e integraciones.',client:'Documentos, políticas, flujos y accesos a los sistemas necesarios.',portal:'Onboarding y documentación',items:['Documentos y políticas del negocio','Canales y flujos del agente','Información de APIs e integraciones'],note:'Todo centralizado para evitar información dispersa y acelerar el desarrollo.'},
 {name:'Validamos',label:'Pruebas y ajustes',title:'Probamos con tus casos antes de salir a producción.',copy:'Tu equipo prueba el agente, reporta observaciones y valida los ajustes. Nuestro equipo hace seguimiento de los cambios dentro del alcance acordado.',adereso:'Pruebas, correcciones y seguimiento de observaciones.',client:'Validación de respuestas, reglas de negocio y derivaciones.',portal:'Validación y solicitudes',items:['Prueba: consulta del estado de un pedido','Ajuste: tono y claridad de la respuesta','Validación: derivación al equipo correcto'],note:'Cada observación tiene seguimiento; la validación queda visible.'},
 {name:'Activamos',label:'Puesta en marcha',title:'Tu equipo aprende a operar y arrancamos con seguimiento.',copy:'Capacitamos a los equipos según su rol, coordinamos la puesta en marcha y acompañamos la marcha blanca para revisar el comportamiento de la solución.',adereso:'Onboarding, coordinación de la salida y sesiones de marcha blanca según plan.',client:'Participación en la capacitación y revisión de la operación inicial.',portal:'Avance y puesta en marcha',items:['Capacitación por rol','Revisión previa a la activación','Seguimiento de marcha blanca'],note:'La puesta en marcha es un hito acompañado, con próximos pasos claros.'},
 {name:'Mejoramos',label:'Acompañamiento continuo',title:'Seguimos contigo después de la puesta en marcha.',copy:'Revisamos las métricas acordadas, recogemos feedback y priorizamos mejoras para que la solución evolucione con tu operación.',adereso:'Acompañamiento, revisión de resultados y mejoras según el servicio contratado.',client:'Feedback de la operación y prioridades del negocio.',portal:'Métricas y mejora continua',items:['Revisión de los KPIs acordados','Feedback del equipo y de clientes','Priorización de próximos ajustes'],note:'Lo aprendido en la operación define la siguiente mejora.'}
];
const swarmMissions=[
 {name:'Compra + reserva',channel:'WhatsApp',source:'wa',request:'«Quiero comprar y reservar un retiro.»',steps:[
  {title:'Un cliente escribe. La operación se activa.',copy:'La conversación entra desde WhatsApp con su canal e historial. El coordinador identifica qué necesita el cliente.',nodes:['coordinator'],edges:['wa-in'],owner:'Coordinador IA',action:'Identificar compra y retiro'},
  {title:'El coordinador elige al especialista.',copy:'El agente de ventas toma la conversación. Cada agente tiene su conocimiento, sus herramientas y un objetivo claro.',nodes:['coordinator','sales'],edges:['to-sales'],owner:'Agente IA · Ventas',action:'Consultar productos y disponibilidad'},
  {title:'La IA trabaja con tus sistemas.',copy:'El agente consulta catálogo y stock mediante la integración configurada. Responde con información del negocio.',nodes:['sales','systems'],edges:['sales-system'],owner:'Agente IA · Ventas',action:'Información de catálogo y stock'},
  {title:'Los agentes colaboran entre sí.',copy:'Ventas consulta al agente de reservas para encontrar un horario de retiro. El contexto acompaña la consulta y vuelve al agente que atiende.',nodes:['sales','booking','systems'],edges:['sales-booking','booking-sales','booking-system'],owner:'Ventas + Reservas',action:'Coordinar producto y horario de retiro'},
  {title:'Una experiencia continua para el cliente.',copy:'El agente entrega el resultado de la consulta y la reserva confirmada por el sistema. Si se requiere una excepción, las reglas pueden llevar el caso a Ventas.',nodes:['sales','booking'],edges:['booking-sales'],owner:'Agente IA · Ventas',action:'Compra orientada · retiro coordinado'}]},
 {name:'Reserva + voz',channel:'Webchat',source:'web',request:'«Quiero reservar. ¿Pueden llamarme?»',steps:[
  {title:'La intención de reservar llega por tu canal.',copy:'El cliente pide una reserva. La plataforma conserva la conversación y el coordinador identifica el proceso adecuado.',nodes:['coordinator'],edges:['web-in'],owner:'Coordinador IA',action:'Identificar reserva y preferencia de contacto'},
  {title:'El agente de reservas toma el caso.',copy:'Recoge los datos necesarios para consultar disponibilidad y preparar la atención por voz según el canal configurado.',nodes:['coordinator','booking'],edges:['to-booking'],owner:'Agente IA · Reservas',action:'Preparar la reserva y el contacto'},
  {title:'Consulta disponibilidad en tu agenda.',copy:'La IA usa las operaciones de reserva conectadas. Las horas y las confirmaciones provienen de tu sistema.',nodes:['booking','systems'],edges:['booking-system'],owner:'Agente IA · Reservas',action:'Consultar horarios disponibles'},
  {title:'La conversación también puede continuar por voz.',copy:'Con el canal habilitado y el permiso del contacto, un agente de voz puede llamar para confirmar una reserva o realizar el seguimiento acordado.',nodes:['booking','voice'],edges:['to-voice'],owner:'Agente IA · Voz',action:'Simulación: confirmar fecha y horario',voice:true},
  {title:'Lo hablado sigue siendo parte del caso.',copy:'La confirmación se conserva en la conversación. Si surge una excepción, el equipo de Reservas puede continuar con la información recopilada.',nodes:['voice','booking'],edges:['voice-booking'],owner:'Agente IA · Reservas',action:'Reserva confirmada · continuidad del caso'}]},
 {name:'Reclamo + humano',channel:'Instagram',source:'ig',request:'«Mi pedido llegó dañado. Necesito ayuda.»',steps:[
  {title:'Cada canal llega a la misma operación.',copy:'El reclamo entra por Instagram. Se conserva su origen y el historial para gestionar el caso en Adereso Desk.',nodes:['coordinator'],edges:['ig-in'],owner:'Coordinador IA',action:'Identificar un reclamo de postventa'},
  {title:'El coordinador activa al agente correcto.',copy:'Postventa recoge los antecedentes del pedido. La IA conoce cuándo puede resolver y cuándo debe escalar según las reglas configuradas.',nodes:['coordinator','support'],edges:['to-support'],owner:'Agente IA · Postventa',action:'Recopilar pedido y motivo del reclamo'},
  {title:'Los antecedentes quedan preparados.',copy:'El agente consulta el pedido y reúne el contexto necesario para que el cliente no tenga que repetir su problema.',nodes:['support','systems'],edges:['support-system'],owner:'Agente IA · Postventa',action:'Pedido + motivo + historial'},
  {title:'Una excepción activa la derivación humana.',copy:'Una solicitud que requiere criterio humano pasa al departamento de Postventa. La asignación puede usar canal, motivo, disponibilidad y carga.',nodes:['support','dept-support'],edges:['support-human'],owner:'Departamento · Postventa',action:'Asignar al equipo según la casuística'},
  {title:'Sofía recibe el caso. El cliente continúa.',copy:'Sofía ve el pedido, el motivo y los mensajes previos en Desk. Atiende la excepción desde su departamento y conserva el canal del cliente.',nodes:['dept-support'],edges:['support-human'],owner:'Sofía · Postventa',action:'Atención humana con contexto completo'}]}
];
function agentCloud(seed,count=180,radius=64){return Array.from({length:count},(_,i)=>{const angle=i*2.39996+seed,r=Math.sqrt((i+.5)/count)*radius,w=1+.1*Math.sin(angle*3+seed),x=Math.cos(angle)*r*w,y=Math.sin(angle)*r*(.88+.08*Math.cos(angle*2));return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${(i%7===0?2.15:1+(i%3)*.23).toFixed(2)}" opacity="${(.3+(i%7)/10).toFixed(2)}"/>`;}).join('');}
function swarmOrb(id,x,y,label,subtitle,seed,large=false){return `<g class="br-swarm-node" data-swarm-node="${id}" transform="translate(${x} ${y})"><circle class="br-orb-halo" r="${large?114:100}" fill="url(#br-orb-glow)"/><circle class="br-orb-boundary" r="${large?77:70}"/><circle class="br-orb-orbit" r="${large?86:79}"/><g class="br-agent-cloud" style="--br-orbit:${12+seed*2}s">${agentCloud(seed,large?260:190,large?71:63)}</g><circle class="br-orb-center" r="${large?10:8}"/><text class="br-swarm-node-title" text-anchor="middle" y="96">${label}</text><text class="br-swarm-node-sub" text-anchor="middle" y="118">${subtitle}</text><text class="br-node-owner" text-anchor="middle" y="-94">ATIENDE ESTE CASO</text></g>`;}
const swarmPaths={
 "wa-in": "M145 42 C145 95 420 30 475 110",
 "ig-in": "M380 42 C380 70 465 65 487 105",
 "mail-in": "M620 42 C620 70 535 65 513 105",
 "web-in": "M855 42 C855 95 580 30 525 110",
 "to-sales": "M445 218 C355 245 265 250 225 300",
 "to-booking": "M500 250 L500 290",
 "to-support": "M555 218 C645 245 735 250 775 300",
 "sales-system": "M268 335 C380 235 685 100 850 190",
 "booking-system": "M555 315 C650 225 745 190 850 205",
 "support-system": "M850 312 C895 290 910 275 900 230",
 "sales-booking": "M270 355 C330 305 390 305 430 350",
 "booking-sales": "M430 382 C370 430 310 430 270 388",
 "to-voice": "M449 315 C360 230 280 160 205 200",
 "voice-booking": "M205 220 C290 290 380 250 450 310",
 "sales-human": "M200 440 L200 545",
 "booking-human": "M500 440 L500 545",
 "support-human": "M800 440 L800 545"
};
function swarmGraph(){return `<svg class="br-swarm-svg" viewBox="0 0 1000 710" role="img" aria-label="Un coordinador conecta canales con agentes especializados, sistemas, voz y departamentos humanos"><defs><marker id="br-transfer-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M1 1L8 5L1 9" fill="none" stroke="#ffd540" stroke-width="1.6"/></marker><radialGradient id="br-orb-glow"><stop stop-color="#ffd540" stop-opacity=".2"/><stop offset="1" stop-color="#ffd540" stop-opacity="0"/></radialGradient><radialGradient id="br-swarm-atmosphere"><stop stop-color="#ffd540" stop-opacity=".055"/><stop offset="1" stop-color="#ffd540" stop-opacity="0"/></radialGradient></defs><ellipse cx="500" cy="280" rx="430" ry="280" fill="url(#br-swarm-atmosphere)"/>
<g class="br-swarm-dust" aria-hidden="true">${Array.from({length:55},(_,i)=>`<circle cx="${25+(i*137)%950}" cy="${75+(i*71)%470}" r="${i%4===0?1.5:.8}" fill="#fff" opacity="${.04+(i%5)*.025}"/>`).join('')}</g>
<g class="br-swarm-connections">${Object.entries(swarmPaths).map(([key,path],i)=>`<g data-swarm-edge="${key}" class="br-swarm-edge"><path d="${path}" marker-end="url(#br-transfer-arrow)"/><circle r="3" class="br-signal"><animateMotion dur="2.4s" begin="${(i%3)*.3}s" repeatCount="indefinite" path="${path}"/></circle><circle r="1.8" class="br-signal"><animateMotion dur="2.4s" begin="${1.2+(i%3)*.3}s" repeatCount="indefinite" path="${path}"/></circle></g>`).join('')}</g>
${[['wa',145,'WhatsApp','#52ce5e'],['ig',380,'Instagram','#e99bdb'],['mail',620,'Email','#9abfff'],['web',855,'Webchat','#ffd540']].map(([id,x,name,color])=>`<g data-swarm-source="${id}" class="br-swarm-source" transform="translate(${x} 27)"><rect x="-76" y="-21" width="152" height="42" rx="21"/><circle cx="-48" r="3" fill="${color}"/><text text-anchor="middle" x="7" y="5">${name}</text></g>`).join('')}
${swarmOrb('coordinator',500,170,'Coordinador IA','Entiende · decide · conecta',1,true)}
${swarmOrb('sales',200,365,'Agente de ventas','Productos · compra',2)}${swarmOrb('booking',500,365,'Agente de reservas','Agenda · disponibilidad',3)}${swarmOrb('support',800,365,'Agente de postventa','Pedidos · excepciones',4)}
<g data-swarm-node="systems" class="br-swarm-systems" transform="translate(900 195)"><rect x="-75" y="-35" width="150" height="70" rx="13"/><text text-anchor="middle" y="-5">Tus sistemas</text><text class="br-swarm-node-sub" text-anchor="middle" y="15">CRM · Catálogo · Agenda</text><circle cx="56" cy="-21" r="3"/></g>
<g class="br-voice-link" data-swarm-node="voice" transform="translate(150 195)"><circle r="48" class="br-voice-halo"/><g class="br-agent-cloud" style="--br-orbit:19s">${agentCloud(5,120,43)}</g><g class="br-voice-wave">${Array.from({length:11},(_,i)=>`<rect x="${-27+i*5}" y="${-(5+Math.sin(i*1.8)**2*18)/2}" width="2.5" height="${5+Math.sin(i*1.8)**2*18}" rx="1.25" style="--br-wave:${i*.09}s"/>`).join('')}</g><text text-anchor="middle" y="64" class="br-swarm-node-title">Agente de voz</text><text text-anchor="middle" y="82" class="br-swarm-node-sub">Seguimiento · confirmación</text></g>
${[['dept-sales',200,622,'Ventas'],['dept-booking',500,622,'Reservas'],['dept-support',800,622,'Postventa']].map(([id,x,y,name])=>`<g data-swarm-node="${id}" class="br-swarm-department" transform="translate(${x} ${y})"><rect x="-115" y="-52" width="230" height="116" rx="18"/><g class="br-human-avatar" transform="translate(-76 -1)"><circle r="25"/><circle class="br-human-head" cy="-7" r="7"/><path d="M-12 15v-3a12 12 0 0 1 24 0v3"/></g><text x="-37" y="-23" class="br-department-label" data-human-status>EQUIPO HUMANO</text><text x="-37" y="4" class="br-department-title">${name}</text><text x="-37" y="25" class="br-human-name">${id==='dept-support'?'Sofía y su equipo':'Equipo de '+name.toLowerCase()}</text><text x="91" y="45" text-anchor="middle" class="br-department-infinity">∞</text><text x="-95" y="49" class="br-human-seats">Usuarios ilimitados</text></g>`).join('')}
<g class="br-swarm-case" data-br-swarm-case><rect x="-47" y="-11" width="94" height="22" rx="11"/><circle cx="-31" cy="0" r="2"/><text text-anchor="middle" x="6" y="3" data-br-swarm-case-label></text></g></svg>`;}

const paths={download:'M12 3v12 M7 10l5 5 5-5 M5 16v5h14v-5',activity:'M21 12a9 9 0 1 1-2.6-6.4 M21 3v6h-6 M12 7v5l3 2',shield:'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z M9 12l2 2 4-4',share:'M12 16V3 M8 7l4-4 4 4 M5 10v10h14V10',inbox:'M4 4h16v16H4z M4 13h5l2 3h2l2-3h5',spark:'m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z',people:'M15 20v-2a5 5 0 0 0-10 0v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M18 6a3 3 0 0 1 0 6 M18 15a5 5 0 0 1 3 5',send:'m3 3 18 9-18 9 3-9z M6 12h15',chart:'M4 3v17h17 M8 15l4-5 4 2 5-7',arrow:'M4 12h16 M14 6l6 6-6 6'};
paths.ai='m10 3 2.1 5.9L18 11l-5.9 2.1L10 19l-2.1-5.9L2 11l5.9-2.1L10 3z M19 2l.9 2.6L22.5 5.5l-2.6.9L19 9l-.9-2.6-2.6-.9 2.6-.9L19 2z';
paths.feedback='M21 11a8 8 0 0 1-8 8H8l-5 3v-6a8 8 0 1 1 18-5z M8 10h.01 M15 10h.01 M8 14q3.5 3 7 0';
const icon=(k)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;

paths.industryAuto='M5 16H3v-3l2.4-2.2L7.2 7h9.6l1.8 3.8L21 13v3h-2M9 16h6M5.4 10.8h13.2 M5 16a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M15 16a2 2 0 1 0 4 0 2 2 0 1 0-4 0';
paths.industryRetail='M3 9h18l-1-4H4L3 9z M5 9v11h14V9 M9 20v-6h6v6';
paths.industryEnergy='M13 2 4 13h7l-1 9 10-12h-8l1-8z';
paths.industryFood='M4 4v5a3 3 0 0 0 6 0V4 M7 4v16 M17 20V4c-2 1-3 3-3 6v3h3';
const storyBase='https://adereso.ai/casos-de-exitos';
const stories=[
 {id:'falabella',name:'Falabella.com',sector:'Retail y comercio electrónico',icon:'industryRetail',
  challenge:'Cada unidad de negocio atendía por separado. Un cliente podía terminar en el equipo equivocado y tener que explicar su caso otra vez.',
  solution:'Falabella.com reunió los canales en Desk y mantuvo un grupo por negocio. Los equipos pueden transferir la conversación con su historial.',
  metrics:[['15×','más rápida la primera respuesta'],['99 %','de los tickets clasificados']]},
 {id:'chilquinta',name:'Chilquinta',sector:'Energía y servicios básicos',icon:'industryEnergy',
  challenge:'Con más de 40.000 tickets al mes, las preguntas frecuentes competían por tiempo de atención con las urgencias eléctricas.',
  solution:'El asistente de WhatsApp consulta los datos del suministro para resolver solicitudes habituales y priorizar los casos críticos.',
  metrics:[['98,5 %','de consultas automatizadas en WhatsApp'],['80 mil','interacciones automáticas al mes']]},
 {id:'nutrisco',name:'Nutrisco',sector:'Alimentos',icon:'industryFood',
  challenge:'Una duda sobre un producto fuera del horario de atención podía dejar una compra a medias.',
  solution:'Nutrisco conectó la postventa con sus canales de atención e incorporó IA para responder también de noche. En un caso, una respuesta a las diez de la noche permitió recuperar la venta.',
  metrics:[['Más del 70 %','de los casos resueltos automáticamente'],['24/7','atención para consultas frecuentes']]},
 {id:'cencosud',name:'Cencosud',sector:'Retail',icon:'industryRetail',
  challenge:'Los ejecutivos clasificaban a mano todos los mensajes, incluso el spam, antes de poder atender.',
  solution:'Cencosud incorporó filtros y automatizó la clasificación para que los ejecutivos dedicaran más tiempo a resolver solicitudes.',
  metrics:[['75 %','menos tiempo de respuesta'],['6×','productividad por ejecutivo']]},
 {id:'lena-y-cia',name:'Lena & Cia',sector:'Servicios legales',icon:'people',
  challenge:'La cantidad de interesados superaba la capacidad del equipo para contactarlos y agendar una cita.',
  solution:'El estudio identificó dónde se demoraba el primer contacto y coordinó el agendamiento entre ejecutivos.',
  metrics:[['Menos de 5 min','para contactar a un interesado'],['2 a 3 días','para implementar mejoras, según Jorge Lena']]},
 {id:'walmart',name:'Walmart Chile',sector:'Retail',icon:'industryRetail',
  challenge:'El crecimiento del comercio electrónico exigía atender más conversaciones sin alargar la espera.',
  solution:'Walmart combinó sus asistentes con la atención humana y usó encuestas posteriores para seguir la calidad del servicio.',
  metrics:[['98 %','de cumplimiento de plazos de servicio'],['5 min','de atención en promedio']]},
 {id:'sodimac',name:'Sodimac',sector:'Mejoramiento del hogar',icon:'industryRetail',
  challenge:'El equipo necesitaba acompañar decisiones de compra por mensajería y mantener la continuidad en postventa.',
  solution:'Sodimac sumó WhatsApp a su operación en redes sociales. Los equipos asesoran en la compra y revisan el resultado de los envíos.',
  metrics:[['≈50 %','de crecimiento en ventas asistidas por WhatsApp'],['87–91 %','de satisfacción en WhatsApp']]},
 {id:'grupo-k',name:'Grupo K',sector:'Retail',icon:'industryRetail',
  challenge:'La primera respuesta tardaba hasta 100 minutos y las consultas podían requerir a varias áreas.',
  solution:'Grupo K segmentó las solicitudes y empezó a derivarlas entre áreas dentro de la misma conversación.',
  metrics:[['1,8 min','hasta la primera respuesta'],['85 %','de cumplimiento de plazos de servicio']]}
];
const businessCases=[
 {id:'ecommerce',name:'Ecommerce',icon:'industryRetail',summary:'Convertir y recuperar carritos.',
  steps:[['Carrito pendiente','Una clienta deja una cafetera en su carrito porque desconoce el costo del envío.'],['Seguimiento','Con su autorización, la tienda le escribe por WhatsApp y resuelve la duda sobre el despacho.'],['Compra','La clienta recibe el enlace a su carrito y retoma el pago sin repetir la búsqueda.']]},
 {id:'automotriz',name:'Automotriz',icon:'industryAuto',summary:'Responder a todos los leads.',simulator:'https://simulador-inmobiliario-adereso.adereso-3974.chatgpt.site/'},
 {id:'servicios',name:'Servicios básicos',icon:'industryEnergy',summary:'Resolver dudas sobre cobros.',
  steps:[['Consulta','Un cliente pregunta por qué su cuenta subió este mes.'],['Explicación','Tras validar su identidad, el asistente compara el consumo y los cargos de las dos últimas boletas.'],['Resolución','El cliente puede ir al portal de pago o pedir una revisión con un ejecutivo que recibe el historial.']]}
];
function resourceButton(id,cls,content){
 return `<button type="button" class="${cls}" data-br-resource="${id}" aria-haspopup="dialog" aria-controls="br-resource">${content}</button>`;
}
function businessCaseCard(item){
 return `<li>${resourceButton(item.id,'br-business-case-link',`${icon(item.icon)}<span><strong>${item.name}</strong><small>${item.summary}</small></span><span class="br-case-status">${item.simulator?'Simular':'Ver ejemplo'} ${icon('arrow')}</span>`)}</li>`;
}
function brochureIndustries(){
 if (publicView) return '';
 const cards=stories.slice(0,3).map(s=>`<li>${resourceButton(s.id,'br-story-link',`${icon(s.icon)}<span><strong>${s.sector}</strong><small>${s.name}</small></span>`)}</li>`).join('');
 return `<section class="br-industry-section" aria-labelledby="br-industry-title">
  <h3 id="br-industry-title">Casos de éxito por industria</h3>
  <ul class="br-industry-list">${cards}<li>${resourceButton('all','br-industry-all',`<strong>Ver todos los casos de éxito</strong>${icon('arrow')}`)}</li></ul>
 </section>`;
}
function resourceMarkup(){
 return `<dialog class="br-resource" id="br-resource" aria-labelledby="br-resource-title">
  <header><div><span class="br-kicker"></span><h2 id="br-resource-title" tabindex="-1"></h2></div>
  <button type="button" data-close-resource aria-label="Cerrar ventana" autofocus>×</button></header>
  <div class="br-resource-body"></div>
  <footer><button type="button" data-br-resource="all">← Todos los casos</button>
  <a target="_blank" rel="noopener noreferrer">Ver completo en la web ${icon('arrow')}</a></footer>
 </dialog>`;
}
const securityEvidence=[
 ['ISO/IEC 27001:2022','El sistema de gestión certificado cubre Producto, Customer Success y People. El certificado de NYCE vence el 5 de febrero de 2029.','Certificación'],
 ['SOC 2 Type I','Insight Assurance evaluó el diseño de los controles de seguridad, disponibilidad, confidencialidad y privacidad al 1 de junio de 2026.','Informe independiente'],
 ['Ethical Hacking','Hackmetrix evaluó la aplicación web app.adere.so el 17 de diciembre de 2025 mediante una prueba de penetración.','Evaluación externa']
];
const resourceCards=items=>`<div class="br-resource-grid">${items.map(([heading,copy,badge])=>`<article>${badge?`<span>${badge}</span>`:''}<h3>${heading}</h3><p>${copy}</p></article>`).join('')}</div>`;
function setupResources(){
 const dialog=section.querySelector('#br-resource'),body=dialog.querySelector('.br-resource-body');
 const title=dialog.querySelector('h2'),link=dialog.querySelector('footer a'),back=dialog.querySelector('footer button');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let opener,closing=false;
 const cards=resourceCards;
 function show(group,name,html,url,kind){
  dialog.dataset.kind=kind;
  dialog.querySelector('.br-kicker').textContent=group;
  title.textContent=name;
  body.innerHTML=html;
  body.scrollTop=0;
  back.hidden=kind!=='story';
  link.hidden=!url;
  if(url)link.href=url;else link.removeAttribute('href');
  dialog.querySelector('footer').hidden=!url;
  if(!dialog.open){
   section.dataset.brochureOverlay='resource';
   document.dispatchEvent(new CustomEvent('brochure-demo-focus',{detail:dialog}));
   dialog.showModal();
   if(!reduced.matches)dialog.animate([{opacity:0,transform:'translateY(16px) scale(.97)'},{opacity:1,transform:'none'}],{duration:360,easing:'cubic-bezier(.22,1,.36,1)'});
  }else{
   title.focus({preventScroll:true});
   if(!reduced.matches)body.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:220});
  }
 }
 function open(id){
  if(id==='security'){
   show('Centro de confianza','Seguridad de la información',cards(securityEvidence),'https://adereso.ai/trust','security');
   return;
  }
  if (publicView) return;
  if(id==='all'){
   show('Por industria','Casos de éxito',`<div class="br-story-library">${stories.map(s=>`<button type="button" data-br-resource="${s.id}"><small>${s.sector}</small><strong>${s.name} ${icon('arrow')}</strong><span>${s.metrics[0].join(' ')}</span></button>`).join('')}</div>`,storyBase,'library');
   return;
  }
  const s=stories.find(item=>item.id===id);
  if(s){
   const results=`<div class="br-resource-results">${s.metrics.map(([value,label])=>`<div><strong>${value}</strong><span>${label}</span></div>`).join('')}</div>`;
   show('Caso de éxito · '+s.sector,s.name,results+cards([['El desafío',s.challenge],['Cómo lo resolvieron',s.solution]]),storyBase+'/'+s.id,'story');
   return;
  }
  const item=businessCases.find(c=>c.id===id);
  if(!item)return;
  if(item.simulator){
   show('Caso de negocio · Automotriz','Simulador de ventas',`<iframe title="Simulador automotriz" allow="clipboard-write" src="/hub-content/case-hub.html?present=1"></iframe>`,null,'simulator');
  }else{
   show('Caso de negocio · '+item.name,item.summary,cards(item.steps.map(([heading,copy],i)=>[heading,copy,'Ejemplo · 0'+(i+1)])),null,'example');
  }
 }
 section.addEventListener('click',event=>{
  const trigger=event.target.closest('[data-br-resource]');
  if(!trigger||closing)return;
  if(!dialog.open)opener=trigger;
  open(trigger.dataset.brResource);
 });
 function close(){
  if(closing||!dialog.open)return;
  closing=true;
  if(reduced.matches){dialog.close();return;}
  const finish=()=>dialog.close();
  dialog.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(10px) scale(.985)'}],{duration:190,easing:'ease-in',fill:'forwards'}).finished.then(finish,finish);
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 dialog.addEventListener('click',e=>{
  if(e.target.closest('[data-close-resource]'))close();
  if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}
 });
 dialog.addEventListener('close',()=>{
  closing=false;
  dialog.getAnimations().forEach(a=>a.cancel());
  body.replaceChildren();
  delete section.dataset.brochureOverlay;
  opener?.focus({preventScroll:true});
 });
}
const channelIcon=(channel)=>`<svg class="br-channel-icon br-channel-icon-${channel}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${{
 whatsapp:'<path d="M20.5 11.7a8.5 8.5 0 0 1-12.7 7.4L3 20.5l1.4-4.7a8.5 8.5 0 1 1 16.1-4.1Z"/><path d="m8.2 7.4 1.4 2.5-1 1.1a10 10 0 0 0 4.4 4.1l1-1.2 2.6 1.2c-.3 1.5-1.1 2-2.3 1.8-3.4-.6-7.7-4.7-8-7.9-.1-.9.6-1.8 1.9-1.6Z" fill="currentColor" stroke="none"/>',
 instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>',
 email:'<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><path d="m3 6 9 7 9-7"/>',
 webchat:'<path d="M20.5 11a7.7 7.7 0 0 1-8 7.5H8l-4.5 3v-6A7.1 7.1 0 0 1 2 11a7.7 7.7 0 0 1 8-7.5h2.5a7.7 7.7 0 0 1 8 7.5Z"/><path d="M7 10.5h.01M11.5 10.5h.01M16 10.5h.01" stroke-width="2.8"/>'
}[channel]}</svg>`;

const demoControls=(labels,skip=[])=>`<div class="br-demo-controls ${skip.length?'br-demo-scrubber':''}" aria-label="${skip.length?'Reproducción del recorrido':'Pasos del ejemplo'}">${skip.length?`<button type="button" data-desk-timeline-play aria-label="Reproducir o pausar recorrido">▶</button><div class="br-scrub-main"><div class="br-scrub-heading"><span data-desk-timeline-label>Consulta</span><time data-desk-timeline-time>0:00</time></div><input type="range" min="0" max="1000" step="1" value="0" data-desk-timeline aria-label="Posición de la animación de Desk"><div class="br-scrub-ends"><span>Consulta</span><span>Analítica</span></div></div>`:''}${labels.map((label,i)=>skip.includes(i)?'':`<button type="button" data-demo-phase="${i}" aria-pressed="${i===0}"><i>${i+1}</i>${label}</button>`).join('')}<button type="button" data-demo-replay aria-label="Repetir ejemplo" title="Repetir ejemplo">↻</button></div>`;
function studioChapters(industry){
 const chapters=industry==='ecommerce'?[[0,'Agente IA'],[1,'Venta'],[5,'Checkout'],[7,'Postventa'],[8,'Derivación']]:
  industry==='assisted'?[[0,'Agente IA'],[3,'Productos'],[5,'Datos'],[7,'Entrega'],[8,'Cotización'],[9,'Derivación']]:
  industry==='hr'?[[0,'Agente IA'],[1,'Postulación'],[3,'Experiencia'],[5,'Datos'],[6,'CV'],[8,'Derivación']]:
  [[0,'Agente IA'],[1,'Consulta'],[3,industry==='auto'?'Modelos':'Evaluación'],[5,industry==='auto'?'Test drive':'Reserva'],[9,'Asistencia']];
 return chapters.map(([step,label])=>`<button type="button" data-studio-chapter data-demo-phase="${step}">${label}</button>`).join('');
}
const coffeeCards=[['Compacta','Aura Mini','Depósito de 600 ml','$49.990'],['Recomendada','Aura Pro','Depósito de 1 litro','$84.990']];
const studioIndustries={
 ecommerce:{
  name:'Ecommerce',executive:'Sofía · Logística',service:'Venta y postventa',intro:'Dos casos de ecommerce. Juan elige una cafetera y Martín consulta su pedido.',
  labels:['Agente IA','Consulta','Preferencias','Recomendación','Comparar','Carrito','Checkout','Postventa','Ejecutivo','Reasignar','Entrega'],
  preview:['Busco una cafetera de cápsulas.','Aura Pro · Carrito','Aura Pro · Enlace de pago enviado','Pedido #1087 · En preparación','Pedido #1087 · Solicita un ejecutivo.'],
  question:'Somos cuatro en casa. ¿Qué cafetera me recomiendas?',
  reply:'Juan, ¿cuántos cafés preparan al día entre los cuatro?',
  tools:['Tienda conectada','Consultando catálogo y stock…','2 cafeteras disponibles'],
  cards:coffeeCards,
  seeds:['¿Dónde está mi pedido?','¿Tienen stock disponible?'],
 },
 assisted:{
  name:'Venta asistida',executive:'Tomás · Ventas',service:'Cotización',intro:'La IA recomienda una cafetera, reúne los datos de compra y envía la cotización en PDF antes de derivar a Ventas.',
  labels:['Agente IA','Consulta','Preferencias','Productos','Elección','Contacto','RUT','Entrega','Cotización','Derivación','Ventas'],
  preview:['Busco una cafetera para la oficina.','Quiero comprar la Aura Pro.','Aura Pro · Datos de contacto','Aura Pro · Entrega','Cotización #2048 · Aura Pro'],
  question:'Busco una cafetera de cápsulas para la oficina. ¿Cuál me recomiendas?',
  reply:'Hola, Juan. ¿Cuántas personas la usarían?',
  tools:['Tienda conectada','Consultando catálogo y stock…','2 cafeteras disponibles'],
  cards:coffeeCards,seeds:['¿Tienen descuentos por volumen?','¿Dónde puedo retirar mi compra?'],
 },
 auto:{
  name:'Automotriz',service:'Asesoría automotriz',intro:'De la recomendación del auto a la prueba de manejo.',
  labels:['Agente IA','Modelos','Recomendación','Opciones','Comparar','Test drive','Horarios','Reserva','Confirmación','Recordatorio','Asistencia'],
  preview:['Busco un SUV familiar.','Test drive · Sierra','Suc. Providencia','Viernes · 16:00','Test drive reservado','Recordatorio enviado','Asistencia confirmada'],
  question:'Busco un auto automático para cinco personas. Viajamos con harto equipaje, ¿cuál me recomiendas?',
  reply:'Juan, te recomiendo el Sierra. Tiene cinco asientos y 520 litros de maletero. El Río también es automático y es más compacto.',
  tools:['Inventario conectado','Buscando modelos automáticos…','2 modelos para cinco personas'],
  cards:[['Ciudad','Río','Automático · 5 plazas','380 L de maletero'],['Recomendado','Sierra','SUV automático · 5 plazas','520 L de maletero']],
  seeds:['¿Tienen autos usados?','Quiero cotizar un SUV.'],
  request:'Me interesa el Sierra. ¿Puedo probarlo en Providencia?',booking:'Test drive · Sierra',place:'Automotora Providencia',time:'16:00',alternative:'11:30',reminder:'tu prueba de manejo del Sierra'
 },
 salud:{
  name:'Salud',service:'Medicina estética',intro:'De la consulta estética a la cita con un profesional.',
  labels:['Agente IA','Servicios','Orientación','Evaluación','Detalles','Agendar','Horarios','Reserva','Confirmación','Recordatorio','Asistencia'],
  preview:['Consulta de estética facial.','Solicita evaluación','Agenda · Las Condes','Viernes · 10:30','Evaluación reservada','Recordatorio enviado','Asistencia confirmada'],
  question:'Hola, me interesa la hidratación facial. ¿Qué opciones tienen?',
  reply:'Hola, Juan. Puedes consultar por una hidratación facial en nuestra clínica. Te recomiendo empezar con una evaluación para que el profesional determine si es adecuada para ti.',
  tools:['Servicios de la clínica','Revisando servicios…','Evaluación estética disponible'],
  seeds:['¿En qué horario atienden?','Quiero cambiar mi cita.'],
  request:'Sí, me gustaría agendar la evaluación en Las Condes.',booking:'Evaluación facial',place:'Clínica Las Condes',time:'10:30',alternative:'15:00',reminder:'tu cita'
 },
 hr:{
  name:'Reclutamiento (HR)',service:'Selección',person:'Ana',ticket:'#1045',executive:'Camila · RRHH',
  intro:'La IA reúne los antecedentes de Ana y entrega su CV al equipo de RRHH para revisión.',
  labels:['Agente IA','Postulación','Experiencia','Canales','Disponibilidad','Contacto','CV','Confirmación','Derivación','Asignación','RRHH'],
  preview:['Quiero postular a soporte.','Soporte · Jornada completa','Soporte · CV solicitado','Soporte · CV recibido','Postulación a soporte · RRHH'],
  question:'Hola, quiero postular a la vacante de soporte.',
  reply:'¡Hola! ¿Cuánto tiempo llevas atendiendo clientes?',
  seeds:['¿Hay vacantes en ventas?','¿Cómo actualizo mi CV?']
 }
};
const studioFrom=(n,end=10)=>Array.from({length:end+1-n},(_,i)=>n+i).join(',');
function shoppingMessages(key='ecommerce'){
 const s=studioIndustries[key];
 // The second ecommerce ticket has its own message history.
 const visibleFrom=n=>studioFrom(n,key==='ecommerce'&&n<7?6:10);
 const bubble=(n,client,body,time,attrs='',sender='Agente IA')=>`<div class="br-shopping-message br-shopping-${client?'customer':'ai'}" data-demo-show="${visibleFrom(n)}" data-shopping-turn="${n}" ${attrs}>${body}<small>${client?(key==='ecommerce'&&n>=7?'Martín':s.person||'Juan'):sender} · ${time}</small></div>`;
 const user=(n,text,time)=>bubble(n,true,text,time);
 const ai=(n,text,time,attrs)=>bubble(n,false,text,time,attrs);
 const card=(n,label,title,detail,action)=>`<div class="br-studio-receipt" data-demo-show="${visibleFrom(n)}" data-shopping-turn="${n}"><small>${label}</small><strong>${title}</strong><span>${detail}</span><b>${action}</b></div>`;
 const later=(n,label)=>`<div class="br-shopping-timejump" data-demo-show="${visibleFrom(n)}">${label}</div>`;
 const art=i=>key==='auto'?`<svg viewBox="0 0 220 110" aria-hidden="true"><ellipse cx="110" cy="93" rx="96" ry="5" fill="#15262933"/><path d="${i?'M16 74L22 47L55 33H130L163 54L198 60L206 79L196 85H14Z':'M18 82V61L49 54Q95 12 155 54L193 63L202 82Z'}" fill="${i?'#536978':'#b38761'}"/><path d="${i?'M34 52L59 37H95V53ZM100 37H128L153 54H100Z':'M58 54Q74 39 97 39V54ZM102 39Q126 39 146 54H102Z'}" fill="#25363d"/><path d="M23 62H36M184 67H199M76 77H142" stroke="#faf5dc" stroke-width="3"/>${[51,165].map(x=>`<circle cx="${x}" cy="81" r="16" fill="#20262b"/><circle cx="${x}" cy="81" r="9" fill="#c1c9c6"/><circle cx="${x}" cy="81" r="4" fill="#657377"/>`).join('')}</svg>`:`<svg viewBox="0 0 180 120" aria-hidden="true"><ellipse cx="90" cy="110" rx="49" ry="5" fill="#0003"/><path d="M62 18h50l12 16v68H50V34z" fill="${i?'#7d8582':'#c0c4b5'}"/><rect x="55" y="34" width="64" height="61" rx="6" fill="#222923"/><rect x="60" y="39" width="54" height="18" rx="4" fill="#414c42"/><circle cx="105" cy="48" r="3" fill="#dbd8a4"/><path d="M81 57h12v13H81z" fill="#afb7a7"/><path d="M75 78h27v20H75zM102 81q15-2 11 10h-11" fill="#e9e7d7"/><rect x="50" y="102" width="74" height="5" rx="2" fill="#77836f"/></svg>`;
 const attachment=(file,detail)=>`<span class="br-studio-file"><b>PDF</b><span>${file}<small>${detail}</small></span></span>`;
 if(key==='hr')return user(0,s.question,'09:10')+
  ai(1,`<span data-shopping-reply>${s.reply}</span><i class="br-shopping-caret" aria-hidden="true"></i>`,'09:10')+
  user(2,'Llevo dos años en soporte para una tienda online.','09:11')+
  ai(2,'¿Por qué canales atendías las consultas?','09:11','data-assisted-answer')+
  user(3,'Por WhatsApp y correo. También resolvía casos por teléfono.','09:11')+
  ai(3,'La vacante es de jornada completa. ¿Tienes disponibilidad?','09:12','data-assisted-answer')+
  user(4,'Sí, puedo empezar el lunes.','09:12')+
  ai(4,'¿Me compartes tu nombre completo y correo de contacto?','09:12','data-assisted-answer')+
  user(5,'Ana Rojas · ana@example.com','09:13')+
  ai(5,'Gracias, Ana. ¿Puedes adjuntar tu CV aquí?','09:13','data-assisted-answer')+
  user(6,attachment('CV_Ana_Rojas.pdf','Currículum · Ana Rojas'),'09:14')+
  ai(6,'Recibí tu CV. Anoté dos años en soporte por WhatsApp, correo y teléfono, con disponibilidad desde el lunes.','09:14','data-assisted-answer')+
  ai(7,'¿Puedo compartir tus datos y tu CV con RRHH para esta postulación?','09:15')+
  bubble(7,true,'Sí, adelante. ¡Gracias!','09:15','data-assisted-answer')+
  ai(8,'Te paso con Camila de RRHH para que revise tu postulación a soporte.','09:15')+
  '<div class="br-shopping-handoff-note" data-demo-show="9,10" data-shopping-turn="9">✓ Camila · RRHH<br><small>Ana Rojas · ana@example.com<br>Soporte · 2 años · Jornada completa desde el lunes<br>CV_Ana_Rojas.pdf</small></div>'+
  bubble(10,false,'Hola, Ana. Soy Camila de RRHH. Ya tengo tu CV y te escribiré al correo que compartiste.','09:16','',s.executive);
 const assisted=key==='assisted',sale=key==='ecommerce'||assisted;
 const toolStart=sale?2:1;
 const tool=`<div class="br-studio-tool" data-demo-show="${visibleFrom(toolStart)}"><i>✧</i><span><small>${s.tools[0]}</small><b data-demo-show="${toolStart}">${s.tools[1]}</b><b data-demo-show="${visibleFrom(toolStart+1)}">${s.tools[2]}</b></span></div>`;
 let html='<small class="br-shopping-day">HOY</small>'+user(0,s.question,'10:32')+(sale?'':tool)+
 ai(1,`<span data-shopping-reply>${s.reply}</span><i class="br-shopping-caret" aria-hidden="true"></i>`,'10:32');
 if(assisted)html+=user(2,'Somos ocho y la usamos todas las mañanas.','10:32')+tool+
  ai(3,'Para ocho personas te recomiendo la Aura Pro. Su depósito de un litro permite preparar más cafés antes de rellenarlo.','10:33');
 else if(sale)html+=user(2,'Unos seis. Idealmente, sin tener que rellenar el depósito a cada rato.','10:32')+tool+
  ai(3,'Para seis cafés al día, te recomiendo la Aura Pro. Con su depósito de un litro, tendrás que rellenarlo menos.','10:33');
 if(s.cards){
  html+=`<div class="br-shopping-carousel" data-demo-show="${visibleFrom(3)}" data-shopping-turn="3"><div class="br-shopping-products">${s.cards.map(([tag,name,desc,value],i)=>`<article><div class="br-shopping-product-art">${art(i)}<small>${tag}</small></div><b>${name}</b><span>${desc}</span><strong>${value}</strong></article>`).join('')}</div><small>Catálogo de ejemplo</small></div>`;
 }else{
  html+=card(3,'Primera visita','Evaluación facial','Consulta presencial · 30 minutos','Clínica Las Condes')+ai(4,'La evaluación es solo una consulta. ¿Quieres que busque una hora para ti?','10:33');
 }
 if(assisted)return html+
  user(4,'Me gustó la Aura Pro. Quiero comprar una. ¿Me envías una cotización?','10:33')+
  ai(5,'¡Perfecto! Para preparar tu compra, ¿me das tu nombre completo y correo?','10:34')+
  bubble(5,true,'Juan Pérez · juan@example.com','10:34','data-assisted-answer')+
  ai(6,'Gracias, Juan. ¿Cuál es tu RUT para la compra?','10:34')+
  bubble(6,true,'Mi RUT es ••.•••.•••-K.','10:35','data-assisted-answer')+
  ai(7,'¿Cómo prefieres recibir tu Aura Pro?<span class="br-fulfillment" role="group" aria-label="Forma de entrega"><button type="button" data-delivery="Retiro en tienda">Retiro en tienda</button><button type="button" data-delivery="Despacho">Despacho</button></span>','10:35')+
  bubble(7,true,'<span data-delivery-value></span>','10:35','data-assisted-answer')+
  ai(8,'Juan, aquí tienes tu cotización.'+attachment('Cotización_2048.pdf','1 Aura Pro · $84.990 · <span data-delivery-value></span>'),'10:36')+
  ai(8,'Te paso con Tomás de Ventas para finalizar la compra. Ya tiene la cotización y tus datos.','10:36','data-assisted-answer')+
  '<div class="br-shopping-handoff-note" data-demo-show="9,10" data-shopping-turn="9">✓ Tomás · Ventas<br><small>Cotización #2048 · 1 Aura Pro · <span data-delivery-value></span><br>Juan Pérez · juan@example.com · RUT ••.•••.•••-K</small></div>'+
  bubble(10,false,'Hola, Juan. Ya tengo la cotización #2048. ¿Confirmamos la compra de tu Aura Pro?','10:36','','Tomás · Ventas');
 if(sale)return html+
  ai(4,'¿Te preparo el carrito con la Aura Pro?','10:33')+
  user(5,'Quiero una Aura Pro. ¿Cómo pago?','10:33')+
  card(5,'Carrito creado · 1 producto','Cafetera Aura Pro × 1','Retiro en tienda · Sin costo','Total $84.990')+
  ai(6,'Listo, Juan. Te dejo el enlace para pagar tu Aura Pro.'+
   '<span class="br-checkout-link"><b>Ir al checkout ↗</b><span>tienda.example/checkout/aura-pro</span></span>','10:34')+
  user(7,'Hola, ¿cómo va mi pedido #1087?','11:10')+
  '<div class="br-studio-tool" data-demo-show="7"><b data-studio-query-pending>Consultando el pedido #1087…</b><b data-studio-query-result>Pedido encontrado</b></div>'+
  ai(7,'Martín, tu pedido #1087 está en preparación. Podrás retirarlo el sábado en tienda.','11:11','data-studio-query-result')+
  user(8,'Quiero hablar con un ejecutivo para cambiar el día.','11:12')+
  ai(8,'Claro, Martín. Te paso con Sofía de Logística y le envío los datos del pedido.','11:12')+
  '<div class="br-shopping-handoff-note" data-demo-show="9,10" data-shopping-turn="9">✓ Sofía · Logística<br><small>Pedido #1087 · Cambio de fecha de retiro</small></div><div class="br-shopping-handoff-note" data-demo-show="10" data-shopping-turn="10">Sofía recibe el ticket #1043 con su historial.</div>';
 return html+user(5,s.request,'10:34')+
  ai(6,'Tengo estas horas disponibles para el viernes. ¿Cuál prefieres?','10:34')+
  card(6,'Agenda conectada',s.place,'Viernes · Horas disponibles',s.time+'　 ·　 '+s.alternative)+
  user(7,'A las '+s.time+', por favor. ¿Me puedes recordar el día anterior?','10:35')+
  card(8,'✓ Reserva confirmada',s.booking,s.place+' · Viernes a las '+s.time,'Recordatorio programado')+
  later(9,'JUEVES · UN DÍA ANTES')+
  ai(9,'Hola, Juan. Te recuerdo '+s.reminder+' mañana a las '+s.time+' en '+s.place+'. ¿Confirmas tu asistencia?','09:00')+
  user(10,'Sí, ahí estaré. ¡Gracias!','09:03')+ai(10,'¡Perfecto! Tu asistencia quedó confirmada.','09:03');
}
function exploreProduct(product,symbol,caption){
 const key=product.toLowerCase();
 return `<button type="button" class="br-desk-details-trigger br-explore-product" data-${key}-details-open aria-haspopup="dialog" aria-controls="br-${key}-details" aria-expanded="false"><span>${icon(symbol)}</span><b>Explora ${product}<small>${caption}</small></b>${icon('arrow')}</button>`;
}
function walkthrough(product,title,steps){
 const id='br-'+product.toLowerCase()+'-details';
 return `<dialog class="br-desk-details br-walkthrough" id="${id}" aria-labelledby="${id}-title">
 <header class="br-dd-header"><div><span class="br-kicker">ADERESO ${product.toUpperCase()} · EJEMPLO</span><h2 id="${id}-title">${title}</h2></div>
 <button type="button" class="br-dd-close" data-walk-close aria-label="Cerrar detalles de ${product}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
 <nav class="br-dd-tabs" role="tablist" aria-label="Explorar Adereso ${product}">${steps.map(([label],i)=>`<button type="button" role="tab" id="${id}-tab-${i}" aria-controls="${id}-panel-${i}" aria-selected="${i===0}" tabindex="${i===0?0:-1}">${label}</button>`).join('')}</nav>
 <div class="br-dd-body">${steps.map(([,heading,copy,example],i)=>`<section role="tabpanel" tabindex="0" id="${id}-panel-${i}" aria-labelledby="${id}-tab-${i}" ${i?'hidden':''}><div class="br-dd-section-title"><h3>${heading}</h3><p>${copy}</p></div><blockquote>${example}</blockquote></section>`).join('')}</div></dialog>`;
}
function studioDetailsMarkup(){
 // Brand paths from Simple Icons (CC0), v13.21.0 and Outlook v11.15.0.
 const marks={
  zapier:'M4.157 0A4.151 4.151 0 0 0 0 4.161v15.678A4.151 4.151 0 0 0 4.157 24h15.682A4.152 4.152 0 0 0 24 19.839V4.161A4.152 4.152 0 0 0 19.839 0H4.157Zm10.61 8.761h.03a.577.577 0 0 1 .23.038.585.585 0 0 1 .201.124.63.63 0 0 1 .162.431.612.612 0 0 1-.162.435.58.58 0 0 1-.201.128.58.58 0 0 1-.23.042.529.529 0 0 1-.235-.042.585.585 0 0 1-.332-.328.559.559 0 0 1-.038-.235.613.613 0 0 1 .17-.431.59.59 0 0 1 .405-.162Zm2.853 1.572c.03.004.061.004.095.004.325-.011.646.064.937.219.238.144.431.355.552.609.128.279.189.582.185.888v.193a2 2 0 0 1 0 .219h-2.498c.003.227.075.45.204.642a.78.78 0 0 0 .646.265.714.714 0 0 0 .484-.136.642.642 0 0 0 .23-.318l.915.257a1.398 1.398 0 0 1-.28.537c-.14.159-.321.284-.521.355a2.234 2.234 0 0 1-.836.136 1.923 1.923 0 0 1-1.001-.245 1.618 1.618 0 0 1-.665-.703 2.221 2.221 0 0 1-.227-1.036 1.95 1.95 0 0 1 .48-1.398 1.9 1.9 0 0 1 1.3-.488Zm-9.607.023c.162.004.325.026.48.079.207.065.4.174.563.314.26.302.393.692.366 1.088v2.276H8.53l-.109-.711h-.065c-.064.163-.155.31-.272.439a1.122 1.122 0 0 1-.374.264 1.023 1.023 0 0 1-.453.083 1.334 1.334 0 0 1-.866-.264.965.965 0 0 1-.329-.801.993.993 0 0 1 .076-.431 1.02 1.02 0 0 1 .242-.363 1.478 1.478 0 0 1 1.043-.303h.952v-.181a.696.696 0 0 0-.136-.454.553.553 0 0 0-.438-.154.695.695 0 0 0-.378.086.48.48 0 0 0-.193.254l-.99-.144a1.26 1.26 0 0 1 .257-.563c.14-.174.321-.302.533-.378.261-.091.54-.136.82-.129.053-.003.106-.007.163-.007Zm4.384.007c.174 0 .347.038.506.114.182.083.34.211.458.374.257.423.377.911.351 1.406a2.53 2.53 0 0 1-.355 1.448 1.148 1.148 0 0 1-1.009.517c-.204 0-.401-.045-.582-.136a1.052 1.052 0 0 1-.48-.457 1.298 1.298 0 0 1-.114-.234h-.045l.004 1.784h-1.059v-4.713h.904l.117.805h.057c.068-.208.177-.401.328-.56a1.129 1.129 0 0 1 .843-.344h.076v-.004Zm7.559.084h.903l.113.805h.053a1.37 1.37 0 0 1 .235-.484.813.813 0 0 1 .313-.242.82.82 0 0 1 .39-.076h.234v1.051h-.401a.662.662 0 0 0-.313.008.623.623 0 0 0-.272.155.663.663 0 0 0-.174.26.683.683 0 0 0-.027.314v1.875h-1.054v-3.666Zm-17.515.003h3.262v.896L3.73 13.104l.034.113h1.973l.042.9H2.4v-.9l1.931-1.754-.045-.117H2.441v-.896Zm11.815 0h1.055v3.659h-1.055V10.45Zm3.443.684.019.016a.69.69 0 0 0-.351.045.756.756 0 0 0-.287.204c-.11.155-.174.336-.189.522h1.545c-.034-.526-.257-.787-.74-.787h.003Zm-5.718.163c-.026 0-.057 0-.083.004a.78.78 0 0 0-.31.053.746.746 0 0 0-.257.189 1.016 1.016 0 0 0-.204.695v.064c-.015.257.057.507.204.711a.634.634 0 0 0 .253.196.638.638 0 0 0 .314.061.644.644 0 0 0 .578-.265c.14-.223.204-.48.189-.74a1.216 1.216 0 0 0-.181-.711.677.677 0 0 0-.503-.257Zm-4.509 1.266a.464.464 0 0 0-.268.102.373.373 0 0 0-.114.276c0 .053.008.106.027.155a.375.375 0 0 0 .087.132.576.576 0 0 0 .397.11v.004a.863.863 0 0 0 .563-.182.573.573 0 0 0 .211-.457v-.14h-.903Z',
  make:'M13.38 3.498c-.27 0-.511.19-.566.465L9.85 18.986a.578.578 0 0 0 .453.678l4.095.826a.58.58 0 0 0 .682-.455l2.963-15.021a.578.578 0 0 0-.453-.678l-4.096-.826a.589.589 0 0 0-.113-.012zm-5.876.098a.576.576 0 0 0-.516.318L.062 17.697a.575.575 0 0 0 .256.774l3.733 1.877a.578.578 0 0 0 .775-.258l6.926-13.781a.577.577 0 0 0-.256-.776L7.762 3.658a.571.571 0 0 0-.258-.062zm11.74.115a.576.576 0 0 0-.576.576v15.426c0 .318.258.578.576.578h4.178a.58.58 0 0 0 .578-.578V4.287a.578.578 0 0 0-.578-.576Z',
  n8n:'M21.4737 5.6842c-1.1772 0-2.1663.8051-2.4468 1.8947h-2.8955c-1.235 0-2.289.893-2.492 2.111l-.1038.623a1.263 1.263 0 0 1-1.246 1.0555H11.289c-.2805-1.0896-1.2696-1.8947-2.4468-1.8947s-2.1663.8051-2.4467 1.8947H4.973c-.2805-1.0896-1.2696-1.8947-2.4468-1.8947C1.1311 9.4737 0 10.6047 0 12s1.131 2.5263 2.5263 2.5263c1.1772 0 2.1663-.8051 2.4468-1.8947h1.4223c.2804 1.0896 1.2696 1.8947 2.4467 1.8947 1.1772 0 2.1663-.8051 2.4468-1.8947h1.0008a1.263 1.263 0 0 1 1.2459 1.0555l.1038.623c.203 1.218 1.257 2.111 2.492 2.111h.3692c.2804 1.0895 1.2696 1.8947 2.4468 1.8947 1.3952 0 2.5263-1.131 2.5263-2.5263s-1.131-2.5263-2.5263-2.5263c-1.1772 0-2.1664.805-2.4468 1.8947h-.3692a1.263 1.263 0 0 1-1.246-1.0555l-.1037-.623A2.52 2.52 0 0 0 13.9607 12a2.52 2.52 0 0 0 .821-1.4794l.1038-.623a1.263 1.263 0 0 1 1.2459-1.0555h2.8955c.2805 1.0896 1.2696 1.8947 2.4468 1.8947 1.3952 0 2.5263-1.131 2.5263-2.5263s-1.131-2.5263-2.5263-2.5263m0 1.2632a1.263 1.263 0 0 1 1.2631 1.2631 1.263 1.263 0 0 1-1.2631 1.2632 1.263 1.263 0 0 1-1.2632-1.2632 1.263 1.263 0 0 1 1.2632-1.2631M2.5263 10.7368A1.263 1.263 0 0 1 3.7895 12a1.263 1.263 0 0 1-1.2632 1.2632A1.263 1.263 0 0 1 1.2632 12a1.263 1.263 0 0 1 1.2631-1.2632m6.3158 0A1.263 1.263 0 0 1 10.1053 12a1.263 1.263 0 0 1-1.2632 1.2632A1.263 1.263 0 0 1 7.579 12a1.263 1.263 0 0 1 1.2632-1.2632m10.1053 3.7895a1.263 1.263 0 0 1 1.2631 1.2632 1.263 1.263 0 0 1-1.2631 1.2631 1.263 1.263 0 0 1-1.2632-1.2631 1.263 1.263 0 0 1 1.2632-1.2632',
  microsoftteams:'M20.625 8.127q-.55 0-1.025-.205-.475-.205-.832-.563-.358-.357-.563-.832Q18 6.053 18 5.502q0-.54.205-1.02t.563-.837q.357-.358.832-.563.474-.205 1.025-.205.54 0 1.02.205t.837.563q.358.357.563.837.205.48.205 1.02 0 .55-.205 1.025-.205.475-.563.832-.357.358-.837.563-.48.205-1.02.205zm0-3.75q-.469 0-.797.328-.328.328-.328.797 0 .469.328.797.328.328.797.328.469 0 .797-.328.328-.328.328-.797 0-.469-.328-.797-.328-.328-.797-.328zM24 10.002v5.578q0 .774-.293 1.46-.293.685-.803 1.194-.51.51-1.195.803-.686.293-1.459.293-.445 0-.908-.105-.463-.106-.85-.329-.293.95-.855 1.729-.563.78-1.319 1.336-.756.557-1.67.861-.914.305-1.898.305-1.148 0-2.162-.398-1.014-.399-1.805-1.102-.79-.703-1.312-1.664t-.674-2.086h-5.8q-.411 0-.704-.293T0 16.881V6.873q0-.41.293-.703t.703-.293h8.59q-.34-.715-.34-1.5 0-.727.275-1.365.276-.639.75-1.114.475-.474 1.114-.75.638-.275 1.365-.275t1.365.275q.639.276 1.114.75.474.475.75 1.114.275.638.275 1.365t-.275 1.365q-.276.639-.75 1.113-.475.475-1.114.75-.638.276-1.365.276-.188 0-.375-.024-.188-.023-.375-.058v1.078h10.875q.469 0 .797.328.328.328.328.797zM12.75 2.373q-.41 0-.78.158-.368.158-.638.434-.27.275-.428.639-.158.363-.158.773 0 .41.158.78.159.368.428.638.27.27.639.428.369.158.779.158.41 0 .773-.158.364-.159.64-.428.274-.27.433-.639.158-.369.158-.779 0-.41-.158-.773-.159-.364-.434-.64-.275-.275-.639-.433-.363-.158-.773-.158zM6.937 9.814h2.25V7.94H2.814v1.875h2.25v6h1.875zm10.313 7.313v-6.75H12v6.504q0 .41-.293.703t-.703.293H8.309q.152.809.556 1.5.405.691.985 1.19.58.497 1.318.779.738.281 1.582.281.926 0 1.746-.352.82-.351 1.436-.966.615-.616.966-1.43.352-.815.352-1.752zm5.25-1.547v-5.203h-3.75v6.855q.305.305.691.452.387.146.809.146.469 0 .879-.176.41-.175.715-.48.304-.305.48-.715t.176-.879Z',
  slack:'M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zM6.313 15.165a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zM8.834 6.313a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zM18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zM17.688 8.834a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312zM15.165 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zM15.165 17.688a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z',
  googlemaps:'M19.527 4.799c1.212 2.608.937 5.678-.405 8.173-1.101 2.047-2.744 3.74-4.098 5.614-.619.858-1.244 1.75-1.669 2.727-.141.325-.263.658-.383.992-.121.333-.224.673-.34 1.008-.109.314-.236.684-.627.687h-.007c-.466-.001-.579-.53-.695-.887-.284-.874-.581-1.713-1.019-2.525-.51-.944-1.145-1.817-1.79-2.671L19.527 4.799zM8.545 7.705l-3.959 4.707c.724 1.54 1.821 2.863 2.871 4.18.247.31.494.622.737.936l4.984-5.925-.029.01c-1.741.601-3.691-.291-4.392-1.987a3.377 3.377 0 0 1-.209-.716c-.063-.437-.077-.761-.004-1.198l.001-.007zM5.492 3.149l-.003.004c-1.947 2.466-2.281 5.88-1.117 8.77l4.785-5.689-.058-.05-3.607-3.035zM14.661.436l-3.838 4.563a.295.295 0 0 1 .027-.01c1.6-.551 3.403.15 4.22 1.626.176.319.323.683.377 1.045.068.446.085.773.012 1.22l-.003.016 3.836-4.561A8.382 8.382 0 0 0 14.67.439l-.009-.003zM9.466 5.868L14.162.285l-.047-.012A8.31 8.31 0 0 0 11.986 0a8.439 8.439 0 0 0-6.169 2.766l-.016.018 3.665 3.084z',
  microsoftexcel:'M23 1.5q.41 0 .7.3.3.29.3.7v19q0 .41-.3.7-.29.3-.7.3H7q-.41 0-.7-.3-.3-.29-.3-.7V18H1q-.41 0-.7-.3-.3-.29-.3-.7V7q0-.41.3-.7Q.58 6 1 6h5V2.5q0-.41.3-.7.29-.3.7-.3zM6 13.28l1.42 2.66h2.14l-2.38-3.87 2.34-3.8H7.46l-1.3 2.4-.05.08-.04.09-.64-1.28-.66-1.29H2.59l2.27 3.82-2.48 3.85h2.16zM14.25 21v-3H7.5v3zm0-4.5v-3.75H12v3.75zm0-5.25V7.5H12v3.75zm0-5.25V3H7.5v3zm8.25 15v-3h-6.75v3zm0-4.5v-3.75h-6.75v3.75zm0-5.25V7.5h-6.75v3.75zm0-5.25V3h-6.75v3Z',
  airtable:'M11.992 1.966c-.434 0-.87.086-1.28.257L1.779 5.917c-.503.208-.49.908.012 1.116l8.982 3.558a3.266 3.266 0 0 0 2.454 0l8.982-3.558c.503-.196.503-.908.012-1.116l-8.957-3.694a3.255 3.255 0 0 0-1.272-.257zM23.4 8.056a.589.589 0 0 0-.222.045l-10.012 3.877a.612.612 0 0 0-.38.564v8.896a.6.6 0 0 0 .821.552L23.62 18.1a.583.583 0 0 0 .38-.551V8.653a.6.6 0 0 0-.6-.596zM.676 8.095a.644.644 0 0 0-.48.19C.086 8.396 0 8.53 0 8.69v8.355c0 .442.515.737.908.54l6.27-3.006.307-.147 2.969-1.436c.466-.22.43-.908-.061-1.092L.883 8.138a.57.57 0 0 0-.207-.044z',
  postgresql:'M23.5594 14.7228a.5269.5269 0 0 0-.0563-.1191c-.139-.2632-.4768-.3418-1.0074-.2321-1.6533.3411-2.2935.1312-2.5256-.0191 1.342-2.0482 2.445-4.522 3.0411-6.8297.2714-1.0507.7982-3.5237.1222-4.7316a1.5641 1.5641 0 0 0-.1509-.235C21.6931.9086 19.8007.0248 17.5099.0005c-1.4947-.0158-2.7705.3461-3.1161.4794a9.449 9.449 0 0 0-.5159-.0816 8.044 8.044 0 0 0-1.3114-.1278c-1.1822-.0184-2.2038.2642-3.0498.8406-.8573-.3211-4.7888-1.645-7.2219.0788C.9359 2.1526.3086 3.8733.4302 6.3043c.0409.818.5069 3.334 1.2423 5.7436.4598 1.5065.9387 2.7019 1.4334 3.582.553.9942 1.1259 1.5933 1.7143 1.7895.4474.1491 1.1327.1441 1.8581-.7279.8012-.9635 1.5903-1.8258 1.9446-2.2069.4351.2355.9064.3625 1.39.3772a.0569.0569 0 0 0 .0004.0041 11.0312 11.0312 0 0 0-.2472.3054c-.3389.4302-.4094.5197-1.5002.7443-.3102.064-1.1344.2339-1.1464.8115-.0025.1224.0329.2309.0919.3268.2269.4231.9216.6097 1.015.6331 1.3345.3335 2.5044.092 3.3714-.6787-.017 2.231.0775 4.4174.3454 5.0874.2212.5529.7618 1.9045 2.4692 1.9043.2505 0 .5263-.0291.8296-.0941 1.7819-.3821 2.5557-1.1696 2.855-2.9059.1503-.8707.4016-2.8753.5388-4.1012.0169-.0703.0357-.1207.057-.1362.0007-.0005.0697-.0471.4272.0307a.3673.3673 0 0 0 .0443.0068l.2539.0223.0149.001c.8468.0384 1.9114-.1426 2.5312-.4308.6438-.2988 1.8057-1.0323 1.5951-1.6698zM2.371 11.8765c-.7435-2.4358-1.1779-4.8851-1.2123-5.5719-.1086-2.1714.4171-3.6829 1.5623-4.4927 1.8367-1.2986 4.8398-.5408 6.108-.13-.0032.0032-.0066.0061-.0098.0094-2.0238 2.044-1.9758 5.536-1.9708 5.7495-.0002.0823.0066.1989.0162.3593.0348.5873.0996 1.6804-.0735 2.9184-.1609 1.1504.1937 2.2764.9728 3.0892.0806.0841.1648.1631.2518.2374-.3468.3714-1.1004 1.1926-1.9025 2.1576-.5677.6825-.9597.5517-1.0886.5087-.3919-.1307-.813-.5871-1.2381-1.3223-.4796-.839-.9635-2.0317-1.4155-3.5126zm6.0072 5.0871c-.1711-.0428-.3271-.1132-.4322-.1772.0889-.0394.2374-.0902.4833-.1409 1.2833-.2641 1.4815-.4506 1.9143-1.0002.0992-.126.2116-.2687.3673-.4426a.3549.3549 0 0 0 .0737-.1298c.1708-.1513.2724-.1099.4369-.0417.156.0646.3078.26.3695.4752.0291.1016.0619.2945-.0452.4444-.9043 1.2658-2.2216 1.2494-3.1676 1.0128zm2.094-3.988-.0525.141c-.133.3566-.2567.6881-.3334 1.003-.6674-.0021-1.3168-.2872-1.8105-.8024-.6279-.6551-.9131-1.5664-.7825-2.5004.1828-1.3079.1153-2.4468.079-3.0586-.005-.0857-.0095-.1607-.0122-.2199.2957-.2621 1.6659-.9962 2.6429-.7724.4459.1022.7176.4057.8305.928.5846 2.7038.0774 3.8307-.3302 4.7363-.084.1866-.1633.3629-.2311.5454zm7.3637 4.5725c-.0169.1768-.0358.376-.0618.5959l-.146.4383a.3547.3547 0 0 0-.0182.1077c-.0059.4747-.054.6489-.115.8693-.0634.2292-.1353.4891-.1794 1.0575-.11 1.4143-.8782 2.2267-2.4172 2.5565-1.5155.3251-1.7843-.4968-2.0212-1.2217a6.5824 6.5824 0 0 0-.0769-.2266c-.2154-.5858-.1911-1.4119-.1574-2.5551.0165-.5612-.0249-1.9013-.3302-2.6462.0044-.2932.0106-.5909.019-.8918a.3529.3529 0 0 0-.0153-.1126 1.4927 1.4927 0 0 0-.0439-.208c-.1226-.4283-.4213-.7866-.7797-.9351-.1424-.059-.4038-.1672-.7178-.0869.067-.276.1831-.5875.309-.9249l.0529-.142c.0595-.16.134-.3257.213-.5012.4265-.9476 1.0106-2.2453.3766-5.1772-.2374-1.0981-1.0304-1.6343-2.2324-1.5098-.7207.0746-1.3799.3654-1.7088.5321a5.6716 5.6716 0 0 0-.1958.1041c.0918-1.1064.4386-3.1741 1.7357-4.4823a4.0306 4.0306 0 0 1 .3033-.276.3532.3532 0 0 0 .1447-.0644c.7524-.5706 1.6945-.8506 2.802-.8325.4091.0067.8017.0339 1.1742.081 1.939.3544 3.2439 1.4468 4.0359 2.3827.8143.9623 1.2552 1.9315 1.4312 2.4543-1.3232-.1346-2.2234.1268-2.6797.779-.9926 1.4189.543 4.1729 1.2811 5.4964.1353.2426.2522.4522.2889.5413.2403.5825.5515.9713.7787 1.2552.0696.087.1372.1714.1885.245-.4008.1155-1.1208.3825-1.0552 1.717-.0123.1563-.0423.4469-.0834.8148-.0461.2077-.0702.4603-.0994.7662zm.8905-1.6211c-.0405-.8316.2691-.9185.5967-1.0105a2.8566 2.8566 0 0 0 .135-.0406 1.202 1.202 0 0 0 .1342.103c.5703.3765 1.5823.4213 3.0068.1344-.2016.1769-.5189.3994-.9533.6011-.4098.1903-1.0957.333-1.7473.3636-.7197.0336-1.0859-.0807-1.1721-.151zm.5695-9.2712c-.0059.3508-.0542.6692-.1054 1.0017-.055.3576-.112.7274-.1264 1.1762-.0142.4368.0404.8909.0932 1.3301.1066.887.216 1.8003-.2075 2.7014a3.5272 3.5272 0 0 1-.1876-.3856c-.0527-.1276-.1669-.3326-.3251-.6162-.6156-1.1041-2.0574-3.6896-1.3193-4.7446.3795-.5427 1.3408-.5661 2.1781-.463zm.2284 7.0137a12.3762 12.3762 0 0 0-.0853-.1074l-.0355-.0444c.7262-1.1995.5842-2.3862.4578-3.4385-.0519-.4318-.1009-.8396-.0885-1.2226.0129-.4061.0666-.7543.1185-1.0911.0639-.415.1288-.8443.1109-1.3505.0134-.0531.0188-.1158.0118-.1902-.0457-.4855-.5999-1.938-1.7294-3.253-.6076-.7073-1.4896-1.4972-2.6889-2.0395.5251-.1066 1.2328-.2035 2.0244-.1859 2.0515.0456 3.6746.8135 4.8242 2.2824a.908.908 0 0 1 .0667.1002c.7231 1.3556-.2762 6.2751-2.9867 10.5405zm-8.8166-6.1162c-.025.1794-.3089.4225-.6211.4225a.5821.5821 0 0 1-.0809-.0056c-.1873-.026-.3765-.144-.5059-.3156-.0458-.0605-.1203-.178-.1055-.2844.0055-.0401.0261-.0985.0925-.1488.1182-.0894.3518-.1226.6096-.0867.3163.0441.6426.1938.6113.4186zm7.9305-.4114c.0111.0792-.049.201-.1531.3102-.0683.0717-.212.1961-.4079.2232a.5456.5456 0 0 1-.075.0052c-.2935 0-.5414-.2344-.5607-.3717-.024-.1765.2641-.3106.5611-.352.297-.0414.6111.0088.6356.1851z',
  dropbox:'M6 1.807L0 5.629l6 3.822 6.001-3.822L6 1.807zM18 1.807l-6 3.822 6 3.822 6-3.822-6-3.822zM0 13.274l6 3.822 6.001-3.822L6 9.452l-6 3.822zM18 9.452l-6 3.822 6 3.822 6-3.822-6-3.822zM6 18.371l6.001 3.822 6-3.822-6-3.822L6 18.371z',
  notion:'M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.295c-.466.046-.56.28-.374.466zm.793 3.08v13.904c0 .747.373 1.027 1.214.98l14.523-.84c.841-.046.935-.56.935-1.167V6.354c0-.606-.233-.933-.748-.887l-15.177.887c-.56.047-.747.327-.747.933zm14.337.745c.093.42 0 .84-.42.888l-.7.14v10.264c-.608.327-1.168.514-1.635.514-.748 0-.935-.234-1.495-.933l-4.577-7.186v6.952L12.21 19s0 .84-1.168.84l-3.222.186c-.093-.186 0-.653.327-.746l.84-.233V9.854L7.822 9.76c-.094-.42.14-1.026.793-1.073l3.456-.233 4.764 7.279v-6.44l-1.215-.139c-.093-.514.28-.887.747-.933zM1.936 1.035l13.31-.98c1.634-.14 2.055-.047 3.082.7l4.249 2.986c.7.513.934.653.934 1.213v16.378c0 1.026-.373 1.634-1.68 1.726l-15.458.934c-.98.047-1.448-.093-1.962-.747l-3.129-4.06c-.56-.747-.793-1.306-.793-1.96V2.667c0-.839.374-1.54 1.447-1.632z',
  odoo:'M21.1002 15.7957c-1.6015 0-2.8997-1.2983-2.8997-2.8998s1.2983-2.8997 2.8997-2.8997c1.6015 0 2.8998 1.2982 2.8998 2.8997 0 1.5999-1.2979 2.8998-2.8998 2.8998zm0-1.2c.9388.0006 1.7003-.7601 1.7008-1.6989.0004-.9388-.7602-1.7003-1.699-1.7007h-.0018c-.9388.0004-1.6994.7619-1.699 1.7007.0005.9381.761 1.6985 1.699 1.699zm-6.0655 1.2c-1.6014 0-2.8997-1.2983-2.8997-2.8998s1.2983-2.8997 2.8997-2.8997c1.6015 0 2.8998 1.2982 2.8998 2.8997 0 1.5999-1.2999 2.8998-2.8998 2.8998zm0-1.2c.9389.0006 1.7003-.7601 1.7008-1.6989.0005-.9388-.7602-1.7003-1.699-1.7007h-.0018c-.9388.0004-1.6994.7619-1.699 1.7007.0005.9381.761 1.6985 1.699 1.699zM11.865 12.858c0 1.6199-1.2979 2.9378-2.8977 2.9378s-2.8998-1.314-2.8998-2.9358 1.1799-2.8597 2.8998-2.8597c.6359 0 1.2239.134 1.6998.484v-1.68a.6.6 0 0 1 1.2 0v4.0537h-.002zm-2.8977 1.7399c.9388.0005 1.7002-.7602 1.7007-1.699.0005-.9388-.7602-1.7003-1.699-1.7007h-.0017c-.9389.0004-1.6995.7619-1.699 1.7007.0004.9381.7608 1.6985 1.699 1.699zm-6.0675 1.1979C1.2983 15.7957 0 14.4974 0 12.8959s1.2983-2.8997 2.8998-2.8997 2.8997 1.2982 2.8997 2.8997c0 1.5999-1.2999 2.8998-2.8997 2.8998zm0-1.2c.9388.0006 1.7002-.7601 1.7007-1.699.0005-.9387-.7602-1.7002-1.699-1.7006h-.0017c-.9388.0004-1.6995.7619-1.699 1.7007.0004.9381.7608 1.6985 1.699 1.699z',
  dynamics365:'M15.805 11.322v4.889a2.536 2.536 0 0 1-1.643 2.374l-1.732.652a.507.507 0 0 1-.686-.475v-5.956l-3.392 1.239a1.015 1.015 0 0 0-.664.953v7.986c0 .705.7 1.195 1.363.953l10.161-3.713a2.535 2.535 0 0 0 1.666-2.382V7.696a2.537 2.537 0 0 1-1.666 2.381l-3.407 1.245Zm0-.532V9.323a2.537 2.537 0 0 0-1.645-2.375l-1.728-.65a.508.508 0 0 0-.686.475v4.59c0 .701-.695 1.191-1.355.956L3.795 9.963a1.015 1.015 0 0 1-.674-.956V1.015c0-.701.695-1.191 1.356-.955l14.718 5.256A2.538 2.538 0 0 1 20.83 7.21c-.136.861-1.05 2.128-1.79 2.398l-3.235 1.182Z',
  zoho:'M8.66 6.897a1.299 1.299 0 0 0-1.205.765l-.642 1.44-.062-.385A1.291 1.291 0 0 0 5.27 7.648l-4.185.678A1.291 1.291 0 0 0 .016 9.807l.678 4.18a1.293 1.293 0 0 0 1.27 1.087c.074 0 .143-.01.216-.017l4.18-.678c.436-.07.784-.351.96-.723l2.933 1.307a1.304 1.304 0 0 0 .988.026c.321-.12.575-.365.716-.678l.28-.629.038.276a1.297 1.297 0 0 0 1.455 1.103l3.712-.501a1.29 1.29 0 0 0 1.03.514h4.236c.713 0 1.29-.58 1.291-1.291V9.545c0-.712-.58-1.291-1.291-1.291h-4.236c-.079 0-.155.008-.23.022a1.309 1.309 0 0 0-.275-.288c-.275-.21-.614-.3-.958-.253l-4.197.571c-.155.021-.3.07-.432.14L9.159 7.01a1.27 1.27 0 0 0-.499-.113zm-.025.705c.077 0 .159.013.24.052l2.971 1.324c-.128.238-.18.508-.142.782l.357 2.596h.002l-.745 1.672a.59.59 0 0 1-.777.296l-3.107-1.385-.004-.041-.41-2.526L8.1 7.95a.589.589 0 0 1 .536-.348zm-3.159.733c.125 0 .245.039.343.112.13.09.21.227.237.382l.234 1.446-.56 1.259a1.27 1.27 0 0 0-.026.987c.12.322.364.575.678.717l.295.131a.585.585 0 0 1-.428.314l-4.185.678a.59.59 0 0 1-.674-.485l-.678-4.18a.588.588 0 0 1 .485-.674l4.185-.678c.03-.004.064-.01.094-.01zm11.705.09a.59.59 0 0 1 .415.173 1.287 1.287 0 0 0-.416.947v4.237c0 .033.003.065.005.097l-3.55.482a.586.586 0 0 1-.66-.502l-.191-1.403.899-2.017a1.29 1.29 0 0 0-.333-1.5l3.754-.51c.026-.004.051-.004.077-.004zm1.3.532h4.227c.326 0 .588.266.588.588v4.237a.589.589 0 0 1-.588.588h-4.237a.564.564 0 0 1-.12-.013c.47-.246.758-.765.684-1.318zm-5.988.309.254.113c.296.133.43.48.296.777l-.432.97-.207-1.465a.58.58 0 0 1 .09-.395zm5.39.538.453 3.325a.583.583 0 0 1-.453.65zM6.496 11.545l.17 1.052a.588.588 0 0 1-.293-.776zm3.985 4.344a.588.588 0 0 0-.612.603c0 .358.244.61.601.61a.582.582 0 0 0 .607-.608c0-.35-.242-.605-.596-.605zm5.545 0a.588.588 0 0 0-.612.603c0 .358.245.61.602.61a.582.582 0 0 0 .606-.608c0-.35-.24-.605-.596-.605zm-8.537.018a.047.047 0 0 0-.048.047v.085c0 .026.021.047.048.047h.52l-.623.9a.052.052 0 0 0-.009.027v.027c0 .026.021.047.048.047h.815a.047.047 0 0 0 .047-.047v-.085a.047.047 0 0 0-.047-.047h-.55l.606-.9a.05.05 0 0 0 .008-.026v-.028a.047.047 0 0 0-.047-.047zm5.303 0a.047.047 0 0 0-.047.047v1.086c0 .026.02.047.047.047h.135a.047.047 0 0 0 .047-.047v-.454h.545v.454c0 .026.02.047.047.047h.134a.047.047 0 0 0 .047-.047v-1.086a.047.047 0 0 0-.047-.047h-.134a.047.047 0 0 0-.047.047v.453h-.545v-.453a.047.047 0 0 0-.047-.047zm-2.324.164c.25 0 .372.194.372.425 0 .219-.109.425-.358.426-.242 0-.375-.197-.375-.419 0-.235.108-.432.36-.432zm5.545 0c.25 0 .372.194.372.425 0 .219-.108.425-.358.426-.242 0-.374-.197-.374-.419 0-.235.108-.432.36-.432z',
  wix:'m0 7.354 2.113 9.292h.801a1.54 1.54 0 0 0 1.506-1.218l1.351-6.34a.171.171 0 0 1 .167-.137c.08 0 .15.058.167.137l1.352 6.34a1.54 1.54 0 0 0 1.506 1.218h.805l2.113-9.292h-.565c-.62 0-1.159.43-1.296 1.035l-1.26 5.545-1.106-5.176a1.76 1.76 0 0 0-2.19-1.324c-.639.176-1.113.716-1.251 1.365l-1.094 5.127-1.26-5.537A1.33 1.33 0 0 0 .563 7.354H0zm13.992 0a.951.951 0 0 0-.951.95v8.342h.635a.952.952 0 0 0 .951-.95V7.353h-.635zm1.778 0 3.158 4.66-3.14 4.632h1.325c.368 0 .712-.181.918-.486l1.756-2.59a.12.12 0 0 1 .197 0l1.754 2.59c.206.305.55.486.918.486h1.326l-3.14-4.632L24 7.354h-1.326c-.368 0-.712.181-.918.486l-1.772 2.617a.12.12 0 0 1-.197 0L18.014 7.84a1.108 1.108 0 0 0-.918-.486H15.77z',
  calendly:'M19.655 14.262c.281 0 .557.023.828.064 0 .005-.005.01-.005.014-.105.267-.234.534-.381.786l-1.219 2.106c-1.112 1.936-3.177 3.127-5.411 3.127h-2.432c-2.23 0-4.294-1.191-5.412-3.127l-1.218-2.106a6.251 6.251 0 0 1 0-6.252l1.218-2.106C6.736 4.832 8.8 3.641 11.035 3.641h2.432c2.23 0 4.294 1.191 5.411 3.127l1.219 2.106c.147.252.271.519.381.786 0 .004.005.009.005.014-.267.041-.543.064-.828.064-1.816 0-2.501-.607-3.291-1.306-.764-.676-1.711-1.517-3.44-1.517h-1.029c-1.251 0-2.387.455-3.2 1.278-.796.805-1.233 1.904-1.233 3.099v1.411c0 1.196.437 2.295 1.233 3.099.813.823 1.949 1.278 3.2 1.278h1.034c1.729 0 2.676-.841 3.439-1.517.791-.703 1.471-1.306 3.287-1.301Zm.005-3.237c.399 0 .794-.036 1.179-.11-.002-.004-.002-.01-.002-.014-.073-.414-.193-.823-.349-1.218.731-.12 1.407-.396 1.986-.819 0-.004-.005-.013-.005-.018-.331-1.085-.832-2.101-1.489-3.03-.649-.915-1.435-1.719-2.331-2.395-1.867-1.398-4.088-2.138-6.428-2.138-1.448 0-2.855.28-4.175.841-1.273.543-2.423 1.315-3.407 2.299S2.878 6.552 2.341 7.83c-.557 1.324-.842 2.726-.842 4.175 0 1.448.281 2.855.842 4.174.542 1.274 1.314 2.423 2.298 3.407s2.129 1.761 3.407 2.299c1.324.556 2.727.841 4.175.841 2.34 0 4.561-.74 6.428-2.137a10.815 10.815 0 0 0 2.331-2.396c.652-.929 1.158-1.949 1.489-3.03 0-.004.005-.014.005-.018-.579-.423-1.255-.699-1.986-.819.161-.395.276-.804.349-1.218.005-.009.005-.014.005-.023.869.166 1.692.506 2.404 1.035.685.505.552 1.075.446 1.416C22.184 20.437 17.619 24 12.221 24c-6.625 0-12-5.375-12-12s5.37-12 12-12c5.398 0 9.963 3.563 11.471 8.464.106.341.239.915-.446 1.421-.717.529-1.535.873-2.404 1.034.128.716.128 1.45 0 2.166-.387-.074-.782-.11-1.182-.11-4.184 0-3.968 2.823-6.736 2.823h-1.029c-1.899 0-3.15-1.357-3.15-3.095v-1.411c0-1.738 1.251-3.094 3.15-3.094h1.034c2.768 0 2.552 2.823 6.731 2.827Z',
  googlecalendar:'M18.316 5.684H24v12.632h-5.684V5.684zM5.684 24h12.632v-5.684H5.684V24zM18.316 5.684V0H1.895A1.894 1.894 0 0 0 0 1.895v16.421h5.684V5.684h12.632zm-7.207 6.25v-.065c.272-.144.5-.349.687-.617s.279-.595.279-.982c0-.379-.099-.72-.3-1.025a2.05 2.05 0 0 0-.832-.714 2.703 2.703 0 0 0-1.197-.257c-.6 0-1.094.156-1.481.467-.386.311-.65.671-.793 1.078l1.085.452c.086-.249.224-.461.413-.633.189-.172.445-.257.767-.257.33 0 .602.088.816.264a.86.86 0 0 1 .322.703c0 .33-.12.589-.36.778-.24.19-.535.284-.886.284h-.567v1.085h.633c.407 0 .748.109 1.02.327.272.218.407.499.407.843 0 .336-.129.614-.387.832s-.565.327-.924.327c-.351 0-.651-.103-.897-.311-.248-.208-.422-.502-.521-.881l-1.096.452c.178.616.505 1.082.977 1.401.472.319.984.478 1.538.477a2.84 2.84 0 0 0 1.293-.291c.382-.193.684-.458.902-.794.218-.336.327-.72.327-1.149 0-.429-.115-.797-.344-1.105a2.067 2.067 0 0 0-.881-.689zm2.093-1.931l.602.913L15 10.045v5.744h1.187V8.446h-.827l-2.158 1.557zM22.105 0h-3.289v5.184H24V1.895A1.894 1.894 0 0 0 22.105 0zm-3.289 23.5l4.684-4.684h-4.684V23.5zM0 22.105C0 23.152.848 24 1.895 24h3.289v-5.184H0v3.289z',
  googledrive:'M12.01 1.485c-2.082 0-3.754.02-3.743.047.01.02 1.708 3.001 3.774 6.62l3.76 6.574h3.76c2.081 0 3.753-.02 3.742-.047-.005-.02-1.708-3.001-3.775-6.62l-3.76-6.574zm-4.76 1.73a789.828 789.861 0 0 0-3.63 6.319L0 15.868l1.89 3.298 1.885 3.297 3.62-6.335 3.618-6.33-1.88-3.287C8.1 4.704 7.255 3.22 7.25 3.214zm2.259 12.653-.203.348c-.114.198-.96 1.672-1.88 3.287a423.93 423.948 0 0 1-1.698 2.97c-.01.026 3.24.042 7.222.042h7.244l1.796-3.157c.992-1.734 1.85-3.23 1.906-3.323l.104-.167h-7.249z',
  googlesheets:'M11.318 12.545H7.91v-1.909h3.41v1.91zM14.728 0v6h6l-6-6zm1.363 10.636h-3.41v1.91h3.41v-1.91zm0 3.273h-3.41v1.91h3.41v-1.91zM20.727 6.5v15.864c0 .904-.732 1.636-1.636 1.636H4.909a1.636 1.636 0 0 1-1.636-1.636V1.636C3.273.732 4.005 0 4.909 0h9.318v6.5h6.5zm-3.273 2.773H6.545v7.909h10.91v-7.91zm-6.136 4.636H7.91v1.91h3.41v-1.91z',
  hubspot:'M18.164 7.93V5.084a2.198 2.198 0 001.267-1.978v-.067A2.2 2.2 0 0017.238.845h-.067a2.2 2.2 0 00-2.193 2.193v.067a2.196 2.196 0 001.252 1.973l.013.006v2.852a6.22 6.22 0 00-2.969 1.31l.012-.01-7.828-6.095A2.497 2.497 0 104.3 4.656l-.012.006 7.697 5.991a6.176 6.176 0 00-1.038 3.446c0 1.343.425 2.588 1.147 3.607l-.013-.02-2.342 2.343a1.968 1.968 0 00-.58-.095h-.002a2.033 2.033 0 102.033 2.033 1.978 1.978 0 00-.1-.595l.005.014 2.317-2.317a6.247 6.247 0 104.782-11.134l-.036-.005zm-.964 9.378a3.206 3.206 0 113.215-3.207v.002a3.206 3.206 0 01-3.207 3.207z',
  magento:'M12 24l-4.455-2.572v-12l2.97-1.715v12.001l1.485.902 1.485-.902V7.713l2.971 1.715v12L12 24zM22.391 6v12l-2.969 1.714V7.713L12 3.43 4.574 7.713v12.001L1.609 18V6L12 0l10.391 6z',
  mercadopago:'M11.115 16.479a.93.927 0 0 1-.939-.886c-.002-.042-.006-.155-.103-.155-.04 0-.074.023-.113.059-.112.103-.254.206-.46.206a.816.814 0 0 1-.305-.066c-.535-.214-.542-.578-.521-.725.006-.038.007-.08-.02-.11l-.032-.03h-.034c-.027 0-.055.012-.093.039a.788.786 0 0 1-.454.16.7.699 0 0 1-.253-.05c-.708-.27-.65-.928-.617-1.126.005-.041-.005-.072-.03-.092l-.05-.04-.047.043a.728.726 0 0 1-.505.203.73.728 0 0 1-.732-.725c0-.4.328-.722.732-.722.364 0 .675.27.721.63l.026.195.11-.165c.01-.018.307-.46.852-.46.102 0 .21.016.316.05.434.13.508.52.519.68.008.094.075.1.09.1.037 0 .064-.024.083-.045a.746.744 0 0 1 .54-.225c.128 0 .263.03.402.09.69.293.379 1.158.374 1.167-.058.144-.061.207-.005.244l.027.013h.02c.03 0 .07-.014.134-.035.093-.032.235-.08.367-.08a.944.942 0 0 1 .94.93.936.934 0 0 1-.94.928zm7.302-4.171c-1.138-.98-3.768-3.24-4.481-3.77-.406-.302-.685-.462-.928-.533a1.559 1.554 0 0 0-.456-.07c-.182 0-.376.032-.58.095-.46.145-.918.505-1.362.854l-.023.018c-.414.324-.84.66-1.164.73a1.986 1.98 0 0 1-.43.049c-.362 0-.687-.104-.81-.258-.02-.025-.007-.066.04-.125l.008-.008 1-1.067c.783-.774 1.525-1.506 3.23-1.545h.085c1.062 0 2.12.469 2.24.524a7.03 7.03 0 0 0 3.056.724c1.076 0 2.188-.263 3.354-.795a9.135 9.11 0 0 0-.405-.317c-1.025.44-2.003.66-2.946.66-.962 0-1.925-.229-2.858-.68-.05-.022-1.22-.567-2.44-.57-.032 0-.065 0-.096.002-1.434.033-2.24.536-2.782.976-.528.013-.982.138-1.388.25-.361.1-.673.186-.979.185-.125 0-.35-.01-.37-.012-.35-.01-2.115-.437-3.518-.962-.143.1-.28.203-.415.31 1.466.593 3.25 1.053 3.812 1.089.157.01.323.027.491.027.372 0 .744-.103 1.104-.203.213-.059.446-.123.692-.17l-.196.194-1.017 1.087c-.08.08-.254.294-.14.557a.705.703 0 0 0 .268.292c.243.162.677.27 1.08.271.152 0 .297-.015.43-.044.427-.095.874-.448 1.349-.82.377-.296.913-.672 1.323-.782a1.494 1.49 0 0 1 .37-.05.611.61 0 0 1 .095.005c.27.034.533.125 1.003.472.835.62 4.531 3.815 4.566 3.846.002.002.238.203.22.537-.007.186-.11.352-.294.466a.902.9 0 0 1-.484.15.804.802 0 0 1-.428-.124c-.014-.01-1.28-1.157-1.746-1.543-.074-.06-.146-.115-.22-.115a.122.122 0 0 0-.096.045c-.073.09.01.212.105.294l1.48 1.47c.002 0 .184.17.204.395.012.244-.106.447-.35.606a.957.955 0 0 1-.526.171.766.764 0 0 1-.42-.127l-.214-.206a21.035 20.978 0 0 0-1.08-1.009c-.072-.058-.148-.112-.221-.112a.127.127 0 0 0-.094.038c-.033.037-.056.103.028.212a.698.696 0 0 0 .075.083l1.078 1.198c.01.01.222.26.024.511l-.038.048a1.18 1.178 0 0 1-.1.096c-.184.15-.43.164-.527.164a.8.798 0 0 1-.147-.012c-.106-.018-.178-.048-.212-.089l-.013-.013c-.06-.06-.602-.609-1.054-.98-.059-.05-.133-.11-.21-.11a.128.128 0 0 0-.096.042c-.09.096.044.24.1.293l.92 1.003a.204.204 0 0 1-.033.062c-.033.044-.144.155-.479.196a.91.907 0 0 1-.122.007c-.345 0-.712-.164-.902-.264a1.343 1.34 0 0 0 .13-.576 1.368 1.365 0 0 0-1.42-1.357c.024-.342-.025-.99-.697-1.274a1.455 1.452 0 0 0-.575-.125c-.146 0-.287.025-.42.075a1.153 1.15 0 0 0-.671-.564 1.52 1.515 0 0 0-.494-.085c-.28 0-.537.08-.767.242a1.168 1.165 0 0 0-.903-.43 1.173 1.17 0 0 0-.82.335c-.287-.217-1.425-.93-4.467-1.613a17.39 17.344 0 0 1-.692-.189 4.822 4.82 0 0 0-.077.494l.67.157c3.108.682 4.136 1.391 4.309 1.525a1.145 1.142 0 0 0-.09.442 1.16 1.158 0 0 0 1.378 1.132c.096.467.406.821.879 1.003a1.165 1.162 0 0 0 .415.08c.09 0 .179-.012.266-.034.086.22.282.493.722.668a1.233 1.23 0 0 0 .457.094c.122 0 .241-.022.355-.063a1.373 1.37 0 0 0 1.269.841c.37.002.726-.147.985-.41.221.121.688.341 1.163.341.06 0 .118-.002.175-.01.47-.059.689-.24.789-.382a.571.57 0 0 0 .048-.078c.11.032.234.058.373.058.255 0 .501-.086.75-.265.244-.174.418-.424.444-.637v-.01c.083.017.167.026.251.026.265 0 .527-.082.773-.242.48-.31.562-.715.554-.98a1.28 1.279 0 0 0 .978-.194 1.04 1.04 0 0 0 .502-.808 1.088 1.085 0 0 0-.16-.653c.804-.342 2.636-1.003 4.795-1.483a4.734 4.721 0 0 0-.067-.492 27.742 27.667 0 0 0-5.049 1.62zm5.123-.763c0 4.027-5.166 7.293-11.537 7.293-6.372 0-11.538-3.266-11.538-7.293 0-4.028 5.165-7.293 11.539-7.293 6.371 0 11.537 3.265 11.537 7.293zm.46.004c0-4.272-5.374-7.755-12-7.755S.002 7.277.002 11.55L0 12.004c0 4.533 4.695 8.203 11.999 8.203 7.347 0 12-3.67 12-8.204z',
  microsoftoutlook:'M7.88 12.04q0 .45-.11.87-.1.41-.33.74-.22.33-.58.52-.37.2-.87.2t-.85-.2q-.35-.21-.57-.55-.22-.33-.33-.75-.1-.42-.1-.86t.1-.87q.1-.43.34-.76.22-.34.59-.54.36-.2.87-.2t.86.2q.35.21.57.55.22.34.31.77.1.43.1.88zM24 12v9.38q0 .46-.33.8-.33.32-.8.32H7.13q-.46 0-.8-.33-.32-.33-.32-.8V18H1q-.41 0-.7-.3-.3-.29-.3-.7V7q0-.41.3-.7Q.58 6 1 6h6.5V2.55q0-.44.3-.75.3-.3.75-.3h12.9q.44 0 .75.3.3.3.3.75V10.85l1.24.72h.01q.1.07.18.18.07.12.07.25zm-6-8.25v3h3v-3zm0 4.5v3h3v-3zm0 4.5v1.83l3.05-1.83zm-5.25-9v3h3.75v-3zm0 4.5v3h3.75v-3zm0 4.5v2.03l2.41 1.5 1.34-.8v-2.73zM9 3.75V6h2l.13.01.12.04v-2.3zM5.98 15.98q.9 0 1.6-.3.7-.32 1.19-.86.48-.55.73-1.28.25-.74.25-1.61 0-.83-.25-1.55-.24-.71-.71-1.24t-1.15-.83q-.68-.3-1.55-.3-.92 0-1.64.3-.71.3-1.2.85-.5.54-.75 1.3-.25.74-.25 1.63 0 .85.26 1.56.26.72.74 1.23.48.52 1.17.81.69.3 1.56.3zM7.5 21h12.39L12 16.08V17q0 .41-.3.7-.29.3-.7.3H7.5zm15-.13v-7.24l-5.9 3.54Z',
  salesforce:'M10.006 5.415a4.195 4.195 0 013.045-1.306c1.56 0 2.954.9 3.69 2.205.63-.3 1.35-.45 2.1-.45 2.85 0 5.159 2.34 5.159 5.22s-2.31 5.22-5.176 5.22c-.345 0-.69-.044-1.02-.104a3.75 3.75 0 01-3.3 1.95c-.6 0-1.155-.15-1.65-.375A4.314 4.314 0 018.88 20.4a4.302 4.302 0 01-4.05-2.82c-.27.062-.54.076-.825.076-2.204 0-4.005-1.8-4.005-4.05 0-1.5.811-2.805 2.01-3.51-.255-.57-.39-1.2-.39-1.846 0-2.58 2.1-4.65 4.65-4.65 1.53 0 2.85.705 3.72 1.8',
  shopify:'M15.337 23.979l7.216-1.561s-2.604-17.613-2.625-17.73c-.018-.116-.114-.192-.211-.192s-1.929-.136-1.929-.136-1.275-1.274-1.439-1.411c-.045-.037-.075-.057-.121-.074l-.914 21.104h.023zM11.71 11.305s-.81-.424-1.774-.424c-1.447 0-1.504.906-1.504 1.141 0 1.232 3.24 1.715 3.24 4.629 0 2.295-1.44 3.76-3.406 3.76-2.354 0-3.54-1.465-3.54-1.465l.646-2.086s1.245 1.066 2.28 1.066c.675 0 .975-.545.975-.932 0-1.619-2.654-1.694-2.654-4.359-.034-2.237 1.571-4.416 4.827-4.416 1.257 0 1.875.361 1.875.361l-.945 2.715-.02.01zM11.17.83c.136 0 .271.038.405.135-.984.465-2.064 1.639-2.508 3.992-.656.213-1.293.405-1.889.578C7.697 3.75 8.951.84 11.17.84V.83zm1.235 2.949v.135c-.754.232-1.583.484-2.394.736.466-1.777 1.333-2.645 2.085-2.971.193.501.309 1.176.309 2.1zm.539-2.234c.694.074 1.141.867 1.429 1.755-.349.114-.735.231-1.158.366v-.252c0-.752-.096-1.371-.271-1.871v.002zm2.992 1.289c-.02 0-.06.021-.078.021s-.289.075-.714.21c-.423-1.233-1.176-2.37-2.508-2.37h-.115C12.135.209 11.669 0 11.265 0 8.159 0 6.675 3.877 6.21 5.846c-1.194.365-2.063.636-2.16.674-.675.213-.694.232-.772.87-.075.462-1.83 14.063-1.83 14.063L15.009 24l.927-21.166z',
  stripe:'M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.594-7.305h.003z',
  vtex:'M22.2027 1.7925H4.2812c-1.3897 0-2.2795 1.4698-1.6293 2.6917l1.7927 3.3773H1.1947a1.2 1.2 0 0 0-.5873.1537 1.1924 1.1924 0 0 0-.4356.421 1.1847 1.1847 0 0 0-.0342 1.1683l5.766 10.858c.1017.191.2537.3507.4399.4622a1.1996 1.1996 0 0 0 1.2326 0 1.1913 1.1913 0 0 0 .4398-.4623l1.566-2.933 1.9647 3.7006c.6914 1.3016 2.5645 1.304 3.2584.0038L23.7878 4.416c.635-1.1895-.2314-2.6235-1.5851-2.6235ZM14.1524 8.978l-3.8733 7.2533a.7932.7932 0 0 1-.2927.3074.7986.7986 0 0 1-.82 0 .7933.7933 0 0 1-.2927-.3074L5.0378 9.0086a.7883.7883 0 0 1 .0208-.7776.7933.7933 0 0 1 .2891-.281.7985.7985 0 0 1 .3906-.1033h7.7307a.7769.7769 0 0 1 .381.0998.7717.7717 0 0 1 .2823.2736.7672.7672 0 0 1 .02.758z',
  woocommerce:'M.754 9.58a.754.754 0 00-.754.758v2.525c0 .42.339.758.758.758h3.135l1.431.799-.326-.799h2.373a.757.757 0 00.758-.758v-2.525a.757.757 0 00-.758-.758H.754zm2.709.445h.03c.065.001.124.023.179.067a.26.26 0 01.103.19.29.29 0 01-.033.16c-.13.239-.236.64-.322 1.199-.083.541-.114.965-.094 1.267a.392.392 0 01-.039.219.213.213 0 01-.176.12c-.086.006-.177-.034-.263-.124-.31-.316-.555-.788-.735-1.416-.216.425-.375.744-.478.957-.196.376-.363.568-.502.578-.09.007-.166-.069-.233-.228-.17-.436-.352-1.277-.548-2.524a.297.297 0 01.054-.222c.047-.064.116-.095.21-.102.169-.013.265.065.288.238.103.695.217 1.284.336 1.766l.727-1.387c.066-.126.15-.192.25-.199.146-.01.237.083.273.28.083.441.188.817.315 1.136.086-.844.233-1.453.44-1.828a.255.255 0 01.218-.147zm1.293.36c.056 0 .116.006.18.02.232.05.411.177.53.386.107.18.161.395.161.654 0 .343-.087.654-.26.94-.2.332-.459.5-.781.5a.88.88 0 01-.18-.022.763.763 0 01-.531-.384 1.287 1.287 0 01-.158-.659c0-.342.085-.655.258-.937.202-.333.462-.498.78-.498zm2.084 0c.056 0 .116.006.18.02.236.05.411.177.53.386.107.18.16.395.16.654 0 .343-.086.654-.259.94-.2.332-.459.5-.781.5a.88.88 0 01-.18-.022.763.763 0 01-.531-.384 1.287 1.287 0 01-.16-.659c0-.342.087-.655.26-.937.202-.333.462-.498.78-.498zm4.437.047c-.305 0-.546.102-.718.304-.173.203-.256.49-.256.856 0 .395.086.697.256.906.17.21.418.316.744.316.315 0 .559-.107.728-.316.17-.21.256-.504.256-.883s-.087-.673-.26-.879c-.176-.202-.424-.304-.75-.304zm-1.466.002a1.13 1.13 0 00-.84.326c-.223.22-.332.499-.332.838 0 .362.108.658.328.88.22.223.505.336.861.336.103 0 .22-.016.346-.052v-.54c-.117.034-.216.051-.303.051a.545.545 0 01-.422-.177c-.106-.12-.16-.278-.16-.48 0-.19.053-.348.156-.468a.498.498 0 01.397-.181c.103 0 .212.015.332.049v-.537a1.394 1.394 0 00-.363-.045zm12.414 0a1.135 1.135 0 00-.84.326c-.223.22-.332.499-.332.838 0 .362.108.658.328.88.22.223.506.336.861.336.103 0 .22-.016.346-.052v-.54c-.116.034-.216.051-.303.051a.545.545 0 01-.422-.177c-.106-.12-.16-.278-.16-.48 0-.19.053-.348.156-.468a.498.498 0 01.397-.181c.103 0 .212.015.332.049v-.537a1.394 1.394 0 00-.363-.045zm-9.598.06l-.29 2.264h.579l.156-1.559.395 1.559h.412l.379-1.555.164 1.555h.603l-.304-2.264h-.791l-.12.508c-.03.13-.06.264-.087.4l-.067.352a29.97 29.97 0 00-.258-1.26h-.771zm2.768 0l-.29 2.264h.579l.156-1.559.396 1.559h.412l.375-1.555.165 1.555h.603l-.305-2.264h-.789l-.119.508c-.03.13-.06.264-.086.4l-.066.352c-.063-.352-.15-.771-.26-1.26h-.771zm3.988 0v2.264h.611v-1.031h.012l.494 1.03h.645l-.489-1.019a.61.61 0 00.37-.552.598.598 0 00-.25-.506c-.167-.123-.394-.186-.68-.186h-.713zm3.377 0v2.264H24v-.483h-.63v-.414h.54v-.468h-.54v-.416h.626v-.483H22.76zm-4.793.004v2.264h1.24v-.483h-.627v-.416h.541v-.468h-.54v-.415h.622v-.482h-1.236zm2.025.432c.146.003.25.025.313.072.063.046.091.12.091.227 0 .156-.135.236-.404.24v-.54zm-15.22.011c-.104 0-.205.069-.301.211a1.078 1.078 0 00-.2.639c0 .096.02.2.06.303.049.13.117.198.196.215.083.016.173-.02.27-.106.123-.11.205-.273.252-.492.016-.077.023-.16.023-.246 0-.097-.02-.2-.06-.303-.05-.13-.116-.198-.196-.215a.246.246 0 00-.045-.006zm2.083 0c-.103 0-.204.069-.3.211a1.078 1.078 0 00-.2.639c0 .096.02.2.06.303.049.13.117.198.196.215.083.016.173-.02.27-.106.123-.11.205-.273.252-.492.013-.077.023-.16.023-.246 0-.097-.02-.2-.06-.303-.05-.13-.116-.198-.196-.215a.246.246 0 00-.045-.006zm4.428.006c.233 0 .354.218.354.66-.004.273-.038.46-.098.553a.293.293 0 01-.262.139.266.266 0 01-.242-.139c-.056-.093-.084-.28-.084-.562 0-.436.11-.65.332-.65Z',
  jumpseller:'M5 5L13 1L15 3L12 11Q10 16 3 16ZM17 5L20 8L17 23L2 20L2 19Q12 19 15 11Z'
 };
 const lines={
  cloud:'M6 19a5 5 0 0 1 0-10 6 6 0 0 1 12 1 4.5 4.5 0 0 1 0 9Z',
  star:'M12 2l3 6.4 7 1-5 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5-5 7-1Z',
  smile:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M8 9h.1M16 9h.1M7 14h10a5 5 0 0 1-10 0Z',
  box:'M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5M12 12v10M7 5l9 5',
  returns:'M11 21l-8-4V7l9-5 9 5v5M3 7l9 5 9-5M12 12v9m3-3h7m-3-3 3 3-3 3',
  book:'M6 3h14v18H6zM3 7h4m-4 5h4m-4 5h4M11 9a2 2 0 1 0 4 0 2 2 0 1 0-4 0M10 16q3-5 6 0',
  people:'M4 21v-3q0-4 5-4t5 4v3M5 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M16 4q6 3 0 6m1 4q4 0 4 6',
  lead:'M3 21v-3q0-4 6-4h3M5 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M14 17h8m-4-4v8',
  mail:'M2 5h20v14H2ZM2 5l10 8L22 5',
  route:'M15 5H8a4 4 0 0 0 0 8h8a3 3 0 0 1 0 6h-5M16 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M4 19a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  truck:'M2 5h12v12H9m-5 0H2v-4m12-5h5l3 5v4h-2m-4 0h-2M1 9h7M5 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0m11 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  store:'M4 10v11h16V10M2 8l2-5h16l2 5a3.33 3.33 0 0 1-6.67 0 3.33 3.33 0 0 1-6.66 0A3.33 3.33 0 0 1 2 8ZM9 21v-7h6v7',
  sign:'M2 17Q13 3 7 3T9 17l4-6q1 8 5 3l4 3M3 21h18',
  download:'M12 3v12m-5-5 5 5 5-5M3 20h18',
  calendar:'M4 5h16v16H4z M8 3v4m8-4v4M4 10h16M9 15l2 2 4-4',
  payment:'M3 5h18v14H3z M3 10h18M7 15h4',
  api:'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  file:'M5 3h9l5 5v13H5z M14 3v6h5M9 13h6m-6 4h4',
  web:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M2 12h20M12 2Q4 12 12 22Q20 12 12 2',
  text:'M4 5h16v3M12 5v14m-4 0h8'
 };
 const mark=(key,color='#a5cfbb')=>`<i class="br-sd-mark" style="color:${color}" aria-hidden="true"><svg viewBox="0 0 24 24" width="21" height="21"><path ${marks[key]?'fill="currentColor"':'fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"'} d="${marks[key]||lines[key]}"/></svg></i>`;
 const sources=[
  ['file','Archivos','Sube documentos PDF, Word o Excel.','¿Cuándo puedo retirar mi compra?','Puedes retirarla de lunes a sábado.','Política de retiro.pdf'],
  ['googledrive','Google Drive','Selecciona archivos o carpetas y sincroniza los cambios.','¿Qué incluye la cafetera?','La caja incluye la cafetera y un paquete de diez cápsulas.','Ficha de la Aura Pro · Google Drive'],
  ['web','Página web','Agrega la URL de una página de tu sitio.','¿Cómo solicito un cambio?','Entra a Mis pedidos, elige tu compra y selecciona Solicitar cambio.','Preguntas frecuentes · Sitio web'],
  ['text','Texto plano','Escribe o pega instrucciones directamente en Studio.','¿Qué llevo para retirar mi pedido?','Trae tu documento de identidad y el número de pedido.','Requisitos de retiro · Texto plano']
 ];
 const catalog=[
  ['Comercio electrónico',[
   ['Shopify','shopify','#9bd259','Recomienda productos, consulta pedidos y envía el enlace de pago.'],
   ['Magento','magento','#ff8049','Consulta catálogos de uno o varios sitios de Adobe Commerce o Magento.'],
   ['WooCommerce','woocommerce','#c39aff','Busca productos, consulta pedidos y guía al cliente al checkout.'],
   ['Jumpseller','jumpseller','#b2dc51','Sincroniza el catálogo y revisa pedidos.'],
   ['VTEX','vtex','#ff5988','Consulta el catálogo y ejecuta las operaciones autorizadas por la tienda.'],
   ['Tiendanube','cloud','#74a2ff','Consulta productos y stock y genera enlaces de compra.'],
   ['Wix Stores','wix','#edf1f5','Busca productos, compara variantes y prepara enlaces de compra.'],
   ['Yotpo','star','#ff9854','Consulta la valoración y resume las reseñas públicas de un producto.'],
   ['Smile.io','smile','#49d2b6','Explica los premios y consulta el saldo con el número de socio y el correo.'],
   ['Reversso','returns','#bd99ff','Gestiona cambios y devoluciones y comparte el enlace de seguimiento.'],
   ['Bsale','store','#ff9559','Consulta stock por sucursal y busca boletas electrónicas con el correo de compra.']
  ]],
  ['CRM',[
   ['HubSpot','hubspot','#ff7a59','Consulta contactos y tickets durante la conversación.'],
   ['Salesforce','salesforce','#19b5f1','Consulta, crea y edita registros con los permisos del CRM.'],
   ['Zoho CRM','zoho','#ff8588','Gestiona contactos e interesados, crea negocios y agenda tareas.'],
   ['Dynamics 365','dynamics365','#8696ff','Gestiona contactos, interesados, oportunidades y tareas de seguimiento.'],
   ['Kommo','book','#61baff','Consulta productos y contactos, crea negocios y programa tareas.'],
   ['Pipedrive','people','#57d597','Gestiona contactos y oportunidades, cambia etapas y agenda tareas.'],
   ['ActiveCampaign','mail','#86aaff','Actualiza contactos, añade notas y aplica etiquetas autorizadas.'],
   ['Odoo','odoo','#dc92c5','Gestiona contactos y oportunidades, actualiza etapas y consulta inventario.'],
   ['RD Station Marketing','lead','#69baff','Registra conversiones y solicitudes de llamada con consentimiento.']
  ]],
  ['Agendamiento',[
   ['Calendly','calendly','#69aaff','Consulta horarios disponibles y crea reservas.'],
   ['Reservo','calendar','#859fff','Busca horarios, crea citas y gestiona su estado.'],
   ['Google Calendar','googlecalendar','#6aaaff','Consulta disponibilidad, busca, crea, reagenda y cancela reservas.'],
   ['Outlook Calendar','microsoftoutlook','#53b7ff','Busca horarios y reservas, agenda, cambia o cancela citas.'],
   ['AgendaPro','calendar','#cfced5','Consulta servicios y horarios, busca, crea, reagenda y cancela citas.'],
   ['API de reservas','calendar','#8eaaff','Conecta tu propia API para consultar disponibilidad y gestionar reservas.']
  ]],
  ['Pagos',[
   ['Stripe · Payment Links','stripe','#9f94ff','Comparte el enlace de un plan de suscripción que ya creaste en Stripe.'],
   ['Mercado Pago','mercadopago','#54cafa','Genera enlaces en pesos chilenos y consulta el estado del cobro.'],
   ['Stripe','stripe','#9f94ff','Envía enlaces de Stripe Checkout y comprueba si se pagaron.'],
   ['Webpay Plus','payment','#e399dd','Envía un enlace en pesos chilenos y verifica el pago.'],
   ['Forpay','payment','#51dbb6','Crea enlaces en pesos chilenos y consulta el resultado del pago.']
  ]],
  ['Envíos',[
   ['CorreosChile','mail','#ff6369'],['Envíame','box','#8496ff'],['SimpliRoute','route','#b396ff'],
   ['DispatchTrack / Beetrack','truck','#ff9047'],['Shipit','box','#71acff'],['99minutos','box','#49d5a8'],
   ['Drivin','route','#879eff'],['Chilexpress','truck','#f0b547'],['Shippify','truck','#ff67b8']
  ].map(item=>[...item,'Consulta el estado de una entrega desde el chat.'])],
  ['Facturación y ERP',[
   ['Siigo','store','#58bfff','Busca productos, compara precios y consulta existencias por bodega.'],
   ['Alegra','book','#43d8d1','Consulta productos, facturas y saldos y gestiona clientes.'],
   ['Defontana','store','#62c4ff','Consulta stock por bodega y precio de venta por código.']
  ]],
  ['Documentos y firmas',[
   ['DocuSign','download','#b595ff','Prepara borradores, envía una plantilla para firma y consulta el estado del sobre.'],
   ['Notion','notion','#eef2f4','Lee páginas compartidas, crea páginas y agrega resúmenes.'],
   ['Dropbox','dropbox','#719fff','Busca archivos públicos y comparte enlaces de descarga temporales.'],
   ['Dropbox Sign','sign','#75a4ff','Consulta el estado de una firma y envía recordatorios al firmante.']
  ]],
  ['Datos',[
   ['PostgreSQL','postgresql','#7fb7e1','Consulta tablas y vistas o modifica registros con SQL según los permisos de la conexión.'],
   ['Google Sheets','googlesheets','#55cf8b','Usa una hoja de cálculo como catálogo de productos.'],
   ['Airtable','airtable','#ffb346','Crea, consulta o actualiza registros por ID y guarda contactos por correo.'],
   ['Google Sheets · Leads','googlesheets','#55cf8b','Verifica los encabezados y guarda interesados en la pestaña que elijas.'],
   ['Excel Online','microsoftexcel','#52d299','Consulta encabezados y busca productos en páginas de 20 filas.'],
   ['Google Maps','googlemaps','#65d79a','Encuentra locales y consulta su dirección, horario y teléfono.']
  ]],
  ['Comunicación',[
   ['Slack','slack','#46d5b5','Avisa a tu equipo en el canal de Slack que elijas.'],
   ['Microsoft Teams','microsoftteams','#999aff','Envía avisos al canal de Teams configurado.'],
   ['Outlook Mail','microsoftoutlook','#53b7ff','Envía un resumen de la solicitud al correo de tu equipo.']
  ]],
  ['API y webhooks',[
   ['Tienda por API','api','#93b4ff','Conecta tu catálogo mediante API, webhooks o una importación programada.'],
   ['n8n','n8n','#ff668a','Inicia un flujo de n8n Cloud con la solicitud confirmada por el cliente.'],
   ['Make','make','#c38bff','Envía una solicitud confirmada a un escenario de Make.'],
   ['Zapier','zapier','#ff9047','Activa un Zap con el resumen que autorizó el cliente.']
  ]]
 ];
 const capabilities=[
  ['Buscar información',[
   ['PRODUCTOS','Recomendar según el presupuesto','Filtra el catálogo por precio, marca y stock. Si el cliente busca una cafetera por menos de $90.000, le muestra solo opciones disponibles dentro de ese monto.'],
   ['SUCURSALES','Encontrar el local más cercano','Usa la ubicación que comparte el cliente para buscar las sucursales más cercanas en tu listado.'],
   ['PLANILLAS','Consultar datos en Excel','Busca en hojas, rangos y filas autorizadas. Por ejemplo, encuentra la tarifa de despacho para una comuna.'],
   ['PEDIDOS','Informar el estado de una compra','Consulta el pedido en la tienda y explica en qué etapa está. Si la tienda lo exige, verifica primero el correo del comprador.']
  ]],
  ['Responder',[
   ['CARRUSELES','Mostrar opciones para comparar','Presenta productos en tarjetas con imágenes y precios para que el cliente elija sin salir del chat.'],
   ['BOTONES','Guiar una decisión','Ofrece respuestas rápidas como «Retiro» o «Despacho», o deja opciones permanentes en los canales compatibles.'],
   ['ARCHIVOS','Generar una cotización','Crea un archivo con los productos, cantidades y precios que el cliente confirmó en la conversación.'],
   ['BIBLIOTECA','Compartir un documento original','Busca por nombre, tipo o etiqueta. Puedes permitir que consulte un PDF y autorizar por separado su envío en canales compatibles.']
  ]],
  ['Coordinar la atención',[
   ['AGENTES IA','Consultar a otro agente','Pide a un agente especializado que confirme una condición de garantía y sigue atendiendo al cliente con esa respuesta.'],
   ['DEPARTAMENTO','Cambiar el área responsable','Mueve el ticket de Ventas a Logística y sigue conversando con el cliente mientras reúne los datos del pedido.'],
   ['EQUIPO','Pasar el caso a una persona','Deriva el ticket a un departamento o a un ejecutivo de Desk. Puedes definir qué hacer fuera del horario de atención.'],
   ['CONTEXTO','Dejar una nota interna','Resume lo que pidió el cliente y deja un comentario en el ticket con lo que falta por resolver.']
  ]],
  ['Gestionar tickets',[
   ['ETIQUETAS','Clasificar el motivo de contacto','Agrega etiquetas como «Retiro en tienda» y «Cambio de fecha» para identificar el caso.'],
   ['METADATOS','Completar la ficha del cliente','Pide los datos que faltan y actualiza los campos del contacto o del ticket, como el correo o el número de pedido.'],
   ['PRIORIDAD','Atender primero lo urgente','Sube o baja la prioridad según tus reglas. Por ejemplo, da preferencia a un cambio de retiro para hoy.'],
   ['CIERRE','Cerrar o ignorar una conversación','Cuando resuelve el caso, se despide y cierra el ticket con o sin encuesta. Si detecta spam, puede ignorarlo sin responder.']
  ]],
  ['Hacer seguimiento',[
   ['MEMORIA','Recordar preferencias','Guarda datos para usarlos más adelante. Si el cliente ya eligió una sucursal, puede retomarla al coordinar el retiro.'],
   ['DATOS PENDIENTES','Retomar una solicitud','Si falta la cantidad de unidades para cotizar, retoma la conversación y pregunta solo por ese dato.'],
   ['INACTIVIDAD','Esperar una respuesta','El temporizador global activa una instrucción tras un periodo sin mensajes. Cada vez que el cliente escribe, el plazo vuelve a empezar.'],
   ['RECORDATORIOS','Volver a contactar en el plazo acordado','El agente puede programar un recordatorio para revisar una cotización. El plazo se cuenta desde que lo programa.']
  ]],
  ['Automatizar',[
   ['FLUJOS','Aplicar reglas de negocio','Ejecuta un flujo para comprobar la cobertura de despacho antes de ofrecer una fecha de entrega.'],
   ['CÓDIGO','Calcular y transformar datos','Usa una función que defines para calcular descuentos por volumen o convertir medidas antes de cotizar.'],
   ['CONSULTAS HTTP','Verificar un dato en tu sistema','Consulta una API con la autenticación configurada para confirmar, por ejemplo, si una garantía sigue vigente.'],
   ['SERVIDOR MCP','Ejecutar acciones autorizadas','Usa las funciones que tu equipo habilita en un servidor MCP remoto, como consultar la disponibilidad de un técnico.']
  ]]
 ];
 const tabs=[['connections','Integraciones'],['agents','Agentes'],['voice','Voice'],['knowledge','Conocimiento'],['tools','Capacidades'],['rules','Derivación'],['testing','Pruebas y mejora']];
 const agents=[
  ['Ecommerce','Recomienda productos y acompaña la compra','¿Qué cafetera me sirve para ocho personas?','Consulta el catálogo, compara opciones y prepara el carrito cuando el cliente elige.','El cliente recibe el enlace de pago de la tienda.'],
  ['Preguntas frecuentes','Responde con información verificada','¿Cuántos días tengo para cambiar mi compra?','Busca la política vigente en las fuentes que elegiste. Si falta información, pide apoyo al equipo.','El cliente conoce el plazo y los requisitos para el cambio.'],
  ['Postventa','Resuelve consultas después de la compra','Mi pedido llegó incompleto. ¿Qué hago?','Pide el número de pedido y registra qué producto falta. Aplica tu política de atención.','Si hace falta una revisión, Sofía de Logística recibe el caso con los antecedentes.'],
  ['Reservas','Coordina citas con tu agenda','¿Puedo mover mi cita al viernes?','Consulta horarios disponibles y pide confirmación antes de cambiar la reserva en la agenda conectada.','El cliente recibe la nueva fecha y hora una vez confirmado el cambio.'],
  ['Leads','Califica oportunidades comerciales','Me interesa una cotización para tres sucursales.','Pregunta por cantidades, plazos y datos de contacto. Guarda las respuestas en los campos que definiste.','Tomás de Ventas recibe la solicitud con los datos para cotizar.'],
  ['Filtro de spam','Separa el spam de las consultas reales','Me llegó una promoción y tengo una duda.','Distingue una consulta sobre una promoción de la publicidad no solicitada. Ignora el spam claro y conserva los casos dudosos.','Las consultas válidas o ambiguas siguen al equipo o agente que definas.'],
  ['Orquestador','Coordina varios agentes','¿Hay stock y cuándo llega mi pedido anterior?','Identifica las dos consultas. Puede pedir ayuda a otro agente y retomar la conversación o transferirle el caso.','Ventas consulta el catálogo y Postventa revisa el pedido sin pedirle al cliente que vuelva a explicar su consulta.']
 ];
 const panel=(key,title,description,body)=>`<section role="tabpanel" id="br-sd-panel-${key}" aria-labelledby="br-sd-tab-${key}" data-studio-detail-panel="${key}" ${key===tabs[0][0]?'':'hidden'}>
  <div class="br-dd-section-title"><h3>${title}</h3><p>${description}</p></div>${body}</section>`;
 const cards=items=>`<div class="br-sd-grid br-sd-cards">${items.map(([label,title,detail])=>`<article class="br-sd-widget"><small>${label}</small><h4>${title}</h4><p>${detail}</p></article>`).join('')}</div>`;
 return `<dialog class="br-desk-details br-studio-details" id="br-studio-details" aria-labelledby="br-studio-details-title"><header class="br-dd-header"><div><span class="br-kicker">ADERESO STUDIO · EN DETALLE</span><h2 id="br-studio-details-title">Un agente que conoce tu negocio.<br><em>Y sabe cómo actuar.</em></h2><p>Crea un agente personalizado con prompts o adapta uno preconfigurado a tu negocio.</p></div><button type="button" class="br-dd-close" data-studio-details-close aria-label="Cerrar detalles de Studio"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header><nav class="br-dd-tabs" role="tablist" aria-label="Explorar Adereso Studio">${tabs.map(([id,name],i)=>`<button type="button" role="tab" id="br-sd-tab-${id}" aria-controls="br-sd-panel-${id}" aria-selected="${i===0}" tabindex="${i===0?0:-1}" data-studio-detail-tab="${id}">${name}</button>`).join('')}</nav><div class="br-dd-body">
 ${panel('agents','Configura tu agente sin programar','En un agente personalizado, defines el objetivo, la personalidad y el estilo de comunicación con prompts en lenguaje natural. Los agentes preconfigurados ya traen una especialidad y puedes ajustar sus instrucciones, fuentes y acciones.',`
  <div class="br-sd-options" role="group" aria-label="Ejemplos de agentes">
   <button type="button" data-sd-agent="custom" aria-pressed="true">Personalizado</button>
   ${agents.map(([name],i)=>`<button type="button" data-sd-agent="${i}" aria-pressed="false">${name}</button>`).join('')}
  </div>
  <div aria-live="polite">
   <div class="br-sd-grid" data-sd-example="custom">
    <article class="br-sd-widget"><small>NO-CODE · EJEMPLO DE PROMPT</small><h4>Coordina una prueba de manejo</h4><div class="br-sd-answer">«Ayuda a reservar una prueba de manejo. Sé cercano y paciente. Haz una pregunta a la vez y pide solo los datos que falten para la reserva.»</div></article>
    <article class="br-sd-widget"><small>ASÍ RESPONDE EL AGENTE</small><p>«Soy Camila. Quiero probar el SUV el viernes.»</p><div class="br-sd-result">«¡Hola, Camila! ¿A qué hora te gustaría probar el SUV el viernes?»</div></article>
   </div>
   ${agents.map(([name,title,question,action,result],i)=>`<div class="br-sd-grid" data-sd-example="${i}" hidden>
   <article class="br-sd-widget"><small>${name.toUpperCase()} · EJEMPLO</small><h4>${title}</h4><div class="br-sd-answer">«${question}»</div></article>
   <article class="br-sd-widget"><small>QUÉ HACE EL AGENTE</small><p>${action}</p><div class="br-sd-result">${result}</div></article>
  </div>`).join('')}</div>`)}
 ${panel('voice','Voice · Atención por teléfono','Un agente de voz puede llamar a un contacto, conversar sobre su solicitud y registrar el resultado.',cards([
  ['LLAMADAS SALIENTES','Del formulario a la llamada','Una persona pide una prueba de manejo. Con la cuenta y el canal habilitados, el agente la llama y pregunta qué modelo le interesa y cuándo podría asistir.'],
  ['DESPUÉS DE LA LLAMADA','Datos para el equipo','El agente de Leads resume la conversación y registra los datos solicitados. Valentina de Ventas recibe el modelo y el horario preferido para confirmar la prueba.'],
  ['CONEXIÓN','Telefonía compatible','Para usar tu número, revisamos la conexión con tu proveedor de telefonía, por ejemplo mediante Twilio o SIP.'],
  ['LLAMADAS ENTRANTES · PILOTO','Disponibilidad por cuenta','Antes de activar la atención de llamadas entrantes, confirmamos la disponibilidad para tu cuenta, número y canal.']
 ]))}
 ${panel('knowledge','Base de conocimiento','Elige una fuente para ver cómo la usa el agente al responder.',`
  <div class="br-sd-grid">
   <div class="br-sd-choices" role="group" aria-label="Fuentes de conocimiento">
    ${sources.map(([key,name,detail],i)=>`<button type="button" class="br-sd-source" data-studio-source="${key}" aria-pressed="${!i}">${mark(key)}<span><b>${name}</b>${detail}</span></button>`).join('')}
   </div>
   <article class="br-sd-widget br-sd-preview"><small>EJEMPLO DE RESPUESTA</small>
    <div aria-live="polite">${sources.map(([key,,,question,answer,ref],i)=>`<div data-studio-source-answer="${key}" ${i?'hidden':''}><h4>${question}</h4><div class="br-sd-answer">${answer}<small>Fuente · ${ref}</small></div></div>`).join('')}</div>
    <p>Para consultar datos que cambian, como el stock o el estado de un pedido, conecta tu tienda en Integraciones.</p>
   </article>
  </div>`)}
 ${panel('tools','¿Qué puede hacer tu agente IA?','Elige una tarea para ver ejemplos. Las acciones disponibles dependen del canal, los permisos y la configuración del agente.',`
  <div class="br-sd-options" role="group" aria-label="Capacidades por tarea">
   ${capabilities.map(([name],i)=>`<button type="button" data-sd-task="${i}" aria-pressed="${i===0}">${name}</button>`).join('')}
  </div>
  <div aria-live="polite">${capabilities.map(([,items],i)=>`<div data-sd-actions="${i}" ${i?'hidden':''}>${cards(items)}</div>`).join('')}</div>`)}
 ${panel('connections',`Explora las ${catalog.flatMap(([,items])=>items).length} integraciones de Studio`,'Elige qué sistemas puede consultar tu agente y qué acciones le autorizas según tu cuenta.',`
  <div class="br-sd-options br-sd-filters" role="group" aria-label="Filtrar integraciones">
   ${['Todas',...catalog.map(([group])=>group)].map((label,i)=>`<button type="button" data-sd-filter="${i}" aria-pressed="${!i}">${label}</button>`).join('')}
   <input type="search" data-sd-search aria-label="Buscar integraciones" placeholder="Buscar integraciones">
  </div>
  ${catalog.map(([group,items],i)=>`<div class="br-sd-group" data-sd-group="${i+1}"><h4>${group}</h4><div class="br-sd-grid">
   ${items.map(([name,key,color,detail])=>`<article class="br-sd-connector">${mark(key,color)}<div><b>${name}</b><p>${detail}</p></div></article>`).join('')}
  </div></div>`).join('')}
  <p data-sd-empty role="status" hidden>Sin resultados. Prueba con otro nombre o selecciona Todas.</p>
  <p class="br-sd-custom">¿Usas otro sistema? Puedes configurar herramientas HTTP y webhooks. Las consultas SQL dependen del plan y los permisos.</p>`)}
 <section role="tabpanel" id="br-sd-panel-rules" aria-labelledby="br-sd-tab-rules" data-studio-detail-panel="rules" hidden><div class="br-dd-section-title"><h3>Tú defines qué resuelve y qué deriva.</h3><p>Objetivos, instrucciones y límites para atender con el criterio de tu negocio.</p></div><div class="br-sd-grid"><article class="br-sd-widget"><small>REGLAS DEL EJEMPLO</small><div class="br-sd-rule"><span>Consulta de stock o pedido</span><b>Resuelve Agente IA</b></div><div class="br-sd-rule"><span>Cambiar retiro al domingo</span><b>Requiere autorización humana</b></div><div class="br-sd-rule"><span>Destino de la excepción</span><b>Logística · Sofía</b></div><p>Las reglas de Desk distribuyen el ticket entre los ejecutivos del departamento.</p></article><article class="br-sd-widget br-sd-preview"><small>PRUEBA EL CRITERIO</small><div class="br-sd-options"><button type="button" data-studio-rule="normal" aria-pressed="true">¿Dónde está mi pedido?</button><button type="button" data-studio-rule="exception" aria-pressed="false">Quiero retirar el domingo</button></div><div class="br-sd-answer" data-studio-rule-answer role="status">El agente consulta la tienda y responde con el estado del pedido.<small>Resultado: resuelve IA</small></div><div class="br-sd-context-pack"><b>Al derivar conserva</b><span>Conversación</span><span>Pedido</span><span>Motivo</span><span>Resumen</span></div></article></div></section>
 <section role="tabpanel" id="br-sd-panel-testing" aria-labelledby="br-sd-tab-testing" data-studio-detail-panel="testing" hidden><div class="br-dd-section-title"><h3>Prueba, revisa y mejora.</h3><p>Comprueba cómo responde tu agente antes de llevar los cambios a la atención.</p></div><div class="br-sd-test-stages"><span><i>1</i><b>Configura</b><small>Conocimiento, acciones y reglas</small></span><span><i>2</i><b>Prueba</b><small>Consultas normales y excepciones</small></span><span><i>3</i><b>Revisa</b><small>Cambios antes de publicar</small></span><span><i>4</i><b>Mejora</b><small>Conversaciones y resultados</small></span></div><div class="br-sd-grid"><article class="br-sd-widget"><small>CASOS PARA PROBAR</small><div class="br-sd-rule"><span>Producto disponible</span><b>Busca y recomienda</b></div><div class="br-sd-rule"><span>Faltan datos del pedido</span><b>Pide el dato necesario</b></div><div class="br-sd-rule"><span>La gestión exige autorización</span><b>Deriva con contexto</b></div></article><article class="br-sd-widget"><small>OPERACIÓN DEL AGENTE</small><h4>Observa qué pasó, no solo qué dijo.</h4><p>Revisa conversaciones, acciones ejecutadas y resultados. Usa las pruebas y la información de operación para ajustar sus fuentes y reglas.</p><div class="br-sd-context-pack"><span>Conversaciones</span><span>Analítica</span><span>Monitoreo</span></div></article></div></section>
 <footer class="br-dd-sources"><span>Ejemplos ilustrativos · Capacidades según configuración y conexiones.</span><a href="https://help.adereso.ai/adereso-studio/949N1jefqPuH1stCBVAgbj" target="_blank" rel="noopener noreferrer">Centro de ayuda de Studio ↗</a></footer></div></dialog>`;
}
function deskDetailsMarkup(){
 const channels=[['whatsapp','WhatsApp','Mensajería con varios ejecutivos y números empresariales.','Conexión oficial de WhatsApp Business. Las plantillas, permisos y ventanas de atención dependen de Meta.'],['instagram','Instagram','Conversaciones y atención de tu comunidad.','Conecta la cuenta con sus permisos de Meta; cada tipo de interacción tiene su alcance.'],['facebook','Facebook','Messenger y atención de tu Fanpage.','Reúne mensajes y comentarios según los permisos y las opciones del canal conectado.'],['email','Correo','Tus casillas, en la misma operación.','La conversación puede continuar en el ticket abierto; si ya se cerró, una nueva respuesta puede crear otro ticket.'],['webchat','Chat web','Atención desde tu propio sitio.','Instala el widget en tu web y conecta sus conversaciones a la bandeja compartida.'],['x','X / Twitter','Atención desde tu cuenta social.','La conexión y la posibilidad de responder dependen de los permisos y condiciones de X.'],['linkedin','LinkedIn','Otro punto de contacto de tu marca.','La cuenta y sus permisos definen el alcance de la conexión.'],['tiktok','TikTok Business','Incorpora tu cuenta Business.','Requiere una cuenta y permisos compatibles con la integración de TikTok.'],['appstore','App Store','Recibe y monitorea reseñas.','Las reseñas llegan como tickets. La respuesta pública se gestiona fuera de Desk.'],['playstore','Play Store','Reseñas con respuesta desde Desk.','Recibe reseñas y responde desde el ticket, con un máximo de 350 caracteres.']];
 return `<dialog class="br-desk-details" id="br-desk-details" aria-labelledby="br-desk-details-title"><header class="br-dd-header"><div><span class="br-kicker">ADERESO DESK · EN DETALLE</span><h2 id="br-desk-details-title">Tus canales. Tu equipo.<br><em>Una operación conectada.</em></h2><p>Organiza quién atiende, cuánto puede recibir y qué contexto necesita para resolver.</p></div><button type="button" class="br-dd-close" data-desk-details-close aria-label="Cerrar detalles de Desk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
 <nav class="br-dd-tabs" role="tablist" aria-label="Explorar Adereso Desk">${[['channels','Canales'],['team','Equipo y reparto'],['capacity','Control de carga'],['context','Contexto y gestión']].map(([id,label],i)=>`<button type="button" role="tab" id="br-dd-tab-${id}" aria-controls="br-dd-panel-${id}" aria-selected="${i===0}" tabindex="${i===0?0:-1}" data-desk-detail-tab="${id}">${label}</button>`).join('')}</nav>
 <div class="br-dd-body">
 <section role="tabpanel" id="br-dd-panel-channels" aria-labelledby="br-dd-tab-channels" data-desk-detail-panel="channels"><div class="br-dd-section-title"><h3>El canal cambia. Tu forma de atender, no.</h3><p>Varias cuentas, números y marcas pueden convivir en la misma bandeja.</p></div><div class="br-dd-channel-grid">${channels.map(([id,name,summary,detail],i)=>`<button type="button" data-dd-channel="${i}" aria-pressed="${i===0}" aria-controls="br-dd-channel-info"><i class="br-dd-channel-icon ${id}">${['whatsapp','instagram','email','webchat'].includes(id)?channelIcon(id):({facebook:'f',x:'𝕏',linkedin:'in',tiktok:'♪',appstore:'A',playstore:'▷'})[id]}</i><b>${name}</b><span>${summary}</span></button>`).join('')}</div><div class="br-dd-channel-info" id="br-dd-channel-info" role="status" aria-live="polite">${channels.map(([,name,,detail],i)=>`<p data-dd-channel-copy="${i}" ${i?'hidden':''}><b>${name}</b>${detail}</p>`).join('')}</div><p class="br-dd-footnote">Las cuentas conectadas, sus permisos y las condiciones de cada canal definen qué interacciones puedes recibir y responder.</p></section>
 <section role="tabpanel" id="br-dd-panel-team" aria-labelledby="br-dd-tab-team" data-desk-detail-panel="team" hidden><div class="br-dd-section-title"><h3>Tu equipo crece. La atención sigue ordenada.</h3><p>Organiza personas por especialidad, marca o turno y define qué canales puede atender cada una.</p></div><div class="br-dd-grid"><article class="br-dd-widget br-dd-unlimited"><span class="br-dd-eyebrow">ESPACIO PARA TODO TU EQUIPO</span><strong>∞</strong><h4>Usuarios humanos ilimitados</h4><p>Suma ejecutivos sin un cobro adicional por cada usuario de la mesa de ayuda.</p><small>El modelo se basa en conversaciones; volumen, módulos y servicios se definen en la propuesta.</small><div class="br-dd-roles"><span>Ejecutivos</span><span>Supervisión</span><span>Administración</span></div></article><article class="br-dd-widget"><span class="br-dd-eyebrow">DE LA CONSULTA A SU RESPONSABLE</span><h4>Departamento + ejecutivo</h4><div class="br-dd-example-ticket"><small>WhatsApp · Ticket #1042</small><b>Juan quiere cambiar su retiro.</b></div><div class="br-dd-form"><label>Departamento<select data-dd-department><option>Logística</option><option>Ventas</option><option>Postventa</option></select></label><label>Ejecutivo<select data-dd-executive><option>Asignación automática</option><option>Sofía</option><option>Tomás</option><option>Pedro</option></select></label></div><div class="br-dd-route-result" data-dd-route-result aria-live="polite">Logística → Asignación automática</div><p>Deriva o reasigna desde el ticket. Cada ejecutivo recibe los canales y departamentos para los que está habilitado.</p></article><article class="br-dd-widget br-dd-wide"><span class="br-dd-eyebrow">REGLAS QUE SE ADAPTAN A TU OPERACIÓN</span><div class="br-dd-three"><div><b>Automática</b><p>Reparte por turno o prioriza a quien tiene menos tickets esperando respuesta.</p></div><div><b>Manual o mixta</b><p>Tu equipo elige al responsable cuando el caso lo requiere.</p></div><div><b>Continuidad</b><p>Puedes priorizar la relación con quien ya atendió al cliente. Esta opción no se combina con topes activos.</p></div></div></article></div></section>
 <section role="tabpanel" id="br-dd-panel-capacity" aria-labelledby="br-dd-tab-capacity" data-desk-detail-panel="capacity" hidden><div class="br-dd-section-title"><h3>Reparte mejor. Evita sobrecargar al equipo.</h3><p>Define límites de tickets abiertos y de tickets esperando respuesta, generales o personalizados por ejecutivo.</p></div><div class="br-dd-grid"><article class="br-dd-widget br-dd-wide"><div class="br-dd-widget-top"><div><span class="br-dd-eyebrow">PRUEBA CÓMO SE DISTRIBUYE</span><h4>Un ticket. La persona con capacidad.</h4></div><div class="br-dd-switch" role="group" aria-label="Regla de reparto de ejemplo"><button type="button" data-dd-mode="turn" aria-pressed="true">Por turno</button><button type="button" data-dd-mode="load" aria-pressed="false">Por carga</button></div></div><p data-dd-mode-copy>Por turno: recibe quien lleva más tiempo sin una nueva asignación, entre los disponibles.</p><div class="br-dd-agents">${[['S','Sofía',2],['T','Tomás',4],['P','Pedro',1]].map(([initial,name,count],i)=>`<div data-dd-agent="${i}"><header><i>${initial}</i><b>${name}</b><small data-dd-agent-status>${count===4?'Al tope':'Disponible'}</small></header><div class="br-dd-load"><i style="width:${Number(count)*25}%"></i></div><span data-dd-agent-count>${count} / 4 tickets</span></div>`).join('')}</div><div class="br-dd-sim-actions"><button type="button" data-dd-assign>Asignar siguiente ticket ${icon('arrow')}</button><button type="button" data-dd-reset aria-label="Reiniciar ejemplo de reparto">↻</button><span data-dd-assignment-result role="status" aria-live="polite">Tomás está al tope. El siguiente ticket irá a alguien con cupo.</span></div><small class="br-dd-footnote">Ejemplo ilustrativo con un tope de 4. Aquí no cambias la configuración de tu operación.</small></article><article class="br-dd-widget"><span class="br-dd-eyebrow">CUANDO TODOS ESTÁN AL TOPE</span><h4>Los tickets quedan en cola</h4><div class="br-dd-queue"><span>#1046</span><span>#1047</span><span>#1048</span><i>→</i><b>Próximo cupo</b></div><p>La asignación se reanuda cuando se libera capacidad. Puedes priorizar los más antiguos o los más recientes.</p></article><article class="br-dd-widget"><span class="br-dd-eyebrow">DISPONIBILIDAD Y HORARIOS</span><h4>Define cuándo recibir casos</h4><div class="br-dd-statuses"><span>● Disponible</span><span>○ Ausente</span><span>◷ Fuera de horario</span></div><p>Configura estados de conexión, horarios y si un ejecutivo está habilitado para recibir asignaciones.</p></article><article class="br-dd-widget br-dd-wide"><span class="br-dd-eyebrow">CASOS QUE REQUIEREN SEGUIMIENTO</span><h4>En progreso puede tener su propia carga</h4><div class="br-dd-progress-example"><div><strong>3</strong><span>Consumen cupos normales</span></div><b>+</b><div><strong>7</strong><span>En progreso, separados</span></div><b>=</b><div><strong>10</strong><span>Tickets abiertos en total</span></div></div><p>Si tu cuenta tiene En progreso y activas la separación, esos casos dejan de ocupar los topes normales. Su umbral es una alerta informativa: permite continuar.</p></article></div></section>
 <section role="tabpanel" id="br-dd-panel-context" aria-labelledby="br-dd-tab-context" data-desk-detail-panel="context" hidden><div class="br-dd-section-title"><h3>Cada caso, con contexto y trazabilidad.</h3><p>Tu equipo encuentra lo necesario para continuar sin volver a preguntar lo mismo.</p></div><div class="br-dd-grid"><article class="br-dd-widget br-dd-wide"><span class="br-dd-eyebrow">UN ESTADO PARA CADA MOMENTO</span><div class="br-dd-three"><div><b class="br-dd-state-open">Abierto</b><p>El caso sigue en atención.</p></div><div><b>Cerrado</b><p>La gestión terminó.</p></div><div><b>Ignorado</b><p>Spam o consultas que no requieren atención.</p></div></div><small>“Esperando respuesta” y “Abordado” permiten distinguir pendientes y primera atención; son criterios diferentes del estado del ticket.</small></article><article class="br-dd-widget"><span class="br-dd-eyebrow">TIPIFICACIÓN</span><h4>Información que sirve para resolver</h4><div class="br-dd-tags"><span>Cambio de retiro</span><span>Compra</span></div><dl><div><dt>Pedido</dt><dd>#1061</dd></div><div><dt>Producto</dt><dd>Cafetera Aura</dd></div><div><dt>Próximo paso</dt><dd>Confirmar disponibilidad</dd></div></dl><p>Etiquetas y campos personalizados para clasificar, filtrar y analizar la atención.</p></article><article class="br-dd-widget"><span class="br-dd-eyebrow">HISTORIAL Y COLABORACIÓN</span><h4>Lo que ocurrió, a mano</h4><ol class="br-dd-timeline"><li>Consulta recibida por WhatsApp</li><li>Asignada a Sofía · Logística</li><li>Nota interna para coordinar el retiro</li><li>Datos actualizados en el ticket</li></ol><p>Revisa otros tickets del cliente y el historial de asignaciones para recuperar el contexto.</p></article><article class="br-dd-widget"><span class="br-dd-eyebrow">TU NEGOCIO CONECTADO</span><h4>Clientes y pedidos en la atención</h4><div class="br-dd-tags"><span>Shopify</span><span>HubSpot</span><span>Salesforce</span></div><p>Consulta información conectada al caso según la integración, los permisos y el alcance configurado.</p></article><article class="br-dd-widget"><span class="br-dd-eyebrow">VISIBILIDAD DE LA OPERACIÓN</span><h4>Mide para mejorar</h4><div class="br-dd-metric-list"><span>Volumen de tickets</span><span>Respuesta y atención</span><span>Carga por ejecutivo</span><span>Cumplimiento de SLA</span></div><p>Revisa por equipo, canal o ejecutivo. Los objetivos de atención se configuran para tu operación.</p></article></div></section>
 <footer class="br-dd-sources"><span>Profundiza en el centro de ayuda</span><a href="https://help.adereso.ai/adereso-desk/8V6t5ZQ1qZKNr5hQR6n8uq/gu%C3%ADa-de-adereso-desk-atenci%C3%B3n-equipos-canales-y-anal%C3%ADtica/8V6t5ZQ1qXaXLk1viJ9WB3" target="_blank" rel="noopener noreferrer">Guía de Desk ↗</a><a href="https://help.adereso.ai/administrador/8eb5QjUUPugzFCKxNAwGQB/topes-de-asignaci%C3%B3n/6mVRJLUpmcEma6BMHDuUVJ" target="_blank" rel="noopener noreferrer">Topes y colas ↗</a></footer></div></dialog>`;
}

const section=document.createElement('section');section.id='brochureView';section.className='br-view';section.setAttribute('aria-label','Brochure Adereso');
section.innerHTML=`
<header class="br-nav"><a href="#br-top" data-br-track="nav-intro" class="br-logo"><img src="logoadereso.webp" alt="Adereso" width="132"></a><button type="button" class="br-share br-toolbar-button" data-br-share aria-label="Compartir">${icon('share')}<span>Compartir</span></button><button type="button" class="br-activity-button br-toolbar-button" data-br-activity aria-label="Actividad">${icon('activity')}<span>Actividad</span></button><button type="button" class="br-pdf-button br-toolbar-button" data-br-pdf data-br-track="download-pdf" aria-label="Descargar PDF">${icon('download')}<span class="br-pdf-long">Descargar PDF</span><span class="br-pdf-short">PDF</span></button></header>
<main class="br-main" id="br-top">
<section class="br-credentials br-business-proof br-reveal" id="br-credentials"><div class="br-proof-intro"><div><span class="br-kicker">EXPERIENCIA PARA OPERAR A TU ESCALA</span><h2>Más de 13 años.<br><em>Junto a equipos como el tuyo.</em></h2><p><span>Reúne los mensajes de todos tus canales en un solo lugar.</span> <span>Responde consultas y acompaña a tus clientes en la compra.</span> <span>Resuelve la postventa sin que tengan que repetir su historia.</span></p></div><div class="br-proof-brands"><span>CONFÍAN EN ADERESO</span><div><b class="br-client-logo br-client-walmart"><img src="assets/brochure-logos/walmart.svg" alt="Walmart" width="120" height="55"></b><b class="br-client-logo br-client-cencosud"><img src="assets/brochure-logos/cencosud.svg" alt="Cencosud" width="120" height="55"></b><b class="br-client-logo br-client-falabella"><img src="assets/brochure-logos/falabella.svg" alt="Falabella.com" width="120" height="55"></b><b class="br-client-logo br-client-kitchen-center"><img src="assets/brochure-logos/kitchen-center.svg" alt="Kitchen Center" width="120" height="55"></b><b class="br-client-logo br-client-bayer"><img src="assets/brochure-logos/bayer.svg" alt="Bayer" width="120" height="55"></b><b class="br-client-logo br-client-nutrisco"><img src="assets/brochure-logos/nutrisco.svg" alt="Nutrisco" width="120" height="55"></b><b class="br-client-logo br-client-chilquinta"><img src="assets/brochure-logos/chilquinta.svg" alt="Chilquinta" width="120" height="55"></b><b class="br-client-count"><strong>200+</strong><span>empresas</span></b></div></div></div><div class="br-proof-security br-official-credentials"><div class="br-credential br-credential-meta"><div class="br-credential-art br-meta-cobrand"><img class="br-cobrand-adereso" src="logoadereso.webp" alt="Adereso" width="76" height="16"><i class="br-cobrand-divider" aria-hidden="true"></i><img src="assets/brochure-credentials/meta-business-partner.webp" alt="Meta Business Partner" width="168" height="67"></div><strong>Meta Business Partner</strong><small>Proveedor de WhatsApp Business (BSP)</small></div><div class="br-credential br-credential-iso"><div class="br-credential-art br-iso-lockup"><span class="br-nyce-plate"><img src="assets/brochure-credentials/nyce-iso-27001.png" alt="NYCE · Organización certificada · Seguridad de la Información ISO/IEC 27001" width="85" height="85"></span><img src="assets/brochure-credentials/iqnet-recognized-certification.png" alt="IQNET Recognized Certification" width="85" height="85"></div><strong>ISO/IEC 27001:2022</strong><small>Sistema de Gestión de Seguridad de la Información</small></div><div class="br-credential br-credential-soc"><div class="br-credential-art"><img src="assets/brochure-credentials/insight-soc2-type1.png" alt="Distintivo Insight Assurance · Adereso · SOC 2 Type 1 · 2026" width="85" height="95"></div><strong>SOC 2 Type I</strong><small>Informe independiente · Insight Assurance</small><small>Emitido el 19-10-2026</small><small>Diseño de controles al 01-06-2026</small></div><div class="br-credential br-credential-pentest"><div class="br-credential-art">${icon('shield')}</div><strong>12 pruebas de Ethical Hacking (2023)</strong></div><button type="button" class="br-credential br-credential-trust" data-br-resource="security" aria-haspopup="dialog" aria-controls="br-resource" aria-label="Más sobre seguridad" data-br-track="link-security"><span class="br-credential-art">${icon('arrow')}</span><strong>Más sobre seguridad</strong><small>Seguridad y confianza</small></button></div><div class="br-certification-scope" hidden>${resourceCards(securityEvidence)}</div>${brochureIndustries()}</section>
<section class="br-usecases br-business-needs br-reveal" id="br-usecases"><div class="br-section-head"><div><h2>Las consultas que<br><em>solemos resolver.</em></h2><p class="br-needs-subtitle">Desde la primera pregunta hasta la venta y postventa.</p></div></div><div class="br-needs-list">${[
 ['49,2','Atención y preguntas frecuentes','«¿Cuál es el horario? ¿Cómo funciona?»',100],
 ['12,8','Venta asistida y ecommerce','«¿Tienen stock? ¿Cuál me recomiendan?»',26],
 ['12,2','Filtrado y cierre de casos','Separar spam y contactos que no requieren gestión.',24.8],
 ['10,3','Postventa y seguimiento','«¿Dónde está mi pedido? Necesito un cambio.»',20.9],
 ['6,2','Agendamiento y reservas','«¿Hay hora? Quiero confirmar mi reserva.»',12.6],
 ['4,7','Campañas y contacto proactivo','Avisos, recordatorios y seguimientos para activar la conversación.',9.6],
 ['2,2','Generación y calificación de leads','Captura datos, identifica necesidades y conecta oportunidades con tu equipo.',4.5]
].map(([value,name,quote,width],i)=>`<article style="--br-share:${width}%"><span class="br-need-order">0${i+1}</span><div><h3>${name}</h3><p>${quote}</p><div class="br-need-bar"><i></i></div></div><b>${value}<small>%</small></b></article>`).join('')}</div>
${publicView?'':`
<div class="br-business-cases">
  <h3>Casos de negocio</h3>
  <ul class="br-business-cases-grid">${businessCases.map(businessCaseCard).join('')}</ul>
</div>`}
</section>
<section class="br-loop br-business-journey" id="br-platform"><div class="br-platform-overview"><div class="br-journey-intro" data-br-release-region><div><span class="br-kicker">ASÍ FUNCIONA ADERESO</span><h2>Una plataforma all-in-one para atender,<br><em>vender y mejorar.</em></h2><p>Conecta tus canales, agentes de IA y equipo humano en una sola operación para atender, activar conversaciones y mejorar la experiencia de tus clientes.</p></div><div class="br-release-slot" data-br-release-slot></div></div><nav class="br-journey-index br-platform-cards" aria-label="Cómo funciona la plataforma">${stages.map((s,i)=>({...s,index:i})).filter(s=>s.index!==2).map((s,n)=>{const i=s.index;return `<a href="#br-journey-${i}" data-br-stage="${i}" aria-current="${i===0?'step':'false'}"><span class="br-stage-icon">${icon(['inbox','ai','people','send','feedback'][i])}</span><span class="br-stage-number">0${n+1}</span><strong>${s.product}</strong><b>${i===0?'Omnicanalidad':s.name}</b><p>${['Centraliza todos tus canales y asigna las conversaciones a ejecutivos humanos.','Resuelven tareas complejas conectados a tu tienda y CRM, y derivan a tu equipo con contexto.','Tu equipo continúa con todo el contexto.','Lanza campañas masivas. Envía avisos y recordatorios automáticamente desde tus sistemas.','Mide la experiencia de tus clientes con evaluaciones dentro de la conversación.'][i]}</p></a>`;}).join('')}</nav></div>
<div class="br-journey-panels">
<article class="br-journey-panel br-desk-reference" id="br-journey-0"><div class="br-journey-explain"><span class="br-chapter-number">01</span><span class="br-product">ADERESO DESK · OMNICANALIDAD</span><h3>El cliente elige el canal.<br><em>Tu equipo trabaja en un solo lugar.</em></h3><p>Reúne WhatsApp, Instagram, correo y webchat en una bandeja compartida. Organiza cada conversación por canal, departamento y responsable, con su historial a mano.</p>${exploreProduct('Desk','inbox','Canales, equipos y reglas de atención')}</div><div class="br-product-scene br-desk-scene"><div class="br-live-demo br-desk-live br-desk-intake-demo" data-br-live-demo="dispatch" data-demo-step="0">
<div class="br-intake-hover-bar"><span data-br-dispatch-status>Al llegar aquí o pasar el cursor, verás cómo la consulta entra a Desk.</span><button type="button" data-demo-replay aria-label="Repetir recorrido desde Juan" title="Repetir desde Juan">↻</button><button type="button" data-br-dispatch-play aria-label="Reproducir llegada de consultas">▶ Ver recorrido</button></div><div data-br-dispatch-hover tabindex="0" aria-label="Recorrido de la consulta por el canal hasta la bandeja de Desk"><div class="br-demo-pause-feedback" data-demo-pause-feedback aria-hidden="true"><span><svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true"><rect x="13" y="10" width="8" height="28" rx="2"/><rect x="27" y="10" width="8" height="28" rx="2"/></svg><b>En pausa</b><small>Haz clic para continuar</small></span></div><div class="br-desk-intake-flow"><div class="br-intake-query-stack"><div class="br-intake-query" data-intake-card data-demo-show="0,1,2,3,4">${[['0,1,5,6,7,8,9','J','Juan','¿Puedo cambiar el retiro de mi cafetera Aura al domingo?'],['2','M','Martín','¿Pueden despachar mi pedido a domicilio?'],['3','D','Diego','Necesito cambiar la fecha de retiro.'],['4','E','Elena','¿A qué hora llega mi compra?']].map(([show,initial,name,query],channelIndex)=>`<div data-demo-show="${show.includes('9')?show+',10,11,12,13,14,15,16':show}"><header><i>${initial}</i><b>${name}</b><small>${channelIcon(['whatsapp','instagram','email','webchat'][channelIndex])}${['WhatsApp','Instagram','Correo','Webchat'][channelIndex]}</small></header><p>«${query}»</p></div>`).join('')}</div><div class="br-intake-countdown" data-intake-countdown aria-label="Cliente escribe. La animación comienza en tres segundos."><span>Cliente escribe</span><b data-intake-seconds aria-hidden="true"></b><i><em data-intake-progress></em></i></div><div class="br-intake-queue" aria-hidden="true"><i class="br-queue-back"></i><i class="br-queue-avatar"></i><i class="br-queue-line"></i><i class="br-queue-line br-queue-line-short"></i></div></div>
<div class="br-channel-inlets br-intake-channels">${[['whatsapp','WhatsApp','0,1,5,6,7,8,9'],['instagram','Instagram','2'],['email','Correo','3'],['webchat','Webchat','4']].map(([channel,label,phases])=>`<span data-intake-channel="${channel}" data-demo-focus="${phases}">${channelIcon(channel)}${label}</span>`).join('')}<button type="button" class="br-more-channels" data-desk-details-open data-desk-details-tab="channels" aria-haspopup="dialog" aria-controls="br-desk-details" aria-expanded="false"><i aria-hidden="true">＋</i>Más canales</button></div><div class="br-intake-route" data-intake-route aria-hidden="true"><svg viewBox="0 0 1000 100" preserveAspectRatio="none"><path d="M100 0V30H900V0M300 0V30M500 0V30M700 0V30M500 30V100" fill="none" vector-effect="non-scaling-stroke"/></svg><span>Todos tus canales · Una sola bandeja</span></div></div>
<div class="br-desk-product"><div class="br-desk-rail" aria-hidden="true"><span>＋</span><span>▦</span><span>⌕</span><span>⚙</span><b>✦</b></div><div class="br-desk-shell"><header class="br-desk-header"><img src="logoadereso.webp" alt="Adereso"><b><i></i> Bandeja de entrada</b><span>Analítica⌄</span><span>Módulos</span><span>Administrador</span><small>Ejemplo ilustrativo</small></header><div class="br-desk-session-note"><b>Vista de administrador</b><span>Cada ejecutivo tiene su propia sesión y ve sus tickets asignados.</span></div><div class="br-desk-workspace">
<section class="br-desk-inbox"><header><b>Esperando respuesta</b><small>Todos los canales · <span data-demo-show="0">2 tickets</span><span data-demo-show="1">3 tickets</span><span data-demo-show="2">4 tickets</span><span data-demo-show="3">5 tickets</span><span data-demo-show="4,5,6,7,8,9,10,11,12,13,14,15,16">6 tickets</span></small></header>
${[['1,2,3,4,5,6,7,8,9','1','J','Juan','¿Puedo retirarla el domingo?','1042','whatsapp','WhatsApp','1,2,3,4,5,6,7,8,9','Sofía · Logística'],['2,3,4,5,6,7,8,9','2','M','Martín','¿Pueden despachar mi pedido?','1043','instagram','Instagram','2,3,4,5,6,7,8,9','Tomás · Ventas'],['3,4,5,6,7,8,9','3','D','Diego','Cambiar la fecha de retiro.','1044','email','Correo','3,4,5,6,7,8,9','Pedro · Logística'],['4,5,6,7,8,9','4','E','Elena','¿A qué hora llega mi compra?','1045','webchat','Webchat','4,5,6,7,8,9','Sofía · Postventa']].map(([show,index,initial,name,message,id,channel,label,assigned,owner])=>`<div class="br-desk-ticket ${index==='1'?'is-selected':''}" data-demo-show="${show.includes('9')?show+',10,11,12,13,14,15,16':show}" data-demo-focus="${index}${index==='1'?',5':''}" data-intake-ticket="${index}" ${index==='1'?'data-demo-source="5"':''}${index==='2'?'data-demo-source="7"':''}${index==='3'?'data-demo-source="8"':''}${index==='4'?'data-demo-source="9"':''}><div><i class="br-desk-avatar ${channel}">${initial}<em>${channelIcon(channel)}</em></i><b>${name}</b><small>Ahora</small></div><p>${message}</p><footer><span>#${id} · ${label}</span><b data-demo-show="${show.split(',').filter(n=>!assigned.split(',').includes(n)).join(',')}">Sin asignar</b><b class="br-ticket-owner-chip" data-desk-owner="${index}" data-demo-show="${assigned+',10,11,12,13,14,15,16'}">${owner}</b></footer></div>`).join('')}<div class="br-desk-ticket br-existing-ticket"><div><i class="br-desk-avatar email">P<em>${channelIcon('email')}</em></i><b>Paula</b><small>Hace 6 min</small></div><p>Necesito la boleta de mi pedido.</p><footer><span>#1039 · Correo</span><b>Pedro · Postventa</b></footer></div><div class="br-desk-ticket br-existing-ticket"><div><i class="br-desk-avatar whatsapp">L<em>${channelIcon('whatsapp')}</em></i><b>Luis</b><small>Hace 9 min</small></div><p>¿Cuándo llega mi compra?</p><footer><span>#1038 · WhatsApp</span><b>Tomás · Ventas</b></footer></div></section>
<section class="br-desk-thread"><header><i class="br-desk-avatar">J<em class="wa">${channelIcon('whatsapp')}</em></i><div><b>Juan</b><small>WhatsApp <span data-demo-show="1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16">· Ticket #1042</span></small></div><span data-demo-show="0">Nueva consulta</span><span data-demo-show="5">Logística</span><span data-demo-show="2,3,4,5,6,7,8,9,10,11,12,13,14,15,16">Sofía · Logística</span></header><div class="br-desk-messages"><div class="br-desk-awaiting" data-demo-show="0">La conversación de Juan está por llegar.</div>
<div class="br-desk-msg incoming" data-demo-show="1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16">¿Puedo cambiar el retiro de mi <span data-fact="0">cafetera Aura</span> <span data-fact="2">al domingo</span>?<small>Juan · 10:32</small></div>
<div class="br-desk-event" data-demo-show="1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16">Ticket #1042 · Compra y retiro</div>
<div data-reply="10" class="br-desk-msg outgoing" data-demo-show="10,11,12,13,14,15,16"><span class="br-writing" aria-hidden="true"><i></i><i></i><i></i></span>Hola, Juan. Soy Sofía. ¿Cuál es tu número de pedido?<small>Sofía · Ejecutiva · 10:33</small></div>
<div class="br-desk-msg incoming br-desk-audio" data-demo-show="11,12,13,14,15,16"><span aria-hidden="true">▶ <i class="br-voice">▂▅▃▇▂▆</i></span><b>Audio · 0:03</b><small>Juan · «Pedido <span data-fact="1">1061</span>. ¿Puedo retirarlo el domingo?»</small></div>
<div data-reply="12" class="br-desk-msg outgoing" data-demo-show="12,13,14,15,16"><span class="br-writing" aria-hidden="true"><i></i><i></i><i></i></span>¡Listo, Juan! Tu retiro pasó del sábado al <span data-fact="3">domingo</span>.<small>Sofía · Ejecutiva · 10:34</small></div>
</div><footer class="br-desk-composer"><span>Escribe un mensaje…</span><div><span>♧　☺　✧</span><b>➤ Enviar</b></div></footer></section>
<aside class="br-desk-assignment"><div class="br-desk-context" data-demo-show="0,1,2,3,4,10,11,12,13,14,15,16"><nav aria-label="Contexto del ticket"><button type="button" data-context-phase="13" data-demo-focus="13">Etiquetas</button><button type="button" data-context-phase="14" data-demo-focus="14">Pedidos<i aria-hidden="true"></i></button><button type="button" data-context-phase="15" data-demo-focus="15">Otros tickets<i aria-hidden="true"></i></button><button type="button" data-context-phase="16" data-demo-focus="16">Comentarios<i aria-hidden="true"></i></button></nav>
<section class="br-ticket-facts" data-demo-show="0,1,2,3,4,10,11,12,13"><header>Datos del cliente</header>
<dl class="br-client-details"><dt>Nombre</dt><dd>Juan Pérez</dd><dt>Teléfono</dt><dd>+56 9 •••• 1042</dd><dt>Correo</dt><dd>juan@example.com</dd></dl>
<header>Tipificación del ticket</header><div class="br-human-tags" data-demo-show="13"><b>Retiro en tienda</b><b>Cambio de fecha</b></div><dl class="br-human-fields"><div><dt>Producto</dt><dd><span data-demo-show="0,1,2,3,4,10,11,12" class="br-field-pending">Por completar</span><span data-demo-show="13" data-human-value>Cafetera Aura</span></dd></div><div><dt>Número de pedido</dt><dd><span data-demo-show="0,1,2,3,4,10,11,12" class="br-field-pending">Por completar</span><span data-demo-show="13" data-human-value>#1061</span></dd></div><div><dt>Motivo de contacto</dt><dd><span data-demo-show="0,1,2,3,4,10,11,12" class="br-field-pending">Por completar</span><span data-demo-show="13" data-human-value>Cambiar fecha de retiro</span></dd></div><div><dt>Resumen de atención</dt><dd><span data-demo-show="0,1,2,3,4,10,11,12" class="br-field-pending">Por completar</span><span data-demo-show="13" data-human-value>Sofía confirmó el cambio de retiro del sábado al domingo.</span></dd></div></dl>
<div class="br-crm-note" data-demo-show="13">Integra Desk con tu CRM<div class="br-crm-brands"><!-- Simple Icons 13.21.0, CC0 -->
<b><svg viewBox="0 0 24 24" width="18" height="18" fill="#ff7a59" aria-hidden="true"><path d="M18.164 7.93V5.084a2.198 2.198 0 001.267-1.978v-.067A2.2 2.2 0 0017.238.845h-.067a2.2 2.2 0 00-2.193 2.193v.067a2.196 2.196 0 001.252 1.973l.013.006v2.852a6.22 6.22 0 00-2.969 1.31l.012-.01-7.828-6.095A2.497 2.497 0 104.3 4.656l-.012.006 7.697 5.991a6.176 6.176 0 00-1.038 3.446c0 1.343.425 2.588 1.147 3.607l-.013-.02-2.342 2.343a1.968 1.968 0 00-.58-.095h-.002a2.033 2.033 0 102.033 2.033 1.978 1.978 0 00-.1-.595l.005.014 2.317-2.317a6.247 6.247 0 104.782-11.134l-.036-.005zm-.964 9.378a3.206 3.206 0 113.215-3.207v.002a3.206 3.206 0 01-3.207 3.207z"/></svg>HubSpot</b>
<b><svg viewBox="0 0 24 24" width="18" height="18" fill="#19b5f1" aria-hidden="true"><path d="M10.006 5.415a4.195 4.195 0 013.045-1.306c1.56 0 2.954.9 3.69 2.205.63-.3 1.35-.45 2.1-.45 2.85 0 5.159 2.34 5.159 5.22s-2.31 5.22-5.176 5.22c-.345 0-.69-.044-1.02-.104a3.75 3.75 0 01-3.3 1.95c-.6 0-1.155-.15-1.65-.375A4.314 4.314 0 018.88 20.4a4.302 4.302 0 01-4.05-2.82c-.27.062-.54.076-.825.076-2.204 0-4.005-1.8-4.005-4.05 0-1.5.811-2.805 2.01-3.51-.255-.57-.39-1.2-.39-1.846 0-2.58 2.1-4.65 4.65-4.65 1.53 0 2.85.705 3.72 1.8"/></svg>Salesforce</b>
<span>y otros</span></div></div></section>
<section data-demo-show="14"><header>Pedidos de Juan</header>
<div class="br-store-link">
 <div class="br-store-route">
  <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16l2 15H2Z" fill="#99c752"/><path d="M8 9V6a4 4 0 0 1 8 0v3" fill="none" stroke="#99c752" stroke-width="2"/><path d="M15 12c-5-2-7 1-3 3s1 4-3 2" stroke="#142810" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>Shopify</span>
  <span class="br-store-path" aria-hidden="true"><i></i><i></i></span>
  <span>${icon('inbox')} Desk</span>
 </div>
 <div class="br-store-status"><span>Consultando pedidos en Shopify…</span><span>✓ 2 pedidos encontrados</span></div>
</div>
<article class="br-human-order"><b>Pedido #1061 <em>En preparación</em></b><p>Cafetera Aura · 1 unidad</p><strong>$84.990</strong><span>Retiro en tienda · Domingo</span></article><article class="br-human-order"><b>Pedido #0987 <em>Entregado</em></b><p>Cápsulas de café · 2 unidades</p><strong>$12.990</strong></article></section>
<section data-demo-show="15"><header>Otros tickets de Juan</header><small>Revisa sus consultas anteriores sin perder el caso actual.</small><article class="br-human-related"><b>#1042 · Cambio de retiro</b><span>Abierto · Sofía · Hoy</span><p>Quiero retirar mi cafetera el domingo.</p></article><article class="br-human-related"><b>#0981 · Estado de pedido</b><span>Cerrado · Tomás · 5 nov</span><p>¿Cuándo llega mi compra?</p></article><article class="br-human-related"><b>#0860 · Solicitud de boleta</b><span>Cerrado · Pedro · 28 oct</span><p>Necesito la boleta de mi pedido.</p></article></section>
<section class="br-comments" data-demo-show="16">
 <header>Comentarios internos</header>
 <small>Solo el equipo con acceso al ticket #1042 puede ver este hilo.</small>
 <div class="br-comment-thread">
  <div data-comment-step="mention">
   <div class="br-comment-author"><i>S</i>Sofía <time>10:34</time></div>
   <p><b>@Pedro</b> ¿Puedes dejar listo el pedido #1061 para el domingo?</p>
  </div>
  <div class="br-comment-mail" data-comment-step="mail">
   ${channelIcon('email')}<div><small>Aviso por correo · Ejemplo</small><strong>Sofía te mencionó en el ticket #1042</strong></div>
  </div>
  <div class="br-comment-reply" data-comment-step="reply">
   <div class="br-comment-author"><i>P</i>Pedro <time>10:35</time></div>
   <p>¡Listo! Reservé la cafetera para el domingo.</p>
  </div>
  <div class="br-comment-reply" data-comment-step="thanks">
   <div class="br-comment-author"><i>S</i>Sofía <time>10:36</time></div>
   <p>Gracias, Pedro. Ya le confirmé a Juan.</p>
  </div>
 </div>
</section>
</div></aside>
${deskAnalytics()}</div></div></div><div class="br-inframe-transport"><nav aria-label="Capítulos de Desk">${['Recepción','Asignación','Atención','Gestión','Analítica'].map((label,i)=>`<button type="button" data-desk-chapter="${i}">${label}</button>`).join('')}</nav><input type="range" min="0" max="1000" step="1" value="0" data-desk-inframe-timeline aria-label="Avance de la animación"></div></div><div class="br-demo-caption"><span data-demo-show="0">Una consulta. El cliente elige dónde escribir.</span><span data-demo-show="1">Juan llega por WhatsApp. Su consulta ya es el ticket #1042.</span><span data-demo-show="2">Martín escribe por Instagram. Su ticket entra a la misma bandeja.</span><span data-demo-show="3">El correo de Diego queda registrado con su nombre e historial.</span><span data-demo-show="4">Elena entra por webchat. Cuatro canales, una bandeja.</span><span data-demo-show="5">Seguimos con Juan: su solicitud de retiro llega a Logística.</span><span data-demo-show="6">Sofía recibe a Juan y continúa la conversación en Desk.</span><span data-demo-show="7">El siguiente ticket le toca a Tomás.</span><span data-demo-show="8">Después recibe Pedro. Cada ticket tiene responsable.</span><span data-demo-show="9">La ronda vuelve a Sofía. Ahora tiene dos tickets asignados.</span><span data-demo-show="10">Juan quiere cambiar la fecha de retiro de su cafetera.</span><span data-demo-show="11">Juan envía el número de pedido por audio.</span><span data-demo-show="12">Sofía confirma el retiro para el domingo.</span><span data-demo-show="13">Sofía clasifica el ticket y resume la atención.</span><span data-demo-show="14">Desk consulta los pedidos de Juan en Shopify sin salir del ticket.</span><span data-demo-show="15">Otros tickets del mismo cliente: trazabilidad entre sus consultas.</span><span data-demo-show="16">Sofía menciona a Pedro y ambos coordinan el retiro en un hilo interno.</span><span data-demo-show="17">Toda esa actividad se convierte en métricas para gestionar tu atención.</span><div class="br-release-slot" data-br-release-slot></div></div>${demoControls(['Consulta','WhatsApp','Instagram','Correo','Webchat','Juan','Sofía','Tomás','Pedro','Nueva ronda','Atención humana','Audio','Respuesta','Tipificación','Pedidos','Otros tickets','Comentarios','Analítica'],[5,6,7,8,9])}</div></div></article>

<article class="br-journey-panel br-studio-reference" id="br-journey-1"><div class="br-journey-explain"><span class="br-chapter-number">02</span><span class="br-product">ADERESO STUDIO · AGENTES IA</span><h3>Desk organiza.<br><em>Studio resuelve.</em></h3><p>Elige una industria y mira cómo un agente de IA ayuda a comprar, consulta pedidos o agenda una cita.</p>${exploreProduct('Studio','ai','Conocimiento, conexiones y reglas')}</div><div class="br-product-scene br-studio-scene"><div class="br-app-window br-live-demo br-shopping-demo br-shopping-v2 br-studio-conversation" data-br-live-demo="capture" data-demo-step="0" data-industry-active="ecommerce" data-shopping-view="team">
<div class="br-industry-tabs" role="tablist" aria-label="Escenarios por industria">${Object.entries(studioIndustries).map(([key,s],i)=>`<button type="button" role="tab" aria-selected="${!i}" tabindex="${i?-1:0}" aria-controls="br-industry-panel" id="br-industry-${key}" data-industry="${key}">${s.name}</button>`).join('')}</div>
<div id="br-industry-panel" role="tabpanel" aria-labelledby="br-industry-ecommerce">
<p class="br-industry-intro" data-industry-intro>${studioIndustries.ecommerce.intro}</p>
<div class="br-shopping-hover-hint"><span data-shopping-status>Baja hasta el centro de la demo para iniciar la cuenta atrás.</span><button type="button" data-demo-replay aria-label="Reiniciar recorrido de Studio">↻</button><button type="button" data-shopping-play aria-label="Reproducir animación">▶ Ver animación</button><div class="br-release-slot" data-br-release-slot></div></div>
<div class="br-shopping-stage" data-shopping-hover tabindex="0" aria-label="Demostración interactiva de atención con IA"><div class="br-demo-pause-feedback" data-demo-pause-feedback aria-hidden="true"><span><svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true"><rect x="13" y="10" width="8" height="28" rx="2"/><rect x="27" y="10" width="8" height="28" rx="2"/></svg><b>En pausa</b><small>Haz clic para continuar</small></span></div>
<i data-studio-start aria-hidden="true"></i>
<div class="br-case-intro" aria-hidden="true">
 <div class="br-studio-count"><small>INICIO DEL RECORRIDO</small><b data-studio-count></b></div>
 <div class="br-case-reason"><small>MOTIVO DE CONTACTO</small><strong><i data-case-previous></i><i data-case-heading></i></strong><span data-case-caption></span></div>
</div>
<div id="br-shopping-team-panel" role="region" aria-label="Cola de IA y conversación" data-shopping-panel="team"><div class="br-ticket-demo br-studio-desk-product"><div class="br-desk-rail" aria-hidden="true"><span>＋</span><span>▦</span><span>⌕</span><span>⚙</span><b>✦</b></div><div class="br-desk-shell"><header class="br-desk-header"><img src="logoadereso.webp" alt="Adereso"><b><i></i> Bandeja de entrada</b><span>Analítica⌄</span><span>Módulos</span><span>Administrador</span><small>Ejemplo ilustrativo</small></header><div class="br-desk-session-note"><b>Vista de administrador</b><span>La IA atiende desde la misma bandeja de Desk.</span></div><div class="br-ticket-inside">
<aside class="br-ticket-list br-studio-ai-queue"><header><b>${icon('ai')} Agente IA</b><span data-studio-ai-count>3</span></header><small><span data-industry-service>Venta y postventa</span> · Atención automática</small><article data-studio-ai-card data-demo-show="0,1,2,3,4,5,6,7,8,9"><div><i class="br-desk-avatar"><span data-case-initial>J</span><em>${channelIcon('whatsapp')}</em></i><b><span data-case-name>Juan</span><small>WhatsApp · <span data-case-id>#1042</span></small></b></div><p data-studio-ticket-preview>Busco una cafetera de cápsulas.</p><footer><span data-studio-state>Abierto</span><span class="br-studio-owner-chip" data-studio-ticket-owner>✦ Agente IA</span></footer></article><article class="br-studio-seed" data-other-ticket><b>Martín</b><p>¿Dónde está mi pedido?</p><small>IA · Consulta de pedido</small></article><article class="br-studio-seed"><b>Elena</b><p>¿Tienen stock disponible?</p><small>IA · Catálogo y stock</small></article></aside>
<aside class="br-ticket-list br-studio-human-queue"><header><b>Nueva conversación <small>(ejecutivo)</small></b><span data-studio-human-count>1</span></header><small>Conversaciones asignadas</small><article data-studio-human-card data-demo-show="10"><div><i class="br-desk-avatar"><span data-case-initial>M</span><em>${channelIcon('whatsapp')}</em></i><b><span data-case-name>Martín</span><small>WhatsApp · <span data-case-id>#1043</span></small></b></div><p data-human-preview>Pedido #1087 · Solicita un ejecutivo.</p><footer><span data-studio-state>Abierto</span><span class="br-studio-owner-chip" data-human-owner>Sofía · Logística</span></footer></article><article class="br-studio-seed"><b>Paula</b><p>Necesito un cambio.</p><small>Pedro · Postventa</small></article></aside>
<section class="br-ticket-thread"><header><i data-case-initial>J</i><div><b><span data-case-name>Juan</span> <small data-case-id>#1042</small></b><span>${channelIcon('whatsapp')} WhatsApp · <span data-studio-owner>Agente IA</span></span></div><strong class="br-case-label" data-case-label>Ecommerce · Venta</strong></header><div class="br-shopping-chatbody br-ticket-chat">${shoppingMessages()}</div><footer><span data-studio-state>◷ Abierto</span><b data-studio-owner>Agente IA</b><span data-industry-service>Venta y postventa</span></footer></section>
<aside class="br-ticket-properties" hidden aria-hidden="true"><nav aria-label="Información del ticket"><span>▣ Perfil</span><b>◇ Tipificación</b></nav><div class="br-ticket-tag-area"><b>Etiquetas</b><div class="br-ticket-tag-input">Selecciona las etiquetas <span>⌄</span></div><small data-shopping-empty-tags>No se han ingresado etiquetas</small><div class="br-shopping-tags br-shopping-tagged">${['Venta asistida','Estado de pedido','Solicita ejecutivo'].map((label,i)=>`<span data-shopping-tag="${i}" hidden>${label}</span>`).join('')}</div></div>
<div class="br-ticket-field"><label>Nombre</label><div data-shopping-value="Juan" data-shopping-field="0">—</div></div><div class="br-ticket-field"><label>Producto cotizado</label><div data-shopping-value="Aura Pro" data-shopping-field="1">—</div></div><div class="br-ticket-field"><label>Motivo de consulta</label><div data-shopping-value="Venta asistida" data-shopping-field="2">—</div></div><div class="br-ticket-field"><label>Próximo paso</label><div data-shopping-value="Checkout" data-shopping-field="3">—</div></div><div class="br-ticket-field br-ticket-summary"><label>Resumen de atención</label><div data-shopping-summary>La IA dejará el contexto de la conversación.</div></div><div class="br-ticket-saved" data-demo-show="7,8,9,10">✓ Tipificación lista para continuar</div></aside>
</div></div></div></div>
<div class="br-inframe-transport br-studio-transport"><nav aria-label="Capítulos de Studio" data-industry-controls>${studioChapters('ecommerce')}</nav><input type="range" min="0" max="10000" value="0" data-studio-timeline aria-label="Avance de Studio"></div></div>
<p class="br-shopping-demo-note">Ejemplo ilustrativo con datos ficticios. Las acciones y los recordatorios dependen de las integraciones, los permisos y la configuración del canal.</p></div></div></div></article>

<article class="br-journey-panel" id="br-journey-3"><div class="br-journey-explain"><span class="br-chapter-number">03</span><span class="br-product">ADERESO ENGAGE · CONTACTO PROACTIVO</span><h3>El caso no termina<br><em>cuando el cliente deja de escribir.</em></h3><p>Envía campañas, avisos y recordatorios por WhatsApp según tus reglas y las integraciones acordadas. Si el cliente responde, la conversación vuelve a tu IA o a tu equipo para continuar la atención.</p>${exploreProduct('Engage','send','Audiencias, envíos y respuestas')}</div><div class="br-product-scene br-engage-scene"><div class="br-parallel-case"><small>EJEMPLO · RECORDATORIO DE RETIRO</small><p>Con el retiro confirmado, Juan recibe un recordatorio por WhatsApp. Su respuesta vuelve a la atención.</p></div><div class="br-app-window br-live-demo br-live-followup" data-br-live-demo="followup" data-demo-step="0"><div class="br-app-top"><span class="br-app-symbol">a</span><b>Engage</b><span>Campañas y notificaciones</span><small>Ejemplo ilustrativo</small></div><div class="br-engage-layout"><div class="br-campaign-setup" data-demo-source="1"><small>EL MENSAJE CORRECTO, A TIEMPO</small><h4>Recordatorio de retiro</h4><dl><div><dt>Audiencia</dt><dd>Retiros confirmados</dd></div><div><dt>Cuándo</dt><dd>El día anterior</dd></div><div><dt>Canal</dt><dd>WhatsApp</dd></div><div><dt>Plantilla</dt><dd><span>✓ Aprobada por Meta</span></dd></div></dl><div class="br-template-scope">Contactos con autorización.<br>Reglas y condiciones de Meta aplican.</div></div><div class="br-phone-preview"><span>WhatsApp · Tu empresa</span><div class="br-followup-waiting" data-demo-show="0"><i>◷</i><b>Recordatorio programado</b><span>Retiro confirmado · Juan</span></div><div class="br-demo-bubble br-demo-agent" data-demo-show="1,2" data-demo-target="1">Hola, Juan. Tu retiro está confirmado para mañana a las 11:00. ¿Necesitas cambiarlo?<small>Recordatorio de retiro · Ejemplo</small></div><div class="br-demo-bubble br-demo-customer" data-demo-show="2" data-demo-source="2">¡Confirmado!</div><div class="br-response-return" data-demo-show="2" data-demo-target="2">↩ La respuesta vuelve a tu atención</div></div></div><div class="br-demo-caption"><span data-demo-show="0">El retiro confirmado activa el recordatorio configurado.</span><span data-demo-show="1">Juan recibe el aviso por WhatsApp.</span><span data-demo-show="2">Su respuesta vuelve al mismo flujo de atención.</span></div>${demoControls(['Programa','Envía','Continúa'])}</div><div class="br-scene-result"><i></i> Avisos, confirmaciones y campañas conectados con la atención.</div></div></article>
<article class="br-journey-panel" id="br-journey-4"><div class="br-journey-explain"><span class="br-chapter-number">04</span><span class="br-product">ADERESO EXPERIENCE · SATISFACCIÓN</span><h3>Escucha a tus clientes.<br><em>Decide qué mejorar.</em></h3><p>Recoge la evaluación del cliente después de atenderlo, en el mismo canal. Revisa sus comentarios y compara resultados por departamento, personas y bots para priorizar mejoras.</p>${exploreProduct('Experience','chart','Encuestas, comentarios y resultados')}</div><div class="br-product-scene br-experience-scene"><div class="br-parallel-case"><small>EJEMPLO · ENCUESTA DESPUÉS DE ATENDER</small><p>Juan evalúa la atención recibida. Su respuesta permite revisar cómo fue la experiencia en este caso.</p></div><div class="br-app-window"><div class="br-app-top"><span class="br-app-symbol">a</span><b>Experience</b><span>La voz de tu cliente después de atenderlo</span><small>Ejemplo ilustrativo</small></div><div class="br-experience-layout"><div class="br-survey-preview"><span>ENCUESTA POST-ATENCIÓN</span><h4>Juan, ¿cómo fue<br>tu experiencia?</h4><div class="br-survey-scores"><span>1</span><span>2</span><span>3</span><span>4</span><b>5</b></div><small>Muy mala <i></i> Muy buena</small><p>«Me ayudaron con el retiro y no tuve que explicar todo de nuevo.»</p></div><div class="br-feedback-preview"><small>RESULTADO DE ESTE EJEMPLO</small><strong>5<span>/5</span></strong><b>Juan · Caso #1042</b><span class="br-feedback-label">Atención evaluada</span><div><span>Qué puedes revisar</span><p>Evaluación de personas y bots</p><p>Resultados por departamento</p><p>Comentarios de tus clientes</p></div></div></div></div><div class="br-scene-result"><i></i> Lo aprendido vuelve a tu operación.</div></div></article>
</div><div class="br-journey-conclusion"><span class="br-kicker">CUATRO PRODUCTOS. UNA SOLA OPERACIÓN.</span><h3>De la primera consulta al seguimiento.<br><em>Tu operación conectada, de punta a punta.</em></h3><div><span>Desk <small>Organiza</small></span><i>→</i><span>Studio <small>Automatiza</small></span><i>→</i><span>Engage <small>Activa</small></span><i>→</i><span>Experience <small>Escucha</small></span></div><p>Recorrido ilustrativo. Canales, permisos, integraciones y reglas se configuran según tu negocio.</p></div>
<details class="br-agent-deepdive"><summary data-br-track="agents-toggle"><span>¿Cómo se coordinan los agentes de IA?</span><b>Explorar el equipo en acción +</b></summary><p class="br-deepdive-intro">Elige una situación y sigue quién recibe el caso, qué consulta y cuándo entra una persona.</p><div id="br-live-demo" class="br-routing br-swarm"><div class="br-swarm-top"><div><span class="br-kicker"><i></i> EL EQUIPO DETRÁS DE CADA CONVERSACIÓN</span><h2>Especialistas que colaboran.<br><em>Personas que hacen la diferencia.</em></h2></div><span class="br-swarm-demo-label">Demostración visual</span></div><div class="br-mission-tabs" role="group" aria-label="Historias de atención">${swarmMissions.map((m,i)=>`<button type="button" data-br-mission="${i}" aria-pressed="${i===0}"><span>0${i+1}</span>${m.name}</button>`).join('')}</div><div class="br-mission-request"><span data-br-mission-channel></span><b data-br-mission-request></b><span class="br-mission-status"><i></i> Un mismo caso, de punta a punta</span></div><div class="br-transfer-strip"><span data-br-transfer-kind></span><div><b data-br-transfer-from></b><i aria-hidden="true">→</i><strong data-br-transfer-to></strong></div></div><div class="br-swarm-viewport">${swarmGraph()}</div><div class="br-swarm-caption"><div><span class="br-product" data-br-routing-count></span><h3 data-br-routing-title></h3><p data-br-routing-copy></p></div><div class="br-swarm-assignee"><span>AHORA TRABAJA</span><b data-br-swarm-owner></b><small data-br-swarm-action></small><div class="br-voice-subtitle" hidden><span class="br-live"></span> «¿Confirmamos tu reserva para mañana?»</div></div></div><div class="br-swarm-controls"><span>Elige una historia o recorre cada paso.</span><button type="button" data-br-route-prev aria-label="Paso anterior de la demostración">←</button><button type="button" data-br-route-next aria-label="Paso siguiente de la demostración">Siguiente paso →</button><button type="button" data-br-route-replay aria-label="Repetir demostración">↻</button></div><div class="br-team-value"><div><b>∞</b><span><strong>Usuarios humanos ilimitados</strong><small>El precio de Desk crece por conversaciones, no por licencias de tu equipo.</small></span></div><div><b>↗</b><span><strong>La persona correcta para cada caso</strong><small>Asignación por canal, departamento y reglas de disponibilidad o carga.</small></span></div></div><p class="br-swarm-scope">Cada operación se configura según tus casos e integraciones. Voz: sujeta a habilitación del canal y permiso del contacto. Esta demostración no realiza llamadas.</p></div></details></section>
<section class="br-impact br-reveal" id="br-impact"><span class="br-kicker">03 / MEJORAS QUE PUEDES MEDIR</span><h2>Más eficiencia para tu equipo.<br><em>Más valor para tu negocio.</em></h2><div class="br-impact-grid">${[
 ['inbox','Control','Una operación visible','Sigue tiempos de respuesta, casos pendientes y carga por equipo.','Tiempos · SLA · Backlog'],['spark','Eficiencia','Capacidad para crecer','Automatiza consultas y acciones repetitivas para liberar tiempo del equipo.','Resolución · Automatización · Costo por atención'],['people','Experiencia','Atención con continuidad','Conserva el contexto entre canales, IA y personas. Escucha cómo se sintió tu cliente.','Satisfacción · Calidad · Resolución'],['chart','Ingresos','Oportunidades que avanzan','Detecta fricciones, activa seguimientos y recupera oportunidades comerciales.','Conversión · Recuperación · Ventas']
 ].map(([i,k,h,p,m])=>`<article>${icon(i)}<small>${k}</small><h3>${h}</h3><p>${p}</p><div>${m}</div></article>`).join('')}</div></section>

<section class="br-closing br-accompaniment br-reveal" id="br-implementation"><div class="br-section-head"><div><span class="br-kicker">TECNOLOGÍA + EQUIPO + SEGUIMIENTO</span><h2>De tu desafío<br><em>a una operación que funciona.</em></h2></div><p>En la implementación acompañada, trabajamos contigo desde la definición hasta la puesta en marcha y la mejora continua.</p></div><div class="br-accompany-value"><div>${icon('people')}<b>Equipo que te acompaña</b><span>Coordinación del proyecto y especialistas para la implementación.</span></div><div>${icon('inbox')}<b>Un portal para seguirlo</b><span>Documentación, avance, pruebas y solicitudes en un mismo lugar.</span></div><div>${icon('chart')}<b>Mejora con dirección</b><span>Objetivos y métricas para revisar qué cambia en tu operación.</span></div></div><div class="br-delivery-steps" role="group" aria-label="Etapas de implementación acompañada">${implementation.map((p,i)=>`<button type="button" data-br-delivery="${i}" aria-pressed="${i===0}"><span>0${i+1}</span><b>${p.name}</b><small>${p.label}</small></button>`).join('')}</div><div class="br-delivery-layout"><div id="br-delivery-copy" class="br-delivery-copy"></div><div class="br-client-portal" aria-label="Demostración del portal cliente"><div class="br-portal-top"><img src="assets/adereso-symbol.svg" alt="" width="23" height="23"><b>Portal cliente</b><span>Ejemplo ilustrativo</span></div><div class="br-portal-project"><small>TU PROYECTO CON ADERESO</small><strong>Implementación de tu agente</strong><div class="br-portal-owners"><span>${icon('people')} Tu responsable de proyecto</span><span>Tu equipo + Adereso</span></div></div><div class="br-portal-milestones">${implementation.map((p,i)=>`<span data-br-milestone="${i}">${p.name}</span>`).join('')}</div><div id="br-delivery-screen"></div><div class="br-portal-foot"><span>Documentación · Avance · Pruebas · Métricas</span><button type="button" data-br-delivery-next data-br-track="delivery-next">Siguiente etapa →</button></div></div></div><div class="br-portal-payoff"><div><b>Tú conoces tu negocio. Nosotros lo llevamos a la operación.</b><p>El portal te permite saber qué está listo, qué necesita tu participación y cuál es el siguiente paso.</p></div><span>Claridad en cada etapa</span></div><p class="br-delivery-scope">El alcance, las integraciones, las sesiones y el acompañamiento se definen en la propuesta y el plan contratado.</p><div class="br-delivery-cta"><h3>Construyamos una solución a tu medida.</h3><div class="br-closing-actions"><a class="br-primary" href="https://app.adere.so" target="_blank" rel="noopener noreferrer">Ver Adereso en acción ${icon('arrow')}</a><a class="br-closing-pricing" href="/?hubView=pricing" data-br-pricing>Pricing a tu medida ${icon('arrow')}</a></div></div></section>

<footer class="br-footer"><img src="logoadereso.webp" width="110" alt="Adereso"><span>Conversaciones que se convierten en resultados.</span><a href="#br-top" data-br-track="nav-intro">Volver al inicio ↑</a></footer></main>${resourceMarkup()}${deskDetailsMarkup()}${studioDetailsMarkup()}
${walkthrough('Engage','Un recordatorio de retiro por WhatsApp',[
 ['Audiencia','¿Quién recibe el aviso?','Selecciona a quienes confirmaron su retiro y autorizaron el contacto por WhatsApp.','Juan confirmó que retirará su pedido mañana.'],
 ['Envío','¿Cuándo se envía?','Programa el recordatorio para el día anterior con una plantilla aprobada por Meta.','Hola, Juan. Te recordamos que mañana puedes retirar tu pedido.'],
 ['Respuesta','¿Qué pasa si Juan responde?','La conversación vuelve a la IA o al equipo de atención según las reglas del negocio.','Juan pregunta «¿Hasta qué hora puedo ir?» y recibe el horario de retiro.']
])}
${walkthrough('Experience','Del comentario del cliente a una mejora',[
 ['Encuesta','¿Cómo fue la atención?','Al cerrar el caso, pide una evaluación del 1 al 5 en el mismo canal.','Juan calificó la atención con 5 de 5.'],
 ['Comentario','¿Qué valoró el cliente?','Lee el comentario junto con la calificación para entender qué funcionó en este caso.','«Me ayudaron con el retiro y no tuve que explicar todo de nuevo.»'],
 ['Resultados','¿Qué conviene repetir?','Compara resultados por departamento, persona o bot y busca patrones en los comentarios.','Si varios clientes valoran la continuidad, revisa cómo se comparte el historial entre equipos.']
])}`;
document.body.append(section);

if(publicView){document.body.classList.add('v-brochure','br-public');section.querySelector('[data-br-share]').remove();section.querySelector('[data-br-activity]').remove();if(['127.0.0.1','localhost'].includes(location.hostname)&&new URLSearchParams(location.search).has('preview')){const tools=document.createElement('div');tools.className='br-review-tools';tools.innerHTML='<span>Vista de revisión</span><a class="br-toolbar-button br-toolbar-share" aria-label="Compartir" href="/?hubView=brochure&brochurePanel=create">' +icon('share')+ '<span>Compartir</span></a><a class="br-toolbar-button" aria-label="Actividad" href="/?hubView=brochure&brochurePanel=history">'+icon('activity')+'<span>Actividad</span></a>';section.querySelector('[data-br-pdf]').before(tools);}const note=document.createElement('p');note.className='br-privacy-note';note.textContent=new URLSearchParams(location.search).has('preview')?'Vista previa para revisión · Sin registro de actividad comercial.':'Este enlace registra las secciones visibles, el avance y las interacciones para dar seguimiento comercial. No identifica a la persona que lo abre.';section.querySelector('.br-footer').before(note);}


// The brochure scrolls inside its own viewport; reuse the pricing index appearance.
(function setupBrochureIndex(){
 const chapters=[['br-credentials','Quiénes somos'],['br-usecases','Qué resolvemos'],['br-platform','La plataforma'],['br-journey-0','Desk'],['br-journey-1','Studio'],['br-journey-3','Engage'],['br-journey-4','Experience'],['br-impact','Resultados'],['br-implementation','Te acompañamos']];
 const nav=document.createElement('nav');nav.className='chapter-index br-chapter-index';nav.setAttribute('aria-label','Índice del brochure');
 nav.innerHTML='<div class="chapter-track" aria-hidden="true"><span class="chapter-fill"></span></div><div class="chapter-items"></div><span class="chapter-cursor" aria-hidden="true"></span>';
 const list=nav.querySelector('.chapter-items'),fill=nav.querySelector('.chapter-fill'),cursor=nav.querySelector('.chapter-cursor');
 const entries=chapters.map(([id,label])=>{const target=section.querySelector('#'+id),button=document.createElement('button');button.type='button';button.className='chapter-item';button.title=label;button.setAttribute('aria-label',label);button.innerHTML='<span class="chapter-node" aria-hidden="true"></span><span class="chapter-label">'+label+'</span>';button.addEventListener('click',()=>{target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});});list.append(button);return{target,button};});
 section.querySelectorAll('.br-toolbar-button').forEach(button=>button.title=button.getAttribute('aria-label')||button.textContent.trim());
 nav.style.setProperty('--chapter-count',entries.length);section.append(nav);let frame=0;
 function update(){frame=0;if(!section.getClientRects().length)return;if(section.scrollTop>120)section.classList.add('br-header-compact');else if(section.scrollTop<24)section.classList.remove('br-header-compact');const bounds=section.getBoundingClientRect(),anchor=bounds.top+section.clientHeight*.32,tops=entries.map(e=>e.target.getBoundingClientRect().top);let active=0;while(active<entries.length-1&&tops[active+1]<=anchor)active++;
 let fraction=Math.max(0,Math.min(1,(anchor-tops[active])/Math.max(1,(tops[active+1]??tops[active])-tops[active])));if(active===entries.length-1)fraction=0;if(section.scrollTop+section.clientHeight>=section.scrollHeight-3){active=entries.length-1;fraction=0;}
 const centers=entries.map(e=>list.offsetTop+e.button.offsetTop+e.button.offsetHeight/2),y=centers[active]+((centers[active+1]??centers[active])-centers[active])*fraction;
 nav.style.setProperty('--chapter-start',centers[0]+'px');nav.style.setProperty('--chapter-end',centers.at(-1)+'px');fill.style.height=Math.max(0,y-centers[0])+'px';cursor.style.transform='translateY('+(y-4)+'px)';
 entries.forEach((e,i)=>{e.button.classList.toggle('chapter-active',i===active);e.button.classList.toggle('chapter-past',i<active);if(i===active)e.button.setAttribute('aria-current','location');else e.button.removeAttribute('aria-current');});
 }
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};section.addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);new ResizeObserver(schedule).observe(section.querySelector('.br-main'));new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class']});schedule();
})();

setupResources();
setupDeskDetails();
for(const product of ['studio','engage','experience']) setupProductDetails(product);

function setupProductDetails(product){
 const dialog=section.querySelector('#br-'+product+'-details'),launch=section.querySelector('[data-'+product+'-details-open]'),tabs=[...dialog.querySelectorAll('[role="tab"]')];let motion=null,closing=false;
 const select=id=>{tabs.forEach(tab=>{const active=tab.getAttribute('aria-controls')===id;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;});dialog.querySelectorAll('[role="tabpanel"]').forEach(panel=>panel.hidden=panel.id!==id);dialog.querySelector('.br-dd-body').scrollTop=0;};
 const origin=()=>{const a=launch.getBoundingClientRect(),b=dialog.getBoundingClientRect();return `translate(${a.left-b.left}px,${a.top-b.top}px) scale(${a.width/b.width},${a.height/b.height})`;};
 function close(){if(!dialog.open||closing)return;closing=true;motion?.cancel();if(matchMedia('(prefers-reduced-motion: reduce)').matches){dialog.close();return;}dialog.dataset.ddMotion='closing';motion=dialog.animate([{transform:'none',opacity:1},{transform:origin(),opacity:0}],{duration:420,easing:'cubic-bezier(.4,0,.2,1)',fill:'both'});motion.finished.then(()=>dialog.close(),()=>{});}
 launch.addEventListener('click',()=>{if(dialog.open)return;if(product==='studio')select(tabs[0].getAttribute('aria-controls'));section.dataset.brochureOverlay=product+'-details';document.dispatchEvent(new CustomEvent('brochure-demo-focus',{detail:dialog}));dialog.showModal();launch.setAttribute('aria-expanded','true');if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;dialog.dataset.ddMotion='opening';motion=dialog.animate([{transform:origin(),opacity:0},{transform:'none',opacity:1}],{duration:680,easing:'cubic-bezier(.22,1,.36,1)'});motion.finished.then(()=>{delete dialog.dataset.ddMotion;},()=>{});});
 dialog.addEventListener('cancel',event=>{event.preventDefault();close();});dialog.addEventListener('close',()=>{motion?.cancel();closing=false;delete dialog.dataset.ddMotion;delete section.dataset.brochureOverlay;launch.setAttribute('aria-expanded','false');launch.focus();});
 dialog.addEventListener('click',event=>{if(event.target.closest('[data-studio-details-close],[data-walk-close]')){close();return;}if(event.target===dialog){const b=dialog.getBoundingClientRect();if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)close();return;}const tab=event.target.closest('[role="tab"]');if(tab){select(tab.getAttribute('aria-controls'));return;}const agent=event.target.closest('[data-sd-agent]');
 if(agent){
  dialog.querySelectorAll('[data-sd-agent]').forEach(button=>button.setAttribute('aria-pressed',String(button===agent)));
  dialog.querySelectorAll('[data-sd-example]').forEach(example=>example.hidden=example.dataset.sdExample!==agent.dataset.sdAgent);
  return;
 }
 const task=event.target.closest('[data-sd-task]');
 if(task){
  dialog.querySelectorAll('[data-sd-task]').forEach(button=>button.setAttribute('aria-pressed',String(button===task)));
  dialog.querySelectorAll('[data-sd-actions]').forEach(group=>group.hidden=group.dataset.sdActions!==task.dataset.sdTask);
  return;
 }
 const source=event.target.closest('[data-studio-source]');
 if(source){
  dialog.querySelectorAll('[data-studio-source]').forEach(button=>button.setAttribute('aria-pressed',String(button===source)));
  dialog.querySelectorAll('[data-studio-source-answer]').forEach(answer=>answer.hidden=answer.dataset.studioSourceAnswer!==source.dataset.studioSource);
  return;
 }
 const filter=event.target.closest('[data-sd-filter]');
 if(filter){
  dialog.querySelectorAll('[data-sd-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button===filter)));
  filterCatalog();
  return;
 }
 const rule=event.target.closest('[data-studio-rule]');if(rule){dialog.querySelectorAll('[data-studio-rule]').forEach(button=>button.setAttribute('aria-pressed',String(button===rule)));dialog.querySelector('[data-studio-rule-answer]').innerHTML=rule.dataset.studioRule==='normal'?'El agente consulta la tienda y responde con el estado del pedido.<small>Resultado: resuelve IA</small>':'La regla requiere autorización. El caso pasa a Logística con el pedido y el resumen.<small>Resultado: continúa Sofía en Desk</small>';}});
 const search=dialog.querySelector('[data-sd-search]');
 function filterCatalog(){
  const selected=dialog.querySelector('[data-sd-filter][aria-pressed="true"]').dataset.sdFilter;
  const normalize=text=>text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  const term=normalize(search.value);
  let found=false;
  dialog.querySelectorAll('[data-sd-group]').forEach(group=>{
   const active=selected==='0'||group.dataset.sdGroup===selected;
   const category=group.querySelector('h4').textContent;
   group.querySelectorAll('.br-sd-connector').forEach(item=>{
    item.hidden=!active||!normalize(category+' '+item.textContent).includes(term);
   });
   group.hidden=!group.querySelector('.br-sd-connector:not([hidden])');
   if(!group.hidden)found=true;
  });
  dialog.querySelector('[data-sd-empty]').hidden=found;
 }
 search?.addEventListener('input',filterCatalog);
 dialog.querySelector('[role="tablist"]').addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const current=tabs.indexOf(document.activeElement),next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(current+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;select(tabs[next].getAttribute('aria-controls'));tabs[next].focus();});
}

// Illustrative, finite animations: a phrase becomes data, then a concrete next action.
function chooseDeskAgent(counts,mode,cursor=0){const eligible=counts.map((count,index)=>count<4?index:-1).filter(index=>index!==-1);if(!eligible.length)return -1;return mode==='load'?eligible.reduce((best,index)=>counts[index]<counts[best]?index:best):eligible.find(index=>index>=cursor)??eligible[0];}
function setupDeskDetails(){const dialog=section.querySelector('#br-desk-details'),launches=[...section.querySelectorAll('[data-desk-details-open]')],tabs=[...dialog.querySelectorAll('[data-desk-detail-tab]')];let launch=launches[0],mode='turn',counts=[2,4,1],cursor=0;
 const selectTab=id=>{for(const tab of tabs){const active=tab.dataset.deskDetailTab===id;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;}dialog.querySelectorAll('[data-desk-detail-panel]').forEach(panel=>panel.hidden=panel.dataset.deskDetailPanel!==id);dialog.querySelector('.br-dd-body').scrollTop=0;};
 const paint=()=>dialog.querySelectorAll('[data-dd-agent]').forEach((row,i)=>{row.querySelector('[data-dd-agent-count]').textContent=counts[i]+' / 4 tickets';row.querySelector('[data-dd-agent-status]').textContent=counts[i]===4?'Al tope':'Disponible';row.querySelector('.br-dd-load i').style.width=counts[i]*25+'%';row.classList.toggle('is-full',counts[i]===4);});
 let motion=null,closing=false;const contentMotions=[];
 const cancelMotion=()=>{motion?.cancel();motion=null;contentMotions.splice(0).forEach(effect=>effect.cancel());};
 const originTransform=()=>{const from=launch.getBoundingClientRect(),to=dialog.getBoundingClientRect();return 'translate('+(from.left-to.left)+'px,'+(from.top-to.top)+'px) scale('+(from.width/to.width)+','+(from.height/to.height)+')';};
 function closeDetails(){if(!dialog.open||closing)return;closing=true;cancelMotion();if(matchMedia('(prefers-reduced-motion: reduce)').matches){dialog.close();return;}dialog.dataset.ddMotion='closing';const destination=originTransform();
  for(const child of dialog.children)contentMotions.push(child.animate([{opacity:1},{opacity:0}],{duration:180,fill:'both'}));
  motion=dialog.animate([{transform:'none',opacity:1,borderRadius:'24px'},{transform:destination,opacity:0,borderRadius:'12px'}],{duration:420,easing:'cubic-bezier(.4,0,.2,1)',fill:'both'});motion.finished.then(()=>dialog.close(),()=>{});
 }
 launches.forEach(button=>button.addEventListener('click',()=>{if(dialog.open)return;launch=button;if(button.dataset.deskDetailsTab)selectTab(button.dataset.deskDetailsTab);section.dataset.brochureOverlay='desk-details';document.dispatchEvent(new CustomEvent('brochure-demo-focus',{detail:dialog}));dialog.showModal();launch.setAttribute('aria-expanded','true');if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  dialog.dataset.ddMotion='opening';motion=dialog.animate([{transform:originTransform(),opacity:.5,borderRadius:'12px'},{transform:'none',opacity:1,borderRadius:'24px'}],{duration:680,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'});
  for(const child of dialog.children)contentMotions.push(child.animate([{opacity:0,offset:0},{opacity:0,offset:.2},{opacity:1,offset:1}],{duration:580,fill:'both',easing:'ease-out'}));
  motion.finished.then(()=>{if(closing)return;cancelMotion();delete dialog.dataset.ddMotion;},()=>{});
 }));
 dialog.addEventListener('cancel',event=>{event.preventDefault();closeDetails();});
 dialog.addEventListener('close',()=>{cancelMotion();closing=false;delete dialog.dataset.ddMotion;delete section.dataset.brochureOverlay;launch.setAttribute('aria-expanded','false');launch.focus();});
 dialog.addEventListener('click',event=>{if(event.target.closest('[data-desk-details-close]')){closeDetails();return;}if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeDetails();return;}const tab=event.target.closest('[data-desk-detail-tab]');if(tab){selectTab(tab.dataset.deskDetailTab);return;}const channel=event.target.closest('[data-dd-channel]');if(channel){dialog.querySelectorAll('[data-dd-channel]').forEach(button=>button.setAttribute('aria-pressed',String(button===channel)));dialog.querySelectorAll('[data-dd-channel-copy]').forEach(copy=>copy.hidden=copy.dataset.ddChannelCopy!==channel.dataset.ddChannel);return;}const rule=event.target.closest('[data-dd-mode]');if(rule){mode=rule.dataset.ddMode;dialog.querySelectorAll('[data-dd-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button===rule)));dialog.querySelector('[data-dd-mode-copy]').textContent=mode==='turn'?'Por turno: recibe quien lleva más tiempo sin una nueva asignación, entre los disponibles.':'Por carga: se prioriza al ejecutivo con menos tickets esperando respuesta.';return;}if(event.target.closest('[data-dd-reset]')){counts=[2,4,1];cursor=0;paint();dialog.querySelector('[data-dd-assignment-result]').textContent='Ejemplo reiniciado. Tomás está al tope.';return;}if(event.target.closest('[data-dd-assign]')){const next=chooseDeskAgent(counts,mode,cursor);dialog.querySelectorAll('[data-dd-agent]').forEach(row=>row.classList.toggle('is-receiving',Number(row.dataset.ddAgent)===next));if(next<0){dialog.querySelector('[data-dd-assignment-result]').textContent='Todos están al tope. El siguiente ticket queda en cola hasta que se libere un cupo.';return;}counts[next]++;cursor=(next+1)%3;paint();dialog.querySelector('[data-dd-assignment-result]').textContent=['Sofía','Tomás','Pedro'][next]+' recibe el siguiente ticket. '+counts[next]+' de 4 cupos ocupados.';}});
 dialog.addEventListener('change',event=>{if(!event.target.matches('[data-dd-department],[data-dd-executive]'))return;dialog.querySelector('[data-dd-route-result]').textContent=dialog.querySelector('[data-dd-department]').value+' → '+dialog.querySelector('[data-dd-executive]').value;});
 dialog.querySelector('[role="tablist"]').addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();let index=tabs.indexOf(document.activeElement);index=event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;selectTab(tabs[index].dataset.deskDetailTab);tabs[index].focus();});paint();
}

function createLiveDemo(node){
 if(node.classList?.contains('br-shopping-v2')){createShoppingDemo(node);return;}
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),particles=new Set(),lastPhase=Math.max(...Array.from(node.querySelectorAll('[data-demo-phase]'),el=>Number(el.dataset.demoPhase))),hoverDriven=node.dataset.brLiveDemo==='dispatch';let phase=reduce.matches?lastPhase:0,visible=false,focused=true,manual=false,hovering=false,pinned=false,timer=null,resumeTimer=null,intakeEffect=null,timerPhase=-1,timerRemaining=0,timerStarted=0;
 // The range controls the same playback clock, including WAAPI effects within a scene.
 const timeline=node.querySelector('[data-desk-timeline]'),inframeTimeline=node.querySelector('[data-desk-inframe-timeline]'),timelinePlay=node.querySelector('[data-desk-timeline-play]'),timelineLabel=node.querySelector('[data-desk-timeline-label]'),timelineTime=node.querySelector('[data-desk-timeline-time]');
 const scenes=[1,2,3,4,10,11,12,13,14,15,16,17],sceneLabels=['Llegada y asignación','Instagram','Correo','Webchat','Conversación','Audio y pedido','Respuesta','Tipificación','Pedidos','Otros tickets','Comentarios','Analítica'];
 const assignmentStart=9400,assignmentDuration=9400;
 const durations={1:assignmentStart+assignmentDuration+300,2:1550,3:1550,4:1550,10:4900,11:3800,12:3600,13:10000,14:6000,15:2900,16:7600,17:9400};
 const sceneDuration=i=>durations[i]||0;
 const sceneStart=id=>scenes.reduce((sum,i)=>sum+(i<id?sceneDuration(i):0),0);
 const chapters=[0,assignmentStart,sceneStart(10),sceneStart(13),sceneStart(17)];
 const chapterButtons=Array.from(node.querySelectorAll('[data-desk-chapter]'));
 let activeChapter=-1;
 const totalDuration=scenes.reduce((sum,i)=>sum+sceneDuration(i),0),effectStarts=new WeakMap();
 let sceneElapsed=0,sceneStarted=Date.now(),clockPlaying=false,seeking=false,seekCursor=0,seekRevision=0;
 const originalAdd=particles.add.bind(particles);particles.add=effect=>{effectStarts.set(effect,seeking?seekCursor:sceneElapsed+(clockPlaying?Date.now()-sceneStarted:0));return originalAdd(effect);};
 const elapsed=()=>Math.min(sceneDuration(phase),sceneElapsed+(clockPlaying?Date.now()-sceneStarted:0));
 function updateTimeline(){if(!timeline||seeking)return;const local=elapsed(),position=sceneStart(phase)+(phase?local:0),seconds=Math.round(position/1000),totalSeconds=Math.round(totalDuration/1000);const chapter=chapters.filter(start=>start<=position).length-1;
 if(activeChapter!==chapter){activeChapter=chapter;chapterButtons.forEach((button,i)=>button.setAttribute('aria-current',String(i===chapter)));}
 for(const bar of [timeline,inframeTimeline].filter(Boolean)){bar.value=String(Math.round(position/totalDuration*1000));bar.style.setProperty('--br-progress',position/totalDuration*100+'%');bar.setAttribute('aria-valuetext',(sceneLabels[scenes.indexOf(phase)]||'Consulta')+' · '+seconds+' segundos');}timelineLabel.textContent=sceneLabels[scenes.indexOf(phase)]||'Consulta';timelineTime.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+' / '+Math.floor(totalSeconds/60)+':'+String(totalSeconds%60).padStart(2,'0');timelinePlay.textContent=clockPlaying?'Ⅱ':'▶';timelinePlay.setAttribute('aria-label',clockPlaying?'Pausar recorrido':'Reproducir recorrido');}
 async function seekTimeline(value){
  const revision=++seekRevision;node.dataset.timelinePaused='true';clear();manual=true;pinned=false;claim();seeking=true;seekCursor=0;let remaining=Number(value)/1000*totalDuration,next=scenes.at(-1);
  for(const i of scenes){next=i;if(remaining<sceneDuration(i)||i===scenes.at(-1))break;remaining-=sceneDuration(i);}
  paint(next,!reduce.matches);sceneElapsed=remaining;sceneStarted=Date.now();clockPlaying=false;timerPhase=next;timerRemaining=Math.max(0,sceneDuration(next)-remaining);
  // Resolve completed effects in time order so arrival → assignment can be scrubbed both ways.
  for(let n=0;n<100;n++){
   if(revision!==seekRevision)return;
   const completed=Array.from(particles).filter(effect=>effect.playState!=='finished').map(effect=>({effect,start:effectStarts.get(effect)||0,timing:effect.effect?.getTiming?.()})).filter(item=>item.timing&&item.start+(Number(item.timing.delay)||0)+(Number(item.timing.duration)||0)*(Number(item.timing.iterations)||1)<=remaining).sort((a,b)=>(a.start+Number(a.timing.delay||0)+Number(a.timing.duration||0)*Number(a.timing.iterations||1))-(b.start+Number(b.timing.delay||0)+Number(b.timing.duration||0)*Number(b.timing.iterations||1)))[0];
   if(!completed)break;
   seekCursor=completed.start+Number(completed.timing.delay||0)+Number(completed.timing.duration||0)*Number(completed.timing.iterations||1);completed.effect.finish?.();await Promise.resolve();await Promise.resolve();
  }
  if(revision!==seekRevision)return;
  for(const effect of particles){if(effect.playState==='finished')continue;effect.pause?.();effect.currentTime=Math.max(0,remaining-(effectStarts.get(effect)||0));}
  seeking=false;manual=true;pinned=false;clockPlaying=false;schedule();showPause(false);updateTimeline();
 }
 chapterButtons.forEach((button,i)=>button.addEventListener('click',async()=>{
  const revision=seekRevision+1;
  await seekTimeline(chapters[i]*1000/totalDuration);
  if(revision!==seekRevision||reduce.matches)return;
  delete node.dataset.timelinePaused;manual=false;pinned=true;claim();schedule();
 }));
 if(timeline){for(const bar of [timeline,inframeTimeline].filter(Boolean)){bar.addEventListener('pointerdown',()=>{manual=true;pinned=false;clearTimeout(resumeTimer);resumeTimer=null;schedule();});bar.addEventListener('input',()=>seekTimeline(bar.value));bar.addEventListener('change',()=>seekTimeline(bar.value));}timelinePlay.addEventListener('click',()=>{delete node.dataset.timelinePaused;if(manual){manual=false;pinned=true;sceneStarted=Date.now();clockPlaying=true;claim();schedule();}else togglePlayback();updateTimeline();});const refresh=()=>{if(!node.isConnected)return;updateTimeline();requestAnimationFrame(refresh);};requestAnimationFrame(refresh);}
 function clear(){showPause(false);clearTimeout(resumeTimer);resumeTimer=null;clearTimeout(timer);timer=null;timerPhase=-1;timerRemaining=0;delete node.dataset.intakeMoving;delete node.dataset.intakeLanded;delete node.dataset.ownerMoving;delete node.dataset.assigneeLanded;intakeEffect=null;for(const effect of particles)effect.cancel();particles.clear();node.querySelectorAll('.br-live-particle').forEach(el=>el.remove());node.querySelectorAll('[data-owner-pending]').forEach(el=>el.removeAttribute('data-owner-pending'));}
 function flyIncoming(index){
  const from=node.querySelector('[data-intake-card]'),via=node.querySelector('[data-intake-channel="'+['','whatsapp','instagram','email','webchat'][index]+'"]'),to=node.querySelector('[data-intake-ticket="'+index+'"]');if(!from||!via||!to)return;
  node.dataset.intakeMoving=String(index);to.setAttribute?.('data-owner-pending','');
  const inbox=node.querySelector('.br-desk-inbox'),waiting=Array.from(inbox?.querySelectorAll('.br-desk-ticket')||[]).filter(row=>row!==to&&!row.hidden),first=waiting.find(row=>row.getBoundingClientRect().height>0);
  const a=from.getBoundingClientRect(),m=via.getBoundingClientRect(),b=first?.getBoundingClientRect()||to.getBoundingClientRect();if(!a.width||!m.width||!b.width)return;
  const icon=via.querySelector?.('svg')?.getBoundingClientRect()||m,route=node.querySelector('[data-intake-route]')?.getBoundingClientRect(),offset=(x,y)=>({x:x-a.left-a.width/2,y:y-a.top-a.height/2});
  const entry=inbox?.querySelector?.('header')?.getBoundingClientRect(),middle=offset(icon.left+icon.width/2,icon.top+icon.height/2),end=offset(entry?entry.left+entry.width/2:b.left+b.width/2,entry?entry.top+entry.height*.6:b.top-12),dotScaleX=10/a.width,dotScaleY=10/a.height;
  const stops=route?[middle,offset(m.left+m.width/2,m.bottom),offset(m.left+m.width/2,route.top+route.height*.3),offset(route.left+route.width/2,route.top+route.height*.3),offset(route.left+route.width/2,route.bottom),end]:[middle,end],lengths=stops.slice(1).map((point,i)=>Math.hypot(point.x-stops[i].x,point.y-stops[i].y)),total=lengths.reduce((sum,n)=>sum+n,0);
  const follow=t=>{let distance=t*total;for(let i=0;i<lengths.length;i++){if(distance<=lengths[i]||i===lengths.length-1){const u=lengths[i]?Math.min(1,distance/lengths[i]):1;return{x:stops[i].x+(stops[i+1].x-stops[i].x)*u,y:stops[i].y+(stops[i+1].y-stops[i].y)*u};}distance-=lengths[i];}return end;};
  node.dataset.intakeMoving=String(index);
  const smooth=t=>t*t*(3-2*t),curve=(start,control,finish,t)=>({x:(1-t)*(1-t)*start.x+2*(1-t)*t*control.x+t*t*finish.x,y:(1-t)*(1-t)*start.y+2*(1-t)*t*control.y+t*t*finish.y});
  const hold=index===1?.48:.34,collapseEnd=hold+.12,channelEnd=collapseEnd+.05,trajectory=[];
  const frames=Array.from({length:81},(_,i)=>{const t=i/80;let point={x:0,y:0},scaleX=1,scaleY=1,rounding='13px';
   if(t>hold&&t<=collapseEnd){const u=smooth((t-hold)/.12);point=curve({x:0,y:0},{x:middle.x*.2,y:middle.y*.65},middle,u);scaleX=1+(dotScaleX-1)*u;scaleY=1+(dotScaleY-1)*u;rounding=u>.98?'50%':'13px';}
   else if(t>collapseEnd&&t<=channelEnd){point=middle;scaleX=dotScaleX;scaleY=dotScaleY;rounding='50%';}
   else if(t>channelEnd){point=follow(smooth(Math.min(1,(t-channelEnd)/(.96-channelEnd))));scaleX=dotScaleX;scaleY=dotScaleY;rounding='50%';}
   trajectory.push(point);
   return{transform:'translate('+point.x+'px,'+point.y+'px) '+(scaleX===scaleY?'scale('+scaleX+')':'scale('+scaleX+','+scaleY+')'),borderRadius:rounding,filter:t>=collapseEnd?'brightness(2.6) saturate(.8)':'none',opacity:t<=.96?1:Math.max(0,(1-t)/.04),offset:t};
  });
  const effect=from.animate(frames,{duration:index===1?8000:index===2?3800:3200,easing:'linear',fill:'both'});
  intakeEffect=effect;particles.add(effect);
  motion(via,[{boxShadow:'0 0 0 0 #75e5ab00'},{boxShadow:'0 0 0 4px #75e5ab50'},{boxShadow:'0 0 0 14px #75e5ab00'}],700,4800);
  motion(inbox?.querySelector?.('header'),[{backgroundColor:'transparent'},{backgroundColor:'#78d89925'},{backgroundColor:'transparent'}],760,7650);
  const countdown=node.querySelector('[data-intake-countdown]');if(countdown){const readingTime=hold*8000;particles.add(countdown.animate([{opacity:1,offset:0},{opacity:1,offset:.94},{opacity:0,offset:1}],{duration:readingTime,fill:'both'}));const seconds=countdown.querySelector('[data-intake-seconds]'),bar=countdown.querySelector('[data-intake-progress]');particles.add(seconds.animate([{'--br-intake-seconds':3},{'--br-intake-seconds':0}],{duration:readingTime,easing:'steps(3,end)',fill:'both'}));particles.add(seconds.animate([{transform:'scale(1)',boxShadow:'0 0 0 0 #a8cdb500'},{transform:'scale(1.18)',boxShadow:'0 0 0 5px #a8cdb51c',offset:.3},{transform:'scale(1)',boxShadow:'0 0 0 10px #a8cdb500'}],{duration:readingTime/3,iterations:3,easing:'ease-out',fill:'both'}));for(const surface of node.querySelectorAll('.br-intake-channels,.br-intake-route,.br-desk-product'))particles.add(surface.animate([{filter:'blur(4px)',opacity:.55,offset:0},{filter:'blur(4px)',opacity:.55,offset:2/3},{filter:'blur(0px)',opacity:1,offset:.82},{filter:'blur(0px)',opacity:1,offset:1}],{duration:readingTime,easing:'ease-in-out',fill:'both'}));particles.add(bar.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:readingTime,easing:'linear',fill:'both'}));}
  // The fading tail shares every sampled position and the message clock, including entry into the channel.
  if(document.createElementNS){
   const base=node.getBoundingClientRect(),origin={x:a.left+a.width/2-base.left,y:a.top+a.height/2-base.top},svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('class','br-intake-trail br-live-particle');svg.setAttribute('aria-hidden','true');svg.setAttribute('width',base.width);svg.setAttribute('height',node.scrollHeight||base.height);svg.style.color=['','#a9dfbd','#d5a5db','#b1c8e4','#aac9e1'][index];
   const distances=[0];for(let i=1;i<trajectory.length;i++)distances.push(distances[i-1]+Math.hypot(trajectory[i].x-trajectory[i-1].x,trajectory[i].y-trajectory[i-1].y));
   const distance=distances.at(-1)||1,d=trajectory.map((point,i)=>(i?'L':'M')+(origin.x+point.x)+' '+(origin.y+point.y)).join(' ');node.append(svg);
   const trailEffects=[110,68,24].map((pixels,i)=>{const length=pixels/distance*1000,path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',d);path.setAttribute('pathLength','1000');path.setAttribute('stroke-dasharray',length+' 1000');path.setAttribute('stroke-width',String([3,3,4][i]));path.setAttribute('stroke-opacity',String([.14,.25,.65][i]));svg.append(path);
    const trailFrames=Array.from({length:81},(_,n)=>{const t=n/80,u=distances[n]/distance;return{strokeDashoffset:String(length-1000*u),opacity:t<=hold?0:t<hold+.04?(t-hold)/.04:t>.94?Math.max(0,(1-t)/.06):1,offset:t};});
    const glow=path.animate(trailFrames,{duration:index===1?8000:index===2?3800:3200,easing:'linear',fill:'both'});particles.add(glow);glow.finished.then(()=>particles.delete(glow),()=>particles.delete(glow));return glow;
   });
   const removeTrail=()=>{svg.remove();for(const glow of trailEffects){particles.delete(glow);glow.cancel();}};effect.finished.then(removeTrail,removeTrail);
  }

  effect.finished.then(()=>{if(intakeEffect!==effect)return;const previous=waiting.map(row=>({row,top:row.getBoundingClientRect().top}));
   if(inbox){if(first)inbox.insertBefore(to,first);else inbox.append(to);}
   node.dataset.intakeLanded=String(index);delete node.dataset.intakeMoving;pulseTicketChannel(to,index,650);particles.delete(effect);intakeEffect=null;effect.cancel();
   for(const {row,top} of previous){const delta=top-row.getBoundingClientRect().top;if(!delta||!row.animate)continue;const shift=row.animate([{transform:'translateY('+delta+'px)'},{transform:'translateY(0)'}],{duration:1100,easing:'cubic-bezier(.22,1,.36,1)'});particles.add(shift);shift.finished.then(()=>{particles.delete(shift);shift.cancel();},()=>{});}
   const assign=()=>{
    if(index>1){to.removeAttribute?.('data-owner-pending');node.querySelector('[data-br-dispatch-status]').textContent='El nuevo ticket entra primero. Los anteriores bajan en la bandeja.';return;}
    const chip=node.querySelector('[data-desk-owner="'+index+'"]');if(!chip)return;
    to.removeAttribute?.('data-owner-pending');
    const resting=chip.getBoundingClientRect?.();if(resting?.width){chip.style?.setProperty('width',resting.width+'px');chip.style?.setProperty('height',resting.height+'px');}
    const owner=chip.textContent.trim(),status=node.querySelector('[data-br-dispatch-status]'),[executive,department]=owner.split(' · ');
    const label=document.createElement('span');label.className='br-owner-label';label.textContent=owner;
    const selector=document.createElement('span');selector.className='br-owner-selector';selector.setAttribute('aria-hidden','true');const heading=document.createElement('span');heading.className='br-owner-title';heading.textContent='Asignando ejecutivo';selector.append(heading);
    const makeReel=(title,names,className)=>{const field=document.createElement('span');field.className='br-owner-field '+className;const caption=document.createElement('small');caption.textContent=title;const window=document.createElement('span');window.className='br-owner-reel';const track=document.createElement('span');track.className='br-owner-reel-track';['Sin asignar',...names].forEach(name=>{const row=document.createElement('span');row.textContent=name;track.append(row);});window.append(track);field.append(caption);field.append(window);selector.append(field);return{field,track,count:names.length};};
    const departments=['Ventas','Postventa','Reservas','Soporte',department];
    const executives=['Tomás','Paula','Diego','Valeria','Pedro','Carla','Andrés',executive];
    const deptReel=makeReel('DEPARTAMENTO',departments,'br-owner-department'),userReel=makeReel('EJECUTIVO',executives,'br-owner-executive');chip.replaceChildren(label,selector);
    node.dataset.assignmentActive=String(index);to.classList.add('is-assigning-ticket');chip.classList.add('is-assigning');status.textContent='Asignemos este ticket a tu equipo.';
    const spin=(reel,delay,duration)=>{const start=12-reel.count*12,end=12;const effect=reel.track.animate([{transform:'translateY('+start+'px)'},{transform:'translateY('+end+'px)'}],{duration,delay,easing:'cubic-bezier(.3,.04,.18,1)',fill:'both'});particles.add(effect);return effect;};
    const openedAt=1250,closeAt=8100;
    const departmentStart=openedAt+2000,departmentDuration=1850;
    const executiveStart=departmentStart+departmentDuration+450;
    const deptSpin=spin(deptReel,departmentStart,departmentDuration),userSpin=spin(userReel,executiveStart,2130);
    deptSpin.finished.then(()=>{particles.delete(deptSpin);deptReel.field.classList.add('is-selected');status.textContent=department+' seleccionado. Ahora elegimos al ejecutivo.';},()=>{});
    userSpin.finished.then(()=>{particles.delete(userSpin);userReel.field.classList.add('is-selected');chip.classList.add('is-assignment-chosen');status.textContent=owner+' · Asignación confirmada.';},()=>{});
    const smallWidth=resting?.width||86,smallHeight=resting?.height||20,expandedWidth=Math.min(144,Math.max(96,(to.getBoundingClientRect().width-24)/2));
    const assignment=chip.animate([
     {transform:'translateY(0) scale(1)',width:smallWidth+'px',height:smallHeight+'px',borderRadius:'10px',opacity:1,offset:0,easing:'cubic-bezier(.4,0,.2,1)'},
     {transform:'translateY(-25px) scale(2)',width:expandedWidth+'px',height:'148px',borderRadius:'10px',opacity:1,boxShadow:'0 12px 32px #0006,0 1px 0 #ffffff08 inset',offset:openedAt/assignmentDuration},
     {transform:'translateY(-25px) scale(2)',width:expandedWidth+'px',height:'148px',borderRadius:'10px',opacity:1,boxShadow:'0 12px 32px #0006,0 1px 0 #ffffff08 inset',offset:closeAt/assignmentDuration,easing:'cubic-bezier(.4,0,.2,1)'},
     {transform:'translateY(0) scale(1)',width:smallWidth+'px',height:smallHeight+'px',borderRadius:'999px',opacity:1,boxShadow:'0 3px 9px #0002',offset:1}
    ],{duration:assignmentDuration,easing:'linear',fill:'both'});particles.add(assignment);
    const selectorFade=selector.animate([{opacity:1,visibility:'hidden',offset:0},{opacity:1,visibility:'hidden',offset:openedAt/assignmentDuration},{opacity:1,visibility:'visible',offset:openedAt/assignmentDuration},{opacity:1,visibility:'visible',offset:closeAt/assignmentDuration},{opacity:0,visibility:'hidden',offset:closeAt/assignmentDuration},{opacity:0,visibility:'hidden',offset:1}],{duration:assignmentDuration,easing:'linear',fill:'both'});
    const labelFade=label.animate([{opacity:0,offset:0},{opacity:0,offset:.95},{opacity:1,offset:.95},{opacity:1,offset:1}],{duration:assignmentDuration,easing:'linear',fill:'both'});particles.add(selectorFade);particles.add(labelFade);
    // Until each reel starts, expose only the centered unassigned row.
    const pending=[deptReel,userReel].map((reel,i)=>{
     const effect=reel.track.animate([
      {clipPath:'inset('+reel.count*12+'px 0 0)'},
      {clipPath:'inset(0)'}
     ],{delay:i?executiveStart:departmentStart,duration:160,fill:'backwards'});
     particles.add(effect);
     return effect;
    });
    const reset=()=>{for(const effect of [assignment,deptSpin,userSpin,selectorFade,labelFade,...pending]){particles.delete(effect);if(effect!==assignment)effect.cancel();}delete node.dataset.assignmentActive;to.classList.remove('is-assigning-ticket');chip.classList.remove('is-assigning','is-assignment-chosen');chip.textContent=owner;chip.style?.removeProperty('width');chip.style?.removeProperty('height');};
    assignment.finished.then(()=>{reset();assignment.cancel();status.textContent=owner+': responsable visible en el ticket.';},reset);
   };
   if(to.animate){const arrival=to.animate([{opacity:0,transform:'translateY(-12px)',offset:0},{opacity:1,transform:'translateY(0)',offset:.8},{opacity:1,transform:'translateY(0)',offset:1}],{duration:index===1?1400:500,easing:'cubic-bezier(.22,1,.36,1)'});particles.add(arrival);arrival.finished.then(()=>{particles.delete(arrival);arrival.cancel();assign();},()=>{});}else assign();
  },()=>{});

 }
 function pulseTicketChannel(ticket,index,delay=300){
  const badge=ticket.querySelector?.('.br-desk-avatar>em');if(!badge?.animate||reduce.matches)return;
  const color=['','#23c86c','#d5328d','#ed9c14','#5286b5'][index];
  const effect=badge.animate([{transform:'scale(1)',boxShadow:'0 0 0 0 '+color+'00',offset:0},{transform:'scale(1.5)',boxShadow:'0 0 0 5px '+color+'35',offset:.22},{transform:'scale(1.1)',boxShadow:'0 0 0 11px '+color+'00',offset:.48},{transform:'scale(1.4)',boxShadow:'0 0 0 4px '+color+'30',offset:.7},{transform:'scale(1)',boxShadow:'0 0 0 10px '+color+'00',offset:1}],{duration:1180,delay,easing:'ease-in-out',fill:'backwards'});particles.add(effect);effect.finished.then(()=>{particles.delete(effect);effect.cancel();},()=>{});
 }
 function addInboxTicket(index){
  const inbox=node.querySelector('.br-desk-inbox'),ticket=node.querySelector('[data-intake-ticket="'+index+'"]');if(!ticket)return;
  node.dataset.intakeMoving=String(index);
  const waiting=Array.from(inbox?.querySelectorAll('.br-desk-ticket')||[]).filter(row=>row!==ticket&&!row.hidden),previous=waiting.map(row=>({row,top:row.getBoundingClientRect().top}));
  if(inbox){if(waiting[0])inbox.insertBefore(ticket,waiting[0]);else inbox.append(ticket);}
  node.dataset.intakeLanded=String(index);delete node.dataset.intakeMoving;ticket.removeAttribute?.('data-owner-pending');pulseTicketChannel(ticket,index);
  for(const {row,top} of previous){const delta=top-row.getBoundingClientRect().top;if(!delta||!row.animate)continue;const effect=row.animate([{transform:'translateY('+delta+'px)'},{transform:'translateY(0)'}],{duration:950,easing:'cubic-bezier(.22,1,.36,1)'});particles.add(effect);effect.finished.then(()=>{particles.delete(effect);effect.cancel();},()=>{});}
  if(ticket.animate){const effect=ticket.animate([{opacity:0,transform:'translateY(-16px)'},{opacity:1,transform:'translateY(0)'}],{duration:850,easing:'cubic-bezier(.22,1,.36,1)'});particles.add(effect);effect.finished.then(()=>{particles.delete(effect);effect.cancel();},()=>{});}
 }
 function fly(index){if(reduce.matches||document.hidden||!visible)return;if(hoverDriven){if(index===1){flyIncoming(index);return;}if(index>=2&&index<=4){addInboxTicket(index);return;}return;}
 const from=node.querySelector('[data-demo-source="'+index+'"]'),to=node.querySelector('[data-demo-target="'+index+'"]');if(!from||!to)return;const base=node.getBoundingClientRect(),a=from.getBoundingClientRect(),b=to.getBoundingClientRect();if(!a.width||!b.width)return;const dot=document.createElement('i');dot.className='br-live-particle';node.append(dot);const effect=dot.animate([{transform:'translate('+(a.left-base.left)+'px,'+(a.top-base.top)+'px)'},{transform:'translate('+(b.left-base.left)+'px,'+(b.top-base.top)+'px)'}],{duration:950,fill:'both'});particles.add(effect);effect.finished.catch(()=>{}).finally(()=>{particles.delete(effect);dot.remove();});
 }
 // Register decorative motion on the playback clock so pause and seek include it.
 function motion(el,frames,duration,delay=0,iterations=1){
  if(!el?.animate||reduce.matches)return;
  particles.add(el.animate(frames,{duration,delay,iterations,fill:'backwards',easing:'ease-in-out'}));
 }
 function emphasize(el,delay){
  motion(el,[{backgroundColor:'transparent'},{backgroundColor:'#93e5b534',offset:.32},{backgroundColor:'transparent'}],1050,delay);
 }
 function detailMotion(index){
  const find=q=>node.querySelector(q);
  if(index===10)motion(find('.br-desk-thread'),[{clipPath:'inset(0 100% 0 0 round 12px)'},{clipPath:'inset(0 round 12px)'}],510,1120);
  if(index===10||index===12){
   const reply=find('[data-reply="'+index+'"]'),wait=index===10?1820:0;
   motion(reply,[{visibility:'hidden'},{visibility:'hidden'}],wait);
   motion(reply,[{clipPath:'inset(0 0 0 calc(100% - 52px) round 12px)',offset:.79},{clipPath:'inset(0 round 12px)'}],1050,wait);
   const writing=reply?.querySelector?.('.br-writing');
   if(writing?.animate)particles.add(writing.animate([{visibility:'visible'},{visibility:'visible'}],{duration:850,delay:wait}));
   writing?.querySelectorAll('i').forEach((dot,i)=>motion(dot,[{transform:'none'},{transform:'translateY(-3px)'},{transform:'none'}],340,wait+i*65,2));
  }
  if(index===11)motion(find('.br-voice'),[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],3000);
  if(index===13){
   const reveal=[{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}];
   node.querySelectorAll('.br-human-tags b').forEach((tag,i)=>motion(tag,reveal,350,500+i*460));
   motion(find('.br-crm-note'),reveal,450,6900);
  }
  if(index===14){
   const store=find('.br-store-link');
   if(store&&!reduce.matches){
    store.querySelectorAll('.br-store-path i').forEach((dot,i)=>motion(dot,[
     {left:'0%',opacity:0},{opacity:1,offset:.15},{opacity:1,offset:.85},{left:'100%',opacity:0}
    ],1050,800+i*360));
    motion(store.querySelector('.br-store-status span:first-child'),[
     {opacity:1},{opacity:1,offset:.93},{opacity:0}
    ],2250);
    motion(store.querySelector('.br-store-status span:last-child'),[
     {opacity:0},{opacity:1}
    ],260,2250);
    node.querySelectorAll('.br-human-order').forEach((card,i)=>motion(card,[
     {opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}
    ],440,2520+i*320));
   }
  }
  if(index===16){
   const steps=[['mention',600],['mail',2300],['reply',4000],['thanks',5650]];
   for(const [step,delay] of steps){
    motion(find('[data-comment-step="'+step+'"]'),[
     {opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}
    ],400,delay);
   }
   emphasize(find('[data-comment-step="mention"] b'),1400);
  }
  if(index>=14&&index<=16){
   const tab=find('[data-context-phase="'+index+'"]');
   motion(tab,[{transform:'scale(1)'},{transform:'scale(.96)'},{transform:'scale(1)'}],320);
   motion(tab?.querySelector?.('i'),[{opacity:0,transform:'translate(14px,9px)'},{opacity:1,transform:'none',offset:.42},{opacity:0,boxShadow:'0 0 0 9px #bee6ce22'}],540);
   motion(find('.br-desk-context section[data-demo-show="'+index+'"]'),[{opacity:0,transform:'translateX(14px)'},{opacity:1,transform:'none'}],440,220);
  }
 }
 function selectJuan(){
  if(reduce.matches)return;const ticket=node.querySelector('[data-intake-ticket="1"]'),base=node.getBoundingClientRect?.(),rect=ticket?.getBoundingClientRect?.();if(!base||!rect?.width)return;
  node.dataset.deskFocus='selecting';const dot=document.createElement('i');dot.className='br-live-particle br-ticket-click-dot';dot.setAttribute('aria-hidden','true');node.append(dot);
  const x=rect.left-base.left+rect.width*.58,y=rect.top-base.top+rect.height*.48;
  const effect=dot.animate([
   {transform:'translate('+(x+65)+'px,'+(y-55)+'px) scale(.7)',opacity:0,offset:0},
   {transform:'translate('+x+'px,'+y+'px) scale(1)',opacity:1,offset:.5},
   {transform:'translate('+x+'px,'+y+'px) scale(.72)',opacity:1,offset:.62},
   {transform:'translate('+x+'px,'+y+'px) scale(1)',opacity:1,boxShadow:'0 0 0 15px #bee6ce30',offset:.78},
   {transform:'translate('+x+'px,'+y+'px) scale(1)',opacity:0,boxShadow:'0 0 0 25px #bee6ce00',offset:1}
  ],{duration:1500,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'});particles.add(effect);
  effect.finished.then(()=>{particles.delete(effect);dot.remove();if(phase===10)node.dataset.deskFocus='conversation';},()=>dot.remove());
 }

 function paint(index,animate=true){const analyticsOrigin=hoverDriven&&index===17?node.querySelector('.br-desk-assignment')?.getBoundingClientRect?.():null;if(analyticsOrigin&&typeof getComputedStyle==='function'){const style=getComputedStyle(node.querySelector('.br-desk-assignment'));analyticsOrigin.surface={borderRadius:style.borderRadius,borderColor:style.borderColor,backgroundColor:style.backgroundColor};}if(hoverDriven){for(const effect of particles)effect.cancel();particles.clear();delete node.dataset.assigneeLanded;}if(intakeEffect){particles.delete(intakeEffect);intakeEffect.cancel();intakeEffect=null;}delete node.dataset.intakeMoving;delete node.dataset.intakeLanded;delete node.dataset.ownerMoving;phase=index;sceneElapsed=0;sceneStarted=Date.now();clockPlaying=false;node.dataset.demoStep=String(index);if(hoverDriven)node.dataset.deskFocus=index<10?'intake':index<13?'conversation':'context';node.querySelectorAll('[data-demo-show]').forEach(el=>el.hidden=!el.dataset.demoShow.split(',').includes(String(index)));node.querySelectorAll('[data-demo-focus]').forEach(el=>el.classList.toggle('is-focused',el.dataset.demoFocus.split(',').includes(String(index))));node.querySelectorAll('[data-demo-phase]').forEach(el=>el.setAttribute('aria-pressed',String(Number(el.dataset.demoPhase)===index)));if(hoverDriven&&index===17)animateAnalytics(analyticsOrigin);if(animate&&index)fly(index);if(animate&&hoverDriven&&index===10)selectJuan();if(animate&&hoverDriven)detailMotion(index);if(animate&&hoverDriven&&index===13&&!reduce.matches){node.querySelectorAll('[data-human-value]').forEach((field,i)=>{
 const delay=1600+i*1280,travel=800,base=node.getBoundingClientRect(),source=node.querySelector(i===1?'.br-desk-audio':i===3?'.br-desk-msg.outgoing[data-reply="12"]':'.br-desk-msg.incoming'),target=field.getBoundingClientRect(),start=source?.getBoundingClientRect();
 const fact=node.querySelector('[data-fact="'+i+'"]');
 emphasize(fact,delay-280);emphasize(field.parentElement,delay+travel);
 if(start?.height&&target.width){const dot=document.createElement('i');dot.className='br-live-particle br-typing-particle';node.append(dot);const word=fact?.getBoundingClientRect?.()||start;
 const x=word.right-base.left-5,y=word.top-base.top+word.height/2,tx=target.left-base.left+12,ty=target.top-base.top+target.height/2;
 const frames=Array.from({length:41},(_,n)=>{const t=n/40,u=t*t*(3-2*t);return{transform:'translate('+(x+(tx-x)*u)+'px,'+(y+(ty-y)*u-Math.sin(Math.PI*u)*24)+'px)',opacity:t<.1?t/.1:t>.88?(1-t)/.12:1};});
 const flight=dot.animate(frames,{duration:travel,delay,fill:'both',easing:'linear'});particles.add(flight);flight.finished.then(()=>{particles.delete(flight);dot.remove();},()=>dot.remove());}
 const effect=field.animate([{clipPath:'inset(0 100% 0 0)',opacity:.3},{clipPath:'inset(0 0 0 0)',opacity:1}],{duration:400,delay:delay+travel,fill:'both',easing:'ease-out'});particles.add(effect);effect.finished.then(()=>{particles.delete(effect);effect.cancel();},()=>{});
 });}}
 function animateAnalytics(origin){
  const panel=node.querySelector('.br-desk-analytics');if(!panel||reduce.matches)return;
  const target=panel.getBoundingClientRect?.(),parent=panel.parentElement?.getBoundingClientRect?.(),insetX=target&&parent?target.left-parent.left:14,insetY=target&&parent?target.top-parent.top:14,expansion=1050;
  // Expand the actual context surface, carrying its own border into Analytics.
  const context=node.querySelector('.br-desk-assignment'),canGrow=origin?.width&&target?.width&&context?.animate;
  if(canGrow){
   const sourceStyle=origin.surface||(typeof getComputedStyle==='function'?getComputedStyle(context):null),targetStyle=typeof getComputedStyle==='function'?getComputedStyle(panel):null;
   const geometry={position:'absolute',right:'auto',bottom:'auto',margin:'0',boxSizing:'border-box',zIndex:31,filter:'none',opacity:1,outline:'none'};
   particles.add(context.animate([{...geometry,left:(origin.left-target.left+insetX)+'px',top:(origin.top-target.top+insetY)+'px',width:origin.width+'px',height:origin.height+'px',borderRadius:sourceStyle?.borderRadius||'12px',borderColor:sourceStyle?.borderColor||'#8cbb9f38',backgroundColor:sourceStyle?.backgroundColor||'#101410',boxShadow:'0 0 0 #0000'},{...geometry,left:insetX+'px',top:insetY+'px',width:target.width+'px',height:target.height+'px',borderRadius:targetStyle?.borderRadius||'12px',borderColor:targetStyle?.borderColor||'#8cbb9f38',backgroundColor:targetStyle?.backgroundColor||'#101410',boxShadow:'0 12px 40px #0006'}],{duration:expansion,easing:'cubic-bezier(.4,0,.2,1)',fill:'both'}));
   for(const content of Array.from(context.children||[]))if(content.animate)particles.add(content.animate([{visibility:'hidden'},{visibility:'hidden'}],{duration:expansion,fill:'both'}));
   particles.add(context.animate([{visibility:'visible'},{visibility:'hidden'}],{duration:1,delay:expansion,fill:'both'}));
   particles.add(panel.animate([{visibility:'hidden'},{visibility:'visible'}],{duration:1,delay:expansion,fill:'both'}));
  }else particles.add(panel.animate([{clipPath:'inset(0 0 0 68% round 12px)'},{clipPath:'inset(0 0 0 0 round 12px)'}],{duration:expansion,easing:'cubic-bezier(.4,0,.2,1)',fill:'both'}));
  for(const content of Array.from(panel.children||[])){if(content.animate)particles.add(content.animate([{visibility:'hidden'},{visibility:'visible'}],{duration:1,delay:expansion,fill:'both'}));}
  const curves=Array.from(panel.querySelectorAll('.br-da-curve')),curvesEnd=1250+Math.max(0,curves.length-1)*160+2200,queuesStart=curvesEnd+350;
  curves.forEach((line,i)=>particles.add(line.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:2200,delay:1250+i*160,easing:'cubic-bezier(.25,.1,.25,1)',fill:'both'})));
  panel.querySelectorAll('.br-da-queues>article').forEach((card,i)=>particles.add(card.animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'translateY(0)'}],{duration:750,delay:queuesStart+i*180,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'})));
  emphasize(panel.querySelector?.('.br-da-person'),queuesStart+2300);
  emphasize(panel.querySelector?.('.br-da-meta-row'),queuesStart+3200);
  const count=(value,delay)=>particles.add(value.animate([{'--br-count':'0'},{'--br-count':value.style.getPropertyValue('--br-end')}],{duration:1800,delay,easing:'ease-out',fill:'both'}));
  panel.querySelectorAll('.br-da-charts .br-da-number').forEach((value,i)=>count(value,1200+i*70));
  panel.querySelectorAll('.br-da-queues .br-da-number').forEach((value,i)=>count(value,queuesStart+300+i*180));
  panel.querySelectorAll('.br-da-bar>i').forEach((bar,i)=>particles.add(bar.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:1400,delay:queuesStart+400+i*130,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'})));
 }
 function schedule(){if(timeline){sceneElapsed=elapsed();sceneStarted=Date.now();}if(timer!==null){timerRemaining=Math.max(0,timerRemaining-(Date.now()-timerStarted));clearTimeout(timer);timer=null;}if(timerPhase!==phase){timerPhase=phase;timerRemaining=hoverDriven?sceneDuration(phase):4200;}
 const complete=phase===lastPhase&&(!hoverDriven||phase!==17||reduce.matches||timerRemaining<=0);
 const running=visible&&focused&&!manual&&!node.dataset.timelinePaused&&!document.hidden&&!reduce.matches&&!complete&&(!hoverDriven||hovering||pinned);
 if(timeline){clockPlaying=running;updateTimeline();}
 if(hoverDriven){
  const play=node.querySelector('[data-br-dispatch-play]');
  play.textContent=complete?'↻ Repetir':running?'Ⅱ Pausar':phase?'▶ Continuar':'▶ Ver recorrido';
  play.setAttribute?.('aria-label',play.textContent.slice(2));
  node.querySelector('[data-br-dispatch-status]').textContent=complete?'Recorrido completo.':manual?'Recorrido en pausa.':phase===17?'El caso de Juan se suma a los tiempos y motivos de atención.':phase>=14?'Pedidos, otros tickets y comentarios internos.':phase===13?'Sofía clasifica el ticket de Juan.':phase>=10?'Sofía coordina el cambio de retiro con Juan.':running?'Una consulta a la vez · Del canal a la bandeja.':'Al llegar aquí o pasar el cursor, verás cómo la consulta entra a Desk.';
  for(const effect of particles){if(effect.playState==='finished')continue;if(running)effect.play?.();else effect.pause?.();}
 }
 if(running){
  timerStarted=Date.now();
  timer=setTimeout(()=>{
   timer=null;
   if(phase===lastPhase){timerRemaining=0;sceneElapsed=sceneDuration(phase);clockPlaying=false;}
   else paint(hoverDriven&&phase===4?10:phase+1);
   schedule();
  },timerRemaining);
 }
 }
 node.addEventListener('click',event=>{if(hoverDriven&&event.target.closest('[data-br-dispatch-play]')){
 if(phase===17&&elapsed()>=sceneDuration(phase)&&!reduce.matches){clear();delete node.dataset.timelinePaused;manual=false;pinned=true;claim();paint(1);schedule();}
 else togglePlayback();return;}const control=(event.target.closest('[data-demo-phase]')||event.target.closest('[data-context-phase]'));if(control){clear();manual=true;pinned=false;claim();paint(Number(control.dataset.demoPhase??control.dataset.contextPhase));if(hoverDriven&&!reduce.matches&&(phase<lastPhase||phase===17))resumeTimer=setTimeout(()=>{resumeTimer=null;manual=false;pinned=true;claim();schedule();},2000);}if(event.target.closest('[data-demo-replay]')){delete node.dataset.timelinePaused;clear();manual=false;if(hoverDriven)pinned=true;claim();paint(reduce.matches?lastPhase:0,false);schedule();return;}if(hoverDriven&&!(phase===17&&elapsed()>=sceneDuration(17))&&event.target.closest('[data-br-dispatch-hover]')&&!event.target.closest('button,a,input,select,textarea,[role=button]'))togglePlayback();});
 function showPause(paused){if(paused)node.dataset.playbackPaused='true';else delete node.dataset.playbackPaused;node.querySelector('[data-demo-pause-feedback]')?.setAttribute('aria-hidden',String(!paused));}
 function togglePlayback(){delete node.dataset.timelinePaused;clearTimeout(resumeTimer);resumeTimer=null;if(!manual&&(pinned||hovering)&&(phase<lastPhase||phase===17)){pinned=false;hovering=false;manual=true;showPause(true);schedule();}else{pinned=true;startHoverRun();}}
 function claim(){focused=true;if(document.dispatchEvent)document.dispatchEvent(new CustomEvent('brochure-demo-focus',{detail:node}));}
 document.addEventListener('brochure-demo-focus',event=>{focused=event.detail===node;if(!focused)clear();schedule();});
 function startHoverRun(){if(node.dataset.timelinePaused)return;showPause(false);manual=false;if(reduce.matches){paint(lastPhase,false);schedule();return;}if(phase===lastPhase&&phase!==17){clear();paint(0,false);}claim();schedule();}
 if(hoverDriven){const surface=node.querySelector('[data-br-dispatch-hover]');surface.addEventListener('keydown',event=>{if(event.target===surface&&['Enter',' '].includes(event.key)){event.preventDefault();togglePlayback();}});surface.addEventListener('pointerenter',()=>{hovering=true;if(!manual&&phase<lastPhase)startHoverRun();});surface.addEventListener('pointerleave',()=>{hovering=false;schedule();});surface.addEventListener('focusin',()=>{hovering=true;if(!manual&&phase<lastPhase)startHoverRun();});surface.addEventListener('focusout',event=>{if(!surface.contains(event.relatedTarget)){hovering=false;schedule();}});}
 const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible){claim();}else if(!hoverDriven)clear();schedule();},{threshold:hoverDriven?.2:.35});observer.observe(node);
 // Wait until the shared path into Desk is fully visible, above the bottom quarter.
 if(hoverDriven){const entryObserver=new IntersectionObserver(entries=>{const entry=entries[0];if(!entry.isIntersecting||entry.intersectionRatio<1||manual||phase!==0||reduce.matches)return;pinned=true;claim();schedule();entryObserver.disconnect();},{threshold:1,rootMargin:'-80px 0px -25% 0px'});entryObserver.observe(node.querySelector('[data-intake-route]')||node);}
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!hoverDriven)clear();schedule();});reduce.addEventListener('change',()=>{clear();if(reduce.matches)paint(lastPhase,false);schedule();});paint(phase,false);
}
function createShoppingDemo(node){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),summary='Martín solicita cambiar la fecha de retiro del pedido #1087.';
 let industry='ecommerce',scenario=studioIndustries[industry],reply=node.querySelector('[data-shopping-reply]').textContent;
 const fields=[...node.querySelectorAll('[data-shopping-field]')],tags=[...node.querySelectorAll('[data-shopping-tag]')],stage=node.querySelector('[data-shopping-hover]');
 let delivery='Retiro en tienda';
 const assisted=()=>industry==='assisted';
 const recruiting=()=>industry==='hr';
 const hasHandoff=()=>!!scenario.executive;
 const executive=()=>scenario.executive||'';
 const finalPhase=10,visuals=new Set();let entryPlayed=false,assignmentCleanup=null;
 let phase=reduce.matches?finalPhase:0,progress=0,view='team',entryView='team',visible=false,hovering=false,pinned=false,manual=false,focused=true,timer=null,manualTimer=null;
 let fieldLength=fields.reduce((n,field)=>n+field.dataset.shoppingValue.length+12,0);
 let deadline=0,remainingDelay=null;
 function clear(){
  if(frame!==null){cancelAnimationFrame(frame);frame=null;}
  if(timer!==null)remainingDelay=Math.max(0,deadline-Date.now());
  clearTimeout(timer);timer=null;
 }
 // Animate the destination itself so the ticket keeps its typography and avatar.
 function moveTicket(from){
  const target=node.querySelector('[data-studio-human-card]');
  if(!from?.width||!target?.animate)return;
  const end=target.getBoundingClientRect();
  const motion={duration:780,easing:'cubic-bezier(.22,1,.36,1)'};
  const flight=target.animate([
   {transform:'translate('+(from.left-end.left)+'px,'+(from.top-end.top)+'px)',boxShadow:'0 8px 24px #0005'},
   {transform:'translate(0,0)',boxShadow:'0 0 0 1px #a6ccaf30'}
  ],motion);
  visuals.add(flight);
  node.querySelectorAll('.br-studio-human-queue > :is(header,small,.br-studio-seed)').forEach(el=>{
   visuals.add(el.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],motion));
  });
 }
 const intakeDelay=950,intakeDuration=4600,handoffDuration=3900;
 const bar=node.querySelector('[data-studio-timeline]');
 const marker=node.querySelector('[data-studio-start]');
 const counter=node.querySelector('[data-studio-count]');
 const roll={duration:870,delay:250,easing:'cubic-bezier(.22,.7,.23,1)',fill:'both'};
 const rollingIntroMs=roll.delay+roll.duration+4000;
 let ready=!marker,previousReason='';
 let cues=[],duration=0,buttons=[],frame=null,dragging=false,resume=false;
 // The player and scrubber share the delays, including typing and case introductions.
 function buildTimeline(){
  const sale=hasHandoff();
  cues=[];duration=0;
  function add(step,amount,ms,intro=null){
   cues.push({step,amount,ms,intro,start:duration});
   duration+=ms;
  }
  if(counter)for(let n=3;n>0;n--)add(0,0,1000,-n);
  add(0,0,intakeDelay+intakeDuration+(sale?350:500));
  add(0,0,industry==='ecommerce'?5000:rollingIntroMs,0);
  for(let n=0;n<reply.length;n+=2)add(1,n,sale?(n?40:3600):38);
  add(1,reply.length,sale?2600:38);
  if(recruiting()){
   [[3100,2800],[3400,3600],[2200,3300],[2400,2600],[2400,5200],[3800,2200]].forEach(([first,last],i)=>{
    add(i+2,0,first);add(i+2,1,last);
   });
  }else if(assisted()){
   [[3200,1200],[5100,2100],[2200,3100],[3600,2600],[3000,2000],[3800,2200]].forEach(([first,last],i)=>{
    add(i+2,0,first);add(i+2,1,last);
   });
  }else if(sale){
   [[3600,1200],[5200,2000],[2200,2700],[2600,1900]].forEach(([first,last],i)=>{
    add(i+2,0,first);add(i+2,1,last);
   });
   for(let n=0;n<=fieldLength;n++)add(6,n,46);
   add(6,fieldLength,rollingIntroMs,7);
  }else [1500,4000,3400,3200,3950].forEach((ms,i)=>add(i+2,0,ms));
  if(!assisted()&&!recruiting())add(7,0,5800);
  if(assisted()){add(8,0,4300);add(8,1,4400);}
  else add(8,0,6200);
  add(9,0,handoffDuration+750);add(10,0,0);
  buttons=Array.from(node.querySelectorAll('[data-studio-chapter]'));
 }
 function currentCue(){
  if(caseIntro!==null)return cues.find(c=>c.intro===caseIntro);
  if(!phase&&!entryPlayed)return cues[0];
  return cues.find(c=>c.intro===null&&c.step===phase&&c.amount===progress)
   ||cues.findLast(c=>c.step===phase&&c.intro===null);
 }
 function updateBar(){
  if(!bar)return;
  const cue=currentCue(),left=timer!==null?deadline-Date.now():remainingDelay??cue.ms;
  const pos=cue.start+Math.max(0,Math.min(cue.ms,cue.ms-left));
  const value=Math.round(pos/duration*10000);
  bar.value=String(value);
  bar.style.setProperty('--br-progress',value/100+'%');
  const step=Math.max(0,cue.intro??phase);
  const selected=buttons.findLast(b=>Number(b.dataset.demoPhase)<=step);
  buttons.forEach(b=>{
   const current=String(b===selected);
   if(b.getAttribute('aria-current')!==current)b.setAttribute('aria-current',current);
  });
  bar.setAttribute('aria-valuetext',(scenario.labels[step]||'Inicio')+' · '+Math.round(pos/1000)+' de '+Math.round(duration/1000)+' segundos');
  if(timer!==null&&frame===null)frame=requestAnimationFrame(()=>{frame=null;updateBar();});
 }
 function seekStudio(position){
  const cue=cues.findLast(c=>c.start<=position)||cues[0];
  clearTimeout(manualTimer);clear();manual=true;pinned=false;
  delete node.dataset.playbackPaused;
  entryPlayed=cue.step!==0||cue.intro===0;
  if(entryPlayed)node.dataset.studioArrived='true';else delete node.dataset.studioArrived;
  enter(cue.step,!reduce.matches&&cue.step!==finalPhase,true);
  progress=cue.amount;
  if(cue.intro<0)countDown(-cue.intro);
  else if(cue.intro===0)introForIndustry();
  else if(cue.intro===7)introForOrder();
  else if(cue.step===0)receiveByAI();
  const elapsed=position-cue.start;
  remainingDelay=Math.max(0,cue.ms-elapsed);
  for(const effect of visuals){
   effect.pause?.();
   if('currentTime' in effect)effect.currentTime=elapsed;
   effect.seek?.();
  }
  paint();scrollConversation(node.dataset.studioReassigning?8:phase,false);updateBar();
 }
 function beginDrag(){
  if(dragging)return;
  dragging=true;resume=active();manual=true;clearTimeout(manualTimer);schedule();
 }
 function endDrag(){
  if(!dragging)return;
  dragging=false;
  if(resume&&phase!==finalPhase&&!reduce.matches){manual=false;pinned=true;claim();schedule();}
 }
 bar?.addEventListener('pointerdown',beginDrag);
 bar?.addEventListener('input',()=>{
  const position=Number(bar.value)*duration/10000;
  beginDrag();seekStudio(position);
 });
 for(const event of ['change','pointerup','pointercancel','blur'])bar?.addEventListener(event,endDrag);
 function countDown(n){
  caseIntro=-n;
  remainingDelay=null;
  counter.textContent=String(n);
  node.dataset.caseIntro='true';
  node.dataset.countdown=String(n);
  node.dataset.introMode='count';
  if(counter.animate)visuals.add(counter.animate([
   {transform:'scale(.93)'},{transform:'scale(1.04)',offset:.32},{transform:'scale(1)'}
  ],{duration:870,easing:'ease-out'}));
 }
 function introForIndustry(){
  const sale=industry==='ecommerce';
  return introduceCase(0,sale?'Ecommerce · Venta':scenario.name,sale?'Juan busca una cafetera de cápsulas':scenario.intro);
 }
 function introForOrder(){return introduceCase(7,'Ecommerce · Postventa','Martín consulta el estado de su pedido');}
 // Project a tilted mesh onto the chip, using its playback time for every frame.
 function studioSphere(canvas,surface){
  const ctx=canvas?.getContext?.('2d');
  if(!ctx)return;
  const points=[];
  for(let row=1;row<48;row++){
   const lat=Math.PI*row/48,r=Math.sin(lat),count=Math.round(96*r);
   for(let i=0;i<count;i++){
    const angle=(i+row*.35)*2*Math.PI/count;
    points.push([r*Math.cos(angle),Math.cos(lat),r*Math.sin(angle)]);
   }
  }
  ctx.setTransform(3,0,0,3,162,162);
  ctx.fillStyle='#92ffeb';
  ctx.globalCompositeOperation='lighter';
  let frame,last=-Infinity;
  function draw(){
   frame=null;
   const t=(surface.currentTime-intakeDelay)/intakeDuration;
   if(t>.86||surface.playState==='finished')return;
   frame=requestAnimationFrame(draw);
   if(t<.1||t-last<1000/(30*intakeDuration))return;
   last=t;
   ctx.clearRect(-54,-54,108,108);
   const angle=t*1.65,cos=Math.cos(angle),sin=Math.sin(angle);
   for(const [x,y,z] of points){
    const a=x*cos-z*sin,b=z*cos+x*sin;
    const depth=b*.8+y*.6,vertical=y*.8-b*.6;
    const rim=(1-Math.abs(depth))**3;
    const radius=50+1.45*Math.sin(y*7+a*3-angle*3);
    ctx.globalAlpha=(depth<0 ? .10 : .42)+rim*.49;
    ctx.beginPath();
    ctx.arc((a*.8-vertical*.6)*radius,(a*.6+vertical*.8)*radius,.58+rim*.17,0,Math.PI*2);
    ctx.fill();
   }
  }
  function stop(){cancelAnimationFrame(frame);frame=null;}
  return {play(){if(frame==null)draw();},pause:stop,cancel:stop,seek(){last=-Infinity;draw();stop();}};
 }
 function spotlight(chip,human){
  const key=human?'studioReassigning':'studioAssigning';
  const start=chip.getBoundingClientRect();
  const bounds=node.querySelector('.br-ticket-inside').getBoundingClientRect();
  const width=Math.min(human?248:224,bounds.width-24),height=human?166:204;
  // Anchor the expanded surface to the ticket, keeping it inside narrow screens.
  const right=Math.min(bounds.right-12,Math.max(bounds.left+12+width,start.right+24));
  const dy=Math.max(-12,bounds.top+12+height-start.bottom);
  const timing={duration:human?handoffDuration:intakeDuration,delay:human?0:intakeDelay,fill:'both'};
  const ease='cubic-bezier(.32,0,.16,1)';
  const closed={width:start.width+'px',height:start.height+'px',borderRadius:'24px',transform:'translate(0,0)'};
  const open={width:width+'px',height:height+'px',borderRadius:'21px',transform:'translate('+(right-start.right)+'px,'+dy+'px)',boxShadow:'0 16px 38px #0006'};
  node.dataset[key]='true';
  const current=human?'✦ Agente IA':'Sin asignar',assigned=human?executive():'✦ Agente IA';
  const focus=human
   ? `<small>DERIVANDO A EJECUTIVO</small><span class="br-owner-pair"><i>✦</i>→<i>${assigned[0]}</i></span><strong>${assigned}</strong><em>${recruiting()?'Recibe el CV y la postulación':assisted()?'Recibe la cotización y los datos':'Recibe el pedido y el historial'}</em>`
   : '<canvas class="br-ai-sphere" width="324" height="324" aria-hidden="true"></canvas><strong>Agente IA</strong><small>Asignando ticket '+(scenario.ticket||'#1042')+'</small>';
  chip.innerHTML='<span class="br-owner-compact">'+current+'</span><span class="br-owner-focus">'+focus+
   '</span><span class="br-owner-compact">'+assigned+'</span>';
  const surface=chip.animate([{...closed,easing:ease},{...open,offset:.24},{...open,offset:.76,easing:ease},closed],timing);
  const effects=[surface];
  const [before,detail,after]=chip.children;
  const reveal=(el,frames)=>effects.push(el.animate(frames,timing));
  reveal(before,[{opacity:1},{opacity:0,offset:.06},{opacity:0}]);
  reveal(detail,[{opacity:0},{opacity:0,offset:.13},{opacity:1,offset:.22},{opacity:1,offset:.76},{opacity:0,offset:.83},{opacity:0}]);
  reveal(after,[{opacity:0},{opacity:0,offset:.91},{opacity:1}]);
  if(human){
   const badge=detail.querySelector('.br-owner-pair i:last-child');
   reveal(badge,[{transform:'scale(1)'},{transform:'scale(1)',offset:.24},
    {transform:'scale(1.07)',boxShadow:'0 0 24px var(--owner-light)',offset:.47},
    {transform:'scale(1)',offset:.72},{transform:'scale(1)'}]);
  }else{
   const canvas=detail.querySelector('.br-ai-sphere');
   const sphere=studioSphere(canvas,surface);
   if(sphere){
    effects.push(sphere);
    reveal(canvas,[{transform:'scale(.76)',offset:.13,easing:ease},{transform:'none',offset:.3},
     {transform:'none',offset:.73,easing:ease},{transform:'scale(.7)',offset:.84}]);
   }
  }
  effects.forEach(effect=>visuals.add(effect));
  const restore=()=>{
   if(assignmentCleanup!==restore)return;
   assignmentCleanup=null;
   delete node.dataset[key];
   effects.forEach(effect=>{visuals.delete(effect);effect.cancel();});
   chip.textContent=assigned;
   paint();
   if(human&&!reduce.matches&&!dragging)scrollConversation(9,true);
  };
  assignmentCleanup=restore;
  surface.finished.then(restore,restore);
 }
 function receiveByAI(){
  if(entryPlayed||reduce.matches)return;
  entryPlayed=true;
  const ticket=node.querySelector('[data-studio-ai-card]');
  if(!ticket?.animate)return;
  node.dataset.studioArrived='true';paint();
  const chip=ticket.querySelector('.br-studio-owner-chip');
  if(chip?.animate)spotlight(chip,false);
  const motion={duration:800,easing:'cubic-bezier(.22,1,.36,1)'};
  visuals.add(ticket.animate([{opacity:0,transform:'translateY(-14px)'},{opacity:1,transform:'none'}],motion));
  node.querySelectorAll('.br-studio-ai-queue .br-studio-seed').forEach(el=>{
   visuals.add(el.animate([{transform:'translateY(-'+(ticket.offsetHeight+10)+'px)'},{transform:'none'}],motion));
  });
 }
 function active(){return visible&&focused&&(hovering||pinned)&&!manual&&!document.hidden&&!reduce.matches;}
 function switchView(next){view=next;node.dataset.shoppingView=next;node.querySelectorAll('[data-shopping-panel]').forEach(panel=>panel.hidden=panel.dataset.shoppingPanel!==next);node.querySelectorAll('[data-shopping-view-button]').forEach(button=>button.setAttribute('aria-selected',String(button.dataset.shoppingViewButton===next)));}
 function scrollConversation(index,animate){node.querySelectorAll('[data-shopping-panel]').forEach(panel=>{if(panel.hidden)return;const body=panel.querySelector('.br-shopping-chatbody'),turn=body.querySelector('[data-shopping-turn="'+(index===4&&scenario.cards&&!(hasHandoff()&&progress)?3:index)+'"]');if(body&&turn)body.scrollTo({top:index<3&&!(hasHandoff()&&index===2)?0:turn.getBoundingClientRect().top-body.getBoundingClientRect().top+body.scrollTop-12,behavior:animate&&!reduce.matches?'smooth':'instant'});const carousel=body.querySelector('.br-shopping-products');carousel?.scrollTo({left:index>=4?carousel.children[1].offsetLeft-carousel.children[0].offsetLeft:0,behavior:animate&&index===4&&!reduce.matches?'smooth':'instant'});});}
 function caseLabel(post){return industry!=='ecommerce'?scenario.name:post?'Ecommerce · Postventa':'Ecommerce · Venta';}
 function showCase(post){
  const person=post?'Martín':scenario.person||'Juan';
  const label=caseLabel(post);
  const other=node.querySelector('[data-other-ticket]');
  const title=node.querySelector('[data-case-label]');
  node.querySelectorAll('[data-industry-service]').forEach(el=>el.textContent=industry==='ecommerce'?(post?'Postventa':'Venta'):scenario.service);
  if(title){title.textContent=label;}
  node.querySelectorAll('[data-case-initial]').forEach(el=>el.textContent=person[0]);
  node.querySelectorAll('[data-case-name]').forEach(el=>el.textContent=person);
  node.querySelectorAll('[data-case-id]').forEach(el=>el.textContent=post?'#1043':scenario.ticket||'#1042');
  if(other){
   other.querySelector('b').textContent=post?'Juan':'Martín';
   other.querySelector('p').textContent=post?'Aura Pro · Enlace de pago enviado':scenario.seeds[0];
   other.querySelector('small').textContent=post?'IA · Venta':'IA · '+scenario.name;
  }
  if(industry==='ecommerce'){
   const values=post?['Martín','—','Estado del pedido #1087','Atención con un ejecutivo']:['Juan','Aura Pro','Venta asistida','Checkout'];
   fields.forEach((field,i)=>field.dataset.shoppingValue=values[i]);
   fieldLength=values.reduce((total,value)=>total+value.length+12,0);
  }
 }
 function paint(){
  const label=node.querySelector('[data-case-label]');
  if(label)label.hidden=phase===0;
  const handingOff=!!node.dataset.studioReassigning;
  const commerce=industry==='ecommerce';
  const post=commerce&&phase>=7;
  if(node.dataset.studioCase!==(post?'postventa':industry)){
   node.dataset.studioCase=post?'postventa':industry;
   showCase(post);
  }
  const human=hasHandoff()&&phase>=9&&!handingOff;
  const owner=human?executive():phase===0&&(!entryPlayed||node.dataset.studioAssigning)?'Sin asignar':'Agente IA';
  node.querySelectorAll('[data-studio-query-pending]').forEach(el=>el.hidden=phase!==7||reduce.matches);node.querySelectorAll('[data-studio-ticket-preview]').forEach(el=>el.textContent=scenario.preview[Math.min(scenario.preview.length-1,Math.max(0,phase-4))]);
  node.dataset.demoStep=String(phase);node.dataset.studioFocus=phase===0?'assign':hasHandoff()&&phase>=9?'handoff':phase>=5&&phase<=7?'working':'conversation';node.querySelectorAll('[data-studio-owner]').forEach(el=>el.textContent=owner);const ticketOwner=node.querySelector('[data-studio-ticket-owner]');if(ticketOwner&&!node.dataset.studioReassigning&&!node.dataset.studioAssigning)ticketOwner.textContent=owner==='Agente IA'?'✦ Agente IA':owner;const aiCount=node.querySelector('[data-studio-ai-count]'),humanCount=node.querySelector('[data-studio-human-count]');if(aiCount)aiCount.textContent=hasHandoff()&&phase>=10||phase===0&&!node.dataset.studioArrived?'2':'3';if(humanCount)humanCount.textContent=hasHandoff()&&phase>=10?'2':'1';node.dataset.shoppingWriting=String(phase===1);node.querySelectorAll('[data-demo-show]').forEach(el=>el.hidden=!el.dataset.demoShow.split(',').includes(String(phase))||(handingOff&&el.dataset.shoppingTurn==='9'));node.querySelectorAll('[data-demo-phase]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.demoPhase)===phase)));
  node.querySelectorAll('[data-shopping-reply]').forEach(el=>el.textContent=phase===1?reply.slice(0,progress):reply);
  node.dataset.juanChat=String(hasHandoff()&&!post&&phase>=1&&phase<9);
  if(hasHandoff()){
  if(phase===1&&!progress)node.querySelectorAll('[data-shopping-turn="1"]').forEach(el=>el.hidden=true);
  if(phase===2&&!progress)node.querySelectorAll('.br-studio-tool').forEach(el=>el.hidden=true);
  if(phase===3&&!progress)node.querySelectorAll('.br-shopping-carousel').forEach(el=>el.hidden=true);
  if(phase===4&&!progress&&!recruiting())node.querySelectorAll('[data-shopping-turn="4"]').forEach(el=>el.hidden=true);
  }
  if(!progress)node.querySelectorAll('[data-assisted-answer]').forEach(el=>{if(phase===Number(el.dataset.shoppingTurn))el.hidden=true;});
  if(assisted()){
   const chosen=phase>7||phase===7&&progress>0;
   node.querySelectorAll('[data-delivery]').forEach(el=>el.setAttribute('aria-pressed',String(chosen&&el.dataset.delivery===delivery)));
   node.querySelectorAll('[data-delivery-value]').forEach(el=>el.textContent=delivery);
  }
  node.querySelectorAll('[data-human-owner]').forEach(el=>el.textContent=executive());
  node.querySelectorAll('[data-human-preview]').forEach(el=>el.textContent=recruiting()?'Soporte · 2 años · CV recibido':assisted()?'Cotización #2048 · Aura Pro · '+delivery:'Pedido #1087 · Solicita un ejecutivo.');
  if(commerce){
  const cart=node.querySelector('.br-studio-receipt[data-shopping-turn="5"]');
  if(cart&&phase===5)cart.hidden=progress===0;
  tags.forEach((tag,index)=>{tag.hidden=!(index===0?!post&&(phase>5||phase===5&&progress>0):index===1?post:phase>=8);if(index===2)tag.textContent='Solicita ejecutivo';});node.querySelectorAll('[data-studio-state]').forEach(el=>el.textContent='Abierto');node.querySelector('[data-shopping-empty-tags]').hidden=phase>5||phase===5&&progress>0;
  let remaining=phase>6?fieldLength:phase===6?progress:0;
  fields.forEach((field,index)=>{const length=field.dataset.shoppingValue.length,typed=Math.max(0,Math.min(length,remaining));field.textContent=index===3&&phase<8?'—':phase===finalPhase&&index===3?'Sofía · Logística':typed?field.dataset.shoppingValue.slice(0,typed):'—';field.classList.toggle('is-filling',phase===6&&remaining>=0&&remaining<length);remaining-=length+12;});
  node.querySelector('[data-shopping-summary]').textContent=phase===finalPhase?'Sofía recibe el ticket #1043 con el pedido #1087, su estado y la conversación completa. Pendiente de atención humana.':phase>=8?summary:phase>=7?'Pedido #1087 en preparación. Retiro previsto para el sábado. La IA respondió con los datos de la tienda.':phase===6?'La IA envió a Juan el enlace de pago de su Aura Pro.':phase===5&&progress>0?'Carrito creado con una Aura Pro.':phase===5?'Juan quiere comprar una Aura Pro.':'La IA dejará el contexto de la conversación.';
  node.querySelector('.br-ticket-tag-area').classList.toggle('is-filling',phase===5);
  }else{
   node.querySelectorAll('[data-studio-state]').forEach(el=>el.textContent=phase===10&&!hasHandoff()?'Confirmado':'Abierto');
  }
  node.querySelector('[data-shopping-status]').textContent=reduce.matches?'Ejemplo completo. Elige otra industria.':phase===finalPhase?'Recorrido completo. Elige otra industria o repite el ejemplo.':manual?'En pausa. Haz clic en el mockup para continuar.':caseIntro<0?'El recorrido comienza en '+(-caseIntro)+'…':caseIntro!==null?'Motivo de contacto':handingOff?'La IA deriva el ticket a '+executive()+'…':human?executive()+' recibe el ticket con el historial.':phase===0&&owner==='Agente IA'?'El Agente IA recibe el ticket de '+(scenario.person||'Juan')+'.':phase===0?(active()?'Asignando el ticket a Agente IA…':'Baja hasta el centro de la demo para iniciar la cuenta atrás.'):active()?commerce?(post?'Ecommerce · Postventa con Martín':'Ecommerce · Venta con Juan'):scenario.labels[phase]+' · '+scenario.service:'En pausa. Pasa el cursor sobre el chat para continuar.';
  node.querySelector('[data-shopping-play]').textContent=phase===finalPhase?'↻ Repetir recorrido':active()?'Ⅱ Pausar':'▶ Ver animación';
 }
 // Hold the current scene while the next case is introduced on the playback clock.
 let caseIntro=null;
 function introduceCase(next,heading,caption){
  const title=node.querySelector('[data-case-heading]');
  if(!title||reduce.matches)return false;
  const previous=node.querySelector('[data-case-previous]');
  const firstSale=industry==='ecommerce'&&next===0;
  if(previous&&firstSale)previous.textContent='';
  if(previous&&!firstSale){
   previous.textContent=next===7?'Ecommerce · Venta':previousReason;
   if(previous.textContent)visuals.add(previous.animate([{transform:'none'},{transform:'translateY(115%) rotateX(-55deg)',opacity:0}],roll));
   visuals.add(title.animate([{transform:'translateY(-115%) rotateX(55deg)',opacity:0},{transform:'none',opacity:1}],roll));
  }
  node.dataset.introMode=firstSale?'sale':'reason';
  title.textContent=heading;
  node.querySelector('[data-case-caption]').textContent=caption;
  caseIntro=next;
  node.dataset.caseIntro='true';
  remainingDelay=null;
  return true;
 }
 function endIntro(){
  caseIntro=null;
  delete node.dataset.caseIntro;
  delete node.dataset.countdown;
 }
 function enter(next,animate=true,seeking=false){endIntro();remainingDelay=null;assignmentCleanup?.();for(const effect of visuals)effect.cancel?.();visuals.clear();const sourceRect=next===10?node.querySelector('[data-studio-ai-card]')?.getBoundingClientRect?.():null;phase=next;progress=0;if(next===5)switchView('team');
  const owner=node.querySelector('[data-studio-ticket-owner]');
  const handoff=hasHandoff()&&next===9&&animate&&!reduce.matches&&owner?.animate;
  if(handoff)node.dataset.studioReassigning='true';
  paint();
  if(handoff)spotlight(owner,true);
  const switching=industry==='ecommerce'&&next===7;
  scrollConversation(handoff?8:next,animate&&!switching&&!seeking);
  if(industry==='ecommerce'&&next===7&&animate&&!reduce.matches){node.querySelectorAll('[data-studio-query-pending]').forEach(el=>visuals.add(el.animate([{opacity:1,offset:0},{opacity:1,offset:.85},{opacity:0,offset:1}],{duration:1700,fill:'both'})));node.querySelectorAll('[data-studio-query-result]').forEach(el=>visuals.add(el.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:600,delay:1700,fill:'both',easing:'ease-out'})));}if(hasHandoff()&&next===10&&animate&&!reduce.matches)moveTicket(sourceRect);}
 function schedule(){clear();paint();for(const effect of visuals){if(effect.playState==='finished')continue;if(active())effect.play?.();else effect.pause?.();}if(!active()||phase===finalPhase){updateBar();return;}
  const wait=remainingDelay??currentCue().ms;
  remainingDelay=null;deadline=Date.now()+wait;
  timer=setTimeout(()=>{timer=null;if(!active())return;
   if(caseIntro!==null){
    const next=caseIntro;
    endIntro();
    if(next<-1)countDown(-next-1);
    else if(next===-1)receiveByAI();
    else enter(next===0?1:next);
    schedule();return;
   }
   if(phase===0&&entryPlayed&&introForIndustry()){schedule();return;}
   if(industry==='ecommerce'&&phase===6&&progress>=fieldLength&&introForOrder()){
    schedule();return;
   }
   if(phase===1&&progress<reply.length){progress=Math.min(reply.length,progress+2);paint();schedule();return;}
   if(hasHandoff()&&phase>=2&&phase<=(assisted()?8:recruiting()?7:5)&&progress===0){
    progress=1;paint();scrollConversation(phase,true);schedule();return;
   }
   if(industry==='ecommerce'&&phase===6&&progress<fieldLength){progress++;paint();schedule();return;}
   enter(phase+1);schedule();
  },wait);
  updateBar();
 }
 function claim(){focused=true;if(document.dispatchEvent)document.dispatchEvent(new CustomEvent('brochure-demo-focus',{detail:node}));}
 function start(restart=false){clearTimeout(manualTimer);manualTimer=null;delete node.dataset.playbackPaused;if(reduce.matches){clear();phase=finalPhase;paint();return;}manual=false;if(restart||phase===finalPhase){entryPlayed=false;delete node.dataset.studioArrived;switchView(entryView);enter(0,false);
  }
  if(phase===0&&!entryPlayed&&caseIntro===null){
   if(counter)countDown(3);else receiveByAI();
  }
  claim();schedule();
 }
 function pause(){clearTimeout(manualTimer);manualTimer=null;manual=true;pinned=false;hovering=false;node.dataset.playbackPaused='true';schedule();}
 function togglePlayback(){if(active())pause();else{pinned=true;start();}}
 stage.addEventListener('keydown',event=>{if(event.target===stage&&['Enter',' '].includes(event.key)){event.preventDefault();togglePlayback();}});
 stage.addEventListener('pointerenter',()=>{if(!ready&&!pinned)return;hovering=true;if(!manual&&phase<finalPhase)start();});stage.addEventListener('pointerleave',()=>{hovering=false;if(!pinned)clear();schedule();});
 stage.addEventListener('focusin',()=>{if(!ready&&!pinned)return;hovering=true;if(!manual&&phase<finalPhase)start();});stage.addEventListener('focusout',event=>{if(!stage.contains(event.relatedTarget)){hovering=false;schedule();}});
 const tabs=[...node.querySelectorAll('[data-industry]')];
 function selectIndustry(tab){
  if(tab.dataset.industry===industry)return;
  dragging=false;clearTimeout(manualTimer);clear();assignmentCleanup?.();
  previousReason=caseLabel(phase>=7||caseIntro===7);
  delivery='Retiro en tienda';industry=tab.dataset.industry;
  scenario=studioIndustries[industry];reply=scenario.reply;
  tabs.forEach(item=>{
   item.tabIndex=item===tab?0:-1;
   item.setAttribute('aria-selected',String(item===tab));
  });
  node.dataset.industryActive=industry;
  node.querySelector('#br-industry-panel').setAttribute('aria-labelledby',tab.id);
  node.querySelector('[data-industry-intro]').textContent=scenario.intro;
  node.querySelectorAll('[data-industry-service]').forEach(el=>el.textContent=scenario.service);
  node.querySelectorAll('.br-studio-ai-queue .br-studio-seed').forEach((el,i)=>{
   el.querySelector('p').textContent=scenario.seeds[i];
   el.querySelector('small').textContent='IA · '+scenario.name;
  });
  node.querySelector('[data-studio-ai-card]').dataset.demoShow=hasHandoff()?'0,1,2,3,4,5,6,7,8,9':studioFrom(0);
  node.querySelector('.br-shopping-chatbody').innerHTML=shoppingMessages(industry);
  node.querySelector('[data-industry-controls]').innerHTML=studioChapters(industry);
  pinned=true;manual=false;entryPlayed=false;
  delete node.dataset.studioArrived;delete node.dataset.playbackPaused;
  enter(reduce.matches?finalPhase:0,false);buildTimeline();updateBar();
  if(!reduce.matches)start();
 }
 tabs.forEach((tab,index)=>tab.addEventListener('keydown',event=>{
  const next={ArrowRight:index+1,ArrowLeft:index-1,Home:0,End:tabs.length-1}[event.key];
  if(next===undefined)return;
  event.preventDefault();
  const target=tabs[(next+tabs.length)%tabs.length];
  target.focus();selectIndustry(target);
 }));
 node.addEventListener('click',event=>{
  const tab=event.target.closest('[data-industry]');
  if(tab){selectIndustry(tab);return;}
  const toggle=event.target.closest('[data-shopping-view-button]');if(toggle){entryView=toggle.dataset.shoppingViewButton;switchView(entryView);scrollConversation(phase,false);schedule();return;}
  if(event.target.closest('[data-shopping-play]')){if(phase===finalPhase){pinned=true;start(true);return;}togglePlayback();return;}
  const option=event.target.closest('[data-delivery]');
  if(option&&assisted()){
   delivery=option.dataset.delivery;
   if(reduce.matches){paint();return;}
   const playing=active()||phase===finalPhase;
   seekStudio(cues.find(c=>c.step===7&&c.amount===1).start);
   if(playing){manual=false;pinned=true;claim();schedule();}
   return;
  }
  const chapter=event.target.closest('[data-studio-chapter]');
  if(chapter){
   const step=Number(chapter.dataset.demoPhase);
   const cue=cues.find(c=>Math.max(0,c.intro??c.step)===step);
   seekStudio(cue.start);
   if(!reduce.matches){manual=false;pinned=true;claim();schedule();}
   return;
  }
  const control=event.target.closest('[data-demo-phase]');if(control){clearTimeout(manualTimer);manualTimer=null;delete node.dataset.playbackPaused;clear();manual=true;pinned=false;claim();const next=Number(control.dataset.demoPhase);if(next===0){entryPlayed=false;delete node.dataset.studioArrived;}switchView(next<5?view:'team');enter(next,next!==finalPhase);if(next===1)progress=reply.length;if(industry==='ecommerce'&&next>=2&&next<=4)progress=1;if(next===5)progress=tags.length;if(next===6)progress=fieldLength;paint();schedule();if(!reduce.matches&&phase<finalPhase)manualTimer=setTimeout(()=>{pinned=true;start();},2000);return;}
  if(event.target.closest('[data-demo-replay]')){clear();pinned=true;start(true);return;}if(event.target.closest('[data-shopping-hover]')&&!event.target.closest('button,a,input,select,textarea,[role=button]')&&phase<finalPhase)togglePlayback();
 });
 document.addEventListener('brochure-demo-focus',event=>{focused=event.detail===node;schedule();});document.addEventListener('visibilitychange',schedule);
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible)clear();schedule();},{threshold:.2}).observe(node);
 new IntersectionObserver(([entry])=>{
  ready=entry.isIntersecting;
  if(ready&&phase===0&&!manual&&!reduce.matches&&!pinned){
   pinned=true;start();
  }
 },{rootMargin:'-80px 0px -96px 0px'}).observe(marker||stage);
 reduce.addEventListener('change',()=>{clear();if(reduce.matches)enter(finalPhase,false);schedule();});switchView(view);paint();buildTimeline();updateBar();
}

section.querySelectorAll('[data-br-live-demo]').forEach(createLiveDemo);

let step=0,paused=false,timer=null,visible=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function renderStep(i){step=i;section.querySelectorAll('[data-br-stage]').forEach((el,n)=>{el.setAttribute('aria-current',n===i?'step':'false');});}
let mission=0;
const routingSteps=Array(5);
let routeStep=0,routeVisible=false,routeTimer=null;
const transferFrames=[
 [['WhatsApp','Coordinador IA','Reconoce la intención','wa-in'],['Coordinador IA','Agente de ventas','Asigna al especialista','to-sales'],['Agente de ventas','Catálogo y stock','Consulta a tus sistemas','sales-system'],['Agente de ventas','Agente de reservas','Consulta entre especialistas','sales-booking'],['Agente de reservas','Agente de ventas','Devuelve el resultado','booking-sales']],
 [['Webchat','Coordinador IA','Reconoce la intención','web-in'],['Coordinador IA','Agente de reservas','Asigna al especialista','to-booking'],['Agente de reservas','Tu agenda','Consulta disponibilidad','booking-system'],['Agente de reservas','Agente de voz','Continúa por voz','to-voice'],['Agente de voz','Agente de reservas','Conserva el resultado','voice-booking']],
 [['Instagram','Coordinador IA','Reconoce la intención','ig-in'],['Coordinador IA','Agente de postventa','Asigna al especialista','to-support'],['Agente de postventa','Sistema de pedidos','Reúne antecedentes','support-system'],['Agente de postventa','Sofía · Postventa','Derivación a una persona','support-human'],['Agente de postventa','Sofía · Postventa','La persona toma el caso',null]]
];
function renderRouting(i){routeStep=i;const m=swarmMissions[mission],s=m.steps[i],board=section.querySelector('.br-swarm'),human=mission===2&&i>=3;board.dataset.phase=String(i);board.dataset.human=String(human);board.classList.toggle('br-swarm-voice-active',!!s.voice);section.querySelectorAll('[data-br-mission]').forEach((b,n)=>b.setAttribute('aria-pressed',String(n===mission)));section.querySelector('[data-br-mission-channel]').textContent=m.channel;section.querySelector('[data-br-mission-request]').textContent=m.request;section.querySelector('[data-br-routing-title]').textContent=s.title;section.querySelector('[data-br-routing-copy]').textContent=s.copy;section.querySelector('[data-br-routing-count]').textContent=`PASO 0${i+1} / 05`;section.querySelector('[data-br-swarm-owner]').textContent=s.owner;section.querySelector('[data-br-swarm-action]').textContent=s.action;section.querySelector('.br-voice-subtitle').hidden=!s.voice;
const[from,to,kind,edge]=transferFrames[mission][i];section.querySelector('[data-br-transfer-from]').textContent=from;section.querySelector('[data-br-transfer-to]').textContent=to;section.querySelector('[data-br-transfer-kind]').textContent=kind;
const path=edge?swarmPaths[edge]:null,endpoints={
 'wa-in':[475,110],'ig-in':[487,110],'web-in':[525,110],'to-sales':[225,300],'to-booking':[500,290],'to-support':[775,300],
 'sales-system':[850,190],'booking-system':[850,205],'support-system':[900,230],'sales-booking':[430,350],'booking-sales':[270,388],'to-voice':[205,200],'voice-booking':[450,310],'support-human':[800,545]
};
const point=edge?endpoints[edge]:[800,545],packet=section.querySelector('[data-br-swarm-case]'),canMove=!!path&&!paused&&!reduced.matches&&routeVisible;
packet.style.transform='';packet.setAttribute('transform',canMove?'translate(0 0)':`translate(${point[0]} ${point[1]})`);
packet.innerHTML=`<rect x="-64" y="-21" width="128" height="42" rx="12"/><circle cx="-45" cy="-6" r="3"/><text text-anchor="middle" x="6" y="-3" data-br-swarm-case-label>Caso A0${mission+1}</text><text text-anchor="middle" y="12" class="br-case-state">${human?(i===4?'LO TIENE SOFÍA':'IA → HUMANO'):'CONTEXTO + HISTORIAL'}</text>${canMove?`<animateMotion dur="2.1s" begin="indefinite" fill="freeze" path="${path}"/>`:''}`;
if(canMove)packet.querySelector('animateMotion')?.beginElement?.();
section.querySelectorAll('[data-swarm-node]').forEach(el=>el.classList.toggle('br-swarm-active',s.nodes.includes(el.dataset.swarmNode)));section.querySelectorAll('[data-swarm-edge]').forEach(el=>el.classList.toggle('br-swarm-active',s.edges.includes(el.dataset.swarmEdge)));section.querySelectorAll('[data-swarm-source]').forEach(el=>el.classList.toggle('br-swarm-active',el.dataset.swarmSource===m.source));section.querySelector('[data-br-route-next]').disabled=i===4;section.querySelector('[data-br-route-prev]').disabled=i===0;section.querySelector('[data-swarm-node="dept-support"] [data-human-status]').textContent=human?(i===4?'ATIENDE SOFÍA':'RECIBE DE LA IA'):'EQUIPO HUMANO';}
let deliveryStep=0,deliveryVisible=false,deliveryTimer=null;
function renderDelivery(i){deliveryStep=i;const p=implementation[i];section.querySelectorAll('[data-br-delivery]').forEach((button,n)=>{button.setAttribute('aria-pressed',String(n===i));button.classList.toggle('br-delivery-done',n<i);});section.querySelectorAll('[data-br-milestone]').forEach((el,n)=>{el.classList.toggle('br-milestone-done',n<i);el.classList.toggle('br-milestone-now',n===i);});section.querySelector('#br-delivery-copy').innerHTML=`<span class="br-product">0${i+1} / ${p.label}</span><h3>${p.title}</h3><p>${p.copy}</p><dl><div><dt>Adereso se encarga</dt><dd>${p.adereso}</dd></div><div><dt>Tu equipo aporta</dt><dd>${p.client}</dd></div></dl>`;section.querySelector('#br-delivery-screen').innerHTML=`<div class="br-portal-screen-title"><span>LO VES EN TU PORTAL</span><h4>${p.portal}</h4></div><div class="br-portal-checklist">${p.items.map((item,n)=>`<div style="--br-item:${n}"><span>${i===2?'↗':'✓'}</span><p>${item}</p><small>${i===2?['En revisión','Ajustado','Por validar'][n]:'En esta etapa'}</small></div>`).join('')}</div><div class="br-portal-note">${icon('inbox')}<p>${p.note}</p></div>`;section.querySelector('[data-br-delivery-next]').textContent=i===4?'Repetir recorrido ↻':'Siguiente etapa →';}
function schedule(){clearInterval(timer);clearInterval(routeTimer);clearInterval(deliveryTimer);timer=null;routeTimer=null;deliveryTimer=null;section.classList.toggle('br-paused',paused||!document.body.classList.contains('v-brochure')||document.hidden||reduced.matches);const svg=section.querySelector('.br-swarm-svg'),stop=paused||!routeVisible||document.hidden||reduced.matches||!document.body.classList.contains('v-brochure');section.querySelector('.br-swarm').classList.toggle('br-swarm-paused',stop);if(stop)svg.pauseAnimations?.();else svg.unpauseAnimations?.();if(deliveryVisible&&!paused&&!document.hidden&&!reduced.matches)deliveryTimer=setInterval(()=>renderDelivery((deliveryStep+1)%implementation.length),8500);if(routeVisible&&!paused&&!document.hidden&&!reduced.matches)routeTimer=setInterval(()=>{if(routeStep===4)mission=(mission+1)%swarmMissions.length;renderRouting((routeStep+1)%5);},5600);}
const pdfButton=section.querySelector('[data-br-pdf]'),pdfStatus=document.createElement('div');pdfStatus.className='br-pdf-status';pdfStatus.setAttribute('role','status');pdfStatus.hidden=true;section.append(pdfStatus);
pdfButton.addEventListener('click',async()=>{
 if(pdfButton.disabled)return;pdfButton.disabled=true;pdfButton.setAttribute('aria-busy','true');pdfStatus.hidden=false;pdfStatus.textContent='Preparando tu brochure…';
 try{
  if(!window.createBrochurePdf){pdfLoader??=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=pdfScriptUrl;script.onload=resolve;script.onerror=()=>{script.remove();pdfLoader=null;reject(Error('renderer unavailable'));};document.head.append(script);});await pdfLoader;}
  const blob=await window.createBrochurePdf(section,(page,total)=>pdfStatus.textContent='Preparando PDF · Página '+page+' de '+total);
  const url=URL.createObjectURL(blob),download=document.createElement('a');download.href=url;download.download='Adereso-Brochure.pdf';document.body.append(download);download.click();download.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);pdfStatus.textContent='Tu PDF está listo.';setTimeout(()=>pdfStatus.hidden=true,6000);
 }catch(error){pdfStatus.textContent='No pudimos preparar el PDF. Vuelve a intentarlo.';console.error('Brochure PDF preparation failed',error);}
 finally{pdfButton.disabled=false;pdfButton.removeAttribute('aria-busy');}
});
section.addEventListener('click',e=>{const b=e.target.closest('[data-br-stage]');if(b)renderStep(+b.dataset.brStage);const m=e.target.closest('[data-br-mission]');if(m){mission=+m.dataset.brMission;renderRouting(0);schedule();}const delivery=e.target.closest('[data-br-delivery]');if(delivery){renderDelivery(+delivery.dataset.brDelivery);schedule();}if(e.target.closest('[data-br-delivery-next]')){renderDelivery((deliveryStep+1)%implementation.length);schedule();}if(e.target.closest('[data-br-route-next]')){renderRouting(Math.min(4,routeStep+1));schedule();}if(e.target.closest('[data-br-route-prev]')){renderRouting(Math.max(0,routeStep-1));schedule();}if(e.target.closest('[data-br-route-replay]')){renderRouting(0);schedule();}if(e.target.closest('[data-br-share]'))window.openBrochureShare?.();if(e.target.closest('[data-br-activity]'))window.openBrochureShare?.('history');if(e.target.closest('[data-br-pricing]')&&!publicView){e.preventDefault();goView('pricing');}});
// Autoplay runs only while the platform explanation itself is in view.
const deliveryObserver=new IntersectionObserver(entries=>{deliveryVisible=entries[0].isIntersecting&&document.body.classList.contains('v-brochure');schedule();},{threshold:.3});deliveryObserver.observe(section.querySelector('.br-delivery-layout'));
section.querySelector('.br-agent-deepdive').addEventListener('toggle',()=>{if(!section.querySelector('.br-agent-deepdive').open)routeVisible=false;schedule();});
const routeObserver=new IntersectionObserver(entries=>{routeVisible=entries[0].isIntersecting&&document.body.classList.contains('v-brochure');schedule();},{threshold:.35});routeObserver.observe(section.querySelector('.br-routing'));
const stageObserver=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting)renderStep(Number(entry.target.id.replace('br-journey-','')));},{root:section,rootMargin:'-20% 0px -40% 0px',threshold:0});section.querySelectorAll('.br-journey-panel').forEach(el=>stageObserver.observe(el));
// Reveal each evidence bar once, when its row actually enters the brochure viewport.
const needsObserver=new IntersectionObserver(entries=>{for(const entry of entries){if(!entry.isIntersecting)continue;entry.target.classList.add('br-need-filled');needsObserver.unobserve(entry.target);}},{root:section,threshold:.45});
section.querySelectorAll('.br-needs-list article').forEach(row=>{row.classList.add('br-need-pending');needsObserver.observe(row);});
const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('br-seen');reveal.unobserve(e.target);}}),{threshold:.12});section.querySelectorAll('.br-reveal').forEach(el=>reveal.observe(el));
new MutationObserver(()=>{if(!document.body.classList.contains('v-brochure')){visible=false;routeVisible=false;deliveryVisible=false;}schedule();}).observe(document.body,{attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',schedule);reduced.addEventListener('change',schedule);
renderStep(0);renderRouting(0);renderDelivery(0);schedule();
})();
