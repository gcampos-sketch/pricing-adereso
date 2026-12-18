import { useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Mail, MessageCircle, Phone } from "lucide-react";
import { getDealActivityCounts } from "@/lib/pulse.functions";
import type { DealDTO } from "@/lib/pulse-types";

const channels = [
  { key: "emails", label: "Correo", Icon: Mail },
  { key: "whatsapp", label: "WhatsApp", Icon: MessageCircle },
  { key: "calls", label: "Llamada", Icon: Phone },
] as const;

export function DealActivityCell({ deal }: { deal: DealDTO }) {
  const [open, setOpen] = useState(false);
  const chipId = useId();
  const counts = useQuery({
    queryKey: ["deal-activity-counts", deal.id],
    queryFn: ({ signal }) => getDealActivityCounts({ data: { id: deal.id }, signal }),
    enabled: open,
    retry: false,
    staleTime: ({ state }) => state.data && channels.every(({ key }) => state.data?.[key] != null) ? 60_000 : 0,
  });

  return <>
    <button type="button" className="deal-activity-toggle" aria-expanded={open} aria-controls={chipId}
      aria-label={`Actividades de ${deal.name}: ${deal.activities ?? "total sin datos"}`}
      title="Ver actividades por canal" onClick={() => setOpen(value => !value)}>
      {deal.activities ?? "s/d"} <ChevronDown size={12} aria-hidden="true" />
    </button>
    {deal.lastContacted && <span className="deal-cell-context">
      Últ. {new Date(deal.lastContacted).toLocaleDateString("es-CL", { day: "2-digit", month: "2-digit" })}
    </span>}
    <div id={chipId} className="deal-activity-chip" hidden={!open} aria-live="polite">
      {channels.map(({ key, label, Icon }) => {
        const count = counts.data?.[key];
        const value = count ?? (counts.isFetching ? "…" : "s/d");
        const description = `${label}: ${count ?? (counts.isFetching ? "cargando" : "sin datos")}`;
        return <span key={key} role="img" aria-label={description} title={description}>
          <Icon size={12} aria-hidden="true" /> <b>{value}</b>
        </span>;
      })}
    </div>
  </>;
}
