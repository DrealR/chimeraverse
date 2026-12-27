// The far houses come from exactly one site list. The wheel can move beyond
// its rest box, so keep a turning part even if its pin has just gone past us.
import {visible} from './visible.mjs'
import {worlds} from '../voyage.mjs'
const still=[1,0,0,0,1,0,0,0,1],axis=[0,0,0],straight=[1,0,1,0]

export function horizon(gl,{mesh,give,fronts,grids,cityOf,wears,cities}){
  const up=[]
  function put(c,{parts,turning,globe,request},upgrade=false){
    const list=[...parts,...turning]
    const filled=list.map(({data,index,staged,...p})=>({...p,m:staged??mesh(data,index)}))
    if(upgrade&&c.far?.request){
      c.far.split=c.far.parts.length
      c.far.parts.push(...filled)
      c.far.request=null
      c.far.rise=0
    }else c.far={name:worlds[c.world].key,globe,request,parts:filled}
    return list.reduce((n,p)=>n+p.data.length,0)
  }
  function take(c,at,turn){
    // A second pass of the same street can offer the same skyline again.
    // Keep one submission per place, with the latest turn of the wheel.
    if(c?.far?.parts){
      const same=up.length&&up.find(p=>p.f===c.far&&p.at[0]===at[0]&&p.at[1]===at[1]&&p.at[2]===at[2])
      if(same)same.turn=turn
      else up.push({f:c.far,at,turn})
    }
    return !!c&&wears(c)===2
  }
  function far(name,at,turn,shown){
    if(fronts){
      const i=worlds.findIndex(w=>w.key===name),g=grids[i]
      if(fronts.has(g))return take(cityOf(g,i),at,turn)
    }
    if(shown)for(const c of cities.values())if(c.far?.name===name)return take(c,at,turn)
    return false
  }
  function draw(o,VP,from,low,high){
    if(!up.length)return 0
    let tris=0
    gl.worldBend?.laid?.(true)
    const k=gl.worldBend?.drop?.(1,0)??0
    give(o,{uLoose:1,uWait:0,uSpin:still,uHigh:high})
    for(const {f,at,turn} of up){
      const move=at.map((v,j)=>v+from[j])
      // put() lays every fixed row before the first bell or wheel. The
      // card can remember their common turn for this whole stretch of town.
      const light=f.split===undefined?1:Math.max(1-f.rise,high)
      function rows(start,end,show,other){
        give(o,{uGlobe:f.globe,uMove:move,uPin:axis,uTurn:straight,uShow:show,uOther:other})
        for(let i=start;i<end;i++){
          const p=f.parts[i]
          if(p.pin){
            const angle=turn(p.i)
            give(o,{uPin:p.pin,uTurn:[Math.cos(angle),Math.sin(angle),...(p.across??[1,0])]})
          }else if(!visible(VP,p.box,move,low,k))continue
          gl.bindVertexArray(p.m.vao)
          gl.drawElements(gl.TRIANGLES,p.m.n,p.m.type,0)
          tris+=p.m.n/3
        }
      }
      if(light>0)rows(0,f.split??f.parts.length,light,0)
      if(light<1)rows(f.split,f.parts.length,1,light)
    }
    gl.worldBend?.laid?.(false)
    give(o,{uGlobe:axis,uHigh:0,uShow:1,uOther:0})
    return tris
  }
  return {put,far,draw,begin(){up.length=0}}
}
