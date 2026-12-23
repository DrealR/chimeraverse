// What the picture shows when somebody lifts something that stood about, throws it, and when it lands on somebody (things.mjs says when).
//
// Rule: everything grows with the weight, and with nothing else. A cart leaves a breath of dust, a bus leaves a ring of it, and where a bus lands the ground is hidden.
// Rule: no light of its own. Nothing here flashes, so a hundred of them in a row would not either.
// Mass: the dust and the splinters, which have the colour of what was thrown. What is within reach has a thin line of light under it: that is the whole sign.
import {heft,SHAPES} from './things.mjs'
const {min,max,cos,sin,PI,round}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],fine=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)
const LOOK=Object.freeze({bus:[.9,1.15,1.25],car:[.8,1,1.05],cart:[1.1,.6,.35],lamp:[2,1.3,.6],sign:[.9,1.1,1.5],tank:[.8,.5,.3],rubble:[.7,.64,.56]}),DUST=[.62,.56,.48]
const known=e=>e&&Object.hasOwn(LOOK,e.kind)&&fine(e.at)
export const FULL_SPEED=110 // m/s a thing lands with that leaves everything it has
/** One event becomes dust and splinters. out: {spark, puff}. Gives back how hard the picture shakes, or null when it is not about a thing. */
export function heaved(e,{out,r=Math.random,few=1}={}){
  if(!['lift','fling','slam'].includes(e?.type)||!known(e))return null
  const k=heft(e.mass),c=LOOK[e.kind],at=e.at,round_=(n,wide,up,size,grow,life,thick)=>{for(let i=0;i<n;i++){const a=(i+r()*.6)/n*2*PI,o=[cos(a),0,sin(a)];out.puff(add(at,o,1+2*k),[o[0]*wide,up*r(),o[2]*wide],size,grow,life,DUST.map(v=>v*(.75+.35*r())),thick)}}
  if(e.type==='lift'){ // the ground lets go of it
    round_(round((4+10*k)*few),5+13*k,2+2*k,.7+.8*k,2.5+3*k,.9+.7*k,.24+.12*k)
    for(let i=0;i<(4+14*k)*few;i++)out.spark(add(at,[(r()-.5)*6*k,.4,(r()-.5)*6*k]),[(r()-.5)*8,-3-9*r(),(r()-.5)*8],.35+.3*r(),.05,DUST.map(v=>v*1.3),.4,20) // grit that falls off its underside
    return {kick:.10*k,shake:.12+.38*k*k}
  }
  if(e.type==='fling'){round_(round((3+7*k)*few),9+16*k,1,.6+.6*k,3+3*k,.6+.4*k,.16+.10*k);return {kick:.12+.30*k,shake:.12+.30*k}}
  const h=k*min(1,max(.25,(Number(e.speed)||0)/FULL_SPEED)),wet=e.kind==='lamp'?2:1
  round_(round((5+13*h)*few),10+26*h,4+9*h,1.1+1.2*h,4+7*h,1.1+1.1*h,.30+.12*h)
  for(let i=0;i<(14+70*h)*few;i++){const a=r()*2*PI,b=r()*2-1,s=Math.sqrt(1-b*b),u=16+(26+60*h)*r();out.spark(at,[cos(a)*s*u,b*u+5,sin(a)*s*u],.4+.8*r(),.05+.05*r()*k,c.map(v=>v*wet*(.8+r())),.9,18)}
  return {kick:.25+.55*h,shake:.3+.8*h}
}
/** The sign that a hand gets round it: a thin line of light under the thing, and nothing else. at: where the middle of its lowest row is in this picture. */
export function drawWithin(pen,t,{at=t?.at,hue=[1,1,1],time=0,calm=false,size=1}={}){
  if(!t||!Object.hasOwn(SHAPES,t.kind)||!fine(at))return
  const turned=!!t.turn,half=t.long,way=turned?[0,0,1]:[1,0,0],side=turned?[1,0,0]:[0,0,1],k=calm?.8:.72+.18*sin(time*2.6),y=-.94*size
  for(const s of [-1.06,1.06]){const o=add([at[0],at[1]+y,at[2]],side,s*size);pen.glow(add(o,way,-half*size),add(o,way,half*size),.05*size,4,...hue.map(v=>v*k));pen.glow(add(o,way,-half*size),add(o,way,half*size),.34*size,0,...hue.map(v=>v*k*.10))}
}
export const nameOf=t=>({bus:'the bus',car:'the car',cart:'the cart',lamp:'the lamp',sign:'the sign',tank:'the tank'})[t?.kind]??null
