import {keep as keep_} from './kept.mjs'
// How a fighter decides. A table anybody can read: one line for every thing it could do now, one column for every thing that matters.
//
// Rule: a line's score is what it gives times the chance that it works, less the harm if it fails, the light it costs and the time it takes.
//       The highest line wins. A small wobble from the fight's own dice keeps two fights apart.
// Rule: every number in it is one a player could read off the screen: how far, how fast, how much light, who holds what, who is swinging.
// Rule: nobody knows what they have not seen. A saber behind you or behind a wall is not in the table until you notice it, and then
//       you know where you saw it last.
// A choice, not nature: how much each kind of fighter minds each column (KINDS). That is their character.
// Mass: none.
import {HILT,KEEP,RUSH,JOIN,WELD,FAR,CATCH} from './drops.mjs'
import {heft,carry,HAND} from './things.mjs'
const {min,max,exp,sqrt}=Math
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>sqrt(dot(a,a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:[0,0,1]},part=(v,a=0,b=1)=>max(a,min(b,v))
export const COLUMNS=Object.freeze(['gives','chance','harm','light','time'])
// One who will risk a lot for the saber, and one who looks after itself first.
export const KINDS=Object.freeze([Object.freeze({name:'bold',gives:1.15,harm:.6,light:.35,time:.3}),Object.freeze({name:'careful',gives:1.05,harm:.85,light:.45,time:.24})])
const FIGHT=new Set(['strike','beam','well','hurl','step','grab'])
export const WOBBLE=.05,AGAIN=.3 // how far the dice can move a score, and s until it thinks again while something lies on the ground
// Seconds for a body to fly that far, and for a pulled saber to come.
export const reaching=d=>.15+sqrt(2*max(0,d)/380),coming=d=>.15+2*max(0,d)/RUSH
// The chance to be there first, from the two times.
export const first=(mine,theirs)=>1/(1+exp(-(theirs-mine)*5))
// Does the straight way to it go past them? 1 for a clear way, less the closer it passes.
export function past(from,to,them){
  const d=sub(to,from),l2=dot(d,d)||1,t=part(dot(sub(them,from),d)/l2),gap=len(sub(add(from,d,t),them));return t<=0?1:part(gap/16,.12,1)
}
export const score=(row,kind)=>kind.gives*row.gives*row.chance-kind.harm*row.harm*(1-row.chance)-kind.light*row.light-kind.time*min(1,row.time/2)
// What is known, laid side by side. `me` and `them` are plain readings, `things` only what `me` has noticed.
export function options({me,them,things,prices,full,near=18,lump=null}){
  const rows=[],far=len(sub(them.x,me.x)),close=1/(1+far/22),bite=(them.armed?1:.4)*(1.35-me.plates),danger=part(bite*close*(them.swings?1.6:.8)),rich=e=>me.charge>=e
  // They saw what you did last. The same thing again surprises nobody.
  const again=k=>FIGHT.has(k)?1-.16*(me.did??[]).filter(q=>q===k).length:1
  const line=(key,o)=>rows.push({key,gives:0,harm:0,light:0,time:0,thing:-1,...o,chance:(o.chance??1)*again(key)})
  // ---- the two who fight
  const stands=them.guards?.25:them.down?.85:.6,hand=me.armed?1:.5
  if(me.free&&far<210)line('strike',{gives:.75*hand*(me.one?.85:1)*(them.armed?1:1.2),chance:part(stands*(them.swings&&!me.armed?.5:1)),harm:bite*.55,time:reaching(far)})
  if(me.guards)line('guard',{gives:danger*1.1,chance:them.swings?.75:.3,harm:.12,time:.2})
  line('dodge',{gives:danger*(me.armed?.7:1.25),chance:part(.5+far/90),harm:danger*.5,time:.35})
  if(rich(prices.beam)&&far>16)line('beam',{gives:.72,chance:part((them.guards?.2:.6)*(far>140?.6:1)),harm:danger*.9,light:prices.beam/full,time:.5})
  if(rich(prices.well)&&far<110)line('well',{gives:.66,chance:.55,harm:danger*.4,light:prices.well/full,time:.6})
  if(rich(prices.hurl)&&far<130&&!me.one)line('hurl',{gives:.62,chance:.5,harm:danger*.4,light:prices.hurl/full,time:.6})
  if(rich(prices.step)&&far>50)line('step',{gives:.62*hand,chance:.7,harm:bite*.4,light:prices.step/full,time:.45})
  if(me.grabs&&far<near+7)line('grab',{gives:.6,chance:part((them.guards?.8:.45)*(them.swings?.4:1)),harm:bite*.6,time:reaching(far)})
  // ---- what stands about: the heavier it is the more it does, and the longer it is in the hand
  if(lump&&me.grabs&&rich(prices.fling??0)&&far>30){const d=len(sub(lump.x,me.x)),h=heft(lump.mass);line('lift',{gives:.8+.6*h,chance:part((them.down?.85:.62)*past(me.x,lump.x,them.x)),harm:danger*.7,light:(prices.fling??0)/full,time:reaching(d)+.6+.4*h})}
  // ---- what lies about
  for(const t of things){
    const d=len(sub(t.x,me.x)),his=len(sub(t.x,them.x)),clear=past(me.x,t.x,them.x),race=reaching(his)+(them.needs?0:.35)
    if(t.kind==='hand'){
      if(t.owner!==me.i)continue
      const time=coming(d)+WELD,light=(KEEP*coming(d)+JOIN)/full;if(me.calls&&d<FAR&&rich(light*full))line('mend',{thing:t.n,gives:t.side?.7:1.1,chance:part(.95-danger*.6),harm:danger,light,time})
      else if(d>25)line('near',{thing:t.n,gives:.7,chance:clear*.8,harm:danger*.6,time:reaching(d)});continue // too far or too poor to call it yet: at least be near it
    }
    const own=t.owner===me.i,needs=!me.armed,gives=needs?1.2:(own?.35:them.needs?.62:.3)
    if(!me.empty)continue
    const key=needs||own?'fetch':'take',go=reaching(max(0,d-CATCH))+.1
    line(key,{thing:t.n,gives,chance:part(first(go,race)*clear),harm:danger*(needs?.8:.6)*(clear<.5?1.5:1),time:go})
    if(me.calls&&d<FAR){const time=coming(d),light=(KEEP*time+.5*HILT*RUSH*RUSH*part(d/60))/full;if(rich(light*full))line(needs||own?'call':'steal',{thing:t.n,gives,chance:part(first(time,them.needs?reaching(his):race)*(them.pulls===t.n?.45:1)*(1-.65*danger)),harm:danger*1.1,light,time})}
    if(them.needs&&me.armed&&his>8)line('between',{thing:t.n,gives:.5,chance:first(reaching(d),reaching(his)),harm:.1,time:reaching(d)*.5})
  }
  return rows
}
// The highest line, with the wobble. `dull` picks blindly: it is here so that the table can be measured against it.
export function pick(rows,kind,r,{dull=false}={}){
  let best=null;for(const row of rows){row.score=score(row,kind);row.total=dull?r():row.score+(r()-.5)*2*WOBBLE;if(!best||row.total>best.total)best=row}
  return best
}
const shapes={up:[[0,0,0],[0,1,.12]],down:[[0,1,0],[0,0,.12]],right:[[0,0,0],[1,0,.12]],left:[[1,0,0],[0,0,.12]],triangle:[[0,0,0],[.5,.9,.06],[1,0,.12],[0,0,.18]],zed:[[0,1,0],[1,1,.06],[0,0,.12],[1,0,.18]]},ways=Object.keys(shapes)
// How long one choice is held, s.
const SEES=60 // m: how far off it thinks of a bus as something to throw
const HOLD={near:.7,fetch:.9,take:.8,call:1.6,steal:1.4,mend:3,between:.6,dodge:.35,guard:.25,lift:1.5}
export function chooser({s,arms,r,solid,price,full,FULL=full,wits,stand=[],fling=0,near=()=>null}){
  const mem=s.f.map(()=>({did:[],seen:new Map(),now:null,again:0,why:null,sign:0}))
  // Rule: what is in front of the eyes with nothing between, or so near that it is heard.
  function sees(f,t){
    const d=sub(t.x,f.x),l=len(d);if(l<9)return true;if(l>190||dot(d,f.face)<.2*l)return false
    if(!s.aloft){const n=min(24,l/4|0),w=d.map(q=>q/(n+1));for(let k=2;k<n;k++)if(solid(add(f.x,w,k)))return false}
    return true
  }
  function look(f,m){
    for(const t of arms.things){if(t.by>=0){m.seen.delete(t.n);continue}
      if((t.from===f.i&&t.age<.4)||(s.tick+t.n+f.i)%6===0&&sees(f,t))m.seen.set(t.n,[...t.x])
      if(m.seen.has(t.n)&&len(sub(m.seen.get(t.n),f.x))<6&&len(sub(t.x,f.x))>14)m.seen.delete(t.n)} // it is not where it was
  }
  const plates=f=>arms.whole(f),needs=f=>!arms.armed(f)
  function read(f,o,m){
    const e=s.f[o.i],me={i:f.i,x:f.x,did:m.did,charge:f.charge,plates:plates(f),armed:arms.armed(f),one:arms.one(f),free:!f.act&&f.wait<=0,guards:f.guardWait<=0,grabs:arms.grabs(f)&&f.handWait<=0,empty:arms.free(f)>=0,calls:f.down<=0&&!f.act}
    const them={i:o.i,x:o.x,armed:e?arms.armed(e):true,needs:e?needs(e):false,swings:!!o.live,guards:o.guard>=0,down:(e?.down??0)>0,pulls:e?.arms.calls??-1}
    return {me,them,lump:m.lump??null,things:[...m.seen].map(([n,x])=>({n,x,kind:arms.things[n].kind,owner:arms.things[n].owner,side:arms.things[n].side})),prices:stand.length?{...price,fling}:price,full:FULL,near:arms.near}
  }
  const calm=out=>({...out,stroke:null,power:null,guard:false,grab:null,throw:null})
  // Where the thing it misses most was seen last.
  function wanted(f,m){let best=null,least=1e9;for(const [n,x] of m.seen){const t=arms.things[n];if(t.kind==='hand'?t.owner!==f.i:arms.armed(f))continue;const l=len(sub(x,f.x))+(t.kind==='hand'?60:0);if(l<least){least=l;best=x}}return best}
  // What the chosen line does with the hands and feet.
  function act(f,o,m,row,out){
    const d=sub(o.x,f.x),n=unit(d),side=cross([0,1,0],n),at=m.seen.get(row.thing)??f.x,go=sub(at,f.x)
    switch(row.key){
      case 'strike':return m.done?out:(m.done=true,{...calm(out),stroke:shapes[ways[r()*ways.length|0]]})
      case 'beam':case 'well':case 'hurl':case 'step':return m.done?out:(m.done=true,{...calm(out),power:row.key})
      case 'grab':return m.done?out:(m.done=true,{...calm(out),grab:true})
      case 'guard':return {...calm(out),guard:true}
      case 'lift':{if(!m.lump)return out;const by=sub(m.lump.x,f.x),l=len(by);return {...calm(out),move:unit(add(by,[0,1,0],2)).map(q=>q*part(l/12,.5)),boost:l>12,grab:l<HAND+1?true:null}}
      case 'dodge':{const need=wanted(f,m),to=need?unit(sub(need,f.x)):[0,.25,0];return {...calm(out),move:unit(add(add(side.map(q=>q*m.sign),n,-.8),to,1.1)),boost:true}} // out of the way, and nearer to what it has lost
      case 'near':case 'fetch':case 'take':return {...calm(out),move:unit(add(go,[0,1,0],1)),boost:len(go)>9}
      case 'call':case 'steal':return {...calm(out),call:row.thing,move:unit(add(side.map(q=>q*m.sign*.6),n,-.8)),boost:len(d)<40}
      case 'mend':return {...calm(out),call:row.thing,move:unit(add(side.map(q=>q*m.sign*.6),n,-1)),boost:len(d)<60}
      case 'between':{const mid=add(at,unit(sub(o.x,at)),7);return {...calm(out),move:unit(sub(mid,f.x)),boost:len(sub(mid,f.x))>14,guard:!!o.live&&len(d)<40}}
    }
    return out
  }
  // One machine, one step. `out` is what its hands were about to do.
  function hands(f,o,plan,out){
    const m=mem[f.i];look(f,m)
    if(f.hold?.piece?.kind&&s.phase==='fight'&&o.i>=0&&!f.heldBy.length)return {...calm(out),...carry({f,o,solid})}
    if(s.phase!=='fight'||f.out||f.heldBy.length||f.hold||f.down>0||f.within>=0||f.draw||f.seam||o.i<0){m.now=null;return out}
    const asks=!!(out.stroke||out.power),loose=m.seen.size>0||needs(f)
    if(m.now){const t=arms.things[m.now.thing];if(s.time>m.until||t&&(t.by>=0||!m.seen.has(t.n)))m.now=null}
    if(!m.now&&(asks||loose&&s.time>=m.again&&!f.act)){
      if(stand.length){const t=near(f.x,SEES);m.lump=t?{x:t.at,mass:t.mass}:null}
      const rows=options(read(f,o,m));if(!rows.length)return out
      const kind=KINDS[f.i%KINDS.length],best=pick(rows,kind,r,{dull:wits?.[f.i]===false})
      m.again=s.time+AGAIN;m.now=best;m.done=false;m.did=[best.key,...m.did].slice(0,3);m.until=s.time+(HOLD[best.key]??.1);m.sign=r()<.5?-1:1
      m.why={at:s.time,kind:kind.name,chose:best.key,thing:best.thing,rows:rows.map(({key,thing,gives,chance,harm,light,time,score})=>({key,thing,gives,chance,harm,light,time,score}))}
    }
    return m.now?act(f,o,m,m.now,out):out
  }
  return  keep_({hands,sees,why:i=>mem[i]?.why??null,knows:i=>[...(mem[i]?.seen.keys()??[])],forget(){for(const m of mem){m.seen.clear();m.now=null;m.why=null}}},()=>({set:[s,arms,r,solid,price,full,FULL,wits,stand,fling,near],held:[mem]}),v_=>{[s,arms,r,solid,price,full,FULL,wits,stand,fling,near]=v_})
}
