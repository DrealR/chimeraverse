// A spectator's wake. The two strokes are made out of the same light as
// the other field signs, in the street, so a wall can still hide them.
import {inks} from '../games/signs.mjs'
import {passage,warm} from './passage.mjs'
const {min,max,sin,hypot}=Math
const ease=x=>x*x*(3-2*x)
const approach=(x,to,step)=>x<to?min(to,x+step):max(to,x-step)

export function wings(places,bodies,calm=false,stats) {
  const marks=new Map()
  function start(i,held,known){
    const m={lit:0,fold:held?1:0,t:known?1:0,heat:known?1:0,last:null,off:0,away:0}
    marks.set(i,m)
    return m
  }
  // A restored or newly visited field can already have several hands.
  // Their coats light up locally. Those arrivals happened before us.
  for(const {i,until} of places.values())start(i,until,true)
  let time=0,hidden=false
  return (view,at,eye,dt,playing,lamps,harbor)=>{
    if(!calm)time+=dt
    if(playing){marks.clear();hidden=true;return}
    const returning=hidden
    hidden=false
    if(!places.size&&!marks.size)return
    for(const m of marks.values()){m.on=false;m.off=max(0,m.off-dt)}
    for(const {i,until} of places.values()){
      if(!at[i]||bodies[i]?.out)continue
      const m=marks.get(i)??start(i,until,returning||until||calm)
      m.on=true
      if(m.off)continue
      m.held=!!until
      if(!m.lit){m.fold=m.held?1:0;m.folded=false;m.away=0}
      // A car's suspension can put its roof well below the pilot's
      // standing centre. Use the stage's own interpolated chassis.
      const rig=harbor?.find(q=>q.i===i&&q.rig&&q.pivot!=null)
      const p=rig?.x??at[i]
      m.last??=[0,0,0]
      m.machine=!!rig
      m.car=rig?stats?.[i]?.morph?.car??0:0
      for(let k=0;k<3;k++)m.last[k]=p[k]
    }
    const ink=inks(view),{line}=ink,{r,f,eye:lens}=eye
    const u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]]
    for(const [i,m] of marks){
      if(!m.last){marks.delete(i);continue}
      // An interruption can dim the coat straight away. Allow the
      // change to finish before brightening it again. A fluttering
      // line keeps it amber instead of blinking between the two colours.
      if(m.was&&!m.on){
        m.off=.37
        if(!calm&&m.t&&!m.leaving)m.leaving=m.last.slice()
      }
      m.away=!m.folded&&m.held?.37:max(0,m.away-dt)
      m.was=m.on;m.folded=m.held
      const showing=m.on&&!m.off
      // Open like two strokes of a pen. Fold inwards when the mind
      // takes over. Calm keeps these transitions but has no idle motion.
      m.lit=approach(m.lit,showing?1:0,dt*3.6)
      if(showing)m.fold=approach(m.fold,m.held||m.away?1:0,dt*2.6)
      // The lifting light leaves from the last place a friend held.
      // It does not follow a fighter already flying under its own mind.
      m.heat=approach(m.heat,showing?1:0,dt/.6)
      if(!calm){
        m.t=approach(m.t,showing&&!m.leaving?1:0,dt/.9)
        if(!m.t&&m.leaving){
          // Another driver can already be wearing a new glow. Finish
          // the old arc without replaying either arrival on that car.
          m.leaving=null
          if(showing)m.t=1
        }
        if(m.t>0&&m.t<1){
          const a=m.leaving??m.last,d=hypot(a[0]-lens[0],a[1]-lens[1],a[2]-lens[2])
          if(d>2)passage(ink,a,i,d,m.t,m.leaving?-1:1,min(1,(d-2)/4))
        }
      }
      if(!m.on&&!m.off&&!m.leaving&&!m.lit){marks.delete(i);continue}
      if(!m.lit)continue
      const p=m.last
      const d=hypot(p[0]-lens[0],p[1]-lens[1],p[2]-lens[2])
      if(d<=2)continue
      const near=min(1,(d-2)/4)
      const lit=ease(m.lit)*(calm?1:.32+.68*ease(m.heat)),fold=ease(m.fold)
      warm(lamps,p,lit*near*(1-.72*fold))
      const color=[.16+1.54*fold,1.68-.92*fold,1.31-1.14*fold]
      const v=bodies[i].v,pace=hypot(...v)
      const wind=-.41/(32+pace),lift=calm||m.machine?0:.07*sin(time*2.4+i)
      // At arm's length these trace the shoulders. As the lens pulls
      // back, the long ends rise above the roofs, still tied to the coat.
      // Give a broad roof room to open. A machine already has its
      // own suspension, so it does not borrow a pilot's breathing.
      const far=max(0,d-20),h=.57+.037*far+.57*m.car
      const w=(.91+.023*far+.51*m.car)*(calm?1:.7+.3*lit),spread=w*(1-.61*fold)
      const thick=.05+.0053*far+.023*m.car,k=lit*near*(.81+min(.6,far*.015))
      function point(side,x,y,bend){
        const shape=side*x*spread,rise=h*bend+w*y
        const lean=w*bend*wind
        return [p[0]+r[0]*shape+u[0]*rise+v[0]*lean,
          p[1]+r[1]*shape+u[1]*rise+v[1]*lean,
          p[2]+r[2]*shape+u[2]*rise+v[2]*lean]
      }
      const root=[p[0],p[1]-.13,p[2]]
      for(const s of [-1,1]){
        const a=point(s,.21,-.09,.5),b=point(s,.33,.14,.86)
        const c=point(s,.55,.39-.04*fold,.97)
        const e=point(s,.8,.52+lift-.1*fold,1)
        const tip=point(s,1,.73+lift-.04*fold,1)
        line(root,a,.72*thick,color,k*.27)
        line(a,b,thick,color,k*.53)
        line(b,c,thick*1.54,color,k)
        line(c,e,thick*1.15,color,k*.93)
        line(e,tip,thick*.7,color,k*.64)
        line(b,point(s,.71,.19+lift-.24*fold,.91),thick*.86,color,k*.66)
      }
    }
  }
}
