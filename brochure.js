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
 {name:'Datos',label:'Información inicial',title:'Cuéntanos cómo atiendes.',copy:'¿Quién lidera el proyecto? ¿Qué consultas debería resolver el agente IA? Comparte ejemplos y las políticas que debe seguir.',portal:'Datos de tu negocio',action:'Elegir horario'},
 {name:'Kick-off',label:'Reunión de inicio',title:'Elige cuándo empezamos.',copy:'En 45 minutos definimos con tu equipo qué vamos a implementar, quién valida las respuestas y cómo mediremos el resultado.',portal:'Agenda tu kick-off',action:'Ver cronograma'},
 {name:'Plan',label:'Implementación',title:'Sigue el avance semana a semana.',copy:'Ya conectamos la tienda. Ahora tu equipo revisa con nosotros cómo responde el agente antes de abrir el piloto.',portal:'Plan de implementación',action:'Ver marcha blanca'},
 {name:'Piloto',label:'Marcha blanca',title:'¿Dónde necesita ayuda el agente?',copy:'Revisamos conversaciones del piloto y contrastamos las respuestas con tus reglas de negocio. Cada hallazgo se convierte en una prueba.',portal:'Auditoría de negocio del agente IA',action:'Ver escenarios de QA'},
 {name:'QA',label:'Pruebas por escenario',title:'Comprueba cada ajuste.',copy:'Elige un escenario generado a partir de la auditoría. Compara la respuesta del agente con la regla acordada y revisa qué queda por corregir.',portal:'Escenarios de QA generados',action:'Repetir recorrido'}
];
const portalCases=[
 ['Cambio de retiro','¿Puedo retirar el domingo?','Derivar a Logística con el número de pedido.','Te paso con Sofía de Logística. Ya le compartí tu pedido #1087.','Aprobado tras el ajuste'],
 ['Pedido en camino','¿Dónde está mi pedido #1087?','Consultar el despacho antes de responder.','Tu pedido salió a reparto. Llega hoy entre las 14 y las 17 h.','Aprobado'],
 ['Sin stock','¿Tienen la Aura Mini?','Si está agotada, ofrecer una alternativa disponible.','La Aura Mini está agotada.','Por ajustar · Falta ofrecer una alternativa']
];
function portalScreen(step,slot=0,scenario=0){
 const slots=['09:30','11:00','15:30'];
 const [name,request,rule,reply,result]=portalCases[scenario];
 const screens=[
  `<dl class="pc-info">${[['Empresa','Casa Aura'],['Responsable','Camila Rojas · Operaciones'],['Canal','WhatsApp'],['Objetivo','Consultar pedidos y gestionar retiros']].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
   <div class="pc-note">✓ &nbsp; Política de retiros.pdf · Archivo recibido</div>`,
  `<div class="pc-date"><strong>12</strong><div>Abril · lunes<small>Videollamada · 45 min · Hora de Chile</small></div></div>
   <div class="pc-choices" role="group" aria-label="Hora del kick-off">${slots.map((s,i)=>`<button type="button" data-pc-slot="${i}" aria-pressed="${slot===i}">${s}</button>`).join('')}</div>
   <div class="pc-note" role="status">✓ &nbsp; Kick-off agendado a las ${slots[slot]}<small>Casa Aura y Adereso · Reserva simulada</small></div>`,
  `<div class="pc-gantt"><span>Actividad</span>${[1,2,3,4].map(n=>`<span>S${n}</span>`).join('')}
   ${[['Kick-off',1,1],['Conectar tienda',1,2],['Configurar IA',2,2],['Pruebas',3,1],['Marcha blanca',4,1]].map(([task,start,duration],i)=>`<span>${task}</span><div><i class="${i<2?'pc-ok':i<4?'pc-now':''}" style="grid-column:${start}/span ${duration}" aria-label="Semana ${start}${duration>1?' a '+(start+duration-1):''}"></i></div>`).join('')}</div>
   <div class="pc-legend"><span>Listo</span><span>En curso</span><span>Pendiente</span></div>
   <div class="pc-note">Semana 3 de 4 · Validar las reglas de retiro.</div>`,
  `<div class="pc-stats"><div><strong>120</strong>Tickets únicos</div><div><strong>90</strong>Resueltos por IA</div><div><strong>30</strong>Derivados</div></div>
   <div class="pc-audit">Motivos de contacto · 120 tickets revisados${[['Pedidos',60],['Productos',36],['Retiros',24]].map(([label,n])=>`<div>${label}<meter min="0" max="120" value="${n}"></meter><b>${n}</b></div>`).join('')}</div>
   <div class="pc-note">En 3 de 24 retiros, la IA ofreció el domingo con la tienda cerrada. Proponemos derivar esos casos a Logística.</div>`,
  `<div class="pc-choices" role="group" aria-label="Escenarios simulados">${portalCases.map(([title],i)=>`<button type="button" data-pc-case="${i}" aria-pressed="${scenario===i}">${title}</button>`).join('')}</div>
   <div class="pc-case" aria-label="${name}"><small>Cliente · WhatsApp</small>«${request}»<small>Regla de negocio</small>${rule}<small>Respuesta de la IA</small>«${reply}»</div>
   <div role="status" class="pc-note ${scenario===2?'pc-warn':''}">${scenario===2?'!':'✓'} &nbsp; ${result}</div>`
 ];
 return `<div class="br-portal-screen-title"><span>${['FORMULARIO · EJEMPLO','HORARIOS DISPONIBLES','CRONOGRAMA · SEMANAS','SEMANA 4 · WHATSAPP','SIMULACIÓN · 2 DE 3 APROBADOS'][step]}</span><h4>${implementation[step].portal}</h4></div><div class="pc-body">${screens[step]}</div>`;
}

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
 {id:'ecommerce',name:'Ecommerce',icon:'industryRetail',summary:'Convertir y recuperar carritos.',simulator:true,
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
   show('Caso de negocio · '+item.name,'Simulador de ventas',`<iframe title="Simulador ${item.name}" allow="clipboard-write" src="/hub-content/case-hub.html?present=1&case=${item.id}"></iframe>`,null,'simulator');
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
function studioChapters(industry,playbackRate=1){
 const chapters=industry==='ecommerce'?[[0,'Agente IA'],[1,'Venta'],[5,'Checkout'],[7,'Postventa'],[8,'Derivación']]:
  industry==='assisted'?[[0,'Agente IA'],[3,'Productos'],[5,'Datos'],[7,'Entrega'],[8,'Cotización'],[9,'Derivación']]:
  industry==='hr'?[[0,'Agente IA'],[1,'Postulación'],[3,'Experiencia'],[5,'Datos'],[6,'CV'],[8,'Derivación']]:
  [[0,'Agente IA'],[1,'Consulta'],[3,industry==='auto'?'Modelos':'Evaluación'],[5,industry==='auto'?'Test drive':'Reserva'],[9,'Asistencia']];
 return chapters.map(([step,label])=>`<button type="button" data-studio-chapter data-demo-phase="${step}">${label}</button>`).join('')+`<button type="button" class="br-playback-speed" data-demo-speed aria-label="Velocidad de reproducción: ${playbackRate}×. Cambiar velocidad" title="Cambiar velocidad (1×, 1.5×, 2×)">${playbackRate}×</button>`;
}
const coffeeCards=[['Compacta','Aura Mini','Depósito de 600 ml','$49.990'],['Recomendada','Aura Pro','Depósito de 1 litro','$84.990']];
const studioIndustries={
 ecommerce:{
  name:'Ecommerce',executive:'Sofía · Logística',service:'Venta y postventa',intro:'Dos casos de ecommerce. Juan elige una cafetera y Martín consulta su pedido.',
  labels:['Agente IA','Consulta','Preferencias','Recomendación','Seguimiento','Carrito','Checkout','Postventa','Ejecutivo','Reasignar','Entrega'],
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
const productArt=(key,i)=>key==='auto'?`<svg viewBox="0 0 220 110" aria-hidden="true"><ellipse cx="110" cy="93" rx="96" ry="5" fill="#15262933"/><path d="${i?'M16 74L22 47L55 33H130L163 54L198 60L206 79L196 85H14Z':'M18 82V61L49 54Q95 12 155 54L193 63L202 82Z'}" fill="${i?'#536978':'#b38761'}"/><path d="${i?'M34 52L59 37H95V53ZM100 37H128L153 54H100Z':'M58 54Q74 39 97 39V54ZM102 39Q126 39 146 54H102Z'}" fill="#25363d"/><path d="M23 62H36M184 67H199M76 77H142" stroke="#faf5dc" stroke-width="3"/>${[51,165].map(x=>`<circle cx="${x}" cy="81" r="16" fill="#20262b"/><circle cx="${x}" cy="81" r="9" fill="#c1c9c6"/><circle cx="${x}" cy="81" r="4" fill="#657377"/>`).join('')}</svg>`:`<svg viewBox="0 0 180 120" aria-hidden="true"><ellipse cx="90" cy="110" rx="49" ry="5" fill="#0003"/><path d="M62 18h50l12 16v68H50V34z" fill="${i?'#7d8582':'#c0c4b5'}"/><rect x="55" y="34" width="64" height="61" rx="6" fill="#222923"/><rect x="60" y="39" width="54" height="18" rx="4" fill="#414c42"/><circle cx="105" cy="48" r="3" fill="#dbd8a4"/><path d="M81 57h12v13H81z" fill="#afb7a7"/><path d="M75 78h27v20H75zM102 81q15-2 11 10h-11" fill="#e9e7d7"/><rect x="50" y="102" width="74" height="5" rx="2" fill="#77836f"/></svg>`;
function shoppingMessages(key='ecommerce'){
 const s=studioIndustries[key];
 // The second ecommerce ticket has its own message history.
 const visibleFrom=n=>studioFrom(n,key==='ecommerce'&&n<7?6:10);
 const bubble=(n,client,body,time,attrs='',sender='Agente IA')=>`<div class="br-shopping-message br-shopping-${client?'customer':'ai'}" data-demo-show="${visibleFrom(n)}" data-shopping-turn="${n}" ${attrs}>${body}<small>${client?(key==='ecommerce'&&n>=7?'Martín':s.person||'Juan'):sender} · ${time}</small></div>`;
 const user=(n,text,time)=>bubble(n,true,text,time);
 const ai=(n,text,time,attrs)=>bubble(n,false,text,time,attrs);
 const card=(n,label,title,detail,action)=>`<div class="br-studio-receipt" data-demo-show="${visibleFrom(n)}" data-shopping-turn="${n}"><small>${label}</small><strong>${title}</strong><span>${detail}</span><b>${action}</b></div>`;
 const later=(n,label)=>`<div class="br-shopping-timejump" data-demo-show="${visibleFrom(n)}">${label}</div>`;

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
  ai(3,'Para seis cafés al día, te recomiendo la Aura Pro. Te dejo los dos modelos para que compares.','10:33');
 if(s.cards){
  html+=`<div class="br-shopping-carousel" data-demo-show="${visibleFrom(3)}" data-shopping-turn="3"><div class="br-shopping-products">${s.cards.map(([tag,name,desc,value],i)=>`<article><div class="br-shopping-product-art">${productArt(key,i)}<small>${tag}</small></div><b>${name}</b><span>${desc}</span><strong>${value}</strong></article>`).join('')}</div><small>Catálogo de ejemplo</small></div>`;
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
  ai(4,'<span class="br-followup-label"><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2"/></svg>Seguimiento de la IA · 10 min después</span>'+
   'Juan, para esos seis cafés diarios, la Aura Pro te ahorra recargas. Su depósito tiene 400 ml más que el de la Mini. ¿Te preparo el carrito con la Pro?','10:43','data-sale-followup')+
  user(5,'Quiero una Aura Pro. ¿Cómo pago?','10:44')+
  card(5,'Carrito creado · 1 producto','Cafetera Aura Pro × 1','Retiro en tienda · Sin costo','Total $84.990')+
  ai(6,'Listo, Juan. Te dejo el enlace para pagar tu Aura Pro.'+
   '<span class="br-checkout-link"><b>Ir al checkout ↗</b><span>tienda.example/checkout/aura-pro</span></span>','10:44')+
  user(7,'Hola, ¿cómo va mi pedido #1087?','11:10')+
  '<div class="br-studio-tool" data-demo-show="7" data-order-lookup><b data-studio-query-pending>Consultando el pedido #1087…</b><b data-studio-query-result>Pedido encontrado</b></div>'+
  ai(7,'Martín, tu pedido #1087 está en preparación. Podrás retirarlo el sábado en tienda.','11:11','data-studio-query-result')+
  user(8,'Quiero hablar con un ejecutivo para cambiar el día.','11:12')+
  ai(8,'Claro, Martín. Te paso con Sofía de Logística y le envío los datos del pedido.','11:12')+
  '<div class="br-shopping-handoff-note" data-demo-show="9,10" data-shopping-turn="9">✓ Sofía · Logística<br><small>Pedido #1087 · Cambio de fecha de retiro</small></div>'+
  bubble(10,false,'Hola, Martín. Soy Sofía de Logística. ¿Te acomoda retirar tu pedido #1087 el lunes en vez del sábado?','11:13','data-executive-reply','Sofía · Logística');
 return html+user(5,s.request,'10:34')+
  ai(6,'Tengo estas horas disponibles para el viernes. ¿Cuál prefieres?','10:34')+
  card(6,'Agenda conectada',s.place,'Viernes · Horas disponibles',s.time+'　 ·　 '+s.alternative)+
  user(7,'A las '+s.time+', por favor. ¿Me puedes recordar el día anterior?','10:35')+
  card(8,'✓ Reserva confirmada',s.booking,s.place+' · Viernes a las '+s.time,'Recordatorio programado')+
  later(9,'JUEVES · UN DÍA ANTES')+
  ai(9,'Hola, Juan. Te recuerdo '+s.reminder+' mañana a las '+s.time+' en '+s.place+'. ¿Confirmas tu asistencia?','09:00')+
  user(10,'Sí, ahí estaré. ¡Gracias!','09:03')+ai(10,'¡Perfecto! Tu asistencia quedó confirmada.','09:03');
}
function experienceMarkup(){
 const months=['Ene','Feb','Mar','Abr','May','Jun'];
 const metrics=[
  {id:'CSAT',label:'Satisfacción',color:'#ffda70',values:[84,86,85,89,88,92],question:'¿Cómo calificarías la atención que recibiste?',options:['Muy mala','Mala','Regular','Buena','Excelente']},
  {id:'CES',label:'Facilidad para resolver',color:'#8cc9ff',values:[3.6,3.9,3.8,4.1,4.3,4.2],question:'¿Qué tan fácil fue resolver tu solicitud?',options:['Muy difícil','Difícil','Regular','Fácil','Muy fácil']},
  {id:'FCR',label:'Resolución al primer contacto',color:'#75dfbd',values:[69,72,71,76,79,82],question:'¿Resolvimos tu solicitud en el primer contacto?',options:['Sí','No']}
 ];
 function trend({id,label,color,values}){
  const score=id==='CES',format=n=>n.toFixed(score?1:0).replace('.',',');
  const delta=values[5]-values[4],min=Math.min(...values),range=Math.max(...values)-min;
  const points=values.map((v,i)=>[6+i*39,47-39*(v-min)/range]);
  const path='M'+points.map(pair=>pair.join(' ')).join(' L');
  return `<div class="xp-metric" style="--accent:${color}">
   <div><b>${id}</b><small>${label}</small>
   <strong>${format(values[5])}${score?'<small>/5</small>':'%'}</strong>
   <span class="xp-change">${delta>0?'↑ +':'↓ '}${format(delta)} ${score?'pts':'pp'}</span></div>
   <div class="xp-chart"><svg viewBox="0 0 207 56" role="img" aria-label="${months.map((m,i)=>m+' '+format(values[i])+(score?' de 5':'%')).join(', ')}">
    <defs><linearGradient id="xp-${id}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".26"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
    <path d="M6 8H201M6 28H201M6 48H201" stroke="#ffffff18" stroke-dasharray="3 3"/>
    <path d="${path} V56 H6 Z" fill="url(#xp-${id})"/>
    <path d="${path}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
    ${points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i===5?4:2.5}" fill="currentColor"><title>${months[i]} · ${format(values[i])}${score?'/5':'%'}</title></circle>`).join('')}
   </svg><div>${months.map(m=>`<span>${m}</span>`).join('')}</div></div>
  </div>`;
 }
 return `<article class="br-journey-panel br-desk-reference" id="br-journey-4">
  <div class="br-journey-explain"><span class="br-chapter-number">04</span><span class="br-product">ADERESO EXPERIENCE · SATISFACCIÓN</span>
   <h3>Pregunta por WhatsApp.<br><em>Descubre qué mejorar.</em></h3>
   ${exploreProduct('Experience','chart','Encuestas, comentarios y resultados')}</div>
  <div class="br-live-demo xp-demo" data-br-live-demo="experience">
   <div class="xp-preview"><div class="eg-chat">
    <header><i>${channelIcon('whatsapp')}</i><span><b>Casa Aura</b><small>Cuenta de empresa</small></span></header>
    <div class="xp-chat"><div class="eg-message"><div class="eg-copy">Juan, ya cambiamos la fecha de retiro de tu pedido. ¿Nos cuentas cómo te atendimos?<time>11:14</time></div>
     <button type="button" data-xp-open>▤ &nbsp; Evaluar atención</button></div></div>
    <div class="xp-sheet"><div class="xp-head"><button type="button" data-xp-back aria-label="Pregunta anterior">‹</button>Tu experiencia<span data-xp-count>1 / 3</span></div>
     <div class="xp-track">${metrics.map(({id,question,options},i)=>`<div class="xp-slide" ${i?'inert':''}>
      <b>${question}</b><div role="group" aria-label="${question}" class="xp-options xp-${id}">
       ${options.map((label,j)=>`<button type="button" aria-pressed="false" aria-label="${label}" data-xp-value="${j}">${i===0?'★':i===1?j+1:label}</button>`).join('')}
      </div><small>${i===2?'':options[0]+'<span>'+options[4]+'</span>'}</small>
     </div>`).join('')}</div>
     <button type="button" data-xp-next disabled>Continuar</button>
     <div class="xp-done" hidden role="status"><i>✓</i><b>¡Gracias, Juan!</b><span>Recibimos tus respuestas.</span><button type="button" data-xp-reset>Volver a empezar</button></div>
    </div>
   </div><div class="eg-player"><button type="button" data-xp-play aria-label="Pausar encuesta">Ⅱ</button> WhatsApp Flow</div></div>
   <div class="xp-dashboard"><header><b><span class="br-app-symbol">a</span> Experience</b><small>Enero – Junio</small></header>
    <div class="xp-sub">Resultados de junio <span>Variación vs. mayo</span></div>
    ${metrics.map(trend).join('')}
   </div>
  </div><small class="eg-foot">Simulación con datos ficticios · CSAT y FCR en porcentaje, variación en puntos porcentuales (pp). CES de 1 a 5, donde 5 es muy fácil.</small>
 </article>`;
}
function engageMarkup(){
 const cases=[
  {name:'Recuperación de carrito',when:'1 hora sin completar la compra',brand:'Casa Aura',time:'10:30',symbol:'M2 3h3l3 13h11l3-9H6M9 20h.01M18 20h.01',art:productArt('ecommerce',1),tone:'#e2c9a4',
   title:'Tu Aura Pro sigue en el carrito',body:'Juan, guardamos tu cafetera de 1 litro. Puedes retomar la compra donde la dejaste.',actions:[['Retomar compra','Carrito de Juan · Aura Pro · $84.990'],['Tengo una duda','¿En qué te puedo ayudar con la Aura Pro?']]},
  {name:'Seguimiento de pedido',when:'Al salir a reparto',brand:'Casa Aura',time:'09:15',symbol:'M2 5h12v12H8m-4 0H2V5m12 4h4l4 5v3h-2m-6 0h2M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
   title:'Tu pedido va en camino',body:'Martín, tu pedido #1087 salió a reparto. Hoy llegará entre las 14:00 y las 17:00.',actions:[['Seguir mi pedido','Pedido #1087 · En reparto desde las 09:15.'],['Hablar con logística','Sofía de Logística recibe tu consulta sobre el pedido #1087.']]},
  {name:'Promoción de producto',when:'Al iniciar la oferta',brand:'Casa Aura',time:'12:00',symbol:'M3 3h10l9 9-10 10-9-9ZM8 8h.1',
   art:productArt('ecommerce',0),tone:'#b7d6c8',title:'20% de descuento en la Aura Mini',body:'Paula, hoy la Aura Mini está a $39.992. Antes $49.990. Oferta válida hasta medianoche.',actions:[['Ver la oferta','Aura Mini · 600 ml · Precio con descuento $39.992'],['Dejar de recibir ofertas','Listo, Paula. Desactivamos las promociones en este ejemplo.']]},
  {name:'Recordatorio de cita',when:'24 horas antes de la cita',brand:'Clínica Los Andes',time:'16:00',symbol:'M4 5h16v16H4ZM8 3v4m8-4v4M4 10h16m-11 5 2 2 4-4',
   title:'Tu cita es mañana',body:'Hola, Camila. Te esperamos a las 16:00 en nuestra sede de Las Condes para tu evaluación. ¿Nos confirmas tu asistencia?',actions:[['Confirmar cita','¡Gracias, Camila! Tu cita quedó confirmada.'],['Reagendar','Tenemos cupos el jueves a las 10:00 y a las 15:30. ¿Cuál prefieres?']]},
  {name:'Recordatorio de test drive',when:'2 horas antes de la prueba',brand:'Ruta Motor',time:'09:00',symbol:'M3 11l3-6h12l3 6v8h-2v-2H5v2H3ZM3 11h18m-15 3h1m10 0h1',art:productArt('auto',1),tone:'#b5c9dd',
   title:'¿Listo para probar el Sierra?',body:'Diego, tu test drive es hoy a las 11:00 en Ruta Motor Providencia. Recuerda traer tu licencia de conducir.',actions:[['Confirmar asistencia','¡Te esperamos a las 11:00, Diego!'],['Ver ubicación','Ruta Motor · Av. Providencia 1200, Santiago.']]}
 ];
 const glyph=c=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${c.symbol}"/></svg>`;
 return `<article class="br-journey-panel br-desk-reference br-engage" id="br-journey-3">
 <div class="br-journey-explain"><span class="br-chapter-number">03</span><span class="br-product">ADERESO ENGAGE · CONTACTO PROACTIVO</span>
 <h3>Elige cuándo escribir.<br><em>Engage envía el mensaje.</em></h3>
 ${exploreProduct('Engage','send','Audiencias, envíos y respuestas')}</div>
 <div class="br-live-demo eg-demo" data-br-live-demo="followup" data-demo-step="0">
  <div class="eg-events"><div class="eg-label">01 · Elige un evento</div>
   ${cases.map((c,i)=>`<button type="button" data-demo-phase="${i}" aria-pressed="${!i}">${glyph(c)}<span><b>${c.name}</b><small>${c.when}</small></span></button>`).join('')}
  </div>
  <div class="eg-route"><div class="eg-label">02 · Canal</div><div class="eg-channels">
   <span>${channelIcon('whatsapp')}WhatsApp</span><span>${channelIcon('email')}Correo</span>
  </div></div>
  <div class="eg-output"><div class="eg-label">03 · Vista previa de WhatsApp</div>
   <div class="eg-deck">${cases.map((c,i)=>`<section class="eg-chat" aria-label="${c.name}" ${i?'hidden':''}>
    <header><i>${glyph(c)}</i><span><b>${c.brand}</b><small>Cuenta de empresa</small></span>${channelIcon('whatsapp')}</header>
    <div class="eg-thread"><span class="eg-day">HOY</span>
     <div class="eg-message">${c.art?`<div class="eg-media" style="--tone:${c.tone}">${c.art}</div>`:''}
      <div class="eg-copy"><b>${c.title}</b>${c.body}<time>${c.time}</time></div>
      ${c.actions.map(([label,result])=>`<button type="button" data-eg-response="${result}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5 3 12l7 7v-5c5 0 8 1 11 5-1-7-4-10-11-10Z" fill="currentColor"/></svg>${label}</button>`).join('')}
     </div>
     <div class="eg-answer" role="status" hidden><span></span><span></span></div>
    </div></section>`).join('')}
   </div>
   <div class="eg-player"><button type="button" data-eg-prev aria-label="Plantilla anterior">‹</button><button type="button" data-demo-replay aria-label="Pausar">Ⅱ</button><span data-eg-count>1 / ${cases.length}</span><button type="button" data-eg-next aria-label="Plantilla siguiente">›</button></div>
  </div>
 </div><small class="eg-foot">Ejemplos simulados · Solo para contactos con autorización. En WhatsApp se aplican las reglas de Meta.</small></article>`;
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
const integrationMark=(()=>{
 // Row order in studio-integrations.webp. Product icons from brand sites,
 // Iconify Logos and Simple Icons (Magento and Dynamics 365).
 const brands=[
  ['shopify', 'magento', 'woocommerce', 'jumpseller', 'vtex', 'tiendanube', 'wix', 'yotpo'],
  ['smile', 'reversso', 'bsale', 'hubspot', 'salesforce', 'zoho', 'dynamics365', 'kommo'],
  ['pipedrive', 'activecampaign', 'odoo', 'rdstation', 'calendly', 'reservo', 'googlecalendar', 'microsoftoutlook'],
  ['agendapro', 'stripe', 'mercadopago', 'webpay', 'forpay', 'correos', 'enviame', 'simpliroute'],
  ['dispatchtrack', 'shipit', '99minutos', 'drivin', 'chilexpress', 'shippify', 'siigo', 'alegra'],
  ['defontana', 'docusign', 'notion', 'dropbox', 'dropboxsign', 'postgresql', 'googlesheets', 'airtable'],
  ['microsoftexcel', 'googlemaps', 'slack', 'microsoftteams', 'n8n', 'make', 'zapier', 'googledrive'],
 ].flat();
 const lines={
  calendar:'M4 5h16v16H4z M8 3v4m8-4v4M4 10h16M9 15l2 2 4-4',
  api:'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  file:'M5 3h9l5 5v13H5z M14 3v6h5M9 13h6m-6 4h4',
  web:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M2 12h20M12 2Q4 12 12 22Q20 12 12 2',
  text:'M4 5h16v3M12 5v14m-4 0h8'
 };
 return key=>{
  const index=brands.indexOf(key);
  if(index>=0)return `<i class="br-sd-mark br-sd-brand" aria-hidden="true" data-brand="${key}" style="background-position:${index%8*100/7}% ${Math.floor(index/8)*100/6}%"></i>`;
  return `<i class="br-sd-mark" aria-hidden="true"><svg viewBox="0 0 24 24" width="21" height="21"><path fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" d="${lines[key]}"/></svg></i>`;
 };
})();
function studioDetailsMarkup(){
 const sources=[
  ['file','Archivos','Sube documentos PDF, Word o Excel.','¿Cuándo puedo retirar mi compra?','Puedes retirarla de lunes a sábado.','Política de retiro.pdf'],
  ['googledrive','Google Drive','Selecciona archivos o carpetas y sincroniza los cambios.','¿Qué incluye la cafetera?','La caja incluye la cafetera y un paquete de diez cápsulas.','Ficha de la Aura Pro · Google Drive'],
  ['web','Página web','Agrega la URL de una página de tu sitio.','¿Cómo solicito un cambio?','Entra a Mis pedidos, elige tu compra y selecciona Solicitar cambio.','Preguntas frecuentes · Sitio web'],
  ['text','Texto plano','Escribe o pega instrucciones directamente en Studio.','¿Qué llevo para retirar mi pedido?','Trae tu documento de identidad y el número de pedido.','Requisitos de retiro · Texto plano']
 ];
 const catalog=[
  ['Comercio electrónico',[
   ['Shopify','shopify','Recomienda productos, consulta pedidos y envía el enlace de pago.'],
   ['Magento','magento','Consulta catálogos de uno o varios sitios de Adobe Commerce o Magento.'],
   ['WooCommerce','woocommerce','Busca productos, consulta pedidos y guía al cliente al checkout.'],
   ['Jumpseller','jumpseller','Sincroniza el catálogo y revisa pedidos.'],
   ['VTEX','vtex','Consulta el catálogo y ejecuta las operaciones autorizadas por la tienda.'],
   ['Tiendanube','tiendanube','Consulta productos y stock y genera enlaces de compra.'],
   ['Wix Stores','wix','Busca productos, compara variantes y prepara enlaces de compra.'],
   ['Yotpo','yotpo','Consulta la valoración y resume las reseñas públicas de un producto.'],
   ['Smile.io','smile','Explica los premios y consulta el saldo con el número de socio y el correo.'],
   ['Reversso','reversso','Gestiona cambios y devoluciones y comparte el enlace de seguimiento.'],
   ['Bsale','bsale','Consulta stock por sucursal y busca boletas electrónicas con el correo de compra.']
  ]],
  ['CRM',[
   ['HubSpot','hubspot','Consulta contactos y tickets durante la conversación.'],
   ['Salesforce','salesforce','Consulta, crea y edita registros con los permisos del CRM.'],
   ['Zoho CRM','zoho','Gestiona contactos e interesados, crea negocios y agenda tareas.'],
   ['Dynamics 365','dynamics365','Gestiona contactos, interesados, oportunidades y tareas de seguimiento.'],
   ['Kommo','kommo','Consulta productos y contactos, crea negocios y programa tareas.'],
   ['Pipedrive','pipedrive','Gestiona contactos y oportunidades, cambia etapas y agenda tareas.'],
   ['ActiveCampaign','activecampaign','Actualiza contactos, añade notas y aplica etiquetas autorizadas.'],
   ['Odoo','odoo','Gestiona contactos y oportunidades, actualiza etapas y consulta inventario.'],
   ['RD Station Marketing','rdstation','Registra conversiones y solicitudes de llamada con consentimiento.']
  ]],
  ['Agendamiento',[
   ['Calendly','calendly','Consulta horarios disponibles y crea reservas.'],
   ['Reservo','reservo','Busca horarios, crea citas y gestiona su estado.'],
   ['Google Calendar','googlecalendar','Consulta disponibilidad, busca, crea, reagenda y cancela reservas.'],
   ['Outlook Calendar','microsoftoutlook','Busca horarios y reservas, agenda, cambia o cancela citas.'],
   ['AgendaPro','agendapro','Consulta servicios y horarios, busca, crea, reagenda y cancela citas.'],
   ['API de reservas','calendar','Conecta tu propia API para consultar disponibilidad y gestionar reservas.']
  ]],
  ['Pagos',[
   ['Stripe · Payment Links','stripe','Comparte el enlace de un plan de suscripción que ya creaste en Stripe.'],
   ['Mercado Pago','mercadopago','Genera enlaces en pesos chilenos y consulta el estado del cobro.'],
   ['Stripe','stripe','Envía enlaces de Stripe Checkout y comprueba si se pagaron.'],
   ['Webpay Plus','webpay','Envía un enlace en pesos chilenos y verifica el pago.'],
   ['Forpay','forpay','Crea enlaces en pesos chilenos y consulta el resultado del pago.']
  ]],
  ['Envíos',[
   ['CorreosChile','correos'],['Envíame','enviame'],['SimpliRoute','simpliroute'],
   ['DispatchTrack / Beetrack','dispatchtrack'],['Shipit','shipit'],['99minutos','99minutos'],
   ['Drivin','drivin'],['Chilexpress','chilexpress'],['Shippify','shippify']
  ].map(item=>[...item,'Consulta el estado de una entrega desde el chat.'])],
  ['Facturación y ERP',[
   ['Siigo','siigo','Busca productos, compara precios y consulta existencias por bodega.'],
   ['Alegra','alegra','Consulta productos, facturas y saldos y gestiona clientes.'],
   ['Defontana','defontana','Consulta stock por bodega y precio de venta por código.']
  ]],
  ['Documentos y firmas',[
   ['DocuSign','docusign','Prepara borradores, envía una plantilla para firma y consulta el estado del sobre.'],
   ['Notion','notion','Lee páginas compartidas, crea páginas y agrega resúmenes.'],
   ['Dropbox','dropbox','Busca archivos públicos y comparte enlaces de descarga temporales.'],
   ['Dropbox Sign','dropboxsign','Consulta el estado de una firma y envía recordatorios al firmante.']
  ]],
  ['Datos',[
   ['PostgreSQL','postgresql','Consulta tablas y vistas o modifica registros con SQL según los permisos de la conexión.'],
   ['Google Sheets','googlesheets','Usa una hoja de cálculo como catálogo de productos.'],
   ['Airtable','airtable','Crea, consulta o actualiza registros por ID y guarda contactos por correo.'],
   ['Google Sheets · Leads','googlesheets','Verifica los encabezados y guarda interesados en la pestaña que elijas.'],
   ['Excel Online','microsoftexcel','Consulta encabezados y busca productos en páginas de 20 filas.'],
   ['Google Maps','googlemaps','Encuentra locales y consulta su dirección, horario y teléfono.']
  ]],
  ['Comunicación',[
   ['Slack','slack','Avisa a tu equipo en el canal de Slack que elijas.'],
   ['Microsoft Teams','microsoftteams','Envía avisos al canal de Teams configurado.'],
   ['Outlook Mail','microsoftoutlook','Envía un resumen de la solicitud al correo de tu equipo.']
  ]],
  ['API y webhooks',[
   ['Tienda por API','api','Conecta tu catálogo mediante API, webhooks o una importación programada.'],
   ['n8n','n8n','Inicia un flujo de n8n Cloud con la solicitud confirmada por el cliente.'],
   ['Make','make','Envía una solicitud confirmada a un escenario de Make.'],
   ['Zapier','zapier','Activa un Zap con el resumen que autorizó el cliente.']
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
    ${sources.map(([key,name,detail],i)=>`<button type="button" class="br-sd-source" data-studio-source="${key}" aria-pressed="${!i}">${integrationMark(key)}<span><b>${name}</b>${detail}</span></button>`).join('')}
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
   ${items.map(([name,key,detail])=>`<article class="br-sd-connector">${integrationMark(key)}<div><b>${name}</b><p>${detail}</p></div></article>`).join('')}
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
<section class="br-usecases br-business-needs br-reveal" id="br-usecases"><div class="br-section-head"><div><h2>Las consultas que<br><em>más resolvemos</em></h2><p class="br-needs-subtitle" title="Promedio histórico (ago. 2025–ago. 2026) sobre 4,63 millones de tickets de 90 IDs de agentes, agrupados por su función principal. Incluye casos derivados.">Volumen mensual estimado de conversaciones atendidas por nuestros agentes IA.</p></div></div><div class="br-needs-list">${[
 ['190 mil','Atención y preguntas frecuentes','«¿Cuál es el horario? ¿Cómo funciona?»'],
 ['49 mil','Venta asistida y ecommerce','«¿Tienen stock? ¿Cuál me recomiendan?»'],
 ['47 mil','Filtrado y cierre de casos','Separar spam y contactos que no requieren gestión.'],
 ['40 mil','Postventa y seguimiento','«¿Dónde está mi pedido? Necesito un cambio.»'],
 ['24 mil','Agendamiento y reservas','«¿Hay hora? Quiero confirmar mi reserva.»'],
 ['18 mil','Campañas y contacto proactivo','Avisos, recordatorios y seguimientos para activar la conversación.'],
 ['8 mil','Generación y calificación de leads','Captura datos, identifica necesidades y conecta oportunidades con tu equipo.']
].map(([value,name,quote])=>`<article><div><h3>${name}</h3><p>${quote}</p></div><span class="br-need-volume">≈ ${value}<small>/mes</small></span></article>`).join('')}</div>
${publicView?'':`
<div class="br-business-cases">
  <h3>Casos de negocio</h3>
  <ul class="br-business-cases-grid">${businessCases.map(businessCaseCard).join('')}</ul>
</div>`}
</section>
<section class="br-loop br-business-journey" id="br-platform"><div class="br-platform-overview"><div class="br-journey-intro" data-br-release-region><div><span class="br-kicker">ASÍ FUNCIONA ADERESO</span><h2>Una plataforma all-in-one para atender,<br><em>vender y mejorar.</em></h2><p>Conecta tus canales, agentes de IA y equipo humano en una sola operación para atender, activar conversaciones y mejorar la experiencia de tus clientes.</p></div><div class="br-release-slot" data-br-release-slot></div></div><nav class="br-journey-index br-platform-cards" aria-label="Cómo funciona la plataforma">${stages.map((s,i)=>({...s,index:i})).filter(s=>s.index!==2).map((s,n)=>{const i=s.index;return `<a href="#br-journey-${i}" data-br-stage="${i}" aria-current="${i===0?'step':'false'}"><span class="br-stage-icon">${icon(['inbox','ai','people','send','feedback'][i])}</span><span class="br-stage-number">0${n+1}</span><strong>${s.product}</strong><b>${i===0?'Omnicanalidad':s.name}</b><p>${['Centraliza todos tus canales y asigna las conversaciones a ejecutivos humanos.','Resuelven tareas complejas conectados a tu tienda y CRM, y derivan a tu equipo con contexto.','Tu equipo continúa con todo el contexto.','Lanza campañas masivas. Envía avisos y recordatorios automáticamente desde tus sistemas.','Mide la experiencia de tus clientes con evaluaciones dentro de la conversación.'][i]}</p></a>`;}).join('')}</nav></div>
<div class="br-journey-panels">
<article class="br-journey-panel br-desk-reference" id="br-journey-0"><div class="br-journey-explain"><span class="br-chapter-number">01</span><span class="br-product">ADERESO DESK · OMNICANALIDAD</span><h3>El cliente elige el canal.<br><em>Tu equipo trabaja en un solo lugar.</em></h3><p>Reúne WhatsApp, Instagram, correo y webchat en una bandeja compartida. Organiza cada conversación por canal, departamento y responsable, con su historial a mano.</p>${exploreProduct('Desk','inbox','Canales, equipos y reglas de atención')}</div><div class="br-product-scene br-desk-scene"><div class="br-live-demo br-desk-live br-desk-intake-demo" data-br-live-demo="dispatch" data-demo-step="0">
<div class="br-intake-hover-bar"><span data-br-dispatch-status>Al llegar aquí o pasar el cursor, verás cómo la consulta entra a Desk.</span><button type="button" data-demo-replay aria-label="Repetir recorrido desde Juan" title="Repetir desde Juan">↻</button><button type="button" data-br-dispatch-play aria-label="Reproducir llegada de consultas">▶ Ver recorrido</button></div><div data-br-dispatch-hover tabindex="0" aria-label="Recorrido de la consulta por el canal hasta la bandeja de Desk"><div class="br-demo-pause-feedback" data-demo-pause-feedback aria-hidden="true"><span><svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true"><rect x="13" y="10" width="8" height="28" rx="2"/><rect x="27" y="10" width="8" height="28" rx="2"/></svg><b>En pausa</b><small>Haz clic para continuar</small></span></div><div class="br-intake-countdown" data-intake-countdown aria-label="Cliente escribe. La animación comienza en tres segundos."><span>Cliente escribe</span><b data-intake-seconds aria-hidden="true"></b><i><em data-intake-progress></em></i></div><div class="br-desk-intake-flow"><div class="br-intake-query-stack"><div class="br-intake-query" data-intake-card data-demo-show="0,1,2,3,4">${[['0,1,5,6,7,8,9','J','Juan','¿Puedo cambiar el retiro de mi cafetera Aura al domingo?'],['2','M','Martín','¿Pueden despachar mi pedido a domicilio?'],['3','D','Diego','Necesito cambiar la fecha de retiro.'],['4','E','Elena','¿A qué hora llega mi compra?']].map(([show,initial,name,query],channelIndex)=>`<div data-demo-show="${show.includes('9')?show+',10,11,12,13,14,15,16':show}"><header><i>${initial}</i><b>${name}</b><small>${channelIcon(['whatsapp','instagram','email','webchat'][channelIndex])}${['WhatsApp','Instagram','Correo','Webchat'][channelIndex]}</small></header><p>«${query}»</p></div>`).join('')}</div><div class="br-intake-queue" aria-hidden="true"><i class="br-queue-back"></i><i class="br-queue-avatar"></i><i class="br-queue-line"></i><i class="br-queue-line br-queue-line-short"></i></div></div>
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
<div class="br-crm-note" data-demo-show="13">Integra Desk con tu CRM<div class="br-crm-brands">
<b>${integrationMark('hubspot')}HubSpot</b>
<b>${integrationMark('salesforce')}Salesforce</b>
<span>y otros</span></div></div></section>
<section data-demo-show="14"><header>Pedidos de Juan</header>
<div class="br-store-link">
 <div class="br-store-route">
  <span>${integrationMark('shopify')}Shopify</span>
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
${deskAnalytics()}</div></div></div><div class="br-inframe-transport"><nav aria-label="Capítulos de Desk">${['Recepción','Asignación','Atención','Gestión','Analítica'].map((label,i)=>`<button type="button" data-desk-chapter="${i}">${label}</button>`).join('')}<button type="button" class="br-playback-speed" data-demo-speed aria-label="Velocidad de reproducción: 1×. Cambiar velocidad" title="Cambiar velocidad (1×, 1.5×, 2×)">1×</button></nav><input type="range" min="0" max="1000" step="1" value="0" data-desk-inframe-timeline aria-label="Avance de la animación"></div></div><div class="br-demo-caption"><span data-demo-show="0">Una consulta. El cliente elige dónde escribir.</span><span data-demo-show="1">Juan llega por WhatsApp. Su consulta ya es el ticket #1042.</span><span data-demo-show="2">Martín escribe por Instagram. Su ticket entra a la misma bandeja.</span><span data-demo-show="3">El correo de Diego queda registrado con su nombre e historial.</span><span data-demo-show="4">Elena entra por webchat. Cuatro canales, una bandeja.</span><span data-demo-show="5">Seguimos con Juan: su solicitud de retiro llega a Logística.</span><span data-demo-show="6">Sofía recibe a Juan y continúa la conversación en Desk.</span><span data-demo-show="7">El siguiente ticket le toca a Tomás.</span><span data-demo-show="8">Después recibe Pedro. Cada ticket tiene responsable.</span><span data-demo-show="9">La ronda vuelve a Sofía. Ahora tiene dos tickets asignados.</span><span data-demo-show="10">Juan quiere cambiar la fecha de retiro de su cafetera.</span><span data-demo-show="11">Juan envía el número de pedido por audio.</span><span data-demo-show="12">Sofía confirma el retiro para el domingo.</span><span data-demo-show="13">Sofía clasifica el ticket y resume la atención.</span><span data-demo-show="14">Desk consulta los pedidos de Juan en Shopify sin salir del ticket.</span><span data-demo-show="15">Otros tickets del mismo cliente: trazabilidad entre sus consultas.</span><span data-demo-show="16">Sofía menciona a Pedro y ambos coordinan el retiro en un hilo interno.</span><span data-demo-show="17">Toda esa actividad se convierte en métricas para gestionar tu atención.</span><div class="br-release-slot" data-br-release-slot></div></div>${demoControls(['Consulta','WhatsApp','Instagram','Correo','Webchat','Juan','Sofía','Tomás','Pedro','Nueva ronda','Atención humana','Audio','Respuesta','Tipificación','Pedidos','Otros tickets','Comentarios','Analítica'],[5,6,7,8,9])}</div></div></article>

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
<aside class="br-ticket-list br-studio-human-queue"><header><b>Nueva conversación <small>(ejecutivo)</small></b><span data-studio-human-count>1</span></header><small>Conversaciones asignadas</small><article data-studio-human-card data-demo-show="10"><div><i class="br-desk-avatar"><span data-case-initial>M</span><em>${channelIcon('whatsapp')}</em></i><b><span data-case-name>Martín</span><small>WhatsApp · <span data-case-id>#1043</span></small></b></div><p data-human-preview>Pedido #1087 · Cambio de fecha de retiro</p><footer><span data-studio-state>Abierto</span><span class="br-studio-owner-chip" data-human-owner>Sofía · Logística</span></footer></article><article class="br-studio-seed"><b>Paula</b><p>Necesito un cambio.</p><small>Pedro · Postventa</small></article></aside>
<section class="br-ticket-thread"><header><i data-case-initial>J</i><div><b><span data-case-name>Juan</span> <small data-case-id>#1042</small></b><span>${channelIcon('whatsapp')} WhatsApp · <span data-studio-owner>Agente IA</span></span></div><strong class="br-case-label" data-case-label>Ecommerce · Venta</strong></header><div class="br-shopping-chatbody br-ticket-chat">${shoppingMessages()}</div><footer><span data-studio-state>◷ Abierto</span><b data-studio-owner>Agente IA</b><span data-industry-service>Venta y postventa</span></footer></section>
<aside class="br-ticket-properties" hidden aria-hidden="true"><nav aria-label="Información del ticket"><span>▣ Perfil</span><b>◇ Tipificación</b></nav><div class="br-ticket-tag-area"><b>Etiquetas</b><div class="br-ticket-tag-input">Selecciona las etiquetas <span>⌄</span></div><small data-shopping-empty-tags>No se han ingresado etiquetas</small><div class="br-shopping-tags br-shopping-tagged">${['Venta asistida','Estado de pedido','Solicita ejecutivo'].map((label,i)=>`<span data-shopping-tag="${i}" hidden>${label}</span>`).join('')}</div></div>
<div class="br-ticket-field"><label>Nombre</label><div data-shopping-value="Juan" data-shopping-field="0">—</div></div><div class="br-ticket-field"><label>Producto cotizado</label><div data-shopping-value="Aura Pro" data-shopping-field="1">—</div></div><div class="br-ticket-field"><label>Motivo de consulta</label><div data-shopping-value="Venta asistida" data-shopping-field="2">—</div></div><div class="br-ticket-field"><label>Próximo paso</label><div data-shopping-value="Checkout" data-shopping-field="3">—</div></div><div class="br-ticket-field br-ticket-summary"><label>Resumen de atención</label><div data-shopping-summary>La IA dejará el contexto de la conversación.</div></div><div class="br-ticket-saved" data-demo-show="7,8,9,10">✓ Tipificación lista para continuar</div></aside>
</div></div></div></div>
<div class="br-inframe-transport br-studio-transport"><nav aria-label="Capítulos de Studio" data-industry-controls>${studioChapters('ecommerce')}</nav><input type="range" min="0" max="10000" value="0" data-studio-timeline aria-label="Avance de Studio"></div></div>
<p class="br-shopping-demo-note">Ejemplo ilustrativo con datos ficticios. Las acciones y los recordatorios dependen de las integraciones, los permisos y la configuración del canal.</p></div></div></div></article>

${engageMarkup()}
${experienceMarkup()}
</div><div class="br-journey-conclusion"><span class="br-kicker">CUATRO PRODUCTOS. UNA SOLA OPERACIÓN.</span><h3>De la primera consulta al seguimiento.<br><em>Tu operación conectada, de punta a punta.</em></h3><div><span>Desk <small>Organiza</small></span><i>→</i><span>Studio <small>Automatiza</small></span><i>→</i><span>Engage <small>Activa</small></span><i>→</i><span>Experience <small>Escucha</small></span></div><p>Recorrido ilustrativo. Canales, permisos, integraciones y reglas se configuran según tu negocio.</p></div>
<details class="br-agent-deepdive"><summary data-br-track="agents-toggle"><span>¿Cómo se coordinan los agentes de IA?</span><b>Explorar el equipo en acción +</b></summary><p class="br-deepdive-intro">Elige una situación y sigue quién recibe el caso, qué consulta y cuándo entra una persona.</p><div id="br-live-demo" class="br-routing br-swarm"><div class="br-swarm-top"><div><span class="br-kicker"><i></i> EL EQUIPO DETRÁS DE CADA CONVERSACIÓN</span><h2>Especialistas que colaboran.<br><em>Personas que hacen la diferencia.</em></h2></div><span class="br-swarm-demo-label">Demostración visual</span></div><div class="br-mission-tabs" role="group" aria-label="Historias de atención">${swarmMissions.map((m,i)=>`<button type="button" data-br-mission="${i}" aria-pressed="${i===0}"><span>0${i+1}</span>${m.name}</button>`).join('')}</div><div class="br-mission-request"><span data-br-mission-channel></span><b data-br-mission-request></b><span class="br-mission-status"><i></i> Un mismo caso, de punta a punta</span></div><div class="br-transfer-strip"><span data-br-transfer-kind></span><div><b data-br-transfer-from></b><i aria-hidden="true">→</i><strong data-br-transfer-to></strong></div></div><div class="br-swarm-viewport">${swarmGraph()}</div><div class="br-swarm-caption"><div><span class="br-product" data-br-routing-count></span><h3 data-br-routing-title></h3><p data-br-routing-copy></p></div><div class="br-swarm-assignee"><span>AHORA TRABAJA</span><b data-br-swarm-owner></b><small data-br-swarm-action></small><div class="br-voice-subtitle" hidden><span class="br-live"></span> «¿Confirmamos tu reserva para mañana?»</div></div></div><div class="br-swarm-controls"><span>Elige una historia o recorre cada paso.</span><button type="button" data-br-route-prev aria-label="Paso anterior de la demostración">←</button><button type="button" data-br-route-next aria-label="Paso siguiente de la demostración">Siguiente paso →</button><button type="button" data-br-route-replay aria-label="Repetir demostración">↻</button></div><div class="br-team-value"><div><b>∞</b><span><strong>Usuarios humanos ilimitados</strong><small>El precio de Desk crece por conversaciones, no por licencias de tu equipo.</small></span></div><div><b>↗</b><span><strong>La persona correcta para cada caso</strong><small>Asignación por canal, departamento y reglas de disponibilidad o carga.</small></span></div></div><p class="br-swarm-scope">Cada operación se configura según tus casos e integraciones. Voz: sujeta a habilitación del canal y permiso del contacto. Esta demostración no realiza llamadas.</p></div></details></section>
<section class="br-impact br-reveal" id="br-impact"><span class="br-kicker">03 / MEJORAS QUE PUEDES MEDIR</span><h2>Más eficiencia para tu equipo.<br><em>Más valor para tu negocio.</em></h2><div class="br-impact-grid">${[
 ['inbox','Control','Una operación visible','Sigue tiempos de respuesta, casos pendientes y carga por equipo.','Tiempos · SLA · Backlog'],['spark','Eficiencia','Capacidad para crecer','Automatiza consultas y acciones repetitivas para liberar tiempo del equipo.','Resolución · Automatización · Costo por atención'],['people','Experiencia','Atención con continuidad','Conserva el contexto entre canales, IA y personas. Escucha cómo se sintió tu cliente.','Satisfacción · Calidad · Resolución'],['chart','Ingresos','Oportunidades que avanzan','Detecta fricciones, activa seguimientos y recupera oportunidades comerciales.','Conversión · Recuperación · Ventas']
 ].map(([i,k,h,p,m])=>`<article>${icon(i)}<small>${k}</small><h3>${h}</h3><p>${p}</p><div>${m}</div></article>`).join('')}</div></section>

<section class="br-closing br-accompaniment br-reveal" id="br-implementation"><div class="br-section-head"><div><span class="br-kicker">TECNOLOGÍA + EQUIPO + SEGUIMIENTO</span><h2>De tu desafío<br><em>a una operación que funciona.</em></h2></div><p>En la implementación acompañada, trabajamos contigo desde la definición hasta la puesta en marcha y la mejora continua.</p></div><div class="br-accompany-value"><div>${icon('people')}<b>Equipo que te acompaña</b><span>Coordinación del proyecto y especialistas para la implementación.</span></div><div>${icon('inbox')}<b>Un portal para seguirlo</b><span>Documentación, avance, pruebas y solicitudes en un mismo lugar.</span></div><div>${icon('chart')}<b>Mejora con dirección</b><span>Objetivos y métricas para revisar qué cambia en tu operación.</span></div></div><div class="br-delivery-steps" role="group" aria-label="Etapas de implementación acompañada">${implementation.map((p,i)=>`<button type="button" data-br-delivery="${i}" aria-pressed="${i===0}"><span>0${i+1}</span><b>${p.name}</b><small>${p.label}</small></button>`).join('')}</div><div class="br-delivery-layout"><div id="br-delivery-copy" class="br-delivery-copy"></div><div class="br-client-portal" aria-label="Demostración del portal cliente"><div class="br-portal-top"><img src="assets/adereso-symbol.svg" alt="" width="23" height="23"><b>Portal cliente</b><span>Ejemplo ilustrativo</span></div><div class="br-portal-project"><small>CASA AURA · WHATSAPP</small><strong>Implementación del agente IA</strong></div><div class="br-portal-milestones">${implementation.map((p,i)=>`<span data-br-milestone="${i}">${p.name}</span>`).join('')}</div><div id="br-delivery-screen"></div><div class="br-portal-foot"><button type="button" data-pc-back aria-label="Etapa anterior">←</button><button type="button" data-pc-play>Pausar</button><button type="button" data-br-delivery-next data-br-track="delivery-next">Siguiente etapa →</button></div></div></div><div class="br-portal-payoff"><div><b>Tú conoces tu negocio. Nosotros lo llevamos a la operación.</b><p>El portal te permite saber qué está listo, qué necesita tu participación y cuál es el siguiente paso.</p></div><span>Claridad en cada etapa</span></div><p class="br-delivery-scope">El alcance, las integraciones, las sesiones y el acompañamiento se definen en la propuesta y el plan contratado.</p></section>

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
 if(node.dataset.brLiveDemo==='experience')return createExperienceDemo(node);
 if(node.classList?.contains('eg-demo'))return createEngageDemo(node);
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
 let sceneElapsed=0,sceneStarted=Date.now(),clockPlaying=false,seeking=false,seekCursor=0,seekRevision=0,playbackRate=1;
 const originalAdd=particles.add.bind(particles);particles.add=effect=>{effectStarts.set(effect,seeking?seekCursor:sceneElapsed+(clockPlaying?(Date.now()-sceneStarted)*playbackRate:0));setEffectRate(effect);return originalAdd(effect);};
 function setEffectRate(effect){if(effect.updatePlaybackRate)effect.updatePlaybackRate(playbackRate);else if('playbackRate' in effect)effect.playbackRate=playbackRate;}
 const elapsed=()=>Math.min(sceneDuration(phase),sceneElapsed+(clockPlaying?(Date.now()-sceneStarted)*playbackRate:0));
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
  const countdown=node.querySelector('[data-intake-countdown]');if(countdown){const readingTime=hold*8000;particles.add(countdown.animate([{opacity:1,offset:0},{opacity:1,offset:.94},{opacity:0,offset:1}],{duration:readingTime,fill:'both'}));const seconds=countdown.querySelector('[data-intake-seconds]'),bar=countdown.querySelector('[data-intake-progress]');particles.add(seconds.animate([{'--br-intake-seconds':3},{'--br-intake-seconds':0}],{duration:readingTime,easing:'steps(3,end)',fill:'both'}));particles.add(seconds.animate([{transform:'scale(1)',boxShadow:'0 0 0 0 #a8cdb500'},{transform:'scale(1.18)',boxShadow:'0 0 0 5px #a8cdb51c',offset:.3},{transform:'scale(1)',boxShadow:'0 0 0 10px #a8cdb500'}],{duration:readingTime/3,iterations:3,easing:'ease-out',fill:'both'}));particles.add(bar.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:readingTime,easing:'linear',fill:'both'}));}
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
 function schedule(nextRate=playbackRate){if(timeline){sceneElapsed=elapsed();sceneStarted=Date.now();}if(timer!==null){timerRemaining=Math.max(0,timerRemaining-(Date.now()-timerStarted)*playbackRate);clearTimeout(timer);timer=null;}if(nextRate!==playbackRate){playbackRate=nextRate;for(const effect of particles)setEffectRate(effect);}if(timerPhase!==phase){timerPhase=phase;timerRemaining=hoverDriven?sceneDuration(phase):4200;}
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
  },timerRemaining/playbackRate);
 }
 }
 node.addEventListener('click',event=>{const speed=event.target.closest('[data-demo-speed]');if(speed&&timeline){const next=playbackRate===1?1.5:playbackRate===1.5?2:1;schedule(next);speed.textContent=next+'×';speed.setAttribute('aria-label','Velocidad de reproducción: '+next+'×. Cambiar velocidad');return;}if(hoverDriven&&event.target.closest('[data-br-dispatch-play]')){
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
function createExperienceDemo(node){
 const find=s=>node.querySelector(s),all=s=>Array.from(node.querySelectorAll(s));
 const slides=all('.xp-slide'),metrics=all('.xp-metric'),track=find('.xp-track');
 const next=find('[data-xp-next]'),back=find('[data-xp-back]'),play=find('[data-xp-play]');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let step=0,answers=[],paused=reduced.matches,visible=false,focused=true,timer;
 function schedule(){
  clearTimeout(timer);
  const done=step===slides.length;
  play.textContent=done?'↻':paused?'▶':'Ⅱ';
  play.setAttribute('aria-label',done?'Repetir encuesta':paused?'Reanudar encuesta':'Pausar encuesta');
  if(done||paused||!visible||!focused||document.hidden)return;
  const chosen=answers[step]!=null;
  timer=setTimeout(()=>{
   if(chosen)step++;
   else answers[step]=[4,3,0][step];
   render();
  },chosen?2400:3600);
 }
 function render(){
  const done=step===slides.length;
  find('.xp-done').hidden=!done;
  find('.xp-head').hidden=track.hidden=next.hidden=done;
  if(!done){
   back.disabled=step===0;
   next.disabled=answers[step]==null;
   next.textContent=step===slides.length-1?'Enviar':'Continuar';
   find('[data-xp-count]').textContent=(step+1)+' / '+slides.length;
   track.style.transform='translateX(-'+step*100+'%)';
  }
  slides.forEach((slide,i)=>{
   slide.inert=i!==step;
   metrics[i].classList.toggle('xp-current',i===step);
   slide.querySelectorAll('button').forEach((button,j)=>{
    button.setAttribute('aria-pressed',String(answers[i]===j));
    button.classList.toggle('xp-lit',i===0&&j<=answers[i]);
   });
  });
  schedule();
 }
 function claim(){document.dispatchEvent(new CustomEvent('brochure-demo-focus',{detail:node}));}
 node.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button)return;
  claim();
  if(button===play){
   if(step===slides.length){answers=[];step=0;paused=false;}
   else paused=!paused;
  }else{
   paused=true;
   if(button===next)step++;
   else if(button===back)step--;
   else if(button.hasAttribute('data-xp-value'))answers[step]=Number(button.dataset.xpValue);
   else{step=0;answers=[];}
  }
  render();
  if(button!==play&&!button.hasAttribute('data-xp-value')){
   const target=slides[step]?.querySelector('button')||find('[data-xp-reset]');
   target.focus({preventScroll:true});
  }
 });
 node.addEventListener('focusin',e=>{if(e.target!==play&&e.target.matches(':focus-visible')){paused=true;schedule();}});
 document.addEventListener('visibilitychange',schedule);
 document.addEventListener('brochure-demo-focus',e=>{focused=e.detail===node;schedule();});
 reduced.addEventListener('change',()=>{paused=true;schedule();});
 new IntersectionObserver(([entry])=>{
  visible=entry.intersectionRatio>=.55;
  if(visible)claim();
  schedule();
 },{threshold:[0,.55]}).observe(find('.xp-sheet'));
 render();
}
function createEngageDemo(node){
 const cards=Array.from(node.querySelectorAll('.eg-chat'));
 const events=Array.from(node.querySelectorAll('[data-demo-phase]'));
 const toggle=node.querySelector('[data-demo-replay]');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const dwell=8000;
 let index=0,timer=null,remaining=dwell,deadline=0,visible=false,focused=true,paused=reduce.matches,finished=false;
 function schedule(){
  if(timer!==null){clearTimeout(timer);timer=null;remaining=Math.max(0,deadline-Date.now());}
  node.dataset.playing=String(visible&&focused&&!document.hidden&&!paused&&!finished);
  toggle.textContent=finished?'↻':paused?'▶':'Ⅱ';
  toggle.setAttribute('aria-label',finished?'Repetir plantillas':paused?'Reproducir plantillas':'Pausar plantillas');
  if(!visible||!focused||document.hidden||paused||finished)return;
  deadline=Date.now()+remaining;
  timer=setTimeout(()=>{
   timer=null;
   if(index===cards.length-1){finished=true;schedule();}
   else show(index+1);
  },remaining);
 }
 function show(next){
  const backward=next<index;
  const previous=cards[index];
  previous.getAnimations?.().forEach(animation=>animation.cancel());
  if(previous.contains(document.activeElement))events[next].focus({preventScroll:true});
  previous.hidden=true;
  index=next;
  finished=false;
  node.dataset.demoStep=String(index);
  const card=cards[index];
  card.querySelector('.eg-answer').hidden=true;
  card.querySelectorAll('button').forEach(b=>b.removeAttribute('aria-pressed'));
  card.hidden=false;
  events.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
  node.querySelector('[data-eg-count]').textContent=(index+1)+' / '+cards.length;
  if(!reduce.matches)card.animate?.([
   {transform:'rotate('+(backward?-6:6)+'deg) translateY(10px)',opacity:.2},
   {transform:'none',opacity:1}
  ],{duration:600,easing:'cubic-bezier(.22,.68,.23,1)'});
  clearTimeout(timer);timer=null;remaining=dwell;schedule();
 }
 function claim(){document.dispatchEvent(new CustomEvent('brochure-demo-focus',{detail:node}));}
 node.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button)return;
  claim();
  if(button===toggle){
   if(finished){paused=false;show(0);}
   else{paused=!paused;schedule();}
   return;
  }
  paused=true;
  if(button.hasAttribute('data-eg-response')){
   const card=cards[index],result=card.querySelector('.eg-answer');
   card.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
   result.firstElementChild.textContent=button.textContent+'  ✓✓';
   result.lastElementChild.textContent=button.dataset.egResponse;
   result.hidden=false;
   schedule();return;
  }
  const delta=button.hasAttribute('data-eg-prev')?-1:1;
  show(button.hasAttribute('data-demo-phase')?Number(button.dataset.demoPhase):(index+delta+cards.length)%cards.length);
 });
 document.addEventListener('visibilitychange',schedule);
 document.addEventListener('brochure-demo-focus',e=>{focused=e.detail===node;schedule();});
 reduce.addEventListener('change',()=>{paused=true;schedule();});
 new IntersectionObserver(([entry])=>{
  visible=entry.intersectionRatio>=.55;
  if(visible)claim();
  schedule();
 },{threshold:[0,.55]}).observe(node.querySelector('.eg-deck'));
 schedule();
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
 let deadline=0,remainingDelay=null,playbackRate=1;
 const originalVisualAdd=visuals.add.bind(visuals);visuals.add=effect=>{setVisualRate(effect);return originalVisualAdd(effect);};
 function setVisualRate(effect){if(effect.updatePlaybackRate)effect.updatePlaybackRate(playbackRate);else if('playbackRate' in effect)effect.playbackRate=playbackRate;}
 function clear(){
  if(frame!==null){cancelAnimationFrame(frame);frame=null;}
  if(timer!==null)remainingDelay=Math.max(0,(deadline-Date.now())*playbackRate);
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
 const connections=['ecommerce','políticas','web','ERP','CRM'];
 const intakeDelay=950,openMs=1100,wordMs=1050,handoffDuration=3900;
 const intakeDuration=openMs*2+connections.length*wordMs;
 const bar=node.querySelector('[data-studio-timeline]');
 const marker=node.querySelector('[data-studio-start]');
 const counter=node.querySelector('[data-studio-count]');
 const roll={duration:870,delay:250,easing:'cubic-bezier(.22,.7,.23,1)',fill:'both'};
 const orderRoll={...roll,duration:1250,delay:400,easing:'cubic-bezier(.37,0,.2,1)'};
 const introMs=motion=>motion.delay+motion.duration+4000;
 const questionMs=2400,lookupMs=1900,answerMs=4500;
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
  add(0,0,industry==='ecommerce'?5000:introMs(roll),0);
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
   [[3600,1200],[5200,2000],[2800,8000],[2600,1900]].forEach(([first,last],i)=>{
    add(i+2,0,first);add(i+2,1,last);
   });
   for(let n=0;n<=fieldLength;n++)add(6,n,46);
   add(6,fieldLength,introMs(orderRoll),7);
  }else [1500,4000,3400,3200,3950].forEach((ms,i)=>add(i+2,0,ms));
  if(!assisted()&&!recruiting())add(7,0,industry==='ecommerce'?questionMs+lookupMs+answerMs:5800);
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
  const cue=currentCue(),left=timer!==null?(deadline-Date.now())*playbackRate:remainingDelay??cue.ms;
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
   if(t>.93||surface.playState==='finished')return;
   frame=requestAnimationFrame(draw);
   if(t<.07||t-last<1000/(30*intakeDuration))return;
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
   : '<canvas class="br-ai-sphere" width="324" height="324" aria-hidden="true"></canvas><strong class="br-connecting" aria-label="Conectando fuentes del agente IA"><span aria-hidden="true">Conectando</span><span class="br-connection-words" aria-hidden="true">'+connections.map(word=>'<span>'+word+'</span>').join('')+'</span></strong><small>Asignando ticket '+(scenario.ticket||'#1042')+'</small>';
  chip.innerHTML='<span class="br-owner-compact">'+current+'</span><span class="br-owner-focus">'+focus+
   '</span><span class="br-owner-compact">'+assigned+'</span>';
  const opened=human ? .24 : openMs/intakeDuration;
  const surface=chip.animate([{...closed,easing:ease},{...open,offset:opened},{...open,offset:1-opened,easing:ease},closed],timing);
  const effects=[surface];
  const [before,detail,after]=chip.children;
  const reveal=(el,frames)=>effects.push(el.animate(frames,timing));
  const edge=opened/.24;
  reveal(before,[{opacity:1},{opacity:0,offset:.06*edge},{opacity:0}]);
  reveal(detail,[{opacity:0},{opacity:0,offset:.13*edge},{opacity:1,offset:.22*edge},{opacity:1,offset:1-opened},{opacity:0,offset:1-.17*edge},{opacity:0}]);
  reveal(after,[{opacity:0},{opacity:0,offset:1-.09*edge},{opacity:1}]);
  if(human){
   const badge=detail.querySelector('.br-owner-pair i:last-child');
   reveal(badge,[{transform:'scale(1)'},{transform:'scale(1)',offset:.24},
    {transform:'scale(1.07)',boxShadow:'0 0 24px var(--owner-light)',offset:.47},
    {transform:'scale(1)',offset:.72},{transform:'scale(1)'}]);
  }else{
   // Keep the prefix stationary and drive the words and shimmer from the same playback clock.
   const prefix=detail.querySelector('.br-connecting > span:first-child');
   const words=detail.querySelector('.br-connection-words').children;
   const sweep=(el,start,end)=>effects.push(el.animate([
    {backgroundPosition:'100% 0',offset:0},{backgroundPosition:'100% 0',offset:start},
    {backgroundPosition:'0% 0',offset:end},{backgroundPosition:'0% 0',offset:1}
   ],{delay:intakeDelay,duration:intakeDuration/3,iterations:3,fill:'both'}));
   sweep(prefix,0,.56);
   Array.from(words).forEach((el,i)=>{
    const start=(openMs+i*wordMs)/intakeDuration,end=start+wordMs/intakeDuration;
    const half=130/intakeDuration;
    const frames=[];
    if(i)frames.push({opacity:0,offset:0},{opacity:0,transform:'translateY(5px)',offset:start-half,easing:'ease-out'});
    frames.push({opacity:1,transform:'none',offset:i?start+half:0},
     {opacity:1,transform:'none',offset:i===connections.length-1?1:end-half,easing:'ease-in'});
    if(i<connections.length-1)frames.push({opacity:0,transform:'translateY(-5px)',offset:end+half},{opacity:0,offset:1});
    reveal(el,frames);
    sweep(el,.44,1);
   });
   const canvas=detail.querySelector('.br-ai-sphere');
   const sphere=studioSphere(canvas,surface);
   if(sphere){
    effects.push(sphere);
    reveal(canvas,[{transform:'scale(.76)',offset:.13*edge,easing:ease},{transform:'none',offset:.3*edge},
     {transform:'none',offset:1-.27*edge,easing:ease},{transform:'scale(.7)',offset:1-.16*edge}]);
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
  node.querySelectorAll('[data-human-preview]').forEach(el=>el.textContent=recruiting()?'Soporte · 2 años · CV recibido':assisted()?'Cotización #2048 · Aura Pro · '+delivery:'Pedido #1087 · Cambio de fecha de retiro');
  if(commerce){
  const cart=node.querySelector('.br-studio-receipt[data-shopping-turn="5"]');
  if(cart&&phase===5)cart.hidden=progress===0;
  tags.forEach((tag,index)=>{tag.hidden=!(index===0?!post&&(phase>5||phase===5&&progress>0):index===1?post:phase>=8);if(index===2)tag.textContent='Solicita ejecutivo';});node.querySelectorAll('[data-studio-state]').forEach(el=>el.textContent='Abierto');node.querySelector('[data-shopping-empty-tags]').hidden=phase>5||phase===5&&progress>0;
  let remaining=phase>6?fieldLength:phase===6?progress:0;
  fields.forEach((field,index)=>{const length=field.dataset.shoppingValue.length,typed=Math.max(0,Math.min(length,remaining));field.textContent=index===3&&phase<8?'—':phase===finalPhase&&index===3?'Sofía · Logística':typed?field.dataset.shoppingValue.slice(0,typed):'—';field.classList.toggle('is-filling',phase===6&&remaining>=0&&remaining<length);remaining-=length+12;});
  node.querySelector('[data-shopping-summary]').textContent=phase===finalPhase?'Sofía de Logística propone retirar el pedido #1087 el lunes. Falta que Martín confirme.':phase>=8?summary:phase>=7?'Pedido #1087 en preparación. Retiro previsto para el sábado. La IA respondió con los datos de la tienda.':phase===6?'La IA envió a Juan el enlace de pago de su Aura Pro.':phase===5&&progress>0?'Carrito creado con una Aura Pro.':phase===5?'Juan quiere comprar una Aura Pro.':'La IA dejará el contexto de la conversación.';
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
   const motion=next===7?orderRoll:roll;
   previous.textContent=next===7?'Ecommerce · Venta':previousReason;
   if(previous.textContent)visuals.add(previous.animate([{transform:'none'},{transform:'translateY(115%) rotateX(-55deg)',opacity:0}],motion));
   visuals.add(title.animate([{transform:'translateY(-115%) rotateX(55deg)',opacity:0},{transform:'none',opacity:1}],motion));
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
  if(switching&&animate&&!reduce.matches){
   const reveal=[{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}];
   const timing={fill:'both',easing:'ease-in-out'};
   node.querySelectorAll('[data-order-lookup]').forEach(el=>visuals.add(el.animate(reveal,{...timing,duration:450,delay:questionMs})));
   node.querySelectorAll('[data-studio-query-pending]').forEach(el=>visuals.add(el.animate([{opacity:1},{opacity:0}],{...timing,duration:300,delay:questionMs+lookupMs-300})));
   node.querySelectorAll('[data-studio-query-result]').forEach(el=>visuals.add(el.animate(reveal,{...timing,duration:600,delay:questionMs+lookupMs})));
  }
  if(hasHandoff()&&next===finalPhase&&animate&&!reduce.matches){
   moveTicket(sourceRect);
   if(industry==='ecommerce')node.querySelector('[data-executive-reply]')?.animate?.(
    [{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],
    {delay:950,duration:400,easing:'ease-out',fill:'backwards'}
   );
  }
 }
 function schedule(nextRate=playbackRate){clear();if([1,1.5,2].includes(nextRate)&&nextRate!==playbackRate){playbackRate=nextRate;for(const effect of visuals)setVisualRate(effect);}paint();for(const effect of visuals){if(effect.playState==='finished')continue;if(active())effect.play?.();else effect.pause?.();}if(!active()||phase===finalPhase){updateBar();return;}
  const wait=remainingDelay??currentCue().ms;
  remainingDelay=null;deadline=Date.now()+wait/playbackRate;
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
  },wait/playbackRate);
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
  node.querySelector('[data-industry-controls]').innerHTML=studioChapters(industry,playbackRate);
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
  const speed=event.target.closest('[data-demo-speed]');if(speed&&bar){const next=playbackRate===1?1.5:playbackRate===1.5?2:1;schedule(next);speed.textContent=next+'×';speed.setAttribute('aria-label','Velocidad de reproducción: '+next+'×. Cambiar velocidad');return;}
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
let deliveryStep=0,deliveryVisible=false,deliveryTimer=null,deliveryPaused=false,slot=0,scenario=0;
function renderDelivery(i){
 deliveryStep=i;
 const p=implementation[i];
 section.querySelectorAll('[data-br-delivery]').forEach((button,n)=>{
  button.setAttribute('aria-pressed',String(n===i));
  button.classList.toggle('br-delivery-done',n<i);
 });
 section.querySelectorAll('[data-br-milestone]').forEach((el,n)=>{
  el.classList.toggle('br-milestone-done',n<i);
  el.classList.toggle('br-milestone-now',n===i);
 });
 section.querySelector('#br-delivery-copy').innerHTML=`<span class="br-product">0${i+1} / ${p.label}</span><h3>${p.title}</h3><p>${p.copy}</p>`;
 section.querySelector('#br-delivery-screen').innerHTML=portalScreen(i,slot,scenario);
 section.querySelector('[data-br-delivery-next]').textContent=p.action+(i===4?' ↻':' →');
 section.querySelector('[data-pc-back]').disabled=i===0;
}
function deliveryClick(e){
 const button=e.target.closest('.br-client-portal button,[data-br-delivery]');
 if(!button)return;
 const data=button.dataset;
 if('pcPlay' in data)deliveryPaused=!deliveryPaused;
 else{
  deliveryPaused=true;
  if('pcSlot' in data)slot=Number(data.pcSlot);
  if('pcCase' in data)scenario=Number(data.pcCase);
  if('brDeliveryNext' in data)renderDelivery((deliveryStep+1)%implementation.length);
  else if('pcBack' in data)renderDelivery(deliveryStep-1);
  else if('brDelivery' in data)renderDelivery(Number(data.brDelivery));
  else{
   section.querySelector('#br-delivery-screen').innerHTML=portalScreen(deliveryStep,slot,scenario);
   section.querySelector('#br-delivery-screen [aria-pressed=true]').focus({preventScroll:true});
  }
 }
 schedule();
}
section.addEventListener('click',deliveryClick);
function schedule(){clearInterval(timer);clearInterval(routeTimer);clearInterval(deliveryTimer);timer=null;routeTimer=null;deliveryTimer=null;section.classList.toggle('br-paused',paused||!document.body.classList.contains('v-brochure')||document.hidden||reduced.matches);const svg=section.querySelector('.br-swarm-svg'),stop=paused||!routeVisible||document.hidden||reduced.matches||!document.body.classList.contains('v-brochure');section.querySelector('.br-swarm').classList.toggle('br-swarm-paused',stop);if(stop)svg.pauseAnimations?.();else svg.unpauseAnimations?.();const play=section.querySelector('[data-pc-play]');
 play.hidden=reduced.matches||paused;
 play.textContent=deliveryPaused?'Reanudar':'Pausar';
 if(deliveryVisible&&!deliveryPaused&&!paused&&!document.hidden&&!reduced.matches){
  deliveryTimer=setInterval(()=>{
   renderDelivery((deliveryStep+1)%implementation.length);
   if(deliveryStep===implementation.length-1){deliveryPaused=true;schedule();}
  },10000);
 }
 if(routeVisible&&!paused&&!document.hidden&&!reduced.matches)routeTimer=setInterval(()=>{if(routeStep===4)mission=(mission+1)%swarmMissions.length;renderRouting((routeStep+1)%5);},5600);}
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
section.addEventListener('click',e=>{const b=e.target.closest('[data-br-stage]');if(b)renderStep(+b.dataset.brStage);const m=e.target.closest('[data-br-mission]');if(m){mission=+m.dataset.brMission;renderRouting(0);schedule();}if(e.target.closest('[data-br-route-next]')){renderRouting(Math.min(4,routeStep+1));schedule();}if(e.target.closest('[data-br-route-prev]')){renderRouting(Math.max(0,routeStep-1));schedule();}if(e.target.closest('[data-br-route-replay]')){renderRouting(0);schedule();}if(e.target.closest('[data-br-share]'))window.openBrochureShare?.();if(e.target.closest('[data-br-activity]'))window.openBrochureShare?.('history');});
// Autoplay runs only while the platform explanation itself is in view.
const deliveryObserver=new IntersectionObserver(entries=>{deliveryVisible=entries[0].intersectionRatio>=.45&&document.body.classList.contains('v-brochure');schedule();},{threshold:.45});deliveryObserver.observe(section.querySelector('.br-client-portal'));
section.querySelector('.br-agent-deepdive').addEventListener('toggle',()=>{if(!section.querySelector('.br-agent-deepdive').open)routeVisible=false;schedule();});
const routeObserver=new IntersectionObserver(entries=>{routeVisible=entries[0].isIntersecting&&document.body.classList.contains('v-brochure');schedule();},{threshold:.35});routeObserver.observe(section.querySelector('.br-routing'));
const stageObserver=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting)renderStep(Number(entry.target.id.replace('br-journey-','')));},{root:section,rootMargin:'-20% 0px -40% 0px',threshold:0});section.querySelectorAll('.br-journey-panel').forEach(el=>stageObserver.observe(el));
const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('br-seen');reveal.unobserve(e.target);}}),{threshold:.12});section.querySelectorAll('.br-reveal').forEach(el=>reveal.observe(el));
new MutationObserver(()=>{if(!document.body.classList.contains('v-brochure')){visible=false;routeVisible=false;deliveryVisible=false;}schedule();}).observe(document.body,{attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',schedule);reduced.addEventListener('change',schedule);
renderStep(0);renderRouting(0);renderDelivery(0);schedule();
})();
