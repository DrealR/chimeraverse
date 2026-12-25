// A planet with a hole through it. A pure clock: how old the hole is goes in, how the planet looks comes out.
// The same age gives the same picture, so going back five seconds closes the cracks again.
//
// Rule: what holds it together lets go along lines, and a line runs until it meets another. The light in the lines is the light
//       that went in. It has ten seconds to get out. Then the pieces are free, and nothing is lost: every piece knows its way home.
const {min,max,exp,sin,cos,sqrt,hypot,PI,floor,acos}=Math
export const WHITE=10        // s from the hole to the middle of the white
export const APART=60        // s after the hole they turn round by themselves
export const BACK=8          // s they need to be one again
export const LIGHT=1.2e7     // J of somebody's own light that turn them round sooner
export const TURN=9.2        // s: from here on the white is thick enough to hide a change of place
const ease=t=>{t=max(0,min(1,t));return t*t*(3-2*t)},ramp=(t,a,b)=>ease((t-a)/(b-a))
const unit=a=>{const l=hypot(...a)||1;return a.map(v=>v/l)},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
// A state is {age, mend, ...}. mend: null while it comes apart, else s since the pieces turned round.
export function crack(q){
  if(!q)return WHOLE
  const t=max(0,q.age),m=q.mend==null?null:max(0,min(BACK,q.mend)),home=m===null?0:ramp(m,.3,BACK-.6),still=1-home
  const web=ramp(t,.25,7.4),beat=1-.14*(1-sin(t*(3+t*.9)))*(1-ramp(t,8.6,WHITE)),after=max(0,t-WHITE)
  const white=min(1,ramp(t,8.9,9.75)*(t<WHITE+.35?1:exp(-(t-WHITE-.35)*1.7)))
  const cool=t<WHITE?1:.34+.66*exp(-after/9)
  const lift=(.10*ramp(t,5.6,9.4)+.62*(1-exp(-after/3.2))+.28*min(1,after/45))*still
  return {
    web:web*(m===null?1:1-ramp(m,BACK*.5,BACK)),light:ramp(t,.1,8.2)*(t<WHITE?beat:1)*cool*(m===null?1:1-.8*home+(.8*ramp(m,BACK-1.6,BACK-.5))*(1-ramp(m,BACK-.5,BACK))),
    sea:ramp(t,1.6,9)*still,dark:.80*ramp(t,.15,3)*(t<WHITE?1:exp(-after*.8)),stones:ramp(t,2.6,6)*(1-ramp(t,WHITE,WHITE+.4)),lift,
    white,hush:ramp(t,9.5,10.2)*(1-ramp(t,11.3,12.4)),drift:after*still,home
  }
}
export const WHOLE=Object.freeze({web:0,light:0,sea:0,dark:0,stones:0,lift:0,white:0,hush:0,drift:0,home:0})
export const gone=q=>!!q&&q.age>=TURN&&(q.mend==null||q.mend<BACK-.6) // nothing to stand on
// One step of its time. Returns what just happened: null, 'breaks', 'mends', 'whole'.
export function tick(q,dt){
  const was=q.age;q.age+=dt
  if(q.mend!=null){q.mend+=dt;return q.mend>=BACK?'whole':null}
  if(was<WHITE&&q.age>=WHITE)return 'breaks'
  if(q.age>=WHITE+2.5&&(q.age>=APART||q.given>=LIGHT)){q.mend=0;q.how=q.given>=LIGHT?'light':'itself';return 'mends'}
  return null
}
// Where a line goes into a ball and where it comes out: the two ways along it, in metres, or null. `at` is the middle.
export function pierce(from,dir,at,R){const o=[from[0]-at[0],from[1]-at[1],from[2]-at[2]],b=dot(o,dir),c=dot(o,o)-R*R,D=b*b-c;if(D<=0)return null;const s=sqrt(D);return -b+s<=0?null:[max(0,-b-s),-b+s]}

// The town under it. Columns of light stand up out of the ground, one after another and nearer each time, until the white. Places and times from numbers alone.
const odd=n=>{const v=sin(n*127.1+3.7)*43758.5453;return v-floor(v)}
export const COLUMNS=Object.freeze(Array.from({length:22},(_,k)=>{const a=k*2.39996+odd(k)*.5,far=k%3===0?26+44*odd(k+40):52+190*odd(k+80);return Object.freeze({at:1.7+k*.33+.15*odd(k+9),x:cos(a)*far,z:sin(a)*far,r:1.7+2.6*odd(k+20)+k*.05,k})}))
// The lines in the ground go out from where the light went in, star-like, with a bend at every joint.
export const VEINS=Object.freeze(Array.from({length:13},(_,k)=>{let a=k/13*2*PI+(odd(k+3)-.5)*.35,r=2;const p=[[0,0]];let x=0,z=0;for(let n=0;n<11;n++){const l=6+n*3.4+6*odd(k*17+n);a+=(odd(k*31+n*7)-.5)*.95;x+=cos(a)*l;z+=sin(a)*l;p.push([x,z]);r+=l}return Object.freeze({p:Object.freeze(p.map(Object.freeze)),long:r,k})}))

// The pieces: a ball cut by a set of middles. Every place belongs to the middle nearest to it. The hole and its far side have small ones, the rest are large.
export const PIECES=22
export function pieces(hole=[0,1,0],out=[0,-1,0],n=PIECES){
  const list=[],h=unit(hole),o=unit(out),near=(c,k,i)=>{const s=unit([odd(i+1)-.5,odd(i+2)-.5,odd(i+3)-.5]);return unit(c.map((v,j)=>v+s[j]*k))}
  for(let i=0;i<n;i++){const y=1-(i+.5)/n*2,a=i*2.399963+odd(i+60)*.6,r=sqrt(1-y*y);let d=unit([cos(a)*r,y,sin(a)*r]);if(i%6===1)d=near(h,.95,i*3);if(i%6===4)d=near(o,.95,i*3);list.push(d)}
  return list
}
// How far one piece has gone from the middle, in radii, and how far it has turned. The small ones fly further.
export function flown(q,k,d){const c=q.lift===undefined?crack(q):q,v=.55+.9*odd(k+5),burst=1-exp(-c.drift/7);return {out:c.lift*(.08+.17*v)+burst*.17*v+.0012*c.drift*v,turn:(c.drift*(.02+.05*odd(k+8))+c.lift*.12)*(1-c.home)*(k&1?1:-1),axis:unit([odd(k+11)-.5,odd(k+12)-.5,odd(k+13)-.5]),way:d}}
