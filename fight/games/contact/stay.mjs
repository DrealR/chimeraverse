// Whoever is in a meeting stays in it: a run of blows, then the other's run, then the one that sends, and after them.
// For machines only: a person's hands stay their own.
import {TRADE,mates,chases,lot} from './law.mjs'
const {hypot,min,max}=Math
const unit=v=>{const l=hypot(...v);return l>1e-6?v.map(x=>x/l):[0,1,0]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
/** Six ways to swing, drawn like a hand would draw them, and three that end a run: down into the ground, up, across. */
export const swings=Object.freeze([[[0,0,0],[1.1,0,.1]],[[1.1,0,0],[0,0,.1]],[[0,1.2,0],[0,0,.11]],[[0,0,0],[.95,.8,.1]],[[0,0,0],[0,1.2,.1]],[[.95,.8,0],[0,0,.11]]])
export const last=Object.freeze([[[0,1.4,0],[0,0,.09]],[[0,0,0],[0,1.4,.09]],[[0,0,0],[1.4,0,.09]]])
/** Whose run it is at blow n: the one who came in begins, runs are two or three long. */
export function mine(i,m){let n=m.n,k=0,own=true;while(k<9){const run=2+lot(m.first,i+m.to,m.born+k)%2;if(n<run)break;n-=run;k++;own=!own}return own===(m.first===i)}
export function plan(f,m,high=0){
  const q=lot(f.i,m.to,m.born+m.n*5),ends=m.n+1>=m.of,own=mine(f.i,m),k=m.rally>1?0:lot(m.first,f.i+m.to,m.born+7)%3
  return {swing:own,guard:!own&&q%5===0,shape:ends?last[high<-1?1:k===0&&high<9?2:k]:swings[(q+m.n)%6],side:lot(m.first,f.i+m.to,m.born)&1?1:-1,tilt:(m.n%3-1)*.7}}
/** Under water nobody sees a fight: the two go up together while they trade, this many metres a second. */
export const RISE=46
export function stay(s,u,who=-1,{CRUISE=58,BOOST=300,girth=()=>TRADE.gap}={}){
  let n=0
  for(const f of s.f){const m=f.meet;if(f.i===who||who?.has?.(f.i)||f.out||!m||!u[f.i])continue;const o=s.f[m.to];if(!o||o.out||f.hold||f.heldBy.length||o.heldBy.length||f.within>=0||o.within>=0)continue
    const on=mates(f,o,s.time),after=!on&&chases(f,o,s.time),flees=!on&&!after&&chases(o,f,s.time)&&f.down<=0;if(!on&&!after&&!flees)continue
    const d=o.x.map((x,k)=>x-f.x[k]),l=hypot(...d),to=unit(d),ready=!f.act&&f.down<=0&&f.wait<=0
    if(flees){if(l<26&&lot(f.i,o.i,m.born)%5<2){const w=u[f.i],go=w.boost||hypot(...w.move)>.36?w.move:to.map(x=>-x*.5);u[f.i]={...w,move:go,guard:true,stroke:null,power:null,grab:undefined}}continue} // two in five turn round in time, and the chase ends on their guard
    if(l>(after?230:TRADE.far))continue
    if(after){const want=o.v.map((x,k)=>x+to[k]*min(270,40+l*4));u[f.i]={...u[f.i],stays:true,move:want.map(x=>x/BOOST),boost:true,target:o.i,power:l>40&&ready&&lot(f.i,o.i,m.born+3)%3===0?'beam':null,grab:undefined,gather:false,guard:false,stroke:ready?plan(f,{...m,n:0,of:1,rally:m.rally+1},f.x[1]).shape:null};n++;continue}
    const q=plan(f,m,f.x[1]),gap=(girth(f.i)+girth(o.i))*.5,round=unit(cross([q.tilt,1,q.tilt*.5],to)),late=s.time-m.at>.55
    const want=o.v.map((x,k)=>x+to[k]*(l-gap)*5+round[k]*q.side*22+(k===1&&f.x[1]<-1?RISE:0)),v=hypot(...want),least=CRUISE*.36,fast=v>CRUISE,slow=v<least?least/max(v,1e-6):1,swing=q.swing||late
    u[f.i]={...u[f.i],stays:true,move:v<1e-6?round.map(x=>x*.36):want.map(x=>x*slow/(fast?BOOST:CRUISE)),boost:fast,target:o.i,power:null,grab:undefined,gather:false,guard:!swing&&q.guard,stroke:swing&&ready?q.shape:null};n++}
  return n}
