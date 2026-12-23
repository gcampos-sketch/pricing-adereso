import {expect,test} from 'bun:test';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const source=await readFile(new URL('../../brochure.js',import.meta.url),'utf8');
const controller=source.slice(source.indexOf('const demoControls='),source.indexOf('function studioDetailsMarkup()'))+source.slice(source.indexOf('function createShoppingDemo(node)'),source.indexOf("section.querySelectorAll('[data-br-live-demo]').forEach"));
function setup(reduced=false,withBar=false){
 const scrub:any={},bar:any={value:'0',style:{setProperty(){}},setAttribute(){},addEventListener:(name:string,fn:any)=>scrub[name]=fn};
 const classes=()=>({toggle() {}}),handlers:any={},stageHandlers:any={},timers=new Map<number,()=>void>();let timerId=0,wait=0;const observers:any[]=[];
 const fields=['Juan','Aura Pro','Estado del pedido #1087','Atención con un ejecutivo'].map(shoppingValue=>({dataset:{shoppingValue},textContent:'—',classList:classes()}));
 const tags=[0,1,2].map(()=>({hidden:true})),reply={textContent:'Respuesta de la IA para el cliente.'},status={textContent:''},play={textContent:''},empty={hidden:false},summary={textContent:''},tagArea={classList:classes()};
 const stage={addEventListener:(name:string,fn:any)=>stageHandlers[name]=fn,contains:()=>false};
 const bodies=[0,1].map(()=>{const carousel:any={children:[{offsetLeft:0},{offsetLeft:210}],scrollTo:(v:any)=>carousel.lastScroll=v};const body:any={scrollTop:0,getBoundingClientRect:()=>({top:0}),querySelector:(s:string)=>s==='.br-shopping-products'?carousel:{getBoundingClientRect:()=>({top:100})},scrollTo:(v:any)=>body.lastScroll=v};return{body,carousel};});
 const panels=bodies.map(({body},i)=>({dataset:{shoppingPanel:i?'team':'client'},hidden:!!i,querySelector:()=>body}));
 const select=(s:string):any=>({'[data-studio-start]':withBar?{}:null,'[data-studio-count]':withBar?{}:null,'[data-studio-timeline]':withBar?bar:null,'[data-case-heading]':withBar?{}:null,'[data-case-caption]':withBar?{}:null,'[data-shopping-reply]':reply,'[data-shopping-hover]':stage,'[data-shopping-empty-tags]':empty,'[data-shopping-summary]':summary,'.br-ticket-tag-area':tagArea,'[data-shopping-status]':status,'[data-shopping-play]':play}[s]);
 const selectAll=(s:string):any[]=>({'[data-shopping-field]':fields,'[data-shopping-tag]':tags,'[data-shopping-panel]':panels,'[data-shopping-view-button]':[], '[data-demo-show]':[], '[data-demo-phase]':[], '[data-shopping-reply]':[reply]}[s]||[]);
 const node:any={dataset:{},querySelector:select,querySelectorAll:selectAll,addEventListener:(name:string,fn:any)=>handlers['node-'+name]=fn};
 const doc:any={hidden:false,addEventListener:(name:string,fn:any)=>handlers[name]=fn,dispatchEvent:(event:any)=>handlers[event.type]?.(event)};
 const media={matches:reduced,addEventListener() {}};
 const context:any={Date:{now:()=>0},requestAnimationFrame:()=>1,cancelAnimationFrame(){},document:doc,matchMedia:()=>media,CustomEvent:class{type:string;detail:any;constructor(type:string,options:any){this.type=type;this.detail=options.detail;}},clearTimeout:(id:number)=>timers.delete(id),setTimeout:(fn:()=>void,ms:number)=>{wait=ms;timers.set(++timerId,fn);return timerId;},IntersectionObserver:class{constructor(fn:any){observers.push(fn);}observe(){}}};
 runInNewContext(controller,context);context.createShoppingDemo(node);
 const tick=()=>{const entry=timers.entries().next().value;if(entry){timers.delete(entry[0]);entry[1]();}};
 const until=(phase:number)=>{for(let n=0;n<2500&&Number(node.dataset.demoStep)<phase;n++)tick();expect(node.dataset.demoStep).toBe(String(phase));};
 return{bar,scrub,get wait(){return wait;},node,fields,tags,reply,status,play,bodies,panels,timers,tick,until,doc,handlers,stageHandlers,visible:()=>observers[0]([{isIntersecting:true}]),arrive:()=>observers[1]([{isIntersecting:true}])};
}
test('the conversation waits for hover, types progressively, pauses on leave and resumes in place',()=>{
 const c=setup();c.visible();expect(c.timers.size).toBe(0);c.stageHandlers.pointerenter();c.tick();expect(c.node.dataset.demoStep).toBe('1');c.tick();const partial=c.reply.textContent;expect(partial.length).toBe(2);c.stageHandlers.pointerleave();expect(c.timers.size).toBe(0);expect(c.reply.textContent).toBe(partial);c.stageHandlers.pointerenter();c.tick();expect(c.reply.textContent.length).toBe(4);
});
test('the carousel slides before tags appear, then ticket fields are filled one at a time',()=>{
 const c=setup();c.visible();c.stageHandlers.pointerenter();c.until(3);expect(c.tags.every(t=>t.hidden)).toBe(true);c.until(4);expect(c.bodies[1].carousel.lastScroll.left).toBe(210);expect(c.tags.every(t=>t.hidden)).toBe(true);c.until(5);expect(c.node.dataset.shoppingView).toBe('team');expect(c.tags.every(t=>t.hidden)).toBe(true);c.tick();expect(c.tags.filter(t=>!t.hidden).length).toBe(1);expect(c.fields.every(f=>f.textContent==='—')).toBe(true);c.until(6);c.tick();expect(c.fields[0].textContent).toBe('J');expect(c.fields[1].textContent).toBe('—');c.until(7);expect(c.fields.slice(0,3).map(f=>f.textContent)).toEqual(c.fields.slice(0,3).map(f=>f.dataset.shoppingValue));expect(c.fields[3].textContent).toBe('—');expect(c.timers.size).toBe(1);c.until(8);expect(c.node.dataset.studioFocus).toBe('conversation');c.until(9);expect(c.node.dataset.studioFocus).toBe('handoff');c.until(10);expect(c.timers.size).toBe(0);
});
test('a hidden page stops typing and reduced motion has a complete, static ticket',()=>{
 const c=setup();c.visible();c.stageHandlers.pointerenter();c.until(1);c.doc.hidden=true;c.handlers.visibilitychange();expect(c.timers.size).toBe(0);const reduced=setup(true);reduced.visible();reduced.stageHandlers.pointerenter();expect(reduced.node.dataset.demoStep).toBe('10');expect(reduced.fields.slice(0,3).every(f=>f.textContent===f.dataset.shoppingValue)).toBe(true);expect(reduced.fields[3].textContent).toBe('Sofía · Logística');expect(reduced.timers.size).toBe(0);
});

test('manual classification and context steps open the team ticket rather than the client chat',()=>{const c=setup();c.visible();c.handlers['node-click']({target:{closest:(selector:string)=>selector==='[data-demo-phase]'?{dataset:{demoPhase:'7'}}:null}});expect(c.node.dataset.shoppingView).toBe('team');expect(c.node.dataset.demoStep).toBe('7');expect(c.fields.slice(0,3).every(f=>f.textContent===f.dataset.shoppingValue)).toBe(true);expect(c.timers.size).toBe(1);c.tick();expect(c.node.dataset.demoStep).toBe('7');expect(c.timers.size).toBe(1);});

function setupAssignment(){
 const c=setup(),original=c.node.querySelector,all=c.node.querySelectorAll,effects:any[]=[];
 const animate=(frames:any,options:any)=>{
  let finish!:()=>void;
  const effect={frames,options,finished:new Promise<void>(r=>finish=r),finish:()=>finish(),cancel(){},play(){},pause(){}};
  effects.push(effect);return effect;
 };
 const rect=(left:number,top:number,width:number,height:number)=>({left,top,width,height,right:left+width,bottom:top+height});
 const chip:any={textContent:'',animate,children:[{animate},{animate,querySelector:(q:string)=>q==='.br-connection-words'?{children:Array.from({length:5},()=>({animate}))}:{animate}},{animate}],getBoundingClientRect:()=>rect(50,200,106,26)};
 const ai={animate,querySelector:()=>chip,getBoundingClientRect:()=>rect(30,100,160,140)};
 const human={animate,getBoundingClientRect:()=>rect(30,116,160,140)};
 const aiCount={textContent:''},humanCount={textContent:''},owner={textContent:''};
 const nodes:any={'.br-ticket-inside':{getBoundingClientRect:()=>rect(10,0,300,600)},'[data-studio-ai-card]':ai,'[data-studio-human-card]':human,'[data-studio-ticket-owner]':chip,'[data-studio-ai-count]':aiCount,'[data-studio-human-count]':humanCount};
 c.node.querySelector=(q:string)=>nodes[q]||original(q);
 c.node.querySelectorAll=(q:string)=>q==='[data-studio-owner]'?[owner]:all(q);
 const select=(phase:string)=>c.handlers['node-click']({target:{closest:(q:string)=>q==='[data-demo-phase]'?{dataset:{demoPhase:phase}}:null}});
 c.visible();c.stageHandlers.pointerenter();
 return Object.assign(c,{select,chip,effects,owner,aiCount,humanCount});
}

test('the requested handoff changes owner before moving the same ticket to the executive queue',async()=>{
 const c=setupAssignment();c.select('9');
 expect(c.owner.textContent).toBe('Agente IA');
 expect(c.aiCount.textContent).toBe('3');expect(c.humanCount.textContent).toBe('1');
 c.tick();
 c.effects.find((e:any)=>e.options.duration===3900).finish();await Promise.resolve();
 expect(c.owner.textContent).toBe('Sofía · Logística');
 expect(c.chip.textContent).toBe(c.owner.textContent);
 expect(c.node.dataset.demoStep).toBe('9');
 c.tick();
 expect(c.node.dataset.demoStep).toBe('10');
 expect(c.effects.at(-1).frames[0].transform).toBe('translate(0px,-16px)');
 expect(c.effects.at(-1).frames[1].transform).toBe('translate(0,0)');
 expect(c.aiCount.textContent).toBe('2');expect(c.humanCount.textContent).toBe('2');
});

test('Studio starts when its midpoint reaches the reading area and preserves the story across views',()=>{const c=setup();c.visible();expect(c.timers.size).toBe(0);c.arrive();expect(c.timers.size).toBe(1);c.until(3);c.handlers['node-click']({target:{closest:(q:string)=>q==='[data-shopping-view-button]'?{dataset:{shoppingViewButton:'client'}}:null}});expect(c.node.dataset.demoStep).toBe('3');expect(c.node.dataset.shoppingView).toBe('client');});

test('clicking the Studio scene pauses explicitly until another click resumes',()=>{const c=setup();c.visible();c.stageHandlers.pointerenter();c.until(2);const click=()=>c.handlers['node-click']({target:{closest:(q:string)=>q==='[data-shopping-hover]'?{}:null}});click();expect(c.node.dataset.playbackPaused).toBe('true');expect(c.timers.size).toBe(0);c.stageHandlers.pointerleave();c.stageHandlers.pointerenter();expect(c.timers.size).toBe(0);click();expect(c.node.dataset.playbackPaused).toBeUndefined();expect(c.timers.size).toBe(1);});

test('Studio receives the ticket first, expands inside the demo and returns to the same chip',async()=>{
 const c=setupAssignment(),assignment=c.effects[0];
 expect(c.node.dataset.studioArrived).toBe('true');
 expect(c.owner.textContent).toBe('Sin asignar');
 expect(assignment.options.delay).toBeGreaterThan(c.effects.find((e:any)=>e.frames[0].transform==='translateY(-14px)').options.duration);
 expect(c.chip.innerHTML).toContain('br-ai-sphere');
 expect(c.chip.innerHTML).toContain('Asignando ticket #1042');
 expect(c.chip.innerHTML).toContain('Conectando</span>');
 expect(c.chip.innerHTML).toContain('<span>ecommerce</span><span>políticas</span><span>web</span><span>ERP</span><span>CRM</span>');
 const sweeps=c.effects.filter((e:any)=>e.frames[0].backgroundPosition);
 expect(sweeps).toHaveLength(6);
 const words=c.effects.filter((e:any)=>e.frames.some((f:any)=>f.transform==='translateY(5px)'||f.transform==='translateY(-5px)'));
 expect(words.map((e:any)=>e.frames[0].opacity)).toEqual([1,0,0,0,0]);
 expect(words.map((e:any)=>e.frames.at(-1).opacity)).toEqual([0,0,0,0,1]);
 expect(sweeps[0].options.duration*sweeps[0].options.iterations).toBeCloseTo(assignment.options.duration);
 expect(assignment.options.duration*(assignment.frames[2].offset-assignment.frames[1].offset)).toBeGreaterThanOrEqual(5000);
 expect(assignment.frames[1].transform).toBe('translate(90px,-10px)');
 expect(assignment.frames[0]).toMatchObject(assignment.frames.at(-1));
 assignment.finish();await Promise.resolve();
 expect(c.node.dataset.studioAssigning).toBeUndefined();
 expect(c.owner.textContent).toBe('Agente IA');
 c.tick();expect(c.node.dataset.demoStep).toBe('1');
});

test('jumping between assignments discards stale completions',async()=>{
 const c=setupAssignment();
 c.select('9');expect(c.chip.innerHTML).toContain('DERIVANDO A EJECUTIVO');
 c.effects[0].finish();await Promise.resolve();
 expect(c.node.dataset.studioReassigning).toBe('true');
 c.select('10');expect(c.chip.textContent).toBe('Sofía · Logística');
 expect(c.node.dataset.studioReassigning).toBeUndefined();
 c.select('2');c.effects.find((e:any)=>e.options.duration===3900).finish();await Promise.resolve();
 expect(c.owner.textContent).toBe('Agente IA');
});

test('each Studio industry rolls from the previous selection and holds for four seconds',()=>{
 const c=setupAssignment(),query=c.node.querySelector;
 const rolls:any[]=[];
 const animate=(_:unknown,timing:any)=>{rolls.push(timing);return {cancel(){}}};
 const previous={textContent:'',animate},heading={textContent:'',animate};
 const extra:any={'[data-case-previous]':previous,'[data-case-heading]':heading,'[data-case-caption]':{},'#br-industry-panel':{setAttribute(){}},'[data-industry-intro]':{},'.br-shopping-chatbody':{},'[data-industry-controls]':{}};
 query('[data-studio-ai-card]').dataset={};
 c.node.querySelector=(q:string)=>extra[q]||query(q);
 let from='Ecommerce · Venta';
 for(const [industry,name] of [['assisted','Venta asistida'],['auto','Automotriz'],['salud','Salud'],['hr','Reclutamiento (HR)']]){
  rolls.length=0;
  c.handlers['node-click']({target:{closest:(q:string)=>q==='[data-industry]'?{dataset:{industry}}:null}});
  c.tick();
  expect([previous.textContent,heading.textContent]).toEqual([from,name]);
  expect(rolls).toHaveLength(2);
  expect(rolls[0]).toMatchObject({duration:870,delay:250});
  expect(c.wait-rolls[0].duration-rolls[0].delay).toBe(4000);
  from=name;
 }
});

test('switching industries cancels the previous handoff and keeps bookings with the AI',async()=>{
 const c=setupAssignment(),original=c.node.querySelector,all=c.node.querySelectorAll;
 const chat={innerHTML:''},controls={innerHTML:''},ai=original('[data-studio-ai-card]');
 ai.dataset={};
 const panel={setAttribute(){}},intro={textContent:''};
 const extra:any={'[data-case-heading]':{},'[data-case-caption]':{},'#br-industry-panel':panel,'[data-industry-intro]':intro,'.br-shopping-chatbody':chat,'[data-industry-controls]':controls};
 c.node.querySelector=(q:string)=>extra[q]||original(q);
 c.node.querySelectorAll=(q:string)=>q==='[data-shopping-reply]'?[]:all(q);
 const change=(industry:string)=>c.handlers['node-click']({target:{closest:(q:string)=>q==='[data-industry]'?{dataset:{industry}}:null}});
 c.select('9');change('auto');c.tick();
 expect(extra['[data-case-heading]'].textContent).toBe('Automotriz');
 expect(c.node.dataset.caseIntro).toBe('true');
 expect(c.node.dataset.studioReassigning).toBeUndefined();
 expect(c.node.dataset.demoStep).toBe('0');
 expect(c.timers.size).toBe(1);
 expect(chat.innerHTML).toContain('Test drive · Sierra');
 expect(chat.innerHTML).toContain('Automotora Providencia');
 expect(chat.innerHTML).not.toContain('Aura Pro');
 c.until(10);expect(c.owner.textContent).toBe('Agente IA');expect(c.aiCount.textContent).toBe('3');
 change('salud');expect(chat.innerHTML).toContain('Evaluación facial');
 expect(chat.innerHTML).toContain('Recordatorio programado');
 expect(chat.innerHTML).not.toContain('Sierra');
 expect(controls.innerHTML).toContain('Asistencia');
 c.bodies[1].body.querySelector=(s:string)=>s==='.br-shopping-products'?null:{getBoundingClientRect:()=>({top:100})};
 c.until(10);expect(c.owner.textContent).toBe('Agente IA');
 expect(ai.dataset.demoShow.split(',')).toContain('10');
 change('ecommerce');expect(chat.innerHTML).toContain('Carrito creado');
 expect(chat.innerHTML.indexOf('Ir al checkout')).toBeGreaterThan(chat.innerHTML.indexOf('Carrito creado'));
 expect(chat.innerHTML.indexOf('pedido #1087')).toBeGreaterThan(chat.innerHTML.indexOf('Ir al checkout'));
 expect(ai.dataset.demoShow.split(',')).not.toContain('10');
});

test('ecommerce changes ticket, customer and case together and restores the sale on replay',()=>{
 const c=setup(),query=c.node.querySelector,all=c.node.querySelectorAll;
 const title={textContent:''},name={textContent:''},id={textContent:''};
 c.node.querySelector=(q:string)=>q==='[data-case-label]'?title:query(q);
 c.node.querySelectorAll=(q:string)=>q==='[data-case-name]'?[name]:q==='[data-case-id]'?[id]:all(q);
 c.visible();c.stageHandlers.pointerenter();c.until(7);
 expect([title.textContent,name.textContent,id.textContent]).toEqual(['Ecommerce · Postventa','Martín','#1043']);
 expect(c.fields[0].textContent).toBe('Martín');
 expect(c.fields[2].textContent).toBe('Estado del pedido #1087');
 c.handlers['node-click']({target:{closest:(q:string)=>q==='[data-demo-replay]'?{}:null}});
 expect([title.textContent,name.textContent,id.textContent]).toEqual(['Ecommerce · Venta','Juan','#1042']);
 expect(c.fields[0].textContent).toBe('—');
});

test('the post-sale introduction holds Juan until playback resumes and only then opens Martín',()=>{
 const c=setup(),query=c.node.querySelector;
 const all=c.node.querySelectorAll,delays:number[]=[];
 const record={animate:(_:unknown,timing:any)=>{delays.push(timing.delay);return {cancel(){}}}};
 c.node.querySelectorAll=(q:string)=>['[data-order-lookup]','[data-studio-query-result]'].includes(q)?[record]:all(q);
 const rolls:any[]=[];
 const animate=(_:unknown,timing:any)=>{rolls.push(timing);return {cancel(){}}};
 const previous={textContent:'',animate},heading={textContent:'',animate},caption={textContent:''};
 c.node.querySelector=(s:string)=>s==='[data-case-previous]'?previous:s==='[data-case-heading]'?heading:s==='[data-case-caption]'?caption:query(s);
 c.visible();c.stageHandlers.pointerenter();c.until(6);
 for(let i=0;i<300&&!c.node.dataset.caseIntro;i++)c.tick();
 expect(heading.textContent).toBe('Ecommerce · Postventa');
 expect(previous.textContent).toBe('Ecommerce · Venta');
 expect(rolls).toHaveLength(2);
 expect(rolls[0]).toMatchObject({duration:1250,delay:400});
 expect(c.wait-rolls[0].duration-rolls[0].delay).toBe(4000);
 expect(caption.textContent).toContain('Martín');
 expect(c.fields[0].textContent).toBe('Juan');
 const click=()=>c.handlers['node-click']({target:{closest:(q:string)=>q==='[data-shopping-hover]'?{}:null}});
 click();expect(c.timers.size).toBe(0);
 click();c.tick();
 expect(c.node.dataset.caseIntro).toBeUndefined();
 expect(c.node.dataset.demoStep).toBe('7');
 expect(delays).toEqual([2400,4300]);
 expect(c.wait).toBe(8800);
 expect(c.fields[0].textContent).toBe('Martín');
});

test('Sofía replies to Martín after the handoff and leaves the new pickup date open for confirmation',()=>{
 const c=setup(),query=c.node.querySelector;
 const timings:any[]=[];
 c.node.querySelector=(q:string)=>q==='[data-executive-reply]'?{animate:(_:unknown,timing:any)=>timings.push(timing)}:query(q);
 c.visible();c.stageHandlers.pointerenter();c.until(9);
 expect(timings).toHaveLength(0);
 c.until(10);
 expect(timings[0].delay).toBeGreaterThan(780);
 expect(query('[data-shopping-summary]').textContent).toContain('Falta que Martín confirme');
 const html=runInNewContext(controller+';shoppingMessages()',{}) as string;
 const reply=html.slice(html.indexOf('data-executive-reply'));
 expect(html.indexOf('data-executive-reply')).toBeGreaterThan(html.indexOf('✓ Sofía · Logística'));
 expect(reply).toContain('Hola, Martín');
 expect(reply).toContain('pedido #1087 el lunes en vez del sábado?');
 expect(reply).toContain('Sofía · Logística · 11:13');
});

test('Juan chooses one Aura Pro before the cart appears and the agent sends the checkout link in chat',()=>{
 const c=setup(),query=c.node.querySelector,cart={hidden:false};
 c.node.querySelector=(s:string)=>s==='.br-studio-receipt[data-shopping-turn="5"]'?cart:query(s);
 c.visible();c.stageHandlers.pointerenter();c.until(5);
 expect(cart.hidden).toBe(true);
 c.tick();expect(cart.hidden).toBe(false);
 c.until(6);expect(query('[data-shopping-summary]').textContent).toContain('enlace de pago');
 const html=runInNewContext(controller+';shoppingMessages()',{}) as string;
 const choice=html.indexOf('Quiero una Aura Pro');
 expect(choice).toBeGreaterThan(html.indexOf('br-shopping-carousel'));
 expect(html.indexOf('Carrito creado')).toBeGreaterThan(choice);
 const checkout=html.slice(html.indexOf('data-shopping-turn="6"'),html.indexOf('data-shopping-turn="7"'));
 expect(checkout).toContain('tienda.example/checkout/aura-pro');
 expect(checkout).toContain('Agente IA · 10:44');
 expect(html).toContain('br-shopping-ai" data-demo-show="6" data-shopping-turn="6"');
});

test('the Studio sphere follows the assignment clock and releases its frame on pause and cancellation',()=>{
 const frames=new Map<number,()=>void>();
 const sphere=runInNewContext(source.slice(source.indexOf(' function studioSphere('),source.indexOf(' function spotlight(chip,human)'))+';studioSphere',{
  intakeDelay:950,intakeDuration:4600,
  requestAnimationFrame:(fn:()=>void)=>{frames.set(1,fn);return 1;},
  cancelAnimationFrame:(id:number)=>frames.delete(id)
 });
 const positions:number[]=[];
 const ctx={setTransform(){},clearRect(){},beginPath(){},arc(x:number){positions.push(x);},fill(){}};
 const surface={currentTime:0};
 const effect=sphere({getContext:()=>ctx},surface);
 effect.play();expect(positions.length).toBe(0);
 surface.currentTime=2300;frames.get(1)!();
 expect(positions.length).toBeGreaterThan(1000);
 effect.pause();expect(frames.size).toBe(0);
 const first=positions[0];positions.length=0;
 effect.play();expect(positions.length).toBe(0);
 surface.currentTime=3200;frames.get(1)!();
 expect(positions[0]).not.toBe(first);
 effect.cancel();expect(frames.size).toBe(0);
});

test('Studio waits for the midpoint, counts down, assigns AI and then shows the reason on each replay',()=>{
 const c=setup(false,true),query=c.node.querySelector;
 const previous={textContent:'Ecommerce · Postventa'},title={textContent:''},caption={textContent:''};
 c.node.querySelector=(q:string)=>q==='[data-case-previous]'?previous:q==='[data-case-heading]'?title:q==='[data-case-caption]'?caption:query(q);
 c.visible();c.stageHandlers.pointerenter();expect(c.timers.size).toBe(0);c.arrive();
 for(let pass=0;pass<2;pass++){
  if(pass)c.handlers['node-click']({target:{closest:(q:string)=>q==='[data-demo-replay]'?{}:null}});
  for(const n of ['3','2','1']){
   expect(c.node.dataset.countdown).toBe(n);
   expect(c.wait).toBe(1000);
   c.tick();
  }
  expect(c.node.dataset.caseIntro).toBeUndefined();
  expect(c.wait).toBeGreaterThan(5000);
  c.tick();
  expect(c.node.dataset.caseIntro).toBe('true');
  expect(title.textContent).toBe('Ecommerce · Venta');
  expect(c.node.dataset.introMode).toBe('sale');
  expect(previous.textContent).toBe('');
  expect(c.wait).toBe(5000);
  expect(caption.textContent).toContain('Juan');
  expect(c.node.dataset.demoStep).toBe('0');
  c.stageHandlers.pointerenter();c.tick();
  expect(c.node.dataset.caseIntro).toBeUndefined();
  expect(c.node.dataset.demoStep).toBe('1');
 }
});

test('Juan has reading time, a follow-up and a tailored recommendation before checkout',()=>{
 const c=setup();
 c.visible();c.stageHandlers.pointerenter();
 c.until(1);
 expect(c.node.dataset.juanChat).toBe('true');
 expect(c.wait).toBeGreaterThanOrEqual(3500);
 expect(c.reply.textContent).toBe('');
 c.until(2);expect(c.wait).toBeGreaterThanOrEqual(3500);
 c.until(3);expect(c.wait).toBeGreaterThanOrEqual(5000);
 c.until(4);c.tick();expect(c.wait).toBeGreaterThanOrEqual(8000);
 c.until(5);expect(c.wait).toBeGreaterThanOrEqual(2500);
 c.until(6);expect(c.node.dataset.juanChat).toBe('true');
 c.until(7);expect(c.node.dataset.juanChat).toBe('false');
 const html=runInNewContext(controller+';shoppingMessages()',{}) as string;
 let last=-1;
 for(const phrase of ['Somos cuatro','¿cuántos cafés','Unos seis','Consultando catálogo','Para seis cafés','br-shopping-carousel','data-sale-followup','Seguimiento de la IA · 10 min después','seis cafés diarios','400 ml más','¿Te preparo el carrito','Agente IA · 10:43','Quiero una Aura Pro','Ir al checkout']){
  const index=html.indexOf(phrase);
  expect(index).toBeGreaterThan(last);last=index;
 }
});

test('the Studio timeline restores the ticket, resumes playback and respects pause',()=>{
 const c=setup(false,true);
 c.visible();c.arrive();
 const seek=(value:number)=>{
  c.scrub.pointerdown();c.bar.value=String(value);c.scrub.input();
  expect(c.timers.size).toBe(0);
  expect(Number(c.bar.value)).toBeCloseTo(value,-1);
  c.scrub.change();
 };
 seek(8000);expect(c.node.dataset.studioCase).toBe('postventa');
 expect(c.timers.size).toBe(1);
 seek(2500);expect(c.node.dataset.studioCase).toBe('ecommerce');
 expect(c.node.dataset.juanChat).toBe('true');
 c.handlers['node-click']({target:{closest:(s:string)=>s==='[data-shopping-hover]'?{}:null}});
 seek(5000);expect(c.timers.size).toBe(0);
 seek(10000);expect(c.node.dataset.demoStep).toBe('10');
 seek(0);expect(c.node.dataset.caseIntro).toBe('true');
 expect(c.timers.size).toBe(0);
});
test('the Studio chapter bar jumps directly to checkout and can replay the order introduction',()=>{
 const c=setup(false,true);
 c.visible();c.arrive();
 const chapter=(step:number)=>c.handlers['node-click']({target:{closest:(s:string)=>s==='[data-studio-chapter]'?{dataset:{demoPhase:String(step)}}:null}});
 chapter(5);expect(c.node.dataset.demoStep).toBe('5');
 chapter(7);expect(c.node.dataset.caseIntro).toBe('true');c.tick();
 expect(c.node.dataset.studioCase).toBe('postventa');
 chapter(1);expect(c.node.dataset.demoStep).toBe('1');
 expect(c.fields[0].textContent).toBe('—');
});

test('assisted ecommerce recommends first, qualifies the buyer and hands the selected delivery to Sales',()=>{
 for(const choice of ['Retiro en tienda','Despacho']){
  const c=setupAssignment(),query=c.node.querySelector,all=c.node.querySelectorAll;
  const chat={innerHTML:''},controls={innerHTML:''},preview={textContent:''},delivery={textContent:''};
  const ai=query('[data-studio-ai-card]');ai.dataset={};
  const extra:any={'[data-case-heading]':{},'[data-case-caption]':{},'#br-industry-panel':{setAttribute(){}},'[data-industry-intro]':{},'.br-shopping-chatbody':chat,'[data-industry-controls]':controls};
  c.node.querySelector=(q:string)=>extra[q]||query(q);
  c.node.querySelectorAll=(q:string)=>q==='[data-delivery-value]'?[delivery]:q==='[data-human-preview]'?[preview]:all(q);
  const click=(selector:string,dataset:any)=>c.handlers['node-click']({target:{closest:(s:string)=>s===selector?{dataset}:null}});
  click('[data-industry]',{industry:'assisted'});c.tick();
  expect(extra['[data-case-heading]'].textContent).toBe('Venta asistida');
  expect(controls.innerHTML).toContain('Datos');
  expect(chat.innerHTML).not.toContain('checkout');
  let last=-1;
  for(const text of ['br-shopping-carousel','Quiero comprar una','nombre completo y correo','juan@example.com','tu RUT','data-delivery="Retiro en tienda"','data-delivery="Despacho"','Cotización_2048.pdf','Te paso con Tomás','Tomás · Ventas']){
   const index=chat.innerHTML.indexOf(text);expect(index).toBeGreaterThan(last);last=index;
  }
  c.until(7);expect(c.owner.textContent).toBe('Agente IA');
  if(choice==='Despacho')click('[data-delivery]',{delivery:choice});
  else c.tick();
  expect(delivery.textContent).toBe(choice);
  c.until(8);expect(c.owner.textContent).toBe('Agente IA');
  c.until(9);expect(c.chip.innerHTML).toContain('Tomás · Ventas');
  c.until(10);expect(c.owner.textContent).toBe('Tomás · Ventas');
  expect(preview.textContent).toContain(choice);
  expect(c.humanCount.textContent).toBe('2');
  click('[data-industry]',{industry:'hr'});c.tick();
  expect(extra['[data-case-heading]'].textContent).toBe('Reclutamiento (HR)');
  expect(controls.innerHTML).toContain('CV');
  expect(chat.innerHTML).not.toContain('Juan');
  last=-1;
  for(const text of ['vacante de soporte','dos años','jornada completa','ana@example.com','CV_Ana_Rojas.pdf','Sí, adelante','Camila de RRHH','Camila · RRHH']){
   const index=chat.innerHTML.indexOf(text);expect(index).toBeGreaterThan(last);last=index;
  }
  c.until(8);expect(c.owner.textContent).toBe('Agente IA');
  c.until(9);expect(c.chip.innerHTML).toContain('Camila · RRHH');
  c.until(10);expect(c.owner.textContent).toBe('Camila · RRHH');
  expect(preview.textContent).toContain('CV recibido');
  click('[data-industry]',{industry:'ecommerce'});
  expect(chat.innerHTML).toContain('Ir al checkout');
  expect(chat.innerHTML).not.toContain('data-delivery');
  c.until(10);expect(c.owner.textContent).toBe('Sofía · Logística');
 }
});


test('Studio speed changes the current timeline wait without jumping chapters and resets in a fresh player',()=>{const c=setup(false,true);c.visible();c.arrive();const initial=c.wait;expect(initial).toBeGreaterThan(0);const button={textContent:'1×',setAttribute(){}};const speed=()=>c.handlers['node-click']({target:{closest:(q:string)=>q==='[data-demo-speed]'?button:null}});const phase=c.node.dataset.demoStep;speed();expect(button.textContent).toBe('1.5×');expect(c.wait).toBeCloseTo(initial/1.5);speed();expect(button.textContent).toBe('2×');expect(c.wait).toBeCloseTo(initial/2);speed();expect(button.textContent).toBe('1×');expect(c.wait).toBeCloseTo(initial);expect(c.node.dataset.demoStep).toBe(phase);const fresh=setup(false,true);fresh.visible();fresh.arrive();expect(fresh.wait).toBe(initial);});
