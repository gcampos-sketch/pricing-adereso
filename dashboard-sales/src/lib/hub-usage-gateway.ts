import { canReadHubUsage } from './hub-usage-access';
import { readTicket } from './hub-gateway';
import { REPORT_VIEWS } from './report-navigation';

export const USAGE_WINDOWS = [7, 30, 90] as const;
export const USAGE_TARGETS = {
  hub_view: ['home','playbook','academy','dashboard','argumentos','operativa','wiki','pricing','brochure','demos','descuentos','casos','progpartners'],
  playbook_view: ['complete','objections','practice','good-seller'],
  academy_view: ['home','games','products','progress'],
  dashboard_view: REPORT_VIEWS,
  practice_reveal: ['discovery','antes-de-la-demo','objeciones','alcance','decision'],
  practice_complete: ['discovery','antes-de-la-demo','objeciones','alcance','decision'],
} as const;
type Kind = keyof typeof USAGE_TARGETS;
export type HubUsageEvent = { id: string; kind: Kind; target: string; source: 'playbook' | 'academy' | 'hub' | 'dashboard' };
type Identity = { userId: string; email: string; expiresAt: number; oauthClientId?: string | undefined };
export type HubUsageSummary = { since: string; availableSince: string | null; truncated: boolean; rows: { user_id: string; commercial: string; kind: Kind; target: string; source: string; count: number }[] };
type Dependencies = {
  verify: (accessToken: string, trustToken?: string) => Promise<Identity | null>;
  record: (user: string, event: HubUsageEvent) => Promise<void>;
  summarize: (days: number) => Promise<HubUsageSummary>;
  isEnabled?: () => boolean;
  publicOrigin?: string | undefined;
  now?: () => number;
};
const sources = new Set(['playbook', 'academy', 'hub', 'dashboard']);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const response = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control':'private, no-store', Vary: 'Cookie' } });

export function parseHubUsageEvent(input: unknown): HubUsageEvent | null {
  if (!input || typeof input !== 'object') return null;
  const e = input as Partial<HubUsageEvent>;
  if (Object.keys(input).length !== 4 || typeof e.id !== 'string' || !uuid.test(e.id) ||
      !e.kind || !Object.hasOwn(USAGE_TARGETS, e.kind) || !e.source || !sources.has(e.source) ||
      typeof e.target !== 'string' || !(USAGE_TARGETS[e.kind] as readonly string[]).includes(e.target)) return null;
  if ((e.kind === 'hub_view' && e.source !== 'hub') ||
      (e.kind === 'playbook_view' && e.source !== 'playbook') ||
      (e.kind === 'academy_view' && e.source !== 'academy') ||
      (e.kind === 'dashboard_view' && e.source !== 'dashboard') ||
      (e.kind.startsWith('practice_') && e.source !== 'playbook' && e.source !== 'academy')) return null;
  return { id: e.id, kind: e.kind, target: e.target, source: e.source };
}

export function createHubUsageGateway(deps: Dependencies) {
  return async (request: Request) => {
    const url = new URL(request.url);
    const main = url.pathname === '/api/hub/usage';
    const capability = url.pathname === '/api/hub/usage/capability';
    if (!main && !capability) return null;
    if ((capability && request.method !== 'GET') || (main && !['GET','POST'].includes(request.method))) return response({error:'method_not_allowed'},405);
    if (request.method === 'POST' && request.headers.get('origin') !== (deps.publicOrigin ?? url.origin)) return response({error:'origin_not_allowed'},403);
    const ticket = readTicket(request);
    const user = ticket && await deps.verify(ticket.accessToken, ticket.trustToken);
    if (!user || user.oauthClientId || user.expiresAt <= (deps.now ?? Date.now)()) return response({error:'authentication_required'},401);
    const enabled = deps.isEnabled?.() ?? true;
    const allowed = canReadHubUsage(user.email,user.oauthClientId);
    if (capability) return response({canRead: enabled && allowed});
    if (request.method === 'GET' && !allowed) return response({error:'forbidden'},403);
    if (!enabled) return response({error:'usage_unavailable'},503);
    try {
      if (request.method === 'GET') {
        const raw = url.searchParams.get('days') ?? '30';
        if (!['7','30','90'].includes(raw)) return response({error:'invalid_window'},400);
        return response(await deps.summarize(Number(raw)));
      }
      if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return response({error:'invalid_content_type'},415);
      const length = Number(request.headers.get('content-length') ?? 0);
      if (length > 1024) return response({error:'event_too_large'},413);
      const reader = request.body?.getReader();
      if (!reader) return response({error:'invalid_event'},400);
      let bytes = 0, raw = ''; const decoder = new TextDecoder();
      while (true) {
        const part = await reader.read(); if (part.done) break;
        bytes += part.value.byteLength;
        if (bytes > 1024) { await reader.cancel(); return response({error:'event_too_large'},413); }
        raw += decoder.decode(part.value,{stream:true});
      }
      raw += decoder.decode();
      let input: unknown; try { input = JSON.parse(raw); } catch { return response({error:'invalid_event'},400); }
      const event = parseHubUsageEvent(input);
      if (!event) return response({error:'invalid_event'},400);
      await deps.record(user.userId,event);
      return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
    } catch { return response({error:'usage_unavailable'},503); }
  };
}
