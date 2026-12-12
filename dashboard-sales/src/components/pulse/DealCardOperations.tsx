import { MessageCircle, ReceiptText } from 'lucide-react';
import type { DealCardBilling } from '@/lib/onboarding-deals';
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

export function DealCardOperations({ billing, contact, loadingContact, fallbackFinanceAlert }: {
  billing: DealCardBilling | null | undefined;
  contact: DealContactSummary | undefined;
  loadingContact?: boolean;
  fallbackFinanceAlert?: string | null | undefined;
}) {
  const alerts = (billing?.financeAlerts ?? fallbackFinanceAlert?.split(' · ') ?? []).filter(alert => alert !== 'Deal en warning');
  const finance = [
    { label: 'Facturación Setup / OTF', value: billing?.setup, status: billing?.setupBillingStatus },
    { label: 'Facturación MRR', value: billing?.mrr, status: billing?.mrrBillingStatus },
  ];
  const activity = contact ? dealContactEntries(contact) : [];
  return <div className="deal-card-operations">
    <section>
      <h4><ReceiptText size={16} aria-hidden="true" /> Facturación</h4>
      <dl className="deal-card-billing">
        {finance.map(({ label, value, status }) => {
          const chip = projectBillingChip(status ?? null);
          return <div key={label}>
            <dt>{label}</dt>
            <dd>
              <span title={status ?? undefined} data-payment-tone={chip.tone}>{billing ? chip.label : 'Sin verificar'}</span>
              {value != null && <strong>{amount(value, billing?.currency ?? null)}</strong>}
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
    <section>
      <h4><MessageCircle size={16} aria-hidden="true" /> Contacto y actividad</h4>
      {activity.length > 0 ? <dl className="deal-card-activity">
        {activity.map(({ label, at, source }) => <div key={label}>
          <dt>{label}</dt><dd><time dateTime={at}>{date.format(new Date(at))}</time>{source && <> · {source}</>}</dd>
        </div>)}
      </dl> : <p>{loadingContact ? 'Consultando actividad de HubSpot…'
        : contact?.complete ? 'Sin contacto ni actividad registrados.' : 'Contacto sin verificar.'}</p>}
      {contact && !contact.complete && <p className="deal-card-activity-coverage">Historial de HubSpot parcial</p>}
    </section>
  </div>;
}
