// Three small things about standing in the square, so the Games need nothing but the town they lie in.
import {show} from '../people/body.mjs'
import {lively} from '../people/on.mjs'
// Where a hand points, on keys or on a pad.
export function direction({keys,pad,stick}){const k=name=>Number(keys.has(name));return [k('KeyD')-k('KeyA')+pad.x+(stick?.x??0),k('KeyW')-k('KeyS')+pad.y+(stick?.y??0)]}
// Four ways to lean, four answers. The hand has to be at rest first, so nobody who only walks by has said anything.
export function choice(actions){let ready=false
  return (x,y)=>{if(Math.hypot(x,y)<.24)ready=true
    if(!ready||Math.max(Math.abs(x),Math.abs(y))<.61||Math.abs(Math.abs(x)-Math.abs(y))<.2)return null
    ready=false;return actions[Math.abs(x)>Math.abs(y)?x<0?0:1:y>0?2:3]??null}}
// The arrows of a pad, for whoever watches: up, down, left, right, short. Said when it is let go, because right kept down means leave.
export const BRIEF=.45
export function crossed(){let which=-1,since=0;const WORDS=['in','all','left','right']
  return (b,dt,open)=>{const now=b?b.findIndex(Boolean):-1;if(now===which){since+=dt;return null}
    const said=open&&now<0&&which>=0&&since<BRIEF?WORDS[which]:null;which=now;since=now<0||open?0:BRIEF;return said}}
// The people of the square rest while you are away, and wear the same light when you come back.
export function pauseSquare(){const prior=show.seen,on=lively.on;show.seen=null;lively.on=false;return ()=>{if(show.seen===null)show.seen=prior;lively.on=on}}
