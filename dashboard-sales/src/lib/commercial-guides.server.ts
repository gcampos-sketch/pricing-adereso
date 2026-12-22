import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseAdmin } from '../integrations/supabase/client.server';
import { verifyHubIdentity } from './hub-auth.server';
import { AcademySyncError, digest } from './academy-fetch.server';
import { notionSourceConfigured, notionSourceToken, refreshNotionSourceToken } from './academy-notion-oauth.server';
import { fetchCommercialGuide } from './commercial-guides-fetch.server';
import { createCommercialGuidesGateway } from './commercial-guides-gateway';
import { COMMERCIAL_GUIDES, INDEPENDENT_GUIDES } from './commercial-guides';
import type { CommercialGuide, GuideDocument, GuideSnapshot } from './commercial-guides';
import { readTicket } from './hub-gateway';
import { createWikiMediaGateway, wikiMediaIn } from './wiki-video.server';

const db = supabaseAdmin as unknown as SupabaseClient;

async function readWikiDocuments(version: string): Promise<GuideDocument[]> {
  const result = await db.from('academy_source_versions').select('wiki:payload->wiki')
    .eq('source', 'notion').eq('version', version).single();
  if (result.error || !Array.isArray(result.data?.wiki) || !result.data.wiki.length) throw new Error('guide_unavailable');
  return result.data.wiki as unknown as GuideDocument[];
}
export async function readCommercialGuide(guide: CommercialGuide, knownVersion?: string) {
  // Academy and the Wiki share one read, lease and publication of the same Notion tree.
  const source = guide === 'wiki' ? 'notion' : guide;
  const state = await db.from('academy_source_state').select('version,checked_at,published_at,error_code,pending').eq('source', source).single();
  if (state.error || !state.data?.version) throw new Error('guide_unavailable');
  const version = state.data.version;
  const metadata = { schema: 'commercial-guide/v1', guide, title: COMMERCIAL_GUIDES[guide].title, version,
    checkedAt: state.data.checked_at, publishedAt: state.data.published_at,
    pending: state.data.pending, error: Boolean(state.data.error_code) };
  if (guide === 'wiki') {
    if (knownVersion === version) return metadata;
    const documents = await readWikiDocuments(version);
    return { ...metadata, snapshot: { schema: 'academy-sources/v1', source: guide, documents } };
  }
  const result = await db.from('academy_source_versions').select('payload').eq('source', source).eq('version', version).single();
  if (result.error) throw new Error('guide_unavailable');
  return { ...metadata, snapshot: result.data.payload as GuideSnapshot };
}
export async function runCommercialGuidesSync() {
  const results = [];
  for (const source of INDEPENDENT_GUIDES) {
    if (!await notionSourceConfigured()) { results.push({ source, status: 'not_configured' }); continue; }
    const claim = await db.rpc('academy_claim_sync', { p_source: source });
    if (claim.error) throw new Error('guide_storage_unavailable');
    if (!claim.data) { results.push({ source, status: 'not_due_or_busy' }); continue; }
    let snapshot: GuideSnapshot;
    try {
      try { snapshot = await fetchCommercialGuide(source, await notionSourceToken()); }
      catch (error) {
        if (!(error instanceof AcademySyncError) || error.code !== 'source_http_401') throw error;
        snapshot = await fetchCommercialGuide(source, await refreshNotionSourceToken());
      }
    } catch (error) {
      const result = await db.rpc('academy_finish_sync', { p_source: source, p_lease: claim.data.lease, p_version: null, p_payload: null,
        p_error: error instanceof AcademySyncError ? error.code : 'source_read_failed' });
      if (result.error || !result.data) throw new Error('guide_storage_unavailable');
      results.push({ source, status: 'failed_last_version_preserved' }); continue;
    }
    const version = digest(JSON.stringify(snapshot.documents.map(d => [d.id, d.hash, d.sourceEditedAt])));
    const result = await db.rpc('academy_finish_sync', { p_source: source, p_lease: claim.data.lease, p_version: version, p_payload: snapshot, p_error: null });
    if (result.error || !result.data) throw new Error('guide_publish_failed');
    results.push({ source, status: claim.data.version === version ? 'unchanged' : 'published', documents: snapshot.documents.length });
  }
  return results;
}
const handleContent = createCommercialGuidesGateway({ verify: verifyHubIdentity, read: readCommercialGuide });
const wikiMediaDeps = {
  verify: verifyHubIdentity,
  readTicket,
  notionToken: notionSourceToken,
  async allowed(id: string, kind: 'video' | 'image') {
    const state = await db.from('academy_source_state').select('version').eq('source', 'notion').single();
    if (state.error || !state.data?.version) throw new Error('guide_unavailable');
    return wikiMediaIn(await readWikiDocuments(state.data.version), id, kind);
  },
};
const handleWikiVideo = createWikiMediaGateway({ ...wikiMediaDeps, kind: 'video' });
const handleWikiImage = createWikiMediaGateway({ ...wikiMediaDeps, kind: 'image' });
export async function handleCommercialGuidesRequest(request: Request) {
  return await handleContent(request) ?? await handleWikiVideo(request) ?? handleWikiImage(request);
}
