import { createHash, randomBytes } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { supabaseAdmin } from '../integrations/supabase/client.server';
import { calculatorCrm, commercialDeal } from './calculator-crm.server';
import { readTicket } from './hub-gateway';
import { verifyHubIdentity } from './hub-auth.server';
import { RoiError } from './roi-sharing';
import { ecommerceScript, ecommerceStyle } from './ecommerce-model';

const simulator = 'https://simulador-inmobiliario-adereso.adereso-3974.chatgpt.site';
const caseKeys = ['automotriz','ecommerce'] as const;
const db = supabaseAdmin as unknown as SupabaseClient;
const rate = z.number().int().min(0).max(100);
const snapshot = z.object({
 changes: z.array(z.enum(['leads','ticket','cpl','contacto','agenda','asistencia','compra','reset'])).min(1).max(8),
 rates: z.object({ contacto: rate, agenda: rate, asistencia: rate, compra: rate }).strict(),
 sales: z.number().int().min(0).max(1e7),
 revenue: z.number().int().min(0).max(1e15),
}).strict();
const token = z.string().regex(/^[a-f0-9]{64}$/);
const eventHeader = { token, sessionId: z.string().uuid(), eventId: z.string().uuid() };
const eventInput = z.discriminatedUnion('kind', [
 z.object({ ...eventHeader, kind: z.literal('open'), snapshot: z.null() }).strict(),
 z.object({ ...eventHeader, kind: z.literal('scenario'), snapshot }).strict(),
]);

const ecommerceSnapshot = z.object({
 changes: z.array(z.enum(['contacts','ticket','cost','attention','intent','checkout','purchase','eligible','recovery','reset'])).min(1).max(10),
 rates: z.object({ attention: rate, intent: rate, checkout: rate, purchase: rate, eligible: rate, recovery: rate }).strict(),
 sales: z.number().int().min(0).max(1e7),
 revenue: z.number().min(0).max(1e15),
 recovered: z.number().int().min(0).max(1e7),
}).strict().refine(value=>value.recovered<=value.sales);
const ecommerceEventInput = z.discriminatedUnion('kind', [
 z.object({ ...eventHeader, kind: z.literal('open'), snapshot: z.null() }).strict(),
 z.object({ ...eventHeader, kind: z.literal('scenario'), snapshot: ecommerceSnapshot }).strict(),
]);
const shareInput = z.object({
 requestId: z.string().uuid(), caseKey: z.enum(caseKeys), dealId: z.string().regex(/^\d{1,20}$/),
}).strict();
const feedbackInput = z.object({
 requestId: z.string().uuid(),
 body: z.string().trim().min(1).max(1000),
}).strict();
const feedbackFields = 'id,body,created_at,review_state';

// One calculator for the catalog, the brochure and client links. No Hub state or private actions.
export const simulatorScript = `function salesProjection([leads,ticket,cost,...rates]){
 const steps=[leads];
 let volume=leads;
 for(const rate of rates){volume*=rate/100;steps.push(Math.round(volume))}
 const missed=leads*(1-rates[0]/100);
 return {steps,values:[steps[4],100*volume/leads,steps[4]*ticket,Math.round(rates.slice(1).reduce((v,r)=>v*r/100,missed)),Math.round(missed*cost*100)/100]};
}
const lossLabels=['Sin contacto','No agendan','No asisten','No compran'];
function salesLosses(steps,rates){
 return rates.map((rate,i)=>({label:lossLabels[i],count:steps[i]-steps[i+1],percent:100-rate}));
}
function salesDelta(before,after,inverse){
 if(before===after)return {tone:'same',label:''};
 const up=after>before;
 const change=Math.abs(after-before);
 const percent=before?change*100/before:null;
 const amount=percent===null?change.toLocaleString('es-CL'):(percent<0.1?'<0,1':percent.toLocaleString('es-CL',{maximumFractionDigits:1}))+' %';
 return {tone:up!==inverse?'good':'bad',label:(up?'↑ ':'↓ ')+amount};
}
function setupSales(body,options){
 const labels=['Leads captados','Ticket medio (USD)','Costo por lead (USD)','Contacto (%)','Agenda (%)','Asistencia (%)','Cierre (%)'];
 const metrics=['Ventas estimadas','Conversión total','Ingresos estimados','Ventas perdidas¹','Costo sin contacto'];
 const stages=['Captación','Contactados','Agendan','Asisten','Compran'];
 const help=[
  ['Desk','Unifica consultas','Reúne los mensajes de todos los canales y asigna cada lead a un ejecutivo.','M3 13l3-9h12l3 9v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z M3 13h5l2 3h4l2-3h5'],
  ['Studio','Califica al instante','Responde al lead, identifica qué busca y retoma el contacto si no contesta.','M4 4h16v13H9l-5 4z M8 9h8 M8 13h5'],
  ['Studio','Agenda la visita','Ofrece dos horarios para la prueba de manejo y reserva la cita desde el chat.','M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M9 15l2 2 4-4'],
  ['Engage','Confirma la cita','Envía un recordatorio por WhatsApp y permite reagendar si el cliente no puede asistir.','M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3z M10 20q2 3 4 0'],
  ['Desk + Engage','Da seguimiento','Tras la visita, envía la cotización y acuerda con el cliente cuándo retomar la conversación.','M4 6h16v14H4z M8 6V4h8v2 M8 13l3 3 5-6']
 ];
 const defaults=[15000,25000,5,80,50,50,30];
 const max=[1e7,1e8,1e8,100,100,100,100];
 const fmt=n=>n.toLocaleString('es-CL',{maximumFractionDigits:2});
 const value=(v,i)=>i===1?fmt(v)+'%':i===2||i===4?'USD '+fmt(v):fmt(v);
 const note='¹ Estimación si los leads sin contacto convirtieran igual que los contactados.';
 body.innerHTML=\`<div class="br-sales">
 <form><div class="bs-row"><strong>Escenario actual del cliente</strong>\${options.toolbar||""}</div>
 <div class="bs-fields">\${labels.map((l,i)=>\`<label>\${l}<input type="number" required min="\${i?0:1}" max="\${max[i]}" step="\${i===2?0.01:1}" value="\${defaults[i]}"></label>\`).join('')}</div>
 <div class="bs-row"><span>Reemplaza el ejemplo con los datos del cliente o úsalo como referencia.</span><button class="bs-primary">Ver simulación ↓</button></div></form>
 <div class="bs-output" inert>
 <div class="bs-grid">\${metrics.map((m,i)=>\`<div>\${m}<b></b><small></small>\${i===2||i===3?'<span class="bs-delta"></span>':""}</div>\`).join('')}</div>
 <small>\${note}</small>
 <div class="bs-row"><strong tabindex="-1">Simulación</strong><button data-reset>Restablecer al escenario actual</button></div>
 <div class="bs-funnel" aria-label="Embudo de ventas">
 \${stages.map((s,i)=>\`<div class="bs-phase"><div class="bs-step">
  <strong>\${s}</strong><i aria-hidden="true"></i><b></b>
  \${i?\`<output></output> <button aria-label="Restablecer \${s}" data-stage="\${i}">↺</button><input type="range" aria-label="\${labels[i+2]}" min="0" max="100" step="1">
   <div class="bs-loss"><em></em><small>\${lossLabels[i-1]} · <span></span></small></div>\`:'<small>Leads captados</small>'}
 </div>
 <article class="bs-help" aria-label="Aporte de Adereso en \${s}">
  <span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="\${help[i][3]}"/></svg>\${help[i][0]}</span>
  <strong>\${help[i][1]}</strong><p>\${help[i][2]}</p>
 </article></div>\`).join('')}</div>
 \${options.actions||""}
 <span role="status"></span></div></div>\`;
 const one=s=>body.querySelector(s),all=s=>Array.from(body.querySelectorAll(s));
 const inputs=all('input[type=number]'),sliders=all('input[type=range]'),panel=one('.bs-output'),status=one('[role=status]');
 const valid=(a,n)=>Array.isArray(a)&&a.length===n&&a.every((v,i)=>Number.isFinite(v)&&(n===7&&i===2?Math.abs(v*100-Math.round(v*100))<1e-5:Number.isInteger(v))&&v>=0&&v<=(n===4?100:max[i])&&(n===4||i||Number.isInteger(v)&&v>0));
 let base=defaults.slice();
 const rates=()=>sliders.map(s=>s.valueAsNumber);
 function render(){
  const before=salesProjection(base),after=salesProjection([...base.slice(0,3),...rates()]);
  all('.bs-grid:first-child b').forEach((b,i)=>{
   b.textContent=value(after.values[i],i);
   b.nextElementSibling.textContent='Actual · '+value(before.values[i],i);
   const chip=b.parentElement.querySelector('.bs-delta');
   if(chip){
    const delta=salesDelta(before.values[i],after.values[i],i===3);
    chip.dataset.tone=delta.tone;
    chip.textContent=before.values[i]===0&&delta.label&&i===2?delta.label.replace('↑ ','↑ USD '):delta.label;
    chip.title=delta.label?(delta.tone==='good'?'Mejora':'Empeora')+' frente al escenario actual':'';
   }
  });
  const losses=salesLosses(after.steps,rates());
  all('.bs-funnel b').forEach((b,i)=>{
   b.textContent=fmt(after.steps[i]);
   if(!i)return;
   const slider=sliders[i-1];
   slider.previousElementSibling.previousElementSibling.textContent=fmt(slider.valueAsNumber)+'%';
   const loss=losses[i-1],branch=slider.nextElementSibling;
   branch.querySelector('em').textContent=fmt(loss.count);
   branch.querySelector('span').textContent=fmt(loss.percent)+'%';
  });
 }
 function reset(r=base.slice(3)){sliders.forEach((s,i)=>s.value=r[i]);render()}
 reset();
 function reveal(r){
  base=inputs.map(el=>el.valueAsNumber);reset(r);panel.inert=false;
  if(!options.initial||panel.dataset.open)one('.bs-output strong').focus({preventScroll:true});
  if(!options.initial||panel.dataset.open)panel.scrollIntoView({block:"nearest",behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});panel.dataset.open='1';
 }
 one('form').oninput=e=>{if(inputs.includes(e.target)){panel.inert=true;options.dirty?.();status.textContent=''}};
 one('form').onsubmit=e=>{e.preventDefault();reveal(panel.inert?undefined:rates())};
 function restore(row){
  if(!row||!valid(row.base,7)||!valid(row.rates,4))return false;
  inputs.forEach((el,i)=>el.value=row.base[i]);status.textContent='';reveal(row.rates);return true;
 }
 panel.oninput=()=>{status.textContent='';options.dirty?.();render()};
 one('[data-reset]').onclick=()=>{reset();status.textContent='';options.dirty?.()};
 all('[data-stage]').forEach((b,i)=>b.onclick=()=>{sliders[i].value=base[i+3];panel.oninput()});
 const current=()=>({base:base.slice(),rates:rates()});
 if(options.initial&&!restore(options.initial))body.textContent='El escenario no es válido.';
 if(options.change){
  const keys=['leads','ticket','cpl','contacto','agenda','asistencia','compra'];
  const notify=changes=>{
   const [contacto,agenda,asistencia,compra]=rates(),[sales,,revenue]=salesProjection([...base.slice(0,3),...rates()]).values;
   options.change({changes,rates:{contacto,agenda,asistencia,compra},sales,revenue});
  };
  sliders.forEach((s,i)=>s.onchange=()=>notify([keys[i+3]]));
  panel.addEventListener('click',e=>{if(e.target.closest('[data-reset],[data-stage]'))notify(['reset'])});
  const changes=new Set();
  inputs.forEach((el,i)=>el.onchange=()=>changes.add(keys[i]));
  one('form').addEventListener('submit',()=>{if(changes.size)notify([...changes]);changes.clear()});
 }
 return {restore,current,valid,fmt,metrics,labels,note,one,status};
}
`;
const simulatorStyle = `.br-sales{max-width:1280px;margin:auto;font:400 14px/1.4 var(--font-body);color:#c2c6cd}
.br-sales form,.bs-grid>div,.bs-actions{background:#1b1e23;border:1px solid #ffffff16;border-radius:15px;padding:16px}
.bs-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.bs-row strong{color:white;font:500 18px var(--font-head)}
.bs-fields,.bs-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:10px;margin:16px 0}
.bs-fields label{display:flex;flex-direction:column;justify-content:flex-end;gap:6px;font:500 clamp(12px,1.1cqw,14px)/1.25 var(--font-body);color:#eee;text-wrap:balance}
.br-sales :is(input,select,button){min-width:0;max-width:100%;box-sizing:border-box;background:#121519;border:1px solid #ffffff26;border-radius:9px;padding:9px 12px;color:white;font:inherit;color-scheme:dark}
.br-sales input{width:100%;font-size:16px}
.br-sales button{color:#ffda68}
.br-sales button.bs-primary,.br-sales button.bs-primary:hover{background:#ffda68;color:#191919;font-weight:600}
.br-sales :focus-visible{outline:2px solid #ffda68;outline-offset:2px}
.bs-output{transition:filter .38s ease,opacity .38s ease}
.bs-output[inert]{filter:blur(7px);opacity:.4;user-select:none}
.bs-grid{grid-template-columns:repeat(5,minmax(0,1fr));margin-bottom:6px}
.bs-grid>div{padding:clamp(10px,1.2cqw,17px);font-size:13px;overflow-wrap:anywhere}
.bs-grid b{display:block;font:500 clamp(18px,2cqw,27px)/1.2 var(--font-head);color:white;margin:6px 0}
.br-sales small,.br-sales p,.br-sales form span{font:400 13px/1.45 var(--font-body);color:#acb1bb;margin:0}
.bs-delta{display:table;min-height:24px;height:24px;margin-top:7px;padding:3px 8px;border-radius:7px;font-size:13px;font-weight:600;line-height:18px;font-variant-numeric:tabular-nums;white-space:nowrap}
.bs-delta[data-tone=good]{background:#36d3991c;color:#79e6b0}
.bs-delta[data-tone=bad]{background:#ff786e1c;color:#ffa198}
.bs-grid:first-child>div{min-height:133px}
.bs-grid:first-child b{font-size:clamp(17px,1.75cqw,25px);font-variant-numeric:tabular-nums}
.bs-output>.bs-row{margin-top:18px}
.bs-funnel{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));margin:24px 0 18px}
.bs-step{position:relative;text-align:center;min-width:0;height:246px;font-size:14px}
.bs-step strong,.bs-help strong{color:#f8f8fa;font-weight:600}
.bs-step i{display:block;margin:13px auto 10px;height:12px;width:12px;background:#ffda68;border-radius:50%;box-shadow:0 0 0 3px #ffda6826;position:relative;z-index:1}
.bs-phase:not(:first-child) .bs-step:before{content:'';position:absolute;top:38px;right:50%;width:100%;height:3px;background:#e7c467}
.bs-step b{display:block;color:white;font:500 clamp(18px,2cqw,26px)/1.2 var(--font-head);margin-bottom:6px}
.bs-grid:first-child>div:nth-child(3)>b,.bs-phase:last-child .bs-step>b{font-weight:700}
.bs-loss{position:absolute;left:0;top:176px;transform:translateX(-50%);width:98%;color:#ffa997}
.bs-loss:before{content:'';position:absolute;bottom:calc(100% + 7px);left:50%;height:127px;width:11px;border-right:1.5px solid #eb8b77;border-top:1.5px solid #eb8b77;border-top-right-radius:10px;margin-left:-11px;transform:translateY(-1px)}
.bs-loss:after{content:'';position:absolute;left:50%;bottom:calc(100% + 6px);width:7px;height:7px;transform:translateX(-40%) rotate(45deg);border:solid #eb8b77;border-width:0 2px 2px 0}
.bs-loss em{display:block;font:500 20px/1.3 var(--font-head)}
.bs-loss small{color:#f6bdb3;display:block}
.bs-phase{min-width:0;display:flex;flex-direction:column}
.bs-help{position:relative;flex:1;margin:22px clamp(5px,.65cqw,10px) 4px;padding:clamp(14px,1.55cqw,22px);background:#ffffff06;border:1px solid #ffffff13;border-radius:16px}
.bs-help:before{content:'';position:absolute;bottom:100%;left:50%;height:38px;border-left:1px dashed #ffffff47}
.bs-help span{display:flex;align-items:center;gap:7px;color:#e8ce80;font-weight:500;font-size:13px}
.bs-help strong{display:block;margin:14px 0 7px;font:500 clamp(16px,1.45cqw,19px)/1.2 var(--font-head);text-wrap:balance}
.br-sales .bs-help p{color:#bdc1ca;line-height:1.55;text-wrap:pretty}
@container(min-width:761px) and (max-width:970px){.bs-help{padding:12px;margin-inline:4px}.bs-help span{font-size:12px;gap:4px}}
@container(max-width:760px){
 .bs-phase{position:relative;padding-bottom:26px}
 .bs-phase:not(:last-child):before{content:'';position:absolute;left:5px;top:10px;bottom:-10px;width:2px;background:#e7c467}
 .bs-phase:not(:first-child) .bs-step:before{display:none}
 .bs-help{margin:0 0 0 24px;padding:16px}
 .bs-help:before{height:18px;left:18px}
 .bs-help strong{margin-top:8px}
}
.br-sales input[type=range]{display:block;accent-color:#ffda68;padding:0;cursor:pointer}
.bs-funnel input[type=range]{width:70%;margin:10px auto}
@container(max-width:760px){
 .bs-funnel{display:block;margin-left:6px}
 .bs-step{height:auto;min-height:95px;text-align:left;padding:0 0 20px 24px}
 .bs-phase:not(:first-child) .bs-step:before{height:100%;left:5px;top:10px;width:2px;transform:translateY(-100%)}
 .bs-step i{position:absolute;left:0;top:4px;margin:0}
 .bs-step b{font-size:19px}
 .bs-funnel input[type=range]{width:46%;margin:6px 0}
 .bs-loss{left:auto;right:0;top:14px;text-align:right;transform:none;width:45%}
 .bs-loss:before{left:auto;right:0;bottom:calc(100% + 7px);width:86%;height:13px;border-top:0;border-bottom:1px solid #eb8b77;border-radius:0 0 0 10px;border-left:1px solid #eb8b77;border-right:none}
 .bs-loss:after{left:auto;right:0;bottom:calc(100% + 4px);transform:rotate(-45deg)}
}
.bs-funnel output,.br-sales [role=status]{color:#ffda68}
.br-sales button[data-stage]{padding:3px 9px;margin-left:6px}

.bs-actions button{background:#24272d;color:#ebedf1;border:1px solid #ffffff21;font-weight:500;transition:background .18s,border-color .18s}
.bs-actions button:hover,.bs-actions button:focus-visible{background:#32363e;border-color:#ffffff45}
.bs-actions button:active{background:#191c21}
.bs-actions input{flex:1 1 200px}
.br-sales [role=status]{display:block;margin-top:8px}
@container(max-width:990px){.bs-fields{grid-template-columns:repeat(4,minmax(0,1fr))}.bs-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@container(max-width:630px){.bs-fields,.bs-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.bs-funnel{grid-template-columns:1fr}.br-sales form{padding:10px}.bs-fields label{font-size:12px}.br-sales input{padding:8px}}
@media(prefers-reduced-motion:reduce){.bs-output{transition:none}}
`;
const publicScript = `
${simulatorScript}

(() => {
 const [token,scenario]=location.hash.slice(1).split('~');
 if(!/^[a-f0-9]{64}$/.test(token)) return;
 const frame=document.querySelector('iframe');
 let sessionId=crypto.randomUUID();
 try {
  const key='case-session:'+token;
  sessionId=sessionStorage.getItem(key)||sessionId;
  sessionStorage.setItem(key,sessionId);
 } catch {}
 const openId=crypto.randomUUID();
 let opened;
 async function record(kind,snapshot,eventId=crypto.randomUUID()) {
  try {
   const response=await fetch('/api/casos/automotriz/eventos',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',keepalive:true,body:JSON.stringify({token,sessionId,eventId,kind,snapshot})});
   return response.ok;
  } catch { return false; }
 }
 const open=()=>opened??=record('open',null,openId).then(success=>{if(!success)opened=undefined;return success;});
 if(scenario){
  const parts=scenario.split(',').map(Number);
  frame.remove();
  const root=document.createElement('main');
  document.body.append(root);
  if(parts.length!==11||!/^[0-9.,]+$/.test(scenario)){root.textContent='El escenario no es válido.';return}
  setupSales(root,{initial:{base:parts.slice(0,7),rates:parts.slice(7)},change:async snapshot=>{
   if(document.visibilityState==='visible'&&await open())record('scenario',snapshot);
  }});
  const visit=()=>{if(document.visibilityState==='visible'&&root.querySelector('form'))open()};
  document.addEventListener('visibilitychange',visit);visit();return;
 }
 let ready=false;
 function activate(){
  if(!ready||document.visibilityState!=='visible')return;
  open();
  frame.contentWindow?.postMessage({type:'adereso:case-activity-ready/v1'},'${simulator}');
 }
 frame.addEventListener('load',()=>{ready=true;activate();});
 document.addEventListener('visibilitychange',activate);
 addEventListener('message',async event=>{
  if(event.origin!=='${simulator}'||event.source!==frame.contentWindow||document.visibilityState!=='visible')return;
  if(event.data?.type==='adereso:case-child-ready/v1'){ready=true;activate();return;}
  if(event.data?.type==='adereso:case-scenario/v1' && await open()) record('scenario',event.data.snapshot);
 });
 frame.src='${simulator}/';
})();
`;
const scriptHash = createHash('sha256').update(publicScript).digest('base64');
const publicDocument = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Simulador automotriz · Adereso</title><style>body{margin:0;background:#0e0f12;color:#d4d4d8;font:14px/1.4 system-ui;min-height:100dvh;display:grid;grid-template-rows:auto 1fr}body>p{margin:0;padding:.7rem 1rem;border-bottom:1px solid #303136}iframe{display:block;width:100%;height:100%;border:0;min-height:75dvh}*{box-sizing:border-box}main{container-type:inline-size;padding:18px;--font-head:system-ui;--font-body:system-ui}button{cursor:pointer}${simulatorStyle}</style></head><body><p>Este enlace registra aperturas y los resultados de los escenarios que simules. Adereso puede ver esa actividad asociada al negocio.</p><iframe title="Simulador automotriz" referrerpolicy="no-referrer"></iframe><script>${publicScript}</script></body></html>`;


const ecommercePublicScript = `
${ecommerceScript}
(() => {
 const root=document.querySelector('main');
 const [token,scenario]=location.hash.slice(1).split('~');
 if(!/^[a-f0-9]{64}$/.test(token)||!scenario||location.hash.slice(1).split('~').length!==2){
  root.textContent='El enlace o escenario no es válido.';return;
 }
 const parts=scenario.split(',').map(Number);
 if(parts.length!==15||scenario.split(',').some(x=>!/^\\d+(?:\\.\\d+)?$/.test(x))){root.textContent='El escenario no es válido.';return}
 let sessionId=crypto.randomUUID();
 try{
  const key='case-session:'+token;
  sessionId=sessionStorage.getItem(key)||sessionId;sessionStorage.setItem(key,sessionId);
 }catch{}
 const openId=crypto.randomUUID();let opened;
 async function record(kind,snapshot,eventId=crypto.randomUUID()){
  try{
   const response=await fetch('/api/casos/ecommerce/eventos',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',keepalive:true,body:JSON.stringify({token,sessionId,eventId,kind,snapshot})});
   return response.ok;
  }catch{return false}
 }
 const open=()=>opened??=record('open',null,openId).then(success=>{if(!success)opened=undefined;return success});
 const model=setupEcommerce(root,{initial:{base:parts.slice(0,9),rates:parts.slice(9)},change:async snapshot=>{
  if(document.visibilityState==='visible'&&await open())record('scenario',snapshot);
 }});
 if(!model)return;
 const visit=()=>{if(document.visibilityState==='visible')open()};
 document.addEventListener('visibilitychange',visit);visit();
})();
`;
const ecommerceScriptHash = createHash('sha256').update(ecommercePublicScript).digest('base64');
const ecommercePublicDocument = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Simulador Ecommerce · Adereso</title><style>body{margin:0;background:#0e0f12;color:#d4d4d8;font:14px/1.4 system-ui;min-height:100dvh}body>p{margin:0;padding:.7rem 1rem;border-bottom:1px solid #303136}*{box-sizing:border-box}main{container-type:inline-size;padding:18px;--font-head:system-ui;--font-body:system-ui;max-width:1320px;margin:auto}button{cursor:pointer}${simulatorStyle}${ecommerceStyle}</style></head><body><p>Este enlace registra aperturas y los resultados de los escenarios que simules. Adereso puede ver esa actividad asociada al negocio.</p><main></main><script>${ecommercePublicScript}</script></body></html>`;

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
async function input(request: Request, maxBytes = 4096) {
 const stream = request.body?.getReader();
 if (!stream) throw new RoiError(400, 'invalid_input');
 const decoder = new TextDecoder();
 let size = 0, raw = '';
 while (true) {
  const item = await stream.read();
  if (item.done) break;
  size += item.value.byteLength;
  if (size > maxBytes) { await stream.cancel(); throw new RoiError(413, 'invalid_input'); }
  raw += decoder.decode(item.value, { stream: true });
 }
 try { return JSON.parse(raw + decoder.decode()); } catch { throw new RoiError(400, 'invalid_input'); }
}
function check(error: unknown) { if (error) throw new RoiError(503, 'case_storage_unavailable'); }

export async function handleCaseSharingRequest(request: Request): Promise<Response | null> {
 const url = new URL(request.url);
 if (['/casos/ecommerce/model.js','/casos/ecommerce/model.css'].includes(url.pathname)) {
  if (!['GET','HEAD'].includes(request.method)) return json({error:'method_not_allowed'},405);
  const script=url.pathname.endsWith('.js');
  return new Response(request.method==='HEAD'?null:script?ecommerceScript:ecommerceStyle,{headers:{
   'Content-Type':script?'text/javascript; charset=utf-8':'text/css; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
  }});
 }
 if (['/casos/automotriz/model.js','/casos/automotriz/model.css'].includes(url.pathname)) {
  if (!['GET','HEAD'].includes(request.method)) return json({error:'method_not_allowed'},405);
  const script=url.pathname.endsWith('.js');
  return new Response(request.method==='HEAD'?null:script?simulatorScript:simulatorStyle,{headers:{
   'Content-Type':script?'text/javascript; charset=utf-8':'text/css; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
  }});
 }
 if (url.pathname === '/casos/ecommerce/') {
  if (request.method !== 'GET' && request.method !== 'HEAD') return json({error:'method_not_allowed'},405);
  return new Response(request.method==='HEAD'?null:ecommercePublicDocument,{headers:{
   'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer',
   'Content-Security-Policy':`default-src 'none'; script-src 'sha256-${ecommerceScriptHash}'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'`,
   'X-Content-Type-Options':'nosniff',
  }});
 }
 if (url.pathname === '/casos/automotriz/') {
  if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error:'method_not_allowed' },405);
  return new Response(request.method === 'HEAD' ? null : publicDocument, { headers: {
   'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store', 'Referrer-Policy':'no-referrer',
   'Content-Security-Policy':`default-src 'none'; script-src 'sha256-${scriptHash}'; style-src 'unsafe-inline'; frame-src ${simulator}; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'`,
   'X-Content-Type-Options':'nosniff',
  } });
 }
 const publicCase = caseKeys.find(key=>url.pathname === '/api/casos/'+key+'/eventos');
 const publicEvent = !!publicCase;
 if (!publicEvent && !url.pathname.startsWith('/api/hub/casos/')) return null;
 const route = publicEvent ? 'events' : url.pathname.slice('/api/hub/casos/'.length);
 const methods = { deals:'GET', shares:'GET', create:'POST', events:'POST', comments:'GET', comment:'POST' } as const;
 if (!Object.hasOwn(methods,route) || (!publicEvent && route === 'events')) return json({ error:'not_found' },404);
 if (request.method !== methods[route as keyof typeof methods]) return json({ error:'method_not_allowed' },405);
 const origin = process.env['HUB_PUBLIC_ORIGIN'] || process.env['RENDER_EXTERNAL_URL'] || url.origin;
 if (request.method === 'POST' && request.headers.get('origin') !== origin) return json({ error:'origin_not_allowed' },403);
 try {
  if (publicEvent) {
   const parsed = (publicCase==='ecommerce'?ecommerceEventInput:eventInput).safeParse(await input(request));
   if (!parsed.success) throw new RoiError(400,'invalid_input');
   const event = parsed.data;
   const {data,error} = await db.rpc('hub_record_case_event', {
    p_token:event.token,p_case:publicCase,p_session:event.sessionId,p_event:event.eventId,p_kind:event.kind,p_snapshot:event.snapshot,
   });
   check(error);
   if (data === 'rate_limit') throw new RoiError(429,'rate_limit');
   if (data !== 'recorded' && data !== 'duplicate') throw new RoiError(404,'link_unavailable');
   return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
  }
  const ticket = readTicket(request);
  const user = ticket ? await verifyHubIdentity(ticket.accessToken,ticket.trustToken) : null;
  if (!user || user.expiresAt <= Date.now()) return json({error:'authentication_required'},401);
  if (route === 'comments') {
   const {data,error} = await db.from('hub_case_feedback').select(feedbackFields)
    .eq('user_id',user.userId).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(20);
   check(error);
   return json({comments:data ?? []});
  }
  if (route === 'comment') {
   const parsed = feedbackInput.safeParse(await input(request,8192));
   if (!parsed.success) throw new RoiError(400,'invalid_input');
   const {requestId,body} = parsed.data;
   const table = db.from('hub_case_feedback');
   const inserted = await table.insert({id:requestId,user_id:user.userId,body})
    .select(feedbackFields).single();
   if (inserted.error?.code === '23505') {
    const prior = await table.select(feedbackFields).eq('user_id',user.userId).eq('id',requestId).maybeSingle();
    check(prior.error);
    if (!prior.data || prior.data.body !== body) throw new RoiError(409,'comment_conflict');
    return json({comment:prior.data});
   }
   check(inserted.error);
   return json({comment:inserted.data},201);
  }
  if (route === 'deals') {
   const query = (url.searchParams.get('q') ?? '').trim();
   if (query.length < 2 || query.length > 100) throw new RoiError(400,'invalid_input');
   return json({deals:await calculatorCrm.deals(query)});
  }
  if (route === 'shares') {
   const {data,error} = await db.rpc('hub_case_activity',{p_user:user.userId});
   check(error);
   return json({shares:data ?? []});
  }
  const parsed = shareInput.safeParse(await input(request));
  if (!parsed.success) throw new RoiError(400,'invalid_input');
  const deal = await commercialDeal(parsed.data.dealId);
  const {data,error} = await db.rpc('hub_create_case_share', {
   p_user:user.userId,p_request:parsed.data.requestId,p_case:parsed.data.caseKey,p_deal:deal.id,p_name:deal.name,p_token:randomBytes(32).toString('hex'),
  });
  check(error);
  if (data?.error === 'request_conflict') throw new RoiError(409,'request_conflict');
  if (data?.error === 'rate_limit') throw new RoiError(429,'rate_limit');
  if (!token.safeParse(data?.token).success) throw new RoiError(503,'case_storage_unavailable');
  const link = new URL('/casos/'+parsed.data.caseKey+'/',origin);
  link.hash = data.token;
  return json({url:link.href,expiresAt:data.expiresAt});
 } catch (error) {
  return json({error:error instanceof RoiError ? error.code : 'case_unavailable'},error instanceof RoiError ? error.status : 503);
 }
}
