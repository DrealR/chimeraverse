// Which words you see. At most five at once: the nearest and the heaviest that can be read whole. The others come out when you walk up to them.
//
//   choose(signs, VP, off, held, {wide, tall}) -> [the numbers of the signs that show]     held: those that showed in the last picture
//   ease(show, chosen, seconds) -> true while something still moves. show[i] goes from 0 (inside its thing) to 1 (out in the air)
//
// Rule: no word stands inside another one, and none is cut by the edge of the picture. A word that is out already may go a little over both before it steps back, so nothing flickers.
// Rule: a door says the same as its roof. Only one of the two speaks.
import {span} from './plan.mjs'
export const MOST=5,SMALLEST=13 // words at once, and how many dots tall a letter has to be
const {hypot,abs,max,min}=Math
// How far from the heart the words stand on that side. A long thing is thin from the front, and its words come out close to it there.
export const outOf=(s,a,b)=>s.flank?s.out+(s.flank-s.out)*(1-abs(a*s.front[0]+b*s.front[1])):s.out
const place=s=>s.house>=0?'h'+s.house:s.lamp>=0?'l'+s.lamp:s
export function choose(signs,VP,off,held=new Set,{wide=1280,tall=720}={}){
  const fy=hypot(VP[1],VP[5],VP[9]),all=[]
  signs.forEach((s,i)=>{
    const was=held.has(i),rows=s.rows.length;let at=s.at,face=s.face
    if(s.heart&&!was){const a=-off[0]-s.heart[0],b=-off[2]-s.heart[2],l=hypot(a,b);if(l>.5){face=[a/l,b/l];const o=outOf(s,...face);at=[s.heart[0]+face[0]*o,s.at[1],s.heart[2]+face[1]*o]}} // the words of a thing come out on your side of it
    const x=at[0]+off[0],y=at[1]+off[1]+s.size*.51*rows,z=at[2]+off[2],w=VP[3]*x+VP[7]*y+VP[11]*z+VP[15],d=hypot(x,y,z);if(!(w>1.5)||d>(s.reach??95)*(was?1.12:1))return
    const l=max(1e-6,hypot(x,z)),turn=abs((x*face[0]+z*face[1])/l);if(turn<(was?.3:.42))return
    // The four corners as the picture has them: the near end of a slanted sign is the bigger one.
    const half=s.wide??=max(...s.rows.map(r=>span(r,s.size)))/2+.3,up=s.size*.55*rows+.2;let x0=9,x1=-9,y0=9,y1=-9;for(const a of [-half,half])for(const b of [-up,up]){const px=x+face[1]*a,pz=z-face[0]*a,py=y+b,pw=VP[3]*px+VP[7]*py+VP[11]*pz+VP[15];if(!(pw>.6))return;const u=(VP[0]*px+VP[4]*py+VP[8]*pz+VP[12])/pw,v=(VP[1]*px+VP[5]*py+VP[9]*pz+VP[13])/pw;x0=min(x0,u);x1=max(x1,u);y0=min(y0,v);y1=max(y1,v)}
    const X=(x0+x1)/2,Y=(y0+y1)/2,hw=(x1-x0)/2,hh=(y1-y0)/2,dots=s.size*fy/w*tall/2;if(dots<SMALLEST*(was?.8:1))return
    const edge=was?1.03:.98;if(abs(X)+hw>edge||abs(Y)+hh>edge)return
    all.push({i,X,Y,hw,hh,d,key:place(s),was,score:min(60,dots)*(1+(s.weight??.5))*(s.of==='door'?.7:1)*(was?1.35:1)/(1+d*.012)-abs(X)*6})})
  all.sort((a,b)=>b.score-a.score||a.i-b.i);const out=[]
  for(const q of all){if(out.length>=MOST)break;const k=q.was?.86:1.06;if(out.some(o=>o.key===q.key||abs(o.X-q.X)<(o.hw+q.hw)*k&&abs(o.Y-q.Y)<(o.hh+q.hh)*k))continue;out.push(q)}
  return out.map(q=>q.i)
}
export function ease(show,chosen,seconds,calm=false){
  const on=new Set(chosen);let moves=false;for(let i=0;i<show.length;i++){const to=on.has(i)?1:0;if(show[i]===to)continue;const step=calm?1:seconds/(to?.55:.3);show[i]=to?min(1,show[i]+step):max(0,show[i]-step);moves=true}return moves
}
