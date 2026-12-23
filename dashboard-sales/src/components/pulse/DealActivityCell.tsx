import { useId, useState } from "react";
import { CalendarCheck, ChevronDown, Mail, MessageCircle, Phone } from "lucide-react";
import { ownerActivityTotal, type DealOwnerActivity } from "@/lib/deal-owner-activity";

const channels = [
  { key: "emails", label: "Correo", Icon: Mail },
  { key: "whatsapp", label: "WhatsApp", Icon: MessageCircle },
  { key: "calls", label: "Llamada", Icon: Phone },
  { key: "meetings", label: "Reuniones realizadas", Icon: CalendarCheck },
] as const;

export function DealActivityCell({ name, activity, loading }: {
  name: string;
  activity: DealOwnerActivity | undefined;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const chipId = useId();
  const total = ownerActivityTotal(activity);
  const unknown = loading ? "cargando" : "sin datos";
  const placeholder = loading ? "…" : "s/d";

  return <>
    <button type="button" className="deal-activity-toggle" aria-expanded={open} aria-controls={chipId}
      aria-label={`Actividades del propietario de ${name}: ${total ?? unknown}`}
      title="Ver actividades del propietario por canal" onClick={() => setOpen(value => !value)}>
      {total ?? placeholder} <ChevronDown size={12} aria-hidden="true" />
    </button>
    {activity?.latestAt && <span className="deal-cell-context" title="Última actividad del propietario por estos canales">
      Últ. {new Date(activity.latestAt).toLocaleDateString("es-CL", { day: "2-digit", month: "2-digit", timeZone: "America/Coyhaique" })}
    </span>}
    <div id={chipId} className="deal-activity-chip" hidden={!open} aria-live="polite">
      {channels.map(({ key, label, Icon }) => {
        const count = activity?.[key];
        const value = count ?? placeholder;
        const description = `${label}: ${count ?? unknown}`;
        return <span key={key} role="img" aria-label={description} title={description}>
          <Icon size={12} aria-hidden="true" /> <b>{value}</b>
        </span>;
      })}
    </div>
  </>;
}
