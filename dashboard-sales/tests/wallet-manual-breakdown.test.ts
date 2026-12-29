import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { walletSources } from '../src/lib/wallet-public';
const hub=readFileSync(new URL('../../index.html',import.meta.url),'utf8'),source=walletSources(hub);
function calculator(existing:boolean,fee:number|null=10,wallet='recurrente'){
 const amount={value:'500'};
 const estimate={innerHTML:'',replaceChildren(){this.innerHTML='';}};
 const detail={hidden:true,open:false,querySelector:()=>estimate};
 const state={existing,whatsapp:true,engage:true,out:{whatsapp:true,wacall:true},roiCostTouched:true,wa:{country:'CL',wallet,fee,amount:500,amountSource:'manual',service:0,marketing:0,utility:0,authentication:0,minutes:0}};
 const elements: Record<string,unknown>={waEstimate:detail,waAmt:amount};
 const sandbox=createContext({state,document:{querySelector:()=>null,getElementById:(id:string)=>elements[id]??null},renderRail(){},renderSummary(){}});
 runInContext(source.rates+source.formulas+source.calculator,sandbox);
 return {state,amount,detail,estimate,render:()=>runInContext('renderWaLive()',sandbox),load:()=>runInContext('waLoad()',sandbox)};
}
for(const existing of [false,true]){
 test(`${existing?'existing':'new'} client: manual recharge hides estimate detail until quantities are entered`,()=>{
  const c=calculator(existing);c.render();
  expect(c.amount.value).toBe('500');
  expect(c.detail.hidden).toBe(true);
  expect(c.estimate.innerHTML).toBe('');
  expect(c.state.wa.service+c.state.wa.marketing+c.state.wa.utility+c.state.wa.authentication+c.state.wa.minutes).toBe(0);
 });
 test(`${existing?'existing':'new'} client: consumption costs appear in the detail without a second recharge amount`,()=>{
  const c=calculator(existing);c.render();
  c.state.wa.service=10000;c.render();
  expect(c.detail.hidden).toBe(false);
  expect(c.detail.open).toBe(false);
  expect(c.estimate.innerHTML).toContain('Service <small>10.000 msj</small>');
  expect(c.estimate.innerHTML).toContain('$198,00');
  expect(c.estimate.innerHTML).not.toMatch(/Plantillas|Llamadas|Fee Adereso|recarga/i);
  expect(c.amount.value).toBe('500');
  c.detail.open=true;
  c.state.wa.marketing=1000;c.state.wa.utility=2000;c.state.wa.minutes=2000;c.load();
  expect(c.amount.value).toBe('500');
  expect(c.detail.open).toBe(true);
  expect(c.estimate.innerHTML).toContain('Marketing <small>1.000 msj</small></span><b>$97,79</b>');
  expect(c.estimate.innerHTML).toContain('Utilidad <small>2.000 msj</small></span><b>$44,00</b>');
  expect(c.estimate.innerHTML).toContain('Autenticación <small>0 msj</small></span><b>$0,00</b>');
  c.state.wa.authentication=3000;c.load();
  expect(c.estimate.innerHTML).toContain('Autenticación <small>3.000 msj</small></span><b>$66,00</b>');
  expect(c.estimate.innerHTML).toContain('Llamadas <small>2.000 min</small>');
  c.state.wa.amount=0;c.state.wa.amountSource='estimate';
  c.state.wa.marketing=0;c.state.wa.utility=0;c.state.wa.authentication=0;c.state.wa.minutes=0;c.load();
  expect(c.amount.value).toBe('198,00');
  expect(c.detail.open).toBe(true);
 });
}
test('every subtotal uses the fixed Spot fee of 10% even with legacy wallet settings',()=>{
 const c=calculator(false,null,'no_recurrente');
 c.state.wa.marketing=10000;c.render();expect(c.estimate.innerHTML).toContain('$977,90');
 c.state.existing=true;c.state.wa.fee=0;c.render();expect(c.estimate.innerHTML).toContain('$977,90');
 c.state.wa.fee=20;c.render();expect(c.estimate.innerHTML).toContain('$977,90');
 expect(c.amount.value).toBe('500');
});
