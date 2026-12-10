import {ScenarioDrawer} from './ScenarioDrawer';
import {SavedScenarioDetail,scenarioComparisonDisplay} from './SavedScenarioDetail';
import {useEffect,useRef,useState} from 'react';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import {X} from 'lucide-react';
import type {PulseReport} from '@/lib/pulse-types';
import {listQuotaScenarios,removeQuotaScenario} from '@/lib/quota-scenarios.functions';
import {compareQuotaScenario,scenarioTimingLabel,scenarioTitle,withScenarioNameOverride,type QuotaScenario,type QuotaScenarioHistory,type ScenarioNameChange} from '@/lib/quota-scenarios';
import {roleOfOwner,type RoleFilter} from '@/lib/owner-roles';
export function QuotaScenarios({report,owner,role,compact=false,revision=0,insideDrawer=false,onRemoved,onRenamed}:{report:PulseReport;owner:string;role:RoleFilter;compact?:boolean;revision?:number;insideDrawer?:boolean;onRemoved?:(id:string)=>void;onRenamed?:(change:ScenarioNameChange)=>void}) {
 const [opened,setOpened]=useState<string|null>(null);
 const [rows,setRows]=useState<QuotaScenarioHistory['entries']>([]),[state,setState]=useState('loading'),[period,setPeriod]=useState('all');
 const [sharingUnavailable,setSharingUnavailable]=useState(false);
 const [reload,setReload]=useState(0);
 const [removeTarget,setRemoveTarget]=useState<QuotaScenario|null>(null);
 const [removing,setRemoving]=useState(false),[removeError,setRemoveError]=useState('');
 const removedIds=useRef(new Set<string>());
 const listRef=useRef<HTMLElement>(null),removeTrigger=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  let active=true;
  setState('loading');
  void listQuotaScenarios().then(({entries, sharingUnavailable})=>{
   if(!active)return;
   setRows(entries.filter(({scenario})=>!removedIds.current.has(scenario.id)));
   setSharingUnavailable(sharingUnavailable);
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
   setRows(current=>current.filter(({scenario})=>scenario.id!==id));
   setOpened(current=>current===id?null:current);
   setRemoveTarget(null);
   onRemoved?.(id);
  }catch(error){setRemoveError(error instanceof Error?error.message:'No se pudo eliminar el escenario.');}
  finally{setRemoving(false);}
 };
 const applyRename=(change:ScenarioNameChange)=>{
  setRows(current=>current.map(row=>row.scenario.id===change.id?{...row,scenario:withScenarioNameOverride(row.scenario,change.name)}:row));
  onRenamed?.(change);
 };
 const scoped=rows.filter(({scenario: s})=>(owner==='team'||s.scope.owner===owner)&&(role==='all'||s.scope.role===role||(s.scope.owner!=='team'&&roleOfOwner(s.scope.owner)===role)));
 const visible=scoped.filter(({scenario})=>period==='all'||scenario.scope.periods.includes(period));
 const now=Date.now();
 const comparisons=(compact&&!insideDrawer?visible.slice(0,3):visible).map(({scenario: saved,canEdit})=>({saved,canEdit,compared:compareQuotaScenario(saved,report,now)}));
 const groups=[
  {label:'Vigentes',items:comparisons.filter(({compared})=>compared.deadlineMonth&&!compared.finished)},
  {label:'Pasados',items:comparisons.filter(({compared})=>compared.finished)},
  {label:'Sin fecha simulada',items:comparisons.filter(({compared})=>!compared.deadlineMonth)},
 ].filter(group=>group.items.length>0);
 return <section ref={listRef} tabIndex={-1} className={`quota-scenarios ${compact?'quota-scenarios-inline':''}`} aria-label="Escenarios guardados">
  {!compact && <><div className="scenario-history-toolbar"><span>Historial de escenarios propios y compartidos</span><select aria-label="Período de los escenarios" value={period} onChange={e=>setPeriod(e.target.value)}><option value="all">Todos los períodos</option>{[...new Set(scoped.flatMap(({scenario})=>scenario.scope.periods))].sort().reverse().map(p=><option key={p}>{p}</option>)}</select><button className="pill" onClick={()=>setReload(n=>n+1)}>Actualizar historial</button></div>
  <p className="scenario-explainer">Comparación con el último informe · {new Date(report.generatedAt).toLocaleString('es-CL')}. MRR + OTF/12 acumulado hasta el cierre simulado, con el alcance y criterio de fecha del escenario.</p></>}
  {state==='ready'&&sharingUnavailable&&<p role="status">Los escenarios compartidos no están disponibles en este momento.</p>}
  {state==='loading'?<p role="status">Cargando escenarios…</p>:state==='error'?<p role="alert">No se pudo cargar el historial. Vuelve a actualizar.</p>:!visible.length?<div className="scenario-empty"><strong>Aún no hay escenarios guardados en este alcance</strong>{!compact&&<p>En Vista general → Falta para la cuota, marca negocios y pulsa Guardar escenario.</p>}</div>:<div className="scenario-history-groups">{groups.map(({label,items})=><section key={label} className="scenario-history-group" aria-label={label}>
   <h3>{label}</h3>
   <div className="scenario-history-grid">{items.map(({saved,canEdit,compared})=>{
   const {outcome,deviation,tone,actualAmount,projectedAmount,completion,actualLabel}=scenarioComparisonDisplay(saved,compared,role);
   const title=scenarioTitle(saved),scopeLabel=`${saved.ownerName} · ${saved.scope.periods.join(' · ')}`;
   const trigger=<button onClick={insideDrawer?()=>setOpened(opened===saved.id?null:saved.id):undefined} type="button" className="scenario-history-tile"><span className="scenario-tile-name">{title}</span><small>{scopeLabel}</small>{!canEdit&&<small>Compartido contigo</small>}<small>{new Date(saved.createdAt).toLocaleString('es-CL')}</small>{scenarioTimingLabel(saved)?<small>Cierre simulado · {scenarioTimingLabel(saved)}</small>:null}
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
   const detail=<SavedScenarioDetail saved={saved} compared={compared} role={role} onRenamed={canEdit?applyRename:undefined}/>;
   return <div key={saved.id} className="scenario-drawer-history-item">
    <div className="scenario-tile-actions">
     {insideDrawer ? trigger : <ScenarioDrawer open={opened===saved.id} onOpenChange={value=>setOpened(value?saved.id:null)} title={title} description={`${scopeLabel} · Guardado ${new Date(saved.createdAt).toLocaleString('es-CL')}`} trigger={trigger}>{detail}</ScenarioDrawer>}
     {canEdit&&<button type="button" className="scenario-remove" aria-label={`Eliminar ${title}`} title="Eliminar escenario" onClick={event=>{removeTrigger.current=event.currentTarget;setRemoveError('');setRemoveTarget(saved);}}><X size={15} aria-hidden="true"/></button>}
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
     <AlertDialog.Description>{removeTarget&&scenarioTitle(removeTarget)} se quitará del historial de escenarios.</AlertDialog.Description>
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
