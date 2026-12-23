// Who came, from where, and who is held. Changing places, taking hold, and two on one: each has a light of its own, so nobody has to be told which it was.
//
// Rule: a switch runs: each one's own light goes from where they really were to where they are now, a ring shuts behind them and one opens where they land.
//       A grab closes: everything goes inward, and a thin ring in the holder's colour stays for as long as the law says they are held.
//       Two on one leans in: a light from each of the two, and the newcomer's starts where they really came from.
// Mass: the sparks, which go the same way as the rest of the shape.
const {hypot,min,max,abs,cos,sin,PI}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[0,1,0]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const fine=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),lit=(c,k)=>c.map(v=>v*k),soft=u=>{u=max(0,min(1,u));return u*u*(3-2*u)},across=d=>{const u=unit(cross(d,abs(d[1])<.9?[0,1,0]:[1,0,0]));return [u,cross(u,d)]}
export const NEAR=16,RUN=.24,LIFE=.62,AGAIN=5,BUSY=2 // m that count as being on them, s a light is on its way, s a moment is seen, s before the same one can be two on one again, s a blow keeps somebody busy
const LAG=.1,BACK=8,MOST=6 // s between two looks at where they were, how many looks back, and how many moments at once
const here=f=>f&&!f.out&&fine(f.x)
export function makeJumps(){
  let list=[],held=[],past=[],told=0,since=0,now=0;const busy=new Map,near=new Map,last=new Map
  const put=q=>{list=[...list.slice(1-MOST),{age:0,...q}]}
  return {
    get list(){return list},get held(){return held},get told(){return told},clear(){list=[];held=[];past=[];busy.clear();near.clear();last.clear();since=0},
    hear(events,s){
      for(const e of events??[]){if(!e||!s?.f)continue
        if(e.type==='tag'&&s.f[e.by]&&s.f[e.to]&&fine(e.from)&&fine(e.into)){put({kind:'tag',by:e.by,from:[...e.from]});put({kind:'tag',by:e.to,from:[...e.into]});past=[]}
        else if(['hit','grab','clash','soak'].includes(e.type)&&s.f[e.to])busy.set(e.to,now)}
    },
    // What is true now: who holds whom, and whether somebody has just made it two on one. Gives back that moment as an event, or nothing.
    step(dt,s){
      if(!s?.f)return null
      dt=Number.isFinite(dt)?max(0,min(.1,dt)):0;now+=dt;list=list.map(q=>({...q,age:q.age+dt})).filter(q=>q.age<LIFE)
      held=s.f.filter(f=>here(f)&&f.hold?.to>=0&&here(s.f[f.hold.to])).map(f=>({by:f.i,to:f.hold.to,kind:s.f[f.hold.to].side===f.side?'friend':'foe'}))
      if((since+=dt)>=LAG){since=0;past=[...past,s.f.map(f=>fine(f.x)?[...f.x]:null)].slice(-BACK)}
      let news=null
      for(const o of s.f){
        const on=here(o)?s.f.filter(f=>f!==o&&here(f)&&f.side!==o.side&&len(sub(f.x,o.x))<=NEAR).map(f=>f.i):[],was=near.get(o.i)??[],came=on.filter(i=>!was.includes(i)),kept=on.filter(i=>was.includes(i));near.set(o.i,on)
        if(on.length<2||!(now-(busy.get(o.i)??-9)<BUSY)||now-(last.get(o.i)??-99)<AGAIN)continue
        const by=came.at(-1)??on.at(-1),with_=kept.find(i=>i!==by)??on.find(i=>i!==by),from=past[0]?.[by]??[...s.f[by].x];last.set(o.i,now);told++
        news={type:'two',at:[...o.x],by,with:with_,to:o.i,from:[...from]};put({kind:'two',by,with:with_,to:o.i,from:[...from]})
      }
      return news
    },
  }
}
// The sparks of each. out: spark(at,way,life,wide,colour,drag,fall) and r for chance.
export function burst(e,{tint,out,body=()=>null,few=1}){
  const r=out.r??Math.random,turn=(n,i)=>(i+r())/n*2*PI
  if(e?.type==='tag'){ // across the way they went, like water when something goes through it
    if(!fine(e.from)||!fine(e.into))return null;const d=unit(sub(e.into,e.from)),[x,y]=across(d),n=Math.round(20*few)
    for(const [at,who] of [[e.from,e.to],[e.into,e.by]])for(let i=0;i<n;i++){const a=turn(n,i),w=add(x.map(v=>v*cos(a)),y,sin(a));out.spark(add(at,w,1.4),w.map(v=>v*(24+16*r())),.34,.08,lit(tint(who),2.6+r()),2.2,0)}
    return {kick:.4,shake:0}
  }
  if(e?.type==='grab'){
    const x=e.to>=0?body(e.to):null;if(!fine(x))return null;const n=Math.round(26*few),c=tint(e.by)
    for(let i=0;i<n;i++){const a=turn(n,i),y=(r()-.5)*1.2,w=unit([cos(a),y,sin(a)]);out.spark(add(x,w,6.5),w.map(v=>v*-30),.2,.09,lit(c,2.8+r()),0,0)}
    return {kick:.3,shake:.25}
  }
  if(e?.type==='two'){
    if(!fine(e.at))return null;const n=Math.round(20*few)
    for(const i of [e.by,e.with]){const p=i===e.by&&fine(e.from)?e.from:body(i)??add(e.at,[1,0,0]),d=unit(sub(e.at,p)),[x,y]=across(d);for(let k=0;k<n;k++){const a=turn(n,k),w=unit(add(add(d,x,cos(a)*.7),y,sin(a)*.7));out.spark(add(e.at,w,1.5),w.map(v=>v*(38+22*r())),.4,.10,lit(tint(i),3),1.8,2)}}
    return {kick:.45,shake:.3}
  }
  return null
}
// at(i): where they are drawn. Nothing here is a flash: it is thin light that moves, and one small lamp for each moment.
export function drawJumps(pen,j,{at,tint,calm=false,time=0}){
  const n=calm?2:5
  const run=(a,b,u,c,wide)=>{const h=soft(u),t=soft(u-.42),P=v=>add(a,sub(b,a),v);if(h-t<.004)return;for(let i=0;i<n;i++){const p=t+(h-t)*i/n,q=t+(h-t)*(i+1)/n,k=(i+1)/n;pen.glow(P(p),P(q),wide*(.3+.7*k),4,...lit(c,3.2*k*k));pen.glow(P(p),P(q),wide*6*k,0,...lit(c,.5*k))}}
  for(const q of j.list){
    const b=at(q.kind==='two'?q.to:q.by);if(!fine(b)||!fine(q.from))continue
    const u=q.age/RUN,late=max(0,(q.age-RUN)/(LIFE-RUN)),c=tint(q.by)
    if(q.kind==='tag'){
      run(q.from,b,u,c,.42);if(u<1.4)pen.glow(q.from,q.from,.4+4.2*max(0,1-u/1.4),3,...lit(c,1.9)) // the way out shuts
      const k=u<1?.25*u:1-late;if(k>.02){pen.glow(b,b,1.8+4.6*soft(late*1.6),3,...lit(c,2*k*k));pen.lamp(b,230*k,c)} // the way in opens
    }else{
      const w=at(q.with),d=tint(q.with);run(q.from,b,u,c,.5);if(fine(w))run(w,b,u,d,.36)
      const k=1-late;if(u>=.8&&k>.02){const e=soft(late*1.8);for(const [p,col] of [[q.from,c],[w,d]]){if(!fine(p))continue;const f=unit(sub(b,p)),[x,y]=across(f),m=calm?4:9;for(let i=0;i<m;i++){const a=i/m*2*PI+.35*(col===d),s=add(add(f.map(v=>v*.55),x,cos(a)),y,sin(a));pen.glow(add(b,s,1.6+3.4*e),add(b,s,2.8+6.4*e),.16*k+.03,4,...lit(col,3*k))}}pen.lamp(b,300*k,c.map((v,i)=>(v+d[i])/2))}
    }
  }
  for(const h of j.held.slice(0,8)){ // a thin ring round whoever is held, and a line to the one who has them
    const a=at(h.by),b=at(h.to);if(!fine(a)||!fine(b))continue
    const c=tint(h.by),foe=h.kind==='foe',m=calm?6:12,k=foe?1.5:.8,t=calm?0:time*(foe?3:1.2);for(let i=0;i<m;i++){const A=i/m*2*PI+t,B=(i+.62)/m*2*PI+t,R=1.55;pen.glow(add(b,[cos(A)*R,.25,sin(A)*R]),add(b,[cos(B)*R,.25,sin(B)*R]),.055,4,...lit(c,k))}
    if(foe)pen.glow(add(a,[0,.4,0]),add(b,[0,.25,0]),.05,4,...lit(c,1.2))
  }
}
