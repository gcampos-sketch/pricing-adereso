import { CheckCircle, PanelsTopLeft } from 'lucide-react';
import type { DealPortalNotes, DealPortalStatus } from '@/lib/onboarding-deals';
import { DealCardSection } from './DealCardSection';

const date = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeZone: 'America/Coyhaique' });

export function DealCardPortal({ status, notes, loading }: {
  status: DealPortalStatus | undefined; notes: DealPortalNotes | undefined; loading: boolean;
}) {
  const completed = status?.step?.toLocaleLowerCase('es') === 'completado';
  const step = status?.step || (status ? 'Sin etapa registrada' : 'Sin verificar');
  const days = status?.daysInStep;
  const timeInStep = !completed && status?.step && days != null
    ? `${days} ${days === 1 ? 'día' : 'días'} en etapa`
    : null;
  const latest = notes?.latest;
  return <DealCardSection title="Portal Clientes" icon={<PanelsTopLeft size={16} />}
    shortcut={<span data-complete={completed || undefined}>
      {completed && <CheckCircle size={13} aria-hidden="true" />}
      {status?.step && !completed ? `Etapa · ${step}` : step}
      {timeInStep && <> · {timeInStep}</>}
    </span>}>
    <dl className="deal-card-activity">
      <div>
        <dt>Onboarding</dt>
        <dd>
          {step}
          {timeInStep && <> · {timeInStep}</>}
        </dd>
      </div>
      {latest && <div>
        <dt>Última nota del portal</dt>
        <dd>{latest.label} · <time dateTime={latest.at}>{date.format(new Date(latest.at))}</time></dd>
      </div>}
    </dl>
    {!latest && <p>{loading ? 'Consultando notas…' : notes?.complete ? 'Sin notas de actividad del portal.' : 'Notas del portal sin verificar.'}</p>}
    {latest && !notes?.complete && <p className="deal-card-activity-coverage">Historial de notas parcial</p>}
  </DealCardSection>;
}
