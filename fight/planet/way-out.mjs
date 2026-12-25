// A planet has come apart, and nobody is ever stuck. Pure numbers, no page and no clock.
//
// 1. When all of your light has left you, you are weak. You are never without your legs, arms and wings for more than a second.
// 2. Out in the open, far from every world, nothing holds you back: the space itself goes along with you (climb.mjs, the law of the way).
//    The further the nearest world is, the more of it goes along. So the next whole world is a few seconds away, and you come in at a speed you can see.
// 3. The light in the middle pushes out whoever comes too near. And when the pieces come home, it carries them out in front of the stone.
const {min,max,hypot,floor,sin}=Math,odd=n=>{const v=sin(n*127.1+3.7)*43758.5453;return v-floor(v)}
export const FREE=1        // s nobody can steer for, at the most
export const PUSH=.3       // how far a stick has to go to count as a wish
export const OPEN=Object.freeze({from:4500,over:9000,more:2.2}) // m from the nearest world where the way opens further, m until all of it is open, and how much more than before then goes along
export const CORE=.24      // radii: nearer to the light in the middle nobody gets
export const LEGS=new Set(['jump','boost','rise','drop','run','gear','chase'])
const len=a=>hypot(a[0],a[1],a[2])
// ---- weak, and still yours. x: what the hands ask. run: may they jump and boost? up: may they rise? While the planet is whole you sink softly to the ground, that is the price, and in the water you swim. When it is coming apart you may do all of it.
export const wants=move=>len(move)>PUSH
export function weak(x,age,{slow=.42,run=false,late=false,up=true}={}){
  const free=age>=FREE,high=free&&up,k=late?1:slow+(1-slow)*min(1,age/FREE),jobs=x.jobs&&free?Object.fromEntries(Object.entries(x.jobs).filter(([n])=>LEGS.has(n)&&(run||n==='rise'||n==='drop')&&(up||n!=='rise'))):null
  return {move:[x.move[0]*k,high?x.move[1]:min(0,x.move[1]),x.move[2]*k],boost:!!(free&&run&&x.boost),...(x.jobs?{jobs}:null),...(x.lifts?{lifts:high}:null)}
}
export const open=gap=>{const t=max(0,min(1,(gap-OPEN.from)/OPEN.over));return 1+OPEN.more*t*t*(3-2*t)}
export const DEEP=-20 // m under the skin of a planet: nobody comes into its town from below, through the stone
// ---- the middle, and the way out of it. l: how far from the middle, R, and the seconds the pieces have been coming home (null: they are not).
export const least=(R,mend=null,back=8)=>{const t=mend==null?0:min(1,mend/(back*.8));return R*(CORE+(1.03-CORE)*t*t*(3-2*t))}
export const nudge=(l,R,dt,mend=null,back=8)=>{const to=least(R,mend,back);return l>=to?0:min(to-l,(mend==null?.25:.65)*R*dt)}
// ---- the sea over a planet that has opened: the light in the cracks shines up through the water, and the deeper you are the nearer you are to it. light: crack.mjs, 0 to 1. y: metres, below 0 is under water.
export const LAMP=Object.freeze({most:1,bed:48})
export const deeplight=(light,y)=>y>=0?0:min(1,max(0,light)*1.2)*(.45+.55*min(1,-y/LAMP.bed))
// The water itself is lit by it too: what it sends to an eye above it, and to one deep down. up: the light of the sky from above, which the picture multiplies this with.
export const WELL=Object.freeze({above:.07,deep:.55,over:22,most:40})
export const welling=(sea,light,y,hue,up)=>{const l=min(1,max(0,light)*1.1),k=l*(WELL.above+(WELL.deep-WELL.above)*max(0,min(1,-y/WELL.over)));return k>0?sea.map((v,j)=>v+min(WELL.most,k*hue[j]/(max(0,up[j]||0)+.012))):sea}
// ---- stones that hang where the planet was, so that you see how fast you go. at: from the middle of the planet. The same place always has the same stones.
export const CELL=54
export const thick=(l,R)=>{const t=max(0,min(1,(9-l/R)/5));return t*t*(3-2*t)}
export function stones(at,k,{reach=2,each=1}={}){
  const o=[],c=at.map(v=>floor(v/CELL));if(!(k>0))return o
  for(let x=-reach;x<=reach;x++)for(let y=-reach;y<=reach;y++)for(let z=-reach;z<=reach;z++){const a=c[0]+x,b=c[1]+y,d=c[2]+z,n=a*12.9898+b*78.233+d*37.719
    if(odd(n)>.62*k*each)continue;const p=[(a+odd(n+1))*CELL,(b+odd(n+2))*CELL,(d+odd(n+3))*CELL],far=hypot(p[0]-at[0],p[1]-at[1],p[2]-at[2]),edge=min(1,max(0,(reach*CELL-far)/40),max(0,(far-4)/8))
    if(edge>0)o.push({x:p,far,k:edge,size:.10+.5*Math.pow(odd(n+4),4),hot:odd(n+5)<.3})}
  return o
}
// ---- the lens that was moved up or down keeps its room from the body: as far as it was, or ROOM. It goes back along the level, behind the way it looks, and never jumps.
export const ROOM=3.6
export function roomFor(to,body,eye,f){
  const want=min(ROOM,hypot(eye[0]-body[0],eye[1]-body[1],eye[2]-body[2])),up=to[1]-body[1],x=to[0]-body[0],z=to[2]-body[2],h=hypot(x,z),need=Math.sqrt(max(0,want*want-up*up));if(h>=need)return to
  const w=hypot(f[0],f[2])||1,a=x-f[0]/w,b=z-f[2]/w,l=hypot(a,b)||1;return [body[0]+a/l*need,to[1],body[2]+b/l*need]
}
