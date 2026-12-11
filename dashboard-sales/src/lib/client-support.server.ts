import { readClientProgress } from './client-progress.server';
import { gateway, getCached, TTL_DEALS, type RawDeal } from './hubspot.server';

const inbox = 'soporte@adere.so';
const workDomains = new Set(['adere.so', 'adereso.ai']);
const historyDays = 90;
const searchLimit = 100;
const visibleLimit = 12;

export type SupportRecord = { kind: 'company' | 'deal'; id: string };
type EmailPage = { results: RawDeal[]; total: number; paging?: { next?: { after: string } } };
type AssociationPage = { results: { toObjectId: string | number }[]; paging?: { next?: { after: string } } };

function addresses(value: string | null | undefined) {
  return value?.toLowerCase().match(/[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}/g) ?? [];
}

function clientInbound({ properties }: RawDeal) {
  const incoming = properties['hs_email_direction'] === 'INCOMING_EMAIL';
  const sender = addresses(properties['hs_email_from_email'])[0];
  const recipients = [...addresses(properties['hs_email_to_email']), ...addresses(properties['hs_email_cc_email'])];
  return incoming && Boolean(sender && !workDomains.has(sender.split('@')[1] ?? '')) && recipients.includes(inbox);
}

function sopReferences(body: string) {
  return [...new Set(Array.from(
    body.matchAll(/https:\/\/postcenter\.atlassian\.net\/browse\/(SOP-\d+)\b/gi),
    match => match[1]?.toUpperCase(),
  ).filter((key): key is string => Boolean(key)))].slice(0, 10);
}

async function associatedOnlyWith(emailId: string, record: SupportRecord) {
  const object = record.kind === 'company' ? 'companies' : 'deals';
  if (!/^\d+$/.test(emailId)) throw new Error('Identificador de correo inesperado.');
  const links = await gateway<AssociationPage>(`/crm/v4/objects/emails/${emailId}/associations/${object}?limit=10`);
  const ids = new Set(links.results.map(link => String(link.toObjectId)));
  return !links.paging?.next && ids.size === 1 && ids.has(record.id);
}

export async function readClientSupport(record: SupportRecord) {
  const report = await readClientProgress();
  const inScope = record.kind === 'company'
    ? report.companies.some(company => company.id === record.id)
    : report.projects.some(project => project.id === record.id);
  if (!inScope) throw new Error('Registro fuera de Avance de clientes.');

  return getCached(`client-support/v1:${record.kind}:${record.id}`, TTL_DEALS, async () => {
    const start = new Date(Date.now() - historyDays * 86_400_000).toISOString();
    const filters = [
      { propertyName: `associations.${record.kind}`, operator: 'EQ', value: record.id },
      { propertyName: 'hs_email_direction', operator: 'EQ', value: 'INCOMING_EMAIL' },
      { propertyName: 'hs_timestamp', operator: 'GTE', value: start },
    ];
    const search = await gateway<EmailPage>('/crm/v3/objects/emails/search', {
      method: 'POST',
      body: JSON.stringify({
        properties: ['hs_timestamp', 'hs_email_subject', 'hs_email_direction', 'hs_email_from_email', 'hs_email_to_email', 'hs_email_cc_email'],
        limit: searchLimit,
        sorts: ['-hs_timestamp'],
        filterGroups: ['hs_email_to_email', 'hs_email_cc_email'].map(propertyName => ({
          filters: [...filters, { propertyName, operator: 'CONTAINS_TOKEN', value: inbox }],
        })),
      }),
    });

    const candidates = search.results.filter(clientInbound);
    const relevant: RawDeal[] = [];
    for (let offset = 0; offset < candidates.length && relevant.length <= visibleLimit; offset += 4) {
      const batch = candidates.slice(offset, offset + 4);
      const confirmed = await Promise.all(batch.map(email => associatedOnlyWith(email.id, record)));
      relevant.push(...batch.filter((_, index) => confirmed[index]));
    }

    const selected = relevant.slice(0, visibleLimit);
    const details = selected.length === 0 ? [] : (await gateway<{
      results: RawDeal[]; errors?: unknown[]; numErrors?: number; status?: string;
    }>('/crm/v3/objects/emails/batch/read', {
      method: 'POST',
      body: JSON.stringify({ properties: ['hs_email_text', 'hs_email_html'], inputs: selected.map(email => ({ id: email.id })) }),
    }).then(page => {
      if (page.errors?.length || page.numErrors || (page.status && page.status !== 'COMPLETE')) {
        throw new Error('No se pudieron verificar las referencias SOP.');
      }
      return page.results;
    }));
    const byId = new Map(details.map(email => [email.id, email.properties]));
    return {
      historyDays,
      limited: Boolean(search.paging?.next) || search.total > search.results.length || relevant.length > visibleLimit,
      entries: selected.map(email => {
        const p = byId.get(email.id);
        if (!p) throw new Error('Faltan correos de soporte en la lectura de HubSpot.');
        return {
          id: email.id,
          subject: email.properties['hs_email_subject']?.trim().slice(0, 180) || 'Correo sin asunto',
          receivedAt: email.properties['hs_timestamp'] ?? null,
          sops: sopReferences([p['hs_email_text'], p['hs_email_html']].filter(Boolean).join('\n')),
        };
      }),
    };
  });
}
