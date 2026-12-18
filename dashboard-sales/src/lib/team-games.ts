export const PLAYERS = {
  'hchan@adere.so':'Holly', 'jcrodriguez@adere.so':'Juan Carlos',
  'asanchez@adere.so':'Andrés', 'gpandolfo@adere.so':'Giordano', 'gcampos@adere.so':'Gonzalo',
} as const;
export type Player = keyof typeof PLAYERS;
export const DEFAULT_COLUMNS = ['Nombre o apellido','País o ciudad','Fruta o verdura','Algo de Adereso','Película o canción','Animal o cosa'];
export const LETTERS = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ';
export function isPlayer(email: string): email is Player { return Object.hasOwn(PLAYERS,email); }
export function quarter(now = Date.now()) {
  const parts = new Intl.DateTimeFormat('en-US',{timeZone:'America/Coyhaique',year:'numeric',month:'numeric'}).formatToParts(now);
  return parts.find(p=>p.type==='year')!.value+'-Q'+Math.ceil(Number(parts.find(p=>p.type==='month')!.value)/3);
}
export type Cell = { word:string; points:number };
export type RoundResult = { id:string; letter:string; columns:string[]; players:Player[]; rows:Partial<Record<Player,Cell[]>>; stoppedBy:Player; endedAt:number };
export type Round = { id:string; letter:string; columns:string[]; players:Player[]; startsAt:number; answers:Partial<Record<Player,string[]>> };
export type GameState = { lobby:Player[]; active:Round|null; history:RoundResult[] };
export const emptyState = ():GameState => ({lobby:[],active:null,history:[]});
export function normalize(s:string) { return s.trim().toLocaleLowerCase('es').replace(/ñ/g,'\u0001').normalize('NFD').replace(/\p{M}/gu,'').replace(/\u0001/g,'ñ').replace(/\s+/g,' '); }
export function score(round:Round, stoppedBy:Player, now:number):RoundResult {
  const valid = (word:string) => !!word && normalize(word).startsWith(normalize(round.letter));
  const rows:RoundResult['rows']={};
  for(const p of round.players)rows[p]=round.columns.map((_,i)=>{
    const word=(round.answers[p]?.[i]??'').trim();
    const all=round.players.map(u=>normalize(round.answers[u]?.[i]??'')).filter(valid);
    return {word,points:!valid(normalize(word))?0:all.length===1?200:all.filter(a=>a===normalize(word)).length>1?50:100};
  });
  return {id:round.id,letter:round.letter,columns:round.columns,players:round.players,rows,stoppedBy,endedAt:now};
}
export type GameView = { revision:number; season:string; me:Player; lobby:Player[]; active:(Omit<Round,'answers'|'letter'> & { letter:string|null; myAnswers:string[] })|null; history:RoundResult[]; ranking:{player:Player;points:number;rounds:number}[]; now:number };
export function view(s:GameState,me:Player,season:string,now:number,revision=0):GameView{
  const active=s.active;
  return {revision,season,me,lobby:s.lobby,active:active?{id:active.id,letter:now>=active.startsAt?active.letter:null,columns:active.columns,players:active.players,startsAt:active.startsAt,myAnswers:active.answers[me]??active.columns.map(()=> '')}:null,
    history:s.history,ranking:(Object.keys(PLAYERS) as Player[]).map(player=>({player,points:s.history.reduce((n,r)=>n+(r.rows[player]??[]).reduce((k,c)=>k+c.points,0),0),rounds:s.history.filter(r=>r.players.includes(player)).length})).sort((a,b)=>b.points-a.points),now};
}
export type Action = { type:'join'|'leave' }|{type:'start';columns:string[]}|{type:'answer';round:string;index:number;word:string}|{type:'stop';round:string;answers:string[]};
export function transition(s:GameState,me:Player,a:Action,now:number,id:string,letter:string):GameState {
  if(a.type==='join'||a.type==='leave'){
    if(s.active)throw Error('round_active');
    return {...s,lobby:a.type==='join'?[...new Set([...s.lobby,me])]:s.lobby.filter(p=>p!==me)};
  }
  if(a.type==='start'){
    if(s.active||!s.lobby.includes(me)||s.lobby.length<2)throw Error('lobby_not_ready');
    if(s.history.length>=1000)throw Error('season_limit');
    const columns=a.columns.map(c=>c.trim());
    if(columns.length<1||columns.length>12||columns.some(c=>!c||c.length>60)||new Set(columns.map(normalize)).size!==columns.length)throw Error('invalid_columns');
    return {...s,active:{id,letter,columns,players:[...s.lobby],startsAt:now+2200,answers:{}}};
  }
  if(!('round' in a))throw Error('invalid_action');
  const r=s.active;
  if(!r||r.id!==a.round||!r.players.includes(me)||now<r.startsAt)throw Error('round_closed');
  const answers=[...(r.answers[me]??r.columns.map(()=>''))];
  if(a.type==='answer'){
    if(!Number.isInteger(a.index)||a.index<0||a.index>=r.columns.length||a.word.length>100)throw Error('invalid_answer');
    answers[a.index]=a.word;
    return {...s,active:{...r,answers:{...r.answers,[me]:answers}}};
  }
  if(a.type!=='stop'||a.answers.length!==r.columns.length||a.answers.some(w=>w.length>100))throw Error('invalid_answer');
  const result=score({...r,answers:{...r.answers,[me]:a.answers}},me,now);
  return {...s,active:null,history:[result,...s.history]};
}
