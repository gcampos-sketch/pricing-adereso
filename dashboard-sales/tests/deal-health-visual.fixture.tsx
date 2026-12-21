// Isolated synthetic visual fixture. No CRM access and not an application route.
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync, writeFileSync } from 'node:fs';
import { DealHealthCell, ProjectHealthDetail } from '../src/components/pulse/DealHealth';
import { readDealHealth } from '../src/lib/deal-health';
import type { DealDTO } from '../src/lib/pulse-types';
const make = (name: string, stageId:string, fields:Record<string,string>) => ({name,stageId,id:name,health:readDealHealth(key=>fields[key])}) as DealDTO;
const deals = [
  make('Ejemplo Norte','171385867',{diio__salud_de_la_oportunidad:'red',diio__riesgos_de_la_oportunidad:'high · Falta aprobación económica.\nmedium · La propuesta sigue sin una fecha de decisión.'}),
  make('Ejemplo Centro','171385867',{diio__salud_de_la_oportunidad:'yellow',diio__riesgos_de_la_oportunidad:'medium · Fecha de cierre pendiente'}),
  make('Ejemplo Sur','171385867',{}),
];
const projects = [
  make('Proyecto A','174677684',{}),
  make('Proyecto B','1278792585',{adobo_salud_implementacion:'42',adobo_nivel_de_riesgo_implementacion:'Alto',adobo_tendencia_salud_implementacion:'Empeora',adobo_salud_implementacion_basada_en_diio:'48',adobo_tendencia_salud_implementacion_diio:'Estable',adobo_motivo_salud_implementacion:'Pendiente validar el acceso y el responsable técnico.',adobo_motivo_cambio_salud_implementacion:'El hito de integración se retrasó.',motivo_del_score_de_implementacion:'El cliente aún no confirma la fecha de habilitación.'}),
  make('Proyecto C','1086544542',{adobo_salud_implementacion:'84',adobo_nivel_de_riesgo_implementacion:'Bajo',adobo_tendencia_salud_implementacion:'Mejora',adobo_salud_implementacion_basada_en_diio:'79',adobo_tendencia_salud_implementacion_diio:'Mejora'}),
];
const html = renderToStaticMarkup(<main className="qa"><header><small>HUB COMERCIAL · DATOS DE PRUEBA</small><h1>Salud de los negocios</h1></header><div className="qa-grid"><section><h2>Falta para la cuota</h2><table><thead><tr><th>Deal</th><th>Adobo</th><th>Salud DIIO</th></tr></thead><tbody>{deals.map((d,i)=><tr key={d.id}><td>{d.name}</td><td>{[76,62,48][i]}</td><td><DealHealthCell deal={d} kind="opportunity"/></td></tr>)}</tbody></table></section><section><h2>Ganados · E6, E6.1 y E6.2</h2><table><thead><tr><th>Deal</th><th>Etapa</th><th>Salud proyecto</th></tr></thead><tbody>{projects.map((d,i)=><tr key={d.id}><td>{d.name}</td><td>{['6','6.1','6.2'][i]}</td><td><DealHealthCell deal={d} kind="implementation"/></td></tr>)}</tbody></table></section><section className="qa-detail"><h2>Salud del proyecto · Proyecto B</h2><ProjectHealthDetail deal={projects[1]!}/></section></div></main>);
const css=readFileSync('src/styles.css','utf8').replace(/^@import .*$/gm,'').replace(/^@source .*$/gm,'');
writeFileSync('/tmp/deal-health-visual/index.html', '<!doctype html><html><head><meta charset="utf-8"><style>'+css+'\n'+`
*{box-sizing:border-box}body{margin:0;background:var(--background);color:var(--foreground);font-family:Arial,sans-serif}.qa{padding:28px;max-width:1120px;margin:auto}.qa header small{font-size:11px;font-weight:600;color:var(--muted);letter-spacing:.08em}.qa h1{font-size:25px;margin:7px 0 20px}.qa-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:start}.qa-grid>section{border:1px solid var(--border-default);border-radius:14px;background:var(--surface);padding:16px}.qa h2{font-size:16px;margin:0 0 12px}.qa table{width:100%;border-collapse:collapse;text-align:left;table-layout:auto;font-size:13px}.qa th{font-size:11px;color:var(--muted);font-weight:600}.qa th,.qa td{padding:10px 8px;border-bottom:1px solid var(--border-subtle);vertical-align:middle}.qa-detail{grid-column:2}.qa-detail .deal-health-detail{grid-template-columns:1fr 1fr}.qa-detail h4{font-size:12px}.qa-detail .deal-health-line{font-size:11px}
`+'</style></head><body>'+html+'</body></html>');
