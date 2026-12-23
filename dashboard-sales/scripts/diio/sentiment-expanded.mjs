// Native Diio sentiment across customer portfolio, independent from opportunity health.
// One existing worker tick; private in-memory indexing only. No transcript text or identifiers in logs.
import {nativeMood,sentimentProperty} from './sentiment.mjs'
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
const time=v=>typeof v==='string'&&/(?:Z|[+-]\d\d:?\d\d)$/i.test(v)?Date.parse(v):NaN
// The inventory supplies the authoritative, zoned occurrence. Diio may serialize
// that same wall-clock time without an offset in its detail response.
export function voiceIdentity(detail,v){
  if(!uuid(detail?.id)||detail.id.toLowerCase()!==v.id.toLowerCase())return 'id'
  const d=detail[v.dateKey]
  if(d==null||d==='')return null
  if(Number.isFinite(time(d)))return time(d)===v.at?null:'date'
  const wall=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:?\d\d)?$/i.test(s)?s.replace(/(?:Z|[+-]\d\d:?\d\d)$/i,'').replace(/\.(\d*?)0+$/,'$1').replace(/\.$/,''):null
  const detailWall=wall(d),listWall=wall(v.dateRaw)
  return detailWall&&detailWall===listWall?null:'date'
}
const id=v=>/^\d+$/.test(String(v??''))?String(v):null
const email=v=>typeof v==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())&&!/@(?:adere\.so|adereso\.ai)$/i.test(v.trim())?v.trim().toLowerCase():null
export const phone=v=>typeof v==='string'&&/^\+?[\d\s().-]+$/.test(v.trim())&&/^[1-9]\d{10,14}$/.test(v.replace(/\D/g,''))?v.replace(/\D/g,''):null
const add=(map,k,v)=>{if(k){let set=map.get(k)??new Set();set.add(v);map.set(k,set)}}
export function buildPortfolioIndex(companies,contacts){
  const customers=new Set(companies.map(id).filter(Boolean)),emails=new Map(),phones=new Map()
  for(const row of contacts){
    const p=row.properties??{},c=id(p.associatedcompanyid)
    if(!customers.has(c))continue
    add(emails,email(p.email),c)
    add(phones,phone(p.phone),c)
    add(phones,phone(p.mobilephone),c)
  }
  return {customers,emails,phones}
}
// Exact identity, never name or fuzzy phone suffix. A conflicting or ambiguous signal blocks the match.
export function matchPerson(person,index,legacy){
  const signals=[]
  const e=email(person?.email),p=phone(person?.phone_number??person?.phone??person?.mobilephone)
  if(e&&index.emails.has(e))signals.push(index.emails.get(e))
  if(p&&index.phones.has(p))signals.push(index.phones.get(p))
  const u=uuid(person?.id)?legacy.get(person.id.toLowerCase()):null
  if(u&&index.customers.has(u))signals.push(new Set([u]))
  if(!signals.length||signals.some(s=>s.size!==1))return null
  const all=new Set(signals.flatMap(s=>[...s]))
  return all.size===1?[...all][0]:null
}
export function matchVoice(row,index,legacy){
  // For meetings prefer actual positive external speech, never invited-only attendees.
  // Calls have explicit customer attendees from the telephony source.
  const people=row.kind==='meetings'?
    (Array.isArray(row.participants)?row.participants.filter(p=>p?.role==='customer'&&Number.isFinite(p.speak_time)&&p.speak_time>0):[]):
    (Array.isArray(row.attendees?.customers)?row.attendees.customers:[])
  if(!people.length)return null
  const ids=people.map(p=>matchPerson(p,index,legacy))
  return ids.every(Boolean)&&new Set(ids).size===1?ids[0]:null
}
export function latestRows(rows){
  const latest=new Map(),ties=new Set()
  for(const r of rows){if(!r.cid||!Number.isFinite(r.at))continue
    const old=latest.get(r.cid)
    if(!old||r.at>old.at){latest.set(r.cid,r);ties.delete(r.cid)}
    else if(r.at===old.at&&r.key!==old.key)ties.add(r.cid)
  }
  for(const cid of ties)latest.delete(cid)
  return latest
}
const chunks=(arr,n)=>Array.from({length:Math.ceil(arr.length/n)},(_,i)=>arr.slice(i*n,(i+1)*n))
// Retrying is limited to read-only CRM operations (including search POST).
// Never retry a write with an unknown outcome.
export async function crmRead(read,wait=ms=>new Promise(r=>setTimeout(r,ms))){
  for(let attempt=0;;attempt++){
    try{return await read()}
    catch(e){if(e.message!=='HubSpot 429'||attempt>=3)throw e;await wait(1500*2**attempt)}
  }
}
async function searchAll(hs,type,filters,properties){
  const rows=[],seen=new Set(),ids=new Set()
  let after
  for(let p=0;p<50;p++){
    await new Promise(r=>setTimeout(r,550))
    const d=await crmRead(()=>hs(type+'/search',{limit:200,properties,filterGroups:[{filters}],...(after?{after}:{} )}))
    if(!Array.isArray(d?.results)||!Number.isFinite(d.total)||d.total>9500)throw Error('expanded CRM search')
    for(const r of d.results){if(!id(r.id)||ids.has(r.id))throw Error('expanded CRM identity');ids.add(r.id);rows.push(r)}
    after=d.paging?.next?.after
    if(!after){if(rows.length!==d.total)throw Error('expanded CRM coverage');return rows}
    if(seen.has(String(after)))throw Error('expanded CRM pagination');seen.add(String(after))
  }
  throw Error('expanded CRM coverage')
}
let portfolio=null
async function getPortfolio(hs,now){
  if(portfolio&&now-portfolio.at<15*60000)return portfolio.index
  const cs=await searchAll(hs,'companies',[{propertyName:'lifecyclestage',operator:'EQ',value:'customer'}],['lifecyclestage'])
  const ds=await searchAll(hs,'deals',[{propertyName:'pipeline',operator:'EQ',value:'93085851'},{propertyName:'dealstage',operator:'EQ',value:'173990327'}],['hs_primary_associated_company','pipeline','dealstage'])
  const clients=[...new Set([...cs.map(r=>r.id),...ds.map(r=>r.properties?.hs_primary_associated_company)].map(id).filter(Boolean))]
  const contacts=[]
  for(const batch of chunks(clients,20)){
    // Native primary CRM association; no opportunity or deal-type restriction.
    contacts.push(...await searchAll(hs,'contacts',[{propertyName:'associatedcompanyid',operator:'IN',values:batch}],['associatedcompanyid','email','phone','mobilephone']))
  }
  const index=buildPortfolioIndex(clients,contacts)
  portfolio={at:now,index}
  return index
}
const voiceCache=new Map(),analysisCache=new Map(),verified=new Map()
async function writtenInventory(read,cutoff,now){
  const rows=[],undated=[],seen=new Set(),pages=new Set();let page=1,missingDate=0
  for(let i=0;i<100;i++){
    const d=await read('/v1/written_conversations?'+new URLSearchParams({page:String(page),limit:'100'}))
    if(!Array.isArray(d?.written_conversations)||!('next' in d))throw Error('expanded written schema')
    let older=false
    for(const r of d.written_conversations){
      const at=time(r.last_message_sent_at)
      if(!uuid(r.id)||seen.has(r.id))throw Error('expanded written identity')
      seen.add(r.id)
      if(!Number.isFinite(at)){missingDate++;undated.push(r.contact);continue}
      if(at<cutoff){older=true;continue}
      if(at<=now)rows.push({kind:'written',key:'written/'+r.id,at,row:r})
    }
    // Written list is ordered by latest message. Only a wholly older page closes this window.
    if(d.next===null||(older&&d.written_conversations.every(r=>Number.isFinite(time(r.last_message_sent_at))&&time(r.last_message_sent_at)<cutoff)))return {rows,undated,missingDate,pages:i+1}
    const n=typeof d.next==='string'&&/^\d+$/.test(d.next)?Number(d.next):d.next
    if(!Number.isInteger(n)||n<=page||pages.has(n))throw Error('expanded written pagination')
    pages.add(n);page=n
  }
  throw Error('expanded written coverage')
}
async function voiceInventory(read,kind,cutoff,now){
  const rows=[],seen=new Set(),cursors=new Set();let cursor='',missingDate=0
  for(let i=0;i<100;i++){
    let d
    try{d=await read('/v1/'+kind+'?'+new URLSearchParams({cursor,limit:'100',...(kind==='meetings'?{created_from:new Date(cutoff-90*86400000).toISOString()}: {})}))}
    catch(e){if(i===0&&e.message==='Diio 404')return {rows,missingDate,pages:0};throw e}
    if(!Array.isArray(d?.[kind])||!(d.next_cursor===null||typeof d.next_cursor==='string'))throw Error('expanded '+kind+' schema')
    const dateKey=kind==='meetings'?'scheduled_at':'occurred_at'
    for(const r of d[kind]){
      if(!uuid(r.id)||seen.has(r.id))throw Error('expanded '+kind+' identity')
      seen.add(r.id)
      const at=time(r[dateKey])
      if(!Number.isFinite(at)){missingDate++;continue}
      if(at>=cutoff&&at<=now)rows.push({kind,key:kind+'/'+r.id,id:r.id,at,dateKey,dateRaw:r[dateKey]})
    }
    // Meetings ordered by creation, not scheduled date. Exhaust inventory.
    if(d.next_cursor===null||(kind==='phone_calls'&&d[kind].length>0&&d[kind].every(r=>Number.isFinite(time(r[dateKey]))&&time(r[dateKey])<cutoff)))return {rows,missingDate,pages:i+1}
    if(!d.next_cursor||cursors.has(d.next_cursor))throw Error('expanded '+kind+' pagination')
    cursors.add(d.next_cursor);cursor=d.next_cursor
  }
  throw Error('expanded '+kind+' coverage')
}
export async function syncExpandedMood(diio,hs,legacy,{write=false,now=Date.now(),delay=ms=>new Promise(r=>setTimeout(r,ms)),clock=Date.now,budgetMs=165000}={}){
  const started=clock(),cutoff=now-90*86400000
  const read=async path=>{if(clock()-started>budgetMs)throw Error('expanded budget');await delay(1100);return diio(path)}
  const index=await getPortfolio(hs,now)
  const w=await writtenInventory(read,cutoff,now),m=await voiceInventory(read,'meetings',cutoff,now),c=await voiceInventory(read,'phone_calls',cutoff,now)
  const stats={state:write?'write':'dry_run',portfolio:index.customers.size,writtenListed:w.rows.length,meetingsListed:m.rows.length,callsListed:c.rows.length,missingDate:w.missingDate+m.missingDate+c.missingDate,matched:0,valid:0,unknown:0,unchanged:0,written:0,pendingVoice:0,voiceIdentity:{id:0,date:0},values:{},sources:{written:0,meetings:0,phone_calls:0}}
  const rows=[],blocked=new Set(w.undated.map(person=>matchPerson(person,index,legacy)).filter(Boolean))
  for(const {row,kind,key,at} of w.rows){
    const cid=matchPerson(row.contact,index,legacy)
    if(cid)rows.push({kind,key,at,cid,status:row.analyzed_status,tx:row.last_transcript_id})
  }
  const voices=[...m.rows,...c.rows].sort((a,b)=>b.at-a.at)
  const currentKeys=new Set(voices.map(r=>r.key))
  for(const key of voiceCache.keys())if(!currentKeys.has(key))voiceCache.delete(key)
  let processed=0,maxPending=-Infinity
  for(const v of voices){
    let entry=voiceCache.get(v.key)
    // Most recent records rechecked every cycle; older finished metadata refreshed periodically.
    const ttl=v.at>now-86400000?240000:86400000
    if(!entry||entry.at!==v.at||now-entry.checked>=ttl){
      if(processed>=100||clock()-started>budgetMs-45000){stats.pendingVoice++;maxPending=Math.max(maxPending,v.at);continue}
      let detail
      try{detail=await read('/v1/'+v.kind+'/'+v.id)}
      catch(e){if(e.message!=='Diio 404')throw e;stats.pendingVoice++;maxPending=Math.max(maxPending,v.at);continue}
      const mismatch=voiceIdentity(detail,v)
      if(mismatch){
        stats.voiceIdentity[mismatch]++;stats.pendingVoice++;maxPending=Math.max(maxPending,v.at);processed++;continue
      }
      // Store only minimum exact customer identifiers in process memory, not content.
      const persons=p=>({id:p?.id,email:p?.email,phone:p?.phone,phone_number:p?.phone_number,role:p?.role,speak_time:p?.speak_time})
      entry={at:v.at,checked:now,kind:v.kind,status:detail.analyzed_status,tx:detail.last_transcript_id,
        participants:Array.isArray(detail.participants)?detail.participants.map(persons):[],
        attendees:{customers:Array.isArray(detail.attendees?.customers)?detail.attendees.customers.map(persons):[]}}
      voiceCache.set(v.key,entry);processed++
    }
    const cid=matchVoice(entry,index,legacy)
    if(cid)rows.push({kind:v.kind,key:v.key,at:v.at,cid,status:entry.status,tx:entry.tx})
  }
  // Historical backfill may span cycles. Never publish a candidate if a newer unprocessed voice
  // interaction might belong to that company. Only the verified newest prefix is eligible.
  const candidates=[...latestRows(rows).values()].filter(r=>r.at>maxPending&&!blocked.has(r.cid)).sort((a,b)=>b.at-a.at)
  stats.matched=candidates.length
  for(const r of candidates){
    if(r.status!=='finished'||!uuid(r.tx)){stats.unknown++;continue}
    let cached=analysisCache.get(r.tx)
    const ttl=r.at>now-86400000?240000:86400000
    if(!cached||now-cached.checked>=ttl){
      if(clock()-started>budgetMs-15000){stats.pendingAnalysis=(stats.pendingAnalysis??0)+1;continue}
      let a
      try{a=await read('/v1/transcript_playbooks?'+new URLSearchParams({transcript_id:r.tx}))}
      catch(e){if(e.message==='Diio 404'){stats.unknown++;continue}throw e}
      cached={checked:now,mood:nativeMood(a,r.tx)}
      if(cached.mood)analysisCache.set(r.tx,cached)
    }
    const mood=cached.mood
    if(!mood){stats.unknown++;continue}
    stats.valid++;stats.values[mood]=(stats.values[mood]??0)+1;stats.sources[r.kind]++
    if(clock()-started>budgetMs-10000){stats.pendingAnalysis=(stats.pendingAnalysis??0)+1;continue}
    const last=verified.get(r.cid)
    if(write&&last?.tx===r.tx&&last?.mood===mood&&now-last.checked<30*60000){stats.unchanged++;continue}
    const p=sentimentProperty,company=await crmRead(()=>hs('companies/'+r.cid+'?'+new URLSearchParams({properties:p,propertiesWithHistory:p})))
    if(String(company?.id)!==r.cid)throw Error('expanded CRM identity')
    const prior=company.properties?.[p],history=company.propertiesWithHistory?.[p]
    if(prior===mood){stats.unchanged++;if(write)verified.set(r.cid,{tx:r.tx,mood,checked:now});continue}
    if(prior&&(!Array.isArray(history)||!history.length||history.some(h=>!Number.isFinite(time(h.timestamp)))||r.at<=Math.max(...history.map(h=>time(h.timestamp))))){stats.unchanged++;continue}
    if(!write)continue
    const saved=await hs('companies/'+r.cid,{properties:{[p]:mood}},'PATCH')
    if(String(saved?.id)!==r.cid||saved.properties?.[p]!==mood)throw Error('expanded write verification')
    stats.written++;verified.set(r.cid,{tx:r.tx,mood,checked:now})
  }
  for(const [tx,x] of analysisCache)if(now-x.checked>86400000)analysisCache.delete(tx)
  return stats
}
