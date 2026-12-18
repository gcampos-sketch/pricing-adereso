import type {SupabaseClient} from '@supabase/supabase-js';
import {supabaseAdmin} from '../integrations/supabase/client.server';
import {verifyHubIdentity} from './hub-auth.server';
import {createTeamGamesGateway} from './team-games-gateway';
import type {GameState} from './team-games';
const db=supabaseAdmin as unknown as SupabaseClient;
export const handleTeamGamesRequest=createTeamGamesGateway({
  verify:verifyHubIdentity,
  publicOrigin:process.env['RENDER_EXTERNAL_URL'],
  read:async season=>{
    const {data,error}=await db.from('hub_team_games').select('revision,state').eq('season',season).maybeSingle();
    if(error)throw Error('storage_unavailable');
    return data as {revision:number;state:GameState}|null;
  },
  write:async(season,revision,state)=>{
    if(revision===0){
      const {error}=await db.from('hub_team_games').insert({season,revision:1,state});
      if(error&&error.code!=='23505')throw Error('storage_unavailable');
      return !error;
    }
    const {data,error}=await db.from('hub_team_games').update({state,revision:revision+1}).eq('season',season).eq('revision',revision).select('revision').maybeSingle();
    if(error)throw Error('storage_unavailable');
    return !!data;
  }
});
