import { MessageCircle, ReceiptText } from 'lucide-react';
import { DealCardPortal } from './DealCardPortal';
import type { DealCardBilling, DealPortalNotes, DealPortalStatus } from '@/lib/onboarding-deals';
import { projectBillingChip } from '@/lib/project-delivery';
import { dealContactEntries, type DealContactSummary } from '@/lib/warning-deals';
import './DealCardOperations.css';

const date = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeZone: 'America/Coyhaique' });
const number = new Intl.NumberFormat('es-CL');

function amount(value: number, currency: string | null) {
  return currency && /^[A-Z]{3}$/.test(currency)
    ? new Intl.NumberFormat('es-CL', { style: 'currency', currency, currencyDisplay: 'code' }).format(value)
    : number.format(value);
}

export function dealCardFinanceAlerts(billing: DealCardBilling | null | undefined, fallback: string | null | undefined) {
  return (billing?.financeAlerts ?? fallback?.split(' · ') ?? []).filter(alert => alert !== 'Deal en warning');
}

export function DealCardOperations({ billing, contact, portal, portalNotes, loadingContact = false, fallbackFinanceAlert, financePromoted = false }: {
  billing: DealCardBilling | null | undefined;
  contact: DealContactSummary | undefined;
  portal: DealPortalStatus | undefined;
  portalNotes: DealPortalNotes | undefined;
  loadingContact?: boolean;
  financePromoted?: boolean;
  fallbackFinanceAlert?: string | null | undefined;
}) {
  const alerts = financePromoted ? [] : dealCardFinanceAlerts(billing, fallbackFinanceAlert);
  const finance = [
    { label: 'Facturación Setup / OTF', value: billing?.setup, status: billing?.setupBillingStatus },
    { label: 'Facturación MRR', value: billing?.mrr, status: billing?.mrrBillingStatus },
  ];
  const activity = contact ? dealContactEntries(contact) : [];
  const primary = activity.filter(entry => ['Último contacto confirmado', 'Contacto registrado en HubSpot', 'Próxima actividad'].includes(entry.label));
  const secondary = activity.filter(entry => !primary.includes(entry));
  const lastContact = [contact?.lastExchange?.at ?? '', contact?.lastContact ?? ''].sort().at(-1) ?? '';
  const fiscal = portal?.fiscalReceived;
  const fiscalLabel = fiscal === true ? 'Recibidos' : fiscal === false ? 'Pendientes' : portal ? 'Sin registro' : 'Sin verificar';
  return <div className="deal-card-operations">
    <section>
      <h4><ReceiptText size={16} aria-hidden="true" /> Facturación</h4>
      <p className="deal-card-fiscal"><span>Datos fiscales</span> <strong data-fiscal={fiscal === true ? 'received' : fiscal === false ? 'pending' : 'unknown'}>{fiscalLabel}</strong></p>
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
        <span>Alerta de Finanzas</span>
        <ul className="development-tags" aria-label="Alertas de Finanzas">{alerts.map(alert => <li key={alert}>{alert}</li>)}</ul>
      </div>}
    </section>
    <DealCardPortal status={portal} notes={portalNotes} loading={loadingContact} />
    <section>
      <h4><MessageCircle size={16} aria-hidden="true" /> Contacto y actividad</h4>
      {activity.length > 0 ? <dl className="deal-card-activity">
        {[...primary, ...secondary].map(({ label, at, source }) => <div key={label}
          data-priority={label === 'Última gestión saliente' && at > lastContact || primary.some(entry => entry.label === label) || undefined}>
          <dt>{label}</dt><dd><time dateTime={at}>{date.format(new Date(at))}</time>{source && <> · {source}</>}</dd>
        </div>)}
      </dl> : <p>{loadingContact ? 'Consultando actividad de HubSpot…'
        : contact?.complete ? 'Sin contacto ni actividad registrados.' : 'Contacto sin verificar.'}</p>}
      {contact && !contact.complete && <p className="deal-card-activity-coverage">Historial de HubSpot parcial</p>}
    </section>
  </div>;
}
