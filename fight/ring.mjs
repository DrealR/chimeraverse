// Where the lens stands while you wait at the door. It does not fly there. A ring of places round the two of them is
// tried, what each would show is worked out, and the lens is simply there from the first picture on.
//
// Rule: both of them in the open, from head to foot, beside each other, big enough to read. Then as little as possible right before the glass,
//       and as much as possible of what fills it standing in the light: sky, sea, and walls turned to the sun with nothing between.
//       The blow that has just landed throws them apart, so a place counts for more if the same look still holds both of them from close by a moment later.
import {lens,hold2,opening} from './voyage.mjs'
import {CELL} from './city.mjs'
import {clearing} from './clearing.mjs'
const {hypot,max,min,PI,sign,abs}=Math,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>a.map((v,k)=>v-b[k])
export const ROUND=24,TILTS=[.12,-.08,-.28,-.5] // places round them, and how far up or down each one looks
const TALL=4.16,SEE=[-.45,-.2,.05,.3,.46],SPOTS=[-.86,-.5,-.17,.17,.5,.86],NEAR=14,FAR=150,HALF=.7,SIDE=1.25 // half of how wide a body is, elbows in, and half of what it needs to be seen beside another
const LIFTS=[0,.25,.5,.75] // how much lower than the middle the lens stands, in half pictures: they stand that much higher in it
// Everything loose, laid flat once for a whole search. A big fight has two thousand blocks in the air, and a search tries hundreds of places:
// walking all of them again for each place made the door wait for seconds. most: the largest a block can be drawn, half of it.
const packs=new WeakSet,pack=loose=>{if(packs.has(loose))return loose;const at=new Float64Array(loose.length*4);let most=0;loose.forEach((q,i)=>{at[i*4]=q[0];at[i*4+1]=q[1];at[i*4+2]=q[2];most=max(most,(at[i*4+3]=q[3])*.6)});const all={at,most};packs.add(all);return all}
// What a place shows. solid: is there a block at this point. loose: every block in the air, [x,y,z,size]: those near the glass and before the two are drawn small (clearing.mjs), and count as they are drawn. sun: the way to it.
// under: the places on the page that words and the pin stand on, [left,right,bottom,top] from -1 to 1. Nobody may stand behind those.
export function shows(shot,{h,r,solid,loose=[],sun,aspect,under=[]},enough=-1/0){
  const {eye,f,r:right}=lens(shot),up=[right[1]*f[2]-right[2]*f[1],right[2]*f[0]-right[0]*f[2],right[0]*f[1]-right[1]*f[0]],{tx,ty}=opening(0,aspect)
  const free=[[0,0,0],[1.5,0,0],[-1.5,0,0],[0,1.5,0],[0,-1.5,0],[0,0,1.5],[0,0,-1.5]].every(d=>!solid(eye.map((v,k)=>v+d[k])))&&eye[1]>2
  // Only what a look from here can meet: no farther than the farthest of what is looked at, and not behind the lens. Asked for when the first look gets past the walls.
  let flying=null;const fly=()=>{const {at,most}=pack(loose),small=clearing(eye,[h,r]),far=max(NEAR,...[h,r].map(p=>hypot(...sub(p,eye))+TALL)),reach=far*far+most*most+1,out=[]
    for(let i=0;i<at.length;i+=4){const x=at[i]-eye[0],y=at[i+1]-eye[1],z=at[i+2]-eye[2];if(x*x+y*y+z*z>reach||x*f[0]+y*f[1]+z*f[2]<=-most)continue;const s=at[i+3]*.6*small(at[i],at[i+1],at[i+2]),d=[x,y,z];if(s>0&&dot(d,f)>-s)out.push({d,s})}return out}
  const air=(d,l)=>(flying??=fly()).some(q=>{const m=dot(q.d,d);return m>0&&m<l&&dot(q.d,q.d)-m*m<q.s*q.s})
  // From wall to wall: goes from block to block along the ray, so nothing thin is stepped over.
  const wall=(from,d,most)=>{const st=d.map(v=>v<0?-1:1),tm=from.map((v,k)=>{const c=Math.floor(v/CELL)*CELL;return abs((d[k]<0?c-v:c+CELL-v)/(d[k]||1e-9))}),x=[...from];let t=0,k=0;while(t<most){if(solid(x))return {t,k};k=tm[0]<tm[1]?tm[0]<tm[2]?0:2:tm[1]<tm[2]?1:2;t=tm[k];tm[k]+=CELL/abs(d[k]||1e-9);for(let i=0;i<3;i++)x[i]=from[i]+d[i]*(t+1e-4)}return null}
  const who=[h,r].map(p=>{let open=0;for(const k of SEE){const v=[p[0]-eye[0],p[1]+k*TALL-eye[1],p[2]-eye[2]],z=dot(v,f),l=hypot(...v),d=v.map(q=>q/l);const X=dot(v,right)/z/tx,Y=dot(v,up)/z/ty,wide=HALF/z/tx,tall=HALF/z/ty
    if(z>.5&&abs(X)<.94&&abs(Y)<.94&&!under.some(q=>X>q[0]-wide&&X<q[1]+wide&&Y>q[2]-tall&&Y<q[3]+tall)&&!wall(eye,d,l-1.2)&&!air(d,l-1.2))open++}return {open:open/SEE.length,X:dot(sub(p,eye),right)/max(.5,dot(sub(p,eye),f)),wide:SIDE/max(.5,dot(sub(p,eye),f)),tall:TALL/max(.5,dot(sub(p,eye),f))/ty/2}})
  const beside=min(1,abs(who[0].X-who[1].X)/(who[0].wide+who[1].wide)) // 1: neither of them covers the other
  if(worth({free,who,beside,near:0,lit:1})<enough)return null // no picture of this place could be good enough
  const close=min(NEAR,...[h,r].map(p=>hypot(...sub(p,eye))-1)) // a wall behind them is no wall before the glass, however close they stand
  let near=0,lit=0;for(const a of SPOTS)for(const b of SPOTS){const v=f.map((q,k)=>q+right[k]*a*tx+up[k]*b*ty),l=hypot(...v),d=v.map(q=>q/l),hit=wall(eye,d,FAR);if(hit?.t<close||air(d,close))near++
    if(!hit||hit.k===1&&d[1]<0&&eye[1]+d[1]*hit.t<1)lit++;else if(-sign(d[hit.k])*sun[hit.k]>.05&&!wall(eye.map((q,k)=>q+d[k]*(hit.t-.05)),sun,40))lit++}
  const n=Math.pow(SPOTS.length,2);return {free,who,beside,near:near/n,lit:lit/n}
}
// How large the first of them stays when they are where they will be, for a look this way: all of it from about a third of the picture's height on.
const LATER=3,lasts=(soon,yaw,tilt,tx,ty)=>soon?LATER*min(1,TALL/(2*ty*hold2(...soon,yaw,tilt,tx,ty,90).back)/.35):0
export const worth=q=>(q.free?0:-9)+3.5*(q.beside??1)+6*q.who.reduce((s,w)=>s+w.open,0)+2*min(.2,q.who[0].tall)/.2+min(.12,q.who[1].tall)/.12-2.5*q.near-12*max(0,q.near-.08)+1.6*q.lit
// Both of them there from head to foot, beside each other, with nothing before them, and large enough to be read as two people.
export const readable=q=>q.beside>.8&&q.who.every(w=>w.open===1&&w.tall>=.12)
// A lens at one of these places: which way it looks, and how much lower than the middle it stands.
export function stand(h,r,yaw,tilt,aspect,lift=0){const {tx,ty}=opening(0,aspect),at=hold2(h,r,yaw,tilt,tx,ty),D=at.back,eye=at.eye.map((e,k)=>e-at.U[k]*lift*ty*D);return {x:eye.map((e,k)=>e+at.f[k]*D-at.R[k]*D*.13-(k===1?D*.1:0)),yaw,tilt,lean:0,dist:D,wide:0,side:1,spin:0}}
// Mass: the first look once you are in, laid by hand. The door shows both of them. Then one cut, to a place close behind the one who is yours, with lit walls
// behind them and nothing in the way of either for the next four seconds. Everybody comes in at the same moment of the same fight, so one place
// per shape of the picture is enough. It holds for that moment only: `tick` of the fight, and `most` ticks after it. [yaw, tilt] When the law of a fight changes, so does the fight: opening.look.mjs and opening.pick.mjs find both again.
export const INSIDE=Object.freeze({spark:{tick:360,most:60,tall:[5.1,.2],broad:[3.9,0]}})
export const inside=(key,tick,aspect)=>{const q=INSIDE[key];return q&&tick>=q.tick&&tick<=q.tick+q.most?q[aspect<1?'tall':'broad']:null}
// h, r: the two of them. soon: the two of them a moment later, if that is known. The best of all these places, as a shot.
export function ring({h,r,solid,loose,sun,aspect,under=[],soon=null}){
  const {tx,ty}=opening(0,aspect),q={h,r,solid,loose:pack(loose??[]),sun,aspect,under};let best=null,most=-1/0
  for(const tilt of TILTS)for(let i=0;i<ROUND;i++){const yaw=(i/ROUND*2-1)*PI,more=lasts(soon,yaw,tilt,tx,ty)
    for(const lift of under.length?LIFTS:[0]){const shot=stand(h,r,yaw,tilt,aspect,lift),seen=shows(shot,q,most-more),w=seen?worth(seen)+more:-1/0;if(w>most){most=w;best=shot}}}
  return best
}
