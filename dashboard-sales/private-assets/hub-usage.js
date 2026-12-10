(()=>{
 const api='/api/hub/usage';
 const windows=[7,30,90]; const eventType='adereso:usage/v1';
 const embedFrames={playbook:'pbFrame',academy:'acadFrame',dashboard:'evFrame'};
 const labels={home:'Inicio',playbook:'Playbook',academy:'Sales Academy',dashboard:'Dashboard',complete:'Playbook completo',objections:'Objeciones por etapa',practice:'Ejercicios',games:'Entrenamiento',products:'Productos',progress:'Progreso','good-seller':'El buen comercial','antes-de-la-demo':'Antes de la demo',decision:'Decisión',pricing:'Pricing',casos:'Casos de negocio'};
 const kinds={hub_view:'Visitas al Hub',playbook_view:'Pestañas Playbook',academy_view:'Pestañas Academy',dashboard_view:'Pestañas Dashboard',practice_reveal:'Tarjetas giradas',practice_complete:'Prácticas marcadas'};
 const label=k=>labels[k]||k.replaceAll('-',' ').replace(/^./,x=>x.toUpperCase());
 const make=(tag,txt='',css='')=>{const el=document.createElement(tag);el.textContent=txt;if(css)el.className=css;return el;};
 let lastView='',activeFrame='',days=30,person='',kind='',data=null,generation=0;
 const lastEvent=new Map(),postQueue=[];let pending=0;
 function flush(){while(pending<2&&postQueue.length){
   const e=postQueue.shift();pending++;
   fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',keepalive:true,body:JSON.stringify(e)}).catch(()=>{}).finally(()=>{pending--;flush();});
 }}
 function record(eventKind,target,source){
   if(!(eventKind in kinds)||typeof target!=='string'||!/^[a-z][a-z0-9-]{0,30}$/.test(target)||!crypto.randomUUID||postQueue.length>=30)return;
   const tick=Date.now(),key=eventKind+'_'+target+'_'+source;
   if(eventKind.endsWith('_view')&&(lastEvent.get(key)||0)+1600>tick)return;
   lastEvent.set(key,tick);
   postQueue.push({id:crypto.randomUUID(),kind:eventKind,target,source});flush();
 }
 window.AderesoHubUsage={view(view){
   if(view===lastView)return;
   lastView=view;activeFrame=embedFrames[view]||'';
   if(['home','dashboard','playbook','academy','argumentos','operativa','wiki','pricing','brochure','demos','descuentos','casos','progpartners'].includes(view))record('hub_view',view,'hub');
 }};
 window.addEventListener('message',e=>{
   if(e.origin!==location.origin||e.data?.type!==eventType)return;
   const source=e.data.source;
   if(!Object.hasOwn(embedFrames,source)||embedFrames[source]!==activeFrame||document.getElementById(activeFrame)?.contentWindow!==e.source)return;
   record(e.data.kind,e.data.target,source);
 });
 let summary,report,holder,selectPerson,selectKind;
 function aggregate(rows,getKey){
   const out=new Map();for(const row of rows){const k=getKey(row);out.set(k,(out.get(k)||0)+row.count);}return [...out].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'es'));
 }
 const nFmt=new Intl.NumberFormat('es-CL');
 const dateFmt=new Intl.DateTimeFormat('es-CL',{dateStyle:'medium',timeZone:'America/Santiago'});
 function selectOptions(el,items,selected){
   el.replaceChildren(...items.map(([value,name])=>{const option=make('option',name);option.value=value;option.selected=value===selected;return option;}));
 }
 function render(){
   if(!data)return;
   const people=[...new Map(data.rows.map(r=>[r.user_id,r.commercial]))].sort((a,b)=>a[1].localeCompare(b[1],'es'));
   if(!people.some(r=>r[0]===person))person='';
   selectOptions(selectPerson,[['','Todo el equipo'],...people],person);
   const rows=data.rows.filter(r=>(!person||r.user_id===person)&&(!kind||r.kind===kind));
   const counts=Object.fromEntries(aggregate(rows,r=>r.kind));
   summary.replaceChildren(...[
    ['Comerciales con actividad',new Set(rows.map(r=>r.user_id)).size],
    ['Visitas a herramientas',counts.hub_view||0],
    ['Tarjetas giradas',counts.practice_reveal||0],
    ['Prácticas marcadas',counts.practice_complete||0]
   ].map(([name,total])=>{const tile=make('div','','hua-tile');tile.append(make('strong',nFmt.format(total)),make('span',name));return tile;}));
   const list=make('section'), title=make('h3','Dónde hubo actividad'),table=make('table');
   const head=table.createTHead().insertRow(); for(const h of ['Comercial','Sección','Acción','Veces'])head.append(make('th',h));
   const tbl=table.createTBody();
   for(const row of rows.slice().sort((a,b)=>b.count-a.count||a.commercial.localeCompare(b.commercial,'es')).slice(0,300)){
     const tr=tbl.insertRow();
     for(const content of [row.commercial,label(row.source)+' · '+label(row.target),kinds[row.kind],nFmt.format(row.count)])tr.insertCell().textContent=content;
   }
   list.append(title);
   if(rows.length){
     const ranking=make('ol','','hua-ranking');
     for(const [key,count] of aggregate(rows.filter(r=>r.kind==='hub_view'||r.kind.endsWith('_view')),r=>r.source+' · '+r.target).slice(0,6)){
       const [source,target]=key.split(' · ');ranking.append(make('li',label(source)+' · '+label(target)+': '+nFmt.format(count)));
     }
     if(ranking.childElementCount)list.append(ranking);
     const scroll=make('div','','hua-table');scroll.append(table);list.append(scroll);
   }else list.append(make('p','Sin eventos registrados con estos filtros.'));
   report.replaceChildren(list);
   if(data.availableSince)report.append(make('p','Registro desde '+dateFmt.format(new Date(data.availableSince))+'. No reconstruye historial anterior. Girar una tarjeta y marcarla practicada son acciones distintas.'));
   if(data.truncated||rows.length>300)report.append(make('p','Hay más resultados. Acota el rango o elige un comercial.'));
 }
 async function read(){
   const request=++generation;
   data=null;summary.replaceChildren();report.replaceChildren(make('p','Cargando actividad…'));
   try{
     const r=await fetch(api+'?days='+days,{credentials:'same-origin',cache:'no-store'});
     if(!r.ok)throw Error();
     const d=await r.json();if(request!==generation)return;
     data=d;render();
   }catch{if(request===generation)report.replaceChildren(make('p','No pudimos cargar la actividad. Cambia el rango o vuelve a abrir la pestaña.'));}
 }
 function mount(){
   const style=make('style',`
    .hua-dialog{background:#181a20;color:#f6f6f9;padding:clamp(14px,3vw,28px);max-width:1100px;margin:auto;font:14px/1.5 system-ui;box-sizing:border-box}
    .hua-dialog header,.hua-controls{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.hua-dialog header{justify-content:space-between}
    .hua-dialog h2,.hua-dialog h3{margin:0 0 8px}.hua-dialog button,.hua-dialog select{background:#242630;color:#fff;border:1px solid #505363;padding:8px;border-radius:8px;font:inherit}
    .hua-controls label{display:grid;gap:3px;font-size:12px}.hua-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:16px 0}.hua-tile{border:1px solid #424654;border-radius:10px;padding:10px}.hua-tile strong,.hua-tile span{display:block}.hua-tile strong{font-size:1.4rem}
    .hua-table{overflow:auto}.hua-dialog table{min-width:490px;width:100%;border-collapse:collapse}.hua-dialog td,.hua-dialog th{text-align:left;padding:8px;border-bottom:1px solid #373b47}.hua-dialog th:last-child,.hua-dialog td:last-child{text-align:right}
    .hua-ranking{margin:6px 0 14px;padding-left:20px}.hua-dialog p{color:#b9bdcb}.hua-dialog :focus-visible,.hua-launch:focus-visible{outline:2px solid #ffd540;outline-offset:3px}
   `);
   document.head.append(style);
   const panel=make('main','','hua-dialog');
   const header=make('header'),title=make('h2','Actividad del Hub');header.append(title);
   holder=make('div','','hua-controls');summary=make('div','','hua-tiles');report=make('div');report.setAttribute('aria-live','polite');
   const range=make('select');selectOptions(range,windows.map(d=>[String(d),'Últimos '+d+' días']),String(days));selectPerson=make('select');selectKind=make('select');
   selectOptions(selectKind,[['','Todas las acciones'],...Object.entries(kinds)],kind);
   for(const [name,field] of [['Período',range],['Comercial',selectPerson],['Actividad',selectKind]]){const l=make('label',name);l.append(field);holder.append(l);}
   range.onchange=()=>{days=Number(range.value);void read();};selectPerson.onchange=()=>{person=selectPerson.value;render();};selectKind.onchange=()=>{kind=selectKind.value;render();};
   panel.append(header,make('p','Adopción por comercial · acceso restringido'),holder,summary,report);
   document.body.append(panel);void read();
 }
 async function ready(){
   try{
     const response=await fetch(api+'/capability',{credentials:'same-origin',cache:'no-store'});
     if(!response.ok||(await response.json()).canRead!==true)return;
     if(document.documentElement.dataset.hubUsageReport==='true')mount();
     else window.AderesoHubRegisterUsage?.();
   }catch{}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else void ready();
})();
