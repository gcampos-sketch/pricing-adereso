import assert from 'node:assert/strict'
import {plan} from './diio-opportunities.mjs'
const d={properties:{pipeline:'93085851'},associations:{companies:{results:[{id:'5'}]}}}
const ds=new Map([['1',d],['2',d],['3',d]])
const cs=new Map([['5',{properties:{domain:'example.org'}}]])
const rows=['expansion','expansion','retention'].map((goal,i)=>({id:'o'+i,goal,stage:'open',crm_deal_id:String(i+1),companies:[{domain:'example.org',primary:true}],health_status:i===2?'green':'red',risks:[],pending_items:[{status:'open',due_on:'2026-01-01'}]}))
const go=()=>plan(rows,ds,cs,'2026-12-14')
assert.equal(go().length,3)
assert.equal(go()[0][2].diio_opp_vencidos,'1')
assert.deepEqual(go()[2],['companies','5',{diio_opp_expansiones:'2',diio_opp_salud_retencion:'green',diio_opp_riesgos_retencion:'0'}])
rows[1].crm_deal_id='1'
assert.equal(go().length,1)
cs.clear()
assert.deepEqual(go(),[])
rows[1].crm_deal_id='2'
d.properties.pipeline='excluded'
assert.deepEqual(go(),[])
