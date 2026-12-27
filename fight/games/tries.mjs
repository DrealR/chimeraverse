// What one Chimera and its two others tried, what landed, and by how much the rest went past. Read off the law while it happens.
//
//   const t=makeTries({g,i,put});   after every step: t.after();   at the end: t.sum()   t.lines()
//
// Rule: it only reads. A blow that nobody could have been hit by counts as a try too: that is what a list like this is for.
import {REACH} from '../arena.mjs'
import {MORE} from '../more.mjs'
// Distance to the closest point on this step of a beam.
function passes(a,b,x){
  const v=b.map((q,k)=>q-a[k]),p=x.map((q,k)=>q-a[k])
  const dot=u=>u.reduce((sum,q,k)=>sum+v[k]*q,0)
  const t=Math.min(1,Math.max(0,dot(p)/(dot(v)||1)))
  return Math.hypot(...p.map((q,k)=>q-t*v[k]))
}
const {hypot,max,min}=Math
export const SOON={blade:.55,hand:3,stone:3,beam:9} // s in which something has to come of it
export const WORDS={blade:'Blade',ram:'Ram',hand:'Hand',push:'Push',beam:'Beam',stone:'Stone',twins:'Your other two'}
const GOES=3,far=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),round=v=>Math.round(v*10)/10
export function makeTries({g,i,put=()=>{}}){
  const s=g.s,f=s.f[i],all=[],seen=new WeakSet,went=[false,false];let open=[]
  const rivals=()=>s.f.filter(o=>o!==f&&!o.out&&o.side!==f.side)
  function begin(way,more={}){const t={way,n:s.tick,at:s.time,until:s.time+(SOON[way]??0),near:1/0,by:-1,to:-1,J:0,hand:g.seat===i,...more};open.push(t);return t}
  function end(t,how,more={}){if(!open.includes(t))return;open=open.filter(q=>q!==t);const reach=t.way==='blade'?REACH:t.way==='twins'?MORE.reach:0
    const r={way:t.way,how,n:t.n,hand:t.hand,to:t.to,J:t.J,...more};if(how==='missed'&&t.near<1/0){r.m=round(max(0,t.near-reach));r.beside=t.by}all.push(r);put(['try',r.n,r])}
  const closer=(t,x)=>{for(const o of rivals()){const m=far(x,o.x);if(m<t.near){t.near=m;t.by=o.i}}}
  const last=way=>open.findLast(t=>t.way===way)
  return {
    after(){
      for(const b of s.beams??[])if(b.by===i&&!seen.has(b)){seen.add(b);const over=b.piece?last('beam'):null;if(over)over.all.push(b);else begin('beam',{all:[b]})}
      for(const e of s.events){
        if(e.type==='swing'&&e.by===i){const was=last('blade');closer(begin('blade'),f.x);if(was)end(was,'missed')}
        else if(e.type==='hit'&&e.by===i){const t=last('blade')??begin('blade');t.to=e.to;t.J+=e.energy??0;if((e.rush??0)>0&&(e.closing??0)>=220)t.way='ram';end(t,'landed')}
        else if((e.type==='soak'||e.type==='spring')&&e.by===i){const t=last('blade');if(t){t.to=e.to;end(t,'guarded')}}
        else if(e.type==='clash'&&(e.by===i||e.to===i)){const t=last('blade');if(t){t.to=e.by===i?e.to:e.by;end(t,'met')}}
        else if(e.type==='reach'&&e.by===i)begin('hand',{to:e.to})
        else if(e.type==='grab'&&e.by===i&&e.to>=0){const t=last('hand')??begin('hand');t.to=e.to;end(t,'landed')}
        else if(e.type==='miss'&&e.by===i){const t=last('hand');if(t)end(t,'missed')}
        else if(e.type==='will-push'&&e.by===i){const t=begin('push');closer(t,f.x);t.to=e.to??-1;end(t,e.to>=0?'landed':'missed')}
        else if(e.type==='burn'&&e.by===i){const t=last('beam');if(t){t.to=e.to;t.J+=e.energy??0;t.hit=true}}
        else if(e.type==='mirror'&&e.to===i){const t=last('beam');if(t&&!t.hit){t.to=e.by;t.back=true}}
        else if(e.type==='hurl'&&e.by===i)begin('stone')
        else if(e.type==='pelt'&&e.by===i){const t=last('stone');if(t){t.to=e.to;t.hit=true}}
        else if(e.type==='more'&&e.by===i&&(e.part==='hit'||e.part==='turned')){const t=begin('twins',{to:e.to,J:e.part==='hit'?e.energy??0:0,one:e.one});end(t,e.part==='hit'?'landed':'guarded');went[e.one]=true}
      }
      // One of the other two struck, and nothing was there.
      s.twins?.[i]?.two?.forEach((t,k)=>{const now=t.stage===GOES&&!!t.done;if(now&&!went[k]){const o=t.to>=0?s.f[t.to]:null,q=begin('twins',{one:k,to:t.to});if(o){q.near=far(o.x,t.x);q.by=o.i}end(q,'missed')}went[k]=now})
      for(const t of [...open]){
        if(t.way==='blade'||t.way==='hand')closer(t,f.x)
        else if(t.way==='beam'){for(const b of t.all)if(!b.done||s.tick-t.n<2){const to=b.from.map((v,k)=>v+b.dir[k]*b.head);for(const o of rivals()){const m=passes(b.from,to,o.x);if(m<t.near){t.near=m;t.by=o.i}}}
          if(t.all.every(b=>b.done||!s.beams.includes(b)))end(t,t.hit?'landed':t.back?'guarded':'missed')}
        else if(t.way==='stone'&&s.loose&&s.tick%4===0)for(let k=0;k<s.loose.n;k++)if(s.loose.by?.[k]===i)closer(t,[s.loose.x[k*3],s.loose.x[k*3+1],s.loose.x[k*3+2]])
        if(s.time>=t.until)end(t,t.hit?'landed':'missed')
      }
    },
    close(){for(const t of [...open])end(t,t.hit?'landed':'cut off')},
    get all(){return all},
    // One row for each way: tried, landed, on a guard, missed, and the middle one of the misses in metres.
    sum(){const by={};for(const r of all){const w=by[r.way]??={way:r.way,tried:0,landed:0,guarded:0,missed:0,J:0,m:[]};w.tried++;if(r.how==='landed')w.landed++;else if(r.how==='guarded'||r.how==='met')w.guarded++;else if(r.how==='missed'){w.missed++;if(r.m!==undefined)w.m.push(r.m)}w.J+=r.J}
      return Object.values(by).map(w=>({...w,J:round(w.J/1e6),m:w.m.length?w.m.sort((a,b)=>a-b)[w.m.length>>1]:null})).sort((a,b)=>b.tried-a.tried)},
    lines(){return this.sum().map(w=>`${WORDS[w.way]}: ${w.tried} tried, ${w.landed} landed${w.guarded?`, ${w.guarded} on a guard`:''}${w.missed?`, ${w.missed} missed${w.m===null?'':w.m>0?` by ${w.m} m`:', near enough and too early or too late'}`:''}.`)}
  }
}
