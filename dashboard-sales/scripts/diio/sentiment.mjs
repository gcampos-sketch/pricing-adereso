// Native Diio customer mood, never an Adobo classification.
// The live Diio conversation filters encode Enojado=1, Neutro=2, Feliz=3.
// API documentation has inconsistent examples; unknown values and shapes fail closed.
export const sentimentProperty = 'diio_sentimiento_empresa'
const values = new Map([[1,'enojado'],[2,'neutro'],[3,'feliz']])
const uuid = v=>typeof v==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
const time = v=>typeof v==='string' && /(?:Z|[+-]\d\d:?\d\d)$/i.test(v) ? Date.parse(v) : NaN
export function nativeMood(analysis,transcript){
  if(analysis?.status!=='finished'||analysis.transcript_id!==transcript) return null
  const tracker=analysis.tracker_values?.sentiment
  return tracker?.type==='integer' ? values.get(tracker.value)??null : null
}
// Exact Diio contact identities on already resolved company opportunities. Never match by name.
export function contactCompanies(rows,ds,cs){
  const associations=new Map(),blocked=new Set()
  for(const o of rows){
    const d=ds.get(String(o.crm_deal_id))
    const cid=String(o.accountOnly||d?.hs_primary_associated_company||'')
    const company=cs.get(cid),primary=o.companies?.filter(c=>c.primary===true||c.is_primary===true)
    const source=primary?.length===1?primary[0]:o.companies?.length===1?o.companies[0]:null
    const domain=x=>typeof x==='string'?x.trim().toLowerCase().replace(/^www\./,''):null
    const eligible=!!company&&!!source?.domain&&!!company.domain&&
      (domain(source.domain)===domain(company.domain)||o.verifiedAlias===domain(source.domain))&&
      (o.accountOnly===cid||(d?.pipeline==='93085851'&&d.dealstage==='173990327'))&&
      ['retention','expansion'].includes(o.goal)
    for(const c of o.contacts??[]){
      if(!uuid(c?.id)) continue
      const id=c.id.toLowerCase()
      if(!eligible){blocked.add(id);continue}
      const set=associations.get(id)??new Set()
      set.add(cid);associations.set(id,set)
    }
  }
  return new Map([...associations].filter(([id,cids])=>!blocked.has(id)&&cids.size===1)
    .map(([id,cids])=>[id,[...cids][0]]))
}
// Most recent interaction only. No fallback to earlier mood when the latest is unknown.
// Same timestamp across different transcripts is ambiguous.
export function latestWritten(rows,contacts){
  const latest=new Map(),ambiguous=new Set()
  for(const row of rows){
    const cid=uuid(row.contact?.id)?contacts.get(row.contact.id.toLowerCase()):undefined
    const at=time(row.last_message_sent_at)
    if(!cid||!Number.isFinite(at)) continue
    const prev=latest.get(cid)
    if(!prev||at>prev.at){latest.set(cid,{row,at});ambiguous.delete(cid)}
    else if(at===prev.at&&row.id!==prev.row.id) ambiguous.add(cid)
  }
  return new Map([...latest].filter(([cid])=>!ambiguous.has(cid)))
}
// Reuse worker auth. This initial adapter covers written conversations, not email.
// Read-only by default until the tenant's live transcript schema is checked.
// Seven-day rolling inventory; a partial inventory never changes CRM.
export async function syncWrittenMood(diio,hs,contacts,{write=false,now=Date.now(),delay=ms=>new Promise(r=>setTimeout(r,ms))}={}){
  if(!contacts.size) return {state:'no_verified_contacts'}
  const cutoff=now-7*86400000,rows=[],pages=new Set()
  let page=1,complete=false,missingDate=0,future=0,invalidIdentity=0
  const blocked=new Set()
  for(let i=0;i<10;i++){
    if(pages.has(page))throw Error('sentiment pagination')
    pages.add(page)
    await delay(1100)
    const data=await diio('/v1/written_conversations?'+new URLSearchParams({page:String(page),limit:'100'}))
    if(!Array.isArray(data?.written_conversations)||!('next' in data)){
      console.info('Diio sentiment inventory schema '+JSON.stringify({array:Array.isArray(data?.written_conversations),next:!!data&&typeof data==='object'&&'next' in data,rootArray:Array.isArray(data),results:Array.isArray(data?.results),data:Array.isArray(data?.data)}));throw Error('sentiment inventory schema')
    }
    let older=false
    for(const row of data.written_conversations){
      const at=time(row.last_message_sent_at)
      const cid=uuid(row.contact?.id)?contacts.get(row.contact.id.toLowerCase()):undefined
      if(!uuid(row.id)||!Number.isFinite(at)){if(!uuid(row.id))invalidIdentity++;if(!Number.isFinite(at))missingDate++;if(cid)blocked.add(cid);continue}
      if(at<cutoff){older=true;continue}
      if(at>now){future++;if(cid)blocked.add(cid);continue}
      rows.push(row)
    }
    if(older||data.next===null){complete=true;break}
    const next=typeof data.next==='string'&&/^\d+$/.test(data.next)?Number(data.next):data.next
    if(!Number.isInteger(next)||next<=page)throw Error('sentiment pagination')
    page=next
  }
  if(!complete)return {state:'incomplete_inventory',listed:rows.length,missingDate,future,invalidIdentity,pages:pages.size}
  const candidates=latestWritten(rows,contacts);for(const cid of blocked)candidates.delete(cid)
  const stats={state:write?'write':'dry_run',listed:rows.length,missingDate,future,invalidIdentity,blocked:blocked.size,pages:pages.size,matched:candidates.size,valid:0,unknown:0,unchanged:0,written:0,values:{},unknownShape:0,unknownValue:0}
  // Bound additional load on the shared API job. No partial company selection.
  if(candidates.size>40)return {...stats,state:'too_many_candidates'}
  for(const [cid,{row,at}] of candidates){
    if(row.analyzed_status!=='finished'||!uuid(row.last_transcript_id)){stats.unknown++;continue}
    await delay(1100)
    let a
    try{a=await diio('/v1/transcript_playbooks?'+new URLSearchParams({transcript_id:row.last_transcript_id}))}
    catch(e){if(e.message==='Diio 404'){stats.unknown++;continue}throw e}
    const mood=nativeMood(a,row.last_transcript_id)
    if(!mood){stats.unknown++; if(a?.tracker_values?.sentiment?.type==='integer')stats.unknownValue++;else stats.unknownShape++;continue}
    stats.valid++;stats.values[mood]=(stats.values[mood]??0)+1
    const property=sentimentProperty
    const company=await hs('companies/'+cid+'?'+new URLSearchParams({properties:property,propertiesWithHistory:property}))
    if(String(company?.id)!==cid)throw Error('sentiment company identity')
    const previous=company.properties?.[property]
    if(previous===mood){stats.unchanged++;continue}
    // The CRM modification time is a conservative guard, not an inferred conversation time.
    // If history is unavailable, never overwrite a non-empty property.
    const history=company.propertiesWithHistory?.[property]
    if(previous&&(!Array.isArray(history)||!history.length||history.some(h=>!Number.isFinite(time(h.timestamp)))||
       at<=Math.max(...history.map(h=>time(h.timestamp))))){stats.unchanged++;continue}
    if(!write)continue
    const saved=await hs('companies/'+cid,{properties:{[property]:mood}},'PATCH')
    if(String(saved?.id)!==cid||saved.properties?.[property]!==mood)throw Error('sentiment write verification')
    stats.written++
  }
  return stats
}
