import {ScenarioDrawer} from './ScenarioDrawer';
import {useEffect,useRef,useState} from 'react';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import {X} from 'lucide-react';
import type {PulseReport} from '@/lib/pulse-types';
import {listQuotaScenarios,removeQuotaScenario} from '@/lib/quota-scenarios.functions';
import {compareQuotaScenario,scenarioMonthLabel,scenarioTimingLabel,scenarioTitle,type QuotaScenario} from '@/lib/quota-scenarios';
import {roleOfOwner,type RoleFilter} from '@/lib/owner-roles';
const money=(v:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(v);
const deviationFormat=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2});
const completionFormat=new Intl.NumberFormat('es-CL',{style:'percent',maximumFractionDigits:1});
const signedDeviation=(value:number)=>`${value<0?'−':value>0?'+':''}${deviationFormat.format(Math.abs(value))}`;
export function QuotaScenarios({report,owner,role,compact=false,revision=0,insideDrawer=false,onRemoved}:{report:PulseReport;owner:string;role:RoleFilter;compact?:boolean;revision?:number;insideDrawer?:boolean;onRemoved?:(id:string)=>void}) {
 const [opened,setOpened]=useState<string|null>(null);
 const [rows,setRows]=useState<QuotaScenario[]>([]),[state,setState]=useState('loading'),[period,setPeriod]=useState('all');
 const [reload,setReload]=useState(0);
 const [removeTarget,setRemoveTarget]=useState<QuotaScenario|null>(null);
 const [removing,setRemoving]=useState(false),[removeError,setRemoveError]=useState('');
 const removedIds=useRef(new Set<string>());
 const listRef=useRef<HTMLElement>(null),removeTrigger=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  let active=true;
  setState('loading');
  void listQuotaScenarios().then(v=>{
   if(!active)return;
   setRows(v.filter(scenario=>!removedIds.current.has(scenario.id)));
   setState('ready');
  }).catch(()=>{if(active)setState('error');});
  return ()=>{active=false;};
 },[reload,revision]);
 const confirmRemove=async()=>{
  if(!removeTarget||removing)return;
  const id=removeTarget.id;
  setRemoving(true);setRemoveError('');
  try{
   await removeQuotaScenario({data:{id}});
   removedIds.current.add(id);
   setRows(current=>current.filter(row=>row.id!==id));
   setOpened(current=>current===id?null:current);
   setRemoveTarget(null);
   onRemoved?.(id);
  }catch(error){setRemoveError(error instanceof Error?error.message:'No se pudo eliminar el escenario.');}
  finally{setRemoving(false);}
 };
 const scoped=rows.filter(s=>(owner==='team'||s.scope.owner===owner)&&(role==='all'||s.scope.role===role||(s.scope.owner!=='team'&&roleOfOwner(s.scope.owner)===role)));
 const visible=scoped.filter(s=>period==='all'||s.scope.periods.includes(period));
 const now=Date.now();
 const comparisons=(compact&&!insideDrawer?visible.slice(0,3):visible).map(saved=>({saved,compared:compareQuotaScenario(saved,report,now)}));
 const groups=[
  {label:'Vigentes',items:comparisons.filter(({compared})=>compared.deadlineMonth&&!compared.finished)},
  {label:'Pasados',items:comparisons.filter(({compared})=>compared.finished)},
  {label:'Sin fecha simulada',items:comparisons.filter(({compared})=>!compared.deadlineMonth)},
 ].filter(group=>group.items.length>0);
 return <section ref={listRef} tabIndex={-1} className={`quota-scenarios ${compact?'quota-scenarios-inline':''}`} aria-label="Escenarios guardados">
  {!compact && <><div className="scenario-history-toolbar"><span>Historial personal · fecha de guardado automática</span><select aria-label="Período de los escenarios" value={period} onChange={e=>setPeriod(e.target.value)}><option value="all">Todos los períodos</option>{[...new Set(scoped.flatMap(s=>s.scope.periods))].sort().reverse().map(p=><option key={p}>{p}</option>)}</select><button className="pill" onClick={()=>setReload(n=>n+1)}>Actualizar historial</button></div>
  <p className="scenario-explainer">Comparación con el último informe · {new Date(report.generatedAt).toLocaleString('es-CL')}. MRR + OTF/12 acumulado hasta el cierre simulado, con el alcance y criterio de fecha del escenario.</p></>}
  {state==='loading'?<p role="status">Cargando escenarios…</p>:state==='error'?<p role="alert">No se pudo cargar el historial. Vuelve a actualizar.</p>:!visible.length?<div className="scenario-empty"><strong>Aún no hay escenarios guardados en este alcance</strong>{!compact&&<p>En Vista general → Falta para la cuota, marca negocios y pulsa Crear escenario.</p>}</div>:<div className="scenario-history-groups">{groups.map(({label,items})=><section key={label} className="scenario-history-group" aria-label={label}>
   <h3>{label}</h3>
   <div className="scenario-history-grid">{items.map(({saved,compared})=>{
   const targetPct=saved.quota>0?saved.target/saved.quota*100:null;
   const completeScope=compared.available && (role==='all'||saved.scope.role===role||(saved.scope.owner!=='team'&&roleOfOwner(saved.scope.owner)===role));
   const comparisonAvailable=completeScope&&!compared.awaitingCloseReport;
   const reached=compared.delta>=0;
   let outcome='Resultado del período';
   if(!completeScope) outcome='Sin cobertura';
   else if(compared.awaitingCloseReport) outcome='Pendiente de informe de cierre';
   else if(compared.finished) outcome=reached?'Cumplió la proyección':'Quedó bajo la proyección';
   else if(compared.deadlineMonth) outcome=reached?'Cumpliendo la proyección':'Por debajo de la proyección';
   const deviation=comparisonAvailable?signedDeviation(compared.delta):null;
   const tone=comparisonAvailable?(reached?'ok':compared.finished?'bad':'warn'):undefined;
   const actualAmount=comparisonAvailable?money(compared.actual):'—';
   const projectedAmount=money(saved.target);
   const completion=comparisonAvailable&&compared.completion!==null?completionFormat.format(compared.completion):'—';
   const actualLabel=compared.finished?'Real al cierre':compared.deadlineMonth?'Real a hoy':'Real del período';
   const title=scenarioTitle(saved),scopeLabel=`${saved.ownerName} · ${saved.scope.periods.join(' · ')}`;
   const trigger=<button onClick={insideDrawer?()=>setOpened(opened===saved.id?null:saved.id):undefined} type="button" className="scenario-history-tile"><span className="scenario-tile-name">{title}</span><small>{scopeLabel}</small><small>{new Date(saved.createdAt).toLocaleString('es-CL')}</small>{scenarioTimingLabel(saved)?<small>Cierre simulado · {scenarioTimingLabel(saved)}</small>:null}
    <span className="scenario-tile-values">
     <span><small>{actualLabel}</small><b>{actualAmount}</b></span>
     <span><small>Proyectado</small><b>{projectedAmount}</b></span>
     <span><small>Cumplimiento</small><b>{completion}</b></span>
    </span>
    <span className="scenario-tile-bottom" data-tone={tone}>
     <span>{outcome}</span>
     {deviation!==null&&<span className="scenario-tile-deviation"><span>Desviación</span> <b>{deviation}</b></span>}
    </span>
   </button>;
   const detail=(    <article className="scenario-history-card">
    {scenarioTimingLabel(saved)?<p className="scenario-saved-month">Cierre simulado · <strong>{scenarioTimingLabel(saved)}</strong><small>{compared.closedInPlannedPeriod} / {saved.deals.length} negocios con cierre registrado en ese {saved.simulationQuarter?'trimestre':'mes'}</small></p>:null}
    <header><div><strong>{scopeLabel}</strong><small>{new Date(saved.createdAt).toLocaleString('es-CL')} · {saved.scope.basis==='stage6'?'Entrada a ganado · E6':'Fecha de cierre'}{saved.scope.type!=='all'?` · ${saved.scope.type}`:''}</small></div><span className="scenario-status">{compared.finished?'Período finalizado':compared.deadlineMonth?'En curso':'Sin fecha simulada'}</span></header>
    <div className="scenario-history-metrics">
     <div><span>Proyectado</span><strong>{projectedAmount}</strong><small>{targetPct===null?'Sin cuota':`${targetPct.toFixed(1)}% de cuota`}</small></div>
     <div><span>{compared.finished?'Resultado al cierre':'Resultado al último informe'}</span><strong>{actualAmount}</strong><small>{comparisonAvailable?(compared.attainment===null?'Sin cuota':`${compared.attainment.toFixed(1)}% de cuota`):outcome}</small></div>
     <div data-tone={tone}><span>Desviación vs. proyección</span><strong>{deviation??'—'}</strong><small>{comparisonAvailable&&saved.target>0?`${(compared.delta/saved.target*100).toFixed(1)}% · `:''}{outcome}</small></div>
     <div><span>Elegidos ganados</span><strong>{comparisonAvailable?compared.won:'—'} / {saved.deals.length}</strong><small>Dentro del criterio guardado</small></div>
    </div>
    <details><summary>Ver negocios del escenario · {saved.deals.length}</summary><div className="scenario-saved-baseline">Base guardada {money(saved.baseline)} + selección {money(saved.contribution)} · cuota {money(saved.quota)} · informe de {new Date(saved.reportAt).toLocaleString('es-CL')}</div>{compared.rows.map(d=><div className="scenario-history-deal" key={d.id}><a href={d.url} target="_blank" rel="noreferrer">{d.name} ↗</a><span>{d.status}{(d.simulatedCloseMonth||d.simulatedCloseQuarter)?<small className="scenario-date-comparison">Simulado: {scenarioTimingLabel({simulationMonth:d.simulatedCloseMonth,simulationQuarter:d.simulatedCloseQuarter})}{d.actualCloseMonth?` · Real: ${scenarioMonthLabel(d.actualCloseMonth)}`:''}</small>:null}</span><strong>{money(d.amountValue+(d.otfValue||0)/12)}</strong></div>)}</details>
   </article>);
   return <div key={saved.id} className="scenario-drawer-history-item">
    <div className="scenario-tile-actions">
     {insideDrawer ? trigger : <ScenarioDrawer open={opened===saved.id} onOpenChange={value=>setOpened(value?saved.id:null)} title={title} description={`${scopeLabel} · Guardado ${new Date(saved.createdAt).toLocaleString('es-CL')}`} trigger={trigger}>{detail}</ScenarioDrawer>}
     <button type="button" className="scenario-remove" aria-label={`Eliminar ${title}`} title="Eliminar escenario" onClick={event=>{removeTrigger.current=event.currentTarget;setRemoveError('');setRemoveTarget(saved);}}><X size={15} aria-hidden="true"/></button>
    </div>
    {insideDrawer&&opened===saved.id?detail:null}
   </div>;
   })}</div>
  </section>)}</div>}
  <AlertDialog.Root open={!!removeTarget} onOpenChange={open=>{if(!open&&!removing)setRemoveTarget(null);}}>
   <AlertDialog.Portal>
    <AlertDialog.Overlay className="scenario-remove-overlay"/>
    <AlertDialog.Content className="scenario-remove-dialog" data-scenario-drawer="" onEscapeKeyDown={event=>{event.stopPropagation();if(removing)event.preventDefault();}}
     onCloseAutoFocus={event=>{event.preventDefault();const trigger=removeTrigger.current;(trigger?.isConnected?trigger:listRef.current)?.focus({preventScroll:true});}}>
     <AlertDialog.Title>¿Eliminar escenario?</AlertDialog.Title>
     <AlertDialog.Description>{removeTarget&&scenarioTitle(removeTarget)} se quitará de tu historial.</AlertDialog.Description>
     {removeError&&<p role="alert">{removeError}</p>}
     <div className="scenario-confirm-actions">
      <AlertDialog.Cancel type="button" disabled={removing}>Cancelar</AlertDialog.Cancel>
      <button type="button" className="scenario-remove-confirm" disabled={removing} onClick={()=>void confirmRemove()}>{removing?'Eliminando…':'Eliminar'}</button>
     </div>
    </AlertDialog.Content>
   </AlertDialog.Portal>
  </AlertDialog.Root>
 </section>;
}
