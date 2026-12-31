// A beam's cross section, not its radius, carries its watts. Both pictures take this same list.
import {emerge} from './emerge.mjs'
import {leadIn,mouth} from './column.mjs'
import {pour} from './flow.mjs'
import {ease,sub,length,add} from './takeover.law.mjs'
const {sqrt,min,max}=Math
const beam=(l,a,b,power,extra)=>({id:l.id,side:l.side,points:[[...a],[...b]],power,
  width:sqrt(power/6e6),heat:0,burnt:false,tilt:0,cue:l.cue,...extra})
export function lines(z,tail=false){
  if(z.over&&!tail)return []
  const F=z.contest,r=F.run
  if(!r)return z.lean.filter(l=>l.flux>0).map(l=>beam(l,l.from,z.at,l.flux))
  const list=[],take=ease(r.age/r.duration),left=(1-r.used)*(1-ease((r.lower??0)/.15))
  const other=r.targets.reduce((v,t)=>v+t.watts,0),hand=id=>z.lean.find(l=>l.id===id)
  for(const t of r.targets){
    const arrival=leadIn(t,r,hand(r.by)?.from??r.from)
    for(const a of r.sources){
      const l=hand(a.id)
      list.push(beam(l,l.from,t.at,left*t.share*(a.watts+take*other*a.share),
        {target:r.phase==='drive'?t.id:null,...arrival,...(a.id===(t.exit?.source??r.by)&&t.exit?.distance>.48?{exit:{...t.exit,light:sqrt(max(0,left))}}:null)}))
    }
    if(take<1)list.push(beam(hand(t.id),t.end,t.at,left*(1-take)*t.watts,{fixed:!!t.fixed,turn:take,by:r.by,...arrival}))
  }
  return list
}
export function front(q){
  const r=q.fight.run
  const tail=q.gone&&q.gone<.15&&r?.reason&&r.used<1?lines(q.it.s,true):null
  return {phase:r?.phase??'hold',elapsed:r?.elapsed??0,age:r?.age??0,used:r?.used??0,lost:r?.lost,tail,
    disc:r?(1-ease(r.age/r.duration))*(1-ease((r.lower??0)/.15)):1}
}
// The existing air bars work on the plain view and weave, including when the round ray slots are full.
// Rule: a beam starts hand-wide in the hand that makes it and opens ahead of it (stem and lay in stage.mjs). None of it shines behind that hand,
// and only its thin core goes into the body it hits: the thick light stops with it there.
const part=(at,from,to)=>{
  const cut=s=>{const i=at.findIndex(v=>v.s>=s),b=at[i],a=at[i-1];if(!a)return {...at[0],s};const k=(s-a.s)/(b.s-a.s||1);return {s,x:add(a.x,sub(b.x,a.x),k),w:a.w+(b.w-a.w)*k}}
  return to-from<=.01?[]:[cut(from),...at.filter(v=>v.s>from+.01&&v.s<to-.01),cut(to)]
}
export function drawFront(pen,q,{palm,body,tint,calm,stem,lay}){
  const r=q.fight.front,soft=calm?.55:1,ends=q.gone?1-ease(q.gone/.15):1
  for(const l of r.tail??q.lines){
    const hit=l.target!=null&&l.target>=0,b=(hit?((pen.fineFront&&pen.plate?.(l.target,l.points[0]))||body(l.target)):null)??mouth(l,pen),start=l.points[0]
    const hue=tint(l.id),w=l.width,clear=ends*min(1,w),k=soft*clear
    if(!(w>0))continue
    const color=(h,g)=>h.map(c=>c*k*g),v=sub(b,start),far=length(v)
    const aim=x=>{const m=length(x);return x.map(c=>c/m)}
    const hand=far<.1?start:stem([start,b],aim(v),l.fixed?null:palm(l.id),{wide:w,clear:min(1.7,far/2),least:.5}).from
    const way=sub(b,hand),out=length(way)<.1?null:stem([hand,b],aim(way),null,{wide:w}) // one straight line from the hand to the hit: a bent one shows its joints
    const a=out?.from??start,at=out?.at??[{s:0,x:start,w},{s:far,x:b,w}],long=at.at(-1).s
    at[at.length-1]={...at.at(-1),x:b}
    if(!calm&&r.phase==='hold'&&!q.gone&&!l.fixed&&!l.turn&&!hit&&q.age<.16)pen.palmTurn?.(q,l,a,hue)
    const fine=(pen.fineFront??!!pen.light)
    const bar=(from,to,h)=>{
      if(fine){
        if(to-from<.01)return
        const s=part(at,from,to)
        if(s.length)pour(pen,from===at[0].s?a:s[0].x,s.at(-1).x,w,h,soft*clear,hit&&to===long,r.elapsed,calm,l.turn?undefined:l.gap,r.phase==='hold'&&!q.gone&&!l.fixed&&!l.turn&&!hit)
        return
      }
      const core=part(at,from,to),whole=part(at,from,hit&&to===long?max(from,to-.64*w):to)
      for(let i=1;i<core.length;i++){const x=core[i-1],y=core[i];if(!out||x.s>=2.1*x.w)pen.glow(x.x,y.x,2.1*x.w,0,...color(h,.17))}
      lay(pen,whole,h.map(v=>1.15*soft*v),clear)
      lay(pen,core,h.map(v=>soft*(.8*v+.55)),clear,.36)
    }
    // A single front travels toward the dimming hand. The two segments never overlap.
    const tip=l.turn?tint(l.by):hue,seam=long*(1-(l.turn??0)),first=at[0].s
    if(l.turn&&seam>first){bar(first,seam,hue);bar(seam,long,tip)}
    else bar(first,long,tip)
    if(hit&&l.exit)emerge(pen,l.exit,b,hue,soft*ends*l.exit.light,calm)
    pen.glow(a,a,fine?min(.48,.38*w):min(1.7,1.2*w),0,...color(hue,.8))
    if(!fine||!hit){
      pen.glow(b,b,fine?min(.69,.56*w):2.3*w,0,...color(tip,fine?.48:.9))
      pen.lamp?.(b,(fine?32:100)*k,tip)
    }
    if(r.phase!=='drive')pen.glow(a,a,.45+.8*(1-l.cue),3,...color(hue,.55))
  }
}
