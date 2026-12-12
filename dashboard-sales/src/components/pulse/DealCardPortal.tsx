import { CheckCircle, PanelsTopLeft } from 'lucide-react';
import type { DealPortalNotes, DealPortalStatus } from '@/lib/onboarding-deals';

const date = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeZone: 'America/Coyhaique' });

export function DealCardPortal({ status, notes, loading }: {
  status: DealPortalStatus | undefined; notes: DealPortalNotes | undefined; loading: boolean;
}) {
  const completed = status?.step?.toLocaleLowerCase('es') === 'completado';
  const days = status?.daysInStep;
  const latest = notes?.latest;
  return <section className="deal-card-portal">
    <h4><PanelsTopLeft size={16} aria-hidden="true" /> Portal Clientes</h4>
    <dl className="deal-card-activity">
      <div>
        <dt>Onboarding</dt>
        <dd data-complete={completed || undefined}>
          {completed && <CheckCircle size={13} aria-hidden="true" />}
          {status?.step || (status ? 'Sin etapa registrada' : 'Etapa sin verificar')}
          {!completed && status?.step && days != null && <> · {days} {days === 1 ? 'día' : 'días'} en etapa</>}
        </dd>
      </div>
      {latest && <div>
        <dt>Última nota del portal</dt>
        <dd>{latest.label} · <time dateTime={latest.at}>{date.format(new Date(latest.at))}</time></dd>
      </div>}
    </dl>
    {!latest && <p>{loading ? 'Consultando notas…' : notes?.complete ? 'Sin notas de actividad del portal.' : 'Notas del portal sin verificar.'}</p>}
    {latest && !notes?.complete && <p className="deal-card-activity-coverage">Historial de notas parcial</p>}
  </section>;
}
