// The space between things: haze, light that streams through a street, smoke the sun gets into, rain, and the water under the city.
//
// Rule: light is lost and gained along a line, and every loss here is a closed answer or a counted walk. Matter is never lost as a cloud grows.
// Mass: the torn edge of a cloud, the streaks of the rain, the short waves and the lace of foam.
//
// It only reads. Metres in the city's own frame: x and z from -144 to 144, y up from the water. Light is linear.
import {energyOf,laws as inkLaws} from './ink.mjs'
import {whole} from './little.mjs'
import {painter} from './air-rattle/laws.mjs'
import {glslOf} from './air/glsl.mjs'
import {smokeThin} from './clearview.law.mjs'
const {PI,sqrt,exp,min,max,abs,floor,sin,cos,hypot}=Math
const clamp=(v,a,b)=>min(b,max(a,v)),step3=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}

// -------------------------------------------------------- who draws what, by size
// The ink (`fight/ink.mjs`, inked by `fight/paint.mjs`) has the big moments, and everything that is itself light. The air has what is
// always there, what is under five metres, and what still hangs once a drawing has gone.
export const KIND=Object.freeze({haze:1,shaft:2,rain:3,sea:4,dust:5,smoke:6,spray:7,fire:8,spark:9,ring:10,impact:11})
const cloudOf=Object.freeze({burn:'smoke',win:'smoke',collapse:'dust',crash:'dust',break:'dust',crumble:'dust',land:'dust',fall:'dust',groan:'dust',topple:'dust',splash:'spray'})
const lightOf=new Set(['hit','clash','spring','soak','burn','mirror','win','collapse','beam','well','hurl','step','crash','pelt','arrive','sonic']) // what the ink draws with a ring, a spark, a fire or a blow
const hot=.3 // the ink gives three tenths of a fire to its smoke
const across=(kind,E)=>kind==='dust'?inkLaws.billow(E,1):kind==='smoke'?inkLaws.plume(E*hot,1).wide:2*inkLaws.bowl(E)
// Rule: who draws this event? One byte for what it is, one for how big it is in tenths of a metre. A cloud that comes with a blow is drawn with the blow.
export function painters(e){
  const E=energyOf(e);if(!E)return {ink:false,air:false}
  const kind=Object.hasOwn(cloudOf,e.type)?cloudOf[e.type]:null,who=kind?painter(KIND[kind],clamp(floor(across(kind,E)*10),1,255)):0
  return {ink:who>1||lightOf.has(e.type),air:who===1||who===3}
}
export function split(events){
  if(!Array.isArray(events))throw new TypeError('events')
  const out={ink:[],air:[]};for(const e of events.slice(0,4096)){const p=painters(e);if(p.ink)out.ink.push(e);if(p.air)out.air.push(e)}return out
}
// How long the ink holds its own cloud, in seconds: the lives in `fight/ink.mjs`, which a test holds against the drawing itself.
export function drawnFor(e){
  const p=painters(e);if(!p.ink||!Object.hasOwn(cloudOf,e.type))return 0;const E=energyOf(e),kind=cloudOf[e.type]
  return kind==='dust'?min(4.6,1.1+.32*inkLaws.billow(E,1)):kind==='smoke'?min(5,2+.2*inkLaws.plume(E*hot,1).rise):2.6*sqrt(3*inkLaws.bowl(E)/inkLaws.FALL)+1.6
}
// Rule: the air's share of a cloud is nothing while the ink draws it at full strength, and all of it once the drawing is gone.
export const handover=(e,t)=>{const life=drawnFor(e);return life?step3(.5,1,t/life):1}

// -------------------------------------------------------- three steps of quality
// down: the shaft picture is this many times smaller each way. march: looks at the sun map for one of its pixels. knots: distances it remembers.
// clouds: how many live at once. looks: how often a line through them stops to work out its light. suns: how many of those ask the sun map, the rest share. cuts: how finely it first adds up their closed answers. torn: sizes of lump in their edges. tubes: how deep the drawn rain goes. waves: how many the sea is made of. dips: looks for its face. rings: splashes still running.
export const STEPS=Object.freeze([
  {name:'phone',down:4,march:12,knots:4,clouds:4,looks:3,suns:1,cuts:8,torn:1,tubes:4,waves:8,dips:4,rings:2},
  {name:'wide',down:4,march:24,knots:8,clouds:8,looks:6,suns:3,cuts:12,torn:2,tubes:7,waves:16,dips:8,rings:4},
  {name:'still',down:2,march:32,knots:8,clouds:12,looks:12,suns:6,cuts:16,torn:2,tubes:10,waves:24,dips:16,rings:4}
].map(Object.freeze))

const fine=(v,what)=>{if(typeof v!=='number'||!Number.isFinite(v)||abs(v)>1e7)throw new RangeError(what);return v}
const three=(v,what)=>{if(!v||v.length!==3)throw new TypeError(what);for(let i=0;i<3;i++)fine(v[i],what);return v}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],bright=c=>c[0]*.2126+c[1]*.7152+c[2]*.0722

// -------------------------------------------------------- haze
export const HAZE=.0012,HAZE_HIGH=164 // what one metre takes at the water, and the climb over which that falls to 1/e: today's Spark City air
// Rule (Beer and Lambert): air that thins with height takes this much from a line from height y0 to height y1. A closed answer, no steps.
const over=(y0,y1,D)=>{const u=(y1-y0)/HAZE_HIGH;return HAZE*D*exp(-y0/HAZE_HIGH)*(abs(u)<.01?1-u/2+u*u/6:(1-exp(-u))/u)}
export function haze(y0,y1,D){if(fine(D,'distance')<0)throw new RangeError('distance');return over(max(0,fine(y0,'height')),max(0,fine(y1,'height')),D)}
// Rule (Henyey and Greenstein): how much of the light that hits a speck goes on in each direction. All directions add to one.
export const FORWARD=.74 // haze throws light forward by this much, the same number the sky uses
export const phase=(mu,g)=>{const x=max(1+g*g-2*g*mu,1e-6);return (1-g*g)/(4*PI*x*sqrt(x))}
// Rule: of the light one metre of lit haze sends to the eye, this share came straight from the sun. sun: a white card facing it. sky: the mean of the sky.
export const sunShare=(mu,sun,sky)=>{const s=sun*PI*phase(mu,FORWARD);return s>0?s/(s+max(sky,1e-6)):0}
// Rule: lit haze is the colour of the sky behind it, as today. Shade takes the sun's share away and leaves the sky's own blue. It never adds.
export function hazeColor(sky,mean,share,lit){const k=(1-share)*bright(sky)/max(bright(mean),1e-6);return sky.map((v,i)=>v-(v-min(v,mean[i]*k))*(1-lit))}

// -------------------------------------------------------- the sun map
// Rule: a place is in the sun when no block lies between it and the sun. All places on one line to the sun share one number: how far up the line the last block is.
export const TEXEL=1,NONE=-1e4
const X=144,Y=80,Z=144
// `ready` is a map worked out on another thread, for the same sun. It is taken over, not copied.
export const makeShade=(grid,sun,ready=null)=>whole(growShade(grid,sun,ready))
export function* growShade(grid,sun,ready=null){
  const bay=grid?.district?grid.cell:2,TEXEL=bay/2
  if(!(grid?.cells?.length===X*Y*Z))throw new RangeError('grid')
  const l=hypot(...three(sun,'sun'));if(!(l>1e-6))throw new RangeError('sun')
  const L=Array.from(sun,v=>v/l),A=(()=>{const c=abs(L[1])>.999?[1,0,0]:cross([0,1,0],L),n=hypot(...c);return c.map(v=>v/n)})(),B=cross(L,A);let cells=grid.cells.slice()
  const lo=[1e9,1e9],hi=[-1e9,-1e9];for(let k=0;k<8;k++){const p=[k&1?72*bay:-72*bay,k&2?80*bay:0,k&4?72*bay:-72*bay];[A,B].forEach((u,i)=>{const v=dot(p,u);lo[i]=min(lo[i],v);hi[i]=max(hi[i],v)})}
  const w=Math.ceil((hi[0]-lo[0])/TEXEL),h=Math.ceil((hi[1]-lo[1])/TEXEL)
  if(ready&&!(ready.w===w&&ready.h===h&&ready.map.length===w*h&&dot(ready.L,L)>.99999))throw new RangeError('sun: this map was made for another one')
  const map=ready?.map??new Float32Array(w*h)
  function ask(i,j){ // from the sun's side, down the line, to the first block
    const a=lo[0]+(i+.5)*TEXEL,b=lo[1]+(j+.5)*TEXEL,o=[0,1,2].map(k=>(A[k]*a+B[k]*b)/bay+(k===1?0:72)),d=L.map(v=>-v/bay),far=[X,Y,Z] // o and d in blocks, the walk in metres
    let t0=-1e9,t1=1e9;for(let k=0;k<3;k++){if(abs(d[k])<1e-9){if(o[k]<0||o[k]>=far[k])return NONE;continue}const p=-o[k]/d[k],q=(far[k]-o[k])/d[k];t0=max(t0,min(p,q));t1=min(t1,max(p,q))}
    if(t0>=t1)return NONE
    const c=[0,1,2].map(k=>clamp(floor(o[k]+d[k]*(t0+1e-7)),0,far[k]-1)),s=d.map(v=>v>0?1:-1),each=d.map(v=>abs(v)<1e-9?1e9:1/abs(v)),next=[0,1,2].map(k=>abs(d[k])<1e-9?1e9:(c[k]+(d[k]>0?1:0)-o[k])/d[k])
    for(let t=t0;;){
      if((live?grid.cells:cells)[c[0]+X*(c[2]+Z*c[1])])return -t // the line runs against L, so this is the place's own height toward the sun
      const k=next[0]<=next[1]&&next[0]<=next[2]?0:next[1]<=next[2]?1:2;t=next[k];next[k]+=each[k];c[k]+=s[k];if(c[k]<0||c[k]>=far[k])return NONE
    }
  }
  let live=false;if(!ready)for(let j=0;j<h;j++){if(j%4===3)yield;for(let i=0;i<w;i++)map[i+w*j]=ask(i,j)}live=true;cells=null
  const wide=[A,B].map(u=>(abs(u[0])+abs(u[1])+abs(u[2]))*TEXEL)
  return {map,w,h,A,B,L,lo,pitch:TEXEL,
    lit(p){const i=floor((dot(p,A)-lo[0])/TEXEL),j=floor((dot(p,B)-lo[1])/TEXEL);return i<0||j<0||i>=w||j>=h||dot(p,L)>map[i+w*j]-.05},
    // Blocks that broke or came back. Only the lines through them are asked again. rows: what the picture has to send up.
    touch(dirty){
      const todo=new Uint8Array(w*h),rows=[h,-1];let asked=0
      for(const n of dirty){if(!Number.isInteger(n)||n<0||n>=grid.cells.length)throw new RangeError('block')
        const p=[(n%X-71.5)*bay,(floor(n/(X*Z))+.5)*bay,(floor(n/X)%Z-71.5)*bay],[a,b]=[A,B].map((u,k)=>dot(p,u)-lo[k])
        for(let j=max(0,floor((b-wide[1])/TEXEL));j<=min(h-1,floor((b+wide[1])/TEXEL));j++)for(let i=max(0,floor((a-wide[0])/TEXEL));i<=min(w-1,floor((a+wide[0])/TEXEL));i++){
          if(todo[i+w*j])continue;todo[i+w*j]=1;asked++;rows[0]=min(rows[0],j);rows[1]=max(rows[1],j);map[i+w*j]=ask(i,j)}}
      return {asked,rows:asked?rows:[0,0]}
    }}
}

// -------------------------------------------------------- shafts
// Rule: along a line, add up the haze that the sun can see and divide by all of it. Near things get more looks than far ones: looks stand at the squares.
// It is worked out without asking what the line hits, so it never leaks round an edge and may be small and soft. `jitter` shifts the looks, 0 to 1.
export const REACH=400
export function shafts(shade,eye,d,jitter,step){
  const {march:N,knots:K}=STEPS[step],out=[];let L=0,T=0,was=1
  for(let i=0;i<N;i++){
    const u=(i+jitter)/N,s=REACH*u*u,v=(i+1)/N,e=REACH*v*v,now=exp(-over(max(0,eye[1]),max(0,eye[1]+d[1]*e),e)),w=was-now;was=now;T+=w
    if(shade.lit([eye[0]+d[0]*s,eye[1]+d[1]*s,eye[2]+d[2]*s]))L+=w
    if((i+1)%(N/K)===0)out.push(T>0?L/T:1)
  }
  return out
}
export function litShare(know,t){const K=know.length,u=sqrt(clamp(t/REACH,0,1))*K-1,i=clamp(floor(u),0,K-1),f=clamp(u-i,0,1);return know[i]+(know[min(K-1,i+1)]-know[i])*f}

// -------------------------------------------------------- integer noise, the same on every machine
export function hash3(x,y,z){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(z|0,1442695041)|0;h=Math.imul(h^h>>>13,1274126177);return (h^h>>>16)>>>0}
export const rnd=h=>(h>>>8)/16777216 // twenty-four bits: a shader's float holds every one
export function soft(p){
  const i=floor(p[0]),j=floor(p[1]),k=floor(p[2]),f=[p[0]-i,p[1]-j,p[2]-k].map(t=>t*t*(3-2*t)),at=(a,b,c)=>rnd(hash3(i+a,j+b,k+c)),mix=(a,b,t)=>a+(b-a)*t
  return mix(mix(mix(at(0,0,0),at(1,0,0),f[0]),mix(at(0,1,0),at(1,1,0),f[0]),f[1]),mix(mix(at(0,0,1),at(1,0,1),f[0]),mix(at(0,1,1),at(1,1,1),f[0]),f[1]),f[2])
}

// -------------------------------------------------------- clouds: smoke, dust and spray
// Rule: a cloud is a soft ball. What a metre of it takes falls from the middle to nothing at the rim as (1 - r^2/R^2)^2, so any part of any line has a closed answer.
export const BALL=4*PI*8/105 // the ball's whole reach in square metres is its thickness times R^3 times this
export function through(b,o,d,t0,t1){
  const x=o[0]-b.at[0],y=o[1]-b.at[1],z=o[2]-b.at[2],m=-(x*d[0]+y*d[1]+z*d[2]),h2=b.r*b.r-(x*x+y*y+z*z-m*m);if(h2<=0)return 0
  const h=sqrt(h2),a=clamp(t0-m,-h,h),c=clamp(t1-m,-h,h),F=v=>v*(h2*h2-h2*v*v*2/3+v*v*v*v/5);return max(0,b.thick/Math.pow(b.r,4)*(F(c)-F(a)))
}
const thickAt=(b,p)=>{const x=p[0]-b.at[0],y=p[1]-b.at[1],z=p[2]-b.at[2],u=max(0,1-(x*x+y*y+z*z)/(b.r*b.r));return b.thick*u*u}
// Rule: matter is kept. The same grains in a wider ball block the same square metres, spread thinner.
export const cloud=(area,r)=>({r,thick:area/(BALL*r*r*r)})

// Joules into square metres of grain. Every line names where its number comes from.
const GRIND=148e3,GROUND=.03,GRAIN=1.5/(2600*5e-6) // Bond: 148 kJ mills a kilogram of stone to ten microns. Three parts in a hundred of a crash goes there (chosen). Grains block 1.5/(density x radius).
const FUEL=46e6,SOOT=.05,BLACK=8700                // a kilogram of fuel is 46 MJ, a twentieth leaves as soot (chosen), and a kilogram of soot blocks 8700 square metres (Mulholland and Croarkin)
const TOSSED=.01,DROP=1.5/(1000*5e-4)              // a hundredth of the bowl's water goes up as half-millimetre drops (chosen)
const STIR=.8                                      // metres a second that moving air pulls a hanging cloud apart (chosen)
const dustColor=[[.84,.78,.70],[.85,.90,.92],[.74,.54,.38],[.92,.86,.74],[.70,.56,.42],[.62,.60,.60],[.84,.78,.70],[.84,.78,.70]] // by the city's material: glass, cedar, paper, bronze, steel, stone
export const SEEN=.02 // a cloud that takes less than this from a line through its middle is not there
// Rule: one event is at most one cloud, and this is it at t seconds: where, how wide, how thick, and the colour it gives back. Null when the ink has it or nobody could see it.
export function puffOf(e,seed,t,wind=[0,0,0]){
  if(!Object.hasOwn(cloudOf,e?.type)||!painters(e).air||!(t>=0))return null
  const share=handover(e,t);if(!share)return null
  const kind=cloudOf[e.type],E=energyOf(e),at=[e.at[0]+wind[0]*t,e.at[1],e.at[2]+wind[2]*t];let r,area,color
  if(kind==='dust'){r=.4+inkLaws.billow(E,t)+STIR*t;area=E*GROUND/GRIND*GRAIN;color=dustColor[e.mat&7]}
  else if(kind==='smoke'){const p=inkLaws.plume(E*hot,t);at[1]+=p.rise;r=.4+p.wide+STIR*t;area=E*hot/FUEL*SOOT*BLACK;color=[.28,.26,.25]}
  else{const B=inkLaws.bowl(E),v=sqrt(6*inkLaws.FALL*B);at[1]=.5*B+v*t-.5*inkLaws.FALL*t*t;r=.6*B+.22*v*t;area=TOSSED*1000*2/3*PI*Math.pow(B,3)*DROP;color=[.99,.99,.99];if(at[1]<-r)return null} // the ink's crown is three bowls high, so its water leaves at the speed that climbs that far
  const c=cloud(area*share,r);return 16/15*c.r*c.thick<SEEN?null:{at,r:c.r,thick:c.thick,color,seed:seed&255,torn:1}
}

// Lumps in a cloud. They move its matter about and make none: the mean is one.
const LUMP=4.4,EVEN=[1/1.0262,1/.9989]
export function torn(b,p,sizes){
  if(!b.torn)return 1;const q=[0,1,2].map(k=>(p[k]-b.at[k])/b.r*2.6+b.seed*(k===1?7:3)),a=soft(q),n=sizes>1?a*.64+soft(q.map(v=>v*2.7+11))*.36:a
  return 1+b.torn*(max(0,1+LUMP*(n-.5))*EVEN[sizes>1?1:0]-1)
}
// Rule: light that enters. Sunlight reaches a place through everything between it and the sun, blocks and cloud alike. Some of it goes straight on to the eye.
// The part that was turned before it got here comes from all round and fades more slowly, on the way in and on the way out.
// What a cloud takes from behind it and what it gives are one ledger: grains that keep nothing give back what fell on them.
export const CLOUD_FORWARD=.6
const TURNED=.319,INWARD=.155,OUTWARD=.129,CROWD=.548 // fitted to forty counts of twenty thousand photons (eight views, five thicknesses): root mean square miss 20 parts in a hundred, ledger .89 to 1.02
const SHARE=.35 // looks stand at equal shares of the light that leaves. It leaves from between these two depths, so the share fades between them too
export function smoke(list,eye,d,far,{sun,sunColor,sky,lit,step,turn}){
  if(!(turn>=0&&turn<=1))throw new RangeError('a turn is from 0 to 1')
  const {looks:N,suns:S,cuts:C,torn:sizes}=STEPS[step],light=[0,0,0],cut=[0],clouds=[];let t0=far,t1=0,at=0,sum=0
  // Lumps belong to each cloud's own stretch of the line, at a third and two thirds of it, so they do not jump when another cloud comes near.
  for(const b of list){const o=eye.map((v,k)=>v-b.at[k]),m=-dot(o,d),h2=b.r*b.r-dot(o,o)+m*m;if(!(h2>0))continue;const h=sqrt(h2);if(!(m+h>0&&m-h<far))continue
    let k=0;for(let j=0;j<sizes;j++)k+=torn(b,eye.map((v,i)=>v+d[i]*(m+h*(sizes>1?j*.66-.33:0))),sizes)/sizes;clouds.push({...b,thick:b.thick*k,whole:b.thick*b.r*16/15});t0=min(t0,max(0,m-h));t1=max(t1,min(far,m+h))}
  if(t0>=t1)return {light,left:1,at:far}
  const wide=(t1-t0)/C;for(let i=0;i<C;i++){let n=0;for(const b of clouds)n+=through(b,eye,d,t0+wide*i,t0+wide*(i+1));cut.push(cut[i]+n)}
  const all=cut[C];if(all<=1e-6)return {light,left:1,at:far}
  // The place on the line with this much of the light before it: the cut it is in, then twice narrowed with the closed answer, so it does not move when another cloud just touches the line.
  const where=u=>{const q=min(all,-Math.log(1-u*(1-exp(-SHARE*all)))/SHARE);let i=0;while(i<C-1&&cut[i+1]<q)i++;let a=t0+wide*i,b=a+wide,ca=cut[i],cb=cut[i+1];const mid=()=>a+(b-a)*clamp((q-ca)/max(cb-ca,1e-9),0,1)
    for(let j=0;j<2;j++){const c=mid();let n=ca;for(const o of clouds)n+=through(o,eye,d,a,c);if(n<q){a=c;ca=n}else{b=c;cb=n}}return [q,mid()]}
  const straight=PI*phase(dot(d,sun),CLOUD_FORWARD);let left=1,slow=1,was=0,free=0
  for(let i=0;i<N;i++){
    if(i*S%N===0){const s=where((i*S/N+.5)/S)[1];free=lit(eye.map((v,k)=>v+d[k]*s))?1:0}
    const upto=where((i+1)/N)[0],s=where((i+turn)/N)[1],p=eye.map((v,k)=>v+d[k]*s);let some=0,toSun=0,whole=0;const color=[0,0,0]
    for(const b of list)toSun+=through(b,p,sun,0,1e4)
    for(const b of clouds){const q=thickAt(b,p);if(q<=0)continue;some+=q;whole+=q*b.whole;for(let k=0;k<3;k++)color[k]+=q*b.color[k]}
    const take=upto-was,gone=1-exp(-take),ease=1-exp(-take*OUTWARD);was=upto;if(some<=0)continue
    const first=left*gone*exp(-toSun)*straight*free,later=slow*ease/OUTWARD*exp(-toSun*INWARD)*TURNED/4*(1-exp(-CROWD*whole/some))*free
    for(let k=0;k<3;k++){const w=color[k]/some;light[k]+=w*(sunColor[k]*(first+later*w)+left*gone*sky[k]*exp((w-1)*whole/some))} // a white cloud passes an even sky on whole
    at+=left*gone*s;sum+=left*gone;left*=1-gone;slow*=1-ease
  }
  return {light,left,at:sum>0?at/sum:far}
}

// -------------------------------------------------------- rain
// Rule (Marshall and Palmer 1948): drops of width D are 8 million a cubic metre a metre, times e^(-slope D), and harder rain has bigger drops.
// Rule (Atlas, Srivastava and Sekhon 1973): a drop falls at 9.65 - 10.3 e^(-600 D). The arena pulls 1.7 times as hard as the ground here, so all of it runs faster by the root of that.
export function rainOf(mm){
  if(!(fine(mm,'rain')>=0&&mm<=400))throw new RangeError('rain in millimetres an hour, 0 to 400');if(!mm)return {slope:Infinity,cover:0,size:0,speed:0}
  // Under a ninth of a millimetre that line goes below nothing. A drop of a tenth falls at .27 (Gunn and Kinzer 1949), so nothing falls slower.
  const slope=4100*Math.pow(mm,-.21),size=3.67/slope;return {slope,cover:8e6*PI/(2*Math.pow(slope,3)),size,speed:max(.27,9.65-10.3*exp(-600*size))*sqrt(inkLaws.FALL/9.8)}
}
// Drops are drawn on nested tubes round the line they run past the eye. Seen from the drops, the eye slides along that very line, so a drop keeps its place on its tube
// for as long as the eye holds its course. When the eye turns, the rain is dealt again.
// Rule: real drops are too many and too fine to draw, so each streak stands for many. Together they hide exactly the share of the view that the drops would.
const NEAR=.9,LAST=14,BOLD=.35,GAP=4 // metres, metres, how solid one streak wants to be, and how many streaks long its own stretch of tube is
export function rainFrame({mm,wind,moving,gone,shutter,pix,step}){
  const q=rainOf(mm);three(wind,'wind');three(moving,'moving');fine(gone,'gone');if(!(shutter>0&&shutter<=1&&pix>0&&pix<1))throw new RangeError('shutter and pix')
  const w=[wind[0]-moving[0],-q.speed-moving[1],wind[2]-moving[2]],speed=hypot(...w),axis=speed>.5?w.map(v=>v/speed):[0,-1,0],drop=hypot(wind[0],q.speed,wind[2])||1,S=STEPS[step].tubes,k=Math.pow((LAST/NEAR),(1/S))
  const flat=Math.pow(axis[0],2)+Math.pow(axis[2],2),a=axis[1]<.99?1/(1-axis[1]):flat?(1+axis[1])/flat:0,u=[1-axis[0]*axis[0]*a,axis[0],-axis[0]*axis[2]*a],v=[-axis[0]*axis[2]*a,axis[2],1-axis[2]*axis[2]*a],long=max(speed*shutter,.03),shells=[]
  for(let i=0;i<S;i++){const r=NEAR*Math.pow(k,(i+.5)),deep=NEAR*Math.pow(k,i)*(k-1),wide=max(q.size,1.3*pix*r),blur=pix*r,all=2*PI*r,cell=max(BOLD*wide/(GAP*max(q.cover*deep,1e-9)),2.5*(wide+blur)),n=max(3,floor(all/cell))
    shells.push({r,n,wide,blur,run:GAP*long,solid:min(.9,q.cover*deep*(all/n)*GAP/wide)})}
  return {axis,u,v,speed,long,gone,near:NEAR,far:LAST,shells:q.cover?shells:[],fall:[wind[0]/drop,-q.speed/drop,wind[2]/drop],dry:new Uint16Array(S)}
}
const bar=(x,half,soft)=>clamp((half-abs(x))/soft+.5,0,1)
// How solid the rain is at a place on tube k, given from the eye.
export function streak(f,k,p){
  const s=f.shells[k],x=dot(p,f.u),y=dot(p,f.v),turn=Math.atan2(y,x)/(2*PI),round=turn<0?turn+1:turn;if(f.dry[k]>>min(15,floor(round*16))&1)return 0
  const across=round*s.n,i=min(s.n-1,floor(across)),along=dot(p,f.axis)/s.run-(f.gone/s.run-floor(f.gone/s.run)),j=floor(along),h=hash3(i,j-floor(f.gone/s.run)&4095,977+k*31)
  const cell=2*PI*s.r/s.n,room=(s.wide+s.blur)*.5/cell,a=(h&65535)/65536*(1-2*room)+room,b=(h>>>16)/65536*(1-1.2/GAP)+.6/GAP
  return s.solid*bar((across-i-a)*cell,s.wide*.5,s.blur)*bar((along-j-b)*GAP,.5,.2)
}
// Rule (a round lens, by Snell and rays): the share of the sun a drop sends each way, per steradian. All that falls on it comes out, and none is bent past 83 degrees.
const DIMMED=.94 // DIMMED: what is left after the two faces have thrown some back
export function lens(mu){const c=sqrt(max(0,(1+mu)/2));if(BENDS*c<=1)return 0;const q=1+BENDS*BENDS-2*BENDS*c;return BENDS*BENDS*(BENDS*c-1)*(BENDS-c)/(4*PI*c*q*q)}
// Rule: sunlight comes through the rain before it lights a drop, and through more of it on the way to you. Added up over the first `run` metres of a line, mu being how near the sun it points.
export function sunlit(cover,run,mu){const a=1-mu,x=cover*run*a;return exp(-cover*VEIL)*(x>1e-3?(1-exp(-x))/a:cover*run*(1-x/2))}
export function rainAt(f,d,t){
  const lean=dot(d,f.axis),side=sqrt(max(1-lean*lean,1e-6));let left=1
  for(let k=0;k<f.shells.length;k++){const s=f.shells[k].r/side;if(s>=t)break;left*=1-min(.95,streak(f,k,d.map(v=>v*s))*min(1/side,3))}
  return 1-left
}
// Rule: rain comes down its own line, so whatever stands up that line keeps a place dry. Asked once a frame for sixteen sides of every tube, by the machine that has the city, so a pixel need not.
export function shelter(f,grid,eye){const bay=grid?.district?grid.cell:2;
  return Uint16Array.from({length:f.dry.length},(_,k)=>{let bits=0;const s=f.shells[k];if(!s)return 0
    for(let j=0;j<16;j++){const a=(j+.5)/16*2*PI,p=eye.map((v,i)=>v+s.r*(cos(a)*f.u[i]+sin(a)*f.v[i]))
      for(let t=0;t<400&&p[1]<Y*bay;t++){const x=floor(p[0]/bay)+72,y=floor(p[1]/bay),z=floor(p[2]/bay)+72;if(x>=0&&x<X&&y>=0&&z>=0&&z<Z&&grid.cells[x+X*(z+Z*y)]){bits|=1<<j;break}for(let i=0;i<3;i++)p[i]-=f.fall[i]}}
    return bits})
}

// -------------------------------------------------------- the water under the city
// Rule (deep water): a wave of number k turns at the root of g k, so a long one outruns a short one. The pull is the arena's.
// Rule (Hasselmann and others 1973): how much of each wave a wind of this speed has raised over this much open water.
// Rule (Cox and Munk 1954): the mean square slope of all of it is .003 + .00512 of the wind. What is not drawn as a wave is kept as roughness.
// Rule (Monahan and O'Muircheartaigh 1980): the share of it that is white. The crests that are most crowded break first.
const G=inkLaws.FALL,under=z=>1/(1+exp(.07056*z*z*z+1.5976*z)) // the share of a bell curve past z (Bowling and others 2009)
// Four slow swings lie across the sea, near two, three, six and nine of its main waves long. Every wave leans on them in its own way, so crests bend and run out. They drift as fast as the main waves carry their strength, half as fast as a crest.
const BENDY=.4,BENT=1+BENDY*BENDY/2,SWINGS=[1.7,3.1,5.7,9] // chosen: a crest strays about this far from straight, in radians
const swings=(s,x,z,t)=>s.swing.map(b=>{const a=b.q[0]*x+b.q[1]*z-b.w*t+b.p;return [sin(a),cos(a)]})
export function seaOf({wind,fetch,seed,step}){
  if(!Array.isArray(wind)||wind.length!==2)throw new TypeError('wind');wind.forEach(v=>fine(v,'wind'));if(!(fetch>=100&&fetch<=1e6))throw new RangeError('open water, 100 m to 1000 km');if(!Number.isSafeInteger(seed))throw new TypeError('seed');if(!STEPS[step])throw new RangeError('step')
  const U=clamp(hypot(...wind),.5,30),run=G*fetch/Math.pow(U,2),peak=22*Math.pow((G*G/(U*fetch)),(1/3)),alpha=.076*Math.pow(run,-.22),N=STEPS[step].waves,blow=Math.atan2(wind[1],wind[0]),waves=[]
  const raised=w=>{const z=(w-peak)/((w>peak?.09:.07)*peak);return alpha*G*G/Math.pow(w,5)*exp(-1.25*Math.pow((peak/w),4))*Math.pow(3.3,exp(-z*z/2))},lo=.72,hi=5.2
  for(let i=0;i<N;i++){const a=peak*lo*Math.pow((hi/lo),(i/N)),b=peak*lo*Math.pow((hi/lo),((i+1)/N));let m=0,mw=0;for(let j=0;j<16;j++){const w=a+(b-a)*(j+.5)/16,e=raised(w)*(b-a)/16;m+=e;mw+=e*w}
    const w=mw/m,k=w*w/G,h=hash3(i,seed|0,4241),lean=.8*Math.asin((h&65535)/32768-1),way=blow+lean;waves.push({k,omega:w,a:sqrt(2*m),dir:[cos(way),sin(way)],phase:(h>>>16)/65536*2*PI})}
  const main=peak*peak/G,swing=SWINGS.map((l,j)=>{const h=hash3(j,seed|0,977),way=blow+(j+.5)*PI/4+(h&255)/255-.5,q=[main/l*cos(way),main/l*sin(way)];return {q,p:(h>>>16)/65536*2*PI,w:G/peak/2*(q[0]*cos(blow)+q[1]*sin(blow))}})
  for(const [i,w] of waves.entries()){const near=swing.map((b,j)=>{const g=Math.log(w.k/hypot(...b.q)/6);return exp(-g*g)*(hash3(i,j,seed|0)&1?1:-1)}),all=hypot(...near);w.lean=near.map((v,j)=>v/all*BENDY*w.k/hypot(...swing[j].q))}
  const tall=.0016*sqrt(run)*U*U/G/(4*sqrt(waves.reduce((n,w)=>n+w.a*w.a/2,0)));for(const w of waves)w.a*=tall // their two fits, for the height and for the spectrum, part by a sixth here. The height is what was measured, so it wins.
  const steep=waves.reduce((n,w)=>n+Math.pow((w.k*w.a),2)/2,0)*BENT,white=min(.2,3.84e-6*Math.pow(U,3.41)),spread=sqrt(steep*(1+EDGE*EDGE));let z0=0,z1=8;for(let i=0;i<40;i++){const z=(z0+z1)/2;if(under(z)>white)z0=z;else z1=z}
  return {waves,swing,slopes:.003+.00512*U,steep,breaks:z0*spread,top:min(waves.reduce((n,w)=>n+w.a,0),4*sqrt(waves.reduce((n,w)=>n+w.a*w.a/2,0))),step}
}
const EDGE=.15 // how soft the edge of a breaking crest is, as a share of the usual crowding
// The sea at a place: how high, how steep, how white, and how rough below what a pixel this wide can hold. Each crest is sharper than its trough (Stokes 1847).
export function swell(s,x,z,t,pix){
  let h=0,sx=0,sz=0,crowd=0,held=0,lost=EDGE*EDGE*s.steep;const b=swings(s,x,z,t)
  for(const w of s.waves){const part=1-step3(.2,.5,pix*w.k/(2*PI)),ka=w.k*w.a,a=w.k*(w.dir[0]*x+w.dir[1]*z)-w.omega*t+w.phase+b.reduce((n,v,j)=>n+w.lean[j]*v[0],0),c=cos(a),n=sin(a),down=-part*w.a*(n+2*ka*n*c),kx=w.k*w.dir[0]+b.reduce((n,v,j)=>n+w.lean[j]*v[1]*s.swing[j].q[0],0),kz=w.k*w.dir[1]+b.reduce((n,v,j)=>n+w.lean[j]*v[1]*s.swing[j].q[1],0)
    h+=part*w.a*(c+ka*(c*c-.5));sx+=down*kx;sz+=down*kz;crowd+=part*ka*c;held+=part*part*ka*ka*(.5+ka*ka*.5)*BENT;lost+=(1-part*part)*ka*ka*.5*BENT}
  return {h,slope:[sx,sz],foam:s.waves.length?under((s.breaks-crowd)/sqrt(max(lost,1e-9))):0,rough:max(s.slopes-held,.002)}
}
// Rule: half the blow digs. The bowl is as deep as the ink says and as wide as the rest of that energy asks, and the water it lost stands round it: (1 - r^2) e^(-r^2) holds no water in all.
// Rule (Cauchy and Poisson 1815): let go, every wave in the bowl runs off at its own speed. The whole answer, added up once a frame for forty-eight distances, so a pixel only looks between two of them.
const TURNS=240,SPAN=7,PLACES=48,APART=.32
let bells=null
const bell=()=>{if(bells)return bells;bells=new Float64Array(TURNS*PLACES);for(let j=0;j<TURNS;j++){const q=(j+.5)/TURNS*SPAN;for(let i=0;i<PLACES;i++){let n=0;for(let a=0;a<64;a++)n+=cos(q*i*APART*sin((a+.5)/64*PI/2));bells[i*TURNS+j]=n/64*q*q*q/8*exp(-q*q/4)*SPAN/TURNS}}return bells}
export function bowlOf(e){
  three(e?.at,'at');fine(e.speed,'speed');const E=energyOf(e),deep=inkLaws.bowl(E);if(!(deep>0))throw new RangeError('no blow')
  return {at:[e.at[0],0,e.at[2]],deep,wide:sqrt(2)*deep,open:.95*sqrt(deep/G),table:new Float32Array(PLACES),foam:0}
}
export function profile(b,t){
  const out=new Float32Array(PLACES);if(!(t>0))return out;const edge=i=>1-step3(12,15,i*APART)
  if(t<=b.open){const k=b.deep*sin(PI/2*t/b.open);for(let i=0;i<PLACES;i++){const r2=Math.pow((i*APART),2);out[i]=-k*(1-r2)*exp(-r2)}return out}
  const B=bell(),tau=(t-b.open)*sqrt(G/b.wide),turn=Float64Array.from({length:TURNS},(_,j)=>cos(sqrt((j+.5)/TURNS*SPAN)*tau)),worn=b.deep*(1-step3(40,60,tau))
  for(let i=0;i<PLACES;i++){let n=0;for(let j=0;j<TURNS;j++)n+=B[i*TURNS+j]*turn[j];out[i]=-worn*n*edge(i)}return out
}
export const ringLife=b=>b.open+60*sqrt(b.wide/G)
// White water: where the face tore, for as long as the froth takes to rise.
export const froth=(b,t)=>t<=0?0:min(1,t/b.open)*exp(-max(0,t-b.open)/FROTH),FROTH=5
export function ringAt(b,r){
  const u=r/(b.wide*APART),i=floor(u);if(i>=PLACES-2)return {h:0,slope:0,foam:0};const T=b.table,f=u-i,p0=i?T[i-1]:T[1],p1=T[i],p2=T[i+1],p3=T[i+2],a=(p2-p0)*.5,c=p0-2.5*p1+2*p2-.5*p3,e=(p3-p0)*.5+1.5*(p1-p2),q=u*APART/1.5
  return {h:p1+f*(a+f*(c+f*e)),slope:(a+f*(2*c+3*f*e))/(b.wide*APART),foam:b.foam*exp(-q*q*q*q)}
}
const RIPPLES=.3 // chosen: froth lies over the small waves, so its own top leans this much of what they lean
export function level(world,x,z,pix){
  const s=swell(world.sea,x,z,world.t,pix);s.calm=s.slope.map(v=>v*RIPPLES);for(const b of world.rings){const dx=x-b.at[0],dz=z-b.at[2],r=hypot(dx,dz),g=ringAt(b,r);s.h+=g.h;if(r>1e-6){s.slope[0]+=g.slope*dx/r;s.slope[1]+=g.slope*dz/r;s.calm[0]+=g.slope*dx/r;s.calm[1]+=g.slope*dz/r}s.foam=max(s.foam,g.foam)}{const u=x-(world.mid?.[0]??0),v=z-(world.mid?.[1]??0);s.h-=(world.bend??0)*(u*u+v*v)}return s // the planet is round
}
// Where a line meets the face of the sea, from above or from below. Each look steps as far as a slope of about a third could not reach, and the last two looks are split where they cross.
const SLOPE=.35
export function face(world,eye,d,far,angle,step){
  const N=STEPS[step].dips;let top=world.sea.top,low=-top;for(const b of world.rings){let a=0,c=0;for(const v of b.table){a=max(a,v);c=min(c,v)}top+=a;low+=c}
  const side=eye[1]>=level(world,eye[0],eye[2],0).h?1:-1,edge=side>0?top:low,K=world.bend??0,A=K*(d[0]*d[0]+d[2]*d[2]),B=d[1]+2*K*(eye[0]*d[0]+eye[2]*d[2]),off=eye[1]+K*(eye[0]*eye[0]+eye[2]*eye[2])-edge;let t=0
  if(off*side>0){const q=B*B-4*A*off;if(B*side>=-1e-5||q<0)return far;t=2*off/(-B+side*sqrt(q))}
  if(t>=far)return far;let was=0,wasT=t,fall=B
  for(let i=0;i<N;i++){const y=eye[1]+d[1]*t,x=eye[0]+d[0]*t,z=eye[2]+d[2]*t,gap=side*(y-level(world,x,z,angle*t).h);if(gap<=0)return i?min(far,wasT+(t-wasT)*was/max(was-gap,1e-9)):min(far,t);was=gap;wasT=t;fall=d[1]+2*K*(x*d[0]+z*d[2])
    const flat=y+K*(x*x+z*z);if(side>0?flat>top&&fall>0:flat<low&&fall<0)return far;t+=max(gap/(abs(fall)+SLOPE*sqrt(max(0,1-d[1]*d[1]))),.02);if(t>=far)return far}
  return fall*side<0?min(far,wasT+was/-(fall*side)):far
}
// The picture this lies over may have drawn a flat sea. That is not the bottom: a line that ends on it goes on down.
// Over the drawn sea by this much. That sea is a true ball, and mine leaves it by a third of a metre at 900 m out, so the next term of the ball counts. The distance may come out of a picture that keeps it in sixteen bits, so it is allowed to be off by one part in a thousand.
const aloft=(K,x,y,z)=>{const q=x*x+z*z;return y+K*q*(1+K*K*q)}
export function bed(w,eye,d,far){const K=w.bend??0,x=eye[0]+d[0]*far,z=eye[2]+d[2]*far;return d[1]<0&&abs(aloft(K,x,eye[1]+d[1]*far,z))<.06+far*1e-3&&d[1]+2*K*(x*d[0]+z*d[2])<0?1e4:far}
// Rule (Fresnel 1823): how much of the light a smooth face turns back. Past the edge of the window, all of it.
export const BENDS=1.333
export function fresnel(c,from,to){const s=from/to*sqrt(max(0,1-c*c));if(s>=1)return 1;const o=sqrt(1-s*s),a=(from*c-to*o)/(from*c+to*o),b=(from*o-to*c)/(from*o+to*c);return (a*a+b*b)/2}
// Rule (Cox and Munk 1954): the sun's glitter is the share of small faces that happen to point halfway between the sun and the eye. For a sun that would light white paper to one.
// Rule (Smith 1967, in Walter and others' short form 2007): at a low look waves hide each other. This share of what leans toward you is seen.
export const unhidden=(y,rough)=>{const a=y/sqrt(rough*max(1-y*y,1e-9));return a>=1.6?1:(3.535*a+2.181*a*a)/(1+2.276*a+2.577*a*a)}
export const LID=1.6 // chosen: a real glint is a hundred white cards and only blinds the lens. Here it stops at 1.6.
export function glitter(v,sun,slope,rough){
  const h=v.map((x,k)=>x+sun[k]),l=hypot(...h);if(!(h[1]>1e-4*l)||sun[1]<=0)return 0;const n=h.map(x=>x/l),a=-n[0]/n[1]-slope[0],b=-n[2]/n[1]-slope[1],c=n[1]*n[1]
  return fresnel(clamp(dot(v,n),0,1),1,BENDS)*exp(-(a*a+b*b)/rough)/rough/(4*max(v[1],.02)*c*c)*unhidden(max(v[1],.02),rough)*unhidden(sun[1],rough)
}
// Rule (Pope and Fry 1997): pure water takes red long before blue: these shares a metre at 650, 550 and 450 billionths of a metre. SILT is what a harbour adds. Chosen.
const TAKES=[.34,.0565,.0092],SILT=[.01,.004,.045],TURNS_BACK=.011,FROTHY=.62
export const loses=TAKES.map((v,k)=>v+SILT[k]),DEEP=loses.map(v=>.33*TURNS_BACK/v) // the light deep water sends back, for each part that falls on it (Morel and Prieur 1977)
export const SHORE=[380,600] // metres from the middle, or from the eye: past here it is the planet's own drawn sea again
// The sea between the eye and what is behind it. Gives the colour, and how far the air in front of it goes.
export const SKY=5e3 // past this a line has left the city. What it shows, a sky, another planet or this one's far sea, was drawn with its air already in it.
// color: what the sea makes of what is behind it. far: how much of the line is air. mine: 0 where the picture was already whole, 1 where it was not.
// Rule: the light inside comes from above and fades going down, so a line gathers more of it looking up. out: what leaves the water for an eye above it. The surface spreads that by the square of its bend and keeps back four in a hundred.
const WITHIN=BENDS*BENDS/.96
export function within(out,lose,depth,up,run){const a=max(1-up,1e-3);return out*WITHIN*2*exp(-lose*depth)*(1-exp(-lose*a*run))/a}
export function wade(w,eye,d,far,behind){
  const above=eye[1]>=level(w,eye[0],eye[2],0).h,t=face(w,eye,d,far,w.pix,w.step),met=t<far;if(above&&!met)return {color:[...behind],far,mine:far<SKY?1:0}
  const up=w.skyAt([0,1,0]),tint=w.tint??DEEP,deep=k=>tint[k]*(w.sunColor[k]*max(w.sun[1],0)+up[k])
  if(!met){const run=min(far,1e4),down=max(0,-eye[1]);return {color:behind.map((v,k)=>v*exp(-loses[k]*run)+within(deep(k),loses[k],down,d[1],run)),far:0,mine:1}}
  const p=eye.map((v,k)=>v+d[k]*t),s=level(w,p[0],p[2],w.pix*t/sqrt(max(abs(d[1]),.05))),l=hypot(s.slope[0],1,s.slope[1]),n=[-s.slope[0]/l,1/l,-s.slope[1]/l],c=-dot(d,n)
  if(!above){const F=fresnel(clamp(-c,0,1),BENDS,1),down=max(0,-eye[1]),back=-abs(d[1]-2*(d[0]*n[0]+d[1]*n[1]+d[2]*n[2])*n[1]);return {color:behind.map((v,k)=>(v*(1-F)+within(deep(k),loses[k],0,back,1e4)*F)*exp(-loses[k]*t)+within(deep(k),loses[k],down,d[1],t)),far:0,mine:1}}
  const mine=1-step3(...SHORE,max(hypot(p[0],p[2]),t));if(mine<=0)return {color:[...behind],far:t,mine:far<SKY?1:0}
  const rough=s.rough+w.pock,seen=sqrt(max(c,0)*max(c,0)+.25*rough),F=fresnel(min(1,seen),1,BENDS),turned=d.map((v,k)=>v+2*max(c,0)*n[k]);turned[1]=abs(turned[1])+.5*sqrt(rough)*(1-min(1,abs(d[1])*4));const tl=hypot(...turned),R=turned.map(v=>v/tl)
  const sky=w.skyAt(R),city=w.mirror(p,n,rough),lit=w.lit(p)?1:0,glint=glitter(d.map(v=>-v),w.sun,s.slope,rough)*lit,spark=glint/(1+glint/LID),lace=lacy(s.foam,p,w.t,w.pix*t),day=max(0,(w.sun[1]-s.calm[0]*w.sun[0]-s.calm[1]*w.sun[2])/hypot(s.calm[0],1,s.calm[1]))*lit
  const solid=far<SKY // a quay's foot was drawn without air. The far sea was not.
  return {far:t,mine:solid?1:mine,color:behind.map((v,k)=>{const q=exp(-loses[k]*(far-t)),inside=v*q+deep(k)*(1-q),out=sky[k]*(1-city[3])+city[k],clear=inside*(1-F)+out*F+spark*w.sunColor[k],wet=clear+(FROTHY*(w.sunColor[k]*day+up[k])-clear)*lace;return solid?v+(wet-v)*mine:wet})}
}
export const sea=(w,eye,d,far,behind)=>{const s=wade(w,eye,d,far,behind);return s.color.map((v,k)=>v*s.mine+behind[k]*(1-s.mine))}
// Mass: froth is lace, not paint. Two sizes of hole, gone once a pixel is wider than they are.
export function lacy(f,p,t,pix){if(f<=.003)return 0;const holes=soft([p[0]*1.1,t*.35,p[2]*1.1])*.6+soft([p[0]*3.7,t*.6+9,p[2]*3.7])*.4,near=1-step3(.15,.6,pix);return f+(step3(-.16,.16,f-.08-holes*.84)*min(1,f*3+.2)-f)*near}

// -------------------------------------------------------- all of it, on one line
export const VEIL=1500 // rain comes from about this far up
// What the eye gets along a line. behind: the light that was drawn there. far: how far off it is. know: the lit shares along the line, from `shafts`.
// Rule: everything on the line takes its share of what lies behind it, once, in the order it stands.
export function air(w,eye,d,far,behind,know,turn=.5){
  let color=[...behind],D=far,mine=far<SKY?1:0;if(w.sea){const s=wade(w,eye,d,far,behind);color=s.color;D=s.far;mine=s.mine}
  if(!(D>0))return color
  const y=max(0,eye[1]),low=max(d[1],.03),l=hypot(d[0],low,d[2]),sky=w.skyAt([d[0]/l,low/l,d[2]/l],dot(d,w.sun)),share=sunShare(dot(d,w.sun),bright(w.sunColor),bright(w.skyMean)),keeps=s=>exp(-over(y,max(0,eye[1]+d[1]*s),s)),glow=(s,c=sky)=>hazeColor(c,w.skyMean,share,litShare(know,s))
  const T=keeps(D),H=glow(D),O=glow(D,behind);color=color.map((v,k)=>{const o=behind[k]*T+O[k]*(1-T);return o+(v*T+H[k]*(1-T)-o)*mine}) // where the air is in the picture already, only the shade is new
  if(w.clouds.length){const c=smoke(w.clouds,eye,d,D,{sun:w.sun,sunColor:w.sunColor,sky:w.skyMean,lit:w.lit,step:w.step,turn});if(c.left<1){const Q=keeps(c.at),h=glow(c.at);color=color.map((v,k)=>v*c.left+(1-c.left)*h[k]*(1-Q)+c.light[k]*Q)}}
  const c=w.rain.cover,run=max(0,min(D,VEIL)-w.rain.far),near=rainAt(w.rain,d,D),wet=1-(1-near)*exp(-c*run),mu=dot(d,w.sun),shine=PI*lens(mu)*litShare(know,min(D,VEIL))*(near*exp(-c*VEIL)+(1-near)*sunlit(c,run,mu))
  return color.map((v,k)=>v+(w.skyMean[k]*DIMMED-v)*wet+w.sunColor[k]*DIMMED*shine) // a drop bends light in from most of the way round (Garg and Nayar 2007), so it is the colour of the mean of it all, and of the sun behind it
}

// -------------------------------------------------------- the air of one city
const HELD=256
const LOW=.05,DOME=.55,THIN=1.5 // the low looks are taken this far up. The other two are fitted to the drawn sky of three worlds, sun at 6 to 45 degrees.
export function makeAir({seed,step,grid,light,wind=[5,0,2.5],fetch=8000,round=6000,ready=null,shade:given=null}){ // ready: its sun map from another thread. shade: the same, when somebody here made it beforehand
  if(!STEPS[step])throw new RangeError('step');if(!Number.isSafeInteger(seed))throw new TypeError('seed');three(wind,'wind');fine(round,'round')
  const Q=STEPS[step],sea=seaOf({wind:[wind[0],wind[2]],fetch,seed,step});let shade,L,skyMean,held=[],count=0,gone=0,last=null
  // Rule: a sky is one even dome and one glow round the sun, and the glow falls off as a speck's own does. Three looks give the rest: up, low toward the sun, low away from it.
  // The live fight's quick stand-in stays orange far from the sun, up to seven times too bright. This one is within a seventh of the drawn sky. mu: how near the sun, when that is asked for another line than d.
  const skyAt=(d,mu=(d[0]*L.sun[0]+d[1]*L.sun[1]+d[2]*L.sun[2])/hypot(...d))=>{const u=clamp(d[1],0,1),z=u>0?exp(DOME*Math.log(u)):0,g=max(0,(phase(mu,FORWARD)-L.aim[0])*L.aim[1])/(1+THIN*max(0,u-LOW)),e=step3(0,.16,-d[1])*.85;return [0,1,2].map(k=>{const c=L.away[k]+(L.dome[k]-L.away[k])*z+L.halo[k]*g;return c+(L.ground[k]-c)*e})}
  function relight(l){
    const o={};for(const k of ['sun','sunColor','zenith','toward','away','ground'])o[k]=Array.from(three(l?.[k],k));const n=hypot(...o.sun);if(!(n>1e-6))throw new RangeError('sun');o.sun=o.sun.map(v=>v/n);o.sea=l.sea?Array.from(three(l.sea,'sea')):null;
    const flat=hypot(o.sun[0],o.sun[2])*sqrt(1-LOW*LOW),near=phase(flat+LOW*o.sun[1],FORWARD),off=phase(LOW*o.sun[1]-flat,FORWARD);o.aim=[off,near-off>1e-4?1/(near-off):0];o.halo=o.toward.map((v,k)=>v-o.away[k]);const up=max(0,(phase(o.sun[1],FORWARD)-off)*o.aim[1])/(1+THIN*(1-LOW));o.dome=o.zenith.map((v,k)=>max(0,v-o.halo[k]*up));
    const moved=!L||dot(L.sun,o.sun)<.99999;L=o;if(moved)shade=given&&dot(given.L,o.sun)/hypot(...o.sun)>.99999?given:makeShade(grid,o.sun,ready);if(moved)ready=null
    skyMean=[0,0,0];const N=96;for(let i=0;i<N;i++){const y=1-(2*i+1)/N,r=sqrt(1-y*y),a=i*2.399963;skyAt([r*cos(a),y,r*sin(a)]).forEach((v,k)=>skyMean[k]+=v/N)}
  }
  relight(light)
  // The strongest few, and each one thins out before the next in line takes its place.
  const few=(list,n)=>{list.sort((a,b)=>b.weight-a.weight);const bar=list[n]?.weight??0;return list.slice(0,n).map(o=>[o.it,bar?step3(0,.6,(o.weight-bar)/o.weight):1]).filter(o=>o[1]>.002)}
  return {
    relight,held:()=>held.length,shade:()=>shade,touch:dirty=>shade.touch(dirty),
    // Tell it what happened, once. It copies what it needs.
    feed(events,now){
      if(!Array.isArray(events))throw new TypeError('events');fine(now,'now')
      for(const e of events.slice(0,4096)){if(!e||typeof e!=='object')continue;const p=painters(e),splash=e.type==='splash';if(!p.air&&!splash)continue;three(e.at,'at');if(splash&&!(inkLaws.bowl(energyOf(e))>.05))continue;held.push({e:{...e,at:Array.from(e.at)},born:now,seed:hash3(seed,count++,31),bowl:splash?bowlOf(e):null})}
      if(held.length>HELD)held=held.slice(-HELD)
    },
    // What stands in the air now. Everything a line or a shader needs, worked out once.
    frame({now,eye,moving,rain,pix,shutter=1/60,mid=[0,0],thin=null}){
      fine(now,'now');three(eye,'eye');const dt=last===null?0:clamp(now-last,0,.25);last=now
      held=held.filter(h=>{const t=now-h.born;return t<40&&(t<1||h.bowl&&t<ringLife(h.bowl)||puffOf(h.e,h.seed,t,wind)||handover(h.e,t)<1)})
      const puffs=[],bowls=[];for(const h of held){const t=now-h.born;if(t<0)continue;const p=puffOf(h.e,h.seed,t,wind);if(p){const far2=Math.pow((p.at[0]-eye[0]),2)+Math.pow((p.at[1]-eye[1]),2)+Math.pow((p.at[2]-eye[2]),2);puffs.push({it:p,weight:min(3,p.thick*p.r)*p.r*p.r/(far2+p.r*p.r)})}
        if(h.bowl&&t<ringLife(h.bowl))bowls.push({it:h,weight:h.bowl.deep*exp(-t/8)/(20+hypot(h.bowl.at[0]-eye[0],h.bowl.at[2]-eye[2]))})}
      const clouds=few(puffs,Q.clouds).map(([p,k])=>{let r=p.r,thick=p.thick*k;if(thin){const st=smokeThin(thin(p.at[0],p.at[1],p.at[2],r));r*=st.size;thick*=st.alpha}return {...p,r,thick}}).filter(c=>c.thick>1e-4),rings=few(bowls,Q.rings).map(([h,k])=>{const t=now-h.born,table=profile(h.bowl,t);for(let i=0;i<table.length;i++)table[i]*=k;return {...h.bowl,table,foam:froth(h.bowl,t)*k}})
      const f=rainFrame({mm:rain,wind,moving,gone,shutter,pix,step});gone=(gone+f.speed*dt)%1e5;f.gone=gone;f.cover=rainOf(rain).cover;if(rain)f.dry=shelter(f,grid,eye)
      return {step,t:now,eye:Array.from(eye),pix,sun:L.sun,sunColor:L.sunColor,skyMean,skyAt,lit:shade.lit,mirror:()=>[0,0,0,0],light:L,tint:L.sea??DEEP,bend:round?1/(2*round):0,mid,sea,rings,clouds,rain:f,pock:min(.03,.003*sqrt(rain))}
    }
  }
}

// -------------------------------------------------------- the shader's side
// The same laws as text for a WebGL2 shader, one text for each step. `glsl` is the wide one.
export const glslFor=step=>{if(!STEPS[step])throw new RangeError('step');return glslOf(STEPS[step],{TEXEL,HAZE,HAZE_HIGH,REACH,FORWARD,CLOUD_FORWARD,TURNED,INWARD,OUTWARD,CROWD,SHARE,LUMP,EVEN,GAP,EDGE,PLACES,APART,SLOPE,BENDS,loses,FROTHY,SHORE,VEIL,SKY,LID,RIPPLES,LOW,DOME,THIN,BENT,DIMMED,WITHIN})}
export const glsl=glslFor(1)
// One frame, flat, by the names the shader knows. Arrays are full length, so nothing old is left in a slot.
export function pack(w){
  const Q=STEPS[w.step],fill=(n,size,list)=>{const o=new Float32Array(n*size);list.slice(0,n).forEach((v,i)=>o.set(v,i*size));return o},S=w.rain.shells,edge=[0,0],table=new Float32Array(Q.rings*PLACES)
  w.rings.forEach((b,i)=>{let a=0,c=0;for(const v of b.table){a=max(a,v);c=min(c,v)}edge[0]+=a;edge[1]+=c;table.set(b.table,i*PLACES)})
  return {
    airSun:w.sun,airSunCol:w.sunColor,airMean:w.skyMean,airDome:w.light.dome,airHalo:w.light.halo,airAway:w.light.away,airAim:w.light.aim,airGround:w.light.ground,airTint:w.tint,airT:w.t,airPix:w.pix,airPock:w.pock,airBend:w.bend,airClear:w.clear??1,airMid:w.mid??[0,0],
    airClouds:w.clouds.length,airCloud:fill(Q.clouds,4,w.clouds.map(c=>[...c.at,c.r])),airInk:fill(Q.clouds,4,w.clouds.map(c=>[...c.color,c.thick])),airTorn:fill(Q.clouds,2,w.clouds.map(c=>[c.seed,c.torn])),
    airTubes:S.length,airAxis:w.rain.axis,airU:w.rain.u,airV:w.rain.v,airRain:[w.rain.cover,w.rain.far,0],airTube:fill(Q.tubes,4,S.map(s=>[s.r,s.n,s.wide,s.blur])),
    airTubeB:fill(Q.tubes,4,S.map(s=>{const g=w.rain.gone/s.run,n=floor(g);return [s.run,s.solid,g-n,n&4095]})),airDry:Int32Array.from({length:Q.tubes},(_,i)=>w.rain.dry[i]??0),
    airWave:fill(Q.waves,4,w.sea.waves.map(v=>[v.k*v.dir[0],v.k*v.dir[1],v.a,(v.phase-v.omega*w.t)%(2*PI)])),airLean:fill(Q.waves,4,w.sea.waves.map(v=>v.lean)),airSwingX:w.sea.swing.map(b=>b.q[0]),airSwingZ:w.sea.swing.map(b=>b.q[1]),airSwingP:w.sea.swing.map(b=>(b.p-b.w*w.t)%(2*PI)),airSea:[w.sea.slopes,w.sea.steep,w.sea.breaks,w.sea.top],
    airRings:w.rings.length,airRing:fill(Q.rings,4,w.rings.map(b=>[b.at[0],b.at[2],b.wide,b.foam])),airRingT:table,airEdge:edge
  }
}
