import {skyline} from './lookout.mjs'
// The first seconds of a round: the world where the fight goes on hangs in the dark, everybody falls into its town as a light, and the lens falls after them.
//
// Rule: only the picture. Whoever leaves this file out sees the round open as before, and the fight is the same to the last digit.
import {DIVE,FALL,TRACE,TOWN,before,lensOver,dive,diving,hailOf,lightOf,wayOf,wayGone,landed,litOf,glowOf} from './law.mjs'
import {worlds} from '../../voyage.mjs'
import {place,round,lean} from '../../layers.mjs'
import {wheel} from '../far.mjs'
const {max,min,hypot,cos,sin}=Math
const far=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])

/** Said once when a round begins. slot: its stop on the tour. names: what the stops are called. down: who had been knocked out when the last fight ended. null when that was on this same world, or nobody is there to see it. */
export function comeFrom(g,slot,names,down=[]){
 const was=g?.show&&g.many===30&&!g.flight&&g.s.grid?.district?before(slot):null
 if(was===null)return null
 return {slot,was,from:names[was],to:names[slot],down,ways:g.s.f.map((f,n)=>wayOf(n,was,slot)),gone:0,places:g.s.f.map(f=>[...f.x])}
}
export const opens=g=>!!g?.onward&&!g.result&&g.onward.gone<DIVE+FALL // until the lens stands in the street
const afar=g=>opens(g)&&g.onward.gone<DIVE

/** Where one channel's lens hangs now. street: the lens it has in the street, and gets back untouched when the fall is over. base: where this town lies. calm: no fall, the picture changes at its middle. */
export function fromAbove(role,g,street,base=[0,0,0],calm=false){
 if(!opens(g)||!street)return street
 const {was,slot,gone}=g.onward,R=worlds[slot%3].R,t=diving(gone),out=lensOver(was,slot,min(gone,DIVE),role,calm)
 let q=out;if(t>0){if(calm)return hailOf(gone)>0?{...street,...out,eye:out.eye.map((v,k)=>v+base[k])}:street
  q=dive(out,{...street,eye:street.eye.map((v,k)=>v-base[k])},R,t)
  if(hailOf(gone)>0){const {d,a}=round(R,q.eye);q={eye:place(R,q.eye),f:lean(q.f,d,a),r:lean(q.r,d,a),fov:q.fov}}} // up there places are measured straight
 return {...street,eye:q.eye.map((v,k)=>v+base[k]),f:q.f,r:q.r,fov:q.fov}
}

const TAIL=7,HEAD=17,LEAST=.006 // m across a head, and the least of the picture it takes up, however far off it is
/** One light: a head that is large beside the lens and small over the town, and the way it came. hurt: whoever was knocked out in the last fight comes in dim, without the white heart and with a short tail. */
function light(pen,way,u,c,eye,calm,hurt=false,big=1){
 if(hurt)c=c.map(v=>v*.42)
 const wide=p=>max(HEAD,far(p,eye)*LEAST)*big,n=calm?3:hurt?TAIL:TAIL+4,long=calm?.1:min(u*.8,hurt?.24:.46),k0=min(1,u/.06),at=way(u)
 let was=at;for(let k=1;k<=n;k++){const b=way(u-long*k/n),q=1-k/(n+1),o=(.10+1.0*q*q)*k0;pen.glow(was,b,min(wide(was),wide(b))*(.28+.5*q),5,c[0]*o,c[1]*o,c[2]*o);was=b}
 const w=wide(at);pen.glow(at,at,w*4,0,c[0]*.7*k0,c[1]*.7*k0,c[2]*.7*k0);const h=hurt?c.map(v=>.25+v*1.6):[3.4,3.4,3.5];pen.glow(at,at,w*(hurt?1.2:1.7),0,h[0]*k0,h[1]*k0,h[2]*k0)
}
const RING=40
/** The town as they land in it: a small glow while they come down, and one wave that runs out over the world. The light that stays is in its streets (portrait.glsl.mjs), so the lens falls towards roofs and not into a flash. */
function town(pen,q,eye,calm){
 const left=hailOf(q.gone),down=landed(min(q.gone,DIVE+.1)),s=glowOf(q.gone);if(down<=0||left<=0)return
 const R=worlds[q.slot%3].R,off=far(TOWN,eye)*.7,c=lightOf(q.slot).map((v,k)=>.45*v+.55*[1,.86,.66][k]),near=eye.map((v,k)=>v+(TOWN[k]-v)*.7) // its shine stands in front of the world, or the round ground would cut a piece out of it
 const stay=max(.22*down,.8*s)*left;pen.glow(near,near,off*.034,0,c[0]*stay,c[1]*stay,c[2]*stay);if(s>0){pen.glow(near,near,off*.009,0,2.2*s,2.1*s,1.8*s)}
 if(calm)return
 const a=.05+.75*down,o=.9*min(1,down*6)*(1-down)*(1-down)*left,on=n=>{const b=n/RING*2*Math.PI,r=R*1.006;return [sin(a)*cos(b)*r,cos(a)*r-R,sin(a)*sin(b)*r]};if(o<.01)return
 let was=on(0);for(let n=1;n<=RING;n++){const b=on(n);pen.glow(was,b,R*.016,5,c[0]*o,c[1]*o,c[2]*o);was=b}
}
/** The lights on their way, and then the trace each of them left over the one who landed: the lens falls down to these. */
export function drawOnward(pen,g,eye,calm){
 const q=g?.onward;if(!q)return
 if(q.gone<DIVE+FALL){q.ways.forEach((way,n)=>{const u=wayGone(n,q.gone);if(u!==null)light(pen,way,u,wheel(n),eye,calm,q.down.includes(n))});town(pen,q,eye,calm)}
 const left=min(1,(TRACE-q.gone)/1.6),came=min(1,(q.gone-DIVE)/.4);if(left<=0||came<=0)return
 const o=left*left*.8*came
 q.places.forEach((p,n)=>{const c=wheel(n),a=[p[0],p[1]+1.6,p[2]],b=[p[0],p[1]+26+70*left,p[2]];pen.glow(a,b,max(.12,far(p,eye)*.0016)*(.4+.6*left),5,c[0]*o,c[1]*o,c[2]*o)})
}
/** What the painter is told. While the world hangs in the dark the town is only the lights you see down there. On the way down it is the town itself, and the painted world gives way to the ground. Empty after that. */
export const passageOf=g=>opens(g)?diving(g.onward.gone):0
export const spaceOf=g=>!opens(g)||hailOf(g.onward.gone)<=0?{}:{hail:hailOf(g.onward.gone),landed:litOf(g.onward.gone),inside:false,inSpace:true,rain:0,...afar(g)?{grid:null,harbor:[],lamps:[],waves:[]}:{}}
export const bare=afar // nobody in the town is painted

const css=c=>{const m=max(...c);return 'rgb('+c.map(v=>Math.round(255*(.45+.55*v/m))).join(',')+')'}
/** Straight on the sky, never a box: the world where it goes on is the news, where they come from is small. True while nothing else belongs on the picture. */
export function title(pen,g){
 if(!opens(g)||!pen?.save||!pen.canvas)return false
 const k=min(1,g.onward.gone/.25,(DIVE+.2-g.onward.gone)/.25);if(k<=0)return true;pen.save()
 try{
  pen.globalCompositeOperation='source-over';pen.scale(pen.canvas.width/1280,pen.canvas.height/720);pen.globalAlpha=k
  pen.textAlign='left';pen.textBaseline='middle';pen.shadowColor='rgba(3,8,18,.95)';pen.shadowBlur=9
  const say=(s,x,y,size,color,weight,limit)=>{pen.fillStyle=color;pen.font=weight+' '+size+'px system-ui, sans-serif';pen.fillText(s,x,y,limit)}
  say('The fight goes on in',50,382,31,'#fffaf0',700,560) // a phone shows this picture 390 wide
  say(g.onward.to,47,440,70,css(lightOf(g.onward.slot)),860,560)
  say('from '+g.onward.from,50,498,27,'rgba(255,250,240,.82)',650,560)
 }finally{pen.restore()}
 return true
}

export function arrivalLens(role,g,street,base=[0,0,0],calm=false,aim=null){
 if(!aim||!street||!g?.show||g.many!==30||!(g.seat<0)||g.result||g.flight||!g.s.grid?.district||
    !['kick','first-person','x'].includes(role)||!(g.s.time>=0&&g.s.time<1.75))
   return fromAbove(role,g,street,base,calm)
 const roofs=skyline(role,g,street,base,calm,aim)
 if(roofs)return fromAbove(role,g,roofs,base,calm)
 const down=g.onward?max(0,g.onward.gone-DIVE-FALL):2.45
 const u=calm?.5:min(1,(down+g.s.time)/4.2)
 const az=(role==='kick'?.62:role==='x'?-1.04:2.62)+.24*u
 // Frame the horizon behind liftoff. Looking down at a fast runner
 // fills the picture with flashing windows and lane markings.
 const radius=12-3*u,dx=sin(az),dz=cos(az)
 const fall=calm?1:min(1,down/2.45)
 const climb=10-10.85*fall*fall*(3-2*fall)
 const eye=[base[0]+aim[0]+radius*dx,base[1]+aim[1]+climb,base[2]+aim[2]+radius*dz]
 const d=hypot(radius,climb),r=[dz,0,-dx],f=[-dx*radius/d,-climb/d,-dz*radius/d]
 return fromAbove(role,g,{...street,eye,r,f,fov:.91,mode:'arrival'},base,calm)
}
