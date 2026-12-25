// Where you stand when a town is new: in the street, on your own feet, with the word it is all about in front of you.
//
//   sun: [x,z], where the light comes from. An empty place is seen with the light behind you.
//   arrive(plan, grid, {stand, to}) -> {at:[you, the other one], look:[x,y,z], yaw, tilt}
//
// Rule: the place is found on the town that stands, not on the drawing of it. There is floor under you, air round you, room behind you for the picture, and nothing between you and the sign.
// Rule: pure. The same town gives the same place everywhere.
import {outOf} from './gaze.mjs'
const {hypot,atan2,sin,cos,min,max,round,floor,abs,PI}=Math,CELL=2
const turn=a=>a-2*PI*round(a/(2*PI))
export const NEAR=16,BEST=27,FAR=54 // metres to the word: never nearer, liked best, never further
export function arrive(p,g,{stand=1.5,to=p.chief,sun=null}={}){
  const {X,Y,Z}=g,cell=(x,y,z)=>[floor(x/CELL+X/2),floor(y/CELL),floor(z/CELL+Z/2)],full=(x,y,z)=>{const [a,b,c]=cell(x,y,z);return a>=0&&b>=0&&c>=0&&a<X&&b<Y&&c<Z&&g.cells[a+X*(c+Z*b)]>0}
  const free=(a,b,short=0)=>{const d=b.map((v,k)=>v-a[k]),l=hypot(...d);for(let t=.6;t<l-short;t+=.7)if(full(a[0]+d[0]*t/l,a[1]+d[1]*t/l,a[2]+d[2]*t/l))return false;return true}
  const home=p.kind==='home' // the words of a thing come out only for somebody who is near
  // Every place in the street where somebody can stand.
  const spots=[],seen=new Set;for(const s of p.streets)s.pts.forEach(([x,z],i)=>{const a=round(x),c=round(z),key=a+X*c;if(seen.has(key)||a<2||c<2||a>X-3||c>Z-3)return;seen.add(key)
    let h=(s.hs?.[i]??0)+2;while(h>=0&&!g.cells[a+X*(c+Z*h)])h--;if(h<0)return;for(let y=h+1;y<h+4;y++)for(const [u,v] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])if(g.cells[a+u+X*(c+v+Z*y)])return
    spots.push({at:[(a+.5-X/2)*CELL,(h+1)*CELL+stand,(c+.5-Z/2)*CELL],i})})
  const words=p.signs.filter(s=>s.of!=='door'),chief=words.find(s=>s.house===to)??null,heart=[(p.box[0]+p.box[2])/2,0,(p.box[1]+p.box[3])/2].map((v,k)=>k===1?6:(v-X/2)*CELL);let look=chief?[chief.at[0],chief.at[1]+chief.size*.5*chief.rows.length,chief.at[2]]:p.pool?[(p.pool.x-X/2)*CELL,2,(p.pool.z-Z/2)*CELL]:heart
  let best=null;const bare=home&&!chief&&sun
  for(const q of spots){
    // The words of a thing come out on the side where you stand.
    if(chief?.heart){const a=q.at[0]-chief.heart[0],b=q.at[2]-chief.heart[2],m=max(1e-6,hypot(a,b));const o=outOf(chief,a/m,b/m);look=[chief.heart[0]+a/m*o,look[1],chief.heart[2]+b/m*o]}
    const d=[look[0]-q.at[0],look[1]-q.at[1],look[2]-q.at[2]],l=hypot(d[0],d[2]);if(l<(home?9:NEAR)||l>FAR)continue
    const n=[d[0]/l,d[2]/l],eye=[q.at[0],q.at[1]+1.2,q.at[2]];let score=home?-abs(l-14)*.3-(bare?4*(n[0]*sun[0]+n[1]*sun[1]):0):-abs(l-BEST)*.09;if(chief)score+=2.2*(-(n[0]*chief.face[0]+n[1]*chief.face[1]))
    if(!free(eye,look,3.5))score-=5
    const back=[q.at[0]-n[0]*9,q.at[1]+3,q.at[2]-n[1]*9];if(!free(eye,back))score-=3 // the picture is taken from behind you
    let read=0;for(const s of words){if(s===chief)continue;const u=[s.at[0]-q.at[0],s.at[2]-q.at[2]],m=hypot(...u);if(m<6||m>70||(u[0]*n[0]+u[1]*n[1])/m<.72)continue;if(-(u[0]*s.face[0]+u[1]*s.face[1])/m<.25)continue;if(free(eye,[s.at[0],s.at[1]+s.size*.5,s.at[2]],3))read+=s.lamp>=0?.12:.4}
    score+=min(3,read);if(!best||score>best.score+1e-9)best={...q,score,n,l,look}}
  if(best)look=best.look
  if(!best){const q=spots[0]??{at:[heart[0],2+stand,heart[2]+20]};const d=[look[0]-q.at[0],look[2]-q.at[2]],l=max(1e-6,hypot(...d));best={...q,n:[d[0]/l,d[1]/l],l}}
  // The other one stands a few steps off to one side, where you see them at once and they hide no word. Best by a house of somebody who sees it another way.
  const me=best.at,want=p.corner?.at??null;let other=null
  for(const q of spots){const u=[q.at[0]-me[0],q.at[2]-me[2]],m=hypot(...u);if(m<9||m>30)continue;const off=abs(turn(atan2(u[1],u[0])-atan2(best.n[1],best.n[0])));if(off<.2||off>.62)continue
    if(!free([me[0],me[1]+1.2,me[2]],[q.at[0],q.at[1]+1,q.at[2]]))continue;const s=-abs(m-15)*.1-abs(off-.36)*3-(want?hypot(q.at[0]-want[0],q.at[2]-want[2])*.02:0);if(!other||s>other.s)other={at:q.at,s}}
  if(!other)for(const q of spots){const m=hypot(q.at[0]-me[0],q.at[2]-me[2]);if(m<7)continue;const off=abs(turn(atan2(q.at[2]-me[2],q.at[0]-me[0])-atan2(best.n[1],best.n[0]))),s=-abs(m-13)-(m<34&&off>1.9?60:off<.25&&m<best.l+6?30:0);if(!other||s>other.s)other={at:q.at,s}}
  const d=[look[0]-me[0],look[1]-me[1],look[2]-me[2]]
  // Whoever else came along finds a place in the street too, and nobody is put down on the water.
  const all=[[...me],[...(other?.at??[me[0]+best.n[0]*10,me[1],me[2]+best.n[1]*10])]],round_=[...spots].sort((a,b)=>hypot(a.at[0]-all[1][0],a.at[2]-all[1][2])-hypot(b.at[0]-all[1][0],b.at[2]-all[1][2])||a.i-b.i);for(const q of round_){if(all.length>7)break;if(all.every(a=>hypot(a[0]-q.at[0],a[2]-q.at[2])>6))all.push([...q.at])}
  return {at:all,look,yaw:atan2(d[0],-d[2]),tilt:max(-.2,min(.12,atan2(d[1],hypot(d[0],d[2]))*.7))}
}
