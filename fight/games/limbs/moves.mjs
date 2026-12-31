// Which limb, and when. Ra keeps this.
// A body goes from one pose to the next along its own path: the drawing can only blend two poses, so a new wish
// waits until the last one has arrived (at most a few hundredths of a second). That is why nothing ever jumps.
import {at,BAKED} from './poses.mjs'
import {will} from '../../own-bodies/first.mjs'
const {min,max,hypot,sin,cos,PI}=Math,ease=k=>k*k*(3-2*k)
// wind up, land, and what the whole body does with it: flip is a somersault, spin a full turn on the spot.
export const MOVES=[
 {name:'straight',wind:'cockR',hit:'jabR'},{name:'round kick',wind:'chamber',hit:'round',spin:1},{name:'cross',wind:'cockL',hit:'jabL'},
 {name:'uppercut',wind:'cockR',hit:'upper'},{name:'axe kick',wind:'tuck',hit:'axe',flip:1},{name:'hook',wind:'cockR',hit:'hook'},{name:'flying kick',wind:'chamber',hit:'flying'},
 {name:'back fist',wind:'cockL',hit:'hook',spin:-1},{name:'front kick',wind:'chamber',hit:'kick'}]
/** The n-th blow of a body. Never the same twice, and all nine within nine blows. */
export const moveOf=(i,n)=>MOVES[(i*4+n*4)%MOVES.length]
const fresh=time=>({a:0,b:0,k:1,time,n:0,act:null,move:MOVES[0],hit:-9,flip:-9,way:1,fast:0,mine:new WeakSet})
const minds=new WeakMap
/** What this body wants to look like now. -1: whatever its feet are doing. */
export function wish(f,b,m,time,s){
 const act=f.act
 if(act&&act!==s.act){s.act=act;if(act.kind==='strike'){s.n++;s.move=moveOf(f.i,s.n)}}
 if(!act)s.act=null
 const struck=f.struck?time-f.struck.time:9,swung=f.swung?time-f.swung.time:9
 if(f.down>0&&struck<1.4)return at(f.struck.sends?(struck<.22?'arched':'tuck'):s.n%2?'bent':'arched')
 if(act?.kind==='strike')return at(act.live?s.move.hit:s.move.wind)
 if(act)return at('grab')
 if(swung<.2)return at(s.move.hit)
 if(struck<.26){const front=f.struck.way[0]*sin(b.yaw??0)+f.struck.way[2]*cos(b.yaw??0)<0;return at(front===(f.i+Math.round(f.struck.time*120))%2>0?'bent':'arched')}
 if(f.hold)return at('grab')
 if(f.guard>=0)return at('guard')
 if(time-s.flip<.5)return at('tuck')
 if(b.flight>.08){const own=will(f,time);if(own.load>.3)return at(f.i%2?'bent':'tuck');if(own.go>.35)return at('dash');const v=hypot(...f.v);if(v>34)return at('dash');return at(sin(time*1.7+f.i*2.3)>0?'glide':'sail')}
 return -1
}
const PACE={strike:16,hit:19,calm:5}
/** One step along the path. Returns [from, to, how far] for the drawing, or null while the feet lead. */
export function limbs(f,b,m,time){
 let s=minds.get(f);if(!s||time<s.time||time-s.time>1)minds.set(f,s=fresh(time))
 const dt=min(.05,max(0,time-s.time));s.time=time
 const v=hypot(...f.v);if(v>62&&s.fast<30&&time-s.flip>2.6&&(f.i+Math.floor(time))%2===0){s.flip=time;s.way=(f.i+Math.floor(time))%4<2?1:-1}s.fast+=(v-s.fast)*min(1,dt*6)
 let want=wish(f,b,m,time,s);if(m.wing+m.car>.0001||want<0)want=0
 if(want!==s.b){if(s.k>=1){s.a=s.b;s.b=want;s.k=0}else if(want===s.a){[s.a,s.b]=[s.b,s.a];s.k=1-s.k}}
 const own=will(f,time),struck=f.struck&&time-f.struck.time<.1,hurry=want!==s.b||struck||own.load>.3||own.go>.35||f.act?.live||f.swung&&time-f.swung.time<.1
 s.k=min(1,s.k+dt*(hurry?PACE.hit:f.act?PACE.strike:PACE.calm))
 if(s.a===0&&s.b===0||s.b===0&&s.k>=1)return null
 return [s.a,s.b,ease(s.k)]
}
/** Whole turns: the spin of a round kick, the somersault of an axe kick, a flip on the way in. Calm eyes get none. */
export function whole(f,time,calm=false){
 const s=minds.get(f);if(!s||calm||f.down>0)return {flip:0,spin:0}
 let flip=0,spin=0;const act=f.act?.kind==='strike'?f.act:null,swung=f.swung?time-f.swung.time:9
 if(act&&(s.move.spin||s.move.flip)){const k=act.live?1:ease(min(1,(act.age??0)/max(.05,act.ready||.28)));spin=2*PI*k*(s.move.spin??0);flip=2*PI*k*(s.move.flip??0)}
 else if(time-s.flip<.5&&swung>.2)flip=2*PI*ease((time-s.flip)/.5)*s.way
 return {flip,spin}
}
/** The pose to draw. While a machine folds into a car or a jet it folds from wherever its limbs are. */
export function posed(l,row){
 if(!l)return row
 if(row[0]===0&&row[1]===1&&l[2]>=1)return [l[1],1,row[2]]
 return row[1]>=1&&row[1]<=10?row:l
}
