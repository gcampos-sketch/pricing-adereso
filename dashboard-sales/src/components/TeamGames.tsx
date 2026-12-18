import {useEffect,useRef,useState} from 'react';
import {Gamepad2,Trophy,ArrowLeft,X,Plus,Play,Octagon,Lock,Users,Check,Volume2,VolumeX,Clock,Flag,WifiOff} from 'lucide-react';
import {DEFAULT_COLUMNS,DURATIONS,LETTERS,PLAYERS,quarter,normalize,cellKey,majority,type Action,type GameView,type RoundResult,type Review,type Player} from '@/lib/team-games';
import './TeamGames.css';
const endpoint='/api/team-games';
const errors:Record<string,string>={round_closed:'La ronda ya terminó o todavía no comienza.',lobby_not_ready:'Todos los jugadores de la sala deben marcarse listos.',invalid_columns:'Selecciona categorías distintas, entre 1 y 12.',round_active:'Hay una ronda o revisión en curso.',forbidden:'No tienes acceso a la sala.',authentication_required:'Tu sesión venció. Vuelve a ingresar al Hub.',review_closed:'La revisión ya fue confirmada o terminó.',playoff_unavailable:'El desempate solo está disponible para los líderes empatados de un trimestre cerrado.',quarter_ending:'El trimestre está por cerrar; no se pueden iniciar nuevas rondas.'};
async function api(action?:Action,season?:string):Promise<GameView>{
  const r=await fetch(endpoint+(season?'?season='+encodeURIComponent(season):''),{credentials:'same-origin',cache:'no-store',...(action?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(action)}:{})});
  const data=await r.json();if(!r.ok)throw Error(errors[data.error]??'No pudimos sincronizar la sala. Intenta nuevamente.');return data;
}
function RoundTable({round,review,me,busy,act}:{round:RoundResult;review?:Review;me?:Player;busy?:boolean;act?:(a:Action)=>void}){
  const canVote=!!(review&&me&&round.players.includes(me)&&!review.confirmed.includes(me));
  return <section className="tg-result"><header><span className="tg-round-letter">{round.letter}</span><div><strong>{review?'Revisar respuestas':round.playoff?'Resultado del desempate':'Resultados de la ronda'}</strong><p>{round.stoppedBy?'STOP de '+PLAYERS[round.stoppedBy]:'Tiempo agotado'}{review?' · Puntajes provisionales':''}</p></div></header>
    {review&&<p className="tg-help">Marca una respuesta que consideres inválida. Se anula con {majority(round.players.length)} de {round.players.length} votos; puedes retirar tu voto antes de confirmar.</p>}
    <div className="tg-scroll"><table><thead><tr><th>Jugador</th>{round.columns.map(c=><th key={c}>{c}</th>)}<th>Bachillerato</th><th>Liga</th></tr></thead><tbody>{round.players.map(p=>{
      const cells=round.rows[p]??[];return <tr key={p}><th>{PLAYERS[p]}</th>{cells.map((c,i)=>{
        const votes=review?.votes[cellKey(p,i)]??[];const rejected=!!(me&&votes.includes(me));
        return <td key={i}><span className={c.invalid?'tg-invalid':''}>{c.word||'—'}</span><small data-points={c.points}>{c.points} pts</small>{review&&c.word&&<button className="tg-vote" aria-pressed={rejected} disabled={!canVote||busy} onClick={()=>act?.({type:'vote',round:round.id,player:p,index:i,reject:!rejected})}><Flag size={12}/>{votes.length||''}{rejected?' Retirar':' Objetar'}</button>}</td>;
      })}<td><strong>{cells.reduce((n,c)=>n+c.points,0)}</strong></td><td className="tg-score">+{round.global[p]??0}</td></tr>;
    })}</tbody></table></div>
  </section>;
}
const previous=(q:string)=>{const y=Number(q.slice(0,4)),n=Number(q.slice(-1));return n===1?(y-1)+'-Q4':y+'-Q'+(n-1);};
function fmtTime(ms:number){const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
type Draft={round:string;words:string[];storageKey:string};
function readPending(key:string):Map<number,string>{try{const raw=JSON.parse(sessionStorage.getItem(key)??'[]');return new Map(Array.isArray(raw)?raw.filter((r:unknown)=>Array.isArray(r)&&Number.isInteger(r[0])&&typeof r[1]==='string'):[]);}catch{return new Map();}}
function persistPending(key:string,values:Map<number,string>){try{if(values.size)sessionStorage.setItem(key,JSON.stringify([...values]));else sessionStorage.removeItem(key);}catch{/* persistence unavailable */}}

export function TeamGames({onClose}:{onClose:()=>void}){
  const [page,setPage]=useState<'games'|'bachillerato'>('games');
  const [season,setSeason]=useState(quarter);
  const [data,setData]=useState<GameView|null>(null);
  const [error,setError]=useState('');const [offline,setOffline]=useState(false);
  const [busy,setBusy]=useState(false);const [clock,setClock]=useState(Date.now());
  const [columns,setColumns]=useState([...DEFAULT_COLUMNS]);const [selected,setSelected]=useState([...DEFAULT_COLUMNS]);
  const [duration,setDuration]=useState<number>(60);const [custom,setCustom]=useState('');
  const [words,setWords]=useState<string[]>([]);const [saving,setSaving]=useState(false);
  const [history,setHistory]=useState(false);const [offset,setOffset]=useState(0);
  const [sound,setSound]=useState(false);const audio=useRef<AudioContext|null>(null);const soundRef=useRef(false);
  const [closing,setClosing]=useState(false);const closeButton=useRef<HTMLButtonElement>(null);
  const ref=useRef<Draft|null>(null);const pending=useRef<Map<number,string>>(new Map());const inFlight=useRef<{round:string;index:number;word:string}|null>(null);
  const sending=useRef(false);const timeout=useRef<ReturnType<typeof setTimeout>|null>(null);
  const requestSeq=useRef(0);const applied=useRef(0);const dataRef=useRef<GameView|null>(null);
  const configRef=useRef('');const seasonRef=useRef(season);seasonRef.current=season;
  const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;closeButton.current?.focus();return()=>{mounted.current=false;if(timeout.current)clearTimeout(timeout.current);void audio.current?.close().catch(()=>{});};},[]);
  function tone(kind:'start'|'stop'|'win'){
    if(!soundRef.current||!audio.current||audio.current.state!=='running')return;
    const ctx=audio.current;const notes=kind==='start'?[440,587,784]:kind==='stop'?[450,270]:[523,659,784,1047];
    notes.forEach((n,i)=>{const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.095;o.frequency.value=n;o.type='sine';g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.17);});
  }
  async function toggleSound(){if(soundRef.current){soundRef.current=false;setSound(false);return;}try{audio.current??=new AudioContext();await audio.current.resume();soundRef.current=true;setSound(true);}catch{setError('El navegador no permite reproducir sonido.');}}
  function keepDraft(){
    if(!ref.current)return;
    const combined=new Map<number,string>();const flight=inFlight.current;if(flight?.round===ref.current.round)combined.set(flight.index,flight.word);
    for(const [i,w] of pending.current)combined.set(i,w);persistPending(ref.current.storageKey,combined);
  }
  function apply(v:GameView,seq:number){
    if(!mounted.current||v.season!==seasonRef.current||(dataRef.current?.season===v.season&&(v.revision<dataRef.current.revision||(v.revision===dataRef.current.revision&&seq<applied.current))))return;
    const prev=dataRef.current;
    if(prev?.active?.id===v.active?.id&&prev?.active?.letter===null&&v.active?.letter)tone('start');
    if(prev?.active&&v.review?.result.id===prev.active.id)tone('stop');
    if(prev?.review&&v.history[0]?.id===prev.review.result.id&&v.history[0].wins.includes(v.me))tone('win');
    applied.current=seq;dataRef.current=v;setData(v);setOffset(v.now-Date.now());setOffline(false);
    if(prev?.season!==v.season||prev?.active?.id!==v.active?.id){
      try{const prefix='tg-draft:v2:'+v.me+':'+v.season+':';for(let i=sessionStorage.length-1;i>=0;i--){const key=sessionStorage.key(i);if(key?.startsWith(prefix)&&key!==prefix+v.active?.id)sessionStorage.removeItem(key);}}catch{/* persistence unavailable */}
    }
    const configKey=v.season+JSON.stringify(v.config);
    if(configKey!==configRef.current){configRef.current=configKey;setColumns([...new Set([...DEFAULT_COLUMNS,...v.config.columns])]);setSelected([...v.config.columns]);setDuration(v.config.duration);}
    if(v.active&&v.active.players.includes(v.me)&&v.active.id!==ref.current?.round){
      if(ref.current)persistPending(ref.current.storageKey,new Map());
      const storageKey='tg-draft:v2:'+v.me+':'+v.season+':'+v.active.id;
      const saved=readPending(storageKey);const next=[...v.active.myAnswers];
      pending.current.clear();for(const [i,w] of saved)if(i>=0&&i<next.length&&w!==next[i]){next[i]=w;pending.current.set(i,w);}
      ref.current={round:v.active.id,words:next,storageKey};setWords(next);keepDraft();
    }else if(!v.active||!v.active.players.includes(v.me)){
      if(ref.current)persistPending(ref.current.storageKey,new Map());pending.current.clear();ref.current=null;setWords([]);
    }
    if(!pending.current.size&&!sending.current)setError('');
  }
  async function flush(){
    if(sending.current||!ref.current||!pending.current.size)return;
    sending.current=true;setSaving(true);
    try{
      while(pending.current.size&&ref.current){
        const [index,word]=pending.current.entries().next().value as [number,string];pending.current.delete(index);
        const round=ref.current.round;inFlight.current={round,index,word};keepDraft();
        const seq=++requestSeq.current;
        try{const v=await api({type:'answer',round,index,word},seasonRef.current);inFlight.current=null;apply(v,seq);keepDraft();}
        catch(e){inFlight.current=null;if(ref.current?.round===round&&!pending.current.has(index))pending.current.set(index,word);keepDraft();setError((e as Error).message);break;}
      }
    }finally{sending.current=false;if(mounted.current)setSaving(false);}
  }
  useEffect(()=>{
    let live=true,polling=false;setData(null);dataRef.current=null;
    const sync=async()=>{if(polling)return;polling=true;const seq=++requestSeq.current;try{const next=await api(undefined,season);if(live){apply(next,seq);if(pending.current.size&&next.active&&next.now>=next.active.startsAt&&next.now<next.active.endsAt)void flush();}}catch(e){if(live&&seq>=applied.current){setError((e as Error).message);setOffline(true);}}finally{polling=false;}};
    void sync();const timer=setInterval(()=>void sync(),page==='bachillerato'?700:3500);
    const online=()=>void sync();window.addEventListener('online',online);
    const presence=setInterval(async()=>{if(page!=='bachillerato'||!dataRef.current?.lobby.includes(dataRef.current.me)||document.visibilityState==='hidden')return;try{const seq=++requestSeq.current;const next=await api({type:'heartbeat'},season);if(live)apply(next,seq);}catch{/* polling handles reconnection */}},12000);
    return()=>{live=false;clearInterval(timer);clearInterval(presence);window.removeEventListener('online',online);};
  },[season,page]);
  useEffect(()=>{if(!data?.active&&!data?.review)return;const timer=setInterval(()=>setClock(Date.now()),90);return()=>clearInterval(timer);},[data?.active?.id,data?.review?.result.id]);
  function close(){if(pending.current.size||sending.current){setError('Guardando tus respuestas antes de cerrar…');void flush();return;}setClosing(true);setTimeout(onClose,180);}
  useEffect(()=>{const handler=(e:KeyboardEvent)=>{if(e.key==='Escape')close();};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler);},[onClose]);
  function edit(index:number,value:string){
    if(!ref.current)return;const next=[...ref.current.words];next[index]=value;ref.current.words=next;setWords(next);
    pending.current.set(index,value);keepDraft();
    if(timeout.current)clearTimeout(timeout.current);
    timeout.current=setTimeout(()=>void flush(),45);
  }
  async function act(action:Action){
    setBusy(true);setError('');
    try{const seq=++requestSeq.current;const v=await api(action,season);apply(v,seq);return true;}
    catch(e){setError((e as Error).message);return false;}finally{setBusy(false);}
  }
  function stop(){
    if(!ref.current)return;
    if(timeout.current)clearTimeout(timeout.current);
    // Do not discard the local queue on an uncertain STOP. The server commits the whole draft atomically.
    void act({type:'stop',round:ref.current.round,answers:[...ref.current.words]});
  }
  function addCategory(){const name=custom.trim();if(!name||columns.length>=12||columns.some(c=>normalize(c)===normalize(name)))return;setColumns([...columns,name]);setSelected([...selected,name]);setCustom('');}
  const active=data?.active,review=data?.review;
  const current=season===quarter(),joined=!!data?.lobby.includes(data.me),ready=!!data?.ready.includes(data.me);
  const playing=!!(active&&data&&active.players.includes(data.me));
  const now=Math.max(clock,Date.now())+offset,rolling=!!(active&&(now<active.startsAt||!active.letter));
  const expired=!!(active&&now>=active.endsAt),reviewExpired=!!(review&&now>=review.until);
  const displayLetter=rolling?LETTERS.charAt(Math.floor(clock/85)%LETTERS.length):active?.letter;
  const seasons=[quarter()];for(let i=0;i<7;i++)seasons.push(previous(seasons.at(-1)!));
  const selectedOrdered=columns.filter(c=>selected.includes(c)),dirty=!!data&&(JSON.stringify(selectedOrdered)!==JSON.stringify(data.config.columns)||duration!==data.config.duration);
  const canPlay=current||!!data?.playoff&&!!data?.tiedLeaders.includes(data.me);
  const roundPlayers=active?.players??review?.result.players??data?.lobby??[];
  const goBack=()=>{if(pending.current.size||sending.current){void flush();return;}setPage('games');};
  return <div className="tg-overlay" data-closing={closing} role="dialog" aria-modal="true" aria-label="Juegos del equipo">
    <div className="tg-shell">
      <header className="tg-top"><div className="tg-brand"><Gamepad2 size={24}/><span>Juegos del equipo</span></div><div className="tg-top-actions"><button className="tg-icon" aria-label={sound?'Silenciar sonidos':'Activar sonidos'} aria-pressed={sound} onClick={()=>void toggleSound()}>{sound?<Volume2/>:<VolumeX/>}</button><button ref={closeButton} className="tg-icon" aria-label="Cerrar juegos" onClick={close}><X/></button></div></header>
      {offline&&<div className="tg-reconnect" role="status"><WifiOff size={16}/> Reconectando… Las respuestas pendientes se reenvían cuando vuelvas a estar en línea, si la ronda sigue abierta.</div>}
      {page==='games'?<>
        <div className="tg-heading"><div><h1>Juegos del equipo</h1><p>Compite con el equipo y suma puntos durante el trimestre.</p></div><div className="tg-season"><Trophy size={22}/><div><strong>Gift card trimestral</strong><span>Premio al primer lugar</span></div></div></div>
        <section className="tg-panel"><header className="tg-panel-head"><div><h2>Ranking trimestral</h2><p>Puntos acumulados: suma de Bachillerato. Puntos de liga (0–100 por ronda): definen el ranking.</p></div><select aria-label="Trimestre" value={season} onChange={e=>setSeason(e.target.value)}>{seasons.map(s=><option key={s}>{s}</option>)}</select></header>
          <div className="tg-scroll"><table className="tg-ranking"><thead><tr><th>Posición</th><th>Jugador</th><th>Rondas</th><th>Victorias</th><th>Puntos acumulados</th><th>Puntos de liga</th></tr></thead><tbody>{data?.ranking.map(r=><tr key={r.player}><td>{r.place===1&&r.points>0&&data.tiedLeaders.length===1?<Trophy size={17} className="tg-gold"/>:r.place}</td><th><span className="tg-avatar">{PLAYERS[r.player].slice(0,1)}</span>{PLAYERS[r.player]}{r.player===data.me&&<small> Tú</small>}</th><td>{r.rounds}</td><td>{r.wins}</td><td className="tg-raw-score">{r.raw.toLocaleString('es-CL')}</td><td className="tg-score">{r.points.toLocaleString('es-CL')}{r.playoffPoints>0&&<small> · Desempate +{r.playoffPoints}</small>}</td></tr>)}</tbody></table></div>{!data&&<p>Cargando ranking…</p>}
          <p className="tg-help">Desempate: más victorias, luego menos rondas. Si persiste, los líderes juegan una ronda adicional al cerrar el trimestre.</p>
          {!current&&data&&data.tiedLeaders.length>1&&<div className="tg-playoff"><strong>Hay un empate por el primer lugar</strong><p>{data.tiedLeaders.map(p=>PLAYERS[p]).join(' · ')}</p>{data.tiedLeaders.includes(data.me)&&<button className="tg-primary" disabled={busy} onClick={async()=>{if(data.playoff||await act({type:'playoff'}))setPage('bachillerato');}}>Entrar al desempate</button>}</div>}
          {!current&&data?.ranking[0]&&data.tiedLeaders.length===1&&data.ranking[0].points>0&&<div className="tg-playoff"><Trophy size={18}/><strong>Ganador del trimestre: {PLAYERS[data.tiedLeaders[0]!]}</strong></div>}
        </section>
        <h2 className="tg-options">Elige un juego</h2><button className="tg-game-card" onClick={()=>{setSeason(quarter());setPage('bachillerato');}}><span className="tg-game-art">A<span>Z</span></span><div><strong>Bachillerato</strong><p>Una letra, varias categorías y el botón STOP.</p><span className="tg-card-meta"><Users size={15}/> 2–5 jugadores</span></div><Play size={23}/></button>
      </>:<>
        <button className="tg-back" onClick={goBack}><ArrowLeft size={17}/> Todos los juegos</button>
        <div className="tg-heading"><div><p className="tg-kicker">{current?'BACHILLERATO':'DESEMPATE · '+season}</p><h1>{active?'Ronda en juego':review?'Revisión de la ronda':'Sala del equipo'}</h1><p>{active?'Escribe antes de que alguien pulse STOP o se agote el tiempo.':review?'Voten las respuestas dudosas antes de confirmar.':'Únanse, acuerden las categorías y márquense listos.'}</p></div><div className="tg-legend"><span>50 · Repetida</span><span>100 · Diferente</span><span>200 · Solo tú respondiste</span></div></div>
        <section className="tg-panel"><header className="tg-panel-head"><h2><Users size={19}/> Jugadores</h2><strong>{roundPlayers.length}/{current?5:data?.tiedLeaders.length??0}</strong></header><div className="tg-players">{(current?Object.keys(PLAYERS) as Player[]:data?.tiedLeaders??[]).map(p=><div className="tg-player" data-joined={roundPlayers.includes(p)} key={p}><span className="tg-avatar">{PLAYERS[p][0]}</span>{PLAYERS[p]}{active?roundPlayers.includes(p)?<Check size={15}/>:null:review?review.confirmed.includes(p)?<Check size={15}/>:null:data?.ready.includes(p)?<><Check size={15}/><small>Listo</small></>:roundPlayers.includes(p)?<small>Esperando</small>:null}</div>)}</div>
          {!active&&!review&&data&&canPlay&&<div className="tg-lobby-actions"><button className="tg-secondary" disabled={busy} onClick={()=>void act({type:joined?'leave':'join'})}>{joined?'Salir de la sala':'Unirme a la sala'}</button>{joined&&<button className={ready?'tg-secondary':'tg-primary'} disabled={busy||dirty} onClick={()=>void act({type:'ready',ready:!ready})}><Check size={17}/>{ready?'Quitar listo':'Estoy listo'}</button>}</div>}
        </section>
        {review&&data&&<><RoundTable round={review.result} review={review} me={data.me} busy={busy||reviewExpired} act={a=>void act(a)}/><section className="tg-panel tg-review-actions"><div><strong>Revisión · {fmtTime(review.until-now)}</strong><p>{review.confirmed.length}/{review.result.players.length} confirmaron. Al vencer el plazo se cierran los votos.</p></div><button className="tg-primary" disabled={busy||reviewExpired||!review.result.players.includes(data.me)||review.confirmed.includes(data.me)} onClick={()=>void act({type:'confirm',round:review.result.id})}><Check size={18}/>{review.confirmed.includes(data.me)?'Confirmado':'Confirmar resultados'}</button></section></>}
        {!active&&!review&&data?.history[0]&&<><RoundTable round={data.history[0]}/>{data.history.length>1&&<><button className="tg-secondary" onClick={()=>setHistory(!history)}>{history?'Ocultar historial':'Ver historial ('+(data.history.length-1)+')'}</button>{history&&data.history.slice(1).map(r=><RoundTable key={r.id} round={r}/>)}</>}</>}
        {active?<section className="tg-panel tg-play"><div className="tg-letter" data-rolling={rolling} aria-live="polite">{displayLetter}</div><h2>{rolling?'Sorteando letra…':expired?'Tiempo agotado':playing?'¡A escribir!':'Ronda en curso'}</h2><div className="tg-timer" data-urgent={!rolling&&active.endsAt-now<10000}><Clock size={18}/>{rolling?'Preparados':fmtTime(active.endsAt-now)}</div><p><Lock size={14}/> Las respuestas son privadas hasta STOP.</p>
          {playing?<><div className="tg-answer-grid">{active.columns.map((c,i)=><label key={c}>{c}<input maxLength={100} autoComplete="off" spellCheck={false} placeholder={rolling?'Espera la letra…':'Tu respuesta'} value={words[i]??''} disabled={rolling||busy||expired} onChange={e=>edit(i,e.target.value)}/></label>)}</div><div className="tg-play-actions"><span>{(saving||pending.current.size)?'Guardando…':offline?'Sin conexión':'Respuestas sincronizadas'}</span><button className="tg-stop" disabled={rolling||busy||expired||offline} onClick={stop}><Octagon size={20}/> STOP</button></div></>:<p>Podrás ver los resultados al finalizar.</p>}
        </section>:!review&&data&&canPlay&&<section className="tg-panel"><header className="tg-panel-head"><div><h2>Categorías de la próxima ronda</h2><p>La configuración es compartida y un cambio reinicia los listos.</p></div><span>{selected.length}/12</span></header><div className="tg-categories">{columns.map(c=><label key={c}><input type="checkbox" disabled={!joined||busy} checked={selected.includes(c)} onChange={e=>setSelected(e.target.checked?[...selected,c]:selected.filter(x=>x!==c))}/>{c}</label>)}</div><form className="tg-custom" onSubmit={e=>{e.preventDefault();addCategory();}}><input aria-label="Nueva categoría" placeholder="Otra categoría…" maxLength={60} disabled={!joined||busy} value={custom} onChange={e=>setCustom(e.target.value)}/><button className="tg-secondary" disabled={!joined||busy||!custom.trim()||columns.length>=12||columns.some(c=>normalize(c)===normalize(custom))}><Plus size={17}/> Agregar</button></form><div className="tg-config"><label>Tiempo de ronda <select value={duration} disabled={!joined||busy} onChange={e=>setDuration(Number(e.target.value))}>{DURATIONS.map(d=><option value={d} key={d}>{d} segundos</option>)}</select></label><button className="tg-secondary" disabled={!joined||busy||!dirty||!selected.length} onClick={()=>void act({type:'configure',columns:selectedOrdered,duration})}>Guardar configuración</button></div><button className="tg-primary" disabled={busy||dirty||!joined||data.lobby.length<2||data.ready.length!==data.lobby.length||(!current&&data.lobby.length!==data.tiedLeaders.length)} onClick={()=>void act({type:'start'})}><Play size={18}/> Sortear letra e iniciar</button><p className="tg-help">Todos los participantes deben marcarse listos. No se repiten letras hasta completar el alfabeto.</p></section>}
        {!current&&!canPlay&&!active&&!review&&<p className="tg-help">El desempate terminó; vuelve al ranking para ver al ganador.</p>}
      </>}
      {error&&<p className="tg-error" role="alert">{error}</p>}
    </div>
  </div>;
}
