import {describe,test,expect} from 'bun:test';
import {emptyState,transition,view,quarter,score,PLAYERS,advance,cellKey,letterFor,LETTERS,leaguePoints,tiedLeaders,type Player,type Round,type GameState} from '../src/lib/team-games';
import {createTeamGamesGateway} from '../src/lib/team-games-gateway';
const [a,b,c,d]=Object.keys(PLAYERS) as [Player,Player,Player,Player,Player];
const now=Date.parse('2026-12-18T12:00:00Z');
const id='d6ce28a8-45a2-45ea-87d1-ec1d6dacdaf5';
const r:Round={id,letter:'A',columns:['Nombre','País','Animal','Cosa'],players:[a,b,c],startsAt:now-10,endsAt:now+60000,answers:{[a]:['Álvaro','Argentina','Abeja',''],[b]:['alvaro','Australia','', 'Botella'],[c]:['Ana','','','']}};
function readyLobby(players:Player[]=[a,b]){
  let s=emptyState();for(const p of players)s=transition(s,p,{type:'join'},now,id,0);
  for(const p of players)s=transition(s,p,{type:'ready',ready:true},now,id,0);return s;
}
describe('team games',()=>{
  test('50 duplicate, 100 unique, 200 only valid answer, 0 blank or wrong letter',()=>{
    const result=score(r,a,now);
    expect(result.rows[a]?.map(c=>c.points)).toEqual([50,100,200,0]);
    expect(result.rows[b]?.map(c=>c.points)).toEqual([50,100,0,0]);
    expect(result.rows[c]?.map(c=>c.points)).toEqual([100,0,0,0]);
    expect(result.global).toEqual({[a]:100,[b]:50,[c]:0});
  });
  test('private drafts, immutable stop, shared score, final confirmation only affects ranking',()=>{
    const state={...emptyState(),active:r,lobby:r.players};
    const v=view(state,b,'2026-Q4',now);
    expect(v.active?.myAnswers).toEqual(r.answers[b]);expect(JSON.stringify(v)).not.toContain('Abeja');
    let stopped=transition(state,b,{type:'stop',round:id,answers:r.answers[b]!},now,id,0);
    expect(stopped.active).toBeNull();expect(stopped.history.length).toBe(0);
    expect(view(stopped,a,'2026-Q4',now).review).toEqual(view(stopped,b,'2026-Q4',now).review);
    expect(view(stopped,a,'2026-Q4',now).ranking[0]?.points).toBe(0);
    expect(()=>transition(stopped,a,{type:'answer',round:id,index:0,word:'Ana'},now,id,0)).toThrow('round_closed');
    expect(()=>transition(stopped,c,{type:'stop',round:id,answers:r.answers[c]!},now,id,0)).toThrow('round_closed');
    for(const p of r.players)stopped=transition(stopped,p,{type:'confirm',round:id},now,id,0);
    expect(stopped.review).toBeNull();expect(stopped.history.length).toBe(1);
    expect(view(stopped,a,'2026-Q4',now).ranking[0]?.points).toBe(100);
    expect(view(stopped,a,'2026-Q4',now).ranking[0]?.raw).toBe(350);
  });
  test('majority objections recompute all points and confirmed votes are immutable',()=>{
    let s=transition({...emptyState(),active:r,lobby:r.players},b,{type:'stop',round:id,answers:r.answers[b]!},now,id,0);
    s=transition(s,b,{type:'vote',round:id,player:a,index:0,reject:true},now,id,0);
    expect(s.review?.result.rows[a]?.[0]?.points).toBe(50);
    s=transition(s,c,{type:'vote',round:id,player:a,index:0,reject:true},now,id,0);
    expect(s.review?.result.rows[a]?.[0]?.points).toBe(0);
    expect(s.review?.result.rows[b]?.[0]?.points).toBe(100);
    s=transition(s,c,{type:'vote',round:id,player:a,index:0,reject:false},now,id,0);
    expect(s.review?.result.rows[a]?.[0]?.points).toBe(50);
    s=transition(s,b,{type:'confirm',round:id},now,id,0);
    expect(()=>transition(s,b,{type:'vote',round:id,player:a,index:0,reject:false},now,id,0)).toThrow('review_closed');
    expect(()=>transition(s,d,{type:'vote',round:id,player:a,index:0,reject:true},now,id,0)).toThrow('review_closed');
  });
  test('synchronized lobby, shared config resets ready, conceal letter before start',()=>{
    let s=readyLobby();
    expect(()=>transition(s,a,{type:'configure',columns:['País','pais'],duration:30},now,id,0)).toThrow('invalid_columns');
    s=transition(s,a,{type:'configure',columns:['Animal','Comida'],duration:30},now,id,0);
    expect(s.ready).toEqual([]);expect(s.config.duration).toBe(30);
    expect(()=>transition(s,a,{type:'start'},now,id,0)).toThrow('lobby_not_ready');
    for(const p of [a,b])s=transition(s,p,{type:'ready',ready:true},now,id,0);
    s=transition(s,a,{type:'start'},now,id,0);
    expect(s.active?.endsAt).toBe(now+32200);
    expect(view(s,a,'2026-Q4',now).active?.letter).toBeNull();
    expect(view(s,b,'2026-Q4',now+2201).active?.letter).toBe('A');
    expect(()=>transition(s,c,{type:'join'},now,id,0)).toThrow('round_active');
  });
  test('inactive lobby players are removed and a heartbeat preserves presence',()=>{
    let s=readyLobby();
    s=transition(s,a,{type:'heartbeat'},now+30000,id,0);
    s=advance(s,now+46000);
    expect(s.lobby).toEqual([a]);expect(s.ready).toEqual([a]);
    expect(()=>transition(s,a,{type:'start'},now+46000,id,0)).toThrow('lobby_not_ready');
  });
  test('timer closes round and opens review, review timeout finalizes once',()=>{
    const state={...emptyState(),active:r,lobby:r.players};
    const expired=advance(state,r.endsAt);
    expect(expired.active).toBeNull();expect(expired.review?.result.stoppedBy).toBeNull();
    expect(()=>transition(state,a,{type:'answer',round:id,index:0,word:'Ana'},r.endsAt,id,0)).toThrow('round_closed');
    const final=advance(expired,r.endsAt+60000);expect(final.history.length).toBe(1);expect(final.review).toBeNull();
    expect(advance(final,r.endsAt+100000)).toBe(final);
  });
  test('letters do not repeat within each alphabet cycle',()=>{
    const base=score(r,a,now);
    let state=emptyState();const letters:string[]=[];
    for(let i=0;i<LETTERS.length;i++){const letter=letterFor(state,0);letters.push(letter);state={...state,history:[{...base,letter},...state.history]};}
    expect(new Set(letters).size).toBe(LETTERS.length);expect(letterFor(state,0)).toBe('A');
  });
  test('league scale is comparable and ties share points',()=>{
    expect(leaguePoints([a,b,c],p=>p===a?100:50).global).toEqual({[a]:100,[b]:25,[c]:25});
    expect(leaguePoints([a,b],()=>10).global).toEqual({[a]:50,[b]:50});
    expect(leaguePoints([a,b],()=>0).global).toEqual({[a]:0,[b]:0});
  });
  test('playoff only for tied leaders, all must join, playoff result leaves regular points intact',()=>{
    const tie=score({...r,players:[a,b],columns:['Nombre'],answers:{[a]:['Ana'],[b]:['Alma']}},a,now);
    let s={...emptyState(),history:[tie]};
    expect(tiedLeaders(s)).toEqual([a,b]);expect(()=>transition(s,c,{type:'playoff'},now,id,0)).toThrow('playoff_unavailable');
    s=transition(s,a,{type:'playoff'},now,id,0);
    for(const p of [a,b]){s=transition(s,p,{type:'join'},now,id,0);s=transition(s,p,{type:'ready',ready:true},now,id,0);}
    s=transition(s,a,{type:'start'},now,id,0);expect(s.active?.playoff).toBe(true);
    const round=s.active!;s=transition(s,a,{type:'stop',round:id,answers:round.columns.map(()=>round.letter+'na')},now+2500,id,0);
    for(const p of [a,b])s=transition(s,p,{type:'confirm',round:id},now+2500,id,0);
    expect(tiedLeaders(s)).toEqual([a]);expect(view(s,a,'2026-Q4',now).ranking[0]?.points).toBe(50);
    expect(view(s,a,'2026-Q4',now).ranking[0]?.playoffPoints).toBe(100);
  });
  test('quarter follows Chile, not UTC',()=>{
    expect(quarter(Date.parse('2027-01-01T01:00:00Z'))).toBe('2026-Q4');
    expect(quarter(Date.parse('2027-01-01T04:00:00Z'))).toBe('2027-Q1');
  });
  test('API rejects other corporate users and prevents cross-origin writes',async()=>{
    const gateway=createTeamGamesGateway({verify:async token=>({email:token,expiresAt:now+100000}),read:async()=>null,write:async()=>true,now:()=>now});
    const req=(email:string,path='/api/team-games',origin='https://hub.test',method='GET')=>new Request('https://hub.test'+path,{method,headers:{cookie:'adereso_hub_session='+encodeURIComponent(JSON.stringify({accessToken:email})),origin}});
    expect((await gateway(req('other@adere.so')))?.status).toBe(403);
    expect(await (await gateway(req('other@adere.so','/api/team-games/capability')))?.json()).toEqual({allowed:false});
    expect((await gateway(req(a,'/api/team-games','https://outside.test','POST')))?.status).toBe(403);
  });
  test('server persists expired round and prevents late writes',async()=>{
    let clock=r.endsAt+1;
    let version:{revision:number;state:GameState}={revision:1,state:{...emptyState(),active:r,lobby:r.players}};
    const gateway=createTeamGamesGateway({verify:async token=>({email:token,expiresAt:clock+100000}),read:async()=>structuredClone(version),write:async(_season,revision,state)=>{if(revision!==version.revision)return false;version={revision:revision+1,state};return true;},now:()=>clock});
    const req=(method='GET',body?:unknown,season='2026-Q4')=>new Request('https://hub.test/api/team-games?season='+season,{method,headers:{cookie:'adereso_hub_session='+encodeURIComponent(JSON.stringify({accessToken:a})),origin:'https://hub.test','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
    const expired=await gateway(req());expect((await expired?.json()).review.result.id).toBe(id);expect(version.revision).toBe(2);
    expect((await gateway(req('POST',{type:'answer',round:id,index:0,word:'Ana'})))?.status).toBe(409);
    clock=r.endsAt+60001;await gateway(req());expect(version.state.history.length).toBe(1);
    expect((await gateway(req('POST',{type:'join'},'2026-Q3')))?.status).toBe(400);
  });
  test('concurrent STOP calls reveal exactly one atomic review',async()=>{
    let version:{revision:number;state:GameState}={revision:1,state:{...emptyState(),active:r,lobby:r.players}};
    const gateway=createTeamGamesGateway({verify:async token=>({email:token,expiresAt:now+100000}),read:async()=>structuredClone(version),write:async(_season,revision,state)=>{
      await Promise.resolve();if(version.revision!==revision)return false;
      version={revision:revision+1,state};return true;
    },now:()=>now});
    const req=(p:Player)=>new Request('https://hub.test/api/team-games',{method:'POST',headers:{cookie:'adereso_hub_session='+encodeURIComponent(JSON.stringify({accessToken:p})),origin:'https://hub.test','Content-Type':'application/json'},body:JSON.stringify({type:'stop',round:id,answers:r.answers[p]})});
    const results=await Promise.all([gateway(req(a)),gateway(req(b))]);
    expect(results.map(x=>x?.status).sort()).toEqual([200,409]);
    expect(version.state.history.length).toBe(0);expect(version.state.review?.result.id).toBe(id);expect(version.state.active).toBeNull();
  });
});
