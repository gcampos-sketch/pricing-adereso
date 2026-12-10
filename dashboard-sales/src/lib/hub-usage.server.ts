import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseAdmin } from '../integrations/supabase/client.server';
import { verifyHubIdentity } from './hub-auth.server';
import { createHubUsageGateway, type HubUsageSummary } from './hub-usage-gateway';

const db = supabaseAdmin as unknown as SupabaseClient;
const capacity = 2000;
export const handleHubUsageRequest = createHubUsageGateway({
  verify: verifyHubIdentity,
  publicOrigin: process.env['RENDER_EXTERNAL_URL'],
  record: async (user, event) => {
    const { error } = await db.from('hub_usage_events').upsert({
      id: event.id, user_id: user, kind: event.kind, target: event.target, source: event.source,
    }, { onConflict: 'user_id,id', ignoreDuplicates: true });
    if (error) throw Error('usage_storage_unavailable');
  },
  summarize: async (days) => {
    const [result, coverage] = await Promise.all([
      db.rpc('hub_usage_rollup',{ p_days: days }).range(0,capacity),
      db.from('hub_usage_configuration').select('started_at').eq('singleton',true).single(),
    ]);
    const { data, error } = result;
    if (error || coverage.error || !Array.isArray(data)) throw Error('usage_storage_unavailable');
    return { since: new Date(Date.now()-days*86400000).toISOString(),
      availableSince: coverage.data.started_at,
      truncated: data.length>capacity, rows: data.slice(0,capacity) as HubUsageSummary['rows'] };
  },
});
