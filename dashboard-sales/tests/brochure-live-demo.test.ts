import { expect,test } from 'bun:test';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {load} from 'cheerio';
const source=await readFile(new URL('../../brochure.js',import.meta.url),'utf8');
const engine=source.slice(source.indexOf('function createLiveDemo(node)'),source.indexOf("section.querySelectorAll('[data-br-live-demo]').forEach"));
function setup(reduced=false,count=3,dispatch=false,scrubber=false){const phases=Array.from({length:count},(_,i)=>i).map(n=>({dataset:{demoPhase:String(n)},value:'',setAttribute(_k:string,v:string){this.value=v;}}));const content=['0','1,2','2'].map(value=>({dataset:{demoShow:value},hidden:false}));const handlers:any={},timers=new Map<number,()=>void>();let next=0,now=0;const delays=new Map<number,number>();const observers:Array<(entries:any[])=>void>=[];const doc:any={hidden:false,addEventListener:(name:string,fn:any)=>handlers[name]=fn,dispatchEvent:(event:any)=>handlers[event.type]?.(event)};const media={matches:reduced,addEventListener:(_name:string,fn:any)=>handlers.reduce=fn};const hoverHandlers:any={},surface={addEventListener:(name:string,fn:any)=>hoverHandlers[name]=fn,contains:()=>false},status={textContent:''};const scrubHandlers:any={},scrubPlayHandlers:any={},scrub:any={value:'0',style:{setProperty(){}},setAttribute(){},addEventListener:(name:string,fn:any)=>scrubHandlers[name]=fn},scrubPlay:any={textContent:'',setAttribute(){},addEventListener:(name:string,fn:any)=>scrubPlayHandlers[name]=fn},scrubLabel={textContent:''},scrubTime={textContent:''};const node:any={dataset:dispatch?{brLiveDemo:'dispatch'}:{},querySelector:(query:string)=>scrubber&&query==='[data-desk-timeline]'?scrub:scrubber&&query==='[data-desk-timeline-play]'?scrubPlay:scrubber&&query==='[data-desk-timeline-label]'?scrubLabel:scrubber&&query==='[data-desk-timeline-time]'?scrubTime:query==='[data-br-dispatch-hover]'?surface:['[data-br-dispatch-status]','[data-br-dispatch-play]'].includes(query)?status:null,querySelectorAll:(q:string)=>q==='[data-demo-phase]'?phases:q==='[data-demo-show]'?content:[],addEventListener:(_name:string,fn:any)=>handlers.click=fn};const context:any={requestAnimationFrame:()=>0,Date:class extends Date{static now(){return now;}},CustomEvent:class{type:string;detail:any;constructor(type:string,options:any){this.type=type;this.detail=options.detail;}},document:doc,matchMedia:()=>media,clearTimeout:(id:number)=>timers.delete(id),setTimeout:(fn:()=>void,delay:number)=>{timers.set(++next,fn);delays.set(next,delay);return next;},IntersectionObserver:class{constructor(fn:any){observers.push(fn);}observe(){}disconnect(){}}};runInNewContext(engine,context);context.createLiveDemo(node);return{scrub,scrubHandlers,scrubPlayHandlers,scrubTime,node,phases,content,handlers,hoverHandlers,doc,media,timers,delays,elapse:(ms:number)=>{now+=ms;},intersect:(visible:boolean,ratio=1)=>observers.forEach(fn=>fn([{isIntersecting:visible,intersectionRatio:ratio}])),tick:()=>{const entry=timers.entries().next().value;if(entry){timers.delete(entry[0]);entry[1]();}},click:(phase:string)=>handlers.click({target:{closest:(q:string)=>q==='[data-demo-phase]'?{dataset:{demoPhase:phase}}:null}})};}
test('each example advances only when visible, stops at the result, and pauses in a hidden tab',()=>{const c=setup();expect(c.timers.size).toBe(0);c.intersect(true);c.tick();expect(c.node.dataset.demoStep).toBe('1');c.doc.hidden=true;c.handlers.visibilitychange();expect(c.timers.size).toBe(0);c.doc.hidden=false;c.handlers.visibilitychange();c.tick();expect(c.node.dataset.demoStep).toBe('2');expect(c.timers.size).toBe(0);expect(c.content[0].hidden).toBe(true);expect(c.content[2].hidden).toBe(false);});
test('manual steps stay selected and reduced motion starts at the complete result',()=>{const c=setup();c.intersect(true);c.click('1');expect(c.node.dataset.demoStep).toBe('1');expect(c.timers.size).toBe(0);expect(c.phases[1].value).toBe('true');const reduced=setup(true);reduced.intersect(true);expect(reduced.node.dataset.demoStep).toBe('2');expect(reduced.timers.size).toBe(0);});
test('the product mockups keep one continuous Studio handoff instead of a duplicate chapter',()=>{let html='';const element:any={setAttribute(){},innerHTML:''};const document:any={currentScript:{src:'https://hub.test/brochure.js'},documentElement:{dataset:{}},createElement:()=>element,body:{append:(el:any)=>{html=el.innerHTML;}}};runInNewContext(source.slice(0,source.indexOf('if(publicView)'))+'})();',{document,URL});const $=load(html);expect($('[data-br-live-demo]').length).toBe(4);expect($('#br-journey-2').length).toBe(0);const studio=$('#br-studio-details');
 const tabs=studio.find('[role=tab]');
 expect(tabs.map((_,el)=>$(el).text()).get()).toEqual(['Integraciones','Agentes','Voice','Conocimiento','Capacidades','Derivación','Pruebas y mejora']);
 tabs.each((i,el)=>{
  const panel=studio.find('#'+$(el).attr('aria-controls'));
  expect(panel.attr('aria-labelledby')).toBe($(el).attr('id'));
  expect(panel.is('[hidden]')).toBe(i!==0);
 });
 expect(studio.find('[data-sd-agent]').length).toBe(8);
 expect(studio.find('[data-sd-agent][aria-pressed=true]').text()).toBe('Personalizado');
 const prompt=studio.find('[data-sd-example=custom]:not([hidden])').text();
 expect(prompt).toContain('NO-CODE');
 expect(prompt).toContain('¿A qué hora');
 expect(studio.find('#br-sd-panel-agents').text()).toContain('prompts en lenguaje natural');
 expect(studio.find('[data-sd-example]:not([hidden])').length).toBe(1);
 const capabilities=studio.find('#br-sd-panel-tools');
 expect(capabilities.find('[data-sd-task]').length).toBe(6);
 expect(capabilities.find('[aria-pressed=true]').text()).toBe('Buscar información');
 expect(capabilities.find('[data-sd-actions]:not([hidden])').length).toBe(1);
 expect(capabilities.find('[data-sd-actions]').map((_,el)=>$(el).find('article').length).get()).toEqual([4,4,4,4,4,4]);
 for(const term of ['Excel','cotización','otro agente','prioridad','temporizador global','MCP'])expect(capabilities.text()).toContain(term);
 const catalog=studio.find('#br-sd-panel-connections');
 catalog.find('.br-sd-connector b').each((_,el)=>{expect(capabilities.text()).not.toContain($(el).text())});
 expect(catalog.find('[data-sd-group]').map((_,el)=>$(el).find('.br-sd-connector').length).get()).toEqual([11,9,6,5,9,3,4,6,3,4]);
 expect(new Set(catalog.find('.br-sd-connector b').map((_,el)=>$(el).text()).get()).size).toBe(60);
 expect(tabs.first().attr('aria-selected')).toBe('true');
 expect(tabs.first().attr('aria-controls')).toBe(catalog.attr('id'));
 expect(catalog.find('.br-sd-connector svg').length).toBe(2);
 const logos=catalog.find('.br-sd-brand');
 expect(logos.length).toBe(58);
 expect(new Set(logos.map((_,el)=>$(el).attr('style')).get()).size).toBe(55);
 expect(catalog.find('[data-brand="slack"]').siblings('div').find('b').text()).toBe('Slack');
 for(const name of ['Shippify','RD Station Marketing','Stripe · Payment Links','Google Sheets · Leads','PostgreSQL','Zapier'])expect(catalog.text()).toContain(name);
 expect(catalog.find('.br-sd-connector svg path[d=undefined]').length).toBe(0);
 expect(studio.find('[data-studio-source] b').map((_,el)=>$(el).text()).get()).toEqual(['Archivos','Google Drive','Página web','Texto plano']);
 expect(studio.find('[data-studio-source-answer]:not([hidden])').length).toBe(1);
 expect(studio.find('#br-sd-panel-voice').text()).toContain('PILOTO');
 const experience=$('#br-journey-4');
 expect(experience.find('.br-journey-explain>[data-experience-details-open]').length).toBe(1);
 expect(experience.find('.xp-slide:not([inert])').length).toBe(1);
 expect(experience.find('.xp-CSAT button').length).toBe(5);
 expect(experience.find('.xp-CES button').length).toBe(5);
 expect(experience.find('.xp-FCR button').length).toBe(2);
 expect(experience.find('.xp-metric b').map((_,el)=>$(el).text()).get()).toEqual(['CSAT','CES','FCR']);
 expect(experience.find('.xp-chart circle').length).toBe(18);
 const engage=$('#br-journey-3');
 expect(engage.find('.br-journey-explain>[data-engage-details-open]').length).toBe(1);
 expect(engage.find('.eg-chat:not([hidden])').length).toBe(1);
 expect(engage.find('.eg-chat').map((_,el)=>$(el).attr('aria-label')).get()).toEqual(['Recuperación de carrito','Seguimiento de pedido','Promoción de producto','Recordatorio de cita','Recordatorio de test drive']);
 expect(engage.find('.eg-message [data-eg-response]').length).toBe(10);
 expect(engage.find('.eg-channels .br-channel-icon').length).toBe(2);
 for(const [mode,chapter]of[['dispatch','0'],['capture','1'],['followup','3']]){const demo=$('[data-br-live-demo="'+mode+'"]');expect(demo.closest('article.br-journey-panel').attr('id')).toBe('br-journey-'+chapter);expect(demo.find('[data-demo-phase]').length).toBe(mode==='dispatch'?13:5);expect(demo.find('[data-demo-replay]').length).toBe(mode==='dispatch'?2:1);}expect($('[data-br-live-demo="capture"] .br-shopping-carousel article').length).toBe(2);expect($('[data-br-live-demo="capture"] .br-capture-agents').length).toBe(0);expect($('.br-studio-ai-queue [data-studio-ai-card]').length).toBe(1);expect($('.br-studio-human-queue [data-studio-human-card]').length).toBe(1);expect($('[data-br-live-demo="capture"]').attr('data-shopping-view')).toBe('team');expect($('.br-studio-conversation').length).toBe(1);expect($('#br-shopping-client-panel').length).toBe(0);expect($('.br-studio-conversation .br-ticket-properties').attr('hidden')).toBeDefined();expect($('#br-shopping-team-panel').attr('aria-label')).toBe('Cola de IA y conversación');expect($('[data-studio-human-card]').attr('data-demo-show')).toBe('10');expect($('[data-studio-ai-card]').attr('data-demo-show')).toContain('8,9');expect($('.br-studio-human-queue>header').text()).toContain('Nueva conversación');expect($('[data-shopping-turn="8"]').first().text()).toContain('Quiero hablar con un ejecutivo');expect($('[data-br-live-demo="capture"]').text()).not.toContain('autoricé el cambio');expect($('[data-br-live-demo="capture"] .br-shopping-tagged').text()).toContain('Venta asistida');const desk=$('[data-br-live-demo="dispatch"]');expect(desk.find('.br-desk-product').length).toBe(1);expect(desk.find('[data-intake-channel]').length).toBe(4);expect(desk.find('[data-intake-route] path').attr('d')).toContain('M500 30V100');expect(desk.find('[data-context-phase="16"]').text()).toBe('Comentarios');
const facts=desk.find('.br-ticket-facts');
expect(facts.find('header').first().text()).toBe('Datos del cliente');
expect(facts.find('.br-client-details dd').length).toBe(3);
expect(facts.find('[data-demo-show="13"][data-human-value]').length).toBe(4);
expect(facts.find('.br-human-tags').attr('data-demo-show')).toBe('13');
const brands=facts.find('.br-crm-note[data-demo-show="13"] .br-crm-brands b');
expect(brands.map((_,el)=>$(el).text()).get()).toEqual(['HubSpot','Salesforce']);
for(const [selector,key] of [['.br-crm-brands b:first-child','hubspot'],['.br-crm-brands b:nth-child(2)','salesforce'],['.br-store-route','shopify']] as const){
 const logo=desk.find(selector).find(`.br-sd-brand[data-brand="${key}"][aria-hidden="true"]`);
 expect(logo.length).toBe(1);
 expect(logo.attr('style')).toBe(catalog.find(`[data-brand="${key}"]`).attr('style'));
}
expect(desk.find('.br-comments [data-comment-step="mention"] b').text()).toBe('@Pedro');
expect(desk.find('.br-comments .br-comment-reply').length).toBe(2);
expect(desk.find('.br-existing-ticket').length).toBe(2);expect(desk.find('[data-intake-ticket]').length).toBe(4);expect($('#br-journey-0 .br-parallel-case').length).toBe(0);expect($('.br-business-gain').length).toBe(0);expect($('.br-platform-guide').length).toBe(0);expect($('.br-platform-cards>a').length).toBe(4);expect($('.br-platform-cards .br-stage-icon svg').length).toBe(4);expect(desk.find('.br-desk-inbox [data-intake-ticket="1"]').length).toBe(1);expect(desk.find('.br-desk-assignment .br-desk-executive').length).toBe(0);expect(desk.find('[data-desk-owner]').length).toBe(4);expect($('.br-desk-detail').length).toBe(0);expect($('.br-credential-trust').parent().hasClass('br-proof-security')).toBe(true);expect($('.br-credential-pentest .br-credential-trust').length).toBe(0);});

test('Desk proceeds directly from arrivals to the human conversation',()=>{const c=setup(false,17,true);c.intersect(true);c.hoverHandlers.pointerenter();for(const phase of [1,2,3,4,10,11,12,13,14,15,16]){c.tick();expect(c.node.dataset.demoStep).toBe(String(phase));}expect(c.timers.size).toBe(0);expect(setup(true,17,true).node.dataset.demoStep).toBe('16');});

test('a second visible animation takes focus and pauses the previous one',()=>{const c=setup();c.intersect(true);expect(c.timers.size).toBe(1);c.handlers['brochure-demo-focus']({detail:{}});expect(c.timers.size).toBe(0);c.handlers['brochure-demo-focus']({detail:c.node});expect(c.timers.size).toBe(1);});

test('Desk starts on scroll, keeps playing without hover, and respects explicit pause',()=>{const c=setup(false,17,true);expect(c.timers.size).toBe(0);c.intersect(true,.3);expect(c.timers.size).toBe(0);c.intersect(true,.7);expect(c.timers.size).toBe(0);c.intersect(true,1);expect(c.timers.size).toBe(1);c.tick();expect(c.node.dataset.demoStep).toBe('1');c.hoverHandlers.pointerleave();expect(c.timers.size).toBe(1);const play=()=>c.handlers.click({target:{closest:(q:string)=>q==='[data-br-dispatch-play]'?{}:null}});play();expect(c.timers.size).toBe(0);c.hoverHandlers.pointerenter();expect(c.timers.size).toBe(0);c.hoverHandlers.pointerleave();play();expect(c.timers.size).toBe(1);c.tick();expect(c.node.dataset.demoStep).toBe('2');});

test('the Desk play button restarts from Juan after the human workflow finishes',()=>{const c=setup(false,17,true);c.intersect(true);c.hoverHandlers.pointerenter();for(let i=0;i<16;i++)c.tick();expect(c.node.dataset.demoStep).toBe('16');c.handlers.click({target:{closest:(selector:string)=>selector==='[data-br-dispatch-play]'?{}:null}});expect(c.node.dataset.demoStep).toBe('0');expect(c.timers.size).toBe(1);});

test('Desk moves the original query through its channel, lands once and resets for the next client',async()=>{const c=setup(false,10,true);const effects:any[]=[];const from={getBoundingClientRect:()=>({left:200,top:0,width:440,height:90}),animate:(frames:any[],options:any)=>{let finish!:()=>void;const effect={frames,options,finished:new Promise<void>(resolve=>finish=resolve),finish:()=>finish(),cancelled:false,paused:false,cancel(){this.cancelled=true;},pause(){this.paused=true;},play(){this.paused=false;}};effects.push(effect);return effect;}};const original=c.node.querySelector;c.node.querySelector=(selector:string)=>selector==='[data-intake-card]'?from:selector==='[data-intake-route]'?{getBoundingClientRect:()=>({left:0,top:190,width:1000,height:100,bottom:290})}:selector.startsWith('[data-intake-channel=')?{getBoundingClientRect:()=>({left:50,top:150,width:120,height:40,bottom:190})}:selector.startsWith('[data-intake-ticket=')?{getBoundingClientRect:()=>({left:50,top:300,width:220,height:90})}:original(selector);c.intersect(true);expect(effects.length).toBe(0);c.hoverHandlers.pointerenter();c.tick();expect(effects.length).toBe(1);expect(c.node.dataset.intakeMoving).toBe('1');expect(effects[0].frames[0].transform).toBe('translate(0px,0px) scale(1)');expect(effects[0].frames[38].transform).toBe('translate(0px,0px) scale(1)');expect(effects[0].options.duration).toBe(8000);expect(effects[0].frames[44].borderRadius).toBe('13px');expect(effects[0].frames[49].transform).toContain('translate(-310px,125px)');expect(effects[0].frames[80].transform).toContain('translate(-260px,243px)');expect(effects[0].frames[53].transform).toContain('scale('+10/440+','+10/90+')');expect(effects[0].frames[80].borderRadius).toBe('50%');const commonSegment=effects[0].frames.slice(53,77).map((f:any)=>f.transform.match(/translate\(([-.0-9]+)px,([-.0-9]+)px/)).filter(Boolean).map((m:any)=>({x:Number(m[1]),y:Number(m[2])}));expect(commonSegment.some((p:any)=>Math.abs(p.y-175)<.001&&p.x>-300&&p.x<80)).toBe(true);expect(commonSegment.some((p:any)=>Math.abs(p.x-80)<.001&&p.y>175&&p.y<245)).toBe(true);c.handlers.click({target:{closest:(q:string)=>q==='[data-br-dispatch-play]'?{}:null}});expect(effects[0].paused).toBe(true);c.handlers.click({target:{closest:(q:string)=>q==='[data-br-dispatch-play]'?{}:null}});expect(effects[0].paused).toBe(false);effects[0].finish();await Promise.resolve();expect(c.node.dataset.intakeMoving).toBeUndefined();expect(c.node.dataset.intakeLanded).toBe('1');expect(effects[0].cancelled).toBe(true);c.tick();expect(effects.length).toBe(1);expect(c.node.dataset.intakeLanded).toBe('2');expect(c.node.dataset.intakeMoving).toBeUndefined();});

test('Desk resumes autoplay after a selected step and cancels it on a new selection',()=>{const c=setup(false,17,true);c.intersect(true);c.click('13');c.hoverHandlers.pointerenter();expect(c.node.dataset.demoStep).toBe('13');expect(c.timers.size).toBe(1);c.tick();expect(c.node.dataset.demoStep).toBe('13');expect(c.timers.size).toBe(1);c.tick();expect(c.node.dataset.demoStep).toBe('14');c.click('15');expect(c.timers.size).toBe(1);c.click('16');expect(c.timers.size).toBe(0);c.hoverHandlers.pointerleave();c.hoverHandlers.pointerenter();expect(c.node.dataset.demoStep).toBe('16');expect(c.timers.size).toBe(0);});

test('arrival inserts the newest ticket first and moves existing rows before assigning',async()=>{
 const c=setup(false,17,true),effects:any[]=[],order:any[]=[];
 const animate=(frames:any[],options:any)=>{let resolve!:()=>void;const effect={frames,options,finished:new Promise<void>(r=>resolve=r),finish:()=>resolve(),cancel(){},pause(){},play(){}};effects.push(effect);return effect;};
 const row=(name:string)=>({name,hidden:false,animate,getBoundingClientRect(){return{left:50,top:300+order.indexOf(this)*100,width:220,height:90};}});
 const incoming=row('Juan'),paula=row('Paula'),luis=row('Luis');order.push(paula,luis,incoming);
 const inbox={querySelectorAll:()=>order,insertBefore:(target:any,first:any)=>{order.splice(order.indexOf(target),1);order.splice(order.indexOf(first),0,target);}};
 const original=c.node.querySelector;
 c.node.querySelector=(q:string)=>q==='[data-intake-card]'?{getBoundingClientRect:()=>({left:200,top:0,width:440,height:90}),animate}:q==='.br-desk-inbox'?inbox:q.startsWith('[data-intake-channel=')?{getBoundingClientRect:()=>({left:50,top:150,width:120,height:40,bottom:190})}:q==='[data-intake-ticket="1"]'?incoming:original(q);
 c.intersect(true);c.tick();expect(order.map(r=>r.name)).toEqual(['Paula','Luis','Juan']);
 effects[0].finish();await Promise.resolve();expect(order.map(r=>r.name)).toEqual(['Juan','Paula','Luis']);
 const shifts=effects.filter(e=>e.options.duration===1100);expect(shifts.length).toBe(2);expect(shifts[0].frames[0].transform).toBe('translateY(-100px)');
 expect(effects.at(-1).options.duration).toBe(1400);expect(c.node.dataset.assignmentActive).toBeUndefined();
});

 test('Desk moves focus from intake to conversation and then context, including manual selections',()=>{const c=setup(false,17,true);expect(c.node.dataset.deskFocus).toBe('intake');c.click('10');expect(c.node.dataset.deskFocus).toBe('conversation');c.click('12');expect(c.node.dataset.deskFocus).toBe('conversation');c.click('13');expect(c.node.dataset.deskFocus).toBe('context');c.click('16');expect(c.node.dataset.deskFocus).toBe('context');c.click('1');expect(c.node.dataset.deskFocus).toBe('intake');});

test('the assignment capsule lifts before the reel spins, shows a larger team and restores the selected owner',async()=>{
 const c=setup(false,17,true),effects:any[]=[],elements:any[]=[];
 const animate=(frames:any[],options:any)=>{let finish!:()=>void;const e={frames,options,finished:new Promise<void>(r=>finish=r),finish:()=>finish(),cancel(){},pause(){},plays:0,play(){this.plays++;}};effects.push(e);return e;};
 c.doc.createElement=()=>{const el:any={children:[],textContent:'',className:'',classList:{add(){}},append(child:any){this.children.push(child);},setAttribute(){},animate};elements.push(el);return el;};
 const styles=new Map<string,string>();const classes=new Set<string>(),chip:any={getBoundingClientRect:()=>({width:86,height:20}),style:{setProperty:(k:string,v:string)=>styles.set(k,v),removeProperty:(k:string)=>styles.delete(k)},textContent:'Sofía · Logística',classList:{add:(...names:string[])=>names.forEach(n=>classes.add(n)),remove:(...names:string[])=>names.forEach(n=>classes.delete(n))},replaceChildren(...children:any[]){this.children=children;},animate};
 const ticket={getBoundingClientRect:()=>({left:50,top:300,width:220,height:90}),classList:{add(){},remove(){}},setAttribute(){},removeAttribute(){},animate};
 const original=c.node.querySelector;c.node.querySelector=(q:string)=>q==='[data-intake-card]'?{getBoundingClientRect:()=>({left:200,top:0,width:440,height:90}),animate}:q.startsWith('[data-intake-channel=')?{getBoundingClientRect:()=>({left:50,top:150,width:120,height:40,bottom:190})}:q==='[data-intake-ticket="1"]'?ticket:q==='[data-desk-owner="1"]'?chip:original(q);
 c.intersect(true);c.tick();effects[0].finish();await Promise.resolve();expect(effects.length).toBe(2);effects[1].finish();await Promise.resolve();
 expect(styles.get('width')).toBe('86px');expect(styles.get('height')).toBe('20px');const departmentSpin=effects[2],userSpin=effects[3],capsule=effects[4],tracks=elements.filter(el=>el.className==='br-owner-reel-track'),departments=tracks[0].children.map((el:any)=>el.textContent),names=tracks[1].children.map((el:any)=>el.textContent);
 expect(departments[0]).toBe('Sin asignar');expect(names[0]).toBe('Sin asignar');
 expect(departmentSpin.options.delay-capsule.options.duration*capsule.frames[1].offset).toBeCloseTo(2000);
 for(const [i,spin] of [departmentSpin,userSpin].entries()){
  const mask=effects[7+i];
  expect(mask.options.delay).toBe(spin.options.delay);
  expect(mask.options.fill).toBe('backwards');
  expect(mask.frames[0].clipPath).toBe('inset('+(tracks[i].children.length-1)*12+'px 0 0)');
  expect(mask.frames.at(-1).clipPath).toBe('inset(0)');
 }
 expect(departments.at(-1)).toBe('Logística');expect(names.at(-1)).toBe('Sofía');expect(names.filter((n:string)=>n==='Sofía').length).toBe(1);expect(new Set(names).size).toBe(names.length);
 expect(departmentSpin.options.delay).toBeGreaterThan(capsule.options.duration*capsule.frames[1].offset);expect(userSpin.options.delay).toBeGreaterThan(departmentSpin.options.delay+departmentSpin.options.duration);expect(capsule.options.duration*capsule.frames[1].offset).toBeGreaterThanOrEqual(1200);expect(capsule.options.duration*capsule.frames[1].offset).toBeLessThan(1600);expect(effects[5].frames[0].opacity).toBe(1);expect(effects[5].frames[0].visibility).toBe('hidden');expect(effects[5].frames[2].visibility).toBe('visible');expect(effects[5].frames[2].offset).toBe(capsule.frames[1].offset);expect(effects[5].options.duration).toBe(capsule.options.duration);expect(effects[6].options.duration).toBe(capsule.options.duration);expect(capsule.frames[1].borderRadius).toBe('10px');expect(capsule.frames.at(-1).borderRadius).toBe('999px');expect(capsule.frames.at(-1).width).toBe('86px');expect(capsule.frames.at(-1).transform).toBe('translateY(0) scale(1)');expect(userSpin.options.delay+userSpin.options.duration).toBeLessThan(capsule.options.duration*capsule.frames[2].offset);
 expect(departmentSpin.frames[0].transform).toBe('translateY(-48px)');expect(departmentSpin.frames.at(-1).transform).toBe('translateY(12px)');expect(userSpin.frames[0].transform).toBe('translateY(-84px)');expect(userSpin.frames.at(-1).transform).toBe('translateY(12px)');departmentSpin.finish();await Promise.resolve();c.hoverHandlers.pointerenter();expect(departmentSpin.plays).toBe(0);userSpin.finish();await Promise.resolve();expect(classes.has('is-assignment-chosen')).toBe(true);capsule.finish();await Promise.resolve();expect(chip.textContent).toBe('Sofía · Logística');expect(classes.has('is-assigning')).toBe(false);expect(styles.size).toBe(0);expect(c.node.dataset.assignmentActive).toBeUndefined();
});

test('later tickets enter at the top, push Juan down and skip executive animation',async()=>{
 const c=setup(false,17,true),effects:any[]=[],order:any[]=[];
 const animate=(frames:any[],options:any)=>{let resolve!:()=>void;const effect={frames,options,finished:new Promise<void>(r=>resolve=r),finish:()=>resolve(),cancel(){},pause(){},play(){}};effects.push(effect);return effect;};
 const row=(name:string)=>({name,hidden:false,setAttribute(){},removeAttribute(){},animate,getBoundingClientRect(){return{left:50,top:300+order.indexOf(this)*100,width:220,height:90};}});
 const juan=row('Juan'),martin=row('Martín'),paula=row('Paula'),luis=row('Luis');order.push(juan,martin,paula,luis);
 const inbox={querySelectorAll:()=>order,insertBefore:(target:any,before:any)=>{order.splice(order.indexOf(target),1);order.splice(order.indexOf(before),0,target);},append:(target:any)=>{order.splice(order.indexOf(target),1);order.push(target);}};
 const original=c.node.querySelector;c.node.querySelector=(q:string)=>q==='[data-intake-card]'?{getBoundingClientRect:()=>({left:200,top:0,width:440,height:90}),animate}:q==='.br-desk-inbox'?inbox:q.startsWith('[data-intake-channel=')?{getBoundingClientRect:()=>({left:50,top:150,width:120,height:40,bottom:190})}:q==='[data-intake-ticket="2"]'?martin:original(q);
 c.intersect(true);c.click('2');expect(order.map(r=>r.name)).toEqual(['Martín','Juan','Paula','Luis']);expect(effects.some(e=>e.options.duration===3800)).toBe(false);
 const arrival=effects.at(-1);expect(arrival.options.duration).toBe(850);arrival.finish();await Promise.resolve();expect(c.node.dataset.assignmentActive).toBeUndefined();expect(effects.some(e=>e.options.delay===1400)).toBe(false);
});

test('classification dots arrive before each field fills and the next field waits its turn',()=>{
 const c=setup(false,17,true),effects:any[]=[],animate=(frames:any[],options:any)=>{const effect={frames,options,finished:new Promise(()=>{}),cancel(){},pause(){},play(){}};effects.push(effect);return effect;};
 const fields=Array.from({length:4},(_,i)=>({getBoundingClientRect:()=>({left:700,top:100+i*70,width:200,height:30}),animate}));
 const query=c.node.querySelector,queryAll=c.node.querySelectorAll;
 c.doc.createElement=()=>({className:'',animate,remove(){}});c.node.append=()=>{};c.node.getBoundingClientRect=()=>({left:0,top:0});
 c.node.querySelector=(s:string)=>s.startsWith('.br-desk-')?{getBoundingClientRect:()=>({right:600,top:200,height:50})}:query(s);
 c.node.querySelectorAll=(s:string)=>s==='[data-human-value]'?fields:queryAll(s);
 for(const [phase,length,budget] of [[10,0,4900],[11,0,3800],[12,0,3600],[13,8,10000]]){
  effects.length=0;c.click(String(phase));expect(effects.length).toBe(length);
  for(let i=0;i<length;i+=2){
   const dot=effects[i].options,field=effects[i+1].options;
   expect(dot.delay).toBeGreaterThan(1500);
   expect(field.delay).toBe(dot.delay+dot.duration);
   expect(field.delay+field.duration).toBeLessThan(effects[i+2]?.options.delay??budget);
  }
 }
});

test('Desk waits for the last reply, then shows tags, fields and the CRM option in order',()=>{
 const c=setup(false,18,true),query=c.node.querySelector,all=c.node.querySelectorAll;
 const times:Record<string,number[]>={};
 const item=(name:string)=>({getBoundingClientRect:()=>({width:0}),animate:(_:unknown,{delay,duration}:any)=>{
  times[name]=[delay,delay+duration];
  return {cancel(){},pause(){},play(){},finished:new Promise(()=>{})};
 }});
 c.node.getBoundingClientRect=()=>({left:0,top:0});
 c.node.querySelector=(q:string)=>q==='.br-crm-note'?item('crm'):query(q);
 c.node.querySelectorAll=(q:string)=>q==='.br-human-tags b'?[item('first'),item('second')]:q==='[data-human-value]'?['product','order','reason','summary'].map(item):all(q);
 c.intersect(true);
 for(let i=0;i<7;i++)c.tick();
 expect(c.node.dataset.demoStep).toBe('12');
 expect(Object.keys(times)).toHaveLength(0);
 c.tick();
 expect(c.node.dataset.demoStep).toBe('13');
 expect(times.first[1]).toBeLessThan(times.second[0]);
 expect(times.second[1]).toBeLessThan(times.product[0]);
 expect(times.summary[1]).toBeLessThan(times.crm[0]);
 expect(times.crm[1]).toBeLessThan(8000);
});

test('Desk shows the Shopify lookup before revealing both orders in sequence',()=>{
 const c=setup(false,18,true),query=c.node.querySelector,all=c.node.querySelectorAll;
 const times:Record<string,number[]>={};
 const item=(name:string)=>({animate:(_:unknown,{delay,duration}:any)=>{
  times[name]=[delay,delay+duration];
  return {cancel(){},pause(){},play(){}};
 }});
 const store={querySelectorAll:()=>[item('first'),item('last')],querySelector:(q:string)=>item(q.endsWith('first-child')?'lookup':'found')};
 c.node.querySelector=(q:string)=>q==='.br-store-link'?store:query(q);
 c.node.querySelectorAll=(q:string)=>q==='.br-human-order'?[item('order'),item('previous')]:all(q);
 c.intersect(true);c.click('14');c.tick();
 expect(times.last[1]).toBeLessThan(times.lookup[1]);
 expect(times.found[0]).toBe(times.lookup[1]);
 expect(times.order[0]).toBeGreaterThan(times.found[1]);
 expect(times.previous[0]).toBeGreaterThan(times.order[0]);
 expect(c.delays.get([...c.timers.keys()][0])).toBeGreaterThan(times.previous[1]+2500);
});

test('Desk stages the internal mention, email example and two threaded replies before analytics',()=>{
 const c=setup(false,18,true),original=c.node.querySelector,steps:string[]=[],ends:number[]=[];
 c.node.querySelector=(q:string)=>{
  const step=q.match(/^\[data-comment-step="(\w+)"\]$/)?.[1];
  if(!step)return original(q);
  return {animate:(_:unknown,options:any)=>{
   expect(options.fill).toBe('backwards');
   expect(options.delay).toBeGreaterThan(ends.at(-1)??0);
   steps.push(step);ends.push(options.delay+options.duration);
   return {cancel(){},pause(){},play(){}};
  }};
 };
 c.intersect(true);c.click('16');c.tick();
 expect(steps).toEqual(['mention','mail','reply','thanks']);
 expect(c.delays.get([...c.timers.keys()][0])).toBeGreaterThan(ends.at(-1)!+1000);
});

test('Desk completes comments before opening analytics across the workspace',()=>{const c=setup(false,18,true);c.intersect(true);c.click('16');c.tick();c.tick();expect(c.node.dataset.demoStep).toBe('17');
 expect(c.delays.get([...c.timers.keys()][0])).toBe(9400);
 c.tick();expect(c.timers.size).toBe(0);
 c.handlers.click({target:{closest:(q:string)=>q==='[data-br-dispatch-play]'?{}:null}});
 expect(c.node.dataset.demoStep).toBe('1');expect(c.timers.size).toBe(1);
});

test('clicking the Desk image pauses and resumes without hover restarting it',()=>{const c=setup(false,18,true);c.intersect(true);c.tick();const imageClick=()=>c.handlers.click({target:{closest:(q:string)=>q==='[data-br-dispatch-hover]'?{}:null}});imageClick();expect(c.node.dataset.playbackPaused).toBe('true');expect(c.timers.size).toBe(0);c.hoverHandlers.pointerleave();c.hoverHandlers.pointerenter();expect(c.timers.size).toBe(0);imageClick();expect(c.node.dataset.playbackPaused).toBeUndefined();expect(c.timers.size).toBe(1);expect(c.node.dataset.demoStep).toBe('1');c.tick();expect(c.node.dataset.demoStep).toBe('2');});

test('analytics finishes every curve before revealing the queue cards and counting them',()=>{const c=setup(false,18,true),effects:any[]=[];const item=(group:string)=>({style:{getPropertyValue:()=> '16'},animate:(_frames:any,options:any)=>{const effect={group,options,cancel(){},play(){},pause(){}};effects.push(effect);return effect;}});const curves=Array.from({length:6},()=>item('curve')),cards=Array.from({length:4},()=>item('card')),counts=cards.map(()=>item('counter'));const panel={...item('panel'),querySelectorAll:(q:string)=>q==='.br-da-curve'?curves:q==='.br-da-queues>article'?cards:q==='.br-da-queues .br-da-number'?counts:[]};const original=c.node.querySelector;c.node.querySelector=(q:string)=>q==='.br-desk-analytics'?panel:original(q);c.intersect(true);c.click('17');const end=Math.max(...effects.filter(e=>e.group==='curve').map(e=>e.options.delay+e.options.duration));const reveals=effects.filter(e=>e.group==='card'),numbers=effects.filter(e=>e.group==='counter');expect(reveals.length).toBe(4);expect(reveals[0].options.delay).toBeGreaterThan(end);numbers.forEach((e,i)=>expect(e.options.delay).toBeGreaterThan(reveals[i].options.delay));});

test('scroll and hover do not restart the full wait after assigning Juan',()=>{const c=setup(false,18,true);c.intersect(true);c.tick();expect(c.node.dataset.demoStep).toBe('1');c.elapse(18100);c.hoverHandlers.pointerleave();let id=[...c.timers.keys()][0];expect(c.delays.get(id)).toBe(1000);c.elapse(500);c.intersect(true);id=[...c.timers.keys()][0];expect(c.delays.get(id)).toBe(500);c.tick();expect(c.node.dataset.demoStep).toBe('2');});

test('scrolling or clicking completed analytics never replays finished charts or the opening',()=>{const c=setup(false,18,true),effects:any[]=[];const item=()=>({animate:()=>{const effect={playState:'running',plays:0,cancel(){},pause(){},play(){this.plays++;}};effects.push(effect);return effect;}});const panel={...item(),querySelectorAll:()=>[]};const original=c.node.querySelector;c.node.querySelector=(q:string)=>q==='.br-desk-analytics'?panel:original(q);c.intersect(true);c.click('17');c.tick();effects.forEach(e=>{e.playState='finished';e.plays=0;});c.hoverHandlers.pointerleave();c.intersect(true);c.hoverHandlers.pointerenter();expect(effects.every(e=>e.plays===0)).toBe(true);const click=()=>c.handlers.click({target:{closest:(q:string)=>q==='[data-br-dispatch-hover]'?{}:null}});click();click();expect(c.node.dataset.demoStep).toBe('17');expect(effects.every(e=>e.plays===0)).toBe(true);});

test('Desk scrubber seeks backwards and forwards, stays paused through hover and resumes explicitly',async()=>{
 const c=setup(true,18,true,true);
 c.scrub.value='1000';await c.scrubHandlers.input();await Promise.resolve();expect(c.node.dataset.demoStep).toBe('17');expect(c.node.dataset.timelinePaused).toBe('true');expect(c.scrubTime.textContent).toBe('1:12 / 1:12');
 c.scrub.value='360';await c.scrubHandlers.input();await Promise.resolve();expect(c.node.dataset.demoStep).toBe('10');
 c.scrub.value='100';await c.scrubHandlers.input();await Promise.resolve();expect(c.node.dataset.demoStep).toBe('1');expect(c.scrubTime.textContent).toBe('0:07 / 1:12');c.hoverHandlers.pointerenter();expect(c.node.dataset.timelinePaused).toBe('true');expect(c.timers.size).toBe(0);
 c.media.matches=false;c.intersect(true);c.scrubPlayHandlers.click();expect(c.node.dataset.timelinePaused).toBeUndefined();expect(c.timers.size).toBe(1);
});

test('Analytics expands the existing context border and swaps surfaces only after their bounds match',()=>{
 const c=setup(false,18,true),effects:any[]=[];
 const animate=(target:string)=>(frames:any[],options:any)=>{const e={target,frames,options,cancel(){},play(){},pause(){}};effects.push(e);return e;};
 const context={getBoundingClientRect:()=>({left:700,top:80,width:280,height:500}),children:[],animate:animate('context')};
 const panel={getBoundingClientRect:()=>({left:24,top:80,width:956,height:750}),parentElement:{getBoundingClientRect:()=>({left:10,top:66})},children:[],querySelectorAll:()=>[],animate:animate('analytics')};
 const original=c.node.querySelector;c.node.querySelector=(q:string)=>q==='.br-desk-assignment'?context:q==='.br-desk-analytics'?panel:original(q);
 c.intersect(true);c.click('17');
 const growth=effects.find(e=>e.target==='context'&&e.frames[0].width);
 expect(growth.frames[0].left).toBe('690px');expect(growth.frames[0].width).toBe('280px');expect(growth.frames.at(-1).left).toBe('14px');expect(growth.frames.at(-1).width).toBe('956px');
 const reveal=effects.find(e=>e.target==='analytics');expect(reveal.frames[0].visibility).toBe('hidden');expect(reveal.options.delay).toBe(growth.options.duration);expect(reveal.frames.at(-1).visibility).toBe('visible');
 expect(effects.find(e=>e.target==='context'&&e.frames.at(-1).visibility==='hidden').options.delay).toBe(reveal.options.delay);
});

test('brochure resources stay in one dialog and load no simulator before opening',()=>{
 for(const shared of [false,true]){
  let html='';
  const document={currentScript:{src:'https://hub.test/brochure.js'},documentElement:{dataset:{brochurePublic:String(shared)}},createElement:()=>({setAttribute(){},innerHTML:''}),body:{append:(el:{innerHTML:string})=>{html=el.innerHTML;}}};
  runInNewContext(source.slice(0,source.indexOf('if(publicView)'))+'})();',{document,URL});
  const $=load(html);
  expect($('dialog#br-resource')).toHaveLength(1);
  expect($('#br-resource iframe')).toHaveLength(0);
  expect($('.br-credential-trust[data-br-resource="security"]')).toHaveLength(1);
  expect($('.br-industry-list button[aria-controls="br-resource"]')).toHaveLength(shared?0:4);
  expect($('.br-business-case-link[aria-haspopup="dialog"]')).toHaveLength(shared?0:3);
  expect($('.br-industry-list a, .br-business-cases a, a.br-credential-trust')).toHaveLength(0);
  expect($('#br-resource footer a[target="_blank"][rel="noopener noreferrer"]').text()).toContain('Ver completo en la web');
 }
});

test('portal connects the pilot audit to simulated QA cases',()=>{
 const start=source.indexOf('const implementation=[');
 const end=source.indexOf('\n}',source.indexOf('function portalScreen(',start))+2;
 const screen=runInNewContext(source.slice(start,end)+';portalScreen');
 expect(load(screen(0))('.pc-info dd').length).toBe(4);
 expect(load(screen(1,2))('[aria-pressed=true]').text()).toBe('15:30');
 expect(screen(1,2)).toContain('agendado a las 15:30');
 expect(load(screen(2))('.pc-gantt i').length).toBe(5);
 expect(screen(3)).toContain('3 de 24 retiros');
 expect(screen(4)).toContain('Sofía de Logística');
 expect(screen(4,0,1)).toContain('salió a reparto');
 expect(screen(4,0,2)).toContain('Por ajustar');
});


test('Desk speed cycles through 1x, 1.5x and 2x without restarting the current scene',()=>{const c=setup(false,18,true,true);c.intersect(true);c.tick();expect(c.node.dataset.demoStep).toBe('1');const button={textContent:'1×',setAttribute(){}};const speed=()=>c.handlers.click({target:{closest:(q:string)=>q==='[data-demo-speed]'?button:null}});const delay=()=>c.delays.get([...c.timers.keys()][0])!;expect(delay()).toBe(19100);c.elapse(3000);speed();expect(button.textContent).toBe('1.5×');expect(delay()).toBeCloseTo(16100/1.5);c.elapse(2000);speed();expect(button.textContent).toBe('2×');expect(delay()).toBeCloseTo(13100/2);speed();expect(button.textContent).toBe('1×');expect(delay()).toBeCloseTo(13100);expect(c.node.dataset.demoStep).toBe('1');const fresh=setup(false,18,true,true);fresh.intersect(true);fresh.tick();expect(fresh.delays.get([...fresh.timers.keys()][0])).toBe(19100);});

test('Desk countdown overlays the scene while preserving the client cue and Studio-style blur',()=>{const css=readFile(new URL('../../brochure.css',import.meta.url),'utf8');expect(source).toContain('Cliente escribe');expect(source).toMatch(/data-intake-countdown[^>]*>[\s\S]*?<\/div><div class="br-desk-intake-flow">/);return css.then(value=>{expect(value).toContain('>.br-intake-countdown{position:absolute;inset:0');expect(value).toContain('backdrop-filter:blur(7px)');});});
