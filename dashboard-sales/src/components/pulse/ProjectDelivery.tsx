import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { getProjectDelivery } from '@/lib/project-delivery.functions';
import { ACTIVE_IMPLEMENTATIONS_ID } from '@/lib/report-navigation';
import { ProjectDeliveryView, type ProjectDeliveryScope } from './ProjectDeliveryView';

export function ProjectDelivery(props: ProjectDeliveryScope) {
  const queryClient = useQueryClient();
  const queryKey = ['project-delivery', props.role];
  const load = (fresh = false) => getProjectDelivery({ data: { role: props.role, fresh } });
  const query = useQuery({
    queryKey,
    queryFn: () => load(),
    staleTime: 90_000,
    refetchInterval: 90_000,
    retry: false,
  });
  const refresh = () => {
    void queryClient.fetchQuery({ queryKey, queryFn: () => load(true), staleTime: 0 }).catch(() => {});
  };

  if (!query.data) return <section className="pulse-section project-delivery" aria-labelledby={ACTIVE_IMPLEMENTATIONS_ID}>
    <h2 id={ACTIVE_IMPLEMENTATIONS_ID} className="pulse-h2">Implementaciones activas</h2>
    {query.isError ? <div className="empty-state" role="alert">
      <p>No se pudo completar la lectura de las etapas 6.2 y 7.</p>
      <Button variant="outline" size="sm" onClick={refresh} disabled={query.isFetching}>Reintentar</Button>
    </div> : <p className="empty-state" role="status">Consultando las implementaciones en HubSpot…</p>}
  </section>;

  return <ProjectDeliveryView {...props} report={query.data} refreshing={query.isFetching} failedRefresh={query.isError} onRefresh={refresh} />;
}
