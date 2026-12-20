import assert from 'node:assert/strict'
import {plan,tick} from './sync.mjs'
const d={pipeline:'93085851',hs_primary_associated_company:'7'}
const c={domain:'example.com',diio__salud_de_la_cuenta_estado:'green',diio__ultima_actualizacion:'2026-12-01T00:00:00Z'}
const rows=['expansion','retention'].map((goal,i)=>({id:'a'+i,crm_deal_id:String(i+1),stage:'open',goal,companies:[{primary:true,domain:'example.com'}],probability:0,health_status:'red',updated_at:'2026-12-15T10:00:00Z',risks:[{id:'r',status:'open',severity:'high',first_seen_on:'2026-12-10'}],pending_items:[{id:'t',status:'open',owner:'us',due_on:'2026-12-11'}]}))
const run=(items=rows,company=c,deal=d)=>plan(items,new Map([['1',deal],['2',deal]]),new Map([['7',company]]),'2026-12-16')
const [sale,account]=run()
assert.equal(sale.properties.diio__probabilidad_de_cierre,'0')
assert.equal(account.properties.diio__riesgos_criticos_abiertos,'1')
assert.equal(account.properties.diio__pendientes_vencidos_de_adereso,'1')
assert.equal(account.properties.diio__dias_con_riesgo_abierto,'6')
assert.equal(account.properties.diio__tendencia_de_salud,'Empeorando')
assert.equal(run(rows,{domain:'other.com'}).length,1)
assert.equal(run(rows,c,{...d,pipeline:'0'}).length,0)
assert.equal(run(rows,c,{...d,pipeline:'701738377'}).length,2)
assert.equal(run([...rows,{...rows[0],id:'b'}]).length,1)
assert.equal(run(rows,{...c,...account.properties},{...d,...sale.properties}).length,0)
Object.assign(process.env,{DIIO_SUBDOMAIN:'test',DIIO_CLIENT_ID:'id',DIIO_CLIENT_SECRET:'test',DIIO_REFRESH_TOKEN:'test',HUBSPOT_ACCESS_TOKEN:'test'})
let reads=0,writes=0,auth=0
globalThis.fetch=async(url,opts)=>{
  const ok=v=>Response.json(v)
  if(url.endsWith('/refresh_token')){auth++;return ok({access_token:'test'})}
  if(url.includes('/v2/opportunities')){
    reads++
    if(reads===1)return new Response(null,{status:401})
    if(reads===2)return ok({opportunities:[rows[0]],next_cursor:'second'})
    if(reads===3){assert.match(url,/cursor=second/);return ok({opportunities:[rows[1]],next_cursor:null})}
    assert.match(url,/updated_since=/);return ok({opportunities:[],next_cursor:null})
  }
  if(url.endsWith('batch/read'))return ok({results:JSON.parse(opts.body).inputs.map(({id})=>({id,properties:id==='7'?c:d}))})
  assert.equal(opts.method,'PATCH')
  assert(Object.keys(JSON.parse(opts.body).properties).every(k=>k.startsWith('diio__')))
  writes++
  return ok({id:url.split('/').pop()})
}
await tick();await tick()
assert.equal(reads,4);assert.equal(auth,2);assert.equal(writes,2)
const {crmId}=await import('./sync.mjs')
assert.equal(crmId('hubspot_127'),'127')
assert.equal(crmId('other_127'),undefined)
assert.equal(crmId('https://app.hubspot.com/contacts/23480943/record/0-3/108'),'108')
assert.equal(crmId('https://app.hubspot.com/contacts/888/record/0-3/108'),undefined)
const {resolve}=await import('./sync.mjs')
let duplicate=false
globalThis.fetch=async url=>Response.json({results:url.includes('companies/search')?[{id:'7',properties:c},...(duplicate?[{id:'9',properties:c}]:[])]:['1','2'].map(id=>({id,properties:{...d,dealstage:'173990327'}}))})
for(const ambiguous of [false,true]){
  duplicate=ambiguous
  const a=[{...rows[1],unlinked:true,crm_deal_id:undefined}],ds=new Map(),cs=new Map()
  await resolve(a,ds,cs)
  assert.deepEqual(plan(a,ds,cs,'2026-12-16').map(x=>x.type),duplicate?[]:['companies'])
}

assert.equal(account.properties.diio__salud_de_la_cuenta_estado,'red')
assert(!('diio__salud_de_la_cuenta' in account.properties))
assert(!('salud' in account.properties))
assert(!('diio__salud_de_la_cuenta_estado' in run(rows.map(o=>({...o,health_status:'unknown'})))[1].properties))

for(const mode of ['unique','duplicate','primaryConflict','outside','blocked']){
 const host=mode==='blocked'?'copec.cl':'alt.example.com'
 const props={...c,hs_additional_domains:'other.example.com;'+host}
 const company={id:'7',properties:props}
 globalThis.fetch=async(url,opts)=>{
   const body=JSON.parse(opts.body)
   const results=url.includes('companies/search')?
     body.filterGroups[0].filters[0].operator==='HAS_PROPERTY'?
       [company,...(mode==='duplicate'?[{...company,id:'8'}]:[])]:
       mode==='primaryConflict'?[{id:'9',properties:{domain:host}}]:[]:
     url.includes('companies/batch')?[company]:
     [{id:'1',properties:{...d,dealstage:mode==='outside'?'171385868':'173990327'}}]
   return Response.json({results})
 }
 const a=[{...rows[1],companies:[{primary:true,domain:host}],unlinked:true,crm_deal_id:undefined}],ds=new Map(),cs=new Map()
 await resolve(a,ds,cs)
 assert.deepEqual(plan(a,ds,cs,'2026-12-16').map(x=>[x.type,x.id]),mode==='unique'?[['companies','7']]:[],mode)
}
