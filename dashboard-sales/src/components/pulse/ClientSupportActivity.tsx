import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getClientSupport } from '@/lib/client-progress.functions';
import type { SupportRecord } from '@/lib/client-support.server';

const displayDate = new Intl.DateTimeFormat('es-CL', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Coyhaique',
});

export function ClientSupportActivity({ kind, id }: SupportRecord) {
  const [open, setOpen] = useState(false);
  const query = useQuery({
    queryKey: ['client-support', kind, id],
    queryFn: () => getClientSupport({ data: { kind, id } }),
    enabled: open,
    staleTime: 60_000,
    refetchInterval: open ? 90_000 : false,
  });
  return <details className="client-progress-item client-support" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary><span>Correos a Soporte</span>{query.data && <small>{query.data.entries.length} registrados</small>}</summary>
    <div className="client-progress-body">
      {query.isPending && <p role="status">Consultando correos en HubSpot…</p>}
      {query.isError && <p role="status">No se pudieron consultar los correos. <button type="button" onClick={() => void query.refetch()}>Reintentar</button></p>}
      {query.data && <>
        <p>Correos de clientes a soporte@adere.so registrados en HubSpot en los últimos {query.data.historyDays} días y asociados a {kind === 'company' ? 'esta empresa' : 'este deal'}.</p>
        {query.data.limited && <p>La lista muestra los correos recientes encontrados en la revisión.</p>}
        {!query.data.entries.length && <p>Sin correos con asociación confirmada en la revisión.</p>}
        <ul className="client-support-emails">
          {query.data.entries.map(email => {
            const time = Date.parse(email.receivedAt ?? '');
            return <li key={email.id}>
              <strong>{email.subject}</strong>
              {Number.isFinite(time) && email.receivedAt && <time dateTime={email.receivedAt}>{displayDate.format(time)}</time>}
              {email.sops.length > 0 && <span>SOP mencionados{email.sops.map(sop =>
                <a key={sop} href={`https://postcenter.atlassian.net/browse/${sop}`} target="_blank" rel="noreferrer">{sop}</a>)}</span>}
            </li>;
          })}
        </ul>
      </>}
    </div>
  </details>;
}
