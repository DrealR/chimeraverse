// Under water while the planet is open: the bed glows, and nobody swims in the dark. It reads the fight and never writes to it.
import {crack} from './planet/crack.mjs'
import {deeplight,LAMP} from './planet/way-out.mjs'
const {sin,cos,exp,max,min,hypot,PI}=Math,LOSES=[.35,.0605,.0542]
export function makeDeep({calm=false,phone=false,tint=()=>[1,1,1]}={}){
  let k=0
  return {
    get k(){return k},
    draw(pen,{s,q,eye,at,dt,trip=false}){
      const c=q&&!trip&&!s.aloft?crack(q):null,to=c?c.light:0;k+=(to-k)*(1-exp(-dt*(calm?1.2:3)));if(k<.01)return
      const own=q&&q.by>=0?tint(q.by):[1.5,.7,.3],m=max(...own,1e-3),hue=own.map((v,j)=>v/m*.55+[1,.55,.25][j]*.45)
      for(const f of s.f){if(f.out||f.within>=0||s.climb?.inside?.[f.i]===false)continue;const x=at(f.i),d=deeplight(k,x[1]-1);if(d>.02){const v=[eye[0]-x[0],eye[1]-x[1],eye[2]-x[2]],l=Math.max(1,hypot(...v));pen.lamp?.([x[0]+v[0]/l*5+2,x[1]+v[1]/l*5-2.5,x[2]+v[2]/l*5+2],1500*d,hue);pen.lamp?.([x[0]-2,x[1]-6,x[2]-3],900*d,hue)}}
      const d=deeplight(k,eye[1]);if(d<=0)return
      // Light that comes up through the water: wide soft patches on the bed, brighter the nearer they are, and slow shafts out of them.
      const n=phone?7:12;for(let i=0;i<n;i++){const a=i*2.39996,far=6+i*5.2,x=eye[0]+cos(a)*far,z=eye[2]+sin(a)*far,cell=[Math.round(x/9)*9,-LAMP.bed,Math.round(z/9)*9],l=hypot(cell[0]-eye[0],cell[1]-eye[1],cell[2]-eye[2]),odd=(v=>v-Math.floor(v))(sin(cell[0]*12.9+cell[2]*78.2)*43758.5),dim=hue.map((v,j)=>v*exp(-LOSES[j]*(j?l*.7:l*.22)))
        pen.glow(cell,cell,7+7*odd,0,...dim.map(v=>v*3.2*d))
        if(!calm&&odd>.35)pen.glow(cell,[cell[0]+4*(odd-.5),cell[1]+16+18*odd,cell[2]+3],1.6+1.8*odd,0,...dim.map(v=>v*.8*d))}
    }
  }
}
