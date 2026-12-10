import {useCallback,useEffect,useId,useMemo,useRef,useState} from 'react';
import {ArrowUpRight,CalendarPlus} from 'lucide-react';
import type {PulseReport} from '@/lib/pulse-types';
import {saveQuotaScenario} from '@/lib/quota-scenarios.functions';
import {compareQuotaScenario,SCENARIO_NAME_MAX_LENGTH,scenarioMonths,scenarioMonthLabel,scenarioQuarterLabel,scenarioTitle,withScenarioNameOverride,type QuotaScenario,type ScenarioScope,type ScenarioNameChange} from '@/lib/quota-scenarios';
import {Popover,PopoverTrigger,PopoverContent} from '@/components/ui/popover';
import {SavedScenarioDetail} from './SavedScenarioDetail';
import {ScenarioDrawer} from './ScenarioDrawer';
export function ScenarioSaveButton({scope,report,ids,excludedCount,expected,simulationMonth,onSaved,removedId,nameChange}:{scope:ScenarioScope;report:PulseReport;ids:string[];excludedCount:number;simulationMonth:string;onSaved?:()=>void;removedId:string|null;nameChange:ScenarioNameChange|null;expected:{target:number;baseline:number;quota:number}}) {
 const [state,setState]=useState<'idle'|'saving'|'error'>('idle');
 const [open,setOpen]=useState(false),[chosenMonth,setChosenMonth]=useState(simulationMonth);
 const [timing,setTiming]=useState<'month'|'quarter'>('month'),[chosenQuarter,setChosenQuarter]=useState(scope.periods[0]??'');
 const quarter=scope.periods.includes(chosenQuarter)?chosenQuarter:scope.periods[0]??'';
 const months=scenarioMonths(scope.periods),month=months.includes(chosenMonth)?chosenMonth:simulationMonth;
 const timingData=timing==='quarter'?{simulationQuarter:quarter}:{simulationMonth:month};
 const [message,setMessage]=useState('');
 const [name,setName]=useState('');
 const nameId=useId();
 const nameInput=useRef<HTMLInputElement>(null);
 const attempt=useRef<{key:string;id:string}|null>(null);
 const normalizedName=name.trim();
 const selectionKey=JSON.stringify({scope,ids:[...ids].sort()});
 const key=JSON.stringify({selectionKey,expected,...timingData,name:normalizedName});
 const [savedAttempt,setSavedAttempt]=useState<{key:string;selectionKey:string;scenario:QuotaScenario}|null>(null);
 const [viewingId,setViewingId]=useState<string|null>(null);
 const openSavedTrigger=useRef<HTMLButtonElement>(null);
 const focusShortcutOnClose=useRef(false);
 const savedScenario=savedAttempt?.selectionKey===selectionKey&&savedAttempt.scenario.id!==removedId?savedAttempt.scenario:null;
 const saved=savedAttempt?.key===key&&savedScenario!==null;
 const comparison=useMemo(()=>savedScenario?compareQuotaScenario(savedScenario,report):null,[savedScenario,report]);
 const unavailable=!ids.length || state==='saving';
 const applyRename=useCallback((change:ScenarioNameChange)=>{
  setSavedAttempt(current=>current?.scenario.id===change.id
   ? {...current,scenario:withScenarioNameOverride(current.scenario,change.name)}
   : current);
 },[]);
 useEffect(()=>{
  if(nameChange)applyRename(nameChange);
 },[applyRename,nameChange]);
 useEffect(()=>{
  if(!removedId)return;
  setSavedAttempt(current=>current?.scenario.id===removedId?null:current);
  setViewingId(current=>current===removedId?null:current);
  if(attempt.current?.id===removedId){
   attempt.current=null;
   setState('idle');
   setMessage('');
  }
 },[removedId]);
 const confirm=async()=>{
  if(unavailable||saved)return;
  if(!attempt.current||attempt.current.key!==key)attempt.current={key,id:crypto.randomUUID()};
  setState('saving');setMessage('');
  try{
   const result=await saveQuotaScenario({data:{requestId:attempt.current.id,scope,ids,expected,...timingData,name:normalizedName||undefined}});
   if(!result){attempt.current=null;throw Error('Ese escenario ya se eliminó. Pulsa Guardar escenario para guardarlo de nuevo.');}
   focusShortcutOnClose.current=true;
   setSavedAttempt({key,selectionKey,scenario:result});setState('idle');onSaved?.();setOpen(false);
  }
  catch(error){setState('error');setMessage(error instanceof Error?error.message:'No se pudo guardar. Reintenta.');}
 };
 return <div className="scenario-save"><Popover open={open} onOpenChange={value=>{if(state==='saving')return;setOpen(value);if(value&&!saved){setChosenMonth(simulationMonth);setChosenQuarter(scope.periods[0]??'');setMessage('');}}}>
  <PopoverTrigger asChild>
   <button className={savedScenario?'scenario-save-another':'pill scenario-create-trigger'} type="button" disabled={unavailable} title={!ids.length?'Marca al menos un deal que aporte a la proyección.':undefined}>
    {savedScenario?'Guardar otro':<><CalendarPlus size={15} aria-hidden="true"/> Guardar escenario</>}
   </button>
  </PopoverTrigger>
  <PopoverContent originMotion={false} className="scenario-confirm-popover scenario-month-popover" aria-label="Guardar escenario" align="start" sideOffset={8} collisionPadding={12} data-scenario-confirm="" onOpenAutoFocus={event=>{
   event.preventDefault();
   nameInput.current?.focus({preventScroll:true});
  }} onEscapeKeyDown={event=>event.stopPropagation()} onCloseAutoFocus={event=>{
   if(!focusShortcutOnClose.current)return;
   focusShortcutOnClose.current=false;
   if(!openSavedTrigger.current)return;
   event.preventDefault();
   openSavedTrigger.current.focus({preventScroll:true});
  }}>
   <div className="scenario-name-field">
    <label htmlFor={nameId}>Nombre del escenario <span>(opcional)</span></label>
    <input ref={nameInput} id={nameId} value={name} maxLength={SCENARIO_NAME_MAX_LENGTH} placeholder={scenarioTitle({createdAt:new Date().toISOString()})} disabled={state==='saving'} onChange={event=>setName(event.target.value)}/>
   </div>
   <div className="scenario-timing-field">
    <h4>¿Para cuándo?</h4>
    <div className="scenario-timing-toggle" role="group" aria-label="Alcance del escenario">
     <button type="button" aria-pressed={timing==='month'} disabled={state==='saving'} onClick={()=>setTiming('month')}>Mes</button>
     <button type="button" aria-pressed={timing==='quarter'} disabled={state==='saving'} onClick={()=>setTiming('quarter')}>Trimestre</button>
    </div>
    <p className="scenario-month-hint">{timing==='month'?'Cierre en el mes elegido.':'Cierre durante el trimestre, sin fijar un mes.'}</p>
    <div className={`scenario-month-grid ${timing==='quarter'?'scenario-quarter-grid':''}`} role="group" aria-label={timing==='month'?'Mes de cierre del escenario':'Trimestre de cierre del escenario'}>
     {timing==='month'?months.map(m=><button key={m} type="button" aria-label={scenarioMonthLabel(m)} aria-pressed={month===m} disabled={state==='saving'} onClick={()=>setChosenMonth(m)}><span>{new Date(`${m}-01T12:00:00Z`).toLocaleDateString('es-CL',{month:'long',timeZone:'UTC'})}</span><small>{m.slice(0,4)}</small></button>):scope.periods.map(q=><button key={q} type="button" aria-label={scenarioQuarterLabel(q)} aria-pressed={quarter===q} disabled={state==='saving'} onClick={()=>setChosenQuarter(q)}><span>{scenarioQuarterLabel(q)}</span><small>Trimestre completo</small></button>)}
    </div>
   </div>
   {excludedCount > 0 && ids.length > 0 && <p className="scenario-month-hint">Se {ids.length === 1 ? 'guardará el deal que aporta' : `guardarán los ${ids.length} deals que aportan`} a la proyección.</p>}
   <p className="scenario-month-hint">{scope.owner==='team'
    ? 'El escenario de equipo quedará visible en tu historial personal.'
    : `${report.periods.owners[scope.owner]??'El comercial seleccionado'} también podrá ver el escenario en su sesión.`}</p>
   {state==='error'&&message?<p role="alert">{message}</p>:null}
   <div className="scenario-confirm-actions"><button type="button" disabled={state==='saving'} onClick={()=>setOpen(false)}>Cancelar</button><button type="button" disabled={unavailable||saved||(timing==='month'?!months.includes(month):!scope.periods.includes(quarter))} onClick={()=>void confirm()}>{state==='saving'?'Guardando…':saved?'Guardado':'Guardar escenario'}</button></div>
  </PopoverContent>
 </Popover>
 {savedScenario&&comparison&&<ScenarioDrawer
   open={viewingId===savedScenario.id}
   onOpenChange={value=>setViewingId(value?savedScenario.id:null)}
   title={scenarioTitle(savedScenario)}
   description={`${savedScenario.ownerName} · ${savedScenario.scope.periods.join(' · ')} · Guardado ${new Date(savedScenario.createdAt).toLocaleString('es-CL')}`}
   trigger={<button ref={openSavedTrigger} className="pill scenario-create-trigger" type="button"><ArrowUpRight size={15} aria-hidden="true"/> Abrir escenario</button>}
  >
   <SavedScenarioDetail saved={savedScenario} compared={comparison} role={scope.role} onRenamed={applyRename}/>
  </ScenarioDrawer>}
  <span className="sr-only" role="status">{savedScenario?`Escenario guardado · ${scenarioTitle(savedScenario)}`:''}</span>
 </div>;
}
