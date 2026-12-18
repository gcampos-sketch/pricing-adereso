import {readTicket} from './hub-gateway';
import {emptyState,isPlayer,quarter,transition,view,advance,PLAYERS,type GameState,type Action} from './team-games';
import {randomInt,randomUUID} from 'node:crypto';
import {z} from 'zod';
const action=z.discriminatedUnion('type',[
  z.object({type:z.literal('join')}),z.object({type:z.literal('leave')}),
  z.object({type:z.literal('start')}),z.object({type:z.literal('playoff')}),z.object({type:z.literal('heartbeat')}),z.object({type:z.literal('ready'),ready:z.boolean()}),
  z.object({type:z.literal('configure'),columns:z.array(z.string().max(60)).min(1).max(12),duration:z.number().int()}),
  z.object({type:z.literal('answer'),round:z.string().uuid(),index:z.number().int(),word:z.string().max(100)}),
  z.object({type:z.literal('stop'),round:z.string().uuid(),answers:z.array(z.string().max(100)).max(12)}),
  z.object({type:z.literal('vote'),round:z.string().uuid(),player:z.enum(Object.keys(PLAYERS) as [keyof typeof PLAYERS,...(keyof typeof PLAYERS)[]]),index:z.number().int(),reject:z.boolean()}),
  z.object({type:z.literal('confirm'),round:z.string().uuid()})
]);
type Version={revision:number;state:GameState};
export function createTeamGamesGateway(deps:{
  verify:(token:string,trust?:string)=>Promise<{email:string;expiresAt:number;oauthClientId?:string|undefined}|null>;
  read:(season:string)=>Promise<Version|null>;
  write:(season:string,revision:number,state:GameState)=>Promise<boolean>;
  publicOrigin?:string|undefined;
  now?:()=>number;
}){
  const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store',Vary:'Cookie'}});
  return async (request:Request):Promise<Response|null>=>{
    const url=new URL(request.url);
    if(url.pathname!=='/api/team-games'&&url.pathname!=='/api/team-games/capability')return null;
    const now=deps.now??Date.now;
    const ticket=readTicket(request);
    const identity=ticket&&await deps.verify(ticket.accessToken,ticket.trustToken);
    if(!identity||identity.expiresAt<=now()||identity.oauthClientId)return json({error:'authentication_required'},401);
    const me=identity.email;
    if(url.pathname.endsWith('/capability'))return request.method==='GET'?json({allowed:isPlayer(me)}):json({error:'method_not_allowed'},405);
    if(!isPlayer(me))return json({error:'forbidden'},403);
    if(!['GET','POST'].includes(request.method))return json({error:'method_not_allowed'},405);
    if(request.method==='POST'&&request.headers.get('origin')!==(deps.publicOrigin??url.origin))return json({error:'origin_not_allowed'},403);
    try{
      const current=quarter(now());
      const season=url.searchParams.get('season')??current;
      if(!/^20\d{2}-Q[1-4]$/.test(season)||season>current)return json({error:'invalid_season'},400);
      if(request.method==='GET'){
        for(let i=0;i<12;i++){const v=await deps.read(season)??{revision:0,state:emptyState()};const next=advance(v.state,now());if(next===v.state)return json(view(next,me,season,now(),v.revision));if(await deps.write(season,v.revision,next))return json(view(next,me,season,now(),v.revision+1));}
        return json({error:'concurrent_update'},409);
      }
      if(!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'invalid_content_type'},415);
      const reader=request.body?.getReader();if(!reader)return json({error:'invalid_action'},400);
      let bytes=0,raw='';const decoder=new TextDecoder();
      while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.length;if(bytes>8192){await reader.cancel();return json({error:'payload_too_large'},413);}raw+=decoder.decode(value,{stream:true});}
      raw+=decoder.decode();
      let parsed;try{parsed=action.safeParse(JSON.parse(raw));}catch{return json({error:'invalid_action'},400);}
      if(!parsed.success)return json({error:'invalid_action'},400);
      const id=randomUUID();
      for(let i=0;i<12;i++){
        const version=await deps.read(season)??{revision:0,state:emptyState()};
        const advanced=advance(version.state,now());
        if(advanced!==version.state){await deps.write(season,version.revision,advanced);continue;}
        if(season===current&&parsed.data.type==='playoff')return json({error:'playoff_unavailable'},409);
        if(season!==current&&!version.state.playoff&&parsed.data.type!=='playoff')return json({error:'invalid_season'},400);
        if(season===current&&parsed.data.type==='start'&&quarter(now()+242200)!==season)return json({error:'quarter_ending'},409);
        let next:GameState;
        try{next=transition(version.state,me,parsed.data as Action,now(),id,randomInt(80313433200));}catch(error){return json({error:(error as Error).message},409);}
        if(next===version.state)return json(view(next,me,season,now(),version.revision));
        if(await deps.write(season,version.revision,next))return json(view(next,me,season,now(),version.revision+1));
      }
      return json({error:'concurrent_update'},409);
    }catch{return json({error:'games_unavailable'},503);}
  };
}
