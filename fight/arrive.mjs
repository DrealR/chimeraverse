// Arriving in the city: where the lens hangs before you press, how it comes down, and when the city is yours. No page and no picture in here.
//
// Rule: you come down by the game's own fall. This only says from how high, and what the lens shows on the way.
// Rule: your hands are yours when your feet touch. What was held from before the press counts for nothing until it was let go once.
// Rule: whoever wants less motion never falls and never flies: the picture stands still, and fades into the one from the quay.
// Mass: the distance, the angle and the times, chosen for the eye.
import {ease,forward,lens,turn} from './voyage.mjs'
const {min,max,sin,hypot,exp,log,PI}=Math,add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),sub=(a,b)=>a.map((v,i)=>v-b[i]),len=v=>hypot(...v),mix=(a,b,t)=>a+(b-a)*t
export const HANG=Object.freeze({far:235,up:74,aim:46,over:16,sway:.16,slow:.075,wide:.1}) // m from the quay, m over it, m into the city and m up: what it looks at. How far and how slowly it drifts from side to side
export const DROP=17.7,SPEED=8 // m over the quay and m/s down when you press: that is a second and a quarter in the air
export const DOWN=1.55,LAST=2.6,SOON=.2,FADE=.45 // s: the lens is with you. The longest anybody waits. No landing before this. The soft change of picture
// Where the lens hangs. yaw: the way it looks, into the city. t: s since it began.
export function above({spot,yaw,t=0,calm=false}){
  const a=yaw+(calm?0:HANG.sway*sin(t*HANG.slow)),f=[sin(a),0,-Math.cos(a)],eye=add([spot[0],spot[1]+HANG.up,spot[2]],f,-HANG.far),aim=add([spot[0],spot[1]+HANG.over,spot[2]],[sin(yaw),0,-Math.cos(yaw)],HANG.aim),d=sub(aim,eye),l=len(d)
  return {x:eye,yaw:Math.atan2(d[0],-d[2]),tilt:Math.asin(d[1]/l),dist:0,wide:HANG.wide,lean:0,side:0}
}
// The way down: the eye comes as much nearer in every moment, so it is quick from far off and gentle at the end. from: the hanging shot. own: the player's own camera, and u=1 is that.
export function coming({spot,from,own,t}){
  const u=ease(t/DOWN);if(u>=1)return own;const E=lens(own).eye,a=sub(from.x,spot),b=sub(E,spot),la=len(a),lb=len(b),k=(1-exp(-u*log(la/lb)))/(1-lb/la) // k: how much of the way is behind it
  const w=ease(t/DOWN*1.25)
  return {x:add(spot,a.map((v,i)=>mix(v,b[i],k))),yaw:from.yaw+turn(from.yaw,own.yaw)*w,tilt:mix(from.tilt,own.tilt,w),dist:0,wide:mix(from.wide,own.wide,u),lean:mix(0,own.lean??0,u),side:0}
}
// Which way to look at the quay from: the one with a free line down to it, nothing solid round the lens, and as much city as possible behind it. solid(p): whether something stands at p.
export function wayIn({spot,solid,ways=32}){
  const free=yaw=>{const {x}=above({spot,yaw,calm:true}),to=add(spot,[0,2.2,0]),d=sub(to,x),l=len(d);for(let s=0;s<l-7;s+=2)if(solid(add(x,d,s/l)))return false;return true}
  const city=yaw=>{let n=0;for(let s=12;s<190;s+=6)for(const side of [-28,-14,0,14,28])for(const h of [8,20,34])if(solid(add(add([spot[0],h,spot[2]],[sin(yaw),0,-Math.cos(yaw)],s),[Math.cos(yaw),0,sin(yaw)],side)))n++;return n}
  let best=null;for(let i=0;i<ways;i++){const yaw=i/ways*2*PI,v=city(yaw)+(free(yaw)?1e4:0);if(!best||v>best.v)best={yaw,v}}
  return best.yaw
}
// Which way your own camera looks once you stand there. yaw: the way you came in. tilt(yaw): how your camera would look if it stood that way. solid(p): whether something stands at p.
const LEVEL=-.24,open=(spot,solid,a)=>{let n=0;for(const b of [-.4,-.2,0,.2,.4]){let s=1;while(s<30&&!solid(add([spot[0],spot[1]+2,spot[2]],[sin(a+b),0,-Math.cos(a+b)],s)))s++;n+=s}return n/150} // LEVEL: steeper than this it looks at the floor. open: how far the view ahead is free, 0 to 1
export function stand({spot,yaw,tilt,solid,ways=32}){
  let best=null;for(let i=0;i<ways;i++){const a=yaw+(i%2?-1:1)*Math.ceil(i/2)/ways*2*PI,v=3*max(0,LEVEL-tilt(a))+Math.abs(turn(yaw,a))*.6-.8*open(spot,solid,a);if(!best||v<best.v-1e-9)best={a,v}}
  return best.a
}
// How far up you may begin: under whatever stands over the quay.
export function room(spot,solid,most=DROP){for(let h=2;h<=most+2;h+=.5)if(solid(add(spot,[0,h,0])))return max(0,h-3);return most}
// The one clock of an arrival. wait: over the city. fall: on the way. fade: the same without motion. done: it is over. hands: whether you steer.
export function makeArrival(){
  let phase='wait',t=0,hands=false
  return {
    get phase(){return phase},get t(){return t},get hands(){return hands},
    start(calm){if(phase!=='wait')return false;phase=calm?'fade':'fall';t=0;return true},
    // Once for every step of the law. Answers true in the step your feet touch.
    step(dt,foot){
      if(phase==='wait'||phase==='done')return false;t+=dt;const now=!hands&&(phase==='fade'?t>=SOON:t>=SOON&&foot||t>=LAST);if(now)hands=true
      if(hands&&(phase==='fade'?t>=FADE:t>=DOWN))phase='done'
      return now
    }
  }
}
export const STILL=Object.freeze({move:Object.freeze([0,0,0]),boost:false,stroke:null,guard:false,power:null,target:null,grab:null,throw:null,lean:null,tilt:null,gather:false,bear:false,will:false,act:null,mate:null,call:null,let:false})
export const WALKS=/^(?:Key[WASD]|Arrow\w+|Shift(?:Left|Right))$/ // keys that may already be down when you land: then you walk at once
