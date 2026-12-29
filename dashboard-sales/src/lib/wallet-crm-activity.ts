import { createHash } from 'node:crypto';
import { walletScenario } from './wallet-sharing';

export type StoredWalletEvent = { share_id: string; session_id: string; sequence: number; kind: 'open' | 'scenario'; scenario: unknown; created_at: string };

// Stable identifier for the existing note-receipt reconciliation mechanism.
// Never use a public token or a client-supplied CRM identity as a receipt key.
export function walletOperationId(event: Pick<StoredWalletEvent,'share_id'|'session_id'|'sequence'>) {
 const h = createHash('sha256').update(JSON.stringify(['wallet-event/v1',event.share_id,event.session_id,event.sequence])).digest('hex');
 return h.slice(0,8)+'-'+h.slice(8,12)+'-5'+h.slice(13,16)+'-a'+h.slice(17,20)+'-'+h.slice(20,32);
}
const fmt = (n: number | null) => n === null ? 'Por confirmar' : n.toLocaleString('es-CL',{maximumFractionDigits:2});
export function walletActivityNote(event: StoredWalletEvent): string {
 const date = new Date(event.created_at);
 if (!Number.isFinite(date.getTime())) throw new Error('invalid_wallet_event_date');
 const when = date.toISOString();
 const marker = 'Actividad del enlace compartido (sesión anónima; no identifica a una persona).';
 if (event.kind === 'open' && event.sequence === 0 && event.scenario === null) return [
  '**Billetera Meta · Visita al simulador**', marker, 'Fecha del evento: '+when,
 ].join('\n\n');
 if (event.kind !== 'scenario' || event.sequence < 1) throw new Error('invalid_wallet_event');
 const {context:c,meta,fee,estimated} = walletScenario.parse(event.scenario);
 const q=c.quantities;
 return [
  '**Billetera Meta · Simulación realizada**', marker, 'Fecha del evento: '+when,
  'País: '+c.country+' · Billetera: '+(c.wallet==='recurrente'?'Recurrente':'Spot'),
  'Conversaciones al mes: '+fmt(c.conversations)+' · Mensajes por conversación: '+fmt(c.messagesPerConversation),
  'Service: '+fmt(q.service)+' · Marketing: '+fmt(q.marketing)+' · Utility: '+fmt(q.utility)+' · Authentication: '+fmt(q.authentication)+' · Minutos WhatsApp Calls: '+fmt(q.minutes),
  'Consumo Meta (USD): '+fmt(meta)+' · Fee Adereso (USD): '+fmt(fee)+' · Recarga estimada (USD): '+fmt(estimated)+' · Recarga elegida (USD): '+fmt(c.amount)+(c.manual?' (manual)':''),
  'Valores observados en la calculadora, no una factura, pago ni recarga real.',
 ].join('\n\n');
}
