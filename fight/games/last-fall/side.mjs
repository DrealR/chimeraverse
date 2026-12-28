import {lensCast} from '../moving/aside.mjs'
export const EVERY=40,DEAR=9,AWAY=13,ABOVE=4 // ms between two of its pictures, ms after which it takes every second turn, metres to the side, metres above
const {hypot,max}=Math
const PLACES=[[1,0],[-1,0],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7],[0,1],[0,-1]] // beside the way it flies first, then round it
/** How much of the way from the body to that place is open, 0 to 1. A body may lie half in the ground, so the first step does not count, and the place itself counts most. */
export function open(a,p,solid){let n=0;for(let k=2;k<=13;k++)if(!solid?.(a.map((x,i)=>x+(p[i]-x)*k/13+(i===1?.6*(1-k/13):0))))n+=k===13?4:1;return n/15}
/** One quiet place beside the fall. It keeps its side as long as the body can be seen from there. */
export const SEES=.7,HOLDS=8
export function makeLens(){
 let who=-1,off=null,shut=0
 return {forget(){who=-1;off=null},look(i,a,v,base,solid){
  const place=o=>[a[0]+o[0],max(1.2,a[1]+o[1]),a[2]+o[2]]
  const now=off?open(a,place(off),solid):0;shut=off&&now<.95?shut+1:0
  if(i!==who||!off||shut>4){
   const n=hypot(v[0],v[2]),s=n>1?[-v[2]/n,v[0]/n]:[.8,.6];let best=i===who&&off?now+.12:-1;who=i;shut=0 // it moves only for a clearly better place
   for(const [m,h] of [[AWAY,ABOVE],[AWAY*.6,AWAY*.8],[2,AWAY]])for(const [x,z] of PLACES){
    const o=[(s[0]*x-s[1]*z)*m,h,(s[1]*x+s[0]*z)*m],q=open(a,place(o),solid);if(q>best+.01){best=q;off=o}}}
  const p=place(off),w=[a[0]-p[0],a[1]-p[1],a[2]-p[2]],l=hypot(...w)||1,f=w.map(x=>x/l),k=hypot(f[0],f[2])||1
  return {clear:open(a,p,solid),eye:p.map((x,j)=>x+(base?.[j]??0)),f,r:[-f[2]/k,0,f[0]/k],fov:.74}}}
}
export function sideCam({now=()=>performance.now(),canvas=()=>globalThis.document?.createElement?.('canvas'),home=()=>globalThis.document?.body}={}){
 const lens=makeLens();let game=null,bout=-1,c=null,pen=null,at=-Infinity,cost=0,shot=null,broken=false,blind=0,spent=-1
 function off(view){if(!shot)return;shot=null;blind=0;at=-Infinity;lens.forget();c?.classList?.remove('on');try{view?.dropSide?.()}catch{}}
 function make(){
  if(c||broken)return;c=canvas();pen=c?.getContext?.('2d',{alpha:false})??null
  if(!pen){broken=true;return}
  c.width=320;c.height=180;c.id='sidefall';c.setAttribute?.('aria-hidden','true');home()?.append?.(c)}
 return {
  /** What the small picture holds now: {c,i} or null. */
  get shot(){return shot},off,
  draw(view,o,{g,i=-1,mark=null,body=null,solid=null}){
   if(g!==game||g?.bout!==bout){
    off(view);game=g;bout=g?.bout;spent=-1;lens.forget()
   }
   if(shot&&shot.i!==i)off(view)
   if(i!==spent)spent=-1
   if(i<0||i===spent||broken||!view?.picture||!view.dropSide||!g?.s?.f[i]?.out)return off(view)
   const t=now();if(shot?.i===i&&t-at<(cost>DEAR?EVERY*2:EVERY))return
   make();if(!pen)return
   const a=mark?.at??body?.[i]??g.s.f[i].x,f=g.s.f[i],src=view.gl?.canvas,aside=view.flesh?.aside,brush=view.brush;let turned=false
   if(!src||!a?.every(Number.isFinite))return off(view)
   try{
    const L=lens.look(i,a,f.v,o.base,solid)
    // A body may end inside a house. Then the last good picture stays a moment and the small one closes: it never films a wall.
    if(L.clear<SEES){at=t;if(shot&&++blind>HOLDS){spent=i;off(view)}return}
    blind=0
    view.picture(3);turned=true;view.brush=null;if(view.flesh)view.flesh.aside=null
    view.draw({...o,...L,harbor:lensCast(o.harbor,i,-1),folk:[a],clearFolk:[a],see:[{at:a,r:2.4,color:[.055,.11,.13]}],roll:0,cut:true,viewer:'side',blur:0,kick:0,beta:0,dim:1,crisp:true})
    const [w,h]=view.size;pen.globalCompositeOperation='copy';pen.drawImage(src,0,src.height-h,w,h,0,0,c.width,c.height)
    if(!shot)c.classList?.add('on');shot={c,i};at=t
   }catch(e){broken=true;shot=null;c?.classList?.remove('on');(globalThis.reportError??console.error)(e)}
   finally{if(turned){view.picture(0);view.brush=brush;if(view.flesh)view.flesh.aside=aside;if(broken)try{view.dropSide()}catch{}}cost=cost*.8+(now()-t)*.2}
  }}
}
