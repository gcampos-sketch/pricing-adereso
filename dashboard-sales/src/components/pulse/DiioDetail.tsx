import { DiioSource } from './DiioSource';
import { useQuery } from '@tanstack/react-query';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { getDiioDetail } from '@/lib/diio-detail.functions';
import { discoveryFields, deliveryFields, kpiFields, spicedFields, caseValues, channelLabel } from '@/lib/diio-use-cases';
import { PROJECT_ADVANCE_LABEL, PROJECT_NEXT_PARTIES } from '@/lib/project-delivery';

function display(key: string, value: string) {
  if (key === 'sspp_estado_del_avance') return Object.entries(PROJECT_ADVANCE_LABEL).find(([id]) => id === value)?.[1] ?? value;
  if (key === 'sspp_de_quien_depende_el_proximo_avance') return PROJECT_NEXT_PARTIES.get(value) ?? value;
  if (key === 'sspp_fecha_de_salida_a_produccion_en_riesgo') return value === 'true' ? 'Sí' : value === 'false' ? 'No' : value;
  if (key === 'canales_a_conectar') return caseValues({ useCases: value }).map(channelLabel).join(' · ');
  return key === 'diio_caso_de_uso_alternativas' ? value.replaceAll(';', ' · ') : value;
}

const sections = [
  ['Necesidad y alcance', discoveryFields], ['SPICED', spicedFields],
  ['Medición de éxito', kpiFields], ['Implementación y traspaso', deliveryFields],
] as const;

function Detail({ id }: { id: string }) {
  const query = useQuery({ queryKey: ['diio-detail', id], queryFn: () => getDiioDetail({ data: id }), retry: false, staleTime: 60_000 });
  if (query.isPending) return <p role="status">Consultando HubSpot…</p>;
  if (query.isError) return <p role="alert">Lectura no disponible. <button onClick={() => void query.refetch()}>Reintentar</button></p>;
  if (!Object.values(query.data).some(Boolean)) return <p>Sin datos de reuniones registrados.</p>;
  return <>{sections.map(([title, fields]) => {
    const entries = Object.entries(fields).filter(([key]) => query.data[key]);
    if (!entries.length) return null;
    return <details key={title} open={fields === discoveryFields}><summary>{title} · {entries.length}</summary>
      {entries.map(([key, label]) => <p key={key}><b>{label}<DiioSource /></b>{display(key, query.data[key]!)}</p>)}
    </details>;
  })}</>;
}

export function DiioDetail({ id, name }: { id: string; name: string }) {
  return <Popover>
    <PopoverTrigger asChild><button type="button" className="diio-detail-link" aria-label={'Ver datos Diio de ' + name}>Diio ↗</button></PopoverTrigger>
    <PopoverContent className="diio-detail" aria-label={'Diio · ' + name} align="start" onEscapeKeyDown={e => e.stopPropagation()}>
      <strong>{name}</strong><p>Datos de reuniones en HubSpot</p>
      <Detail id={id} />
    </PopoverContent>
  </Popover>;
}
