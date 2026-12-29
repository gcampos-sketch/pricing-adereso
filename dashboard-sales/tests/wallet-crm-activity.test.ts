import { expect, test } from 'bun:test';
import { walletActivityNote, walletOperationId, type StoredWalletEvent } from '../src/lib/wallet-crm-activity';
const open:StoredWalletEvent={share_id:'share-a',session_id:'session-a',sequence:0,kind:'open',scenario:null,created_at:'2026-12-29T12:00:00Z'};
const scenario:StoredWalletEvent={...open,kind:'scenario',sequence:1,scenario:{context:{existing:false,country:'CL',wallet:'recurrente',fee:10,conversations:2000,messagesPerConversation:4,quantities:{service:8000,marketing:1000,utility:200,authentication:50,minutes:500},amount:154,manual:false},meta:140,fee:14,estimated:154}};
test('event receipt identity is stable and distinct across links, sessions and sequences',()=>{
 const id=walletOperationId(open);
 expect(id).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-5[a-f0-9]{3}-a[a-f0-9]{3}-[a-f0-9]{12}$/);
 expect(walletOperationId({...open})).toBe(id);
 expect(new Set([id,walletOperationId(scenario),walletOperationId({...open,share_id:'share-b'}),walletOperationId({...open,session_id:'session-b'})]).size).toBe(4);
});
test('CRM note describes an anonymous visit or simulation, with observed inputs and no tokens',()=>{
 expect(walletActivityNote(open)).toContain('Visita al simulador');
 const note=walletActivityNote(scenario);
 for(const label of ['Simulación realizada','sesión anónima','CL','Recurrente','Service','Marketing','Utility','Authentication','Minutos WhatsApp Calls','Recarga estimada','no una factura'])expect(note).toContain(label);
 expect(note).not.toContain('session-a');
 expect(note).not.toContain('share-a');
 expect(()=>walletActivityNote({...scenario,scenario:{bad:'payload'}})).toThrow();
});
