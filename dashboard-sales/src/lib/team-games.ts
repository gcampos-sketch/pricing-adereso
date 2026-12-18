export const PLAYERS = {
  'hchan@adere.so':'Holly', 'jcrodriguez@adere.so':'Juan Carlos',
  'asanchez@adere.so':'Andrés', 'gpandolfo@adere.so':'Giordano', 'gcampos@adere.so':'Gonzalo',
} as const;
export type Player = keyof typeof PLAYERS;
export const DEFAULT_COLUMNS = ['Nombre o apellido','País o ciudad','Fruta o verdura','Algo de Adereso','Película o canción','Animal o cosa'];
export const LETTERS = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ';
export const DURATIONS=[30,60,90,120,180] as const;
export const REVIEW_MS=60000;
const PRESENCE_MS=45000;
export function isPlayer(email:string):email is Player{return Object.hasOwn(PLAYERS,email);}
export function quarter(now=Date.now()){
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Coyhaique',year:'numeric',month:'numeric'}).formatToParts(now);
  return parts.find(p=>p.type==='year')!.value+'-Q'+Math.ceil(Number(parts.find(p=>p.type==='month')!.value)/3);
}
export type Cell={word:string;points:number;invalid?:boolean};
export type RoundResult={id:string;letter:string;columns:string[];players:Player[];rows:Partial<Record<Player,Cell[]>>;stoppedBy:Player|null;endedAt:number;game:'bachillerato';playoff?:boolean;global:Partial<Record<Player,number>>;wins:Player[]};
export type Round={id:string;letter:string;columns:string[];players:Player[];startsAt:number;endsAt:number;playoff?:boolean;answers:Partial<Record<Player,string[]>>};
export type Review={result:RoundResult;until:number;votes:Record<string,Player[]>;confirmed:Player[]};
export type GameState={playoff?:boolean;lobby:Player[];ready:Player[];presence:Partial<Record<Player,number>>;config:{columns:string[];duration:number};active:Round|null;review:Review|null;history:RoundResult[]};
export const emptyState=():GameState=>({lobby:[],ready:[],presence:{},config:{columns:[...DEFAULT_COLUMNS],duration:60},active:null,review:null,history:[]});
export function normalize(s:string){return s.trim().toLocaleLowerCase('es').replace(/ñ/g,'\u0001').normalize('NFD').replace(/\p{M}/gu,'').replace(/\u0001/g,'ñ').replace(/\s+/g,' ');}
export const cellKey=(p:Player,i:number)=>p+':'+i;
export const majority=(n:number)=>Math.floor(n/2)+1;
const total=(r:RoundResult,p:Player)=>(r.rows[p]??[]).reduce((n,c)=>n+c.points,0);
// Round rank is normalized to the same 0–100 league scale for all games, independent of columns and participants.
export function leaguePoints(players:Player[],getScore:(p:Player)=>number){
  const sorted=[...players].sort((a,b)=>getScore(b)-getScore(a));
  const global:Partial<Record<Player,number>>={};
  for(const p of sorted){
    const n=getScore(p),higher=sorted.filter(x=>getScore(x)>n).length,tied=sorted.filter(x=>getScore(x)===n).length;
    global[p]=n<=0?0:Math.round(100*(sorted.length-1-higher-(tied-1)/2)/Math.max(1,sorted.length-1));
  }
  const wins=sorted.length>1&&getScore(sorted[0]!)>0&&getScore(sorted[0]!)>getScore(sorted[1]!)?[sorted[0]!]:[];
  return {global,wins};
}
export function score(round:Round,stoppedBy:Player|null,now:number,votes:Record<string,Player[]>={}):RoundResult{
  const valid=(p:Player,i:number)=>{const word=normalize(round.answers[p]?.[i]??'');return !!word&&word.startsWith(normalize(round.letter))&&(votes[cellKey(p,i)]?.length??0)<majority(round.players.length);};
  const rows:RoundResult['rows']={};
  for(const p of round.players)rows[p]=round.columns.map((_,i)=>{
    const word=(round.answers[p]?.[i]??'').trim();
    const all=round.players.filter(u=>valid(u,i)).map(u=>normalize(round.answers[u]?.[i]??''));
    return {word,points:!valid(p,i)?0:all.length===1?200:all.filter(a=>a===normalize(word)).length>1?50:100,invalid:!!word&&!valid(p,i)};
  });
  const provisional:RoundResult={id:round.id,letter:round.letter,columns:round.columns,players:round.players,rows,stoppedBy,endedAt:now,game:'bachillerato',playoff:!!round.playoff,global:{},wins:[]};
  return {...provisional,...leaguePoints(round.players,p=>total(provisional,p))};
}
function recompute(r:RoundResult,votes:Review['votes']){
  const answers:Round['answers']={};for(const p of r.players)answers[p]=(r.rows[p]??[]).map(c=>c.word);
  return score({id:r.id,letter:r.letter,columns:r.columns,players:r.players,startsAt:0,endsAt:r.endedAt,playoff:!!r.playoff,answers},r.stoppedBy,r.endedAt,votes);
}
function closeRound(s:GameState,r:Round,p:Player|null,now:number):GameState{
  return {...s,active:null,ready:[],review:{result:score(r,p,now),until:now+REVIEW_MS,votes:{},confirmed:[]}};
}
function finalizeReview(s:GameState):GameState{
  if(!s.review)return s;
  return {...s,review:null,ready:[],lobby:s.playoff?[]:s.lobby,history:[s.review.result,...s.history]};
}
// Called on every server request; expired answers and votes cannot be accepted even if no browser is connected.
export function advance(s:GameState,now:number):GameState{
  let next=s;
  if(next.active&&now>=next.active.endsAt)next=closeRound(next,next.active,null,next.active.endsAt);
  if(next.review&&now>=next.review.until)next=finalizeReview(next);
  if(!next.active&&!next.review){
    const online=next.lobby.filter(p=>now-(next.presence[p]??now)<PRESENCE_MS);
    if(online.length!==next.lobby.length)next={...next,lobby:online,ready:next.ready.filter(p=>online.includes(p))};
  }
  return next;
}
export function letterFor(s:GameState,randomIndex:number){
  const used=new Set(s.history.slice(0,s.history.length%LETTERS.length).map(r=>r.letter));
  const pool=[...LETTERS].filter(c=>!used.has(c));
  return pool[randomIndex%pool.length]!;
}
export type Rank={player:Player;points:number;rounds:number;wins:number;raw:number;playoffPoints:number;place:number};
function rank(s:GameState):Rank[]{
  const regular=s.history.filter(r=>!r.playoff), playoffs=s.history.filter(r=>r.playoff);
  const ranking=(Object.keys(PLAYERS) as Player[]).map(player=>({player,points:regular.reduce((n,r)=>n+(r.global[player]??0),0),rounds:regular.filter(r=>r.players.includes(player)).length,wins:regular.filter(r=>r.wins.includes(player)).length,raw:regular.reduce((n,r)=>n+total(r,player),0),playoffPoints:playoffs.reduce((n,r)=>n+(r.global[player]??0),0),place:0})).sort((a,b)=>b.points-a.points||b.wins-a.wins||(a.rounds||Infinity)-(b.rounds||Infinity)||b.playoffPoints-a.playoffPoints);
  ranking.forEach((r,i)=>{r.place=i>0&&r.points===ranking[i-1]?.points&&r.wins===ranking[i-1]?.wins&&r.rounds===ranking[i-1]?.rounds&&r.playoffPoints===ranking[i-1]?.playoffPoints?ranking[i-1]!.place:i+1;});
  return ranking;
}
export function tiedLeaders(s:GameState){return rank(s).filter(r=>r.place===1&&r.points>0).map(r=>r.player);}
export type GameView={revision:number;season:string;me:Player;lobby:Player[];ready:Player[];config:GameState['config'];active:(Omit<Round,'answers'|'letter'>&{letter:string|null;myAnswers:string[]})|null;review:Review|null;history:RoundResult[];ranking:Rank[];now:number;playoff:boolean;tiedLeaders:Player[]};
export function view(s:GameState,me:Player,season:string,now:number,revision=0):GameView{
  const active=s.active, ranking=rank(s);
  return {revision,season,me,playoff:!!s.playoff,tiedLeaders:tiedLeaders(s),lobby:s.lobby,ready:s.ready,config:s.config,active:active?{id:active.id,letter:now>=active.startsAt?active.letter:null,columns:active.columns,players:active.players,startsAt:active.startsAt,endsAt:active.endsAt,playoff:!!active.playoff,myAnswers:active.answers[me]??active.columns.map(()=> '')}:null,review:s.review,history:s.history,ranking,now};
}
export type Action={type:'join'|'leave'|'start'|'playoff'|'heartbeat'}|{type:'ready';ready:boolean}|{type:'configure';columns:string[];duration:number}|{type:'answer';round:string;index:number;word:string}|{type:'stop';round:string;answers:string[]}|{type:'vote';round:string;player:Player;index:number;reject:boolean}|{type:'confirm';round:string};
function validatedColumns(columns:string[]){
  const c=columns.map(x=>x.trim());
  if(c.length<1||c.length>12||c.some(x=>!x||x.length>60)||new Set(c.map(normalize)).size!==c.length)throw Error('invalid_columns');
  return c;
}
export function transition(original:GameState,me:Player,a:Action,now:number,id:string,randomIndex:number):GameState{
  let s=advance(original,now);
  if(a.type==='heartbeat'){
    if(!s.lobby.includes(me))return s;
    if(now-(s.presence[me]??0)<10000)return s;
    return {...s,presence:{...s.presence,[me]:now}};
  }
  if(a.type==='playoff'){
    const tied=tiedLeaders(s);
    if(s.active||s.review||tied.length<2||!tied.includes(me))throw Error('playoff_unavailable');
    if(s.playoff)return s;
    return {...s,playoff:true,lobby:[],ready:[],presence:{},config:{columns:[...DEFAULT_COLUMNS],duration:60}};
  }
  if(s.playoff&&!s.active&&!s.review){
    const tied=tiedLeaders(s);
    if(tied.length<2||!tied.includes(me))throw Error('playoff_unavailable');
    // After a playoff narrows the tied leaders, drop those no longer eligible from the lobby.
    s={...s,lobby:s.lobby.filter(p=>tied.includes(p)),ready:s.ready.filter(p=>tied.includes(p))};
  }
  if(a.type==='join'||a.type==='leave'){
    if(s.active||s.review)throw Error('round_active');
    return {...s,lobby:a.type==='join'?[...new Set([...s.lobby,me])]:s.lobby.filter(p=>p!==me),ready:s.ready.filter(p=>p!==me),presence:{...s.presence,[me]:now}};
  }
  if(a.type==='ready'||a.type==='configure'||a.type==='start'){
    if(s.active||s.review||!s.lobby.includes(me))throw Error('lobby_not_ready');
    if(a.type==='ready')return {...s,ready:a.ready?[...new Set([...s.ready,me])]:s.ready.filter(p=>p!==me)};
    if(a.type==='configure'){
      if(!(DURATIONS as readonly number[]).includes(a.duration))throw Error('invalid_duration');
      const columns=validatedColumns(a.columns);
      if(JSON.stringify(columns)===JSON.stringify(s.config.columns)&&a.duration===s.config.duration)return s;
      return {...s,config:{columns,duration:a.duration},ready:[]};
    }
    if(s.lobby.length<2||!s.lobby.every(p=>s.ready.includes(p))||(s.playoff&&s.lobby.length!==tiedLeaders(s).length))throw Error('lobby_not_ready');
    if(s.history.length>=1000)throw Error('season_limit');
    return {...s,active:{id,letter:letterFor(s,randomIndex),columns:[...s.config.columns],players:[...s.lobby],startsAt:now+2200,endsAt:now+2200+s.config.duration*1000,playoff:!!s.playoff,answers:{}}};
  }
  if(a.type==='vote'||a.type==='confirm'){
    const review=s.review;
    if(!review||review.result.id!==a.round||!review.result.players.includes(me)||review.confirmed.includes(me))throw Error('review_closed');
    if(a.type==='confirm'){
      const confirmed=[...review.confirmed,me];
      const next={...s,review:{...review,confirmed}};
      return confirmed.length===review.result.players.length?finalizeReview(next):next;
    }
    if(!review.result.players.includes(a.player)||!Number.isInteger(a.index)||a.index<0||a.index>=review.result.columns.length||!review.result.rows[a.player]?.[a.index]?.word)throw Error('invalid_vote');
    const key=cellKey(a.player,a.index);
    const voters=review.votes[key]??[];
    const votes={...review.votes,[key]:a.reject?[...new Set([...voters,me])]:voters.filter(p=>p!==me)};
    return {...s,review:{...review,votes,result:recompute(review.result,votes)}};
  }
  if(!('round' in a))throw Error('invalid_action');
  const r=s.active;
  if(!r||r.id!==a.round||!r.players.includes(me)||now<r.startsAt||now>=r.endsAt)throw Error('round_closed');
  const answers=[...(r.answers[me]??r.columns.map(()=>''))];
  if(a.type==='answer'){
    if(!Number.isInteger(a.index)||a.index<0||a.index>=r.columns.length||a.word.length>100)throw Error('invalid_answer');
    answers[a.index]=a.word;
    return {...s,active:{...r,answers:{...r.answers,[me]:answers}}};
  }
  if(a.type!=='stop'||a.answers.length!==r.columns.length||a.answers.some(w=>w.length>100))throw Error('invalid_answer');
  return closeRound(s,{...r,answers:{...r.answers,[me]:a.answers}},me,now);
}
