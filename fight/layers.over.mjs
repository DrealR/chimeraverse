// Going over from one layer into the other, inside the fight. The law is layers.mjs; here it moves a body and everything that belongs to it.
import {LAYER,change,high,lean,place,round} from './layers.mjs'
import {velocity} from './clash.mjs'
import {turnTwins} from './more.mjs'
import {DEEP} from './planet/way-out.mjs'
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=v=>Math.hypot(v[0],v[1],v[2])
// gone: the planet under this town has been broken. There is nothing to be inside of until it is whole again.
export function layersOf({s,G,S,here,say,gone=()=>false,edge=()=>null}){
  const R=here.R,tall=f=>G[f.i].inside?f.x[1]:high(R,f.x),near=(f,x)=>len(sub(f.x,x))<LAYER.near
  // Whoever goes over takes everything close by along as one stiff piece: nobody beside you comes nearer or gets further away by it.
  function goes(f,c){
    const at=[...f.x],mates=s.f.filter(o=>o===f||G[o.i].inside===G[f.i].inside&&near(o,at)),t=v=>lean(v,c.d,c.a),put=x=>add(c.to,t(sub(x,at)))
    for(const g of mates){const x=g.x,q=G[g.i]
      g.p=t(g.p);g.v=velocity(g);g.face=t(g.face);if(g.act?.dir)g.act={...g.act,dir:t(g.act.dir)};if(g.act?.aim)g.act={...g.act,aim:t(g.act.aim)};if(g.draw?.dir)g.draw={...g.draw,dir:t(g.draw.dir)}
      for(const k of g.chips){k.x=put(k.x);k.v=t(k.v)}
      if(s.twins?.[g.i]?.gift)turnTwins(s.twins[g.i],put,t)
      if(q.pull)for(const k of ['v','lead','hand'])if(q.pull[k])q.pull[k]=t(q.pull[k])
      if(q.glide)q.glide={...q.glide,v:t(q.glide.v),a:t(q.glide.a),push:t(q.glide.push)};g.jumped=s.tick;g.trail=g.trail.map(p=>[...put(p),p[3]]);g.was=null;if(g.step)g.step={...g.step,to:put(g.step.to)}
      g.x=put(x);q.inside=c.inside;q.path=null;q.step=null;for(const k of ['nose','aim'])if(Array.isArray(q[k])&&q[k].length===3)q[k]=t(q[k])
      say('layer',g.x,{by:g.i,how:c.how,d:c.d,a:c.a,from:x})}
    const ours=new Set(mates.map(g=>g.i))
    for(const g of mates)if(g.last){g.last={...g.last,dir:t(g.last.dir)};if(g.last.at)g.last.at=put(g.last.at)}
    for(const e of s.endless??[])if(ours.has(e.by)){e.from=put(e.from);e.dir=t(e.dir)} // the light that does not end, and whoever is still throwing it (planet/)
    for(const b of s.beams)if(ours.has(b.by)){if(b.dir)b.dir=t(b.dir);b.from=put(b.from)}
    for(const a of S.loose)if(a.to>=0&&ours.has(a.to)){a.v=t(a.v);a.x=put(a.x)}
    for(const h of s.wells)if(len(sub(h.at,at))<LAYER.near)h.at=put(h.at)
    for(const h of s.slabs)if(h.torn&&h.hands.length)h.at=put(h.at)
  }
  return {
    real:f=>G[f.i].inside?place(R,f.x):f.x,
    // A line somebody sends, as it really runs among the worlds.
    line(i,from,dir){if(!G[i]?.inside)return {from,dir};const {d,a}=round(R,from);return {from:place(R,from),dir:lean(dir,d,a)}},
    // Somebody was set down somewhere, and it is known on which side of the air that is.
    side(i,inside){G[i].inside=inside;S.inside=G.map(g=>g.inside)},
    all(){for(const f of s.f)if(G[f.i].inside){const {d,a}=round(R,f.x);goes(f,{how:'leave',inside:false,to:place(R,f.x),d,a})};S.inside=G.map(g=>g.inside)},
    // Out: whoever is beside you comes too. In: only when nobody beside you is still above the top, or the two of you would go in and out for ever.
    step(){for(const f of s.f){if(f.within>=0){G[f.i].inside=G[f.within].inside;continue} // two in one body are in one place
      if(!G[f.i].inside&&(high(R,f.x)<DEEP||gone(f)))continue;const c=change(here,G[f.i].inside,f.x)??(G[f.i].inside?edge(f):null);if(!c)continue
      if(c.how==='enter'&&s.f.some(o=>o!==f&&!G[o.i].inside&&near(o,f.x)&&tall(o)>here.air*LAYER.out))continue
      // The line cuts through a group for a moment. Let one person take it over, once.
      if(c.how==='round'){
        const lead=s.f[f.heldBy[0]]??(f.hold?f:s.f[S.lead])
        if(lead&&lead!==f&&G[lead.i].inside&&near(lead,f.x))continue
      }
      goes(f,c)}S.inside=G.map(g=>g.inside)}
  }
}
