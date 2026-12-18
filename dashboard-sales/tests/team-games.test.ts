import {describe,test,expect} from 'bun:test';
import {emptyState,transition,view,quarter,score,PLAYERS,type Player,type Round,type GameState} from '../src/lib/team-games';
import {createTeamGamesGateway} from '../src/lib/team-games-gateway';
const [a,b,c]=Object.keys(PLAYERS) as Player[];
const now=Date.parse('2026-12-18T12:00:00Z');
const uuid='d6ce28a8-45a2-45ea-87d1-ec1d6dacdaf5';
const r:Round={id:uuid,letter:'A',columns:['Nombre','País','Animal','Cosa'],players:[a!,b!,c!],startsAt:now-10,answers:{[a!]:['Álvaro','Argentina','Abeja',''],[b!]:['alvaro','Australia','', 'Botella'],[c!]:['Ana','','','']}};
describe('team games',()=>{
  test('50 duplicate, 100 unique, 200 only valid answer, 0 blank or wrong letter',()=>{
    const result=score(r,a!,now);
    expect(result.rows[a!]?.map(c=>c.points)).toEqual([50,100,200,0]);
    expect(result.rows[b!]?.map(c=>c.points)).toEqual([50,100,0,0]);
    expect(result.rows[c!]?.map(c=>c.points)).toEqual([100,0,0,0]);
  });
  test('private drafts, immutable stop, shared score',()=>{
    const state={...emptyState(),active:r,lobby:r.players};
    const v=view(state,b!,'2026-Q4',now);
    expect(v.active?.myAnswers).toEqual(r.answers[b!]);
    expect(JSON.stringify(v)).not.toContain('Abeja');
    const stopped=transition(state,b!,{type:'stop',round:uuid,answers:r.answers[b!]!},now,uuid,'A');
    expect(stopped.active).toBeNull();
    expect(view(stopped,a!,'2026-Q4',now).history).toEqual(view(stopped,b!,'2026-Q4',now).history);
    expect(view(stopped,a!,'2026-Q4',now).ranking[0]?.points).toBe(350);
    expect(()=>transition(stopped,a!,{type:'answer',round:uuid,index:0,word:'Ana'},now,uuid,'A')).toThrow('round_closed');
    expect(()=>transition(stopped,c!,{type:'stop',round:uuid,answers:r.answers[c!]!},now,uuid,'A')).toThrow('round_closed');
  });
  test('synchronized lobby, freeze categories and conceal letter before start',()=>{
    let state=emptyState();
    for(const p of [a!,b!])state=transition(state,p,{type:'join'},now,uuid,'A');
    expect(()=>transition(state,a!,{type:'start',columns:['País','pais']},now,uuid,'A')).toThrow('invalid_columns');
    state=transition(state,a!,{type:'start',columns:['Animal','Comida']},now,uuid,'A');
    expect(view(state,a!,'2026-Q4',now).active?.letter).toBeNull();
    expect(view(state,b!,'2026-Q4',now+2201).active?.letter).toBe('A');
    expect(()=>transition(state,c!,{type:'join'},now,uuid,'A')).toThrow('round_active');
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
    expect((await gateway(req(a!,'/api/team-games','https://outside.test','POST')))?.status).toBe(403);
  });
  test('concurrent STOP calls reveal exactly one atomic result',async()=>{
    let version:{revision:number;state:GameState}={revision:1,state:{...emptyState(),active:r,lobby:r.players}};
    const gateway=createTeamGamesGateway({verify:async token=>({email:token,expiresAt:now+100000}),read:async()=>structuredClone(version),write:async(_season,revision,state)=>{
      await Promise.resolve();
      if(version.revision!==revision)return false;
      version={revision:revision+1,state};return true;
    },now:()=>now});
    const req=(p:Player)=>new Request('https://hub.test/api/team-games',{method:'POST',headers:{cookie:'adereso_hub_session='+encodeURIComponent(JSON.stringify({accessToken:p})),origin:'https://hub.test','Content-Type':'application/json'},body:JSON.stringify({type:'stop',round:uuid,answers:r.answers[p]})});
    const results=await Promise.all([gateway(req(a!)),gateway(req(b!))]);
    expect(results.map(x=>x?.status).sort()).toEqual([200,409]);
    expect(version.state.history.length).toBe(1);
    expect(version.state.active).toBeNull();
  });

});
