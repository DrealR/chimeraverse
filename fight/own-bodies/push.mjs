// A push has a source. Nobody changes their speed in the air out of nothing: there is a wall, a roof or the ground under the feet, or there is
// light from the soles, and from the palms when somebody brakes. It points away from where they are pushed and is as strong as the push. The
// law gives the push; this shows where it comes from. Picture only, small, and it never flickers: it swells and dies down.
import {RULES,FIRST,will} from './first.mjs'
import {soon,known,hypot} from './behind.mjs'
import {bodyOf} from './late.mjs'
const {min,max,exp,abs}=Math,A=[],B=[]
const REACH=3.1,MANY=12 // metres from the middle of a body to something it can push against; how many at once show their light
/** What lies within reach on the side they push from, or null. solid: (x,y,z)=>true inside a wall. */
export function footing(solid,x,u){
  if(!solid||!(hypot(...u)>.5))return null
  let last=0;for(let d=.5;d<=REACH;d+=.35){if(solid(x[0]-u[0]*d,x[1]-u[1]*d,x[2]-u[2]*d)){let a=last,b=d;for(let n=0;n<5;n++){const c=(a+b)/2;solid(x[0]-u[0]*c,x[1]-u[1]*c,x[2]-u[2]*c)?b=c:a=c}return a>.25?[x[0]-u[0]*a,x[1]-u[1]*a,x[2]-u[2]*a]:null}last=d}
  return null
}
/** The push somebody gives themselves right now, m/s2, or null for one that comes from outside. */
export function pushOf(f,out=[0,0,0]){
  if(!known(f)||!soon(f,0,A)||known(f).now<4)return null;soon(f,-4,B);if(A[7]!==B[7])return null
  for(let k=0;k<3;k++)out[k]=(A[3+k]-B[3+k])*30;return out
}
/** Once a picture for each fighter: how strong the light is, where from, and what the feet stand against. */
export function source(f,x,t,solid){
  const m=bodyOf(f),p=m.push??={t:-1,k:0,a:[0,1,0],palms:0,plant:null,dust:-9,at:null};if(p.t===t)return p
  const dt=p.t<0||t<p.t||t-p.t>.2?0:t-p.t;p.t=t
  const w=will(f,t);if(w.load>.3&&w.go<.3&&!p.plant){p.plant=footing(solid,x,w.u);p.used=false}else if(w.load<.05&&w.go<.1)p.plant=null
  if(p.plant&&w.go>.5&&!p.used){p.used=true;p.dust=t;p.at=p.plant}
  const a=f.out||f.down>0||f.onFoot?null:pushOf(f),l=a?hypot(...a):0,want=l>90&&!p.plant?min(1,(l-90)/560):0
  p.k+=(want-p.k)*(1-exp(-dt*(want>p.k?26:9)));if(!dt)p.k=want
  if(l>90){const q=1-exp(-dt*24);let n=0;for(let k=0;k<3;k++){p.a[k]+=(a[k]/l-p.a[k])*(dt?q:1);n+=Math.pow(p.a[k],2)}n=Math.sqrt(n)||1;for(let k=0;k<3;k++)p.a[k]/=n}
  const v=hypot(...f.v),brake=v>8?max(0,-(p.a[0]*f.v[0]+p.a[1]*f.v[1]+p.a[2]*f.v[2])/v):0;p.palms+=(brake-p.palms)*(1-exp(-dt*14))
  return p
}
/** Draw them. view: glow(from,to,width,kind,r,g,b,opacity). hue: the colour of a seat. */
export function pushes({g,at,view,eye,time,solid=null,hue,phone=false,calm=false}){
  if(!FIRST.on||RULES.upto<2||!known(g.s.f[0]))return 0
  const near=[];for(const f of g.s.f){if(f.out||f.within>=0)continue;const x=at[f.i],d=hypot(x[0]-eye[0],x[1]-eye[1],x[2]-eye[2]);if(d<(phone?70:150)){const p=source(f,x,time,solid);if(p.k>.03||time-p.dust<.5)near.push([d,f,p,x])}}
  near.sort((a,b)=>a[0]-b[0]);let n=0
  for(const [d,f,p,x] of near.slice(0,MANY)){
    const c=hue(f.i),m=bodyOf(f),k=p.k*(calm?.5:1),a=p.a,long=(.35+1.9*k)
    if(k>.03)for(const [spots,share] of [[m.soles,1-p.palms*.8],[m.palms,p.palms]]){
      if(!spots||share<.06)continue
      for(const q of spots){const b=k*share,o=[x[0]+q[0],x[1]+q[1],x[2]+q[2]],e=o.map((v,i)=>v-a[i]*long*(.4+.6*share)),h=o.map((v,i)=>v-a[i]*long*.4*share)
        view.glow(o,e,.10+.16*b,2,.30+c[0]*1.1,.30+c[1]*1.1,.30+c[2]*1.1,min(.5,.12+.5*b));if(d<60)view.glow(o,h,.05+.05*b,9,1.4,1.4,1.4,min(.7,.8*b));n++}
    }
    // Against something hard: a low ring of dust where the soles were.
    const old=time-p.dust;if(p.at&&old>=0&&old<.5&&d<90){const u=old/.5,r=.3+1.5*u,w=(1-u)*(1-u)*.34,n=[p.a[0],p.a[1],p.a[2]],s=abs(n[1])<.8?[0,1,0]:[1,0,0];let i=[n[1]*s[2]-n[2]*s[1],n[2]*s[0]-n[0]*s[2],n[0]*s[1]-n[1]*s[0]];const l=hypot(...i)||1;i=i.map(v=>v/l);const j=[n[1]*i[2]-n[2]*i[1],n[2]*i[0]-n[0]*i[2],n[0]*i[1]-n[1]*i[0]]
      let was=null;for(let q=0;q<=6;q++){const z=q/6*Math.PI*2,y=[0,1,2].map(v=>p.at[v]+n[v]*.08+(i[v]*Math.cos(z)+j[v]*Math.sin(z))*r);if(was)view.glow(was,y,.16+.3*u,2,.55,.5,.44,w);was=y}}
  }
  return n
}
