// What everybody sees when a planet breaks: the front that runs outward, who it hit and how hard, and one line that says it. The law is toll.mjs.
// The number at a body is the usual one (crier.mjs counts what the armour lost), so nothing here says it twice.
//
// Look: one thin bright ring round the whole ball that grows and gets fainter as the law says. Each body it meets lights up once, on the side it came from, and draws a line in the way it is thrown.
// Rule: calm draws the same without the flash. Nothing blinks.
import {thin,front,TOLL} from './toll.mjs'
import {WHITE} from './crack.mjs'
const {min,max,hypot,sin,cos,PI,abs,round,exp}=Math,TAU=2*PI
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[0,1,0]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],lit=(c,k)=>c.map(v=>v*k)
const HOT=[1.9,1.55,1.05],PALE=[1.7,1.7,1.65],SHOWS=1.1,RUNS=2.2,JOINTS=40
// What the line says. took: [{you, name, part}] in the order they were hit. part: share of a life
export function saying(took,{touch=false,here=true,first=false}={}){
  const some=took.filter(q=>q.part>=.005);if(!some.length)return null
  const say=some.sort((a,b)=>b.you-a.you).map(q=>round(q.part*100)+' from '+(q.you?'you':q.name||'them')).join(', ')
  return first?null:`It broke, and it took ${say}.`+(here?` Hold ${touch?'Give light':'V, or up on the controller,'} and your light puts it together.`:'')
}
export function makeTollPage({calm=false,touch=false,tint,caption,feel=()=>{}}){
  let hits=[],owed=null,held=null
  return {
    get hits(){return hits},
    hear(e,s,{me,mine}){
      if(e.type==='world-breaks')owed={t:s.time,here:e.here,took:[]}
      if(e.type==='world-holds'){held={at:[...e.at],centre:e.centre,R:e.R,t:s.time,by:e.by,dir:e.dir};if(e.by===me&&mine)caption(`${e.name} holds. It is a friend's world: your light ends there, and nothing breaks.`,4)}
      if(e.type!=='world-hits')return
      const part=e.life??0;hits=[...hits,{at:[...e.at],to:e.to,by:e.by,part,share:min(1,e.energy/7e6),dir:e.dir,guard:e.guard,t:s.time}].slice(-8)
      if(mine&&e.to===me&&e.energy>0)feel(calm?.1:min(1,.15+part*1.6),calm?.12:min(1,.2+part*1.6))
      if(!e.first&&owed){owed.took.push({you:mine&&e.to===me,name:s.f[e.to]?.name,part})}
    },
    // zero: where this place's own middle is among the worlds, so a planet's middle is known from here.
    draw(pen,s,{at,eye,here=-1,worlds,zero,broken}){
      const now=s.time
      if(owed&&owed.took.length&&(owed.took.length>=s.f.filter(f=>!f.out).length||now-owed.t>TOLL.wait+1.5)){const t=saying(owed.took,{touch,here:owed.here});if(t)caption(t,7);owed=null}
      if(hits.length)hits=hits.filter(h=>now-h.t<SHOWS&&now>=h.t)
      for(const h of hits){const t=now-h.t,k=1-t/SHOWS,x=at(h.to)??h.at,d=len(sub(x,eye)),hue=tint(h.to),big=.35+h.share,thick=max(.05,d*.0016),n=h.dir??[0,1,0]
        const side=unit(cross(n,abs(n[1])<.9?[0,1,0]:[1,0,0])),up=cross(side,n),r=(1.4+15*t)*big+d*.012
        for(let i=0;i<18;i++){const a=i/18*TAU,b=(i+1)/18*TAU,p=add(add(x,side,cos(a)*r),up,sin(a)*r),q=add(add(x,side,cos(b)*r),up,sin(b)*r);pen.glow(p,q,thick*1.6,7,...lit(h.guard?PALE:HOT,2.2*k*k))} // a ring across the way it is thrown
        pen.glow(add(x,n,-(5+22*big)*k),x,thick*3,0,...lit(hue,1.5*k));pen.glow(add(x,n,-(3+14*big)*k),x,thick*1.2,7,...lit(PALE,2.4*k))
        if(!calm)pen.glow(x,x,max(2.2,d*.03)*big*(.6+t),0,...lit(HOT,1.6*k*k));pen.lamp(x,900*big*k,HOT)}
      if(held){const t=now-held.t;if(t>3||t<0)held=null;else{const k=1-t/3,hue=held.by>=0?tint(held.by):HOT,d=len(sub(held.at,eye)),n=unit(sub(held.at,held.centre));circle(pen,held.at,n,min(held.R*.7,40+held.R*.33*t),eye,hue,1.8*k);if(t>.35)circle(pen,held.at,n,min(held.R*.7,40+held.R*.33*(t-.35)),eye,PALE,1.2*k);pen.glow(held.at,held.at,min(8000,d*.03*(.4+k)),0,...lit(hue,1.5*k))}}
      if(!broken||!worlds)return
      for(const [k,q] of broken.entries()){
        if(!q?.wave)continue;const t=q.age-WHITE-TOLL.wait;if(t<0||t>RUNS)continue;const R=worlds[k].R,mid=sub(add(worlds[k].at,[0,0,0]),zero),fade=Math.pow((1-t/RUNS),1.5)
        const r=R*1.02+front(t+TOLL.wait);circle(pen,mid,unit(sub(eye,mid)),r,eye,HOT,(calm?.7:1.5)*fade*max(.25,thin(r,R)))
        if(k===here){const g=t*343;if(g<420)for(const [w,c] of [[1,HOT],[.45,PALE]])circle(pen,[0,1.2,0],[0,1,0],4+g,eye,c,(calm?.8:1.7)*w*exp(-g/210))}
      }
    },
  }
}
// A thin circle, never thinner than the eye can hold. n: the way it faces.
function circle(pen,mid,n,r,eye,hue,k){
  if(!(k>.02)||!(r>.1))return;const a=unit(cross(n,abs(n[1])<.9?[0,1,0]:[1,0,0])),b=cross(n,a),P=i=>add(add(mid,a,cos(i/JOINTS*TAU)*r),b,sin(i/JOINTS*TAU)*r);let was=P(0)
  for(let i=1;i<=JOINTS;i++){const q=P(i),d=len(sub(add(was,sub(q,was),.5),eye));pen.glow(was,q,min(8000,max(.12,d*.0026)),7,...lit(hue,2*k));pen.glow(was,q,min(8000,max(.4,d*.010)),0,...lit(hue,.6*k));was=q}
}
