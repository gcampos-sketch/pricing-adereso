import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { runInNewContext, Script } from 'node:vm';
const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const formula=html.slice(html.indexOf('const X_PRICE='),html.indexOf('/* Agentes a implementar:'));
function quote(volume:unknown,overrides={}){
 return JSON.parse(runInNewContext(formula+'JSON.stringify({volume:xVolume(),added:xBagAdded(),addedCost:xBagAddedCost(),monthly:xCost(),rate:X_BAG_RATE})',{state:{xVolume:volume,chan:{x:true},existing:false,...overrides},hasService:()=>true}));
}
test('X uses the confirmed recurring price for contracted messages',()=>{
 for(const [volume,monthly,addedCost] of [[7000,600,0],[8000,675,75],[10000,825,225],[15000,1200,600],[7001,600.08,0.08]])expect(quote(volume)).toEqual({volume,added:volume-7000,addedCost,monthly,rate:0.075});
});
test('invalid saved volume normalizes; unselected and existing channels are not charged',()=>{
 for(const value of [undefined,null,0,-50,6999,Infinity,'bad'])expect(quote(value).monthly).toBe(600);
 expect(quote(10000,{chan:{x:false}}).monthly).toBe(0);
 expect(quote(10000,{existing:true,chanNew:false}).monthly).toBe(0);
 expect(quote(10000,{existing:true,chanNew:true}).monthly).toBe(825);
});
test('the monthly summary shows one X line with the full contracted amount',()=>{
 const summary=html.slice(html.indexOf('function selectedXOverageRate('),html.indexOf('function pricingSummaryRows('));
 const state={communicationMode:'text',chan:{x:true},xVolume:12000};
 const costs=runInNewContext(formula+summary+`pricingCostBreakdown({
   voicePools:[],addonRows:[],
 })`,{
   state,hasService:()=>true,outboundCount:(n:number)=>n.toLocaleString('es-CL'),
   EXTRA_MARKUP:1.15,outboundRate:(n:number)=>n.toLocaleString('es-CL',{maximumFractionDigits:7}),
   conversationTarget:()=>null,extraAgentsMant:()=>0,emailOutboundActive:()=>false,
   implVisible:()=>false,waActive:()=>false,sipOutboundActive:()=>false,
 });
 expect(costs.monthlyRows).toEqual([{label:'Canal X',value:975,detail:'12.000 mensajes/mes',overage:'USD 0,08625 por mensaje extra · unitario +15%'}]);
 expect(costs.monthlyTotal).toBe(975);
 expect(costs.pending).toEqual([]);
});
test('the X volume grid includes the shared custom tile without a separate editor or total',()=>{
 const tile=html.slice(html.indexOf('function volumeTile('),html.indexOf('function openCustomVolume('));
 const render=html.slice(html.indexOf('const X_VOLUME_OPTIONS='),html.indexOf('function updateXVolume('));
 const section={hidden:true,innerHTML:''};
 const state={communicationMode:'text',chan:{x:true},xVolume:12345};
 const draw=runInNewContext(formula+tile+render+'renderXVolume',{
   state,hasService:()=>true,document:{getElementById:()=>section},
   CHAN_SVG:{x:"M2 2l20 20"},
   outboundCount:(n:number)=>n.toLocaleString('es-CL'),outboundRate:(n:number)=>n.toLocaleString('es-CL'),
 });
 draw();
 expect(section.hidden).toBe(false);
 for(const label of ['7.000','USD 600/mes','USD 675/mes','USD 825/mes','USD 1.200/mes','USD 0,075','12.345'])expect(section.innerHTML).toContain(label);
 expect(section.innerHTML).toContain('<input hidden type="number" data-x-quantity min="7000"');
 expect(section.innerHTML).toContain('value="12345"');
 expect(section.innerHTML).not.toContain('data-x-quote');
 state.xVolume=8000;
 draw();
 expect(section.innerHTML).toContain('Otra cantidad');
 expect(section.innerHTML).toContain('data-x-pack="8000" aria-pressed="true"');
 state.chan.x=false;
 draw();
 expect(section.hidden).toBe(true);
 expect(section.innerHTML).toBe('');
});
test('all inline Hub scripts compile',()=>{
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)){
  if(/src=|application\//.test(m[1]))continue;
  expect(()=>new Script(m[2])).not.toThrow();
 }
});
