// Where a beam goes: to the place under the dot. Pure. The same numbers in, the same numbers out.
//
//   meets(q)          what lies under the dot: a wall, the sea, or far open air
//   leads(q)          where somebody will be when your light gets there
//   pull(off,...)     how much somebody marked draws the aim, from how far the look is off them. 0 past PULL.none
//   swings(q,want,…)  how hands full of light turn: at once in the first moment, then with their weight
//   goes / bends      how far light flies in one step, and how its way lies in a round world
//
// Rule: the dot decides. Somebody marked draws the aim only while the look is on them already, and never while the thumb turns away.
// Rule: light goes straight in the real world. The fight keeps the round sea as a flat sheet, so on that sheet a straight way climbs, and the picture
//       lays it down again (layers.gate.mjs). `k` is that roundness: 1/(2R) inside a world, 0 out in the open.
// Rule: light that leaves hands which fly forward has their speed as well, and never more than C. Whoever flies away from it does not hold it back.
const {min,max,hypot,sqrt,exp,log,acos,abs,sin,cos}=Math
export const C=1200
export const FAR=4000                 // m: how far a beam that a hand aims goes. At 420 every beam used to stop in the empty air
export const LATE=1/120                // s: what is sent now leaves the hands one step from now
export const GROWS=800                // m: over so much way the air has made room, and it goes twice as fast as it left, up to C
export const PULL=Object.freeze({whole:1.1,none:3.2,lock:14,far:20,on:2.4,off:3.6}) // degrees round somebody marked, degrees round somebody locked on to, and metres round a body the dot itself lies on
export const TURNS=Object.freeze({hands:42,first:42,lasts:.2,eases:.35,thin:40,heavy:7,most:2.4,dash:14}) // 1/s: how eager. s: how long the first moment is, and how it passes. rad/s: the fastest a heavy one swings, and a light one
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:[0,0,1]}
const soft=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
export const angle=(a,b)=>{const c=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];return Math.atan2(len(c),dot(a,b))}
export const roundness=R=>R>0?1/(2*R):0
// How round the world is that this body is in, as the fight knows it: the page asks the very same question, so both have the same answer.
export const roundOf=(s,worlds,i)=>{const S=s.climb;return S?S.inside?.[i]?roundness(worlds?.[S.over]?.R??6000):0:s.aloft?0:roundness(6000)}
// How much lower the picture draws a place than the fight has it, seen from `eye`.
export const drop=(eye,p,k)=>k*(Math.pow((p[0]-eye[0]),2)+Math.pow((p[2]-eye[2]),2))
export const shown=(eye,p,k)=>[p[0],p[1]-drop(eye,p,k),p[2]]
// The dot on the glass as a way out of the eye. up: how high the dot stands, in halves of the picture. ty: how much half a picture sees.
export const glance=({f,r,ty,up=0})=>{const u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];return unit(add(f,u,up*ty))}
// A place on the line of the look, t metres out, as the fight has it.
export const along=(eye,d,t,k)=>{const h2=(d[0]*d[0]+d[2]*d[2])*t*t;return [eye[0]+d[0]*t,eye[1]+d[1]*t+k*h2,eye[2]+d[2]*t]}
// The first thing under the dot. x: the body, whose own plane the look has to pass first, or it would aim at the wall behind its back.
// solid(p), and box: half how wide, how high and half how deep the town is, so nothing is asked where nothing can stand. sea: the sea lies here.
export function meets({eye,d,x,k=0,solid=null,box=[146,164,146],sea=true,far=FAR,near=2.5}){
  const from=max(0,dot(sub(x,eye),d)+near);let t=far,hit='far'
  if(solid){ // only where the line passes the town
    let a=from,b=min(far,700);for(const i of [0,1,2]){const lo=i===1?-1:-box[i]-20,hi=(i===1?box[1]:box[i])+20,v=d[i];if(abs(v)<1e-9){if(eye[i]<lo||eye[i]>hi)b=-1;continue}const p=(lo-eye[i])/v,q=(hi-eye[i])/v;a=max(a,min(p,q));b=min(b,max(p,q))}
    for(let s=a;s<=b;s+=1)if(solid(along(eye,d,s,k))){let lo=max(from,s-1),hi=s;for(let i=0;i<6;i++){const m=(lo+hi)/2;if(solid(along(eye,d,m,k)))hi=m;else lo=m}t=hi;hit='wall';break}
  }
  if(sea&&eye[1]>0){const A=k*(d[0]*d[0]+d[2]*d[2]),B=d[1],D=B*B-4*A*eye[1];if(B<0&&(A<1e-12||D>=0)){const q=A<1e-12?-eye[1]/B:(-B-sqrt(D))/(2*A);if(q>=from&&q<t){t=q;hit='sea'}}}
  return {t,hit,at:along(eye,d,t,k)}
}
// ---- how it flies
export const adds=(u,v)=>v>0?(u+v)/(1+u*v/(C*C)):u          // two speeds together, and never past light (Einstein, 1905)
export const leaves=(pace,v)=>adds(pace,max(0,v))            // what it leaves with, from hands that go v m/s the same way
export const speedAt=(v0,h)=>min(C,v0*(1+max(0,h)/GROWS))   // m/s, h metres from the hands
export const timeTo=(v0,D)=>{const h=max(0,GROWS*(C/v0-1));return D<=h?GROWS/v0*log(1+D/GROWS):GROWS/v0*log(1+h/GROWS)+(D-h)/C} // s
// Light that starts at x along d in a round world comes to a place on the sheet. This is the way it has to start for that.
export const starts=(x,at,k)=>unit(sub(shown(x,at,k),x))
// One small step of the way. The line stays straight in the world, so on the sheet it climbs.
export const bends=(d,ds,k)=>k?unit([d[0],d[1]+2*k*(d[0]*d[0]+d[2]*d[2])*ds,d[2]]):d
// Move one beam of the fight by ds. Everything else asks a beam for `from + dir·head`, so that stays true.
export function goes(b,ds,k){const p=add(b.from,b.dir,b.head+ds);b.head+=ds;if(k){const d=bends(b.dir,ds,k);b.from=add(p,d,-b.head);b.dir=d}return p}
// Where somebody at o who goes at v will be when light from x gets there. vx: how fast the hands themselves fly.
// In a round world the way on the sheet is a bow, and a bow is a little longer than its string.
export function leads({x,vx=[0,0,0],o,v,pace,late=0,k=0}){
  const need=T=>{const d=sub(add(o,v,T),x),D=len(d),h=hypot(d[0],d[2]);return timeTo(leaves(pace,dot(vx,d)/max(D,1e-6)),max(0,D+k*k*h*h*h/6-2))+late}
  let a=0,fa=need(0),b=fa;for(let i=0;i<9;i++){const fb=need(b)-b;if(abs(fb)<1e-5)break;const n=abs(fb-fa)>1e-9?b-fb*(b-a)/(fb-fa):b+fb;a=b;fa=fb;b=min(6,max(0,n))}
  return add(o,v,b)
}
// ---- how much somebody draws the aim
export function pull(off,{locked=false}={}){const g=off*180/Math.PI;return locked?1-soft((g-PULL.lock)/(PULL.far-PULL.lock)):1-soft((g-PULL.whole)/(PULL.none-PULL.whole))}
// The dot lies on a body. miss: m from its middle to the line of the look, t: m out. Far away a body is smaller than a thumb is steady: half a degree counts as on it.
export const touches=(miss,t=0)=>{const on=max(PULL.on,t*.0087),off=max(PULL.off,t*.0175);return 1-soft((miss-on)/(off-on))}
// Whether the thumb holds to them. turning: rad/s the look goes away from them by the thumb alone. It lets go in a twentieth of a second and comes back in a sixth.
export const holds=(was,turning,dt)=>{const to=turning>.10?0:1;return was+(to-was)*(1-exp(-dt/(to?.16:.05)))}
// Between two ways, w of the way over.
export const between=(a,b,w)=>{if(!(w>0))return a;if(w>=1)return b;const q=angle(a,b);if(q<1e-7)return b;const n=1/sin(q),x=sin((1-w)*q)*n,y=sin(w*q)*n;return unit([a[0]*x+b[0]*y,a[1]*x+b[1]*y,a[2]*x+b[2]*y])}
// ---- all of it: which way the light has to start.
// eye, d: the look. x, vx: the body. others: [{i,x,v,friend}]. marked, locked: who is meant, and who is locked on to. hold: whether the thumb holds to the marked one. pace: m/s it leaves with.
export function aims({eye,d,x,vx=[0,0,0],others=[],marked=-1,locked=-1,hold=1,pace=800,k=0,solid=null,box,sea=true,far=FAR}){
  const hit=meets({eye,d,x,k,solid,sea,far,...(box?{box}:null)}),past=dot(sub(x,eye),d);let way=starts(x,hit.at,k),on=-1,w=0,at=hit.at
  let best=null;for(const o of others){if(o.friend)continue;const q=sub(shown(eye,o.x,k),eye),t=dot(q,d);if(t<past-1&&o.i!==locked)continue
    let g=o.i===locked?pull(angle(q,d),{locked:true}):max(touches(len(add(q,d,-t)),t),o.i===marked?pull(angle(q,d))*hold:0);if(o.i!==locked&&hit.t<t-4)g=0 // a wall stands before them
    if(g>w){w=g;best=o}}
  if(best){ // the place beside them that the dot lies on, drawn nearer to them, and all of it where they will be when the light is there
    const t=dot(sub(shown(eye,best.x,k),eye),d),now=add(best.x,sub(along(eye,d,t,k),best.x),1-w),to=leads({x,vx,o:now,v:best.v,pace,late:LATE,k});way=between(way,starts(x,to,k),soft(w/.35));at=to;on=best.i}
  return {way,at,hit:hit.hit,on,w}
}
// ---- hands turn
// q: {dir, spin}. The way a weight on a spring without a bounce goes to where it is called (critical damping), worked out whole and not in small steps.
export function swings({dir,spin=[0,0,0]},want,dt,eager,most=1e9){
  const c=min(1,max(-1,dot(dir,want))),a=angle(dir,want);let to=sub(want,dir.map(v=>v*c)),l=len(to)
  if(l<1e-9){if(c>0)return {dir:[...want],spin:[0,0,0]};to=abs(dir[1])<.9?[-dir[0]*dir[1],1-dir[1]*dir[1],-dir[2]*dir[1]]:[1-dir[0]*dir[0],-dir[0]*dir[1],-dir[0]*dir[2]];l=len(to)} // exactly behind: over the top
  const e=to.map(v=>-v/l*a),flat=add(spin,dir,-dot(spin,dir)),m=flat.map((v,i)=>(v+eager*e[i])*dt),x=exp(-eager*dt)
  let v=flat.map((q,i)=>(q-eager*m[i])*x);const speed=len(v);if(speed>most)v=v.map(q=>q*most/speed)
  let step=e.map((q,i)=>(q+m[i])*x-q);const s=len(step);if(s>most*dt)step=step.map(q=>q*most*dt/s);const g=len(step);if(g<1e-12)return {dir,spin:v}
  const n=dir.map((q,i)=>q*cos(g)+step[i]/g*sin(g)),u=unit(n);return {dir:u,spin:add(v,u,-dot(v,u))}
}
// How eager a pour turns. age: s since it left. all: everything the hands had, thick: how much of that, 0 to 1. turn: what the style is good at.
export function eager({age=0,all=false,thick=0,turn=1}={}){
  const T=TURNS,own=all?T.heavy+(T.thin*.5-T.heavy)*Math.pow((1-min(1,max(0,thick))),2):T.thin,k=soft((age-T.lasts)/T.eases)
  return {eager:(T.first+(own-T.first)*k)*(k>0?1+(turn-1)*k:1),most:all?T.dash+(T.most*turn-T.dash)*k:T.dash}
}
