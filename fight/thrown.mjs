// What a clash of beams throws about: when it opens, when it is about to go, and when it lands on whoever lost.
// Rule: what is thrown goes the way the light goes, out along the sheet (sheet.mjs), so it is part of one shape. Mass: how long each piece lives.
// Reading: loose lines flying every way look like string. A few thick ones that share a direction look like force.
import {flower,way as along} from './sheet.mjs'
const {hypot,sqrt,cos,sin,min,abs}=Math
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=hypot(...a);return l>1e-9?a.map(v=>v/l):[0,1,0]}
// met: the meetings as the law shows them. Gives back which one an event is about.
export const which=(met,at)=>met.reduce((b,q)=>{const d=hypot(...q.at.map((v,i)=>v-at[i]));return d<(b?.d??30)?{q,d}:b},null)?.q??null
export function rays(q,n,r){ // n directions out along the sheet of this meeting, or all round if there is none
  const f=q&&flower(q,{after:0});if(!f)return Array.from({length:n},()=>{const y=2*r()-1,a=r()*6.283,k=sqrt(1-y*y);return [cos(a)*k,y,sin(a)*k]})
  const z=f.axis,x=unit(cross(z,abs(z[1])<.9?[0,1,0]:[1,0,0])),y=cross(z,x),k=sqrt(Math.max(0,1-Math.pow(f.lean,2)))
  return Array.from({length:n},(_,i)=>{const a=(i+r())/n*6.283;return z.map((v,j)=>v*f.lean+(x[j]*cos(a)+y[j]*sin(a))*k)})
}
// out: {flash(at,power,colour,life), spark(at,way,life,wide,colour,drag,fall), puff(at,way,size,grow,life,colour,thick)}. Gives back how hard it knocks the picture.
export function thrown(e,{met=[],tint,body=()=>null,r=Math.random,out,few=1}){
  const at=e.at;if(!at||!at.every(Number.isFinite)||typeof e.type!=='string'||!e.type.startsWith('seam-'))return null
  const q=which(met,at),one=tint(e.by),two=tint(e.to??e.by),lines=(n,from,fast,life,wide)=>{for(const [i,d] of rays(q,Math.round(n*few),r).entries())out.spark(from.map((v,j)=>v+d[j]*2),d.map(v=>v*fast*(.6+.8*r())),life*(.6+.8*r()),wide,(i%2?one:two).map(v=>v*(1.6+1.6*r())),1.6,3)}
  if(e.type==='seam-open'){out.flash(at,1500,[2.2,2.1,2],.45);lines(22,at,75,.35,.16);return {kick:.55,shake:.7}}
  if(e.type==='seam-warning'){lines(8,at,60,.25,.10);return {kick:0,shake:.4}}
  if(e.type==='seam-reached'||e.type==='seam-burst'){
    const hit=(e.to>=0?body(e.to):null)??at;out.flash(hit,3400,[2.6,2.1,1.7],.6);lines(40,hit,95,.55,.20)
    for(const d of rays(q,Math.round(16*few),r))out.puff(hit,d.map(v=>v*30*(.5+r())),3,15,1.9,[.9,.88,.86],.38);return {kick:1,shake:1.2}}
  if(e.type==='seam-away'){out.flash(at,2600,[2,2.1,2.3],1.1);for(let i=0;i<34*few;i++)out.spark(at.map((v,j)=>v+(j===1?0:(r()-.5)*4)),[(r()-.5)*14,50+90*r(),(r()-.5)*14],.7+r(),.16,[1.6+r(),1.8+r(),2.2],.4,-6);return {kick:.5,shake:0}}
  return null
}
