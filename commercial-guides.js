/* Live commercial content: source prose only; no remote HTML or executable markup. */
(()=>{'use strict';
 const guide=document.currentScript?.dataset.guide;
 const flowPageId='4219c274-7df5-81d4-b9c8-f940f928eb50';

  const el=(tag,cls,value)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(value!=null)x.textContent=value;return x;};
  // The Hub also embeds a legacy srcdoc whose chapter script can still add this menu.
  if(guide==='playbook'){const visibility=el('style');visibility.textContent='.chapter-resources{display:none!important}';document.head.append(visibility);}

 function mountPracticeStyle(){
  const practiceStyle=el('style');
  practiceStyle.textContent=`
   .guide-practice-intro,.guide-practice-count{color:var(--t2,#a1a1aa);margin:0 0 14px}.guide-practice-filter{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.guide-practice-filter select{background:var(--surface,#191b20);color:var(--t,#fff);border:1px solid var(--b,#45454b);padding:8px 12px;border-radius:10px;font:inherit}.guide-practice-count{margin-top:14px;font-size:.88rem}
   .guide-flashcard{display:block;position:relative;padding:0;width:100%;perspective:1100px;cursor:pointer;border:0;border-radius:18px;background:transparent;color:var(--t,#fff);font:inherit;text-align:left;overflow-wrap:anywhere}.guide-flashcard:focus-visible,.guide-practice-filter select:focus-visible{outline:2px solid var(--brand,#ffd540);outline-offset:3px}.guide-flash-inner{display:grid;transform-style:preserve-3d;transition:transform .32s cubic-bezier(.25,.7,.3,1)}.guide-flashcard[data-flipped="true"] .guide-flash-inner{transform:rotateY(180deg)}.guide-flash-face{grid-area:1/1;display:flex;flex-direction:column;justify-content:center;gap:12px;min-width:0;min-height:224px;padding:clamp(18px,4vw,34px);border-radius:18px;border:1px solid var(--b,#45454b);background:var(--surface,#191b20);backface-visibility:hidden}.guide-flash-back{transform:rotateY(180deg);border-color:var(--brand,#ffd540)}.guide-flash-kicker,.guide-flash-lesson{color:var(--brand,#ffd540);font-size:.88rem}.guide-flash-question{font-size:clamp(1.12rem,3vw,1.5rem);line-height:1.35}.guide-flash-hint{color:var(--t2,#a1a1aa);font-size:.82rem}.guide-practice-controls{display:flex;gap:8px;margin-top:14px}.guide-practice-controls button[aria-disabled="true"]{opacity:.48;cursor:default}
   @media(prefers-reduced-motion:reduce){.guide-flash-inner{transition:none}}

   .guide-practice-controls>.guide-tab{display:block;border:1px solid var(--b,#45454b);padding:9px 13px;border-radius:10px;color:var(--t,#fff);background:var(--surface,#191b20);font:inherit;cursor:pointer}.guide-practice-controls>.guide-tab[hidden]{display:none!important}.guide-practice-controls>.guide-tab:focus-visible{outline:2px solid var(--brand,#ffd540);outline-offset:3px}
   .guide-practice-aligned{--t:var(--text,#fff);--t2:var(--text2,#a1a1aa);--b:var(--border,#34353b);margin:0 0 20px;overflow-wrap:anywhere}.guide-practice-aligned>h3{margin:0 0 10px}
  `;
  document.head.append(practiceStyle);
 }
  function notifyUsage(source,kind,target){// srcdoc has a null URL origin. "/" targets the same security origin.
   if(parent!==window)parent.postMessage({type:'adereso:usage/v1',source,kind,target},'/');}
  const saleScopeNames={oportunidad:'Venta nueva',upsell:'Upsell','cross-sell':'Cross-sell'};
  function setupPractice(practicePanel,academy=false){
   const usageSource=academy?'academy':'playbook',revealed=new Set(),practiced=new Set();
   const categoryKey=group=>group.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll(' ','-');
   const categories=['Todas','Discovery','Antes de la demo','Objeciones','Alcance','Decisión'];
   // Practice scenarios, not product documentation or customer commitments.
   const practiceCards=[
    {scopes:["oportunidad"],group:'Objeciones',question:'¿Ustedes son un CRM?',answer:'Buena pregunta. Para responderte bien, ¿qué necesitas que haga el CRM: gestionar oportunidades o centralizar conversaciones? Luego confirma qué cubre Adereso, qué queda en el CRM y qué falta validar.',lesson:'Pregunta amplia: aclara primero.'},
    {group:'Alcance',question:'¿La integración con nuestro sistema está disponible hoy? En este ejercicio ya confirmaste que no.',answer:'No está disponible hoy. Revisemos qué parte del flujo necesitan y si hay una alternativa que podamos probar antes de comprometernos.',lesson:'Pregunta específica: responde primero y no inventes fechas.'},
    {scopes:["oportunidad","cross-sell"],group:'Discovery',question:'Queremos un bot para WhatsApp. ¿Nos puedes mostrar una demo?',answer:'Sí. Para mostrarte algo que les sirva, cuéntame la última vez que una conversación se quedó sin seguimiento. ¿En qué paso se trabó y cómo sabrían que lo solucionamos?',lesson:'Parte de un caso real y confirma qué habría que mejorar.'},
    {scopes:["oportunidad"],group:'Objeciones',question:'Con el proveedor anterior nos dejaron solos.',answer:'¿En qué momento les faltó apoyo: durante la implementación o después de salir en vivo? Revisemos quién los acompaña en esa etapa y cómo se escala un problema, según lo incluido.',lesson:'Responde a la preocupación con evidencia, no con una promesa genérica.'},
    {group:'Discovery',question:'Esto nos urge para la temporada alta.',answer:'¿Cuándo empieza la temporada alta para ustedes? ¿Qué pasa con las consultas o las ventas si llegan a ese momento con el problema sin resolver?',lesson:'Un hito importa por la consecuencia de no llegar a tiempo.'},
    {scopes:["oportunidad","cross-sell"],group:'Antes de la demo',question:'«Se nos están quedando ventas en WhatsApp. Calculamos unos [monto] al mes y nos gustaría recuperar el 80%. Ya usamos Shopify. ¿Me muestras cómo funcionaría?»',opener:'Antes de mostrarte la plataforma, déjame confirmar en 20 segundos si te entendí bien.',variants:['Solo para confirmar que te entendí bien antes de mostrarte esto.','Corrígeme si me falta algo: quiero asegurarme de mostrarles lo que les sirve.'],answer:'Están perdiendo cerca de [monto] al mes en ventas por WhatsApp y quieren medir si pueden recuperar el 80% con un agente conectado a Shopify. ¿Es así o me falta algo?',lesson:'Haz una pausa. El 80% es una meta del cliente, no una promesa.'},
    {scopes:["oportunidad","cross-sell"],group:'Antes de la demo',question:'«Ya, muéstrame el bot. Cuando el vendedor está en tienda, nadie retoma las cotizaciones de WhatsApp. ¿Me lo puedes mostrar?»',opener:'Te lo muestro altiro. Solo para asegurarme de que entendí, corrígeme si me falta algo.',variants:['Dale, mientras comparto pantalla, dime si entendí bien.','Sí, vamos a la demo. Antes, confirmemos en una frase qué quieren resolver.'],answer:'Las cotizaciones quedan sin seguimiento cuando el vendedor está en tienda. Quieren que cada cotización tenga un responsable. ¿Ese es el flujo que te conviene ver primero?',lesson:'Si te corrige, ajusta lo que vas a mostrar. Si confirma, parte por ese flujo.'},
    {group:'Antes de la demo',question:'«Tengo cinco minutos. Se nos quedan cotizaciones sin responder y también se nos acumulan las consultas de pedidos. ¿Podemos ir directo a la demo?»',opener:'Sí. Para aprovechar esos cinco minutos, confirmemos qué necesitas ver primero.',variants:['Vamos directo. ¿Qué te sirve más ver primero?','Comparto pantalla altiro. Dime si este es el flujo que quieres validar.'],answer:'¿Vemos cómo se retoma una cotización de WhatsApp cuando el vendedor está ocupado, o hay otro flujo más urgente?',lesson:'Escucha la respuesta, muestra solo ese flujo y deja el resto para después.'},
    {group:'Discovery',roleplay:true,question:'«Queremos automatizar consultas de pedidos y retomar cotizaciones que quedan en WhatsApp. ¿Nos muestran todo?»',opener:'Si pudiéramos resolver una sola cosa primero, ¿cuál elegirías?',answer:'¿Qué te daría más valor hoy: que los vendedores no pierdan el seguimiento de las cotizaciones o que los clientes puedan consultar sus pedidos sin esperar?',lesson:'Elige con el cliente qué dolor va primero. El más frecuente no siempre es el que más importa.'},
    {scopes:["oportunidad","cross-sell"],group:'Discovery',roleplay:true,question:'«Ya probamos un bot. Al principio funcionó, pero al mes el equipo volvió a hacer casi todo a mano. ¿Por qué sería distinto ahora?»',opener:'¿Qué probaron antes y en qué parte se quedó corto?',answer:'¿Me das un ejemplo de una conversación en que el equipo tuvo que volver al proceso manual? Así vemos qué tendría que salir distinto en la prueba.',lesson:'Entiende el intento anterior antes de ofrecer funciones o prometer resultados.'},
    {group:'Decisión',roleplay:true,question:'«La demo se ve bien. Mándame algo para que lo pueda compartir internamente».',opener:'Si la prueba funciona, ¿quién necesita ver el resultado y qué decisión podría tomar con eso?',answer:'¿Qué tendría que ver esa persona para decidir avanzar? Acordemos cómo medirlo y cuándo revisar el resultado juntos.',lesson:'Enviar material es tu tarea. El avance real es el paso que el comprador acuerda dar.'},
    {"featured":true,"group":"Decisión","roleplay":true,"question":"«Probemos el flujo de cotizaciones y después vemos si funcionó.»","opener":"Antes de probar, ¿qué tendría que pasar para que ustedes digan que esto cumple?","variants":["Acordemos qué tendría que demostrar la prueba para que les sirva decidir.","¿Qué resultado concreto les daría confianza para avanzar?"],"answer":"Tomemos cotizaciones de ejemplo. ¿Qué porcentaje debe quedar asignado al responsable correcto y dentro de qué plazo? ¿Quién revisaría ese resultado con nosotros?","lesson":"Evita «después vemos si funcionó». Acuerda indicador, umbral, plazo y quién valida; no inventes la meta."},
    {"featured":true,"group":"Decisión","roleplay":true,"question":"«A mi equipo le gustó. Mándame la propuesta y yo veo con quién hablo.»","opener":"Si la prueba cumple lo acordado, ¿qué tendría que pasar por dentro para que puedan avanzar?","variants":["¿Cómo se toma una decisión como esta en su equipo?","¿A quién le toca validar el resultado, aprobar el presupuesto y firmar?"],"answer":"¿Tú puedes impulsar la revisión? ¿Quién valida el flujo, quién autoriza el presupuesto y quién firma? ¿Hay algún paso de Compras, TI o Legal que necesitemos preparar?","lesson":"Evita asumir que quien recibe la propuesta puede aprobar. Separa roles; un interlocutor puede cumplir más de uno."},
    {"scopes":["cross-sell"],"featured":true,"group":"Decisión","roleplay":true,"question":"«Ya somos clientes. El equipo de Logística quiere el agente. Mándame el anexo y yo veo si lo aprueban.»","opener":"Para que esto no quede en un anexo enviado, ¿de quién depende el siguiente paso?","variants":["Antes de fijar fecha, aclaremos qué toma Logística y qué queda de nuestro lado.","¿Qué pueden confirmar ustedes esta semana y qué esperan de nosotros?"],"answer":"Yo confirmo el alcance el jueves. ¿Quién de Logística valida el flujo y quién aprueba esta compra? Si les sirve, acordemos una revisión el viernes con esa persona. Si sigue pendiente, ¿cuándo podremos confirmar el paso?","lesson":"Evita heredar aprobaciones del contrato vigente. Registra roles y dependencias en SPICED - Decision y el acuerdo con dueño y fecha en Next step."},
    {featured:true,scopes:['upsell'],group:'Discovery',roleplay:true,question:'«Nos pasamos de la bolsa otra vez. ¿Nos conviene subir de plan o fue un mes raro?»',opener:'Veamos si el exceso fue un peak o si ya cambió su consumo normal.',answer:'Comparemos los últimos meses: ¿cuántos tuvieron excedentes y cuánto pagaron? Con ese historial podemos comparar mantener la bolsa con ampliarla. Si fue puntual, evaluamos si conviene esperar otro mes.',lesson:'Upsell: parte del uso comprobado en el mismo equipo, no de una estimación ni de un producto nuevo.'},
    {group:'Alcance',question:'¿Podemos estar en producción el viernes? Queda una prueba pendiente.',answer:'No te puedo confirmar el viernes todavía. Validemos la prueba pendiente y, con ese resultado, acordamos la fecha.',lesson:'Un «no» claro evita una falsa expectativa y abre un próximo paso.'}
   ];
   // Three-week onboarding spotlight; the cards keep their normal place in Decisión afterward.
   const spotlight=Date.now()<Date.parse('2027-01-01T03:00:00Z');
   const cards=spotlight?[...practiceCards.filter(card=>card.featured),...practiceCards.filter(card=>!card.featured)]:practiceCards;
   let scopeFilter=academy?null:'oportunidad',category='Todas',index=0,variant=0,flipped=false;
   const section=el('section',(academy?'academy-panel guide-practice-aligned ':'guide-doc ')+'guide-practice');section.id=academy?'academy-playbook-practice-deck':'guide-practice';
   section.append(el(academy?'h3':'h2','',academy?'Tarjetas del Playbook':'Practicar'),el('p','guide-practice-intro','Responde en voz alta antes de girar la tarjeta. Luego compara tu respuesta con el ejemplo.'));
   const filter=el('label','guide-practice-filter','Categoría');
   const select=el('select');filter.append(select);
   const count=el('p','guide-practice-count');count.setAttribute('aria-live','polite');
   const card=el('button','guide-flashcard');card.type='button';
   const inner=el('span','guide-flash-inner'),front=el('span','guide-flash-face guide-flash-front'),back=el('span','guide-flash-face guide-flash-back');
   const question=el('strong','guide-flash-question'),answer=el('span','guide-flash-answer'),lesson=el('strong','guide-flash-lesson');
   const frontKicker=el('span','guide-flash-kicker');front.append(frontKicker,question,el('span','guide-flash-hint','Girar para ver la respuesta ↻'));
   back.append(el('span','guide-flash-kicker','Una forma de responder'),answer,lesson,el('span','guide-flash-hint','Volver a la pregunta ↻'));
   inner.append(front,back);card.append(inner);
   const controls=el('div','guide-practice-controls'),prev=el('button','guide-tab','Anterior'),next=el('button','guide-tab','Siguiente');
   const alternate=el('button','guide-tab','Otra forma de decirlo');prev.type=next.type=alternate.type='button';controls.append(prev,next,alternate);
   const done=el('button','guide-tab','Marcar como practicada');done.type='button';done.hidden=true;controls.append(done);
   if(academy){
    const saleFilter=el('label','guide-practice-filter','Tipo de venta'),saleSelect=el('select');
    for(const [key,name] of [['','Todos los recorridos'],...Object.entries(saleScopeNames)]){const option=el('option','',name);option.value=key;saleSelect.append(option);}
    saleFilter.append(saleSelect);section.append(saleFilter);
    saleSelect.addEventListener('change',()=>setScope(saleSelect.value||null));
   }
   section.append(filter,count,card,controls);practicePanel.replaceChildren(section);
   const scopedCards=()=>cards.filter(item=>!scopeFilter||!item.scopes||item.scopes.includes(scopeFilter));
   const deck=()=>category==='Todas'?scopedCards():scopedCards().filter(item=>item.group===category);
   function setScope(next){
    scopeFilter=next;
    section.dataset.scope=next||'todos';
    const used=new Set(scopedCards().map(item=>item.group));
    category='Todas';index=variant=0;flipped=false;
    select.replaceChildren(...categories.filter(name=>name==='Todas'||used.has(name)).map(name=>{
     const option=el('option','',name);option.value=name;return option;
    }));
    update();
   }
   function update(){
    const matches=deck(),item=matches[index],openers=[item.opener,...(item.variants||[])].filter(Boolean),opener=openers[variant];
    const relevant=item.scopes?.map(key=>saleScopeNames[key]).join(' / ');
    count.textContent='Tarjeta '+(index+1)+' de '+matches.length+' · '+item.group+(academy&&relevant?' · '+relevant:'')+(spotlight&&item.featured?' · Nuevo':'');
    frontKicker.textContent=(item.roleplay||item.group==='Antes de la demo')?'Roleplay · Tú eres el comercial':'Lo que dice el cliente';question.textContent=item.question;answer.replaceChildren();if(opener)answer.append(el('strong','guide-flash-opener',opener),document.createTextNode(' '));answer.append(document.createTextNode(item.answer));lesson.textContent=item.lesson;
    card.dataset.flipped=String(flipped);
    card.setAttribute('aria-label',flipped?'Respuesta: '+[opener,item.answer,item.lesson].filter(Boolean).join(' ')+' Volver a la pregunta.':'Pregunta: '+item.question+' Girar para ver la respuesta.');
    front.setAttribute('aria-hidden',String(flipped));back.setAttribute('aria-hidden',String(!flipped));alternate.hidden=!flipped||openers.length<2;
    done.hidden=!flipped;done.disabled=practiced.has(item);done.textContent=done.disabled?'Practicada':'Marcar como practicada';
    // Keep navigation focus on its control when reaching a boundary.
    prev.setAttribute('aria-disabled',String(index===0));next.setAttribute('aria-disabled',String(index===matches.length-1));
   }
   function move(delta){const target=index+delta;if(target<0||target>=deck().length)return;index=target;variant=0;flipped=false;update();}
   select.addEventListener('change',()=>{category=select.value;index=0;variant=0;flipped=false;update();});
   prev.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));alternate.addEventListener('click',()=>{const size=1+(deck()[index].variants?.length||0);if(!flipped||size<2)return;variant=(variant+1)%size;update();});
   done.addEventListener('click',()=>{const item=deck()[index];if(!flipped||practiced.has(item))return;practiced.add(item);notifyUsage(usageSource,'practice_complete',categoryKey(item.group));update();});
   card.addEventListener('click',()=>{flipped=!flipped;const item=deck()[index];if(flipped&&!revealed.has(item)){revealed.add(item);notifyUsage(usageSource,'practice_reveal',categoryKey(item.group));}update();});
   setScope(scopeFilter);return {id:section.id,setScope};
  }

 if(guide==='practice'){
  const loadAcademyPractice=()=>{const root=document.getElementById('academy-playbook-practice');if(root){mountPracticeStyle();setupPractice(root,true);}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',loadAcademyPractice,{once:true});else loadAcademyPractice();
  return;
 }
 if(!['playbook','operativa','wiki'].includes(guide))return;
 function init(){
  const host=document.getElementById({playbook:'secs',operativa:'tree',wiki:'wiki-content'}[guide]);if(!host)return;
  const nav=document.getElementById('toc');let version='',busy=false,pending=null;const documentIds=new Set();
  const safe=value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}};
  function rich(parent,runs){for(const r of runs||[]){let n=el(r.code?'code':'span','',r.text||'');if(r.bold){const b=el('strong');b.append(n);n=b;}if(r.italic){const i=el('em');i.append(n);n=i;}if(r.underline)n.style.textDecoration='underline';if(r.strike)n.style.textDecoration='line-through';if(safe(r.href)){const a=el('a');a.href=safe(r.href);a.target='_blank';a.rel='noopener noreferrer';a.append(n);n=a;}parent.append(n);}}
  const plain=b=>(b.text||[]).map(x=>x.text).join('');

  // Render a typed, text-only decision diagram authored in the Notion playbook.
  // Unknown or incomplete diagram formats retain the ordinary readable code block.
  function renderPriceDiagram(label){
   const lines=label.trim().split(/\r?\n/).map(s=>s.trim());
   if(lines.length!==9||lines[0]!=='Diagrama · Objeción de precio')return null;
   const pairs=[3,4,5,7,8].map(i=>lines[i].split(/\s*\|\s*/));
   if(pairs.some(p=>p.length!==2||p.some(s=>!s))||[1,2,6].some(i=>!lines[i]))return null;
   if(!document.getElementById('guide-price-diagram-style')){
    const css=el('style');css.id='guide-price-diagram-style';
    css.textContent=`
     .guide-price-flow{margin:16px 0 20px;padding:clamp(12px,3vw,24px);border:1px solid var(--b,#34353b);border-radius:16px;background:rgba(128,128,128,.045);display:grid;justify-items:center;gap:0;font-size:.88rem;line-height:1.4;min-width:0}
     .guide-price-flow .pf-node{box-sizing:border-box;width:fit-content;max-width:100%;padding:11px 16px;border-radius:11px;text-align:center;border:1px solid var(--b,#34353b);background:rgba(128,128,128,.09);color:var(--t,#eee);overflow-wrap:anywhere}
     .guide-price-flow .pf-question{font-weight:650;background:rgba(128,128,128,.16);max-width:min(100%,430px)}
     .guide-price-flow .pf-arrow{display:block;height:28px;line-height:28px;font-size:20px;color:var(--t2,#a1a1aa);text-align:center}
     .guide-price-flow .pf-branches{width:100%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;align-items:stretch}
     .guide-price-flow .pf-outcomes{grid-template-columns:repeat(2,minmax(0,1fr));max-width:460px}
     .guide-price-flow .pf-card{width:100%;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:4px;padding:12px 8px}
     .guide-price-flow .pf-card strong{font-size:.91rem}
     .guide-price-flow .pf-card span{font-size:.83rem}
     .guide-price-flow .pf-competitor{background:rgba(56,139,253,.13);border-color:rgba(75,145,253,.5)}.guide-price-flow .pf-competitor strong{color:#74adff}
     .guide-price-flow .pf-value{background:rgba(226,181,44,.13);border-color:rgba(226,181,44,.5)}.guide-price-flow .pf-value strong{color:#e8c75d}
     .guide-price-flow .pf-budget{background:rgba(166,105,236,.13);border-color:rgba(166,105,236,.5)}.guide-price-flow .pf-budget strong{color:#caa2fa}
     .guide-price-flow .pf-yes{background:rgba(46,174,114,.13);border-color:rgba(46,174,114,.5)}.guide-price-flow .pf-yes strong{color:#62d6a2}
     .guide-price-flow .pf-no{background:rgba(226,82,99,.13);border-color:rgba(226,82,99,.5)}.guide-price-flow .pf-no strong{color:#ff9caa}
     @media(max-width:480px){.guide-price-flow .pf-branches:not(.pf-outcomes){grid-template-columns:1fr}.guide-price-flow .pf-card{padding:10px 8px}}
    `;
    document.head.append(css);
   }
   const flow=el('div','guide-price-flow');flow.setAttribute('role','group');flow.setAttribute('aria-label',lines[0]);
   const arrow=()=>{const a=el('span','pf-arrow','↓');a.setAttribute('aria-hidden','true');return a;};
   const box=(copy,cls='')=>el('div','pf-node '+cls,copy);
   const branch=(pair,cls)=>{const card=box(null,'pf-card '+cls);card.append(el('strong','',pair[0]),el('span','',pair[1]));return card;};
   const branches=el('div','pf-branches');branches.append(...pairs.slice(0,3).map((pair,i)=>branch(pair,['pf-competitor','pf-value','pf-budget'][i])));
   const outcomes=el('div','pf-branches pf-outcomes');outcomes.append(branch(pairs[3],'pf-yes'),branch(pairs[4],'pf-no'));
   flow.append(box(lines[1]),arrow(),box(lines[2],'pf-question'),arrow(),branches,arrow(),box(lines[6],'pf-question'),arrow(),outcomes);
   return flow;
  }
  function wikiImage(b,label){
   if(guide!=='wiki'||b.type!=='image'||!/^https:\/\/www\.notion\.so\/[0-9a-f]{32}#[0-9a-f]{32}$/.test(b.url||'')||!b.url.endsWith('#'+b.id.replaceAll('-','')))return null;
   const figure=el('figure','wiki-source-image'),caption=el('figcaption'),tools=el('div','wiki-image-tools');
   const button=el('button','','Ver imagen'),image=el('img'),failure=el('p','wiki-image-error','La imagen no está disponible aquí. Puedes abrir el original de Notion o volver a intentarlo.');
   button.type='button';image.id='wiki-image-'+b.id;image.alt=label||'Imagen de la Wiki';image.loading='lazy';image.decoding='async';image.hidden=failure.hidden=true;
   button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls',image.id);failure.setAttribute('role','status');
   if(label){rich(caption,b.text);figure.append(caption);}
   const original=el('a','guide-link','Abrir original en Notion');original.href=b.url;original.target='_blank';original.rel='noopener noreferrer';
   let visible=false;
   // Explicit play/hide avoids starting animated GIFs during reading, including reduced motion.
   button.addEventListener('click',()=>{
    visible=!visible;failure.hidden=true;image.hidden=!visible;button.setAttribute('aria-expanded',String(visible));button.textContent=visible?'Ocultar imagen':'Ver imagen';
    if(visible)image.src='/api/guides/wiki-image?id='+encodeURIComponent(b.id);else image.removeAttribute('src');
   });
   image.addEventListener('error',()=>{visible=false;image.hidden=true;image.removeAttribute('src');failure.hidden=false;button.setAttribute('aria-expanded','false');button.textContent='Volver a intentar';});
   tools.append(button,original);figure.append(tools,image,failure);return figure;
  }
  function node(b,namespace='block',practiceEnabled=true){
   const label=plain(b),fold=b.type==='toggle'||(/^heading_/.test(b.type)&&b.children?.length);
   let x;
   if(fold){x=el('details','guide-fold');const summary=el('summary');rich(summary,b.text);if(!label)summary.textContent='Ver detalle';x.append(summary);const inside=el('div','guide-inner');for(const c of b.children||[])inside.append(node(c,namespace,practiceEnabled&&!(guide==='playbook'&&normalize(label)==='objeciones tipicas')));x.append(inside);}
   else if(/^heading_[123]$/.test(b.type)){x=el('h'+(Number(b.type.at(-1))+1),'guide-heading');rich(x,b.text);}
   else if(b.type==='table'){x=el('div','guide-table-wrap');const table=el('table');for(const row of b.children||[]){const tr=el('tr');if(guide==='wiki')tr.id='guide-block-'+row.id;for(const cell of row.cells||[]){const td=el('td');rich(td,cell);tr.append(td);}table.append(tr);}x.append(table);}
   else if(b.type==='divider')x=el('hr');
   else if(b.type==='table_of_contents')x=el('div','guide-source-toc');
   else if(b.type==='code'){x=guide==='playbook'?renderPriceDiagram(label):null;if(!x){x=el('pre');rich(x,b.text);}}
   else {x=el(b.type==='quote'?'blockquote':'div','guide-line guide-'+b.type);
    if(b.type==='to_do')x.append(el('span','guide-bullet',b.checked?'☑':'☐'));
    if(b.type==='bulleted_list_item'||b.type==='numbered_list_item')x.append(el('span','guide-bullet',b.type==='bulleted_list_item'?'•':'›'));
    const body=el('div','guide-line-body'),image=wikiImage(b,label);rich(body,b.text);
    if(b.type==='child_page'&&documentIds.has(b.id)){const a=el('a','guide-link',label||'Ver documento');a.href='#guide-document-'+b.id;body.replaceChildren(a);}
    else if(image){body.replaceChildren(image);}
    else if(b.url&&safe(b.url)){const a=el('a','guide-link',label||({image:'Ver imagen',pdf:'Abrir PDF',video:'Ver video',file:'Abrir archivo'}[b.type]||'Abrir recurso'));a.href=safe(b.url);a.target='_blank';a.rel='noopener noreferrer';body.replaceChildren(a);}
    for(const c of b.children||[])body.append(node(c,namespace,practiceEnabled&&!(guide==='playbook'&&normalize(label)==='objeciones tipicas')));x.append(body);
   }
   x.id='guide-'+namespace+'-'+b.id;
   if(guide==='wiki'&&(['table_of_contents','breadcrumb'].includes(b.type)||(b.type==='paragraph'&&!label.trim()&&!b.children?.length)))x.hidden=true;
   // Keep personal practice/notes alongside the source text; these never edit Notion.
   const stageNumber=guide==='playbook'&&practiceEnabled&&namespace==='block'&&/^heading_/.test(b.type)?label.match(/^ETAPA\s+(\d+)/i)?.[1]:null;
   const stage=stageNumber!=null&&typeof STAGES!=='undefined'?STAGES.find(s=>String(s.num)===stageNumber):null;
   if(stage&&fold){
    x.setAttribute('data-sec','');const card=el('div','card guide-note-card');card.setAttribute('data-card','');const tools=el('div','guide-tools');
    if(typeof PST!=='undefined'&&PST.includes(stage.id)&&typeof pracFill==='function'){
     const practice=el('div','prac'),button=el('button','btn prac-b','Practicar escenario');
     const pop=el('dialog','pr-pop guide-scenario-dialog');pop.id='guide-scenario-'+b.id;pop.setAttribute('aria-label','Escenario de práctica');
     button.type='button';button.dataset.prac=stage.id;button.setAttribute('aria-expanded','false');button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',pop.id);
     button.addEventListener('click',event=>{
      event.stopPropagation();if(pop.open)return;
      pracFill(practice);pop.classList.remove('swap');practice.classList.add('on');
      pop.showModal();button.setAttribute('aria-expanded','true');
      pop.querySelector('[data-prac-x]')?.focus({preventScroll:true});
     });
     pop.addEventListener('click',event=>{
      if(event.target.closest('[data-prac-x]')){event.stopPropagation();pop.close();return;}
      if(event.target.closest('[data-prac-next]')){event.stopPropagation();pracFill(practice);pop.querySelector('[data-prac-next]')?.focus({preventScroll:true});return;}
      if(event.target===pop){const rect=pop.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)pop.close();}
     });
     pop.addEventListener('close',()=>{
      practice.classList.remove('on');button.setAttribute('aria-expanded','false');
      if(button.isConnected&&button.getClientRects().length)button.focus({preventScroll:true});
     });
     practice.append(button,pop);tools.append(practice);
    }
    const write=el('button','btn','Tomar nota');write.type='button';write.dataset.write=x.id;tools.append(write);card.append(tools);
    const form=el('div','myn'),area=el('textarea');area.placeholder='Tu nota sobre esta etapa';const buttons=el('div'),cancel=el('button','btn sm','Cancelar'),save=el('button','btn pri sm','Guardar nota');cancel.type=save.type='button';cancel.dataset.write=x.id;save.dataset.noteSave=stage.id;buttons.append(cancel,save);form.append(area,buttons);card.append(form);x.insertBefore(card,x.querySelector('.guide-inner'));
   }
   return x;
  }
  if(guide==='wiki'){
   window.mountCommercialWiki({node,el,plain,setDocuments(documents){
    documentIds.clear();
    for(const doc of documents)documentIds.add(doc.id);
   }});
   return;
  }
  const isPlaybook=guide==='playbook';
  const normalize=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
  const headings=/^heading_[1-6]$/;
  const explicitCam=/^\s*(?:Preparaci[oó]n\s+)?(?:KAM|CAM)\s*:/iu;
  const explicitCommon=/^\s*(?:AE\s*\/\s*(?:KAM|CAM)|(?:KAM|CAM)\s*\/\s*AE|Com[uú]n)\s*:/iu;
  const dualIntro=/^\s*Primera reuni[oó]n con lead nuevo\b/iu;
  const titleFoldState=new Map();
  const optionalScope=/^\s*Alcance\s*:\s*(Oportunidad|Upsell|Cross-sell|Expansión|Común)\s*$/iu;
  const scopes=[['oportunidad','Oportunidad · Cliente nuevo'],['upsell','Upsell'],['cross-sell','Cross-sell']];
  let scope=null,view='complete',publishedDocs=[],tocTargets={};
  const complete=isPlaybook?el('div','guide-view'):host;
  const objections=isPlaybook?el('div','guide-view'):null;
  const practicePanel=isPlaybook?el('div','guide-view'):null;
  const mainDocument=()=>publishedDocs[0];
  const expansionTitles={upsell:'Playbook de Upsell','cross-sell':'Playbook de Cross-sell'};
  function expansionScope(block){
   if(!headings.test(block.type)&&block.type!=='toggle')return null;
   const canonical=displayHeading(block);
   return Object.keys(expansionTitles).find(key=>canonical===normalize(expansionTitles[key]))||null;
  }
  const objectionBlock=doc=>doc?.blocks.find(b=>normalize(plain(b))==='objeciones tipicas'&&(b.type==='toggle'||headings.test(b.type)));
  function objectionGroups(root){
   const groups=[];let group=null,card=null;
   for(const [i,b] of (root?.children||[]).entries()){
    const label=plain(b),stage=label.match(/^\s*etapa\s+(\d+(?:[.,]\d+)?)\b/i);
    if(headings.test(b.type)&&stage){group={number:Number(stage[1].replace(',','.')),heading:b,cards:[]};groups.push(group);card=null;continue;}
    if(!group)continue;
    const metadata=label.match(optionalScope);
    if(metadata){if(card)card.scope=normalize(metadata[1]);continue;}
    const next=root.children[i+1];
    const startsCard=headings.test(b.type)||(b.type==='paragraph'&&label.trim()&&next?.type==='bulleted_list_item'&&/^que preguntar\s*:/u.test(normalize(plain(next))));
    if(startsCard){card={title:b,body:[...(b.children||[])],scope:'comun'};group.cards.push(card);continue;}
    if(!card)continue;
    card.body.push(b);
   }
   return groups.filter(g=>g.cards.length).sort((a,b)=>a.number-b.number);
  }
  function sliceRuns(runs, from, to=Infinity){
   let offset=0;
   return (runs||[]).flatMap(run=>{
    const start=offset;offset+=run.text.length;
    const x=run.text.slice(Math.max(0,from-start),Math.max(0,to-start));
    return x?[{...run,text:x}]:[];
   });
  }
  function introCamOffset(b){return dualIntro.test(plain(b))?plain(b).search(/(?:KAM|CAM)\s*:/iu):-1;}
  // CAM only gets explicitly marked Notion guidance; the legacy steps are not a CAM playbook.
  function camSourceBlocks(blocks){
   const output=[];
   function visit(b){
    if(normalize(plain(b))==='objeciones tipicas')return;
    if(explicitCam.test(plain(b))||explicitCommon.test(plain(b))){output.push(b);return;}
    const start=introCamOffset(b);
    if(start>=0)output.push({...b,text:sliceRuns(b.text,start),children:[]});
    for(const child of b.children||[])visit(child);
   }
   for(const b of blocks||[])visit(b);
   return output;
  }
  function aeSourceBlocks(blocks){
   return blocks.flatMap(b=>{
    if(explicitCam.test(plain(b)))return [];
    const start=introCamOffset(b);
    if(normalize(plain(b))==='objeciones tipicas')return [];
    if(start<0&&!b.children?.length)return [b];
    return [{...b,text:start>=0?sliceRuns(b.text,0,start):b.text,children:aeSourceBlocks(b.children||[])}];
   });
  }
  function cardInScope(card,selected){return card.scope==='comun'||card.scope===selected||(card.scope==='expansion'&&selected!=='oportunidad');}
  function stageLinks(groups){
   return groups.map(g=>({id:'guide-objection-stage-'+g.heading.id,label:g.label}));
  }
  function renderObjections(doc,section){
   const source=objectionBlock(doc);
   if(source)section.id='guide-block-'+source.id;
   const track=doc?.blocks.find(b=>expansionScope(b)===scope);
   const trackStages=scope==='oportunidad'?[]:trackLayout(track?.children||[],true)?.stages||[];
   const stageTitles=new Map(trackStages.map(b=>[Number(plain(b).match(/^etapa\s+(\d+)/iu)?.[1]),plain(b)]));
   const groups=objectionGroups(source).map(g=>({...g,label:stageTitles.get(g.number)||plain(g.heading),cards:g.cards.filter(c=>cardInScope(c,scope))})).filter(g=>g.cards.length);
   const heading=el('h2','guide-obj-title',source?plain(source):'Objeciones por etapa');section.append(heading);
   if(!groups.length){
    section.append(el('p','guide-notice','Todavía no hay objeciones publicadas para esta vista.'));
    return [];
   }
   const introEnd=source.children.findIndex(b=>headings.test(b.type)&&/^etapa\s+\d/u.test(normalize(plain(b))));
   if(introEnd>0)for(const b of source.children.slice(0,introEnd))section.append(node(b,'objection-intro',false));
   for(const g of groups){
    const stage=el('details','guide-obj-stage');stage.id='guide-objection-stage-'+g.heading.id;
    const summary=el('summary','guide-obj-summary'),chevron=el('span','guide-obj-chevron','›');chevron.setAttribute('aria-hidden','true');
    summary.append(chevron,el('span','guide-obj-stage-title',g.label),el('span','guide-obj-count',g.cards.length+' '+(g.cards.length===1?'objeción':'objeciones')));
    const cards=el('div','guide-obj-cards');stage.append(summary,cards);
    for(const c of g.cards){
     const card=el('article','guide-obj-card');card.id='guide-objection-card-'+c.title.id;
     const title=el('h4');rich(title,c.title.text);card.append(title);
     if(c.scope!=='comun'){
      const label=c.scope==='expansion'?'Upsell y Cross-sell':scopes.find(([key])=>key===c.scope)?.[1];
      if(label)card.append(el('span','guide-obj-scope','Alcance: '+label));
     }
     for(const b of c.body)card.append(node(b,'objection',false));
     cards.append(card);
    }
    section.append(stage);
   }
   return stageLinks(groups);
  }
  function setupPlaybookControls(){
   const controls=el('div','guide-controls');
   const summary=el('p','guide-selection','');summary.setAttribute('role','status');
   const support=el('div','guide-selected-controls');
   let family=null;
   const captions={'venta-nueva':'Cliente nuevo','expansion':'Cliente actual',upsell:'Ampliar en el mismo equipo','cross-sell':'Vender a otra área'};
   const names={oportunidad:'Venta nueva',upsell:'Upsell','cross-sell':'Cross-sell'};
   function radioGroup(legend,name,options,onSelect){
    const fieldset=el('fieldset','guide-filters');fieldset.append(el('legend','',legend));
    const choices=el('div','guide-choices'),radios=new Map();
    for(const [key,label] of options){
     const wrap=el('label','guide-filter'),radio=el('input');radio.type='radio';radio.name=name;radio.value=key;
     radio.addEventListener('change',()=>{if(radio.checked)onSelect(key);});
     const copy=el('span','guide-choice-copy');copy.append(el('strong','',label),el('small','',captions[key]));
     wrap.append(radio,copy);choices.append(wrap);radios.set(key,radio);
    }
    fieldset.append(choices);return {fieldset,radios};
   }
   const families=radioGroup('1 · Tipo de venta','playbook-family',[['venta-nueva','Venta nueva'],['expansion','Expansión']],key=>selectScope(key==='venta-nueva'?'oportunidad':null,key));
   const expansions=radioGroup('2 · Tipo de expansión','playbook-scope',scopes.filter(([key])=>key!=='oportunidad'),next=>selectScope(next,'expansion'));
   expansions.fieldset.classList.add('guide-expansion-filters');expansions.fieldset.id='playbook-expansion-options';
   families.radios.get('expansion').setAttribute('aria-controls',expansions.fieldset.id);
   const bands=el('div','guide-scope-bands');
   const reveal=el('div','guide-expansion-reveal'),clip=el('div','guide-expansion-clip');
   clip.append(expansions.fieldset);reveal.append(clip);bands.append(families.fieldset,reveal);
   function syncFilters(){
    const expanding=family==='expansion';
    for(const [key,radio] of families.radios)radio.checked=key===family;
    for(const [key,radio] of expansions.radios)radio.checked=key===scope;
    expansions.fieldset.inert=!expanding;
    expansions.fieldset.disabled=!expanding;
    expansions.fieldset.setAttribute('aria-hidden',String(!expanding));
    reveal.dataset.expanded=String(expanding);
    support.hidden=!scope;
    summary.textContent=scope?(expanding?'Expansión / ':'')+names[scope]+' · '+(expanding?'AE o CAM':'AE'):'';
    document.documentElement.dataset.playbookScope=scope||'unselected';
   }
   function selectScope(next,key){
    if(scope===next&&family===key)return;
    rememberFolds();family=key;scope=next;view='complete';
    practiceDeck?.setScope(scope);
    syncFilters();showPlaybookView(view);
    if(scope)renderPlaybook();
    if(scope&&typeof host.animate==='function'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     host.getAnimations().forEach(animation=>animation.cancel());
     host.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'cubic-bezier(.2,.7,.3,1)'});
    }
   }
   const tabs=el('div','guide-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Vista del playbook');
   const buttons=[];
   for(const [key,label,panel] of [['complete','Playbook completo',complete],['objections','Objeciones por etapa',objections],['practice','Practicar',practicePanel]]){
    const tab=el('button','guide-tab',label);tab.type='button';tab.id='playbook-tab-'+key;tab.setAttribute('role','tab');tab.setAttribute('aria-controls','playbook-view-'+key);tab.dataset.guideView=key;
    tab.addEventListener('click',()=>{if(view!==key)notifyUsage('playbook','playbook_view',key);showPlaybookView(key);});
    panel.id='playbook-view-'+key;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tab.id);panel.tabIndex=0;
    buttons.push(tab);tabs.append(tab);
   }
   tabs.addEventListener('keydown',e=>{
    const i=buttons.indexOf(e.target);if(i<0)return;
    const j=e.key==='ArrowRight'?(i+1)%buttons.length:e.key==='ArrowLeft'?(i-1+buttons.length)%buttons.length:e.key==='Home'?0:e.key==='End'?buttons.length-1:null;
    if(j==null)return;
    e.preventDefault();buttons[j].focus();buttons[j].click();
   });
   support.append(summary,tabs);controls.append(bands,support);host.before(controls);host.append(complete,objections,practicePanel);
   syncFilters();
   return {buttons,openOpportunity:()=>selectScope('oportunidad','venta-nueva')};
  }
  function showPlaybookView(next){
   if(!isPlaybook)return;
   view=next;
   tabs.forEach(tab=>{const current=tab.dataset.guideView===view;tab.setAttribute('aria-selected',String(current));tab.tabIndex=current?0:-1;});
   complete.hidden=!scope||view!=='complete';objections.hidden=!scope||view!=='objections';practicePanel.hidden=!scope||view!=='practice';
   if(nav){const frag=document.createDocumentFragment();for(const {id,label} of (scope?tocTargets[view]:[])||[]){const a=el('a','',label);a.href='#'+id;frag.append(a);}nav.replaceChildren(frag);}
   const q=document.getElementById('q');if(q?.value)search(q.value);
  }
  function renderPlaybook(){
   if(!scope||!mainDocument())return;
   const foldState=titleFoldState.get(scope);
   const doc=mainDocument();
   const objectionView=el('section','guide-doc guide-objections');
   tocTargets.objections=renderObjections(doc,objectionView);
   objections.replaceChildren(objectionView);
   if(scope==='oportunidad'){
    tocTargets.complete=renderFull(publishedDocs,complete);
   }else{
    const content=el('section','guide-doc');content.id='guide-expansion-overview';
    const track=doc.blocks.find(b=>expansionScope(b)===scope);
    const hasTrack=Boolean(track?.children?.length);
    const title=el('h2','guide-track-title');content.append(title);
    if(hasTrack){title.id='guide-block-'+track.id;rich(title,track.text);}
    else title.textContent=scopes.find(([value])=>value===scope)[1];
    const links=hasTrack?renderStageTrack(track.children,content,{expansion:true,showSignals:scope==='upsell'}):null;
    if(links){title.classList.add('guide-track-accessible-title');content.classList.add('guide-track-card');}
    if(!links){
     content.append(el('p','guide-notice','El recorrido específico de esta venta está pendiente de validación. Aquí se muestran las pautas de expansión y comunes ya documentadas en Notion.'));
     for(const b of camSourceBlocks(doc.blocks.filter(b=>!expansionScope(b))))content.append(node(b,'cam'));
    }
    complete.replaceChildren(content);
    tocTargets.complete=[{id:content.id,label:hasTrack?plain(track):'Pautas de expansión'},...(links||[])];
   }
   if(foldState)for(const item of host.querySelectorAll('details[id]'))if(foldState.has(item.id))item.open=foldState.get(item.id);
   showPlaybookView(view);
  }
  function displayHeading(block){
   return normalize(plain(block)).replace(/^[\p{P}\p{S}\uFE0F\s]+/u,'').replace(/^\d+\s*[.)·–—-]\s*/u,'');
  }
  function trackLayout(blocks,expansion){
   const section=(match)=>blocks.find(b=>(headings.test(b.type)||b.type==='toggle')&&match.test(displayHeading(b)));
   const meeting=section(expansion?/^reunion con (?:el )?cliente(?:$|\s*[:(])/u:/^reunion con (?:el )?lead(?:$|\s*[:(])/u);
   const stages=(meeting?.children||[]).filter(b=>(headings.test(b.type)||b.type==='toggle')&&/^etapa\s+\d+(?:[.,]\d+)?\b/i.test(plain(b).trim()));
   // An unexpected source structure keeps the original order and all its content.
   if(!meeting||!stages.length)return null;
   return {
    meeting,stages,
    prep:section(/^(?:preparacion|antes de la reunion)(?:$|\s*[:(])/u),
    process:section(/^(?:procesos? de (?:toma de decision|decision)|proceso comercial)(?:$|\s*[:(])/u),
    support:blocks.filter(b=>(headings.test(b.type)||b.type==='toggle')&&/^(?:marco mental|adobo\s*:?\s*tu copiloto)(?:$|\s*[:(])/u.test(displayHeading(b))),
    intro:expansion?blocks.find(b=>b.type==='callout'&&plain(b).trim()):blocks.find(b=>b.type==='callout'&&dualIntro.test(plain(b))),
   };
  }
  function upsellSignals(blocks){
   const index=blocks.findIndex(b=>headings.test(b.type)&&displayHeading(b)==='donde buscar oportunidades de expansion');
   if(index<0)return null;
   const heading=blocks[index],siblings=[];
   for(const b of blocks.slice(index+1)){
    if(headings.test(b.type)||b.type==='toggle')break;
    siblings.push(b);
   }
   const body=[...(heading.children||[]),...siblings];
   return body.length?{heading,body,moved:[heading,...siblings]}:null;
  }
  function mountDiscoveryFlow(stage,block){
   const blocks=block.children||[];
   const inside=stage.querySelector(':scope > .guide-inner');
   if(!inside)return;
   const label=b=>normalize(plain(b));
   const marker=pattern=>blocks.findIndex(b=>pattern.test(label(b)));
   const guideAt=marker(/^spiced en discovery:/u);
   const situation=marker(/^s\s*[—–-]\s*situation$/u),pain=marker(/^p\s*[—–-]\s*pain$/u),impact=marker(/^i\s*[—–-]\s*impact$/u);
   const example=marker(/^ejemplo breve:\s*conecta el dolor con una solucion$/u);
   const event=marker(/^ce\s*[—–-]\s*critical event:/u),handoff=marker(/^recapitulacion de dolores y paso a la demo/u);
   const questions=blocks.slice(0,Math.max(guideAt,0)).map((b,i)=>b.type==='numbered_list_item'?i:-1).filter(i=>i>=0);
   // Preserve the ungrouped Notion view if the expected source shape changes.
   if(!(questions.length>=4&&questions.every((i,j)=>i===questions[0]+j)&&questions.at(-1)===guideAt-1&&
    guideAt<situation&&situation<pain&&pain<impact&&impact<example&&example<event&&event<handoff&&
    /spiced\s*-\s*situation/u.test(label(blocks[questions[0]]))&&/spiced\s*-\s*pain/u.test(label(blocks[questions[1]]))&&/spiced\s*-\s*impact/u.test(label(blocks[questions[2]]))))return;
   const [q0,q1,q2,q3]=questions;
   const steps=[
    ['operacion','Entiende la operación','¿Qué pasa hoy, desde que llega una consulta?', [blocks[q0],...blocks.slice(situation,pain),...blocks.slice(0,q0),...blocks.slice(guideAt,situation)]],
    ['dolor','Prioriza el dolor','¿Dónde se traba y cuál es el problema principal?', [blocks[q1],...blocks.slice(pain,impact)]],
    ['impacto','Mide el impacto','¿Cuánto les cuesta o qué consecuencia tiene?', [blocks[q2],...blocks.slice(impact,example)]],
    ['ejemplo','Comparte un ejemplo','Conecta ese dolor con una solución concreta.',blocks.slice(example,event)],
    ['viabilidad','Valida lo imprescindible','Revisa sistemas, equipo y qué significaría éxito.',blocks.slice(q3,guideAt)],
    ['urgencia','Aclara por qué ahora','¿Qué pasa si no llegan al hito?',blocks.slice(event,handoff)],
    ['demo','Confirma y pasa a la demo','Resume lo entendido y espera que el cliente confirme.',blocks.slice(handoff)]
   ];
   const current=new Map(Array.from(inside.children,node=>[node.id,node]));
   if(current.size!==blocks.length||steps.flatMap(([, , ,items])=>items).length!==blocks.length||blocks.some(b=>!current.has('guide-block-'+b.id)))return;
   const group=el('div','guide-discovery');group.setAttribute('role','group');group.setAttribute('aria-label','Flujo de discovery');
   group.append(el('p','guide-discovery-intro','Abre solo el paso que necesites.'));
   for(const [i,[key,title,hint,items]] of steps.entries()){
    const row=el('details','guide-discovery-step');row.id='guide-discovery-'+block.id+'-'+key;
    row.setAttribute('name','discovery-'+block.id);
    const summary=el('summary'),copy=el('span','guide-discovery-copy'),number=el('span','guide-discovery-number',String(i+1)),chevron=el('span','guide-stage-chevron','›');
    copy.append(el('strong','',title),el('small','',hint));chevron.setAttribute('aria-hidden','true');summary.append(number,copy,chevron);
    const body=el('div','guide-discovery-body');
    for(const item of items)body.append(current.get('guide-block-'+item.id));
    row.append(summary,body);group.append(row);
   }
   inside.replaceChildren(group);
  }
  function renderStageTrack(blocks,content,{expansion=false,showSignals=false}={}){
   // Expansion flows do not borrow practice prompts keyed to opportunity stage numbers.
   const renderBlock=block=>node(block,'block',!expansion);
   const layout=trackLayout(blocks,expansion);
   if(!layout){for(const b of blocks)content.append(renderBlock(b));return null;}
   content.classList.add('guide-track');
   const {meeting,stages,prep,process,support}=layout;
   const signals=showSignals?upsellSignals(blocks):null;
   const intro=signals?.moved.includes(layout.intro)?undefined:layout.intro;
   const primary=renderBlock(meeting);
   if(primary.tagName!=='DETAILS'){for(const b of blocks)content.append(renderBlock(b));return null;}
   primary.classList.add('guide-meeting');primary.open=true;
   const summary=primary.querySelector(':scope > summary');
   const meetingLabel=expansion?'Reunión con el cliente':'Reunión con el lead';
   summary.textContent=meetingLabel;
   const inside=primary.querySelector(':scope > .guide-inner');
   let context=null;
   const stageIds=new Set(stages.map(stage=>stage.id));
   const loose=(meeting.children||[]).filter(block=>!stageIds.has(block.id));
   const introBlocks=[...(intro?[intro]:[]),...loose];
   if(introBlocks.length){
    context=el('details','guide-fold guide-reference guide-meeting-context');context.id='guide-meeting-context-'+meeting.id;
    const body=el('div','guide-inner');
    body.append(...introBlocks.map(block=>inside.querySelector('#'+CSS.escape('guide-block-'+block.id))||renderBlock(block)));
    context.append(el('summary','','Contexto y objetivo'),body);
   }
   const stageList=el('div','guide-stage-list');stageList.setAttribute('role','group');stageList.setAttribute('aria-label','Etapas de la reunión');
   for(const block of stages){
    let stage=inside.querySelector('#'+CSS.escape('guide-block-'+block.id))||renderBlock(block);
    if(stage.tagName!=='DETAILS'){
     const original=stage;stage=el('details','guide-fold');stage.id=original.id;
     const heading=el('div','guide-inner');
     for(const child of block.children||[])heading.append(renderBlock(child));
     stage.append(el('summary'),heading);
    }
    stage.classList.add('guide-stage');
    if(!expansion&&/^etapa\s+2\s*[-–—·:]\s*levantamiento de dolores y operativa/u.test(normalize(plain(block))))mountDiscoveryFlow(stage,block);
    const label=stage.querySelector(':scope > summary');
    const [,num,name]=plain(block).trim().match(/^etapa\s+(\d+(?:[.,]\d+)?)(?:\s*[-–—·:]\s*|\s+)?(.*)$/isu);
    const arrow=el('span','guide-stage-chevron','›');arrow.setAttribute('aria-hidden','true');
    label.replaceChildren(el('span','guide-stage-number','Etapa '+num),el('span','guide-stage-description',name.trim()),arrow);
    stageList.append(stage);
   }
   inside.replaceChildren(stageList);
   content.append(primary);
   const targets=[{id:primary.id,label:meetingLabel}];
   if(context){content.append(context);targets.push({id:context.id,label:'Contexto y objetivo'});}
   if(signals){
    const panel=el('details','guide-fold guide-reference guide-upsell-signals');panel.id='guide-block-'+signals.heading.id;
    const heading=el('summary');rich(heading,signals.heading.text);
    const body=el('div','guide-inner');body.append(...signals.body.map(renderBlock));
    panel.append(heading,body);content.append(panel);
    targets.push({id:panel.id,label:plain(signals.heading)});
   }
   if(prep){
    const details=renderBlock(prep);details.classList.add('guide-reference');
    const heading=details.querySelector(':scope > summary');
    if(heading){
     heading.textContent='Antes de la reunión';
     const duration=plain(prep).match(/\(([^)]+)\)\s*$/u)?.[1];
     if(duration)heading.append(el('span','guide-reference-meta',' · '+duration));
    }
    content.append(details);targets.push({id:details.id,label:'Antes de la reunión'});
   }
   if(process){
    const details=renderBlock(process);details.classList.add('guide-reference');
    const label=displayHeading(process).startsWith('proceso comercial')?'Proceso comercial':'Cómo se toma la decisión de compra';
    const heading=details.querySelector(':scope > summary')||details;
    if(heading.matches('summary,.guide-heading'))heading.textContent=label;
    content.append(details);targets.push({id:details.id,label});
   }
   if(support.length){
    const resources=el('details','guide-fold guide-reference');resources.id=expansion?'guide-expansion-resources':'guide-playbook-resources';
    const inside=el('div','guide-inner');
    for(const b of support)inside.append(renderBlock(b));
    resources.append(el('summary','','Recursos de apoyo'),inside);
    content.append(resources);targets.push({id:resources.id,label:'Recursos de apoyo'});
    for(const b of support)targets.push({id:'guide-block-'+b.id,label:plain(b)});
   }
   const moved=new Set([meeting,prep,process,intro,...support,...(signals?.moved||[])]);
   const level=blocks.some(b=>b.type==='heading_1')?'heading_1':'heading_2';
   for(const b of blocks){
    if(moved.has(b))continue;
    const entry=renderBlock(b);content.append(entry);
    if((b.type==='toggle'||b.type===level||normalize(plain(b))==='objeciones tipicas')&&plain(b))targets.push({id:entry.id,label:plain(b)});
   }
   return targets;
  }
  function renderFull(docs,destination){
   const fragment=document.createDocumentFragment(),toc=[];
   documentIds.clear();for(const doc of docs)documentIds.add(doc.id);
   for(const [i,doc] of docs.entries()){
    const section=el(i===0?'section':'details','guide-doc'+(i?' guide-related':''));section.id='guide-document-'+doc.id;
    const primaryScope=isPlaybook&&i===0;
    const title=el(i===0?'h2':'summary',primaryScope?'guide-track-title':'',primaryScope?'Playbook de venta nueva':doc.title);section.append(title);const content=el('div');
    const arranged=isPlaybook&&i===0?renderStageTrack(aeSourceBlocks(doc.blocks.filter(b=>!expansionScope(b))),content):null;
    if(arranged){title.classList.add('guide-track-accessible-title');section.classList.add('guide-track-card');}
    if(!arranged&&!(isPlaybook&&i===0))for(const b of isPlaybook?aeSourceBlocks(doc.blocks):doc.blocks)content.append(node(b));
    section.append(content);fragment.append(section);
    if(i<2)toc.push({id:section.id,label:i===0?'Inicio':'Documentos relacionados'});
    if(arranged)toc.push(...arranged);
    else if(i===0){const level=doc.blocks.some(b=>b.type==='heading_1')?'heading_1':'heading_2';for(const b of doc.blocks){if((b.type==='toggle'||b.type===level)&&plain(b)&&(!isPlaybook||(!expansionScope(b)&&b!==objectionBlock(doc))))toc.push({id:'guide-block-'+b.id,label:plain(b)});}}
   }
   destination.replaceChildren(fragment);return toc;
  }
  function rememberFolds(){if(isPlaybook&&scope&&mainDocument())titleFoldState.set(scope,new Map(Array.from(host.querySelectorAll('details[id]'),x=>[x.id,x.open])));}
  function activeHost(){return isPlaybook?(view==='practice'?practicePanel:view==='complete'?complete:objections):host;}
  const style=el('style');style.textContent=`
   .guide-tools{display:flex;gap:10px;flex-wrap:wrap;margin:0 22px 14px}.guide-note-card{padding:0 0 6px}.guide-note-card .myn{margin:0 22px 14px}.guide-status{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:18px 0 28px;color:var(--t2,#a1a1aa);font-size:13px}.guide-status button{cursor:pointer}.guide-doc{margin:28px 0 42px;padding:clamp(20px,3vw,42px);border:1px solid var(--b,#34353b);border-radius:24px;background:var(--surface,#191b20);line-height:1.65;overflow-wrap:anywhere}.guide-related>summary{cursor:pointer;font:500 24px var(--head,system-ui);color:var(--t,#fff)}.guide-related>summary:hover{color:var(--brand,#ffd540)}.guide-related>summary+div{margin-top:22px}.guide-doc>h2{margin:0 0 22px;font-size:clamp(24px,3vw,34px);color:var(--t,#fff)}.guide-line{display:flex;gap:10px;margin:10px 0;color:var(--t2,#b2b3bd)}.guide-line-body{min-width:0;flex:1;white-space:pre-wrap}.guide-line-body>.guide-line{white-space:normal}.guide-line strong{color:var(--t,#fff)}.guide-bullet{color:var(--brand,#ffd540);flex:none}.guide-heading{margin:28px 0 12px;scroll-margin-top:30px}.guide-fold{border:1px solid var(--b,#34353b);border-radius:16px;margin:14px 0;background:rgba(255,255,255,.018)}.guide-fold>summary{cursor:pointer;padding:18px 22px;font:500 19px var(--head,system-ui);color:var(--t,#fff)}.guide-fold>summary:hover{color:var(--brand,#ffd540)}.guide-inner{padding:0 22px 18px}.guide-callout,.guide-quote{padding:14px 18px;border-left:2px solid var(--brand,#ffd540);background:rgba(255,213,64,.045);border-radius:0 12px 12px 0}.guide-column_list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:20px}.guide-column_list>.guide-line-body{display:contents}.guide-table-wrap{overflow:auto;margin:20px 0}.guide-table-wrap table{min-width:100%;border-collapse:collapse;font-size:14px}.guide-table-wrap td{padding:12px 16px;border:1px solid var(--b,#34353b);white-space:pre-wrap;min-width:130px;vertical-align:top}.guide-doc a{color:var(--brand,#ffd540);text-underline-offset:3px}.guide-doc code,.guide-doc pre{font-family:ui-monospace,monospace;font-size:.9em;background:rgba(255,255,255,.06);border-radius:6px;padding:2px 5px}.guide-doc pre{white-space:pre-wrap;padding:18px}.guide-doc hr{border:0;border-top:1px solid var(--b,#34353b);margin:24px 0}.guide-doc [hidden]{display:none!important}.guide-notice{padding:18px;border:1px solid var(--b,#34353b);border-radius:14px;margin:18px 0}.guide-status a{color:var(--brand,#ffd540)}
   .guide-controls{display:grid;gap:14px;margin:22px 0 6px}.guide-filters{margin:0;padding:0;border:0;min-width:0}.guide-filters legend{color:var(--t2,#a1a1aa);font-size:13px;margin-bottom:8px}.guide-choices,.guide-tabs{display:flex;gap:8px;flex-wrap:wrap}.guide-filter{position:relative;cursor:pointer}.guide-filter input{position:absolute;opacity:0;width:1px;height:1px}.guide-filter span,.guide-tab{display:block;border:1px solid var(--b,#45454b);padding:9px 13px;border-radius:10px;color:var(--t,#fff);background:var(--surface,#191b20);font:inherit;cursor:pointer}.guide-filter input:checked+span,.guide-tab[aria-selected="true"]{color:var(--brand,#ffd540);border-color:var(--brand,#ffd540);background:rgba(255,213,64,.09)}.guide-filter input:focus-visible+span,.guide-tab:focus-visible,.guide-view:focus-visible{outline:2px solid var(--brand,#ffd540);outline-offset:3px}.guide-tabs{padding-bottom:12px;border-bottom:1px solid var(--b,#34353b)}.guide-view[hidden]{display:none!important} .guide-obj-stage{scroll-margin-top:24px}.guide-obj-card{border:1px solid var(--b,#34353b);border-radius:14px;padding:clamp(12px,3vw,20px);margin:0 0 10px;background:rgba(255,255,255,.02)}.guide-obj-card h4,.guide-obj-card h5{margin:0 0 8px;font-size:1rem}.guide-obj-card .guide-line:last-child{margin-bottom:0}
   .guide-meeting{margin-top:0;border-color:rgba(255,213,64,.42);background:linear-gradient(145deg,rgba(255,213,64,.08),transparent 55%)}.guide-meeting>summary{font-size:clamp(1.24rem,3vw,1.65rem);font-weight:600}.guide-meeting>.guide-inner,.guide-reference>.guide-inner{padding-inline:clamp(12px,3vw,22px)}.guide-stage-list{display:grid;gap:6px;margin:0}.guide-stage-list>.guide-stage{margin:0;min-width:0;border-radius:11px;scroll-margin-top:20px}.guide-stage-list>.guide-stage>summary{list-style:none;min-height:44px;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:8px;padding:8px clamp(9px,2vw,14px);font:600 .9rem/1.35 var(--head,system-ui)}.guide-stage>summary::-webkit-details-marker{display:none}.guide-stage>summary:focus-visible{outline:2px solid var(--brand,#ffd540);outline-offset:2px}.guide-stage-number{background:rgba(255,213,64,.09);color:var(--brand,#ffd540);border-radius:6px;padding:3px 6px;font-size:.72rem;white-space:nowrap}.guide-stage-description{min-width:0;overflow-wrap:anywhere}.guide-stage-chevron{font-size:1.25rem;color:var(--brand,#ffd540);transition:transform 180ms ease}.guide-stage[open]>summary .guide-stage-chevron{transform:rotate(90deg)}.guide-stage[open]>.guide-inner{animation:guide-stage-enter .2s cubic-bezier(.2,.7,.3,1) both}@keyframes guide-stage-enter{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:translateY(0)}}@media(prefers-reduced-motion:reduce){.guide-stage-chevron{transition:none}.guide-stage[open]>.guide-inner{animation:none}}.guide-reference-meta{color:var(--t2,#a1a1aa)}.guide-reference{background:transparent}.guide-reference>summary{font-size:1rem}
   .guide-obj-stage{border:1px solid var(--b,#34353b);border-radius:14px;margin-top:10px}.guide-obj-summary{display:flex;align-items:center;gap:9px;min-height:48px;padding:12px clamp(10px,3vw,18px);cursor:pointer;list-style:none}.guide-obj-summary::-webkit-details-marker{display:none}.guide-obj-summary:hover{color:var(--brand,#ffd540)}.guide-obj-chevron{flex:none;color:var(--brand,#ffd540);transition:transform .16s ease}.guide-obj-stage[open]>.guide-obj-summary>.guide-obj-chevron{transform:rotate(90deg)}.guide-obj-stage-title{flex:1;min-width:0;font-weight:600;overflow-wrap:anywhere}.guide-obj-count{flex:none;border:1px solid var(--b,#34353b);border-radius:999px;padding:2px 8px;color:var(--t2,#a1a1aa);font-size:.75rem}.guide-obj-cards{padding:0 clamp(8px,2vw,14px) 2px}.guide-obj-summary:focus-visible,.guide-meeting>summary:focus-visible,.guide-reference>summary:focus-visible{outline:2px solid var(--brand,#ffd540);outline-offset:2px}.guide-meeting>summary,.guide-reference>summary{padding-inline:clamp(12px,3vw,22px)}
   .guide-scope-bands{min-width:0}.guide-expansion-reveal{display:grid;grid-template-rows:0fr;opacity:0}.guide-expansion-reveal[data-expanded="true"]{grid-template-rows:1fr;opacity:1}.guide-expansion-clip{min-height:0;overflow:hidden}.guide-expansion-filters{border-inline-start:2px solid rgba(255,213,64,.34);margin:9px 0 5px;padding:0 6px 5px 12px}
   .guide-controls{gap:13px;margin:10px 0 4px}.guide-scope-bands .guide-choices{gap:8px}.guide-scope-bands .guide-filter .guide-choice-copy{display:grid;gap:2px;min-width:min(154px,32vw);padding:8px 12px;line-height:1.25;transition:background-color 160ms ease,border-color 160ms ease,color 160ms ease}.guide-choice-copy small{font-size:.73rem;color:var(--t2,#a1a1aa)}.guide-scope-bands .guide-filter:hover .guide-choice-copy{border-color:var(--brand,#ffd540)}.guide-expansion-reveal{transition:grid-template-rows 220ms cubic-bezier(.2,.7,.25,1),opacity 180ms ease}.guide-expansion-clip{padding-inline:4px;margin-inline:-4px}.guide-selection{margin:0 0 8px;font-size:.78rem;color:var(--t2,#a1a1aa)}.guide-selected-controls[hidden]{display:none!important}.guide-selected-controls .guide-tab{padding:7px 11px;font-size:.86rem;min-height:40px}.guide-controls .guide-filters legend{font-weight:600}.guide-controls .guide-filters{max-width:100%}
   html[data-playbook-scope] .hero{padding:clamp(14px,3vw,26px) 0 7px;min-height:0;margin-bottom:0}html[data-playbook-scope] .hero .kicker{display:none}html[data-playbook-scope] .hero h1{font-size:clamp(1.45rem,3.2vw,2rem);margin:0 0 4px;line-height:1.16}html[data-playbook-scope] .hero p{margin:0;font-size:.9rem;line-height:1.4}html[data-playbook-scope] .guide-status{margin:10px 0;color:var(--t2,#a1a1aa);font-size:.74rem}html[data-playbook-scope=unselected] main>.end{display:none}
   @media(prefers-reduced-motion:reduce){.guide-expansion-reveal,.guide-scope-bands .guide-filter .guide-choice-copy{transition:none}}
   .guide-discovery{display:grid;gap:6px;min-width:0}.guide-discovery-intro{margin:0 0 3px;font-size:.78rem;color:var(--t2,#a1a1aa)}.guide-discovery-step{border:1px solid var(--b,#34353b);border-radius:11px;background:var(--surface,#191b20);min-width:0;scroll-margin-top:12px}.guide-discovery-step[open]{border-color:rgba(255,213,64,.5)}.guide-discovery-step>summary{display:grid;grid-template-columns:26px minmax(0,1fr) 13px;gap:9px;align-items:center;list-style:none;min-height:48px;padding:7px clamp(8px,2vw,13px);cursor:pointer}.guide-discovery-step>summary::-webkit-details-marker{display:none}.guide-discovery-step>summary:focus-visible{outline:2px solid var(--brand,#ffd540);outline-offset:2px;border-radius:9px}.guide-discovery-step>summary:hover{color:var(--brand,#ffd540)}.guide-discovery-copy{display:grid;min-width:0;gap:2px;line-height:1.32}.guide-discovery-copy strong{font-size:.88rem}.guide-discovery-copy small{font-size:.75rem;color:var(--t2,#a1a1aa)}.guide-discovery-number{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;font-size:.75rem;font-weight:700;color:var(--brand,#ffd540);background:rgba(255,213,64,.09)}.guide-discovery-step[open]>.guide-discovery-body{animation:guide-stage-enter .2s cubic-bezier(.2,.7,.3,1) both}.guide-discovery-step[open]>summary>.guide-stage-chevron{transform:rotate(90deg)}.guide-discovery-body{padding:0 clamp(10px,3vw,18px) 10px}.guide-discovery-body>.guide-heading:first-child{margin-top:8px}.guide-discovery-step[id$="-ejemplo"]{border-inline-start:2px solid rgba(255,213,64,.7)}@media(prefers-reduced-motion:reduce){.guide-discovery-step[open]>.guide-discovery-body{animation:none}}
   dialog.guide-scenario-dialog{position:fixed;inset:0;margin:auto;box-sizing:border-box;width:min(480px,calc(100% - 28px));max-height:calc(100dvh - 40px);overflow-y:auto;overscroll-behavior:contain;padding:clamp(14px,3.5vw,22px);border-radius:16px;transform:none;transform-origin:center;opacity:1;pointer-events:auto}
   dialog.guide-scenario-dialog:not([open]){display:none}dialog.guide-scenario-dialog[open]{display:flex;animation:seller-enter .22s cubic-bezier(.2,.7,.3,1) both}dialog.guide-scenario-dialog::before{display:none}dialog.guide-scenario-dialog::backdrop{background:#080a1080;backdrop-filter:blur(6px);animation:seller-fade .2s ease both}.guide-scenario-dialog .pr-f{flex-wrap:wrap}.guide-scenario-dialog .pr-sel{min-width:min(100%,155px)}.guide-scenario-dialog .pr-h button{min-width:36px;min-height:36px;cursor:pointer}.guide-scenario-dialog :is(button,select):focus-visible{outline:2px solid var(--brand,#ffd540);outline-offset:2px}
   @media(prefers-reduced-motion:reduce){dialog.guide-scenario-dialog[open],dialog.guide-scenario-dialog::backdrop,dialog.guide-scenario-dialog.swap>*{animation:none}}
   .guide-track-card{margin-top:12px;padding:clamp(11px,2vw,23px)}.guide-track-card>.guide-track-accessible-title{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.guide-track-card .guide-meeting>.guide-inner{padding-bottom:12px}.guide-track-card .guide-meeting>summary{font-size:clamp(1.05rem,2.6vw,1.32rem);padding-block:12px}.guide-upsell-signals{border-inline-start:2px solid rgba(255,213,64,.5)}
   .guide-track>.guide-fold>summary{font:600 1.0625rem/1.4 var(--head,system-ui);padding:17px 20px}
   .guide-track>.guide-fold>summary :is(strong,b){font:inherit}
   .guide-track>.guide-meeting:not([open]){background:transparent;border-color:var(--b,#34353b)}
   .guide-track>hr{display:none}
   .guide-obj-scope{display:inline-block;margin:0 0 6px;padding:2px 8px;border:1px solid rgba(255,171,66,.4);border-radius:999px;color:#ffbd73;background:rgba(255,171,66,.1);font-size:.75rem}

  `;document.head.append(style);
  const status=el('div','guide-status'),caption=el('span','','Cargando la versión de Notion…'),refresh=el('button','btn sm','Actualizar');refresh.type='button';status.append(caption,refresh);host.before(status);

  const goodSellerHeading='el buen comercial de adereso';
  const isGoodSellerBlock=b=>normalize(plain(b))===goodSellerHeading&&(b.type==='toggle'||headings.test(b.type));
  const goodSeller=isPlaybook?createGoodSeller():null;
  function createGoodSeller(){
   const style=el('style');style.textContent=`
    .guide-seller-trigger{position:fixed;z-index:40;inset-inline-end:max(14px,env(safe-area-inset-right,0px));bottom:max(15px,env(safe-area-inset-bottom,0px));display:grid;justify-items:center;gap:6px;padding:0;border:0;background:transparent;color:var(--t,#fff);font:inherit;cursor:pointer}.guide-seller-trigger[hidden]{display:none}
    .guide-seller-trigger-mark{display:grid;place-items:center;box-sizing:border-box;width:50px;height:50px;border-radius:50%;border:1px solid var(--brand,#ffd540);background:var(--brand,#ffd540);color:#201900;box-shadow:0 8px 26px #0005;transition:transform 180ms ease,box-shadow 180ms ease}.guide-seller-trigger:hover .guide-seller-trigger-mark{transform:translateY(-2px);box-shadow:0 10px 28px #0007}
    .guide-seller-trigger-label{padding:3px 6px;border-radius:6px;background:var(--surface,#191b20);color:var(--t,#fff);font-size:11px;line-height:1.2;letter-spacing:.045em;font-weight:750;white-space:nowrap}
    .guide-seller-trigger svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.guide-seller-trigger:focus-visible,.guide-seller-close:focus-visible{outline:2px solid var(--brand,#ffd540);outline-offset:4px}
    @media(prefers-reduced-motion:reduce){.guide-seller-trigger-mark{transition:none}.guide-seller-trigger:hover .guide-seller-trigger-mark{transform:none}}
    .guide-seller-dialog{position:fixed;inset:0;margin:auto;box-sizing:border-box;width:min(720px,calc(100% - 28px));max-height:min(760px,calc(100dvh - 36px));padding:0;background:var(--surface,#191b20);color:var(--t,#fff);border:1px solid var(--b,#41434b);border-radius:20px;overflow:auto;overscroll-behavior:contain;box-shadow:0 24px 96px #0008}.guide-seller-dialog::backdrop{background:#080a1080;backdrop-filter:blur(6px)}
    .guide-seller-header{position:sticky;z-index:1;top:0;padding:20px clamp(15px,4vw,28px);display:flex;align-items:flex-start;justify-content:space-between;gap:12px;border-bottom:1px solid var(--b,#41434b);background:var(--surface,#191b20)}.guide-seller-header h2{margin:3px 0 0;font-size:clamp(1.28rem,4.5vw,1.75rem);line-height:1.2}.guide-seller-kicker{font-size:.75rem;color:var(--brand,#ffd540);font-weight:650;letter-spacing:.07em;text-transform:uppercase}.guide-seller-close{display:grid;place-items:center;width:44px;height:44px;flex:none;background:transparent;color:inherit;border:1px solid var(--b,#41434b);border-radius:10px;cursor:pointer;font-size:1.25rem}
    .guide-seller-content.guide-doc{margin:0;border:0;border-radius:0;padding:clamp(16px,4vw,28px);background:transparent}.guide-seller-content .guide-heading{line-height:1.25}.guide-seller-content em{color:var(--t2,#b2b3bd)}.guide-seller-venn{width:100%;height:auto;display:block;margin:0 0 16px}.guide-seller-content p{margin:10px 0}
    .guide-seller-dialog[open]{animation:seller-enter .22s cubic-bezier(.2,.7,.3,1) both}.guide-seller-dialog[open]::backdrop{animation:seller-fade .2s ease-out both}
    @keyframes seller-enter{from{opacity:0;transform:translateY(12px) scale(.987)}to{opacity:1;transform:translateY(0) scale(1)}}@keyframes seller-fade{from{opacity:0}to{opacity:1}}
    @media(prefers-reduced-motion:reduce){.guide-seller-dialog[open],.guide-seller-dialog[open]::backdrop{animation:none}}
    .guide-seller-onepager{display:grid;gap:14px;font-family:var(--font-body,system-ui)}.guide-seller-onepager p{margin:0}
    .guide-seller-map{margin:0;padding:12px 14px 14px;border:1px solid #3b3d49;border-radius:16px;background:radial-gradient(ellipse at 50% 0%,#242735,#181a22 80%)}
    .guide-seller-map .guide-seller-venn{display:block;width:min(100%,404px);margin:0 auto}.guide-seller-map figcaption{text-align:center;color:#f4f4f5;font-size:clamp(.9rem,2.8vw,1.075rem);font-weight:650;line-height:1.4}
    .guide-seller-steps{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
    .guide-seller-step{padding:12px 13px;border:1px solid #3b3d49;background:#21232d;border-radius:12px;display:grid;align-content:start;gap:5px;line-height:1.3}
    .guide-seller-step .seller-number{color:#ffdc68;font-weight:700;letter-spacing:.08em;font-size:.7rem}.guide-seller-step h3{font:700 .94rem/1.3 var(--font-body,system-ui);margin:0;color:#fff}.guide-seller-step p{font-size:.8rem;color:#c1c3cc;line-height:1.45}
    .guide-seller-example{margin:0;padding:10px 12px;border:0;border-inline-start:2px solid #ffdc68;border-radius:0 9px 9px 0;background:#ffdc6810;font-size:.82rem;color:#f2e9d0;line-height:1.5}.guide-seller-example strong{display:block;font-size:.68rem;text-transform:uppercase;letter-spacing:.06em;color:#ffdc68}
    .guide-seller-more>summary{cursor:pointer;width:fit-content;min-height:44px;align-content:center;color:#e2e4ed;font-size:.8rem;text-decoration:underline;text-underline-offset:3px}.guide-seller-more-body{margin-top:4px;border-top:1px solid #3b3d49}
    @media(max-width:500px){.guide-seller-onepager{gap:10px}.guide-seller-steps{grid-template-columns:1fr;gap:6px}.guide-seller-step{grid-template-columns:24px 1fr;padding:8px 10px;column-gap:4px;row-gap:2px}.guide-seller-step .seller-number{grid-row:span 2;padding-top:2px}.guide-seller-step p{grid-column:2}.guide-seller-map{padding:6px 10px 10px}}
    @media(max-width:460px){.guide-seller-dialog{border-radius:14px;width:calc(100% - 16px);max-height:calc(100dvh - 18px)}.guide-seller-trigger-mark{width:46px;height:46px}}
   `;document.head.append(style);
   const trigger=el('button','guide-seller-trigger');trigger.id='guide-good-seller-trigger';trigger.type='button';trigger.hidden=true;trigger.title='Guía del buen comercial en Adereso';
   trigger.setAttribute('aria-label',trigger.title);trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls','guide-good-seller');
   const svgNS='http://www.w3.org/2000/svg',svg=(tag,attrs)=>{const n=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
   const icon=svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true'});icon.append(svg('path',{d:'M12 7c-3-2-6-2-9-1v12c3-1 6-1 9 1 3-2 6-2 9-1V6c-3-1-6-1-9 1zm0 0v12'}));const mark=el('span','guide-seller-trigger-mark');mark.append(icon);
   trigger.append(mark,el('span','guide-seller-trigger-label','GUÍA COMERCIAL'));
   const dialog=el('dialog','guide-seller-dialog');dialog.id='guide-good-seller';dialog.setAttribute('aria-labelledby','guide-good-seller-title');
   const header=el('header','guide-seller-header'),heading=el('div'),title=el('h2','','Guía del buen comercial en Adereso');title.id='guide-good-seller-title';heading.append(el('div','guide-seller-kicker','One-pager · Playbook comercial'),title);
   const close=el('button','guide-seller-close','×');close.type='button';close.setAttribute('aria-label','Cerrar guía');close.autofocus=true;
   const body=el('section','guide-seller-content guide-doc');header.append(heading,close);dialog.append(header,body);document.body.append(trigger,dialog);
   function venn(){
    const graphic=svg('svg',{class:'guide-seller-venn',viewBox:'0 0 380 192',role:'img','aria-label':'Diagrama de Venn: habilidades comerciales y dominio del producto. En el cruce, AE/KAM: conecta la necesidad con una solución.'});
    const defs=svg('defs',{}),clip=svg('clipPath',{id:'seller-venn-left'});clip.append(svg('circle',{cx:136,cy:96,r:86}));defs.append(clip);graphic.append(defs);
    graphic.append(svg('circle',{cx:136,cy:96,r:86,fill:'#202e50',stroke:'#748cc6','stroke-width':1.4}),svg('circle',{cx:244,cy:96,r:86,fill:'#153a35','fill-opacity':.87,stroke:'#68b3a0','stroke-width':1.4}),svg('circle',{cx:244,cy:96,r:86,fill:'#ffdc68','clip-path':'url(#seller-venn-left)'}));
    for(const [x,y,size,label,color] of [[103,91,13,'Habilidades','#e4ebff'],[103,109,13,'comerciales','#e4ebff'],[277,91,13,'Dominio del','#d5fff0'],[277,109,13,'producto','#d5fff0'],[190,101,13,'AE/KAM','#262013']]){
     const labelNode=svg('text',{x,y,fill:color,'text-anchor':'middle','font-size':size,'font-family':'system-ui,sans-serif','font-weight':700});labelNode.textContent=label;graphic.append(labelNode);
    }
    return graphic;
   }
   function onePager(block,expanded){
    const page=el('div','guide-seller-onepager'),figure=el('figure','guide-seller-map');
    figure.append(venn(),el('figcaption','','El comercial conecta lo que el cliente necesita con lo que Adereso puede resolver.'));
    const steps=el('ol','guide-seller-steps');
    for(const [number,title,detail] of [
     ['01','Entiende','Parte de un caso real. Confirma dolor, impacto y prioridad.'],
     ['02','Demuestra','Muestra su flujo y acuerda qué resultado probaría que funciona.'],
     ['03','Ayuda a decidir','Aclara quién valida, quién decide y el próximo paso con fecha.']
    ]){
     const step=el('li','guide-seller-step');step.append(el('span','seller-number',number),el('h3','',title),el('p','',detail));steps.append(step);
    }
    const example=el('blockquote','guide-seller-example');
    example.append(el('strong','','Una frase para usar'),el('p','','«Si la prueba cumple lo que acordamos, ¿qué tendría que pasar por dentro para que puedan avanzar?»'));
    const more=el('details','guide-seller-more');more.open=expanded;const moreBody=el('div','guide-seller-more-body');
    moreBody.append(...block.children.filter(b=>b.type!=='image').map(b=>node(b,'seller',false)));
    more.append(el('summary','','Ver ejemplos y pauta completa'),moreBody);
    page.append(figure,steps,example,more);return page;
   }
   function open(){if(dialog.open)return;dialog.showModal();dialog.scrollTop=0;close.focus({preventScroll:true});notifyUsage('playbook','playbook_view','good-seller');}
   trigger.addEventListener('click',open);
   close.addEventListener('click',()=>dialog.close());
   dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const b=dialog.getBoundingClientRect();if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)dialog.close();});
   dialog.addEventListener('close',()=>{if(!trigger.hidden)trigger.focus({preventScroll:true});});
   return {render(block){
    const ready=Boolean(block?.children?.length);
    trigger.hidden=!ready;
    if(!ready){if(dialog.open)dialog.close();return;}
    body.replaceChildren(onePager(block,Boolean(body.querySelector('.guide-seller-more')?.open)));
   }};
  }

  // Do not silently present the embedded, dated copy as current while the source is unavailable.
  host.replaceChildren();const loading=el('p','guide-notice','Cargando contenido…');host.append(loading);
  const chooser=isPlaybook?setupPlaybookControls():null;
  const tabs=chooser?.buttons||[];
  let practiceDeck=null;
  if(isPlaybook){
   document.querySelector('.guide-controls').after(status);
   const hero=document.querySelector('.hero');
   if(hero?.querySelector('h1'))hero.querySelector('h1').textContent='Playbook comercial';
   if(hero?.querySelector('p'))hero.querySelector('p').textContent='Elige el tipo de venta para abrir su recorrido.';
  }
  if(isPlaybook){mountPracticeStyle();practiceDeck=setupPractice(practicePanel);tocTargets.practice=[{id:practiceDeck.id,label:'Practicar'}];complete.append(loading);objections.append(el('p','guide-notice','Cargando objeciones…'));showPlaybookView(view);}
  document.querySelectorAll('.hero .tl,.hero .legend').forEach(x=>x.hidden=true);
  const sidebarDate=document.querySelector('.side-box .dt,.chapter-resource-panel .dt');if(sidebarDate)sidebarDate.textContent='Conectando con Notion';
  const flow=guide==='operativa'?createFlow():null;

  function createFlow(){
   const stylesheet=el('link');stylesheet.rel='stylesheet';stylesheet.href='/hub-content/operativa/adobo-flow.css';document.head.append(stylesheet);
   const trigger=el('button','adobo-flow-trigger','Ver flujo comercial');
   trigger.type='button';trigger.hidden=true;
   trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls','adobo-flow');
   (document.querySelector('.hero p')||status).after(trigger);

   const dialog=el('dialog','adobo-flow');dialog.id='adobo-flow';
   dialog.setAttribute('aria-labelledby','adobo-flow-title');
   const header=el('header','adobo-flow-header');
   const heading=el('div');
   const title=el('h2','','Mapa de Operativa');title.id='adobo-flow-title';
   const hint=el('p','','Toca un nodo para extender el flujo o ver su detalle.');
   heading.append(title,hint);
   const scope=el('details','adobo-flow-scope');
   const scopeContent=el('div','adobo-flow-scope-content');
   const preface=el('div');
   const source=el('a','','Ver fuente en Notion');source.target='_blank';source.rel='noopener noreferrer';
   scopeContent.append(preface,source);scope.append(el('summary','','Alcance y fuente'),scopeContent);
   const close=el('button','adobo-flow-icon','×');close.type='button';close.setAttribute('aria-label','Cerrar flujo');close.autofocus=true;
   const headerActions=el('div','adobo-flow-header-actions');headerActions.append(scope,close);
   header.append(heading,headerActions);

   const workspace=el('div','adobo-flow-workspace');
   const viewport=el('div','adobo-flow-viewport');
   viewport.tabIndex=0;viewport.setAttribute('role','region');viewport.setAttribute('aria-label','Lienzo del flujo comercial. Usa las flechas para moverlo.');
   const canvas=el('canvas','adobo-flow-lines');canvas.setAttribute('aria-hidden','true');
   const world=el('div','adobo-flow-world');
   viewport.append(canvas,world);

   const toolbar=el('div','adobo-flow-toolbar');toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','Controles del mapa');
   const zoomOut=el('button','adobo-flow-icon','−');zoomOut.type='button';zoomOut.setAttribute('aria-label','Alejar');
   const scaleLabel=el('output','adobo-flow-scale');
   const zoomIn=el('button','adobo-flow-icon','+');zoomIn.type='button';zoomIn.setAttribute('aria-label','Acercar');
   const fit=el('button','adobo-flow-fit','Encuadrar');fit.type='button';
   toolbar.append(zoomOut,scaleLabel,zoomIn,fit);

   const detail=el('section','adobo-flow-detail');detail.id='adobo-flow-detail';detail.hidden=true;
   const detailHeader=el('div','adobo-flow-detail-header');
   const detailTitle=el('h3');detailTitle.id='adobo-flow-stage';
   detail.setAttribute('aria-labelledby',detailTitle.id);
   const detailClose=el('button','adobo-flow-icon','×');detailClose.type='button';detailClose.setAttribute('aria-label','Cerrar detalle');
   detailHeader.append(detailTitle,detailClose);
   const cards=el('div','adobo-flow-cards');detail.append(detailHeader,cards);
   workspace.append(viewport,toolbar,detail);dialog.append(header,workspace);
   document.body.append(dialog);

   const definitions=[
    {id:'sdr',label:'Captación',detail:'SDR · Prospección y calificación',codes:['SDR'],main:true},
    {id:'sale',label:'Venta',detail:'E1–E5.1 · De reunión a negociación',codes:['E1','E2','E3','E4','E5'],main:true},
    {id:'delivery',label:'Firma y servicio',detail:'E6–E8 · De firma a servicio iniciado',codes:['E6','E7','E8'],main:true},
    {id:'expansion',label:'Expansión',detail:'E0 · Entrada desde cartera',codes:['E0']},
    {id:'loss',label:'Pérdidas y churn',detail:'Salidas de venta y servicio',codes:['Salidas']},
    {id:'health',label:'Saneación y control',detail:'Apoyo transversal',codes:['Todo el pipeline']},
   ];
   const width=208,height=82,gap=258,lane=154,minZoom=.26,maxZoom=1.45;
   const openGroups=new Map(),buttons=new Map();
   const camera={x:0,y:0,k:1};
   let groups=[],graph={nodes:[],edges:[]},selected='',opener=null,frame=0;
   let canvasWidth=0,canvasHeight=0;
   const pointers=new Map();
   const compact=matchMedia('(max-width: 719px)');

   function buildGraph(){
    const nodes=[],edges=[],bounds=new Map();
    const add=(item,x,y,group,stage)=>{
     const n={id:stage?.heading.id||group.id,x,y,group,stage,title:item.label,caption:item.detail||item.code};
     nodes.push(n);return n;
    };
    const connect=(from,to,kind='primary',fromSide='right',toSide='left')=>{
     if(from&&to)edges.push({from,to,kind,fromSide,toSide});
    };
    let col=0,previous=null;
    for(const group of groups.filter(group=>group.main)){
     const root=add(group,col++*gap,lane,group);
     connect(previous,root);
     let tail=root;
     for(const stage of group.stages.slice(0,openGroups.get(group.id)||0)){
      const next=add(stage,col++*gap,lane,group,stage);
      connect(tail,next,'stage');tail=next;
     }
     bounds.set(group.id,{root,tail});previous=tail;
    }
    const sale=bounds.get('sale'),delivery=bounds.get('delivery');
    for(const group of groups.filter(group=>!group.main)){
     const positions={
      expansion:[Math.max(0,(sale?.root.x||gap)-gap*.45),0],
      loss:[(delivery?.root.x??previous?.x??gap)+gap*.4,312],
      health:[Math.max(0,(sale?.root.x||gap)-gap*.45),312],
      other:[0,462],
     };
     const [x,y]=positions[group.id];
     const root=add(group,x,y,group);
     if(group.id==='expansion')connect(root,sale?.root,'alternate','bottom','top');
     if(group.id==='loss'){
      connect(sale?.tail,root,'loss','bottom','top');
      connect(delivery?.tail,root,'loss','bottom','top');
     }
     if(group.id==='health')connect(root,sale?.root,'control','top','bottom');
     if(openGroups.has(group.id)){
      let tail=root;
      for(const [index,stage] of group.stages.slice(0,openGroups.get(group.id)||0).entries()){
       const next=add(stage,x+(index+1)*gap,y,group,stage);
       connect(tail,next,'stage');tail=next;
      }
     }
    }
    return {nodes,edges};
   }

   function point(n,side){
    if(side==='top')return [n.x+width/2,n.y];
    if(side==='bottom')return [n.x+width/2,n.y+height];
    return [n.x+(side==='right'?width:0),n.y+height/2];
   }
   function paint(){
    if(!dialog.open)return;
    world.style.transform=`translate(${camera.x}px,${camera.y}px) scale(${camera.k})`;
    viewport.style.setProperty('--grid-x',camera.x+'px');
    viewport.style.setProperty('--grid-y',camera.y+'px');
    viewport.style.setProperty('--grid-size',24*camera.k+'px');
    const w=viewport.clientWidth,h=viewport.clientHeight,ratio=Math.min(devicePixelRatio||1,2);
    if(w!==canvasWidth||h!==canvasHeight||canvas.width!==Math.round(w*ratio)){
     canvasWidth=w;canvasHeight=h;canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    const ctx=canvas.getContext('2d');if(!ctx)return;
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
    ctx.translate(camera.x,camera.y);ctx.scale(camera.k,camera.k);
    for(const edge of graph.edges){
     const {from,to,kind,fromSide,toSide}=edge;
     const [x1,y1]=point(from,fromSide),[x2,y2]=point(to,toSide);
     const vertical=fromSide==='bottom'||fromSide==='top';
     const mid=vertical?(y1+y2)/2:(x1+x2)/2;
     ctx.strokeStyle=ctx.fillStyle={primary:'#8394ab',stage:'#ffd46a',alternate:'#9d91f2',loss:'#fa9ba9',control:'#78c8bd'}[kind];
     ctx.lineWidth=1.55/camera.k;
     ctx.setLineDash(['primary','stage'].includes(kind)?[]:[5/camera.k,5/camera.k]);
     ctx.beginPath();ctx.moveTo(x1,y1);
     if(vertical)ctx.bezierCurveTo(x1,mid,x2,mid,x2,y2);
     else ctx.bezierCurveTo(mid,y1,mid,y2,x2,y2);
     ctx.stroke();
     if(kind==='control')continue;
     const angle=vertical?(toSide==='top'?Math.PI/2:-Math.PI/2):0;
     const length=6/camera.k;
     ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(x2,y2);
     ctx.lineTo(x2-length*Math.cos(angle-.55),y2-length*Math.sin(angle-.55));
     ctx.lineTo(x2-length*Math.cos(angle+.55),y2-length*Math.sin(angle+.55));
     ctx.closePath();ctx.fill();
    }
    scaleLabel.value=Math.round(camera.k*100)+'%';
    zoomOut.disabled=camera.k<=minZoom;zoomIn.disabled=camera.k>=maxZoom;
   }
   function queuePaint(){
    if(frame)return;
    frame=requestAnimationFrame(()=>{frame=0;paint();});
   }
   function usefulWidth(){
    return viewport.clientWidth-(!detail.hidden&&!compact.matches?detail.offsetWidth:0);
   }
   function usefulHeight(){
    return viewport.clientHeight-(!detail.hidden&&compact.matches?detail.offsetHeight:0);
   }
   function fitGraph(initial=false){
    if(!graph.nodes.length||!viewport.clientWidth)return;
    const left=Math.min(...graph.nodes.map(n=>n.x));
    const right=Math.max(...graph.nodes.map(n=>n.x+width));
    const top=Math.min(...graph.nodes.map(n=>n.y));
    const bottom=Math.max(...graph.nodes.map(n=>n.y+height));
    const w=usefulWidth(),h=usefulHeight();
    if(initial&&w<640){
     camera.k=Math.max(.58,Math.min(.8,(w-44)/(gap+width)));
     camera.x=22-left*camera.k;camera.y=h*.37-lane*camera.k;
    }else{
     camera.k=Math.max(minZoom,Math.min(1.05,(w-56)/(right-left),(h-104)/(bottom-top)));
     camera.x=(w-(right-left)*camera.k)/2-left*camera.k;
     camera.y=(h-42-(bottom-top)*camera.k)/2-top*camera.k;
    }
    queuePaint();
   }
   function showRange(first,last=first){
    if(!first)return;
    const w=usefulWidth(),h=usefulHeight();
    const needed=last.x+width-first.x;
    if(first!==last&&w<575)camera.k=Math.min(camera.k,Math.max(.58,(w-50)/needed));
    if(needed*camera.k<=w-48){
     camera.x=(w-needed*camera.k)/2-first.x*camera.k;
    }else{
     camera.x=24-first.x*camera.k;
    }
    const focusY=h*.43;
    camera.y=focusY-(first.y+height/2)*camera.k;
    queuePaint();
   }
   function zoom(k,x=viewport.clientWidth/2,y=viewport.clientHeight/2){
    const next=Math.min(maxZoom,Math.max(minZoom,k)),ratio=next/camera.k;
    camera.x=x-(x-camera.x)*ratio;camera.y=y-(y-camera.y)*ratio;camera.k=next;queuePaint();
   }

   function renderGraph(){
    graph=buildGraph();
    const live=new Set(graph.nodes.map(n=>n.id));
    for(const [id,button] of buttons)if(!live.has(id)){button.remove();buttons.delete(id);}
    for(const [i,n] of graph.nodes.entries()){
     let button=buttons.get(n.id);
     if(!button){
      button=el('button','adobo-flow-node');button.type='button';button.dataset.node=n.id;
      button.addEventListener('click',()=>activate(n.id));
      button.addEventListener('focus',()=>ensureInFrame(n.id));
      buttons.set(n.id,button);
     }
     if(world.children[i]!==button)world.insertBefore(button,world.children[i]||null);
     const isGroup=!n.stage&&n.group.stages.length>1;
     const expanded=isGroup?openGroups.has(n.id):selected===n.id;
     button.classList.toggle('is-stage',Boolean(n.stage));
     button.dataset.kind=n.group.id;
     button.style.left=n.x+'px';button.style.top=n.y+'px';
     button.setAttribute('aria-expanded',String(expanded));
     if(!isGroup)button.setAttribute('aria-controls',detail.id);
     else button.removeAttribute('aria-controls');
     const frontier=n.stage&&n.group.stages.indexOf(n.stage)===openGroups.get(n.group.id)-1&&openGroups.get(n.group.id)<n.group.stages.length;
     button.classList.toggle('is-frontier',Boolean(frontier));
     const label=el('span','adobo-flow-node-label',n.title);
     const caption=el('span','adobo-flow-node-caption',n.caption||'');
     const marker=el('span','adobo-flow-node-marker',isGroup?(expanded?'−':'+'):frontier?'+':'↗');
     marker.setAttribute('aria-hidden','true');
     button.replaceChildren(...(n.stage?[caption,label,marker]:[label,caption,marker]));
    }
    queuePaint();
   }
   function ensureInFrame(id){
    const n=graph.nodes.find(node=>node.id===id);if(!n)return;
    const left=camera.x+n.x*camera.k,top=camera.y+n.y*camera.k;
    const w=usefulWidth();
    if(left<12||left+width*camera.k>w-12||top<8||top+height*camera.k>usefulHeight()-8)showRange(n);
   }
   function showDetail(stage,nodeId){
    selected=stage?nodeId:'';
    detail.hidden=!stage;
    cards.replaceChildren();
    if(!stage)return;
    detailTitle.replaceChildren();rich(detailTitle,stage.heading.text);detail.scrollTop=0;
    let target=cards;
    for(const block of stage.blocks){
     if(block.type==='heading_3'){
      target=el('section','adobo-flow-card');
      const label=el('h4');rich(label,block.text);target.append(label);cards.append(target);
     }else target.append(node(block));
    }
   }
   function activate(id){
    const n=graph.nodes.find(item=>item.id===id);if(!n)return;
    const group=n.group;
    if(!n.stage&&group.stages.length>1){
     const opening=!openGroups.delete(id);
     if(opening)openGroups.set(id,1);
     if(!opening&&group.stages.some(stage=>stage.heading.id===selected))showDetail(null);
     renderGraph();
     const root=graph.nodes.find(item=>item.id===id);
     const first=opening?graph.nodes.find(item=>item.group.id===id&&item.stage):null;
     showRange(root,first||root);
     return;
    }
    const opening=selected!==id;
    const count=openGroups.get(group.id);
    const index=group.stages.indexOf(n.stage);
    const extendsRoute=opening&&count&&index===count-1&&count<group.stages.length;
    if(extendsRoute)openGroups.set(group.id,count+1);
    showDetail(opening?n.stage||group.stages[0]:null,id);
    renderGraph();
    const next=extendsRoute?graph.nodes.find(item=>item.stage===group.stages[count]):null;
    showRange(n,next||n);
   }
   const resize=new ResizeObserver(queuePaint);resize.observe(viewport);
   viewport.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.target.closest('button')||pointers.size>=2)return;
    pointers.set(event.pointerId,[event.clientX,event.clientY]);
    viewport.setPointerCapture(event.pointerId);viewport.classList.add('is-panning');
   });
   viewport.addEventListener('pointermove',event=>{
    const previous=pointers.get(event.pointerId);if(!previous)return;
    const next=[event.clientX,event.clientY],dx=next[0]-previous[0],dy=next[1]-previous[1];
    pointers.set(event.pointerId,next);
    if(pointers.size===1){camera.x+=dx;camera.y+=dy;queuePaint();return;}
    const [ax,ay]=[...pointers.entries()].find(([id])=>id!==event.pointerId)[1];
    const oldDistance=Math.hypot(ax-previous[0],ay-previous[1]);
    const newDistance=Math.hypot(ax-next[0],ay-next[1]);
    const rect=viewport.getBoundingClientRect();
    camera.x+=dx/2;camera.y+=dy/2;
    if(oldDistance>0)zoom(camera.k*newDistance/oldDistance,(ax+next[0])/2-rect.left,(ay+next[1])/2-rect.top);
    else queuePaint();
   });
   viewport.addEventListener('lostpointercapture',event=>{
    pointers.delete(event.pointerId);
    if(!pointers.size)viewport.classList.remove('is-panning');
   });
   viewport.addEventListener('wheel',event=>{
    event.preventDefault();
    if(event.ctrlKey||event.metaKey){
     const rect=viewport.getBoundingClientRect();
     zoom(camera.k*Math.exp(-event.deltaY*.012),event.clientX-rect.left,event.clientY-rect.top);
    }else{camera.x-=event.deltaX;camera.y-=event.deltaY;queuePaint();}
   },{passive:false});
   viewport.addEventListener('keydown',event=>{
    if(event.target!==viewport)return;
    const offset={ArrowLeft:[54,0],ArrowRight:[-54,0],ArrowUp:[0,54],ArrowDown:[0,-54]}[event.key];
    if(!offset)return;
    event.preventDefault();camera.x+=offset[0];camera.y+=offset[1];queuePaint();
   });
   zoomIn.addEventListener('click',()=>zoom(camera.k*1.2));
   zoomOut.addEventListener('click',()=>zoom(camera.k/1.2));
   fit.addEventListener('click',()=>fitGraph());
   detailClose.addEventListener('click',()=>{
    const last=selected;showDetail(null);renderGraph();buttons.get(last)?.focus();
   });
   function open(origin){
    if(!groups.length||dialog.open)return;
    opener=origin;dialog.showModal();fitGraph(true);
   }
   trigger.addEventListener('click',()=>open(trigger));
   close.addEventListener('click',()=>dialog.close());
   dialog.addEventListener('close',()=>{(opener?.isConnected?opener:trigger).focus({preventScroll:true});opener=null;});
   return {open,render(doc){
    const stages=[],intro=[];
    for(const block of doc?.blocks||[]){
     if(block.type==='heading_2'){
      const label=plain(block),split=label.indexOf(' · ');
      stages.push({heading:block,blocks:[],code:split<0?'':label.slice(0,split),label:split<0?label:label.slice(split+3)});
     }else (stages.at(-1)?.blocks??intro).push(block);
    }
    const assigned=new Set();
    groups=definitions.map(group=>({...group,stages:stages.filter(stage=>{
     const code=stage.code.match(/^(E\d+)/)?.[1]||stage.code;
     if(!group.codes.includes(code))return false;
     assigned.add(stage);return true;
    })})).filter(group=>group.stages.length);
    const other=stages.filter(stage=>!assigned.has(stage));
    if(other.length)groups.push({id:'other',label:'Otras etapas',stages:other});
    trigger.hidden=!groups.length;
    if(!groups.length){if(dialog.open)dialog.close();return false;}
    preface.replaceChildren(...intro.map(block=>node(block)));
    source.href=safe(doc.url)||'https://www.notion.so/'+flowPageId.replaceAll('-','');
    const activeStage=groups.flatMap(group=>group.stages.map(stage=>({group,stage}))).find(({group,stage})=>
     stage.heading.id===selected||(group.stages.length===1&&group.id===selected));
    showDetail(activeStage?.stage,selected);
    renderGraph();
    return true;
   }};
  }
  function mount(data){
   const anchor=Array.from(activeHost().querySelectorAll('[id]')).find(x=>x.getClientRects().length>0&&x.getBoundingClientRect().top>=0);const offset=anchor?.getBoundingClientRect().top;
   const open=new Set(Array.from(host.querySelectorAll('details[open]')).map(x=>x.id));
   const hero=document.querySelector('.hero');if(!isPlaybook&&hero?.querySelector('h1'))hero.querySelector('h1').textContent=data.title;
   if(!isPlaybook&&hero?.querySelector('p'))hero.querySelector('p').textContent='La guía del equipo comercial, con sus procesos, criterios y recursos.';
   const flowDoc=data.snapshot.documents.find(doc=>doc.id===flowPageId);
   const flowReady=flow?.render(flowDoc);
   const documents=flowReady?data.snapshot.documents.filter(doc=>doc!==flowDoc):data.snapshot.documents;
   if(isPlaybook){
    rememberFolds();
    const goodSellerBlock=documents[0]?.blocks.find(isGoodSellerBlock);
    goodSeller.render(goodSellerBlock);
    publishedDocs=goodSellerBlock?documents.map((doc,i)=>i===0?{...doc,blocks:doc.blocks.filter(b=>b!==goodSellerBlock)}:doc):documents;
    renderPlaybook();
   }
   else{
    const targets=renderFull(documents,host);
    if(nav){const links=document.createDocumentFragment();for(const {id,label} of targets){const a=el('a','',label);a.href='#'+id;links.append(a);}nav.replaceChildren(links);}
   }
   if(!isPlaybook)for(const x of host.querySelectorAll('details'))if(open.has(x.id))x.open=true;
   const updated=new Date(data.checkedAt||data.publishedAt).toLocaleString('es-CL',{dateStyle:'short',timeStyle:'short'});
   caption.textContent=data.error?'Mostrando la última versión guardada; no se pudo comprobar Notion.':'Sincronizado con Notion · '+updated;
   if(sidebarDate)sidebarDate.textContent=updated;
   if(anchor&&offset!=null){const next=document.getElementById(anchor.id);if(next)scrollBy(0,next.getBoundingClientRect().top-offset);}
   if(isPlaybook&&!version&&location.hash.startsWith('#guide-')){
    if(!scope)chooser.openOpportunity();
    requestAnimationFrame(()=>revealGuideTarget(location.hash.slice(1)));
   }
   version=data.version;pending=null;
   const q=document.getElementById('q');if(q?.value)search(q.value);
  }
  async function load(force=false){if(busy)return;busy=true;refresh.disabled=true;
   try{const r=await fetch('/api/guides/content?guide='+guide,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('source unavailable');const data=await r.json();if(data.schema!=='commercial-guide/v1'||data.guide!==guide||!data.snapshot?.documents?.length)throw Error('format');
    if(force||!version){mount(data);}
    else if(data.version!==version){pending=data;caption.textContent='Hay una versión nueva de Notion.';refresh.textContent='Ver cambios';}
    else if(data.error)caption.textContent='Última versión disponible · no se pudo comprobar Notion.';
    return true;
   }catch{caption.textContent=version?'Sin conexión · conservamos la última versión visible.':'No se pudo cargar Notion. Pulsa Actualizar para reintentar.';if(!version){loading.textContent='El contenido estará disponible al recuperar la conexión.';if(isPlaybook&&objections.firstElementChild)objections.firstElementChild.textContent='Las objeciones estarán disponibles al recuperar la conexión.';}return false;}
   finally{busy=false;refresh.disabled=false;}
  }
  refresh.onclick=()=>{if(pending)mount(pending);else load(true);refresh.textContent='Actualizar';};
  document.addEventListener('click',event=>{const a=event.target.closest('a[href^="#guide-"]');if(!a)return;event.preventDefault();event.stopImmediatePropagation();if(flow&&!document.getElementById('guide-document-'+flowPageId)&&a.hash==='#guide-document-'+flowPageId){flow.open(a);return;}revealGuideTarget(a.getAttribute('href').slice(1),event.detail===0);},true);
  function revealGuideTarget(id,focus=false){
   const legacyObjection=isPlaybook&&/^guide-block-(.+)$/u.exec(id)?.[1];
   let target=document.getElementById(id);
   if(!target&&legacyObjection)for(const prefix of ['guide-objection-stage-','guide-objection-card-','guide-objection-','guide-objection-intro-']){
    target=document.getElementById(prefix+legacyObjection);if(target)break;
   }
   if(!target&&isPlaybook&&id==='guide-expansion-objections')target=objections.querySelector('.guide-objections');
   if(!target)return;
   if(isPlaybook){if(practicePanel.contains(target)&&view!=='practice')showPlaybookView('practice');else if(objections.contains(target)&&view!=='objections')showPlaybookView('objections');else if(complete.contains(target)&&view!=='complete')showPlaybookView('complete');}
   let parent=target;while(parent){if(parent.tagName==='DETAILS')parent.open=true;parent=parent.parentElement;}
   if(focus){const next=target.querySelector(':scope > summary');if(next)next.focus({preventScroll:true});}
   target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
  }
  function search(value){const q=value.trim().toLocaleLowerCase();let count=0;for(const doc of activeHost().querySelectorAll('.guide-doc')){const hit=!q||doc.textContent.toLocaleLowerCase().includes(q);doc.hidden=!hit;if(hit)count++;if(q&&hit)doc.querySelectorAll('details').forEach(x=>x.open=x.textContent.toLocaleLowerCase().includes(q));}const cnt=document.getElementById('cnt');if(cnt)cnt.textContent=q?count+' secciones':'';const empty=document.getElementById('empty');if(empty)empty.style.display=q&&!count?'block':'none';}
  document.getElementById('q')?.addEventListener('input',event=>{event.stopImmediatePropagation();search(event.target.value);},true);
  for(const id of ['openAll','closeAll'])document.getElementById(id)?.addEventListener('click',event=>{event.stopImmediatePropagation();activeHost().querySelectorAll('details').forEach(x=>x.open=id==='openAll');},true);
  window.aderesoContentReady=load();setInterval(()=>{if(!document.hidden)load();},60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)load();});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
