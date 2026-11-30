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
test('Canal X can still be edited inside the monthly summary',()=>{
 const editor=html.slice(html.indexOf('function pricingXEditor(){'),html.indexOf('function renderSummary(){'));
 const text=runInNewContext(formula+editor+'pricingXEditor()',{state:{xVolume:10000}});
 for(const expected of ['Mensajes X/mes','min="7000"','value="10000"','data-ed="xVol"'])expect(text).toContain(expected);
});
test('all inline Hub scripts compile',()=>{
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)){
  if(/src=|application\//.test(m[1]))continue;
  expect(()=>new Script(m[2])).not.toThrow();
 }
});
