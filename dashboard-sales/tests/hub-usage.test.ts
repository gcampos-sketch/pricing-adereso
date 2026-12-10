import { describe, expect, test } from 'bun:test';
import { createHubUsageGateway, parseHubUsageEvent } from '../src/lib/hub-usage-gateway';
import { createHubGateway } from '../src/lib/hub-gateway';

const origin='https://hub.example';
const event={id:'2959d596-b3d0-4d54-82df-349f4f78bb52',kind:'practice_complete',target:'decision',source:'academy'};
function request(path:string, method='GET', payload?:unknown, cookie=true, from=origin) {
  return new Request(origin+path,{method,headers:{
    ...(cookie?{cookie:'adereso_hub_session='+encodeURIComponent(JSON.stringify({accessToken:'test'}))}:{}),
    origin:from,'content-type':'application/json',
  },...(payload?{body:JSON.stringify(payload)}:{})});
}
function fixture(email:string,oauthClientId?:string) {
  const records:unknown[]=[]; let reads=0;
  const verify=async()=>({userId:'verified-user',email,expiresAt:Date.now()+10000,oauthClientId});
  const api=createHubUsageGateway({verify,publicOrigin:origin,
    record:async(user,value)=>{records.push([user,value]);},
    summarize:async()=>{reads++;return {since:'2026-12-10',availableSince:'2026-12-10',truncated:false,rows:[]};},
  });
  const html=createHubGateway({verify,read:async()=>new Uint8Array()});
  return {api,html,records,reads:()=>reads};
}
describe('private Hub usage',()=>{
  test('only Gonza and JC can load UI or request summaries', async()=>{
    for(const email of ['gcampos@adere.so','jcrodriguez@adere.so','someone@adere.so','jcrodriguez@adere.so.example']){
      const f=fixture(email),allowed=email==='gcampos@adere.so'||email==='jcrodriguez@adere.so';
      const [cap,data,page]=await Promise.all([f.api(request('/api/hub/usage/capability')),f.api(request('/api/hub/usage?days=7')),f.html(request('/hub-content/hub-usage.html'))]);
      expect((await cap?.json()).canRead).toBe(allowed);
      expect(data?.status).toBe(allowed?200:403);expect(page?.status).toBe(allowed?200:403);
      expect(f.reads()).toBe(allowed?1:0);
    }
  });
  test('blocks absent sessions, delegated OAuth and foreign origins', async()=>{
    const f=fixture('gcampos@adere.so'),delegated=fixture('jcrodriguez@adere.so','delegated');
    expect((await f.api(request('/api/hub/usage','GET',undefined,false)))?.status).toBe(401);
    expect((await delegated.api(request('/api/hub/usage')))?.status).toBe(401);
    expect((await delegated.html(request('/hub-content/hub-usage.html')))?.status).toBe(403);
    expect((await f.api(request('/api/hub/usage','POST',event,true,'https://elsewhere.example')))?.status).toBe(403);
  });
  test('accepts only structural, allowlisted actions and uses verified identity', async()=>{
    const f=fixture('sales@adere.so');
    expect((await f.api(request('/api/hub/usage','POST',event)))?.status).toBe(204);
    expect(f.records).toEqual([['verified-user',event]]);
    expect(parseHubUsageEvent({...event,userId:'someone-else'})).toBeNull();
    expect(parseHubUsageEvent({...event,target:'client-private-name'})).toBeNull();
    expect(parseHubUsageEvent({...event,source:'hub'})).toBeNull();
    expect(parseHubUsageEvent({...event,kind:'practice_view'})).toBeNull();
    expect((await f.api(request('/api/hub/usage','POST',{...event,target:'x'.repeat(1500)})))?.status).toBe(413);
  });
});
