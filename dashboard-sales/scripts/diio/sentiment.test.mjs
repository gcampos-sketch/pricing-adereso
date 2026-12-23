import test from 'node:test'
import assert from 'node:assert/strict'
import {nativeMood,contactCompanies,latestWritten,syncWrittenMood} from './sentiment.mjs'
const id='00000000-0000-4000-8000-000000000001', tx='343f605a-0bde-11f0-a454-06254876e281'
const other='343f605a-0bde-11f0-a454-06254876e282'
const a=v=>({status:'finished',transcript_id:tx,tracker_values:{sentiment:{type:'integer',value:v}}})
const now=Date.parse('2026-12-22T18:00:00Z')
const row={id:other,contact:{id},last_message_sent_at:'2026-12-22T17:00:00Z',analyzed_status:'finished',last_transcript_id:tx}
test('native enum is strict and never uses seller mood',()=>{
  assert.deepEqual([1,2,3,4,'3',null].map(v=>nativeMood(a(v),tx)),['enojado','neutro','feliz',null,null,null])
  assert.equal(nativeMood({...a(1),status:'processing'},tx),null)
  assert.equal(nativeMood({...a(1),seller_tracker_values:a(3).tracker_values,tracker_values:{}},tx),null)
})
test('unique linked client only; unknown or conflicting contact is excluded',()=>{
  const base={crm_deal_id:'1',goal:'retention',contacts:[{id}],companies:[{domain:'client.test'}]}
  const ds=new Map([['1',{pipeline:'93085851',dealstage:'173990327',hs_primary_associated_company:'12'}]])
  const cs=new Map([['12',{domain:'client.test'}]])
  assert.equal(contactCompanies([base],ds,cs).get(id),'12')
  assert.equal(contactCompanies([base,{...base,crm_deal_id:'99'}],ds,cs).size,0)
  assert.equal(contactCompanies([{...base,companies:[{domain:'different.test'}]}],ds,cs).size,0)
})
test('latest only and ties fail closed',()=>{
  const contacts=new Map([[id,'12']])
  assert.equal(latestWritten([row,{...row,id:tx,last_message_sent_at:'2026-12-22T17:30:00Z'}],contacts).get('12').row.id,tx)
  assert.equal(latestWritten([row,{...row,id:tx}],contacts).size,0)
})
test('dry-run never writes; opt-in writes only the permitted property',async()=>{
  const contacts=new Map([[id,'12']]), writes=[]
  const diio=async path=>path.includes('transcript_playbooks')?a(1):{written_conversations:[row],next:null}
  const hs=async (path,body,method)=>{if(method==='PATCH'){writes.push(body);return {id:'12',properties:body.properties}}return {id:'12',properties:{}}}
  assert.equal((await syncWrittenMood(diio,hs,contacts,{now,delay:async()=>{}})).valid,1)
  assert.equal(writes.length,0)
  assert.equal((await syncWrittenMood(diio,hs,contacts,{write:true,now,delay:async()=>{}})).written,1)
  assert.deepEqual(writes,[{properties:{diio_sentimiento_empresa:'enojado'}}])
})
test('unknown values and newer CRM history never overwrite',async()=>{
  const contacts=new Map([[id,'12']])
  const hs=async (path,body,method)=>{assert.notEqual(method,'PATCH');return {id:'12',properties:{diio_sentimiento_empresa:'feliz'},propertiesWithHistory:{diio_sentimiento_empresa:[{timestamp:'2026-12-22T17:30:00Z'}]}}}
  for(const v of [1,4]){
    const result=await syncWrittenMood(async p=>p.includes('transcript_playbooks')?a(v):{written_conversations:[row],next:null},hs,contacts,{write:true,now,delay:async()=>{}})
    assert.equal(result.written,0)
  }
})

test('missing or future timestamp excludes only its linked company; unrelated invalid rows do not block valid records',async()=>{
  const second='00000000-0000-4000-8000-000000000002', contacts=new Map([[id,'12'],[second,'13']]);let writes=[];
  const inventory=[row,{...row,id:tx,contact:{id:second},last_message_sent_at:null},{...row,id:'bad',contact:{id:'unknown'}}];
  const diio=async path=>path.includes('transcript_playbooks')?a(1):{written_conversations:inventory,next:null};
  const hs=async (path,body,method)=>{if(method==='PATCH'){writes.push(path);return {id:'12',properties:body.properties}}return {id:'12',properties:{}}};
  const res=await syncWrittenMood(diio,hs,contacts,{write:true,now,delay:async()=>{}});
  assert.equal(res.blocked,1);assert.equal(res.missingDate,1);assert.equal(res.invalidIdentity,1);assert.deepEqual(writes,['companies/12']);
})
