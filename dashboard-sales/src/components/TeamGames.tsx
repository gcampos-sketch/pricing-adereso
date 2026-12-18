import {useEffect,useRef,useState} from 'react';
import {Gamepad2,Trophy,ArrowLeft,X,Plus,Play,Octagon,Lock,Users,Check} from 'lucide-react';
import {DEFAULT_COLUMNS,LETTERS,PLAYERS,quarter,normalize,type Action,type GameView,type RoundResult} from '@/lib/team-games';
import './TeamGames.css';

const endpoint='/api/team-games';
const errors:Record<string,string>={round_closed:'La ronda ya terminó o todavía no comienza.',lobby_not_ready:'Se necesitan al menos dos jugadores en la sala.',invalid_columns:'Selecciona categorías distintas, entre 1 y 12.',round_active:'Ya hay una ronda en curso.',forbidden:'No tienes acceso a la sala.',authentication_required:'Tu sesión venció. Vuelve a ingresar al Hub.'};
async function api(action?:Action,season?:string):Promise<GameView>{
  const r=await fetch(endpoint+(season?'?season='+encodeURIComponent(season):''),{credentials:'same-origin',cache:'no-store',...(action?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(action)}:{})});
  const data=await r.json();
  if(!r.ok)throw Error(errors[data.error]??'No pudimos sincronizar la sala. Intenta nuevamente.');
  return data;
}
function RoundTable({round}:{round:RoundResult}){
  return <section className="tg-result"><header><span className="tg-round-letter">{round.letter}</span><div><strong>Resultados de la ronda</strong><p>STOP de {PLAYERS[round.stoppedBy]}</p></div></header><div className="tg-scroll"><table><thead><tr><th>Jugador</th>{round.columns.map(c=><th key={c}>{c}</th>)}<th>Total</th></tr></thead><tbody>{round.players.map(p=>{
    const cells=round.rows[p]??[];return <tr key={p}><th>{PLAYERS[p]}</th>{cells.map((c,i)=><td key={i}><span>{c.word||'—'}</span><small data-points={c.points}>{c.points} pts</small></td>)}<td><strong>{cells.reduce((n,c)=>n+c.points,0)}</strong></td></tr>;
  })}</tbody></table></div></section>;
}
export function TeamGames({onClose}:{onClose:()=>void}){
  const [page,setPage]=useState<'games'|'bachillerato'>('games');
  const [season,setSeason]=useState(quarter);
  const [data,setData]=useState<GameView|null>(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [clock,setClock]=useState(Date.now());
  const [columns,setColumns]=useState([...DEFAULT_COLUMNS]);
  const [selected,setSelected]=useState([...DEFAULT_COLUMNS]);
  const [custom,setCustom]=useState('');
  const [words,setWords]=useState<string[]>([]);
  const [saving,setSaving]=useState(false);
  const [history,setHistory]=useState(false);
  const [offset,setOffset]=useState(0);
  const ref=useRef<{round:string;words:string[]}|null>(null);
  const pending=useRef<Map<number,string>>(new Map());
  const sending=useRef(false);
  const timeout=useRef<ReturnType<typeof setTimeout>|null>(null);
  const requestSeq=useRef(0);
  const applied=useRef(0);
  const dataRef=useRef<GameView|null>(null);
  const seasonRef=useRef(season);seasonRef.current=season;
  const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;if(timeout.current)clearTimeout(timeout.current);};},[]);
  const apply=(v:GameView,seq:number)=>{
    if(!mounted.current||v.season!==seasonRef.current||(dataRef.current?.season===v.season&&(v.revision<dataRef.current.revision||(v.revision===dataRef.current.revision&&seq<applied.current))))return;
    applied.current=seq;dataRef.current=v;setData(v);setOffset(v.now-Date.now());setError('');
    if(v.active&&v.active.id!==ref.current?.round){
      pending.current.clear();ref.current={round:v.active.id,words:[...v.active.myAnswers]};setWords([...v.active.myAnswers]);
    }else if(!v.active){pending.current.clear();ref.current=null;setWords([]);}
  };
  useEffect(()=>{
    let live=true;setData(null);dataRef.current=null;
    const sync=async()=>{const seq=++requestSeq.current;try{const next=await api(undefined,season);if(live)apply(next,seq);}catch(e){if(live&&seq>=applied.current)setError((e as Error).message);}};
    void sync();const timer=setInterval(()=>void sync(),page==='bachillerato'?800:3500);
    return()=>{live=false;clearInterval(timer);};
  },[season,page]);
  useEffect(()=>{if(!data?.active)return;const timer=setInterval(()=>setClock(Date.now()),85);return()=>clearInterval(timer);},[data?.active?.id]);
  useEffect(()=>{const handler=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!ref.current)onClose();};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler);},[onClose]);
  const flush=async()=>{
    if(sending.current||!ref.current||!pending.current.size)return;
    sending.current=true;setSaving(true);
    try{
      while(pending.current.size&&ref.current){
        const entry=pending.current.entries().next().value as [number,string];pending.current.delete(entry[0]);
        const round=ref.current.round;
        const seq=++requestSeq.current;
        try{const v=await api({type:'answer',round,index:entry[0],word:entry[1]},seasonRef.current);apply(v,seq);}
        catch(e){if(ref.current?.round===round&&!pending.current.has(entry[0]))pending.current.set(entry[0],entry[1]);setError((e as Error).message);break;}
      }
    }finally{sending.current=false;if(mounted.current)setSaving(false);}
  };
  const edit=(index:number,value:string)=>{
    if(!ref.current)return;const next=[...ref.current.words];next[index]=value;ref.current.words=next;setWords(next);
    pending.current.set(index,value);
    if(timeout.current)clearTimeout(timeout.current);
    timeout.current=setTimeout(()=>void flush(),45);
  };
  const act=async(action:Action)=>{
    setBusy(true);setError('');
    try{const seq=++requestSeq.current;const v=await api(action,season);apply(v,seq);}
    catch(e){setError((e as Error).message);}
    finally{setBusy(false);}
  };
  const stop=()=>{
    if(!ref.current)return;
    if(timeout.current)clearTimeout(timeout.current);
    // The final submission includes this player's visible words, atomically with STOP.
    pending.current.clear();void act({type:'stop',round:ref.current.round,answers:[...ref.current.words]});
  };
  const addCategory=()=>{const name=custom.trim();if(!name||columns.length>=12||columns.some(c=>normalize(c)===normalize(name)))return;setColumns([...columns,name]);setSelected([...selected,name]);setCustom('');};
  const active=data?.active;
  const current=season===quarter();
  const joined=!!data?.lobby.includes(data.me);
  const playing=!!(active&&data&&active.players.includes(data.me));
  const remaining=active?active.startsAt-Math.max(clock,Date.now())-offset:0;
  const rolling=remaining>0||!!(active&&!active.letter);
  const displayLetter=rolling?LETTERS.charAt(Math.floor(clock/85)%LETTERS.length):active?.letter;
  const previous=(q:string)=>{const y=Number(q.slice(0,4));const n=Number(q.slice(-1));return n===1?(y-1)+'-Q4':y+'-Q'+(n-1);};
  const seasons=[quarter()];for(let i=0;i<7;i++)seasons.push(previous(seasons.at(-1)!));
  return <div className="tg-overlay" role="dialog" aria-modal="true" aria-label="Juegos del equipo">
    <div className="tg-shell">
      <header className="tg-top"><div className="tg-brand"><Gamepad2 size={24}/><span>Juegos del equipo</span></div><button className="tg-icon" aria-label="Cerrar juegos" onClick={()=>{if(pending.current.size||sending.current){setError("Espera a que se guarden tus respuestas.");void flush();return;}onClose();}}><X/></button></header>
      {page==='games'?<>
        <div className="tg-heading"><div><p className="tg-kicker">TEAM BUILDING</p><h1>Que gane el mejor.</h1><p>Una pausa para competir en buena compañía.</p></div><div className="tg-season"><Trophy size={22}/><div><strong>Gift card trimestral</strong><span>Premio al primer lugar</span></div></div></div>
        <section className="tg-panel"><header className="tg-panel-head"><div><h2>Ranking del equipo</h2><p>Puntos acumulados en todos los juegos</p></div><select aria-label="Trimestre" value={season} onChange={e=>setSeason(e.target.value)}>{seasons.map(s=><option key={s}>{s}</option>)}</select></header>
          <div className="tg-scroll"><table className="tg-ranking"><thead><tr><th>Posición</th><th>Jugador</th><th>Rondas</th><th>Puntos</th></tr></thead><tbody>{data?.ranking.map((r,i)=><tr key={r.player}><td>{i===0&&r.points>0&&data.ranking[1]?.points!==r.points?<Trophy size={17} className="tg-gold"/>:data.ranking.findIndex(x=>x.points===r.points)+1}</td><th><span className="tg-avatar">{PLAYERS[r.player].slice(0,1)}</span>{PLAYERS[r.player]}{r.player===data.me&&<small> Tú</small>}</th><td>{r.rounds}</td><td className="tg-score">{r.points.toLocaleString('es-CL')}</td></tr>)}</tbody></table></div>{!data&&<p>Cargando ranking…</p>}
        </section>
        <h2 className="tg-options">Elige un juego</h2><button className="tg-game-card" onClick={()=>{setSeason(quarter());setPage('bachillerato');}}><span className="tg-game-art">A<span>Z</span></span><div><strong>Bachillerato</strong><p>Una letra, varias categorías y el botón STOP.</p><span className="tg-card-meta"><Users size={15}/> 2–5 jugadores</span></div><Play size={23}/></button>
      </>:<>
        <button className="tg-back" onClick={()=>{if(pending.current.size||sending.current){void flush();return;}setPage('games');}}><ArrowLeft size={17}/> Todos los juegos</button>
        <div className="tg-heading"><div><p className="tg-kicker">BACHILLERATO</p><h1>{active?'Ronda en juego':'Sala del equipo'}</h1><p>{active?'Escribe tus palabras antes de que alguien pulse STOP.':'Únanse, elijan las categorías y comiencen una ronda.'}</p></div><div className="tg-legend"><span>50 · Repetida</span><span>100 · Diferente</span><span>200 · Solo tú respondiste</span></div></div>
        <section className="tg-panel"><header className="tg-panel-head"><h2><Users size={19}/> Jugadores</h2><strong>{(active?.players??data?.lobby??[]).length}/5</strong></header><div className="tg-players">{(Object.keys(PLAYERS) as (keyof typeof PLAYERS)[]).map(p=><div className="tg-player" data-joined={(active?.players??data?.lobby??[]).includes(p)} key={p}><span className="tg-avatar">{PLAYERS[p][0]}</span>{PLAYERS[p]}{(active?.players??data?.lobby??[]).includes(p)&&<Check size={15}/>}</div>)}</div>
          {!active&&data&&current&&<button className="tg-secondary" disabled={busy} onClick={()=>void act({type:joined?'leave':'join'})}>{joined?'Salir de la sala':'Unirme a la sala'}</button>}
        </section>
        {!active&&data?.history[0]&&<><RoundTable round={data.history[0]}/>{data.history.length>1&&<><button className="tg-secondary" onClick={()=>setHistory(!history)}>{history?'Ocultar historial':'Ver historial de rondas ('+(data.history.length-1)+')'}</button>{history&&data.history.slice(1).map(r=><RoundTable key={r.id} round={r}/>)}</>}</>}
        {active?<section className="tg-panel tg-play"><div className="tg-letter" data-rolling={rolling} aria-live="polite">{displayLetter}</div><h2>{rolling?'Sorteando letra…':playing?'¡A escribir!':'Ronda en curso'}</h2><p><Lock size={14}/> Las respuestas son privadas hasta STOP.</p>
          {playing?<><div className="tg-answer-grid">{active.columns.map((c,i)=><label key={c}>{c}<input maxLength={100} autoComplete="off" spellCheck={false} placeholder={rolling?'Espera la letra…':'Tu respuesta'} value={words[i]??''} disabled={rolling||busy} onChange={e=>edit(i,e.target.value)}/></label>)}</div><div className="tg-play-actions"><span>{(saving||pending.current.size)?'Guardando…':error?'Sincronización pendiente':'Respuestas sincronizadas'}</span>{error&&<button className="tg-secondary" onClick={()=>void flush()}>Reintentar</button>}<button className="tg-stop" disabled={rolling||busy} onClick={stop}><Octagon size={20}/> STOP</button></div></>:<p>Podrás ver los resultados al finalizar y unirte a la siguiente ronda.</p>}
        </section>:data&&<section className="tg-panel"><header className="tg-panel-head"><div><h2>Categorías de la próxima ronda</h2><p>Marca las columnas que quieran jugar.</p></div><span>{selected.length}/12</span></header><div className="tg-categories">{columns.map(c=><label key={c}><input type="checkbox" checked={selected.includes(c)} onChange={e=>setSelected(e.target.checked?[...selected,c]:selected.filter(x=>x!==c))}/>{c}</label>)}</div><form className="tg-custom" onSubmit={e=>{e.preventDefault();addCategory();}}><input aria-label="Nueva categoría" placeholder="Otra categoría…" maxLength={60} value={custom} onChange={e=>setCustom(e.target.value)}/><button className="tg-secondary" disabled={!custom.trim()||columns.length>=12||columns.some(c=>normalize(c)===normalize(custom))}><Plus size={17}/> Agregar</button></form><button className="tg-primary" disabled={busy||!joined||data.lobby.length<2||!selected.length} onClick={()=>void act({type:'start',columns:columns.filter(c=>selected.includes(c))})}><Play size={18}/> Sortear letra e iniciar</button><p className="tg-help">Necesitan al menos dos jugadores. La configuración de quien inicia se comparte con todos. Las palabras vacías o que no empiezan por la letra valen 0; la validez de la categoría la acuerda el equipo.</p></section>}

      </>}
      {error&&<p className="tg-error" role="alert">{error}</p>}
    </div>
  </div>;
}
