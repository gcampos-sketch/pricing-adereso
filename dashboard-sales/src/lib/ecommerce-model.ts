// Browser model for the Hub's Ecommerce case; independent from the automotive calculator.
export const ecommerceScript = String.raw`
function ecommerceProjection([contacts,ticket,cost,attention,intent,checkout,purchase,eligible,recovery]){
 const next=(n,r)=>Math.round(n*r/100);
 const attended=next(contacts,attention), interested=next(attended,intent), checkouts=next(interested,checkout);
 const direct=next(checkouts,purchase), abandoned=checkouts-direct;
 const reachable=next(abandoned,eligible), recovered=next(reachable,recovery);
 const total=direct+recovered, missed=contacts-attended;
 const expectedRate=intent/100*checkout/100*(purchase/100+(1-purchase/100)*eligible/100*recovery/100);
 return {steps:[contacts,attended,interested,checkouts,direct],abandoned,reachable,recovered,total,
  values:[total,contacts?total/contacts*100:0,total*ticket,Math.round(missed*expectedRate),missed*cost,recovered]};
}
function ecommerceDelta(before,after,inverse){
 if(before===after)return {tone:'same',label:''};
 const up=after>before;
 const change=Math.abs(after-before);
 const percent=before?change*100/before:null;
 const amount=percent===null?change.toLocaleString('es-CL'):(percent<0.1?'<0,1':percent.toLocaleString('es-CL',{maximumFractionDigits:1}))+' %';
 return {tone:up!==inverse?'good':'bad',label:(up?'↑ ':'↓ ')+amount};
}
function setupEcommerce(body,options={}){
 const fields=['Contactos nuevos al mes','Ticket promedio por compra (USD)','Costo promedio por contacto (USD)','Contactos atendidos (%)','Atendidos con intención de compra (%)','Interesados que inician checkout (%)','Checkouts pagados directamente (%)','Carritos abandonados contactables (%)','Carritos contactables recuperados (%)'];
 const tips=[
  'Cantidad de contactos conversacionales únicos que recibes al mes desde anuncios, canales orgánicos y otros canales.',
  'Monto promedio de una compra pagada, en dólares estadounidenses.',
  'Inversión promedio por contacto captado, en USD. Incluye contactos orgánicos si usas un costo promedio combinado.',
  '% de todos los contactos recibidos al mes que logras atender. Ejemplo: 70 de cada 100.',
  '% de los contactos atendidos que muestran intención de comprar. No es sobre el total de contactos.',
  '% de los interesados en comprar que llegan a iniciar el proceso de pago.',
  '% de quienes inician checkout que pagan directamente, antes de cualquier recuperación.',
  '% de los carritos que abandonaron el checkout que puedes contactar con autorización.',
  '% de los carritos abandonados contactables que terminan en una compra pagada gracias al flujo de recuperación.'
 ];
 const stages=['Captación','Atendidos','Interesados','Inician checkout','Compra directa'];
 const lossLabels=['Sin atender','Sin intención','Sin checkout','Abandonan'];
 const help=[
  ['Desk + Integraciones','Centraliza oportunidades','Recibe contactos desde anuncios, WhatsApp, Instagram, web y canales orgánicos.'],
  ['Studio + Desk','Responde a todos','Atiende al instante, 24/7, y deriva al equipo con contexto. ¿Cuántas ventas se te escapan por no responder?'],
  ['Studio','Asesora y convierte','Recomienda productos, consulta stock y resuelve dudas de precio, talla o despacho.'],
  ['Studio + Integraciones','Facilita el checkout','Comparte el enlace al carrito o checkout y reduce fricción antes del pago.'],
  ['Integraciones + Analítica','Confirma la compra','Concilia el pedido pagado de la tienda con el contacto para medir resultados.']
 ];
 const defaults=[10000,80,2,70,50,60,40,50,0], max=[1e7,1e8,1e8,100,100,100,100,100,100];
 const metrics=['Compras totales','Conversión total','Ingresos estimados','Ventas perdidas¹','Costo sin atención','Recuperadas con Engage'];
 const fmt=n=>n.toLocaleString('es-CL',{maximumFractionDigits:2});
 const val=(v,i)=>i===1?fmt(v)+'%':i===2||i===4?'USD '+fmt(v):fmt(v);
 const markup=[
 '<div class="br-sales ec-sales"><form><div class="bs-row"><strong>Escenario actual del cliente</strong>'+(options.toolbar||"")+'</div>',
 '<div class="bs-fields">'+fields.map((f,i)=>'<div class="ec-field"><div class="ec-field-label"><label for="ec-field-'+i+'">'+f+'</label><span class="ec-field-help"><button type="button" aria-label="Ayuda: '+f+'" aria-describedby="ec-tip-'+i+'">?</button><span id="ec-tip-'+i+'" class="ec-tip" role="tooltip">'+tips[i]+'</span></span></div><input id="ec-field-'+i+'" aria-describedby="ec-tip-'+i+'" type="number" required min="'+(i===0?1:0)+'" max="'+max[i]+'" step="'+(i===1||i===2?'0.01':'1')+'" value="'+defaults[i]+'"></div>').join('')+'</div>',
 '<div class="bs-row"><span>Usa contactos conversacionales únicos, no visitas web anónimas. Ejemplo mensual editable.</span><button class="bs-primary">Ver simulación ↓</button></div></form>',
 '<div class="bs-output" inert><div class="bs-grid">'+metrics.map((m,i)=>'<div>'+m+'<b></b><small></small>'+([2,3,5].includes(i)?'<span class="bs-delta"></span>':'')+'</div>').join('')+'</div>',
 '<small>¹ Ventas potenciales si los contactos sin atención convirtieran igual que los atendidos. No es una pérdida comprobada.</small>',
 '<div class="bs-row"><strong tabindex="-1">Simulación</strong><button data-reset>Restablecer al escenario actual</button></div>',
 '<div class="bs-funnel" aria-label="Embudo de ventas Ecommerce">'+stages.map((s,i)=>'<div class="bs-phase"><div class="bs-step"><strong>'+s+'</strong><i aria-hidden="true"></i><b></b>'+(i?'<output></output> <button aria-label="Restablecer '+s+'" data-stage="'+(i-1)+'">↺</button><input type="range" aria-label="'+fields[i+2]+'" min="0" max="100" step="1"><div class="bs-loss"><em></em><small>'+lossLabels[i-1]+' · <span></span></small></div>':'<small>Ads + contacto orgánico</small>')+'</div><article class="bs-help" aria-label="Aporte de Adereso en '+s+'"><span>'+help[i][0]+'</span><strong>'+help[i][1]+'</strong><p>'+help[i][2]+'</p></article></div>').join('')+'</div>',
 '<section class="ec-recovery" aria-label="Recuperación con Engage"><div class="ec-recovery-head"><div><span class="ec-tag">Engage + Studio</span><h3>Recuperación de carritos abandonados</h3><p>Del checkout abandonado a una nueva oportunidad de compra.</p></div><div class="ec-origin"><b data-ec="abandoned"></b><small>Carritos abandonados ↑</small></div></div>',
 '<div class="ec-branch"><div><strong>Carritos contactables</strong><b data-ec="reachable"></b><div class="ec-range-label"><output></output><button data-stage="4" aria-label="Restablecer carritos contactables">↺</button></div><input type="range" aria-label="Carritos contactables (%)" min="0" max="100"></div><span class="ec-arrow" aria-hidden="true">→</span><div><strong>Recuperados y pagados</strong><b data-ec="recovered"></b><div class="ec-range-label"><output></output><button data-stage="5" aria-label="Restablecer recuperación">↺</button></div><input type="range" aria-label="Recuperación (%)" min="0" max="100"></div><span class="ec-arrow" aria-hidden="true">↗</span><div class="ec-total"><strong>Compras totales</strong><b data-ec="total"></b><small data-ec="sum"></small></div></div>',
 '<div class="ec-discovery"><div><strong>Engage · Reactiva</strong><p>Detecta el abandono por integración y contacta por WhatsApp a quienes tengan autorización para recibir mensajes.</p></div><div><strong>Studio · Resuelve y convierte</strong><p>Resuelve objeciones y facilita retomar el checkout. La integración confirma el pedido pagado, sin duplicar compras directas.</p></div></div></section>',
 (options.actions||"")+'<span role="status"></span></div></div>'
 ].join('');
 body.innerHTML=markup;
 const one=s=>body.querySelector(s),all=s=>Array.from(body.querySelectorAll(s));
 const inputs=all('input[type=number]'), sliders=all('input[type=range]'), panel=one('.bs-output'), status=one('[role=status]');
 let base=defaults.slice();
 const rates=()=>sliders.map(s=>s.valueAsNumber);
 const current=()=>({base:base.slice(),rates:rates()});
 const valid=(a,n)=>Array.isArray(a)&&a.length===n&&a.every((v,i)=>Number.isFinite(v)&&v>=0&&v<=(n===6?100:max[i])&&(n===9&&(i===1||i===2)?Math.abs(v*100-Math.round(v*100))<1e-5:Number.isInteger(v))&&(n===6||i!==0||v>0));
 function render(){
  const before=ecommerceProjection(base), after=ecommerceProjection([...base.slice(0,3),...rates()]);
  all('.bs-grid b').forEach((b,i)=>{
   b.textContent=val(after.values[i],i);b.nextElementSibling.textContent='Actual · '+val(before.values[i],i);
   if(i===3)b.nextElementSibling.textContent+=' · Potencial USD '+fmt(after.values[3]*base[1]);
   const chip=b.parentElement.querySelector('.bs-delta');
   if(chip){const d=ecommerceDelta(before.values[i],after.values[i],i===3);chip.dataset.tone=d.tone;chip.textContent=d.label;}
  });
  all('.bs-step b').forEach((b,i)=>{
   b.textContent=fmt(after.steps[i]);
   if(i){const phase=b.closest('.bs-step');phase.querySelector('output').textContent=rates()[i-1]+'%';
    phase.querySelector('.bs-loss em').textContent=fmt(after.steps[i-1]-after.steps[i]);
    phase.querySelector('.bs-loss span').textContent=(100-rates()[i-1])+'%';}
  });
  all('.ec-branch output').forEach((o,i)=>o.textContent=rates()[i+4]+'%');
  for(const key of ['abandoned','reachable','recovered','total'])one('[data-ec='+key+']').textContent=fmt(after[key]);
  one('[data-ec=sum]').textContent=fmt(after.steps[4])+' directas + '+fmt(after.recovered)+' recuperadas';
 }
 function reset(r=base.slice(3)){sliders.forEach((s,i)=>s.value=r[i]);render()}
 function dirty(){options.dirty?.();status.textContent=''}
 function reveal(r,scroll=true){base=inputs.map(e=>e.valueAsNumber);reset(r);panel.inert=false;if(scroll)panel.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
 reset();
 one('form').oninput=e=>{if(inputs.includes(e.target)){panel.inert=true;dirty()}};
 one('form').onsubmit=e=>{e.preventDefault();if(!valid(inputs.map(x=>x.valueAsNumber),9))return;reveal(panel.inert?undefined:rates())};
 panel.oninput=ev=>{if(sliders.includes(ev.target)){dirty();render()}};
 one('[data-reset]').onclick=()=>{reset();dirty()};
 all('[data-stage]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.stage);sliders[i].value=base[i+3];dirty();render()});
 function restore(row){
  if(!row||!valid(row.base,9)||!valid(row.rates,6))return false;
  inputs.forEach((el,i)=>el.value=row.base[i]);reveal(row.rates,false);return true;
 }
 if(options.initial&&!restore(options.initial)){body.textContent='El escenario no es válido.';return null}
 if(options.change){
  const keys=['contacts','ticket','cost','attention','intent','checkout','purchase','eligible','recovery'];
  function notify(changes){
   const [attention,intent,checkout,purchase,eligible,recovery]=rates();
   const p=ecommerceProjection([...base.slice(0,3),...rates()]);
   options.change({changes,rates:{attention,intent,checkout,purchase,eligible,recovery},sales:p.total,revenue:Math.round(p.values[2]*100)/100,recovered:p.recovered});
  }
  sliders.forEach((s,i)=>s.onchange=()=>notify([keys[i+3]]));
  panel.addEventListener('click',ev=>{if(ev.target.closest('[data-reset],[data-stage]'))notify(['reset'])});
  const changes=new Set();
  inputs.forEach((el,i)=>el.onchange=()=>changes.add(keys[i]));
  one('form').addEventListener('submit',()=>{if(changes.size&&!panel.inert)notify([...changes]);changes.clear()});
 }
 return {restore,current,valid,fmt,val,fields,metrics,stages,one,status};
}
`;
export const ecommerceStyle = String.raw`
 .ec-sales .bs-fields{grid-template-columns:repeat(3,minmax(0,1fr))}
 .ec-sales .bs-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
 .ec-sales .bs-step strong{font-size:clamp(11px,1.25cqw,14px);white-space:nowrap}
 .ec-sales .bs-phase:last-child .bs-loss em{color:#82e6b2}
 .ec-recovery{position:relative;margin:34px 0 20px;padding:clamp(14px,2cqw,24px);border:1px solid #55dba678;border-radius:18px;background:linear-gradient(115deg,#152a25,#1b2224);box-shadow:0 8px 32px #0003}
 .ec-recovery:before{content:'';position:absolute;right:20%;bottom:100%;height:34px;border-left:2px dashed #55dba6}
 .ec-recovery-head{display:flex;justify-content:space-between;gap:16px;align-items:center;flex-wrap:wrap}
 .ec-tag{color:#86e6b5;font-weight:600;display:block;margin-bottom:5px}
 .ec-sales .ec-recovery h3{color:#fff;font:600 clamp(18px,2.2cqw,24px)/1.2 var(--font-head);margin-bottom:6px}
 .ec-origin{border:1px solid #55dba64a;border-radius:12px;padding:9px 14px;text-align:right}
 .ec-origin b,.ec-branch b{display:block;font:600 clamp(23px,2.5cqw,32px)/1.2 var(--font-head);color:#86e6b5;margin:5px 0}
 .ec-branch{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:10px;margin:18px 0}
 .ec-branch>div{padding:14px;background:#101b19;border:1px solid #55dba633;border-radius:12px;min-width:0;color:#e8f6ee}
 .ec-branch strong{font-size:13px}
 .ec-branch .ec-total{border-color:#55dba6;background:#19402e}
 .ec-arrow{font-size:28px;color:#82e6b2}
 .ec-range-label{display:flex;gap:8px;align-items:center;margin:5px 0}
 .ec-range-label output{color:#86e6b5;font-weight:600}
 .ec-branch input[type=range]{accent-color:#82e6b2}
 .ec-discovery{display:grid;grid-template-columns:1fr 1fr;gap:10px}
 .ec-discovery>div{padding:12px;border:1px solid #55dba62b;border-radius:12px}
 .ec-discovery strong{color:#86e6b5}
 .ec-discovery p{margin-top:5px}
 @container(max-width:630px){
 .ec-sales .bs-fields,.ec-sales .bs-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 .ec-branch{grid-template-columns:1fr;gap:5px}
 .ec-arrow{transform:rotate(90deg);justify-self:center}
 .ec-origin{text-align:left}
 .ec-discovery{grid-template-columns:1fr}
 .ec-recovery:before{right:14%}
 }


.ec-field{position:relative;display:flex;flex-direction:column;justify-content:flex-end;gap:6px;min-width:0}
.ec-field-label{display:flex;align-items:center;gap:6px;min-width:0}
.ec-field-help{position:static;flex:0 0 auto;display:inline-flex}
.br-sales .ec-field-help button{padding:0;width:22px;height:22px;border-radius:50%;font-size:13px;line-height:1;color:#edce7a;cursor:help}
.ec-field-help .ec-tip{display:none;position:absolute;z-index:20;bottom:calc(100% + 8px);right:0;width:min(260px,70vw);padding:10px 12px;background:#30343b;color:#fff;border:1px solid #ffffff32;border-radius:9px;box-shadow:0 6px 20px #0009;font:400 13px/1.4 var(--font-body);text-wrap:pretty}
.ec-field-help:hover .ec-tip,.ec-field-help:focus-within .ec-tip{display:block}
.ec-field:nth-child(3n+1) .ec-tip{right:auto;left:0}
@container(max-width:630px){.ec-field:nth-child(3n+1) .ec-tip{right:0;left:auto}.ec-field:nth-child(2n+1) .ec-tip{right:auto;left:0}}
`;
