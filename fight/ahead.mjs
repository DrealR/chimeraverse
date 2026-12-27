// Whoever flies looks where they fly.
//
//   minds(f,{far,low,v})            whether somebody is busy with the one they fight: a guard, a blow, or right beside them
//   turnsTo({f,move,d,far,low,v})   whether that turns the whole body to them (climb.mjs asks, once a step)
//   locked(f,u,all,low)            the way to whoever you locked your eyes on, or null: in a fight or out of one
//   looks(s,f,foe)                  whom the drawn body looks at: `foe`, or null for its own way (person.mjs asks)
//   headlong(t,flat,face)          the side a body leans to under the thrust `t`: once that points down, its own front
//   makeNod()                       the head goes along up and down: laid over the pose, for the eye only
//
// Rule: which way a body looks is decided in one place, the law (`f.face`). The picture obeys it and never turns to somebody by itself.
// Rule: only a blow, a guard, a lock or somebody right in front of you turn you to them. Steering away from them is steering away.
// Mass: how wide "in front" is, how far a neck goes, how soon.
export const EYE=Object.freeze({near:34,beside:9,slow:9,guard:20,locks:140,front:.8,off:-.5,agree:.85,glides:14,up:.55,most:.62,neck:1.25,quick:.09})
const {hypot,min,max,abs,asin,acos,sin,cos,exp}=Math,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2])
export const minds=(f,{far,low=false,v=0})=>f.guard>=0&&far<EYE.guard||f.target>=0&&(!!f.act||far<(low?EYE.beside:EYE.near)&&(!low||v<EYE.slow))
export function turnsTo({f,move,d,far,low=false,v=0}){
  const busy=f.guard>=0&&far<EYE.guard||f.target>=0&&!!f.act
  if(!minds(f,{far,low,v})||!(dot(move,d)>EYE.off*far))return false
  if(low||busy)return true
  // Nothing but near: then they have to be in front of you, where you steer, or where you still glide once you let go.
  const m=len(move),s=len(f.v),way=m>.12?move:s>EYE.glides?f.v:null;return !way||dot(way,d)>EYE.front*far*(m>.12?m:s)
}
// A lock is your own word, so it holds in peace too, where the law knows of nobody to fight. Steer away from them and you look where you go.
export function locked(f,u,all,low=false){
  const o=Number.isInteger(u.locks)&&u.locks!==f.i?all[u.locks]:null;if(!o||o.out)return null
  const d=[o.x[0]-f.x[0],o.x[1]-f.x[1],o.x[2]-f.x[2]],far=len(d);return far>1e-6&&far<EYE.locks&&dot(u.move,d)>EYE.off*far?[d[0],low?0:d[1]*.35,d[2]]:null
}
// The law has turned `f.face` where it belongs. Only while it does point at them may the picture look them in the eye, high and low as well.
export function looks(s,f,foe){
  if(!foe||!s?.climb)return foe // elsewhere everybody faces the one they fight, all the time
  if(f.down>0||f.hold||f.heldBy?.length||f.draw||f.seam||f.joined)return foe // hands, light or somebody else decide that
  const d=[foe.x[0]-f.x[0],foe.x[1]-f.x[1],foe.x[2]-f.x[2]],far=len(d),v=len(f.v),low=s.climb.mode?.[f.i]!=='air',q=f.fist,strikes=!!f.act||f.guard>=0&&far<EYE.guard||!!q&&(q.move&&q.mark>=0||q.reel>0||q.rush||q.spear)
  // In front of you and near: whoever stands or hangs there, and in a fight whoever you fly at.
  if(!strikes&&!(far<EYE.near&&(f.target>=0||v<EYE.slow)))return null
  if(!strikes&&!low&&v>EYE.glides)return dot(d,f.v)>EYE.front*far*v?foe:null
  const a=hypot(d[0],d[2]),b=hypot(f.face[0],f.face[2]);if(a<1e-6||b<1e-6)return foe
  return (d[0]*f.face[0]+d[2]*f.face[2])/(a*b)>(strikes?EYE.off:EYE.agree)?foe:null
}
// Thrust that points down has hardly any side to it, and what little it has is the last of your old speed, braking: that laid a diver on their back.
export function headlong(t,flat,face){
  const g=max(0,-t[1]),x=t[0]+face[0]*g,z=t[2]+face[2]*g,l=hypot(x,z);if(g>0&&l>1e-6)return [x/l,0,z/l]
  if(flat>1e-6)return [t[0]/flat,0,t[2]/flat]
  const a=hypot(face[0],face[2]);return a>1e-9?[face[0]/a,0,face[2]/a]:[0,0,1]
}
const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]]
const spin=(q,v)=>{const x=q[1]*v[2]-q[2]*v[1]+q[3]*v[0],y=q[2]*v[0]-q[0]*v[2]+q[3]*v[1],z=q[0]*v[1]-q[1]*v[0]+q[3]*v[2];return [v[0]+2*(q[1]*z-q[2]*y),v[1]+2*(q[2]*x-q[0]*z),v[2]+2*(q[0]*y-q[1]*x)]}
const HEAD=2*7+3,CHEST=1*7+3
export function makeNod(){
  let now=0
  return {get now(){return now},
    // own: this body looks its own way. How far up or down the head should still go, a moment late.
    step(f,{dt=0,own=false,air=false}={}){
      const s=len(f.v),k=max(0,min(1,(s-6)/24)),want=own&&air&&!f.onFoot&&s>6?asin(max(-1,min(1,f.v[1]/s)))-asin(max(-1,min(1,f.face[1]/(len(f.face)||1)))):0
      const to=max(-EYE.most,min(EYE.most,(want>0?EYE.up:1)*want))*k*k*(3-2*k);now+=(to-now)*(1-exp(-max(0,dt)/EYE.quick));if(!(abs(now)>1e-4))now=0
    },
    // Turns the head bone about the line through both ears. A neck does not go further back than a neck goes.
    lay(bone){
      if(!now)return;const q=[bone[HEAD],bone[HEAD+1],bone[HEAD+2],bone[HEAD+3]],c=[bone[CHEST],bone[CHEST+1],bone[CHEST+2],bone[CHEST+3]],h=spin(q,[0,0,1]),u=spin(c,[0,1,0]),bent=asin(max(-1,min(1,dot(h,u)))) // how far back it is already
      const a=now>0?min(now,max(0,EYE.neck-bent)):now,r=mul(q,[-sin(a/2),0,0,cos(a/2)]);for(let k=0;k<4;k++)bone[HEAD+k]=r[k]
    }}
}
