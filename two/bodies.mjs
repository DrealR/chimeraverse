// Any number of people in one picture, each in the colours of their crew.
//
// Rule: the game's own renderer (fight/flesh/draw.mjs) holds eight bodies at a time and one coat for each of its two
//       figures. Here they go through it eight at a time, the nearest first, and each brings its own paints along.
//       The two nearest get a shadow of their own, as in the game. The water only mirrors who is near.
import {makeFlesh} from '../fight/flesh.mjs'
import {MATS} from '../fight/flesh/body.mjs'
import {PAINT} from '../fight/flesh/look.mjs'
import {ready} from '../fight/ready.mjs'
const EIGHT=8,MIRROR=70
export const crews=Object.freeze([Object.freeze([.30,1.65,1.75]),Object.freeze([2.2,.62,.22])]) // the light of each crew: the sea, and the forge
// What each one wears: cloth, plates, the sheet on the back, skin, hair. Linear colours.
const wear=[
  [{body:[.020,.050,.060],plate:[.012,.150,.165],sheet:[.014,.180,.200]},{body:[.012,.022,.055],plate:[.030,.075,.230],sheet:[.030,.090,.300]},{body:[.030,.055,.050],plate:[.200,.330,.320],sheet:[.150,.300,.280]},{body:[.012,.040,.030],plate:[.020,.170,.100],sheet:[.020,.210,.120]}],
  [{body:[.075,.018,.018],plate:[.270,.014,.016],sheet:[.235,.012,.014]},{body:[.060,.028,.010],plate:[.380,.120,.012],sheet:[.400,.130,.015]},{body:[.045,.012,.035],plate:[.190,.018,.090],sheet:[.220,.020,.110]},{body:[.050,.038,.020],plate:[.420,.260,.060],sheet:[.420,.240,.050]}]
]
const skins=[[.180,.100,.066],[.360,.212,.140],[.085,.045,.028],[.260,.150,.095],[.420,.270,.190]],hairs=[[.60,.61,.63],[.030,.018,.013],[.016,.010,.008],[.300,.120,.035],[.240,.150,.060]]
export function coat(kind,side,nth){
  const w=wear[side][nth%4],s=skins[(nth*2+side)%5],h=hairs[(nth*3+side)%5],own={...w,skin:s,lid:s.map(v=>v*.9),hair:h,brow:h.map(v=>v*.55),light:crews[side].map(v=>v/Math.max(...crews[side])),boot:w.body}
  const uPaint=new Float32Array(MATS.length*8);MATS.forEach((m,i)=>{const p=[...PAINT[kind][m]];own[m]?.forEach((v,k)=>{p[k]=v});uPaint.set(p,i*8)});return {uPaint,uHue:own.light}
}
// The same card, with two of its words listened to.
function heard(gl,now){
  const g={};for(const k in gl){let d;for(let o=gl;o&&!d;o=Object.getPrototypeOf(o))d=Object.getOwnPropertyDescriptor(o,k);if(typeof d?.value==='function')g[k]=d.value.bind(gl);else if(d?.get)Object.defineProperty(g,k,{get:()=>gl[k]});else g[k]=gl[k]}
  const paint=new WeakSet,hue=new WeakSet;g.getUniformLocation=(p,name)=>{const l=gl.getUniformLocation(p,name);if(l)(name.startsWith('uPaint')?paint:name==='uHue'?hue:null)?.add(l);return l}
  g.uniform4fv=(l,v)=>gl.uniform4fv(l,l&&paint.has(l)?now.next()??v:v);g.uniform3fv=(l,v)=>gl.uniform3fv(l,l&&hue.has(l)?now.hue()??v:v);return g
}
export async function makeBodies(gl,turn,options={}){
  let line=[],at=0;const now={next:()=>line[at++]?.uPaint,hue:()=>line[at-1]?.uHue??null}
  const inner=await ready(makeFlesh(heard(gl,now),{tier:'wide',...options,sliced:true}),turn),all=[]
  const some=(list,then)=>{inner.begin();for(const b of list)inner.put(b.p);line=list.map(b=>b.coat);at=0;then()}
  return {get tier(){return inner.tier},stats:inner.stats,ease:on=>inner.ease(on),eye:[0,0,0],
    get count(){return all.length},
    begin(){all.length=0},
    put(p){all.push({p,coat:p.coat,far:0})},
    shade(E){for(const b of all)b.far=Math.hypot(b.p.at[0]-this.eye[0],b.p.at[1]-this.eye[1],b.p.at[2]-this.eye[2]);all.sort((a,b)=>a.far-b.far);some(all.slice(0,2),()=>inner.shade(E))},
    draw(pass,...bags){const list=pass==='mirror'?all.filter(b=>b.far<MIRROR):all;for(let i=0;i<list.length;i+=EIGHT)some(list.slice(i,i+EIGHT),()=>inner.draw(pass,...bags))}
  }
}
