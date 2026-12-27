// Going from one place to another at once, so that everybody can see it. The law of the fight decides who goes, here is how it looks and what it costs.
//
// Rule: nobody is simply gone. A body comes apart into threads of its own light, the threads run the way there, and where they end it is whole again.
// Rule: a delay is a distance. The farther it is the longer the threads run, from a sixth to a third of a second, and never longer: the law has the body there already.
// Rule: it costs light, more the farther it is, the same for everybody. Whoever has too little stays where they are.
// Rule: the place you left keeps your outline for a moment, so whoever was looking at you sees where you went.
import {SLOTS} from './flesh/body.mjs'
const {min,max,hypot,sin,cos,PI}=Math,B=8
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),lerp=(a,b,t)=>add(a,sub(b,a),t),clip=x=>min(1,max(0,x)),ease=x=>x*x*(3-2*x),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=(a,or=[1,0,0])=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:or}
import {CROSS,lasts} from './crossing.law.mjs'
export {CROSS,lasts,price} from './crossing.law.mjs'
// Two ends of each thread and how broad it is. All of a body, so that it is a person that goes and not a spark.
export const THREADS=[['head','chest',3.4],['chest','pelvis',4.6],['shoulderA','pelvis',3.2],['shoulderB','pelvis',3.2],['shoulderA','elbowA',1.9],['elbowA','wristA',1.5],['shoulderB','elbowB',1.9],['elbowB','wristB',1.5],['hipA','kneeA',2.6],['kneeA','ankleA',2],['hipB','kneeB',2.6],['kneeB','ankleB',2]].map(([a,b,w])=>[SLOTS[a]*B,SLOTS[b]*B,w])
// Where the front and the end of thread j are, 0 at the old place and 1 at the new one. t: seconds since, T: how long it takes.
export function runs(j,t,T){const late=j/THREADS.length*.34*T,own=.52*T;return {head:ease(clip((t-late)/own)),tail:ease(clip((t-late-.14*T)/own))}}
const HEAD=SLOTS.head*B
export function makeCrossing({calm=false}={}){
  const on=new Map(),kept=new Map(),lands=new Set()
  const bones=p=>p?.rig?.bones??p?.bones??null
  return {
    // Every step: how each body stands, so there is a picture of the one that goes.
    keep(i,x,p){const b=bones(p);if(!b)return;let q=kept.get(i);if(!q){q={x:[0,0,0],bones:new Float32Array(b.length)};kept.set(i,q)}q.x=[...x];q.bones.set(b)},
    // from: where it was. rides: it is still on its way (the step behind somebody), and the threads hang on it until it is there.
    // later: it begins so many seconds from now, and until then nobody is seen there.
    goes(i,from,to,time,rides=false,later=0){const q=kept.get(i),d=len(sub(to,from));if(!q||!rides&&d<CROSS.least)return false;on.set(i,{from:[...from],bones:Float32Array.from(q.bones),t0:time+later,T:lasts(d),rides,there:rides?null:time+later,later});return true},
    // The other one of a trade goes the other way, in the same light.
    other(i,from,to,time){const q=kept.get(i);if(!q||len(sub(to,from))<CROSS.least)return;on.set('other'+i,{from:[...from],to:[...to],bones:Float32Array.from(q.bones),t0:time,T:lasts(len(sub(to,from))),rides:false,there:time})},
    arrives(i,time){const c=on.get(i);if(c?.rides&&c.there===null)c.there=time},
    crossing:i=>on.has(i),
    // Once, in the picture where the body is whole again.
    landed:i=>lands.delete(i),clear(){on.clear();kept.clear();lands.clear()},
    // Draws the way. Answers whether the body itself has to wait: it is made of these threads now.
    draw(pen,{i,x,puppet,time,hue=[1,1,1],eye=[0,0,0]}){
      const c=on.get(i);if(typeof i==='number'&&on.has('other'+i))this.draw(pen,{i:'other'+i,x,puppet,time,hue,eye});if(!c)return false;if(c.to)x=c.to;const now=bones(puppet)??c.bones,t=time-c.t0;if(c.later>0&&t<0&&t>=-c.later-.01)return true;if(t<0||t>1.2){on.delete(i);return false}
      const way=sub(x,c.from),d=len(way),u=norm(way),side=norm(cross(u,[0,1,0])),up=cross(side,u),T=c.rides?.2:c.T,since=c.there===null?0:time-c.there
      const wide=q=>max(.062,len(sub(q,eye))*.0019),white=hue.map(v=>.9+v*.55),done=c.rides?c.there!==null&&since>.16:t>T+CROSS.stays
      // the outline that stays behind, going out
      const left=Math.pow((1-clip(t/CROSS.stays)),2);if(left>.01)for(const [a,b,w] of THREADS){const p=add(c.from,[c.bones[a],c.bones[a+1],c.bones[a+2]]),q=add(c.from,[c.bones[b],c.bones[b+1],c.bones[b+2]]);pen.glow(p,q,wide(p)*w*2.4,0,...hue.map(v=>v*.42*left));pen.glow(p,q,wide(p)*w*.8,5,...white.map(v=>v*.5*left));if(a===HEAD)pen.glow(p,p,max(.42,wide(p)*5.4),0,...white.map(v=>v*.8*left))}
      THREADS.forEach(([a,b,w],j)=>{
        const r=c.rides?{head:1,tail:ease(clip((c.there===null?t-.10:since+max(0,min(t-.1,.2)))/.24))}:runs(j,t,T);if(r.head<=0||r.tail>=.999)return
        const at=k=>{const m=j%2?a:b,p=add(c.from,[c.bones[m],c.bones[m+1],c.bones[m+2]]),q=add(x,[now[m],now[m+1],now[m+2]]),o=lerp(p,q,k),turn=calm?0:sin(PI*k)*min(1.3,d*.045),g=j*.628*2+k*PI*2.2;return add(add(o,side,cos(g)*turn),up,sin(g)*turn)}
        if(a===HEAD&&r.head<1){const h=at(r.head);pen.glow(h,h,max(.36,wide(h)*4.6),0,...white.map(v=>v*1.1))}
        const n=6;let was=at(r.tail);for(let k=1;k<=n;k++){const f=k/n,p=at(r.tail+(r.head-r.tail)*f),s=.25+.75*f;pen.glow(was,p,wide(p)*w*(1.1+1.5*s),0,...hue.map(v=>v*.55*s));pen.glow(was,p,wide(p)*w*.8*s,5,...white.map(v=>v*1.5*s));was=p}
      })
      if(done){on.delete(i);return false}
      const waits=c.rides?c.there===null&&t>.05:t<T*.74;if(!waits&&!c.landed&&(c.rides?c.there!==null:true)&&typeof i==='number'){c.landed=true;lands.add(i)}
      return waits
    }}
}
