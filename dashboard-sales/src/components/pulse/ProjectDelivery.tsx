import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { getClientProgress } from '@/lib/client-progress.functions';
import { getServiceOverview } from '@/lib/pulse.functions';
import { ClientProgress } from './ClientProgress';
import { ACTIVE_IMPLEMENTATIONS_ID } from '@/lib/report-navigation';
import { type ProjectDeliveryScope } from './ProjectDeliveryView';

export function ProjectDelivery(props: ProjectDeliveryScope) {
  const queryClient = useQueryClient();
  const queryKey = ['client-progress'];
  const service = useQuery({
    queryKey: ['project-service-overview'], queryFn: () => getServiceOverview(),
    staleTime: 90_000, refetchInterval: 90_000, retry: false,
  });
  const load = (fresh = false) => getClientProgress({ data: { fresh } });
  const query = useQuery({
    queryKey,
    queryFn: () => load(),
    staleTime: 90_000,
    refetchInterval: 90_000,
    retry: false,
  });
  const refresh = () => {
    void service.refetch();
    void queryClient.fetchQuery({ queryKey, queryFn: () => load(true), staleTime: 0 }).catch(() => {});
  };

  if (!query.data) return <section className="pulse-section project-delivery" aria-labelledby={ACTIVE_IMPLEMENTATIONS_ID}>
    <h2 id={ACTIVE_IMPLEMENTATIONS_ID} className="pulse-h2">Proyectos en curso</h2>
    {query.isError ? <div className="empty-state" role="alert">
      <p>No se pudieron cargar las implementaciones de HubSpot.</p>
      <Button variant="outline" size="sm" onClick={refresh} disabled={query.isFetching}>Reintentar</Button>
    </div> : <p className="empty-state" role="status">Consultando las implementaciones en HubSpot…</p>}
  </section>;

  return <ClientProgress view="projects" report={query.data} portalId={query.data.portalId} tabs={null}
    role={props.role} deliveryScope={props} pending={service.isError ? undefined : service.data?.development}
    isRefreshing={query.isFetching} refreshFailed={query.isError} onRefresh={refresh} />;
}
