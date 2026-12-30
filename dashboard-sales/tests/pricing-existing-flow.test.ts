import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { setup } from './pricing-crm-parity.test';
const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
function events(start:string,end:string,state:any){
 const handlers:Record<string,Function[]>={},calls:string[]=[];
 const node={addEventListener:(event:string,fn:Function)=>(handlers[event]??=[]).push(fn)};
 const ctx:any={state,MODULES:['desk','studio','botOnly','improve','engage'].map(k=>({k})),SETUP:{inteligente:{}},document:{getElementById:()=>node,querySelector:()=>null,addEventListener:node.addEventListener},hasExistingDesk:()=>state.hasDeskContracted!==false,deskToast:()=>{},paintIcons:()=>{},prefersReduced:true};
 for(const name of ['renderMods','renderAll','refreshFlow','renderCust','renderSummary','renderRoi','renderRail','renderOpts'])ctx[name]=()=>calls.push(name);
 runInNewContext(html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start))),ctx);
 ctx.openPricingStep=(id:string)=>calls.push('open:'+id);
 ctx.syncUpsellCalls=()=>calls.push('syncUpsellCalls');
 return {calls,fire:(dataset:Record<string,string>,selector:string,event='click')=>handlers[event]?.forEach(fn=>fn({target:{checked:false,closest:(s:string)=>s===selector?{dataset}:null,matches:(s:string)=>s===selector},stopPropagation(){},preventDefault(){}}))};
}
const initial=()=>({existing:true,desk:false,studio:false,scope:'bolsa',setup:'inteligente',chanNew:false,hasDeskContracted:true,out:{correo:true},roiCostTouched:false});
test('existing Studio does not silently add Desk; adding/removing development preserves selected bags',()=>{
 const state=initial(),ui=events('/* events */',"document.getElementById('optWa').addEventListener",state);
 ui.fire({mod:'studio'},'[data-mod]');expect(state.studio).toBe(true);expect(state.desk).toBe(false);
 ui.fire({mod:'botOnly'},'[data-mod]');expect(state.scope).toBe('ambas');expect(state.studio).toBe(true);
 Object.assign(state,{botOnly:true});ui.fire({mod:'botOnly'},'[data-mod]');expect(state.scope).toBe('bolsa');expect(state.studio).toBe(true);
 expect(ui.calls).toContain('refreshFlow');
});
test('changing channel mode refreshes wallet and navigation with the whole quote',()=>{
 const state=initial(),ui=events("document.getElementById('optWa').addEventListener", "document.getElementById('volArea').addEventListener",state);
 ui.fire({chanmode:'new'},'[data-chanmode]');expect(state.chanNew).toBe(true);expect(ui.calls).toEqual(['renderAll','refreshFlow']);
});
test('each contract card replaces the prior choice and opens Services with updated pricing',()=>{
 const state={...initial(),engage:false,hasStudioContracted:false,contractConfirmed:false,upsell:{}};
 const ui=events("document.getElementById('existPanel').addEventListener('click'", '/* Plazo de contrato:',state);
 for(const [choice,desk,studio] of [['both',true,true],['studio',false,true],['desk',true,false]] as const){
  ui.calls.length=0;
  ui.fire({contract:choice},'[data-contract]');
  expect(state).toMatchObject({hasDeskContracted:desk,hasStudioContracted:studio,contractConfirmed:true,engage:desk});
  expect(ui.calls).toEqual(['syncUpsellCalls','renderMods','renderAll','refreshFlow','open:s1']);
 }
});
test('the confirmed contract determines which conversation bags qualify for a credit',()=>{
 const run=setup({existing:true,upsell:{},contractConfirmed:true,hasDeskContracted:true,hasStudioContracted:false,vol:5000,
  conversationPlans:{both:{profile:'desk',change:'keep',volume:2000}}});
 expect(run('conversationPlan().profile')).toBe('desk');
 expect(run('conversationQuote().delta')).toBe(359);
 run.setState({hasStudioContracted:true});
 expect(run('conversationPlan()')).toEqual({profile:'both'});
 expect(run('conversationQuote().pending')).toContain('precio mensual');
 run.setState({hasDeskContracted:false,hasStudioContracted:false});
 expect(run('conversationPlan().profile')).toBe('new');
 expect(run('conversationQuote().delta')).toBe(1058);
});
test('existing Desk integrations use the same setup, support and upsell basis as new customers',()=>{
 const run=setup({existing:true,studio:false,deskInteg:true,conversationPlans:{desk:{profile:'desk',pay:199}},vol:30000});
 expect(run('monthly()')).toBe(2119);expect(run('setupCost()')).toBe(990);
});
test('existing Studio types keep CRM tariffs and bot-only/improvement charges separate',()=>{
 const run=setup({existing:true,desk:true,studio:true,vol:3000,conversationPlans:{both:{profile:'both',pay:558}}});
 expect(run('monthly()')).toBeCloseTo(193.7);
 run.setState({studioType:'flow'});expect(run('monthly()')).toBeCloseTo(31.1);
 run.setState({desk:false,studio:false,scope:'bot',bots:2,hasDeskContracted:false});expect(run('monthly()')).toBe(432);expect(run('spotUnit()')).toBeNull();
 run.setState({scope:'bolsa',improve:true});expect(run('monthly()')).toBe(0);expect(run('setupCost()')).toBe(990);
});

test('reload starts a fresh quote even when a previous browser quote exists',()=>{
 const source=html.slice(html.indexOf('const state={'),html.indexOf('/* Hub navigation persistence:'));
 const saved={studioType:'flow',deskInteg:true,epA:[2,1],existing:true,vol:30000,currentPay:2500,extraAgents:3,wa:{amount:900}};
 const stored=new Map([['adereso_pricing_v1',JSON.stringify({state:saved})],['unrelated-preference','keep']]);
 const ctx:any={localStorage:{getItem:(key:string)=>stored.get(key),removeItem:(key:string)=>stored.delete(key)}};
 runInNewContext(source+';this.restored=state;this.initial=INITIAL_STATE;',ctx);
 expect(ctx.restored).toEqual(ctx.initial);
 expect(ctx.restored.studioType).toBe('agent');expect(ctx.restored.existing).toBe(false);
 expect(ctx.restored.vol).toBe(2000);expect(ctx.restored.conversationPlans).toEqual({});
 expect(ctx.restored.deskInteg).toBe(false);expect(Array.from(ctx.restored.epA)).toEqual([]);
 expect(stored.has('adereso_pricing_v1')).toBe(false);expect(stored.get('unrelated-preference')).toBe('keep');
});

test('session saving preserves navigation without persisting quote inputs',()=>{
 const start=html.indexOf('function saveSession(){');
 const source=html.slice(start,html.indexOf('window.addEventListener',start));
 let saves=0;
 const ctx={saveHubNavigation:()=>saves++,localStorage:{setItem:()=>{throw new Error('Quote must not persist');}}};
 runInNewContext(source+';saveSession();',ctx);
 expect(saves).toBe(1);
});

test('a new Desk and Studio bag uses the full tier without credit',()=>{
 const run=setup({existing:true,vol:5000});
 expect(run('conversationQuote().pending')).toBeTruthy();
 run.setState({conversationPlans:{both:{profile:'new'}}});
 expect(run('monthly()')).toBe(1058);
});

test('adding the other product at the existing quota bills only the new product',()=>{
 const run=setup({existing:true,vol:30000,conversationPlans:{both:{profile:'desk',change:'keep',volume:5000}}});
 expect(run('effectiveConversationVolume()')).toBe(5000);
 expect(run('monthly()')).toBe(659);
 run.setState({conversationPlans:{both:{profile:'studio',change:'keep',volume:5000}}});
 expect(run('monthly()')).toBe(399);
});

test('raising the quota credits only the replaced product while billing the new one at its full tier',()=>{
 const run=setup({existing:true,vol:10000,conversationPlans:{both:{profile:'desk',change:'increase',volume:5000,pay:399}}});
 expect(run('conversationQuote()')).toMatchObject({replacement:785.5,credit:399,addition:1129,delta:1515.5});
 run.setState({conversationPlans:{both:{profile:'studio',change:'increase',volume:5000,pay:1500}}});
 expect(run('conversationQuote().delta')).toBe(785.5);
 run.setState({vol:5000});
 expect(run('conversationQuote().pending')).toBe('El nuevo volumen debe superar al actual.');
});

test('SSPP expansion supports estimating the current bag and quoting distinct product volumes',()=>{
 const run=setup({existing:true,upsell:{splitVolumes:true,deskVolume:5000,studioVolume:10000},
  conversationPlans:{both:{profile:'desk',change:'increase',volume:2000,basis:'volume'}}});
 expect(run('conversationQuote()')).toMatchObject({replacement:399,credit:199,addition:1129,delta:1329});
 run.setState({upsell:{splitVolumes:true,deskVolume:15000,studioVolume:1000}});
 expect(run('conversationQuote().pending')).toContain('2.000');
 run.setState({conversationPlans:{both:{profile:'desk',change:'keep',volume:5000}}});
 expect(run('conversationQuote()')).toMatchObject({addition:659,delta:659});
});

test('SSPP pack references reject non-increasing upgrades and cap the product credit',()=>{
 const start=html.indexOf('const positiveInteger=');
 const end=html.indexOf('function upsellEmail(',start);
 const ctx={state:{upsell:{plans:{email:{increase:true,basis:'volume',quantity:10000},gpt:{increase:true,pay:120}}}}};
 const run=(expr:string)=>runInNewContext(html.slice(start,end)+';'+expr,ctx);
 expect(run("upsellPack('email',29,10000,()=>29,1000).pending")).toContain('superar');
 expect(run("upsellPack('email',49,20000,()=>29,1000)")).toEqual({monthly:20,credit:29});
 expect(run("upsellPack('gpt',100,2000,()=>0)")).toEqual({monthly:0,credit:100});
});

test('summary totals preserve contract credits and keep estimated WhatsApp consumption separate',()=>{
 const source=html.slice(html.indexOf('function summaryOverage('),html.indexOf('function pricingSummaryRows('));
 let extraBots=0;
 let emailQuote:{monthly:number;credit:number|null;once?:number}={monthly:25,credit:4};
 const formatters=html.slice(html.indexOf('const outboundCount='),html.indexOf('function emailOutboundPack('));
 const costSummary=()=>runInNewContext(formatters+source+`
   pricingCostBreakdown({
     conversations:{credit:558,deskVolume:5000,studioVolume:10000},
     voicePools:[{label:'Voz humana',pack:{quantity:2000,overage:.0345},additional:60}],
     email:{quantity:10000,overage:.003335},
     conversationRates:{desk:.088895,studio:.09867},
     addonRows:[{label:'Licencias Desk spot',once:true,value:70}],
     addonIssue:'',
   })
 `,{
   state:{existing:true,upsell:{},desk:true,studio:true,chan:{},wa:{wallet:'recurrente'},spotQty:0},
   conversationTarget:()=> 'both',conversationPlan:()=>({profile:'both'}),partialConversationPlan:()=>false,
   effectiveConversationVolume:()=>2000,deskInteg:()=>false,DESK_BAG:'desk',BOT_MANT:160,
   priceForVolume:(quantity:number,product:string)=> product==='desk'&&quantity===5000?399:969,
   studioOnlyBag:()=> 'agent',studioType:()=> 'agent',studioMultiplier:()=>1,
   CONVERSATION_PRODUCTS:{both:'Desk y Studio'},newBotsMant:()=>160*extraBots,botsN:()=>extraBots,
   emailOutboundActive:()=>true,upsellEmail:()=>emailQuote,
   implVisible:()=>false,waActive:()=>true,walletAmount:()=>500,
   walFee:()=>10,walletIsEstimate:()=>false,sipOutboundActive:()=>true,
 });
 const costs=costSummary();
 expect(costs.monthlyRows.map(({label}: {label:string})=>label)).toEqual([
   'Bolsa Desk','Bolsa Studio · Agent','Crédito por bolsa actual · Desk y Studio','Bolsa de llamadas · Voz humana','Correo masivo',
 ]);
 expect(costs.monthlyRows[1]).toMatchObject({label:'Bolsa Studio · Agent',value:1129,detail:'1 agente IA incluido',combinedOverage:'0,1875'});
 expect(costs.conversationVolumeLabel).toBe('Desk 5.000 · Studio 10.000 conv./mes');
 expect(costs.monthlyRows[0].detail).toBe('');
 expect(costs.monthlyRows.map(({overage}: {overage:string})=>overage)).toEqual([
   'USD 0,0888 por ticket extra',
   'USD 0,0986 por ticket extra',
   '',
   'USD 0,0345 por minuto extra',
   'USD 0,0033 por envío extra',
 ]);
 expect(costs.monthlyTotal).toBe(1055);
 expect(costs.onceTotal).toBe(70);
 expect(costs.walletTotal).toBe(500);
 expect(costs.walletLabel).toBe('Facturación al cierre del período');
 expect(costs.walletRows).toEqual([]);
 expect(costs.pending).toEqual(['Tarifa de telefonía SIP por confirmar según la configuración.']);
 emailQuote={monthly:0,credit:null,once:29};
 const spotCosts=costSummary();
 expect(spotCosts.monthlyTotal).toBe(1030);
 expect(spotCosts.onceTotal).toBe(99);
 expect(spotCosts.onceRows).toContainEqual({label:'Correo masivo · Setup',value:29,detail:'10.000 envíos',overage:'USD 0,0033 por envío extra'});
 extraBots=1;
 const additional=costSummary();
 expect(additional.monthlyRows).toContainEqual({label:'Agente/bot adicional',value:160,detail:'',overage:''});
 expect(additional.monthlyTotal).toBe(1190);
});


test('the common conversation volume is only stated once, with separate volumes when different',()=>{
 const formatters=html.slice(html.indexOf('const outboundCount='),html.indexOf('function emailOutboundPack('));
 const helper=html.slice(html.indexOf('function summaryConversationVolume('),html.indexOf('function pricingCostBreakdown('));
 const volume=runInNewContext(formatters+helper+'summaryConversationVolume');
 expect(volume(2000,2000,true,true)).toBe('2.000 conversaciones/mes');
 expect(volume(2000,3000,true,true)).toBe('Desk 2.000 · Studio 3.000 conv./mes');
 expect(volume(200,3000,true,false)).toBe('200 conversaciones/mes');
 expect(volume(0,0,false,false)).toBe('');
});


test('WhatsApp usage is enabled for upsells without a prepaid wallet decision',()=>{
 const start=html.indexOf('function waService()'),end=html.indexOf('/* Consumo de WhatsApp:',start);
 const source=html.slice(start,end);
 for(const legacy of ['', 'balance','recharge']){
  const state={upsell:{walletDecision:legacy},walletOnly:true,whatsapp:false,engage:false,out:{}};
  expect(runInNewContext(source+';waActive()', {state,voiceCallAttention:()=>false})).toBe(true);
  state.walletOnly=false;
  expect(runInNewContext(source+';waActive()', {state,voiceCallAttention:()=>true})).toBe(true);
  expect(runInNewContext(source+';waActive()', {state,voiceCallAttention:()=>false})).toBe(false);
 }
});


test('summary renders Studio as additive only when both ticket rates apply',()=>{
 const formatters=html.slice(html.indexOf('const outboundCount='),html.indexOf('function emailOutboundPack('));
 const rows=html.slice(html.indexOf('function pricingSummaryRows('),html.indexOf('function pricingSummaryCard('));
 const render=runInNewContext(formatters+rows+'pricingSummaryRows');
 const base={label:'Bolsa Studio · Agent',value:359,detail:'1 agente IA incluido',overage:'USD 0,1222 por ticket extra'};
 const combined=render([{...base,combinedOverage:'0,2227'}]);
 expect(combined).toContain('<span class="overage-plus">+</span>USD 0,1222');
 expect(combined).toContain('Se suma al extra de Desk si ambos exceden · total USD 0,2227/ticket.');
 expect(render([base])).not.toContain('overage-plus');
 expect(render([base])).not.toContain('overage-combined');
});


test('summary grid omits the WhatsApp card and expands the other cards when consumption is inactive',()=>{
 const grid=runInNewContext(html.slice(html.indexOf('function pricingSummaryGrid('),html.indexOf('function renderSummary('))+'pricingSummaryGrid');
 expect(grid('mensual','','único')).toBe('<div class="result-cards two-cards">mensualúnico</div>');
 expect(grid('mensual','WhatsApp','único')).toBe('<div class="result-cards">mensualWhatsAppúnico</div>');
 const summary=html.slice(html.indexOf('function renderSummary('),html.indexOf('function renderTerm('));
 expect(summary).toContain('const consumoCard=walletActive?pricingSummaryCard(');
});
