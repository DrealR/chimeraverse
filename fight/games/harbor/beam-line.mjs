// The arena already owns the beams, their shapes and the light falling on the world.
// Pass the same contact, hands and clock to its painters once, before any of the lenses.
import {palmTurn} from '../../effects/arc-light/palm.mjs'
import {plate} from '../../clash/strike.mjs'
import {drawBeam,drawSeam} from '../../stage.mjs'
import {makeRays,MOST} from '../../ray.light.mjs'
import {makeMeeting,FEW} from '../../meeting.light.mjs'

// A person's knuckle is relative to the body in this picture. A Breakwater
// rusher's solved wrist is already in the field. Never borrow a pooled actor's old hand.
export function palms(actors,harbor,at,full){
  const hands=new Map()
  for(const item of harbor??[]){
    const hand=item.rush?.rig?.arms?.[0]?.hand
    if(hand)hands.set(item.i,[hand.x,hand.y,hand.z])
    else if(!hands.has(item.i))hands.set(item.i,null)
  }
  for(const {i,p} of actors){
    if(i<0||!full.has(i)||hands.has(i)||!p.palm||!at[i])continue
    hands.set(i,at[i].map((v,j)=>v+p.palm[j]))
  }
  return i=>hands.get(i)??null
}

export function fieldLight({phone=false,calm=false}={}){
  const beams=makeRays({phone}),meetings=makeMeeting({phone})
  const capacity=phone?4:MOST
  const clear=()=>{beams.clear();meetings.clear()}
  function show(view,pen,{s,met,eye,at,actors,harbor,full,tint,folk=null}){
    // The same clock drives the blow, the press, and the cloud. A paused
    // simulation or a second camera must never start another blast.
    const time=s.time,palm=palms(actors,harbor,at,full),body=i=>at[i]??null
    let left=capacity,open=FEW
    const light=b=>{if(!beams.add(b))return false;left--;return true}
    let turns
    const ink=Object.create(pen,{
      palmTurn:{value:(q,l,a,hue)=>{
        if(!full.has(l.id)||harbor?.some(v=>v.i===l.id)||!ink.fineFront||(turns?.length??0)>=(phone?10:30))return
        const path=palmTurn(q,l,palm(l.id),a,hue,phone,calm)
        if(path.length)(turns??=[]).push(...path)
      }},
      plate:{value:(i,from)=>plate(harbor,at,i,from)},fineFront:{value:!!(view.old??view).gl?.createShader},light:{get:()=>left>0?light:null},
      pressed:{value:q=>meetings.pressed(q)},
      meet:{value:(q,o)=>{
        if(!q.gone&&!open)return false
        if(!meetings.add(q,o))return false
        if(!q.gone)open--
        return true
      }},
      met:{value:q=>meetings.has(q)}
    })
    // Long exchanges get first use of the round lights. When the hardware
    // budget is full, stage.mjs still draws the remaining streams as geometry.
    for(const q of met)drawSeam(ink,q,{eye,tint,calm,time,body,palm})
    for(const b of s.beams)drawBeam(ink,b,{tint,calm,time,palm})
    // show also clears the last frame. Use the original order so both passes
    // compose on the same view and each camera supplies its own depth and eye.
    if(turns)for(const bar of turns)pen.glow(...bar)
    beams.show(view,{time,calm})
    meetings.show(view,{time,calm,folk})
  }
  return {show,clear,beams:beams.stats,meetings:meetings.stats}
}
