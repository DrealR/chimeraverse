// A full clash narrows only where the front actually reaches armor.
// Its skin uses the existing ray pass. Sparks inherit the plane and
// direction of the contact. Repeated lenses never advance their clock.
const {hypot,min,max,exp,sin,cos}=Math
const add=(a,b,t)=>a.map((v,i)=>v+b[i]*t)
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const norm=v=>{const d=hypot(...v)||1;return v.map(x=>x/d)}
import {section,strips} from './column.mjs'
import {ofColumn} from '../one-width/one-width.mjs'
export {radius} from './column.mjs'
export function pour(pen,a,b,w,hue,k,hit,seconds,calm,gap,liveHold=false){
 const d=sub(b,a),long=hypot(...d)
 if(!(k>.001&&long>.05&&w>0&&Number.isFinite(w)))return
 const v=norm(d),column=section(w,hit,gap),r=column.tip
 const beam={...column,r:ofColumn(column.w,long)} // each side stays as wide as it is, up to the place where they meet or land
 const lit=pen.light?.({...beam,liveHold,from:a,dir:v,a:0,b:long,hue,k:min(.96,k*.97)})
 if(!lit)strips(pen,a,b,v,long,beam,hue,k)
 if(!hit)return
 const t=seconds??0,burst=exp(-t*5),hot=hue.map(x=>(.36+x)*k)
 const face=add(b,v,-.115)
 pen.glow(face,face,min(.79,r*(.85+burst)),0,...hot)
 pen.glow(face,face,.18+.16*burst,0,...hot.map(x=>x*.57+.96*k))
 pen.lamp?.(b,(10+20*burst)*k,hue)
 if(calm||t>.40)return
 const side=norm(cross(v,Math.abs(v[1])<.85?[0,1,0]:[1,0,0])),up=cross(v,side)
 for(let n=0;n<16;n++){
    const age=t-.007*(n%5)
    if(age<0||age>.27)continue
    const angle=n*2.39996,dir=add(side.map(x=>x*cos(angle)),up,sin(angle))
    const away=.22+age*(6+1.5*(n%4)),drift=.16+age*(2+n%3)
    const p=add(add(b,dir,away),v,-drift)
    p[1]-=age*age*7
    const end=add(add(p,dir,.22+.19*(n%3)),v,-.13-.12*(n%4))
    pen.glow(p,end,.027+.011*(n%2),0,...hot.map(x=>(1.15+x)*max(0,1.2-age*4.6)))
 }
}
