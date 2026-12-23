// The one the light is coming for. The lens stands beside two who push against each other, until it is plain who will lose. Then it goes round to stand behind that
// shoulder, and you see it come.
//
// Rule: one slow move and never a cut. It goes on as the light gets nearer, and back when the tide turns. It crosses over from one of them to the other only
//       from beside the two, where both are the same. It stays with whoever is hit until that is over. It looks at where the light will be a little later, or it would come too late.
// Mass: none. This says who and how far (0 beside them, 1 behind the shoulder). voyage.mjs finds the place.
import {spring,ease,turn} from './voyage.mjs'
const {hypot,min,abs,atan2}=Math,far=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),spot=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)
export const PLAIN=.15,SURE=.55,PACE=2.6,SOON=.6 // from here on somebody is losing; by here nobody doubts it (0 is halfway, 1 is in their hands); how fast the lens makes up its mind, 1/s; how far ahead it looks, s
export const losing=(at,a,b)=>{const p=far(at,a),q=far(at,b),sum=p+q;return sum>1e-6?{near:1-2*min(p,q)/sum,first:p<q}:{near:0,first:true}}
// Is the lens beside the line between them, so that both are the same to it?
export const aside=(yaw,a,b)=>{if(!Number.isFinite(yaw))return true;const o=abs(turn(atan2(b[0]-a[0],a[2]-b[2]),yaw));return o>.85&&o<2.29}
export function makeOver(){
  const near=spring(0,PACE);let who=null
  return {
    get who(){return who},get near(){return near.value},
    // met: one entry of the arena's look(), and v, how fast the place where they meet moves. me, foe: {id,x}. yaw: where the lens looks. Returns who it stands by, how far round, and whether that is somebody else than a moment ago.
    step(dt,met,me,foe,yaw){
      dt=Number.isFinite(dt)?Math.max(0,min(.1,dt)):0;let turned=false,want=0,loser=null
      if(who!==me.id&&who!==foe.id){who=me.id;near.value=0}
      if(met&&spot(met.at)&&spot(me.x)&&spot(foe.x)){
        if(met.over){const hit=met.over.side===null?null:met.who?.find(w=>w.side===met.over.side&&(w.id===me.id||w.id===foe.id));if(hit){loser=hit.id;want=1}}
        else{const v=spot(met.v)?met.v:[0,0,0],q=losing(met.at.map((x,k)=>x+v[k]*SOON),me.x,foe.x);loser=q.first?me.id:foe.id;want=ease((q.near-PLAIN)/(SURE-PLAIN))}
      }
      if(want>0&&loser!==who){if(near.value<.04&&aside(yaw,me.x,foe.x)){who=loser;turned=true;near.value=0}want=0}
      return {who,near:near.step(want,dt),turned}
    },
    drop(){who=null;near.value=0},
  }
}
