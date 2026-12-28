// One set of ears for the house and the game bus. A close spot mic joins the
// camera mic for the featured exchange. Never send the effect twice.
const calls=Object.freeze({clash:'cross','seam-open':'clash','seam-together':'lean',grab:'grab',fling:'throw',slam:'wall',dive:'dive',step:'dodged',loose:'loose',hit:'hit',burn:'thud'})
const priority=Object.freeze({clash:8,'seam-open':9,'seam-together':6,slam:7,grab:6,fling:6,dive:5,step:4,loose:4,burn:2,hit:1})
export function spot(e,ear,focus){
 if(!e.at||!ear)return null
 const d=Math.hypot(e.at[0]-ear.x[0],e.at[1]-ear.x[1],e.at[2]-ear.x[2])
 if(!Number.isFinite(d))return null
 const close=focus>=0&&(e.by===focus||e.to===focus)
 if(!close&&d>112)return null
 if(!close||d<=12)return ear
 return {...ear,x:e.at.map((p,k)=>p+12*(ear.x[k]-p)/d),v:[0,0,0]}
}
export function house(ears,shout){
 let current=null,call=null,weight=0,opened=false,ended=false,played=0,announced=0,duck=false
 const offer=(id,w)=>{if(id&&w>weight){call=id;weight=w}}
 function effect(e,ear,pace,side){
   if(side>=0&&Object.hasOwn(calls,e.type))offer(calls[e.type],priority[e.type])
   const ok=ears.play(e,ear,pace,side)
   if(ok)played++
   return ok
 }
 function frame(dt,game,world){
   const g=game.flight??game.match
   if(!g){
      if(current)shout.arena(null,0,true)
      current=null;return
   }
   if(current!==g){
     current=g;opened=ended=false;weight=0;call=null;played=announced=0
     shout.arena(null,0,true)
   }
   const p=g.s.f[g.flight?.picks?.kick??game.follow]??g.s.f[g.own]??g.s.f[0]
   // The city frame is suspended during Games. This same step keeps the
   // radio, deferred sample bank, filters, flight and impact score alive.
   ears.hum({height:Math.max(0,p.x[1]),speed:Math.hypot(...p.v),dt,wet:0,out:false,
     keep:1,pace:g.s.pace??1,world,door:{real:1},fight:{...g.s,f:[p,g.s.f[p.target]??g.s.f.find(f=>f!==p)]}})
   if(!opened&&g.s.time<3&&!g.result)offer('start',10)
   if(!ended&&g.result)offer('end',11)
   const said=shout.arena(call,weight,false,dt)
   if(said){
     if(call==='start')opened=true
     if(call==='end')ended=true
     announced++
   }
   weight=0;call=null
 }
 return {frame,effect,get read(){return {cues:played,calls:announced,playing:ears.going,ready:ears.known,voice:shout.on}}}
}
