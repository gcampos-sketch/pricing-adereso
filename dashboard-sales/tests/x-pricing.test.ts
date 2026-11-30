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
test('X card displays its expansion price and flags consumption outside the bag',()=>{
 const card=html.slice(html.indexOf("  let xCard='';"),html.indexOf('  /* --- BOLSA SPOT'));
 const text=runInNewContext(formula+card+'xCard',{state:{xVolume:10000,chan:{x:true}},hasService:()=>true,rdet:(_d:string,_r:string,_w:unknown,mini:string)=>mini});
 for(const expected of ['825','7.000','3.000 × USD 0.075','225','10.000','Por confirmar','data-ed="xVol"'])expect(text).toContain(expected);
});
test('the Volume step displays the independent X bag with priced choices and a custom quantity',()=>{
 const tile=html.slice(html.indexOf('function volumeTile('),html.indexOf('function customVolumeLabel('));
 const render=html.slice(html.indexOf('function renderXVolume('),html.indexOf('function updateXVolume('));
 const section={hidden:true,innerHTML:'',querySelector:()=>total,querySelectorAll:()=>[]};
 const total={innerHTML:''};
 const state={communicationMode:'text',chan:{x:true},xVolume:12345};
 const draw=runInNewContext(formula+tile+render+'renderXVolume',{
   state,hasService:()=>true,document:{getElementById:()=>section},
   outboundCount:(n:number)=>n.toLocaleString('es-CL'),outboundRate:(n:number)=>n.toLocaleString('es-CL'),
 });
 draw();
 expect(section.hidden).toBe(false);
 for(const label of ['7.000','USD 600/mes','USD 675/mes','USD 825/mes','USD 1.200/mes','USD 0,075','min="7000"','value="12345"'])expect(section.innerHTML).toContain(label);
 expect(total.innerHTML).toContain('USD 1.000,88/mes');
 expect(total.innerHTML).toContain('12.345 mensajes de X');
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
