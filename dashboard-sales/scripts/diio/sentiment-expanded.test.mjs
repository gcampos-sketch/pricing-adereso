import test from 'node:test'
import assert from 'node:assert/strict'
import {buildPortfolioIndex,matchPerson,matchVoice,latestRows,phone,syncExpandedMood,voiceIdentity,crmRead} from './sentiment-expanded.mjs'
const row=(cid,email,phone)=>({properties:{associatedcompanyid:cid,email,phone}})
const ix=buildPortfolioIndex(['10','20'],[row('10','one@example.com','+56912345678'),row('20','two@example.com','+56987654321'),row('20','other@example.com','+56911111111'),row('10','dupe@example.com','+56911111111'),row('20','dupe@example.com',null)])
const legacy=new Map()
test('exact CRM customer identity and phone, no names or suffixes',()=>{
  assert.equal(matchPerson({email:' ONE@example.com '},ix,legacy),'10')
  assert.equal(matchPerson({phone_number:'56912345678'},ix,legacy),'10')
  assert.equal(matchPerson({name:'one'},ix,legacy),null)
  assert.equal(phone('912345678'),null)
  assert.equal(matchPerson({email:'dupe@example.com'},ix,legacy),null)
  assert.equal(matchPerson({phone:'56911111111'},ix,legacy),null)
  assert.equal(matchPerson({email:'one@example.com',phone:'56987654321'},ix,legacy),null)
})
test('external speaking customers, no mixed companies or invited-only meetings',()=>{
  assert.equal(matchVoice({kind:'meetings',participants:[{role:'customer',speak_time:30,email:'one@example.com'}]},ix,legacy),'10')
  assert.equal(matchVoice({kind:'meetings',participants:[{role:'customer',speak_time:0,email:'one@example.com'}]},ix,legacy),null)
  assert.equal(matchVoice({kind:'phone_calls',attendees:{customers:[{email:'one@example.com'},{email:'two@example.com'}]}},ix,legacy),null)
})
test('latest across channels with ambiguous tie withheld',()=>{
  const rows=[{cid:'10',at:1,key:'written/a'},{cid:'10',at:2,key:'meetings/b'},{cid:'20',at:1,key:'written/c'},{cid:'20',at:1,key:'calls/d'}]
  assert.equal(latestRows(rows).get('10').key,'meetings/b')
  assert.equal(latestRows(rows).has('20'),false)
})

test('voice detail date can omit timezone only when same wall-clock and UUID; conflicts remain pending',()=>{
  const id='22222222-2222-4222-8222-222222222222',dateRaw='2026-11-21T00:00:00.000Z',v={id,dateRaw,at:Date.parse(dateRaw),dateKey:'scheduled_at'}
  assert.equal(voiceIdentity({id,scheduled_at:'2026-11-21T00:00:00'},v),null)
  assert.equal(voiceIdentity({id,scheduled_at:'2026-11-20T00:00:00'},v),'date')
  assert.equal(voiceIdentity({id,scheduled_at:'2026-11-20T00:00:00Z'},v),'date')
  assert.equal(voiceIdentity({id:'33333333-3333-4333-8333-333333333333',scheduled_at:dateRaw},v),'id')
})
test('CRM reads retry 429 with bounded backoff; unrelated errors are not retried',async()=>{
  const waits=[];let attempts=0
  const result=await crmRead(async()=>{if(++attempts<3)throw Error('HubSpot 429');return 'ok'},async ms=>waits.push(ms))
  assert.equal(result,'ok');assert.deepEqual(waits,[1500,3000])
  attempts=0
  await assert.rejects(crmRead(async()=>{attempts++;throw Error('HubSpot 401')},async()=>{}),/401/)
  assert.equal(attempts,1)
  attempts=0
  await assert.rejects(crmRead(async()=>{attempts++;throw Error('HubSpot 429')},async()=>{}),/429/)
  assert.equal(attempts,4)
})
test('90-day scan includes every supported channel and writes only native company enum on opt-in',async()=>{
  const now=Date.parse('2026-12-23T13:00:00Z'),w='11111111-1111-4111-8111-111111111111',m='22222222-2222-4222-8222-222222222222',c='33333333-3333-4333-8333-333333333333',tx1='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',tx2='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',tx3='cccccccc-cccc-4ccc-8ccc-cccccccccccc'
  const dates=['2026-10-01T00:00:00Z','2026-11-21T00:00:00Z','2026-12-20T00:00:00Z'],writes=[]
  const diio=async path=>{
    if(path.startsWith('/v1/written_conversations?'))return {next:null,written_conversations:[{id:w,last_message_sent_at:dates[0],contact:{phone_number:'56912345678'},analyzed_status:'finished',last_transcript_id:tx1}]}
    if(path.startsWith('/v1/meetings?'))return {next_cursor:null,meetings:[{id:m,scheduled_at:dates[1]}]}
    if(path.startsWith('/v1/phone_calls?'))return {next_cursor:null,phone_calls:[{id:c,occurred_at:dates[2]}]}
    if(path.endsWith(m))return {id:m,scheduled_at:dates[1].replace(/Z$/,''),analyzed_status:'finished',last_transcript_id:tx2,participants:[{role:'customer',speak_time:40,email:'two@example.com'}]}
    if(path.endsWith(c))return {id:c,occurred_at:dates[2],analyzed_status:'finished',last_transcript_id:tx3,attendees:{customers:[{email:'three@example.com'}]}}
    if(path.startsWith('/v1/transcript_playbooks?')){const tx=path.split('=')[1];return {status:'finished',transcript_id:tx,tracker_values:{sentiment:{type:'integer',value:tx===tx1?1:tx===tx2?2:3}}}}
    throw Error(path)
  }
  const hs=async(path,body,method)=>{
    if(path==='companies/search')return {total:3,results:['10','20','30'].map(id=>({id,properties:{lifecyclestage:'customer'}}))}
    if(path==='deals/search')return {total:0,results:[]}
    if(path==='contacts/search')return {total:3,results:[{id:'1',...row('10','one@example.com','+56912345678')},{id:'2',...row('20','two@example.com',null)},{id:'3',...row('30','three@example.com',null)}]}
    const id=path.split('/')[1].split('?')[0]
    if(method==='PATCH'){writes.push({id,...body});return {id,properties:body.properties}}
    return {id,properties:{},propertiesWithHistory:{}}
  }
  const dry=await syncExpandedMood(diio,hs,new Map(),{now,delay:async()=>{},clock:()=>now})
  assert.equal(dry.valid,3);assert.deepEqual(dry.sources,{written:1,meetings:1,phone_calls:1});assert.equal(writes.length,0)
  const live=await syncExpandedMood(diio,hs,new Map(),{now,write:true,delay:async()=>{},clock:()=>now})
  assert.equal(live.written,3)
  assert.deepEqual(writes.map(r=>[r.id,r.properties]),[['30',{diio_sentimiento_empresa:'feliz'}],['20',{diio_sentimiento_empresa:'neutro'}],['10',{diio_sentimiento_empresa:'enojado'}]])
})
