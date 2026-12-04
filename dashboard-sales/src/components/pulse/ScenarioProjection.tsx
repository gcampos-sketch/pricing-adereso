import {useState} from 'react';
import {List,ArrowUpRight} from 'lucide-react';
import type {PulseReport} from '@/lib/pulse-types';
import {suggestedScenarioMonth,type ScenarioScope,type ScenarioNameChange} from '@/lib/quota-scenarios';
import type {dealSelectionTotal,SelectionQuota} from '@/lib/deal-selection-total';
import {DealSelectionSummary} from './DealSelectionSummary';
import {ScenarioSaveButton} from './ScenarioSaveButton';
import {QuotaScenarios} from './QuotaScenarios';
import {ScenarioDrawer} from './ScenarioDrawer';
export function ScenarioProjection({summary,quota,scope,report,onClear,onSaved,removedId,nameChange}:{summary:ReturnType<typeof dealSelectionTotal>;quota:SelectionQuota;scope:ScenarioScope;report:PulseReport;onClear:()=>void;onSaved:()=>void;removedId:string|null;nameChange:ScenarioNameChange|null}) {
 const actions = summary.count > 0 && summary.total !== null ? (
   <div className="scenario-inline-actions">
     <ScenarioSaveButton
       simulationMonth={suggestedScenarioMonth(scope.periods, summary.eligibleDeals)}
       scope={scope}
       report={report}
       ids={summary.eligibleDeals.map(deal => deal.id)}
       excludedCount={summary.excluded}
       expected={{ target:summary.total, baseline:quota.won, quota:quota.quota }}
       onSaved={onSaved}
       removedId={removedId}
       nameChange={nameChange}
     />
   </div>
 ) : undefined;
 return <DealSelectionSummary compact summary={summary} quota={quota} onClear={onClear} actions={actions}/>;
}

export function ScenarioHistoryButton({scope,quota,report,revision,onViewScenarios,onRemoved,onRenamed}:{scope:ScenarioScope;quota:SelectionQuota;report:PulseReport;revision:number;onViewScenarios:()=>void;onRemoved:(id:string)=>void;onRenamed:(change:ScenarioNameChange)=>void}) {
 const [open,setOpen]=useState(false);
 return <ScenarioDrawer open={open} onOpenChange={setOpen} title="Escenarios guardados" description={quota.label} trigger={<button type="button" className="glass-select-trigger scenario-history-trigger"><List size={14} aria-hidden="true"/> Ver escenarios</button>}>
  <QuotaScenarios compact insideDrawer revision={revision} report={report} owner={scope.owner} role={scope.role} onRemoved={onRemoved} onRenamed={onRenamed}/>
  <button type="button" className="scenario-simulations-link" onClick={()=>{setOpen(false);onViewScenarios();}}>Ver en Simulaciones de escenarios <ArrowUpRight size={13}/></button>
 </ScenarioDrawer>;
}
