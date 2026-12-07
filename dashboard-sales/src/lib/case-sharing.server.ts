import { createHash, randomBytes } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { supabaseAdmin } from '../integrations/supabase/client.server';
import { calculatorCrm, commercialDeal } from './calculator-crm.server';
import { readTicket } from './hub-gateway';
import { verifyHubIdentity } from './hub-auth.server';
import { RoiError } from './roi-sharing';

const simulator = 'https://simulador-inmobiliario-adereso.adereso-3974.chatgpt.site';
const caseKey = 'automotriz';
const db = supabaseAdmin as unknown as SupabaseClient;
const rate = z.number().int().min(0).max(100);
const snapshot = z.object({
 changes: z.array(z.enum(['leads','ticket','cpl','contacto','agenda','asistencia','compra','reset'])).min(1).max(8),
 rates: z.object({ contacto: rate, agenda: rate, asistencia: rate, compra: rate }).strict(),
 sales: z.number().int().min(0).max(1e7),
 revenue: z.number().int().min(0).max(1e15),
}).strict();
const token = z.string().regex(/^[a-f0-9]{64}$/);
const eventHeader = { token, sessionId: z.string().uuid(), eventId: z.string().uuid() };
const eventInput = z.discriminatedUnion('kind', [
 z.object({ ...eventHeader, kind: z.literal('open'), snapshot: z.null() }).strict(),
 z.object({ ...eventHeader, kind: z.literal('scenario'), snapshot }).strict(),
]);
const shareInput = z.object({
 requestId: z.string().uuid(), caseKey: z.literal(caseKey), dealId: z.string().regex(/^\d{1,20}$/),
}).strict();
const feedbackInput = z.object({
 requestId: z.string().uuid(),
 body: z.string().trim().min(1).max(1000),
}).strict();
const feedbackFields = 'id,body,created_at,review_state';

const publicScript = `
(() => {
 const token=location.hash.slice(1);
 if(!/^[a-f0-9]{64}$/.test(token)) return;
 const frame=document.querySelector('iframe');
 let sessionId=crypto.randomUUID();
 try {
  const key='case-session:'+token;
  sessionId=sessionStorage.getItem(key)||sessionId;
  sessionStorage.setItem(key,sessionId);
 } catch {}
 const openId=crypto.randomUUID();
 let opened;
 async function record(kind,snapshot,eventId=crypto.randomUUID()) {
  try {
   const response=await fetch('/api/casos/automotriz/eventos',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',keepalive:true,body:JSON.stringify({token,sessionId,eventId,kind,snapshot})});
   return response.ok;
  } catch { return false; }
 }
 const open=()=>opened??=record('open',null,openId).then(success=>{if(!success)opened=undefined;return success;});
 let ready=false;
 function activate(){
  if(!ready||document.visibilityState!=='visible')return;
  open();
  frame.contentWindow?.postMessage({type:'adereso:case-activity-ready/v1'},'${simulator}');
 }
 frame.addEventListener('load',()=>{ready=true;activate();});
 document.addEventListener('visibilitychange',activate);
 addEventListener('message',async event=>{
  if(event.origin!=='${simulator}'||event.source!==frame.contentWindow||document.visibilityState!=='visible')return;
  if(event.data?.type==='adereso:case-child-ready/v1'){ready=true;activate();return;}
  if(event.data?.type==='adereso:case-scenario/v1' && await open()) record('scenario',event.data.snapshot);
 });
 frame.src='${simulator}/';
})();
`;
const scriptHash = createHash('sha256').update(publicScript).digest('base64');
const publicDocument = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Simulador automotriz · Adereso</title><style>body{margin:0;background:#0e0f12;color:#d4d4d8;font:14px/1.4 system-ui;min-height:100dvh;display:grid;grid-template-rows:auto 1fr}p{margin:0;padding:.7rem 1rem;border-bottom:1px solid #303136}iframe{display:block;width:100%;height:100%;border:0;min-height:75dvh}</style></head><body><p>Este enlace registra aperturas y los resultados de los escenarios que simules. Adereso puede ver esa actividad asociada al negocio.</p><iframe title="Simulador automotriz" referrerpolicy="no-referrer"></iframe><script>${publicScript}</script></body></html>`;

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
async function input(request: Request, maxBytes = 4096) {
 const stream = request.body?.getReader();
 if (!stream) throw new RoiError(400, 'invalid_input');
 const decoder = new TextDecoder();
 let size = 0, raw = '';
 while (true) {
  const item = await stream.read();
  if (item.done) break;
  size += item.value.byteLength;
  if (size > maxBytes) { await stream.cancel(); throw new RoiError(413, 'invalid_input'); }
  raw += decoder.decode(item.value, { stream: true });
 }
 try { return JSON.parse(raw + decoder.decode()); } catch { throw new RoiError(400, 'invalid_input'); }
}
function check(error: unknown) { if (error) throw new RoiError(503, 'case_storage_unavailable'); }

export async function handleCaseSharingRequest(request: Request): Promise<Response | null> {
 const url = new URL(request.url);
 if (url.pathname === '/casos/automotriz/') {
  if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error:'method_not_allowed' },405);
  return new Response(request.method === 'HEAD' ? null : publicDocument, { headers: {
   'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store', 'Referrer-Policy':'no-referrer',
   'Content-Security-Policy':`default-src 'none'; script-src 'sha256-${scriptHash}'; style-src 'unsafe-inline'; frame-src ${simulator}; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'`,
   'X-Content-Type-Options':'nosniff',
  } });
 }
 const publicEvent = url.pathname === '/api/casos/automotriz/eventos';
 if (!publicEvent && !url.pathname.startsWith('/api/hub/casos/')) return null;
 const route = publicEvent ? 'events' : url.pathname.slice('/api/hub/casos/'.length);
 const methods = { deals:'GET', shares:'GET', create:'POST', events:'POST', comments:'GET', comment:'POST' } as const;
 if (!Object.hasOwn(methods,route) || (!publicEvent && route === 'events')) return json({ error:'not_found' },404);
 if (request.method !== methods[route as keyof typeof methods]) return json({ error:'method_not_allowed' },405);
 const origin = process.env['HUB_PUBLIC_ORIGIN'] || process.env['RENDER_EXTERNAL_URL'] || url.origin;
 if (request.method === 'POST' && request.headers.get('origin') !== origin) return json({ error:'origin_not_allowed' },403);
 try {
  if (publicEvent) {
   const parsed = eventInput.safeParse(await input(request));
   if (!parsed.success) throw new RoiError(400,'invalid_input');
   const event = parsed.data;
   const {data,error} = await db.rpc('hub_record_case_event', {
    p_token:event.token,p_case:caseKey,p_session:event.sessionId,p_event:event.eventId,p_kind:event.kind,p_snapshot:event.snapshot,
   });
   check(error);
   if (data === 'rate_limit') throw new RoiError(429,'rate_limit');
   if (data !== 'recorded' && data !== 'duplicate') throw new RoiError(404,'link_unavailable');
   return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
  }
  const ticket = readTicket(request);
  const user = ticket ? await verifyHubIdentity(ticket.accessToken,ticket.trustToken) : null;
  if (!user || user.expiresAt <= Date.now()) return json({error:'authentication_required'},401);
  if (route === 'comments') {
   const {data,error} = await db.from('hub_case_feedback').select(feedbackFields)
    .eq('user_id',user.userId).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(20);
   check(error);
   return json({comments:data ?? []});
  }
  if (route === 'comment') {
   const parsed = feedbackInput.safeParse(await input(request,8192));
   if (!parsed.success) throw new RoiError(400,'invalid_input');
   const {requestId,body} = parsed.data;
   const table = db.from('hub_case_feedback');
   const inserted = await table.insert({id:requestId,user_id:user.userId,body})
    .select(feedbackFields).single();
   if (inserted.error?.code === '23505') {
    const prior = await table.select(feedbackFields).eq('user_id',user.userId).eq('id',requestId).maybeSingle();
    check(prior.error);
    if (!prior.data || prior.data.body !== body) throw new RoiError(409,'comment_conflict');
    return json({comment:prior.data});
   }
   check(inserted.error);
   return json({comment:inserted.data},201);
  }
  if (route === 'deals') {
   const query = (url.searchParams.get('q') ?? '').trim();
   if (query.length < 2 || query.length > 100) throw new RoiError(400,'invalid_input');
   return json({deals:await calculatorCrm.deals(query)});
  }
  if (route === 'shares') {
   const {data,error} = await db.rpc('hub_case_activity',{p_user:user.userId});
   check(error);
   return json({shares:data ?? []});
  }
  const parsed = shareInput.safeParse(await input(request));
  if (!parsed.success) throw new RoiError(400,'invalid_input');
  const deal = await commercialDeal(parsed.data.dealId);
  const {data,error} = await db.rpc('hub_create_case_share', {
   p_user:user.userId,p_request:parsed.data.requestId,p_case:parsed.data.caseKey,p_deal:deal.id,p_name:deal.name,p_token:randomBytes(32).toString('hex'),
  });
  check(error);
  if (data?.error === 'request_conflict') throw new RoiError(409,'request_conflict');
  if (data?.error === 'rate_limit') throw new RoiError(429,'rate_limit');
  if (!token.safeParse(data?.token).success) throw new RoiError(503,'case_storage_unavailable');
  const link = new URL('/casos/automotriz/',origin);
  link.hash = data.token;
  return json({url:link.href,expiresAt:data.expiresAt});
 } catch (error) {
  return json({error:error instanceof RoiError ? error.code : 'case_unavailable'},error instanceof RoiError ? error.status : 503);
 }
}
