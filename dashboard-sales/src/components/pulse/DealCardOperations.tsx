import { ArrowUpRight, MessageCircle, ReceiptText } from 'lucide-react';
import { DealCardPortal } from './DealCardPortal';
import { DealCardSection } from './DealCardSection';
import type { DealCardBilling, DealPortalNotes, DealPortalStatus } from '@/lib/onboarding-deals';
import { projectBillingChip } from '@/lib/project-delivery';
import { dealContactEntries, type DealContactSummary } from '@/lib/warning-deals';
import './DealCardOperations.css';

const timezone = 'America/Coyhaique';
const date = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeZone: timezone });
const shortDate = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', timeZone: timezone });
const number = new Intl.NumberFormat('es-CL');

function amount(value: number, currency: string | null) {
  return currency && /^[A-Z]{3}$/.test(currency)
    ? new Intl.NumberFormat('es-CL', { style: 'currency', currency, currencyDisplay: 'code' }).format(value)
    : number.format(value);
}

export function dealCardFinanceAlerts(billing: DealCardBilling | null | undefined, fallback: string | null | undefined) {
  return (billing?.financeAlerts ?? fallback?.split(' · ') ?? []).filter(alert => alert !== 'Deal en warning');
}

export function DealCardOperations({
  billing, contact, portal, portalNotes, dealUrl, loadingBilling = false, loadingContact = false,
  fallbackFinanceAlert, financePromoted = false,
}: {
  billing: DealCardBilling | null | undefined;
  contact: DealContactSummary | undefined;
  portal: DealPortalStatus | undefined;
  portalNotes: DealPortalNotes | undefined;
  dealUrl: string;
  loadingBilling?: boolean;
  loadingContact?: boolean;
  financePromoted?: boolean;
  fallbackFinanceAlert?: string | null | undefined;
}) {
  const alerts = financePromoted ? [] : dealCardFinanceAlerts(billing, fallbackFinanceAlert);
  const finance = [
    { label: 'Setup / OTF', value: billing?.setup, status: billing?.setupBillingStatus },
    { label: 'MRR', value: billing?.mrr, status: billing?.mrrBillingStatus },
  ];
  const activity = contact ? dealContactEntries(contact) : [];
  const exchange = contact?.lastExchange;
  const native = contact?.lastContact;
  const outreach = contact?.lastOutreach;
  const lastContact = exchange ?? (native ? { at: native, source: 'HubSpot' } : null);
  const contactLabel = lastContact ? <>
    <time dateTime={lastContact.at} title={date.format(new Date(lastContact.at))}>{shortDate.format(new Date(lastContact.at))}</time>
    {' · '}{lastContact.source}
  </> : loadingContact ? 'Cargando…' : contact?.complete ? 'Sin contacto registrado' : 'Sin verificar';
  const next = contact?.nextActivity;
  const recentOutreach = outreach && outreach.at > (native ?? '') && outreach.at > (exchange?.at ?? '');
  const fiscal = portal?.fiscalReceived;
  const fiscalLabel = fiscal === true ? 'Datos fiscales recibidos' : fiscal === false ? 'Fiscales pendientes'
    : portal?.fiscalDetailsPresent ? 'Ficha fiscal cargada' : loadingBilling ? 'Cargando…'
      : portal ? 'Fiscales sin registro' : 'Fiscales sin verificar';
  const mrr = projectBillingChip(billing?.mrrBillingStatus ?? null);
  const mrrLabel = mrr.label === 'No comenzado' ? 'Sin iniciar' : mrr.label;
  const nextLabel = next ? <>Próxima actividad · <time dateTime={next} title={date.format(new Date(next))}>{shortDate.format(new Date(next))}</time></> : null;
  return <div className="deal-card-operations">
    <DealCardSection title="Facturación" icon={<ReceiptText size={16} />}
      shortcut={<span data-payment-tone={mrr.tone}>MRR · {billing ? mrrLabel : loadingBilling ? 'Consultando…' : 'Sin verificar'}</span>}
      hint={<>
        <span data-fiscal={fiscal === false ? 'pending' : undefined}>{fiscalLabel}</span>
        {alerts.length > 0 && <> · <span data-alert>{alerts.length} {alerts.length === 1 ? 'alerta de Finanzas' : 'alertas de Finanzas'}</span></>}
      </>}>
      <dl className="deal-card-fiscal-detail">
        <div><dt>Datos fiscales recibidos</dt><dd>{fiscal === true ? 'Sí' : fiscal === false ? 'No' : loadingBilling ? 'Cargando…' : portal ? 'Sin registro' : 'Sin verificar'}</dd></div>
        <div><dt>Ficha fiscal</dt><dd>{portal?.fiscalDetailsPresent
          ? <a href={dealUrl} target="_blank" rel="noreferrer" aria-label="Ver ficha fiscal del deal en HubSpot">
            Cargada en HubSpot <ArrowUpRight size={13} aria-hidden="true" />
          </a>
          : portal?.fiscalDetailsPresent === false ? 'Sin ficha cargada' : loadingBilling ? 'Cargando…' : 'Sin verificar'}</dd></div>
      </dl>
      <dl className="deal-card-billing">
        {finance.map(({ label, value, status }) => {
          const chip = projectBillingChip(status ?? null);
          return <div key={label}>
            <dt>{label}</dt>
            <dd>
              <span title={status ?? undefined} data-payment-tone={chip.tone}>{billing ? chip.label : 'Sin verificar'}</span>
              {value != null && <span className="deal-card-value">Monto del deal <strong>{amount(value, billing?.currency ?? null)}</strong></span>}
            </dd>
          </div>;
        })}
      </dl>
      {billing?.finance && <p className="deal-card-finance-control">Control de setup · <strong>{billing.finance}</strong></p>}
      {alerts.length > 0 && <div className="deal-card-finance-alerts">
        <span>Alertas de Finanzas</span>
        <ul className="development-tags" aria-label="Alertas de Finanzas">{alerts.map(alert => <li key={alert}>{alert}</li>)}</ul>
      </div>}
    </DealCardSection>
    <DealCardPortal status={portal} notes={portalNotes} loading={loadingContact} />
    <DealCardSection title="Contacto y actividad" icon={<MessageCircle size={16} />} shortcut={nextLabel ?? contactLabel}
      hint={next && lastContact ? <>Último contacto · {contactLabel}</>
        : recentOutreach ? <>Gestión saliente <time dateTime={outreach.at} title={date.format(new Date(outreach.at))}>{shortDate.format(new Date(outreach.at))}</time></> : undefined}>
      {activity.length > 0 ? <dl className="deal-card-activity">
        {activity.map(({ label, at, source }) => <div key={label}>
          <dt>{label}</dt><dd><time dateTime={at}>{date.format(new Date(at))}</time>{source && <> · {source}</>}</dd>
        </div>)}
      </dl> : <p>{loadingContact ? 'Consultando actividad de HubSpot…'
        : contact?.complete ? 'Sin contacto ni actividad registrados.' : 'Contacto sin verificar.'}</p>}
      {contact && !contact.complete && <p className="deal-card-activity-coverage">Historial de HubSpot parcial</p>}
    </DealCardSection>
  </div>;
}
