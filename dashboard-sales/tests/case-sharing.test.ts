import { expect, test } from 'bun:test';
import { createHash, randomUUID } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { simulatorScript, handleCaseSharingRequest } from '../src/lib/case-sharing.server';

const origin = process.env['HUB_PUBLIC_ORIGIN'] || process.env['RENDER_EXTERNAL_URL'] || 'https://hub.example';

test('public case serves only the disclosed simulator wrapper and its hashed script', async () => {
 const response = (await handleCaseSharingRequest(new Request(origin + '/casos/automotriz/')))!;
 const html = await response.text();
 const script = html.match(/<script>([\s\S]*?)<\/script>/)![1]!;
 expect(response.status).toBe(200);
 expect(html).toContain('registra aperturas');
 expect(html).not.toContain('/api/hub/casos/');
 expect(response.headers.get('referrer-policy')).toBe('no-referrer');
 expect(response.headers.get('content-security-policy')).toContain("'sha256-" + createHash('sha256').update(script).digest('base64') + "'");
});

test('private activity and deal lists require a Hub session', async () => {
 for (const path of ['/api/hub/casos/shares','/api/hub/casos/deals?q=ejemplo']) {
  const response = (await handleCaseSharingRequest(new Request(origin + path)))!;
  expect(response.status).toBe(401);
 }
 expect((await handleCaseSharingRequest(new Request(origin + '/api/hub/casos/events')))?.status).toBe(404);
});

test('public events reject other origins and extra fields instead of retaining client inputs', async () => {
 const url = origin + '/api/casos/automotriz/eventos';
 const body = JSON.stringify({ token:'a'.repeat(64), sessionId:randomUUID(), eventId:randomUUID(), kind:'scenario',
  snapshot:{ changes:['contacto'], rates:{contacto:90,agenda:50,asistencia:50,compra:30}, sales:10,revenue:50,email:'extra@example.com' } });
 for (const [from,status] of [['https://another.example',403],[origin,400]] as const) {
  const response = await handleCaseSharingRequest(new Request(url,{method:'POST',headers:{origin:from},body}));
  expect(response?.status).toBe(status);
 }
});

test('client and Hub share only calculator code, without private tools', async()=>{
 const model=await handleCaseSharingRequest(new Request(origin+'/casos/automotriz/model.js'));
 expect(await model?.text()).toBe(simulatorScript);
 expect(simulatorScript).not.toMatch(/localStorage|\/api\/hub|dealId|data-share/);
 const html=await (await handleCaseSharingRequest(new Request(origin+'/casos/automotriz/')))?.text();
 expect(html).toContain(simulatorScript);
 expect(()=>new Function(html!.split('<script>')[1]!.split('</script>')[0]!)).not.toThrow();
});

test('automotive baseline and contact sensitivity',()=>{
 const project=runInNewContext(simulatorScript+'\nsalesProjection');
 expect(project([15000,25000,5,80,50,50,30])).toEqual({steps:[15000,12000,6000,3000,900],values:[900,6,22500000,225,15000]});
 expect(project([15000,25000,5,0,50,50,30]).values).toEqual([0,0,0,1125,75000]);
});

test('each branch reconciles with its source across slider extremes',()=>{
 const {salesLosses,salesProjection}=runInNewContext(simulatorScript+'\n({salesLosses,salesProjection})');
 for(const rates of [[80,50,50,30],[0,50,100,90],[100,100,100,100],[17,33,53,79]]){
  const {steps}=salesProjection([15000,25000,5,...rates]);
  const losses=salesLosses(steps,rates);
  expect(losses.map((l:{label:string})=>l.label)).toEqual(['Sin contacto','No agendan','No asisten','No compran']);
  for(let i=0;i<4;i++){
   expect(losses[i].count+steps[i+1]).toBe(steps[i]);
   expect(losses[i].percent).toBe(100-rates[i]!);
  }
 }
});

test('sales deltas reward more revenue and fewer lost sales against the original scenario',()=>{
 const delta=runInNewContext(simulatorScript+'\nsalesDelta');
 expect(delta(22500000,26150000,false)).toEqual({tone:'good',label:'↑ 16,2 %'});
 expect(delta(225,79,true)).toEqual({tone:'good',label:'↓ 64,9 %'});
 expect(delta(225,300,true).tone).toBe('bad');
 expect(delta(100,0,false)).toEqual({tone:'bad',label:'↓ 100 %'});
 expect(delta(0,10,true)).toEqual({tone:'bad',label:'↑ 10'});
 expect(delta(0,0,true).label).toBe('');
});
