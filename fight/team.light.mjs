// The team beam: you pour, and the two who are you pour with you. The law was there before (more.mjs): each puts in their own light, counted.
// This is how it looks. Each has a beam out of their own hands. It runs into yours, and from there their light winds round it to the end.
import {drawPour} from './pour.light.mjs'
const {min,max,cos,sin,hypot,PI}=Math,add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>add(a,b,-1),len=v=>hypot(...v),clip=v=>max(0,min(1,v))
// meets: m before you where the three are one. out: how far out they wind, m, and never past the 3.4 m at which a beam hits. turn: rad for each metre. runs: rad for each second.
export const TEAM=Object.freeze({meets:15,out:2.9,turn:.17,runs:8,long:95,parts:30,each:.28,flow:.24})
// Where the light of one of them is, s metres after the meeting place: m to the side and m up. The two are always across from each other.
export function strand(n,s,time=0){const r=TEAM.out*(1-Math.exp(-max(0,s)/9)),a=n*PI+s*TEAM.turn-time*TEAM.runs;return [cos(a)*r,sin(a)*r]}
export const meeting=(from,dir,far)=>add(from,dir,min(TEAM.meets,max(1,far)*.5))
export function drawTeam(pen,{from,hand,dir,far=TEAM.long,n=0,style,hue,eye=[0,0,0],time=0,age=1,calm=false,k=1}){
  if(!(k>.02))return;const M=meeting(from,dir,far),to=sub(M,hand),L=len(to);if(!(L>.5))return
  // Your beam lights the street for all three. Theirs only shine themselves, or the whole ground turns the colour of the light.
  const own=Object.create(pen);own.lamp=()=>{};if(pen.light)own.light=q=>pen.light({...q,k:q.k*.8})
  drawPour(own,{from:hand,dir:to.map(v=>v/L),far:L,flow:TEAM.flow,style,hue,eye,time:time+n*.37,age,calm,over:(1-k)*.22,stop:true})
  const h=hypot(dir[0],dir[2])||1,side=[dir[2]/h,0,-dir[0]/h],up=[side[1]*dir[2]-side[2]*dir[1],side[2]*dir[0]-side[0]*dir[2],side[0]*dir[1]-side[1]*dir[0]],over=up[1]<0?up.map(v=>-v):up
  const end=min(TEAM.long,far-len(sub(M,from)));if(end<2)return;let was=null
  for(let i=0;i<=TEAM.parts;i++){const s=end*Math.pow((i/TEAM.parts),1.3),[x,y]=strand(n,s,calm?0:time),p=add(add(add(M,dir,s),side,x),over,y);if(was){const d=len(sub(p,eye)),l=k*(1-.55*clip(s/end));pen.glow(was,p,max(.2,.0022*d),7,...hue.map(v=>v*2.1*l+.35*l));pen.glow(was,p,max(.62,.006*d),0,...hue.map(v=>v*.28*l))}was=p}
}
