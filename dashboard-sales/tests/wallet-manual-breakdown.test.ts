import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { walletSources } from '../src/lib/wallet-public';
const hub=readFileSync(new URL('../../index.html',import.meta.url),'utf8'),source=walletSources(hub);
function calculator(existing:boolean,fee:number|null=10,wallet='recurrente'){
 const amount={value:'500'},split={innerHTML:''};
 const estimate={innerHTML:'',replaceChildren(){this.innerHTML='';}};
 const detail={hidden:true,open:false,querySelector:()=>estimate};
 const state={existing,whatsapp:true,engage:true,out:{whatsapp:true,wacall:true},roiCostTouched:true,wa:{country:'CL',wallet,fee,amount:500,amountSource:'manual',service:0,marketing:0,utility:0,authentication:0,minutes:0}};
 const elements: Record<string,unknown>={waMix:split,waEstimate:detail,waAmt:amount};
 const sandbox=createContext({state,document:{querySelector:()=>null,getElementById:(id:string)=>elements[id]??null},renderRail(){},renderSummary(){}});
 runInContext(source.rates+source.formulas+source.calculator,sandbox);
 return {state,amount,split,detail,estimate,render:()=>runInContext('renderWaLive()',sandbox),load:()=>runInContext('waLoad()',sandbox)};
}
for(const existing of [false,true]){
 test(`${existing?'existing':'new'} client: manual recharge shows the Meta balance and fee without inventing quantities`,()=>{
  const c=calculator(existing);c.render();
  expect(c.split.innerHTML).toContain('Saldo para Meta');expect(c.split.innerHTML).toContain('$454,55');expect(c.split.innerHTML).toContain('$45,45');
  expect(c.detail.hidden).toBe(true);
  expect(c.estimate.innerHTML).toBe('');
  expect(c.state.wa.service+c.state.wa.marketing+c.state.wa.utility+c.state.wa.authentication+c.state.wa.minutes).toBe(0);
 });
 test(`${existing?'existing':'new'} client: consumption costs appear in the detail without a second recharge amount`,()=>{
  const c=calculator(existing);c.render();
  const manualSplit=c.split.innerHTML;
  c.state.wa.service=10000;c.render();
  expect(c.split.innerHTML).toBe(manualSplit);
  expect(c.detail.hidden).toBe(false);
  expect(c.detail.open).toBe(false);
  expect(c.estimate.innerHTML).toContain('Service <small>10.000 msj</small>');
  expect(c.estimate.innerHTML).toContain('$180,00');
  expect(c.estimate.innerHTML).not.toMatch(/Plantillas|Llamadas|Fee Adereso|recarga|\$198,00/i);
  expect(c.amount.value).toBe('500');
  c.detail.open=true;
  c.state.wa.marketing=1000;c.state.wa.utility=2000;c.state.wa.minutes=2000;c.load();
  expect(c.amount.value).toBe('500');
  expect(c.detail.open).toBe(true);
  expect(c.estimate.innerHTML).toContain('Marketing <small>1.000 msj</small></span><b>$88,90</b>');
  expect(c.estimate.innerHTML).toContain('Utilidad <small>2.000 msj</small></span><b>$40,00</b>');
  expect(c.estimate.innerHTML).toContain('Autenticación <small>0 msj</small></span><b>$0,00</b>');
  c.state.wa.authentication=3000;c.load();
  expect(c.estimate.innerHTML).toContain('Autenticación <small>3.000 msj</small></span><b>$60,00</b>');
  expect(c.split.innerHTML).toBe(manualSplit);
  expect(c.estimate.innerHTML).toContain('Llamadas <small>2.000 min</small>');
  c.state.wa.amount=0;c.state.wa.amountSource='estimate';
  c.state.wa.marketing=0;c.state.wa.utility=0;c.state.wa.authentication=0;c.state.wa.minutes=0;c.load();
  expect(c.amount.value).toBe('198,00');
  expect(c.split.innerHTML).toContain('$180,00');
  expect(c.split.innerHTML).toContain('$18,00');
  expect(c.detail.open).toBe(true);
 });
}
test('manual detail follows the effective standard or custom fee and preserves an explicit zero',()=>{
 const c=calculator(false,null,'no_recurrente');c.render();expect(c.split.innerHTML).toContain('$446,43');expect(c.split.innerHTML).toContain('$53,57');
 c.state.existing=true;c.state.wa.fee=0;c.render();expect(c.split.innerHTML).toContain('$500,00');expect(c.split.innerHTML).toContain('$0,00');
 c.state.wa.fee=20;c.render();expect(c.split.innerHTML).toContain('$416,67');expect(c.split.innerHTML).toContain('$83,33');
 c.state.wa.amount=0;c.render();expect(c.split.innerHTML.match(/\$0,00/g)).toHaveLength(2);
});
