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
function mountEcommerce(body){
 const fields=['Contactos captados','Ticket medio (USD)','Costo medio por contacto (USD)','Atención (%)','Intención (%)','Checkout (%)','Compra directa (%)','Carritos contactables (%)','Recuperación (%)'];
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
 '<div class="br-sales ec-sales"><form><div class="bs-row"><strong>Escenario actual del cliente</strong><select aria-label="Abrir escenario guardado"><option value="">Mis escenarios</option></select></div>',
 '<div class="bs-fields">'+fields.map((f,i)=>'<label>'+f+'<input type="number" required min="'+(i===0?1:0)+'" max="'+max[i]+'" step="'+(i===1||i===2?'0.01':'1')+'" value="'+defaults[i]+'"></label>').join('')+'</div>',
 '<div class="bs-row"><span>Usa contactos conversacionales únicos, no visitas web anónimas. Ejemplo mensual editable.</span><button class="bs-primary">Ver simulación ↓</button></div></form>',
 '<div class="bs-output" inert><div class="bs-grid">'+metrics.map((m,i)=>'<div>'+m+'<b></b><small></small>'+([2,3,5].includes(i)?'<span class="bs-delta"></span>':'')+'</div>').join('')+'</div>',
 '<small>¹ Ventas potenciales si los contactos sin atención convirtieran igual que los atendidos. No es una pérdida comprobada.</small>',
 '<div class="bs-row"><strong tabindex="-1">Simulación</strong><button data-reset>Restablecer al escenario actual</button></div>',
 '<div class="bs-funnel" aria-label="Embudo de ventas Ecommerce">'+stages.map((s,i)=>'<div class="bs-phase"><div class="bs-step"><strong>'+s+'</strong><i aria-hidden="true"></i><b></b>'+(i?'<output></output> <button aria-label="Restablecer '+s+'" data-stage="'+(i-1)+'">↺</button><input type="range" aria-label="'+fields[i+2]+'" min="0" max="100" step="1"><div class="bs-loss"><em></em><small>'+lossLabels[i-1]+' · <span></span></small></div>':'<small>Ads + contacto orgánico</small>')+'</div><article class="bs-help" aria-label="Aporte de Adereso en '+s+'"><span>'+help[i][0]+'</span><strong>'+help[i][1]+'</strong><p>'+help[i][2]+'</p></article></div>').join('')+'</div>',
 '<section class="ec-recovery" aria-label="Recuperación con Engage"><div class="ec-recovery-head"><div><span class="ec-tag">Engage + Studio</span><h3>Recuperación de carritos abandonados</h3><p>Del checkout abandonado a una nueva oportunidad de compra.</p></div><div class="ec-origin"><b data-ec="abandoned"></b><small>Carritos abandonados ↑</small></div></div>',
 '<div class="ec-branch"><div><strong>Carritos contactables</strong><b data-ec="reachable"></b><div class="ec-range-label"><output></output><button data-stage="4" aria-label="Restablecer carritos contactables">↺</button></div><input type="range" aria-label="Carritos contactables (%)" min="0" max="100"></div><span class="ec-arrow" aria-hidden="true">→</span><div><strong>Recuperados y pagados</strong><b data-ec="recovered"></b><div class="ec-range-label"><output></output><button data-stage="5" aria-label="Restablecer recuperación">↺</button></div><input type="range" aria-label="Recuperación (%)" min="0" max="100"></div><span class="ec-arrow" aria-hidden="true">↗</span><div class="ec-total"><strong>Compras totales</strong><b data-ec="total"></b><small data-ec="sum"></small></div></div>',
 '<div class="ec-discovery"><div><strong>Engage · Reactiva</strong><p>Detecta el abandono por integración y contacta por WhatsApp a quienes tengan autorización para recibir mensajes.</p></div><div><strong>Studio · Resuelve y convierte</strong><p>Resuelve objeciones y facilita retomar el checkout. La integración confirma el pedido pagado, sin duplicar compras directas.</p></div></div></section>',
 '<div class="bs-row bs-actions"><input type="text" maxlength="64" placeholder="Nombre del escenario" aria-label="Nombre del escenario"><button data-save>Guardar escenario</button><button data-export>Copiar PNG</button></div><span role="status"></span></div></div>'
 ].join('');
 body.innerHTML=markup;
 const one=s=>body.querySelector(s),all=s=>Array.from(body.querySelectorAll(s));
 const inputs=all('input[type=number]'), sliders=all('input[type=range]'), panel=one('.bs-output'), status=one('[role=status]');
 const list=one('select'), name=one('input[type=text]');
 const owner=window.parent.frameElement?.dataset.scenarioOwner, key='br-ecommerce:v1:'+owner;
 let base=defaults.slice(), saved=[];
 const rates=()=>sliders.map(s=>s.valueAsNumber);
 const current=()=>({base:base.slice(),rates:rates()});
 const valid=(a,n)=>Array.isArray(a)&&a.length===n&&a.every((v,i)=>Number.isFinite(v)&&v>=0&&v<=(n===6?100:max[i])&&(n===9&&(i===1||i===2)?Math.abs(v*100-Math.round(v*100))<1e-5:Number.isInteger(v))&&(n===6||i!==0||v>0));
 function render(){
  const before=ecommerceProjection(base), after=ecommerceProjection([...base.slice(0,3),...rates()]);
  all('.bs-grid b').forEach((b,i)=>{
   b.textContent=val(after.values[i],i);b.nextElementSibling.textContent='Actual · '+val(before.values[i],i);
   if(i===3)b.nextElementSibling.textContent+=' · Potencial USD '+fmt(after.values[3]*base[1]);
   const chip=b.parentElement.querySelector('.bs-delta');
   if(chip){const d=salesDelta(before.values[i],after.values[i],i===3);chip.dataset.tone=d.tone;chip.textContent=d.label;}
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
 function dirty(){list.value='';status.textContent=''}
 function reveal(r,scroll=true){base=inputs.map(e=>e.valueAsNumber);reset(r);panel.inert=false;if(scroll)panel.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
 reset();
 one('form').oninput=e=>{if(inputs.includes(e.target)){panel.inert=true;dirty()}};
 one('form').onsubmit=e=>{e.preventDefault();if(!valid(inputs.map(x=>x.valueAsNumber),9))return;reveal(panel.inert?undefined:rates())};
 panel.oninput=()=>{dirty();render()};
 one('[data-reset]').onclick=()=>{reset();dirty()};
 all('[data-stage]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.stage);sliders[i].value=base[i+3];dirty();render()});
 function read(){
  if(!owner)throw Error();
  return JSON.parse(localStorage.getItem(key)||'[]').filter(r=>r&&typeof r.title==='string'&&valid(r.base,9)&&valid(r.rates,6));
 }
 function menu(rows){saved=rows;list.length=1;rows.forEach((r,i)=>list.add(new Option(r.title+' · '+new Date(r.time).toLocaleString('es-CL'),String(i))));list.options[0].textContent='Mis escenarios ('+rows.length+')'}
 try{menu(read())}catch{list.disabled=true}
 list.onchange=()=>{if(list.value==='')return;const row=saved[Number(list.value)];name.value=row.title;inputs.forEach((e,i)=>e.value=row.base[i]);reveal(row.rates)};
 one('[data-save]').onclick=()=>{if(!name.value.trim()){status.textContent='Escribe un nombre para el escenario.';name.focus();return}
  try{const rows=[{title:name.value.trim(),time:Date.now(),...current()},...read()].slice(0,100);localStorage.setItem(key,JSON.stringify(rows));menu(rows);list.value='0';status.textContent='Guardado en este navegador.'}
  catch{status.textContent='No se pudo guardar. Usa Copiar PNG.'}};
 one('[data-export]').onclick=async()=>{
  const before=ecommerceProjection(base),after=ecommerceProjection([...base.slice(0,3),...rates()]);
  const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=1500;const c=canvas.getContext('2d');
  function line(t,x,y,size=29,color='#f7f8fa',width=1420){c.fillStyle=color;c.font='500 '+size+'px Arial';c.fillText(t,x,y,width)}
  c.fillStyle='#111419';c.fillRect(0,0,1600,1500);const gold='#ffda68',green='#79e6b0';
  line('adereso.ai    /    ECOMMERCE',80,78,26,gold);line('Simulación de ventas',80,150,52);
  line('Escenario actual',760,225,30);line('Simulación',1170,225,30,gold);
  [...fields,...metrics].forEach((f,i)=>{const y=281+57*i;if(i%2===0){c.fillStyle='#20242b';c.fillRect(60,y-39,1480,53)}
   const cell=(p,r)=>i<3?fmt(base[i]):i<9?fmt(r[i-3])+'%':val(p.values[i-9],i-9);
   line(f,80,y,25,'#f7f8fa',650);line(cell(before,base.slice(3)),760,y,26,'#f7f8fa',380);line(cell(after,rates()),1170,y,26,gold,350)});
  line('Flujo de ventas',80,1200,30,gold);
  line(stages.map((s,i)=>s+' '+fmt(after.steps[i])).join('   →   '),80,1244,26,'#f7f8fa');
  line('Engage: '+fmt(after.abandoned)+' abandonados  →  '+fmt(after.reachable)+' contactables  →  '+fmt(after.recovered)+' recuperados',80,1300,28,green);
  line('Compras totales: '+fmt(after.total)+'  ('+fmt(after.steps[4])+' directas + '+fmt(after.recovered)+' recuperadas)',80,1350,30,green);
  line('¹ Estimación de potencial perdido bajo la misma conversión; proyección sujeta a supuestos.',80,1435,22);
  try{await navigator.clipboard.write([new ClipboardItem({'image/png':new Promise((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(),'image/png'))})]);status.textContent='PNG copiado.'}
  catch{const a=document.createElement('a');a.download='simulacion-ecommerce-'+Date.now()+'.png';a.href=canvas.toDataURL();a.click();status.textContent='PNG descargado.'}
 };
}
`;
