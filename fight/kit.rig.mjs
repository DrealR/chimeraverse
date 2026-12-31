// The thirty with the rules of the page, and a picture that only writes down what it was asked to draw. For kit.test.mjs and the counts beside it.
import {games} from './games/games.mjs'
import {makeStage} from './games/stage.mjs'
import {metal} from './games/harbor/metal.mjs'
import {stamps,dress} from './games/harbor/rush-plates.mjs'
import {drawWare,hold,wear} from './games/books/own-things.mjs'
import {grip} from './games/books/figures.mjs'
import {meet,castList} from './games/books/company.mjs'
const {hypot,max}=Math,far=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export const PAGE=Object.freeze({many:30,show:true,routing:1,wary:1,bed:1,apart:1,contest:2,takeover:3,mediumRevision:1,walls:2,powers:2})
// The page opens the book before a match (circuit.begin, meet): that alone gives the eight visitors their figures. Without it they stand there as suits.
export function bout(seed,gear,o={}){
  const g=games({seed,place:seed,town:'lantern',...PAGE,own:{name:'You'},...(gear===undefined?null:{gear}),...o});meet(g)
  if(g.many===30&&castList(g).length!==8)throw Error('the visitors stayed away: '+castList(g).length+' of 8 came')
  return g
}
// A browser's drawing desk where everything works and nothing is drawn.
export const desk=()=>new Proxy({},{get:(_,k)=>typeof k==='symbol'||k==='canvas'?undefined:/^[A-Z0-9_]+$/.test(k)?k.length:k==='isContextLost'?()=>false:()=>({})})
// solid: false is a browser that cannot unpack the moulds (metal.mjs asks for DecompressionStream). Everything else works there.
const packed=(solid,f)=>{const had=globalThis.DecompressionStream;if(!solid)globalThis.DecompressionStream=undefined;try{return f()}finally{globalThis.DecompressionStream=had}}
export async function film({solid=true}={}){
  const gl=desk(),rows=[],h=stamps(),none=()=>{};let picture=null
  if(solid)for(let k=0;k<400&&!metal(gl);k++)await new Promise(r=>setTimeout(r,10))
  if(solid&&!metal(gl))throw Error('no hulls')
  const view={gl,begin(){rows.length=0;picture=null},glow(a,b,w,kind=0,...c){rows.push({a:[...a],b:[...b],w,kind,c:c.slice(0,3),o:c[3]??0})},shell:none,sheet:none,cube:none,ring:none,shield:none,draw(p){picture=p}}
  const stage=packed(solid,()=>{const q=makeStage({town:{draw:none}});while(q.dress()){}return q})
  if(!solid&&packed(solid,()=>metal(gl)))throw Error('moulds where there should be none')
  return {
    stage,begin:g=>stage.begin(g),
    step(g){stage.before();g.step();stage.after()},
    // One picture with `follow` in the middle. dt is long, so that the few full bodies are chosen again each time.
    shot(g,follow,dt=.5){
      packed(solid,()=>stage.draw(view,dt,{part:1,follow,city:()=>[],look:{look:[0,0],drag:[0,0],turn:[0,0],scale:1}}))
      h.reset();const things=[]
      for(const q of picture?.harbor??[]){if(q.rush)dress(h,q.rush,q.time??0,0,true);if(q.ware){drawWare(h,q.ware);things.push(q.ware)}}
      const list=picture?.harbor??[]
      return {rows:[...rows],things,bins:h.bins,blades:blades(g,rows),
        /** The body of a seat as the picture has it, and every piece it wears and holds. */
        rush:i=>list.find(q=>q.i===i&&q.rush)?.rush??null,
        worn(i){const q=list.find(q=>q.i===i&&q.rush),k=stamps();if(q)dress(k,q.rush,q.time??0,0,true);return pieces(k.bins)}}
    }
  }
}
// A blade of light is a hot bar (shape 9) longer than an arm, solid, or as wide as the plain and the loose blades are. Signs, jets and the
// tall light over somebody who fell are hot bars too, but thinner stuff. Whose it is: who stands nearest to where it begins, or the thing on the floor there.
export const isBlade=(kind,w,o,long)=>kind===9&&long>1.2&&(o>.995||o>.85&&[.145,.24,.22].some(v=>Math.abs(v-w)<.002))
export function blades(g,rows){
  const loose=(g.a.arms?.()?.things??[]).filter(t=>t.by<0&&t.kind==='saber'),out=[]
  for(const q of rows){
    if(!isBlade(q.kind,q.w,q.o,far(q.a,q.b)))continue
    let seat=-1,near=4.6,floor=false
    for(const f of g.s.f){if(f.within>=0)continue;const d=far(q.a,f.x);if(d<near){near=d;seat=f.i}}
    for(const t of loose){const d=far(q.a,t.x);if(d<.3&&d<near){near=d;seat=t.owner;floor=true}}
    if(seat>=0)out.push({seat,floor,from:[...q.a],long:far(q.a,q.b),wide:q.w,hue:q.c.map(v=>v/max(...q.c,1e-6))})
  }
  return out
}

/** Every stamp: which mould, and where it stands. */
export function pieces(bins){const all=[];for(const [key,b] of bins)for(let i=0;i<b.n;i++)all.push({key,m:[...b.data.subarray(i*16,i*16+16)]});return all}
/** Only the thing in the hand of a suit or a visitor. */
export function inHand(a){const k=stamps();a.legend?hold(k,a,grip(a,0)):a.ware&&wear(k,a);return pieces(k.bins)}
/** Only a thing that stands for itself in the list of the picture. */
export function asWare(w){const k=stamps();drawWare(k,w);return pieces(k.bins)}
const V=p=>[p.x,p.y,p.z],minus=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
/** The match is watched from behind. How much of these pieces shows past the body from three body lengths behind the chest: 0 nothing (or there is nothing), 1 all.
 *  The body is a handful of fat lines; of every piece its middle and four points round it are asked. */
export function fromBehind(all,{chest,yaw,size=1,lines}){
  const f=[Math.sin(yaw),0,Math.cos(yaw)],r=[Math.cos(yaw),0,-Math.sin(yaw)],D=12.6*size,eye=minus(chest,f.map(v=>v*D))
  const see=p=>{const v=minus(p,eye),d=dot(v,f);return [dot(v,r)/d*D,v[1]/d*D,d]},fat=lines.map(([a,b,w])=>[see(a),see(b),w*size]);let n=0,free=0
  for(const {m} of all)for(const [i,j] of [[0,0],[.45,0],[-.45,0],[0,.45],[0,-.45]]){
    const p=see([0,1,2].map(k=>m[k*4+3]+m[k]*i+m[k+4]*j));n++
    if(!fat.some(([a,b,w])=>{const x=b[0]-a[0],y=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1)));return a[2]+(b[2]-a[2])*t<p[2]&&hypot(p[0]-a[0]-x*t,p[1]-a[1]-y*t)<w}))free++
  }
  return n?free/n:0 // nothing there is nothing to see
}
/** The fat lines of a suit or a visitor. */
export function outline(r){
  const list=[[V(r.belt),V(r.chest),.5],[V(r.chest),V(r.top),.36]]
  for(const l of r.feet)list.push([V(l.hip),V(l.knee),.24],[V(l.knee),V(l.ankle),.2])
  for(const q of r.arms.slice(0,2))list.push([V(q.base),V(q.joint),.17],[V(q.joint),V(q.hand),.14])
  return {chest:V(r.chest),yaw:r.angle??0,size:r.scale??1,lines:list}
}
