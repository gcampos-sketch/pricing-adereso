import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
let scripts=0;for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)){if(/src=|application\/|type="module"/.test(m[1]))continue;new vm.Script(m[2]);scripts++;}
const between=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const parsedAmount=value=>typeof value==='string'?Number(value.replace(/\./g,'').replace(',','.')):value;
function setup(reduced=false){
 let timers=new Map(),animations=[],dots=[],next=0,updates=0;
 const handlers=new Map(),area={addEventListener(type,fn){handlers.set(type,fn);}};
 const cls=()=>({add(){},remove(){}});
 const price={classList:cls(),getBoundingClientRect:()=>({left:70,top:160,width:100,height:30})};
 const source={isConnected:true,classList:cls(),getBoundingClientRect:()=>({left:50,top:260,width:180,height:40}),closest:()=>({querySelector:()=>price})};
 const amount={isConnected:true,value:0,getBoundingClientRect:()=>({left:50,top:50,width:180,height:40})};
 const box={classList:cls()};
 const context=vm.createContext({console,prefersReduced:reduced,state:{existing:false,whatsapp:true,engage:true,out:{whatsapp:true,wacall:true},wa:{country:'CL',wallet:'recurrente',fee:null,service:0,marketing:0,utility:0,authentication:0,minutes:0,amount:0}},setTimeout:fn=>{timers.set(++next,fn);return next},clearTimeout:id=>timers.delete(id),renderWaLive(){updates++},renderRail(){},renderSummary(){},calcRoiNumbers(){},document:{getElementById:id=>id==='waArea'?area:amount,querySelector:()=>box,body:{animate(){},appendChild(d){dots.push(d)}},createElement:()=>{let own=[];return {setAttribute(){},remove(){dots=dots.filter(x=>x!==this)},getAnimations:()=>own,animate(frames,options){const an={frames,options,cancel(){an.cancelled=true}};own.push(an);animations.push(an);return an}}}}});
 vm.runInContext(between('const WA_PRICES=','/* ===== CASSPER')+between('function waService()','/* ---- module grid ---- */')+between('function walletManual()','/* Service sugerido:')+between('function waLoad(','function svHint()'),context);
 const run=s=>vm.runInContext(s,context);
 const flushTimers=()=>{const pending=[...timers.values()];timers.clear();pending.forEach(fn=>fn())};
 const finish=()=>{while(animations.length){const a=animations.shift();if(!a.cancelled)a.onfinish?.()}};
 context.source=source;
 vm.runInContext(between('const walletFields=',"document.getElementById('waArea').addEventListener('change'"),context);
 const edit={...source,value:'',dataset:{waIn:'service'},closest:selector=>selector.includes('[data-wa-in]')?edit:null,hasAttribute:()=>false};
 const fieldEvent=(type,key)=>handlers.get(type)?.({target:edit,key,preventDefault(){}});
 return {run,flushTimers,finish,amount,edit,fieldEvent,get dots(){return dots},get updates(){return updates}};
}
for(const existing of [false,true]){
 const t=setup();t.run(`state.existing=${existing}`);
 for(const [kind,qty] of [['marketing',1],['utility',1],['authentication',1],['minutes',1],['service',1001]]){
  const before=t.amount.value;t.run(`state.wa.${kind}=${qty};flyToWallet(source)`);t.flushTimers();assert.equal(t.dots.length,1);assert.equal(t.amount.value,before,'amount waits for arrival');t.finish();assert.equal(t.dots.length,0);assert.equal(parsedAmount(t.amount.value),t.run('Math.round(metaEst()*100)/100'));assert.ok(parsedAmount(t.amount.value)>0);
 }
 t.run('state.wa.marketing=50;flyToWallet(source)');t.flushTimers();assert.equal(t.dots.length,1);t.run('state.wa.marketing=2;flyToWallet(source)');assert.equal(t.dots.length,0);t.flushTimers();t.finish();assert.equal(parsedAmount(t.amount.value),t.run('Math.round(metaEst()*100)/100'));
 t.run('flyToWallet(source)');t.flushTimers();t.run('cancelWalletFlight();state.wa.amount=123;document.getElementById().value=123');t.finish();assert.equal(t.amount.value,123,'manual value preserved');
 t.run('state.wa.service=0;state.wa.marketing=0;state.wa.utility=0;state.wa.authentication=0;state.wa.minutes=0;flyToWallet(source)');t.flushTimers();t.finish();assert.equal(t.amount.value,'','clearing quantities clears amount');
}
for(const existing of [false,true]){
 const t=setup();t.run(`state.existing=${existing};state.wa.amount=500;state.wa.amountSource='manual';state.wa.marketing=100`);
 t.amount.value=500;t.run('flyToWallet(source)');t.flushTimers();t.finish();assert.equal(t.amount.value,500,'simulation preserves manual recharge');
 t.run('state.wa.amount=0;state.wa.amountSource="estimate";waLoad()');assert.equal(parsedAmount(t.amount.value),9.78,'clearing the manual amount restores the estimated cents');assert.equal(t.run('walletIsEstimate()'),true);
 t.run('state.wa.amount=0;state.wa.amountSource="manual";waLoad()');assert.equal(t.run('walletAmount()'),0,'manual zero is preserved');
 t.run('state.wa.amount=321;delete state.wa.amountSource;waLoad()');assert.equal(t.run('state.wa.amount'),321,'legacy positive amounts remain manual');
}
const reduced=setup(true);reduced.run('state.wa.marketing=1;flyToWallet(source)');assert.equal(parsedAmount(reduced.amount.value),.1);assert.equal(reduced.dots.length,0);
const fields=setup();
for(const [value,decimal,expected] of [['80.000',false,80000],['80,000',false,80000],['1.769,60',true,1769.6],['1,769.60',true,1769.6],['1,769',true,1769],['1,5',false,NaN],['',false,null]]){
 assert.equal(fields.run(`parseWalletField(${JSON.stringify(value)},${decimal})`),expected);
}
assert.equal(fields.run('walletDecimal(1769.6)'),'1.769,60');
fields.edit.value='80000';
fields.fieldEvent('input');
fields.flushTimers();
assert.equal(fields.dots.length,0,'typing never starts the flight');
assert.equal(fields.run('state.wa.service'),0);
fields.fieldEvent('keydown','Enter');
assert.equal(fields.edit.value,'80.000');
fields.flushTimers();
assert.equal(fields.dots.length,1);
fields.fieldEvent('focusout');
fields.flushTimers();
assert.equal(fields.dots.length,1,'leaving after Enter does not start a second flight');
fields.finish();
fields.edit.value='90000';
fields.fieldEvent('input');
fields.fieldEvent('focusout');
fields.flushTimers();
assert.equal(fields.dots.length,1,'leaving an edited field starts the flight');
fields.finish();
console.log(`PASS: ${scripts} inline scripts parse; both client formats, all five quantities, localized fields, confirmation and arrival timing, cents, accumulated totals, interrupted edits, manual amount, clearing and reduced motion.`);
