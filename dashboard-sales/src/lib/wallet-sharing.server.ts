import { createHash, randomBytes } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseAdmin } from '../integrations/supabase/client.server';
import { commercialDeal, calculatorCrm } from './calculator-crm.server';
import { RoiError } from './roi-sharing';
import { verifyHubIdentity } from './hub-auth.server';
import { readTicket } from './hub-gateway';
import { createWalletSharingGateway } from './wallet-sharing-gateway';
import type { WalletSharingService } from './wallet-sharing-gateway';
import { WalletError, walletLink } from './wallet-sharing';
import { createDealNote } from './notes.server';
import { walletActivityNote, walletOperationId, type StoredWalletEvent } from './wallet-crm-activity';

const db = supabaseAdmin as unknown as SupabaseClient;
const check = (error: unknown) => {
 if (!error) return;
 const code = typeof error === 'object' && 'code' in error ? error.code : undefined;
 throw new WalletError(503, code === 'PGRST202' || code === '42P01' ? 'wallet_not_configured' : 'wallet_storage_unavailable');
};
type ShareOwner = {id:string;user_id:string;deal_id:string};
const shareFields = 'id,user_id,deal_id';
const eventFields = 'share_id,session_id,sequence,kind,scenario,created_at';
const pageSize = 30;
async function syncEvent(share: ShareOwner, event: StoredWalletEvent) {
 if (share.id !== event.share_id) throw new Error('wallet_event_mismatch');
 // Existing receipt logic reconciles ambiguous POST outcomes without repeating them.
 return createDealNote(share.deal_id, walletActivityNote(event), share.user_id, walletOperationId(event), undefined, event.created_at);
}
async function ownerShare(userId:string, shareId:string): Promise<ShareOwner> {
 const {data,error}=await db.from('hub_wallet_shares').select(shareFields).eq('id',shareId).eq('user_id',userId).maybeSingle();
 check(error); if(!data) throw new WalletError(404,'link_unavailable');
 return data as ShareOwner;
}
async function activityPage(share:ShareOwner, offset:number) {
 const {data,error}=await db.from('hub_wallet_events').select(eventFields).eq('share_id',share.id)
  .order('created_at',{ascending:false}).order('session_id').order('sequence').range(offset,offset+pageSize);
 check(error);
 const events=(data??[]) as StoredWalletEvent[];
 const page=events.slice(0,pageSize);
 const ids=page.map(walletOperationId);
 const receipts = new Map<string,{status:string;note_id:string|null}>();
 if(ids.length){
  const result=await db.from('sales_note_receipts').select('operation_id,status,note_id').eq('user_id',share.user_id).eq('deal_id',share.deal_id).in('operation_id',ids);
  check(result.error);
  for(const row of result.data??[]) receipts.set(row.operation_id,row);
 }
 return {page,receipts,hasMore:events.length>pageSize};
}
const service: WalletSharingService = {
 async deals(query) { try { return await calculatorCrm.deals(query); } catch (e) { if(e instanceof RoiError)throw new WalletError(e.status,e.code);throw e; } },
 async contacts(id) { try { return await calculatorCrm.contacts(id); } catch (e) { if(e instanceof RoiError)throw new WalletError(e.status,e.code);throw e; } },
 async create(user, input, origin) {
  // Re-read exact CRM record; search results and client-supplied titles are not authority.
  const deal = await commercialDeal(input.dealId).catch(e=>{if(e instanceof RoiError)throw new WalletError(e.status,e.code);throw e;});
  const fingerprint = createHash('sha256').update(JSON.stringify({ dealId: input.dealId, context: input.context })).digest('hex');
  const { data, error } = await db.rpc('hub_create_wallet_share', { p_user_id: user.userId, p_request_id: input.requestId, p_payload_hash: fingerprint, p_deal_id: deal.id, p_deal_name: deal.name, p_token: randomBytes(32).toString('hex'), p_context: input.context });
  check(error);
  if (data?.error === 'conflict') throw new WalletError(409, 'request_conflict');
  if (data?.error === 'rate_limit') throw new WalletError(429, 'rate_limit');
  if (!data?.token) throw new WalletError(503, 'wallet_storage_unavailable');
  return { id: data.id, deal, url: walletLink(origin, data.token, input.context), expiresAt: data.expires_at };
 },
 async list(user) {
  const { data, error } = await db.rpc('hub_wallet_share_activity', { p_user_id: user.userId }); check(error);
  return data ?? [];
 },
 async crmStatus(user, shareId, offset) {
  const share=await ownerShare(user.userId,shareId);
  const {page,receipts,hasMore}=await activityPage(share,offset);
  return {events:page.map(event=>({kind:event.kind,at:event.created_at,status:receipts.get(walletOperationId(event))?.status??'pending'})),hasMore};
 },
 async crmSync(user, shareId, offset) {
  const share=await ownerShare(user.userId,shareId);
  const {page,receipts}=await activityPage(share,offset);
  // Bound the work per private request and retain the durable event for retry.
  const pending=page.filter(event=>receipts.get(walletOperationId(event))?.status!=='confirmed').slice(0,5);
  let confirmed=0;
  for(const event of pending) { try { if((await syncEvent(share,event)).ok) confirmed++; } catch { /* still pending */ } }
  return {attempted:pending.length,confirmed};
 },
 async event(input) {
  const { data, error } = await db.rpc('hub_record_wallet_event', { p_token: input.token, p_session_id: input.sessionId, p_sequence: input.sequence, p_kind: input.kind, p_scenario: input.scenario });
  check(error);
  if (data === 'rate_limit') throw new WalletError(429, 'rate_limit');
  if (data !== 'recorded' && data !== 'duplicate') throw new WalletError(404, 'link_unavailable');
  // Only after the append-only RPC has accepted the event. Resolve its deal and
  // payload from private storage, including for retries with a different payload.
  // A CRM outage must not discard calculator activity or expose CRM status publicly.
  try {
   const target=await db.from('hub_wallet_shares').select(shareFields).eq('token',input.token).maybeSingle();
   if(target.error||!target.data) return;
   const share=target.data as ShareOwner;
   const result=await db.from('hub_wallet_events').select(eventFields).eq('share_id',share.id).eq('session_id',input.sessionId).eq('sequence',input.sequence).maybeSingle();
   if(result.error||!result.data) return;
   await syncEvent(share,result.data as StoredWalletEvent);
  } catch { /* Durable event remains available for authenticated reconciliation. */ }
 },
};
export const handleWalletSharingRequest = createWalletSharingGateway({
 authenticate: async request => { const ticket = readTicket(request); return ticket ? verifyHubIdentity(ticket.accessToken, ticket.trustToken) : null; },
 service,
 origin: process.env['HUB_PUBLIC_ORIGIN'] || process.env['RENDER_EXTERNAL_URL'],
});
