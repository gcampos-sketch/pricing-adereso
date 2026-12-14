// Node 22+. Read-only unless --apply. Never log payloads or tokens.
import {pathToFileURL} from 'node:url'
const prefix='diio_opp_'
const fields=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!=null&&v!=='').map(([k,v])=>[prefix+k,String(v)]))
const count=(items,test)=>Array.isArray(items)?items.filter(test).length:undefined
const risks=o=>count(o.risks,r=>r.status==='open')
export function plan(rows,deals,companies,today){
 const accounts=new Map(),changes=[],seen=new Set()
 for(const o of rows){
  if(!o.id||seen.has(o.id))throw Error('Repeated or missing opportunity ID')
  seen.add(o.id)
  const id=String(o.crm_deal_id),d=deals.get(id)
  if(!d||!['93085851','701738377'].includes(d.properties.pipeline))continue
  if(['sale','expansion'].includes(o.goal)&&rows.filter(x=>String(x.crm_deal_id)===id&&['sale','expansion'].includes(x.goal)).length===1&&
   (!d.properties.diio_opp_id||d.properties.diio_opp_id===o.id)){
   changes.push(['deals',id,fields({id:o.id,salud:o.health_status,forecast:o.forecast_category,moneda:o.amount_currency,
    monto:o.amount_currency?o.amount:null,probabilidad:o.probability,cierre:o.close_date,resumen:o.narrative_summary,
    riesgos:risks(o),vencidos:count(o.pending_items,i=>i.status==='open'&&i.due_on&&i.due_on<today)})])
  }
  if(!['expansion','retention'].includes(o.goal))continue
  const linked=d.associations?.companies?.results??[],primary=o.companies?.filter(c=>c.primary)
  if(linked.length!==1||primary?.length!==1||!primary[0].domain)continue
  const cid=linked[0].id,c=companies.get(cid)
  if(c?.properties.domain?.toLowerCase()!==primary[0].domain.toLowerCase())continue
  if(!accounts.has(cid))accounts.set(cid,[])
  accounts.get(cid).push(o)
 }
 for(const [cid,all] of accounts){
  const open=all.filter(o=>o.stage==='open'),r=open.filter(o=>o.goal==='retention')
  const props=fields({expansiones:all.some(o=>o.goal==='expansion')?open.filter(o=>o.goal==='expansion').length:null,
    salud_retencion:r.length===1?r[0].health_status:null,riesgos_retencion:r.length===1?risks(r[0]):null})
  if(Object.keys(props).length)changes.push(['companies',cid,props])
 }
 return changes
}
async function main(){
 const {DIIO_BASE_URL,DIIO_ACCESS_TOKEN,HUBSPOT_ACCESS_TOKEN}=process.env
 if(!DIIO_ACCESS_TOKEN||!HUBSPOT_ACCESS_TOKEN||!/^https:\/\/[a-z0-9-]+\.diio\.com\/api\/external\/?$/.test(DIIO_BASE_URL))throw Error('Check server configuration')
 async function request(path,body){
  const hs=path.startsWith('/crm/')
  const res=await fetch((hs?'https://api.hubapi.com':DIIO_BASE_URL.replace(/\/$/,''))+path,{
   signal:AbortSignal.timeout(20000),redirect:'error',method:body?'PATCH':'GET',headers:{authorization:'Bearer '+(hs?HUBSPOT_ACCESS_TOKEN:DIIO_ACCESS_TOKEN),'content-type':'application/json'},body:body&&JSON.stringify({properties:body})})
  if(!res.ok)throw Error((hs?'HubSpot':'Diio')+' HTTP '+res.status)
  return res.json()
 }
 const rows=[],deals=new Map(),companies=new Map()
 let cursor
 do{
  const q=new URLSearchParams({limit:'100',associations:'company,risks,pending_items'})
  if(cursor)q.set('cursor',cursor)
  const page=await request('/v2/opportunities?'+q)
  rows.push(...page.opportunities)
  cursor=page.next_cursor
  if(!('next_cursor' in page)||rows.length>50000)throw Error('Check pagination')
 }while(cursor)
 for(const id of new Set(rows.map(o=>String(o.crm_deal_id)).filter(id=>/^\d+$/.test(id)))){
  const d=await request('/crm/v3/objects/deals/'+id+'?associations=companies&properties=pipeline,diio_opp_id')
  if(!['93085851','701738377'].includes(d.properties.pipeline))continue
  deals.set(id,d)
  const links=d.associations?.companies?.results??[]
  if(links.length===1&&!companies.has(links[0].id))companies.set(links[0].id,await request('/crm/v3/objects/companies/'+links[0].id+'?properties=domain'))
 }
 const changes=plan(rows,deals,companies,new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Coyhaique'}).format(new Date()))
 console.log({opportunities:rows.length,deals:changes.filter(x=>x[0]==='deals').length,companies:changes.filter(x=>x[0]==='companies').length})
 if(process.argv.includes('--apply'))for(const [type,id,props] of changes){
  const path='/crm/v3/objects/'+type+'/'+id
  const read=async()=> (await request(path+'?properties='+Object.keys(props).join(','))).properties
  const before=await read()
  if(type==='deals'&&before.diio_opp_id&&before.diio_opp_id!==props.diio_opp_id)continue
  const differs=p=>Object.keys(props).some(k=>p[k]!==props[k])
  if(!differs(before))continue
  await request(path,props)
  if(differs(await read()))throw Error('Verify stored values')
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()
