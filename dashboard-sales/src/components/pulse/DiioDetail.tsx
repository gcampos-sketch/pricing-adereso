import { useState } from 'react';
import { Pencil, X } from 'lucide-react';
import { DiioSource } from './DiioSource';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { getDiioDetail, updateDiioField } from '@/lib/diio-detail.functions';
import { sections, objectOf, validChange, type Control, type Target } from '@/lib/diio-edit';
import { companyFields, companyOpportunityFields } from '@/lib/diio-use-cases';
import type { ClientProgressCompany } from '@/lib/client-progress';
import './DiioEditor.css';

function display(value: string, control?: Control | null) {
  if (!value) return 'Sin dato';
  if (!control?.options.length) return value;
  return value.split(';').map(key => control.options.find(o => o.value === key)?.label ?? key).join(' · ');
}

type Draft = { field: string; label: string; before: string; control: Control };

function companyFieldSource(field: string) {
  return field === 'motivo_riesgo' || field === 'plan_accion_riesgo' ? 'HubSpot' : 'Diio';
}
function FieldSource({ field, company = false }: { field: string; company?: boolean }) {
  return company && companyFieldSource(field) === 'HubSpot'
    ? <small className="diio-crm-source" title={'Empresa · ' + field}>HubSpot</small>
    : <><small className="diio-visible-source" title={field}>Diio</small><DiioSource field={field} /></>;
}
function Editor({ target, draft, cancel, busy, setBusy, finish }: {
  target: Target; draft: Draft; cancel: () => void; busy: boolean;
  setBusy: (saving: boolean) => void; finish: (message: string) => void;
}) {
  const { before, label, field, control } = draft;
  const [value, change] = useState(before);
  const [review, setReview] = useState(false);
  const selected = value.split(';').filter(Boolean);
  const unknown = selected.filter(v => !control.options.some(option => option.value === v));
  async function save() {
    if (busy) return;
    setBusy(true);
    const uncertain = 'No se pudo verificar el cambio. Revisa el valor actualizado antes de reintentar.';
    try {
      const result = await updateDiioField({ data: { ...target, field, before, value } });
      finish(result === 'verified' ? 'Cambio verificado en HubSpot.' :
        result === 'conflict' ? 'El valor cambió en HubSpot. Revisa la versión actual antes de editar.' :
        result === 'invalid' ? 'Valor no admitido. Revisa las opciones en HubSpot.' : uncertain);
    } catch { finish(uncertain); }
    finally { setBusy(false); }
  }
  return <div className="diio-edit">
    <h4>{label}<FieldSource field={field} company={!!target.companyId} /></h4>
    <p><b>Actual en HubSpot</b>{display(before, control)}</p>
    {review ? <p><b>Nuevo valor</b>{value ? display(value, control) : 'Se borrará el dato en HubSpot'}</p> :
      <fieldset><legend>Corrección</legend>
        {control.kind === 'multi' ? <div className="diio-checks">
          {[...control.options, ...unknown.map(v => ({ label: v + ' (opción antigua)', value: v }))].map(o =>
            <label key={o.value}><input type="checkbox" checked={selected.includes(o.value)}
              onChange={e => change((e.target.checked ? [...selected, o.value] : selected.filter(v => v !== o.value)).join(';'))} />
              {o.label}</label>)}
        </div> : control.kind === 'single' ?
          <select aria-label={label} value={value} onChange={e => change(e.target.value)}>
            <option value="">Sin dato</option>
            {unknown.length > 0 && <option disabled value={before}>{before}</option>}
            {control.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select> : control.kind === 'number' ?
          <input aria-label={label} inputMode="decimal" value={value} onChange={e => change(e.target.value.replace(',', '.'))} /> :
          <textarea aria-label={label} rows={5} maxLength={65536} value={value} onChange={e => change(e.target.value)} />}
        {control.kind === 'multi' && unknown.length > 0 && <p>Para continuar, retira o reemplaza las opciones antiguas.</p>}
      </fieldset>}
    {review && target.companyId && <p>Este cambio se aplica a toda la empresa.</p>}
    <div className="diio-actions">
      <button type="button" disabled={busy} onClick={() => review ? setReview(false) : cancel()}>{review ? 'Volver' : 'Cancelar'}</button>
      <button type="button" data-primary disabled={busy || !validChange(control, before, value)}
        onClick={() => review ? void save() : setReview(true)}>
        {busy ? 'Verificando…' : !review ? 'Revisar cambio' : value ? 'Guardar en HubSpot' : 'Borrar en HubSpot'}
      </button>
    </div>
  </div>;
}

function Detail({ target, busy, setBusy }: { target: Target; busy: boolean; setBusy: (saving: boolean) => void }) {
  const client = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [message, setMessage] = useState('');
  const [empty, setEmpty] = useState(false);
  const query = useQuery({ queryKey: ['diio-detail', target.dealId, target.companyId ?? ''],
    queryFn: () => getDiioDetail({ data: target }), retry: false, refetchOnWindowFocus: false, gcTime: 0 });
  function finish(note: string) {
    setDraft(null);
    setMessage(note);
    void client.invalidateQueries({ queryKey: ['diio-detail'] });
    void client.invalidateQueries({ predicate: q => /^(client-progress|pipeline-analysis|deal-activity-analysis|price-conversion|project-delivery)/.test(String(q.queryKey[0])) });
    window.dispatchEvent(new Event('diio-refresh'));
  }
  if (query.isPending) return <p role="status">Consultando HubSpot…</p>;
  if (query.isError) return <p role="alert">{message} Lectura no disponible. <button onClick={() => void query.refetch()}>Reintentar</button></p>;
  const { name, values, controls } = query.data;
  const allEmpty = !Object.values(values).some(Boolean);
  return <>
    <header><strong>{name}</strong><p>{target.companyId ? 'Empresa' : 'Negocio'} · HubSpot #{target.companyId ?? target.dealId}</p></header>
    {message && <p role="status">{message}</p>}
    {draft ? <Editor {...{ draft, target, busy, setBusy, finish }} cancel={() => setDraft(null)} /> : <>
      {!allEmpty && <label className="diio-empty"><input type="checkbox" checked={empty}
        onChange={e => setEmpty(e.target.checked)} /> Mostrar campos vacíos</label>}
      {sections[objectOf(target)].map(([title, fields]) => {
        const entries = Object.entries(fields).filter(([key]) => empty || allEmpty || values[key]);
        if (!entries.length) return null;
        return <details key={title} open={!!target.companyId || title === 'Necesidad y alcance'}>
          <summary>{title} · {entries.length}</summary>
          {entries.map(([key, label]) => {
            const control = controls[key];
            return <div className="diio-row" key={key}>
              <p><b>{label}<FieldSource field={key} company={!!target.companyId} /></b>{display(values[key] ?? '', control)}</p>
              {control && <button type="button" aria-label={'Editar ' + label} title={'Editar ' + label}
                disabled={query.isFetching} onClick={() => { setMessage(''); setDraft({ field: key, label, before: values[key] ?? '', control }); }}>
                <Pencil size={14} />
              </button>}
            </div>;
          })}
        </details>;
      })}
    </>}
  </>;
}


/** Only mounted after the account detail is explicitly opened. No reads for closed list rows. */
export function DiioCompanyWidget({ company, dealId }: { company: ClientProgressCompany; dealId: string }) {
  const target = { dealId, companyId: company.id };
  const client = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [showEmpty, setShowEmpty] = useState(false);
  const query = useQuery({ queryKey: ['diio-detail', dealId, company.id],
    queryFn: () => getDiioDetail({ data: target }), retry: false, refetchOnWindowFocus: false, gcTime: 0 });
  const fallback: Record<string, string | null | undefined> = {
    adopcion_observada: company.adoption,
    diio_incidencia_critica: company.criticalIncident,
    diio_ultimo_motivo_incidencia_critica: company.lastCriticalIncidentReason,
    senal_de_retencion: company.retention,
    motivo_riesgo: company.riskReason,
    plan_accion_riesgo: company.riskPlan,
    ...Object.fromEntries(Object.entries(companyOpportunityFields).map(([key, label]) =>
      [key, company.opportunity?.find(item => item.label === label)?.value])),
  };
  const valueOf = (key: string) => query.data ? display(query.data.values[key] ?? '', query.data.controls[key]) : fallback[key] || 'Sin dato';
  const hasValue = (key: string) => query.data ? Boolean(query.data.values[key]) : Boolean(fallback[key]);
  const opportunity = sections.companies[1][1];
  const visibleOpportunity = Object.entries(opportunity).filter(([key]) => showEmpty || hasValue(key) || draft?.field === key);
  function finish(note: string) {
    setDraft(null);
    setMessage(note);
    void client.invalidateQueries({ queryKey: ['diio-detail'] });
    void client.invalidateQueries({ predicate: q => /^(client-progress|pipeline-analysis|deal-activity-analysis|price-conversion|project-delivery)/.test(String(q.queryKey[0])) });
    window.dispatchEvent(new Event('diio-refresh'));
  }
  function fieldCard([key, label]: [string, string]) {
    const control = query.data?.controls[key];
    const editing = draft?.field === key;
    return <div key={key} className="diio-inline-field" data-editing={editing || undefined}>
      {editing && draft
        ? <><dt className="sr-only">{label}</dt><dd><Editor {...{ target, draft, busy, setBusy, finish }} cancel={() => setDraft(null)} /></dd></>
        : <>
          <dt className="diio-inline-label"><span>{label} <FieldSource field={key} company /></span>
            {control && !query.isError && <button type="button" className="diio-inline-pencil" aria-label={'Editar ' + label}
                title={'Editar ' + label + ' en HubSpot'} disabled={busy || !!draft || query.isFetching}
                onClick={() => { setMessage(''); setDraft({ field: key, label, before: query.data?.values[key] ?? '', control }); }}>
              <Pencil size={15} aria-hidden="true" />
            </button>}
          </dt>
          <dd>{valueOf(key)}</dd>
        </>}
    </div>;
  }
  return <section className="cp-opportunity diio-inline-widget" aria-label="Adopción y continuidad de la empresa">
    <header><strong>Adopción y continuidad</strong><span>Datos de HubSpot</span></header>
    {query.isPending && <p role="status">Consultando valores y permisos de edición…</p>}
    {query.isError && <p role="alert">No se pudo verificar la edición. Se muestran los datos de la última lectura. <button type="button" onClick={() => void query.refetch()}>Reintentar</button></p>}
    {message && <p role="status">{message}</p>}
    <dl className="client-progress-signals">{Object.entries(companyFields).map(fieldCard)}</dl>
    <div className="diio-inline-divider">
      <h3>Retención y expansión <small className="diio-visible-source">Diio</small></h3>
      <label><input type="checkbox" checked={showEmpty} onChange={e => setShowEmpty(e.target.checked)} /> Mostrar campos sin dato</label>
    </div>
    {!visibleOpportunity.length && <p className="diio-inline-empty">Sin datos en HubSpot</p>}
    {(visibleOpportunity.length > 0 || fallback['diio__ultima_actualizacion']) && <dl className="client-progress-signals">
      {visibleOpportunity.map(fieldCard)}
      {fallback['diio__ultima_actualizacion'] && <div className="diio-inline-field"><dt>Actualización de Diio <FieldSource field="diio__ultima_actualizacion" company /></dt><dd>{fallback['diio__ultima_actualizacion']}</dd></div>}
    </dl>}
  </section>;
}

export function DiioDetail({ id, name, companyId }: { id: string; name: string; companyId?: string }) {
  const [open, toggle] = useState(false);
  const [busy, setBusy] = useState(false);
  return <Popover open={open} onOpenChange={next => { if (!busy) toggle(next); }}>
    <PopoverTrigger asChild><button type="button" className="diio-detail-link" aria-label={'Ver datos Diio de ' + name}
      title="Ver y editar en HubSpot" onClick={e => e.stopPropagation()}>{companyId ? 'Diio · Empresa' : 'Diio'} <Pencil size={11} aria-hidden /></button></PopoverTrigger>
    <PopoverContent className="diio-detail" aria-label={'Diio · ' + name} align="start" collisionPadding={10}
      onClick={e => e.stopPropagation()} onEscapeKeyDown={e => e.stopPropagation()}>
      <button type="button" className="diio-close" aria-label="Cerrar datos Diio" disabled={busy} onClick={() => toggle(false)}><X size={16} /></button>
      <Detail target={{ dealId: id, companyId }} busy={busy} setBusy={setBusy} />
    </PopoverContent>
  </Popover>;
}
