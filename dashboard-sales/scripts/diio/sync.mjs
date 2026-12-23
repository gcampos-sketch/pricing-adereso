// Diio opportunity properties and the separately authorized customer sentiment adapter.
import {contactCompanies,syncWrittenMood} from './sentiment.mjs'
import {syncExpandedMood} from './sentiment-expanded.mjs'
import { isMainThread } from 'node:worker_threads'
const deals = ['salud_de_la_oportunidad','probabilidad_de_cierre','forecast_de_la_oportunidad','fecha_estimada_de_cierre','riesgos_de_la_oportunidad','pendientes_de_la_oportunidad','resumen_de_la_oportunidad']
const accounts = ['salud_de_la_cuenta_estado','probabilidad_de_retencion','potencial_de_expansion','resumen_de_la_relacion','ultima_actualizacion','tendencia_de_salud','riesgos_criticos_abiertos','pendientes_vencidos_de_adereso','pendientes_vencidos_del_cliente','dias_con_riesgo_abierto']
const key = k=>'diio__'+k
const valid = id=>/^\d+$/.test(String(id))
const clean = s=>typeof s==='string'?s.replace(/https?:\/\/\S+|\S+@\S+|\+?\d[\d ()-]{7,}\d/g,'[omitido]').trim().slice(0,8000):undefined
const num = n=>Number.isFinite(n)?n:undefined
const domain = s=>s?.trim().toLowerCase().replace(/^https?:\/\//,'').replace(/^www\./,'').replace(/\/$/,'')
const primaryCompany = companies=>{
  const primary=companies?.filter(c=>c.primary===true||c.is_primary===true)
  return primary?.length===1?primary[0]:companies?.length===1?companies[0]:null
}
export function crmId(raw){
  const s=String(raw??'').trim()
  return s.match(/^(?:hubspot[_:-])?(\d+)$/i)?.[1]??s.match(/^https:\/\/app(?:-[a-z]+[0-9]+)?\.hubspot\.com\/contacts\/23480943\/(?:record\/0-3|deal)\/(\d+)\/?$/)?.[1]
}
const label=s=>String(s??'').trim().toLowerCase()
const allowed=d=>['93085851','701738377'].includes(d?.pipeline)
const day = s=>/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))
const group = (map,id,row)=>map.set(id,[...(map.get(id)||[]),row])
const open = items=>Array.isArray(items)?items.filter(i=>i.status==='open'):undefined
const health = ['red','yellow','green']
export function plan(rows,ds,cs,today) {
  const changes=[],sales=new Map(),clients=new Map()
  function diff(type,id,props,names,values) {
    const properties={}
    names.forEach((name,i)=>{
      const k=key(name),v=values[i]
      if(v!=null && String(v)!==String(props[k]??'')) properties[k]=String(v)
    })
    if(Object.keys(properties).length) changes.push({type,id,properties})
  }
  for(const row of rows){
    const id=String(row.crm_deal_id),d=ds.get(id)
    if(!allowed(d)&&!row.accountOnly) continue
    if(allowed(d)&&d.dealstage!=='173990327'&&['sale','expansion'].includes(row.goal)) group(sales,id,row)
    if(!['retention','expansion'].includes(row.goal)) continue
    const cid=String(row.accountOnly||d.hs_primary_associated_company),company=cs.get(cid)
    const primary=primaryCompany(row.companies)
    if(company?.domain && primary && (domain(primary.domain)===domain(company.domain)|| (row.accountOnly===cid && row.verifiedAlias===domain(primary.domain) && row.verifiedAlias))) group(clients,cid,row)
  }
  for(const [id,list] of sales){
    if(list.length!==1) continue
    const o=list[0]
    diff('deals',id,ds.get(id),deals,[o.health_status,num(o.probability),o.forecast_category,
      day(o.close_date)?o.close_date:undefined,
      open(o.risks)?.map(r=>[r.severity,clean(r.text)].filter(Boolean).join(' · ')).join('\n').slice(0,12000),
      open(o.pending_items)?.map(i=>[i.owner,i.due_on,clean(i.text)].filter(Boolean).join(' · ')).join('\n').slice(0,12000),clean(o.narrative_summary)])
  }
  for(const [id,list] of clients){
    const active=list.filter(o=>o.stage==='open'),c=cs.get(id)
    if(!active.length) {
      // Keep the last retention snapshot, but stop reporting open work.
      diff('companies',id,c,accounts,[undefined,undefined,'',undefined,undefined,undefined,0,0,0,0])
      continue
    }
    const rs=active.filter(o=>o.goal==='retention'),es=active.filter(o=>o.goal==='expansion')
    const r=rs.length===1?rs[0]:undefined
    const updated=Math.max(...active.map(o=>Date.parse(o.updated_at)))
    const last=Date.parse(c.diio__ultima_actualizacion)
    if(!Number.isFinite(updated)||updated<last) continue
    const unique=k=>active.every(o=>Array.isArray(o[k])&&o[k].every(i=>i.id))?
      open([...new Map(active.flatMap(o=>o[k]).map(i=>[i.id,i])).values()]):undefined
    const risks=unique('risks'),tasks=unique('pending_items')
    const overdue=owners=>tasks?.some(t=>!['us','them','client','customer'].includes(t.owner))?undefined:tasks?.filter(t=>owners.includes(t.owner)&&day(t.due_on)&&t.due_on<today).length
    const old=health.indexOf(c.diio__salud_de_la_cuenta_estado),now=health.indexOf(r?.health_status)
    const trend=old>=0&&now>=0&&updated>last&&Date.parse(r.updated_at)>last?
      (now===old?'Estable':now>old?'Mejorando':'Empeorando'):undefined
    const age=risks?.length===0?0:risks?.every(i=>day(i.first_seen_on))?
      Math.max(0,...risks.map(i=>(Date.parse(today)-Date.parse(i.first_seen_on))/86400000)):undefined
    diff('companies',id,c,accounts,[now>=0?r.health_status:undefined,num(r?.probability),es.length===1?num(es[0].probability):'',
      clean(r?.narrative_summary),new Date(updated).toISOString(),trend,
      risks?.filter(i=>['high','critical'].includes(i.severity)).length,overdue(['us']),overdue(['them','client','customer']),age])
  }
  return changes
}

const env=process.env
let token,expires=0
async function request(url,body,bearer,method=body?'POST':'GET'){
  const response=await fetch(url,{method,redirect:'error',signal:AbortSignal.timeout(20000),
    headers:{'Content-Type':'application/json',...(bearer?{Authorization:'Bearer '+bearer}:{})},
    body:body?JSON.stringify(body):undefined})
  if(!response.ok) throw new Error((url.startsWith('https://api.hubapi.com')?'HubSpot':'Diio')+' '+response.status)
  return response.json()
}
async function diio(path){
  const base='https://'+env.DIIO_SUBDOMAIN+'.diio.com/api/external'
  for(let i=0;i<2;i++){
    if(!token||expires<Date.now()){
      token=(await request(base+'/refresh_token',{client_id:env.DIIO_CLIENT_ID,client_secret:env.DIIO_CLIENT_SECRET,refresh_token:env.DIIO_REFRESH_TOKEN})).access_token
      if(!token) throw Error('auth')
      expires=Date.now()+3000000
    }
    try{return await request(base+path,null,token)}
    catch(e){if(i||e.message!=='Diio 401') throw e; token=null}
  }
}
const hs=(path,body,method)=>request('https://api.hubapi.com/crm/v3/objects/'+path,body,env.HUBSPOT_ACCESS_TOKEN,method)
async function read(type,ids,properties){
  const result=new Map(),keys=[...new Set(ids.filter(valid).map(String))]
  for(let i=0;i<keys.length;i+=50){
    const page=await hs(type+'/batch/read',{inputs:keys.slice(i,i+50).map(id=>({id})),properties})
    for(const row of page.results) result.set(String(row.id),row.properties)
  }
  return result
}
// Only use a unique corporate domain for a missing CRM link.
const hostOf=o=>domain(primaryCompany(o.companies)?.domain)
const corporate=h=>/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h||'')&&!/^(gmail|outlook|hotmail|yahoo|icloud|adere|adereso)\./.test(h)
const exactName=(name,host)=>label(name).replace('('+host+')','').trim()
async function search(type,filters,properties){
  const rows=[]
  let after
  do{
    const page=await hs(type+'/search',{limit:200,properties,filterGroups:[{filters}],after})
    rows.push(...page.results)
    after=page.paging?.next?.after
    if(rows.length>9500) throw Error('search limit')
    await new Promise(resolve=>setTimeout(resolve,260))
  }while(after)
  return rows
}
export async function resolve(all,ds,cs){
  const missing=all.filter(o=>o.unlinked&&corporate(hostOf(o)))
  const hosts=[...new Set(missing.map(hostOf))]
  const byHost=new Map(),byCompany=new Map()
  for(let i=0;i<hosts.length;i+=30){
    const values=hosts.slice(i,i+30).flatMap(h=>[h,'www.'+h])
    const found=await search('companies',[{propertyName:'domain',operator:'IN',values}],['domain',...accounts.map(key)])
    for(const row of found) group(byHost,domain(row.properties.domain),row)
  }
  // Index alternate domains separately. Never use these to infer a deal.
  const aliases=new Map()
  const wanted=new Set(missing.filter(o=>o.goal==='retention'&&o.stage==='open').map(hostOf))
  if(wanted.size){
    const extras=await search('companies',[{propertyName:'hs_additional_domains',operator:'HAS_PROPERTY'}],['domain','hs_additional_domains'])
    for(const row of extras){
      for(const host of new Set((row.properties.hs_additional_domains||'').split(';').map(domain))){
        if(!wanted.has(host)||host===domain(row.properties.domain)) continue
        group(aliases,host,row)
      }
    }
  }
  // copec.cl is also listed under tur.com; unresolved cross-brand association.
  const candidates=[...aliases].filter(([host,list])=>!byHost.has(host)&&list.length===1&&host!=='copec.cl'&&corporate(domain(list[0].properties.domain)))
  const details=await read('companies',candidates.map(([,list])=>list[0].id),['domain','hs_additional_domains',...accounts.map(key)])
  for(const [host,[row]] of candidates){
    const properties=details.get(String(row.id))
    if(properties?.domain===row.properties.domain && properties.hs_additional_domains?.split(';').map(domain).includes(host))
      group(byHost,host,{id:row.id,properties,alias:true})
  }
  const ids=[...new Set([...byHost.values()].filter(a=>a.length===1).map(a=>String(a[0].id)))]
  for(let i=0;i<ids.length;i+=40){
    const found=await search('deals',[
      {propertyName:'pipeline',operator:'IN',values:['93085851','701738377']},
      {propertyName:'hs_primary_associated_company',operator:'IN',values:ids.slice(i,i+40)}
    ],['dealname','pipeline','dealstage','hs_is_closed','hs_primary_associated_company',...deals.map(key)])
    for(const row of found) if(allowed(row.properties)) group(byCompany,String(row.properties.hs_primary_associated_company),row)
  }
  for(const o of missing){
    const host=hostOf(o),companies=byHost.get(host)
    if(companies?.length!==1) continue
    const company=companies[0],cid=String(company.id),links=byCompany.get(cid)||[]
    if(!links.length) continue
    if(company.alias){
      if(o.goal!=='retention'||o.stage!=='open'||!health.includes(o.health_status)) continue
      if(!links.some(l=>l.properties.pipeline==='93085851'&&l.properties.dealstage==='173990327')) continue
      o.verifiedAlias=host
    }else if(aliases.has(host)&&o.goal==='retention') continue
    cs.set(cid,company.properties)
    if(['retention','expansion'].includes(o.goal)&&links.some(l=>l.properties.pipeline==='93085851'&&l.properties.dealstage==='173990327')) o.accountOnly=cid
    if(o.goal==='retention'||o.stage!=='open') continue
    const name=exactName(o.name,host)
    const matches=links.filter(l=>l.properties.hs_is_closed==='false'&&name&&exactName(l.properties.dealname,host)===name)
    if(matches.length===1){
      const id=String(matches[0].id)
      ds.set(id,matches[0].properties);o.crm_deal_id=id
    }
  }
  return {alternateMatches:missing.filter(o=>o.verifiedAlias).length,domains:hosts.length,unique:ids.length,linked:byCompany.size,accountOnly:missing.filter(o=>o.accountOnly).length}
}
let cache=new Map(),since,previousDay,running=false,nextMeetingEvidenceAt=0,sentimentContacts=new Map()
// Aggregate type checks only. Never log free text, names or IDs.
function auditTypes(rows) {
  const counts={}
  function observe(k,v,options) {
    const kind=v==null?'empty':Array.isArray(v)?'array':typeof v
    const tag=options&&kind==='string'?(options.includes(v)?v:'other'):kind
    const group=counts[k]??={}
    group[tag]=(group[tag]??0)+1
  }
  for(const o of rows){
    observe('health',o.health_status,health)
    observe('forecast',o.forecast_category,['commit','upside','pipeline','best_case','omitted','closed','unclassified'])
    observe('probability',o.probability)
    observe('close',o.close_date)
    observe('updated',o.updated_at)
    observe('summary',o.narrative_summary)
    for(const k of ['risks','pending_items']){
      observe(k,o[k])
      if(Array.isArray(o[k])) for(const item of o[k]) observe(k+'_text',item?.text)
    }
  }
  console.info('Diio field types '+JSON.stringify(counts))
}

async function sync(){
  const start=Date.now(),today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Coyhaique'}).format(new Date(start))
  const full=!since||today!==previousDay
  const rows=full?new Map():new Map(cache)
  const query=new URLSearchParams({limit:'100',associations:'company,contacts,risks,pending_items'})
  if(!full) query.set('updated_since',since)
  let cursor,received=0
  const cursors=new Set()
  do{
    if(cursor) query.set('cursor',cursor)
    const page=await diio('/v2/opportunities?'+query)
    if(!Array.isArray(page.opportunities)||!('next_cursor' in page)) throw Error('schema')
    if(full) auditTypes(page.opportunities)
    for(const o of page.opportunities){
      if(!o.id||++received>50000) throw Error('pagination')
      const {id,updated_at,health_status,probability,forecast_category,close_date}=o
      const goal=label(o.goal),stage=label(o.stage),crm_deal_id=crmId(o.crm_deal_id)
      const companies=Array.isArray(o.companies)?o.companies:o.company?[o.company]:[]
      const names=[o.owner,...(o.contacts||[])].map(person=>person?.name?.trim()).filter(Boolean)
      const redact=s=>names.reduce((text,name)=>text?.replaceAll(name,'[omitido]'),clean(s))
      const narrative_summary=redact(o.narrative_summary)
      const risks=o.risks?.map(({id,status,text,severity,first_seen_on})=>({id,status,text:redact(text),severity,first_seen_on}))
      const pending_items=o.pending_items?.map(({id,status,text,owner,due_on})=>({id,status,text:redact(text),owner,due_on}))
      rows.set(id,{id,name:o.name,unlinked:!o.crm_deal_id,goal,stage,crm_deal_id,companies,contacts:(o.contacts??[]).map(c=>({id:c.id})),risks,pending_items,updated_at,health_status,probability,forecast_category,close_date,narrative_summary})
    }
    cursor=page.next_cursor
    if(cursors.has(cursor)) throw Error('cursor')
    cursors.add(cursor)
  }while(cursor)
  let written=0
  if(full||received){
    const all=[...rows.values()].map(o=>({...o}))
    const ds=await read('deals',all.map(o=>o.crm_deal_id),['pipeline','dealstage','hs_primary_associated_company',...deals.map(key)])
    const cs=await read('companies',[...ds.values()].filter(d=>['93085851','701738377'].includes(d.pipeline)).map(d=>d.hs_primary_associated_company),['domain',...accounts.map(key)])
    const count=f=>all.filter(f).length
    const stats={total:all.length,ids:count(o=>!!o.crm_deal_id),missing:count(o=>o.unlinked),primary:count(o=>!!primaryCompany(o.companies)?.domain),deals:ds.size,companies:cs.size,sales:count(o=>o.goal==='sale'),retention:count(o=>o.goal==='retention'),expansion:count(o=>o.goal==='expansion'),health:count(o=>!!o.health_status)}
    console.info('Diio sync sources '+JSON.stringify(stats))
    const links=await resolve(all,ds,cs)
    sentimentContacts=contactCompanies(all,ds,cs)
    const changes=plan(all,ds,cs,today)
    console.info('Diio sync matches '+JSON.stringify({...links,eligible:count(o=>allowed(ds.get(o.crm_deal_id))),deals:changes.filter(c=>c.type==='deals').length,companies:changes.filter(c=>c.type==='companies').length}))
    for(const {type,id,properties} of changes){
      const saved=await hs(type+'/'+id,{properties},'PATCH')
      if(String(saved.id)!==id) throw Error('write')
      written++
      await new Promise(resolve=>setTimeout(resolve,180))
    }
  }
  cache=rows; since=new Date(start-60000).toISOString(); previousDay=today
  console.info('Diio sync',{full,received,written})
}
export async function tick(){
  if(running) return
  running=true
  try{
    try{await sync()}catch(e){sentimentContacts=new Map();console.error('Diio sync failed',/^(Diio|HubSpot) \d{3}$/.test(e.message)?e.message:'check configuration or schema')}
    // Isolate the mood adapter from the opportunity and evidence jobs. Off unless explicitly enabled.
    try{if(['dry-run','write','expanded-dry-run'].includes(env.DIIO_SENTIMENT_MODE)){
      const result=await syncWrittenMood(diio,hs,sentimentContacts,{write:env.DIIO_SENTIMENT_MODE!=='dry-run'})
      console.info('Diio sentiment '+JSON.stringify(result))
    }}catch(e){console.error('Diio sentiment failed',/^(Diio|HubSpot) \d{3}$/.test(e.message)?e.message:/^sentiment (inventory schema|inventory identity|future date|pagination|company identity|write verification)$/.test(e.message)?e.message:'check source contract')}
    // Expanded diagnostic uses the same scheduler; the legacy writer stays live until validated.
    // expanded-write is mutually exclusive with the legacy writer.
    try{if(['expanded-dry-run','expanded-write'].includes(env.DIIO_SENTIMENT_MODE)){
      const result=await syncExpandedMood(diio,hs,sentimentContacts,{write:env.DIIO_SENTIMENT_MODE==='expanded-write'})
      console.info('Diio sentiment expanded '+JSON.stringify(result))
    }}catch(e){console.error('Diio sentiment expanded failed',/^(Diio|HubSpot) \d{3}$/.test(e.message)||/^expanded (CRM (search|identity|coverage|pagination)|written (schema|identity|coverage|pagination)|meetings (schema|identity|coverage|pagination)|phone_calls (schema|identity|coverage|pagination)|voice identity|budget|write verification)$/.test(e.message)?e.message:'check source contract')}
    // Independent private evidence only; reuse this worker's auth and never write additional CRM properties.
    try{if(env.SUPABASE_URL&&env.SUPABASE_SERVICE_ROLE_KEY&&Date.now()>=nextMeetingEvidenceAt){
      const {syncMeetingEvidence}=await import('./diio-meetings.mjs')
      const result=await syncMeetingEvidence(diio,hs,query=>request('https://api.hubapi.com/crm/v3/owners/'+query,null,env.HUBSPOT_ACCESS_TOKEN))
      if(Number.isFinite(result.nextCheckAt))nextMeetingEvidenceAt=result.nextCheckAt
      console.info('Diio meeting evidence '+JSON.stringify(result))
    }}catch(e){console.error('Diio meeting evidence failed',/^(Diio|HubSpot|Meeting storage) \d{3}$/.test(e.message)?e.message:'check source contract or private lease')}
  }
  finally{running=false}
}
if(isMainThread&&env.DIIO_SYNC_ENABLED==='true'){
  if(/^[a-z0-9-]+$/.test(env.DIIO_SUBDOMAIN||'')&&env.DIIO_CLIENT_ID&&env.DIIO_CLIENT_SECRET&&env.DIIO_REFRESH_TOKEN&&env.HUBSPOT_ACCESS_TOKEN){
    setInterval(tick,300000).unref()
    setTimeout(tick,5000).unref()
  }else console.warn('Diio sync inactive: missing configuration')
}
