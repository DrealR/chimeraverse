// A joke is acted out by its own town: whatever the joke names stands in the middle of it, taken at its word, on a pillar, and mostly on its head.
//
//   acted(plan, text) -> the plan of the same town with the statue in it (plan.things). A plan that is no joke comes back as it was.
//   risen(heart, time, on, calm) -> the laughs that go up from it: [{at:[x,y,z], r, c:[r,g,b]}]     on: 0..1
//
// Rule: laughter gives light, and more of it than shouting does. A shout is over in a second. Where somebody has laughed, the light stays on.
// Rule: pure, and the same joke has the same statue on every machine. Nobody real is ever the joke.
import {X,Z,IDS} from './plan.mjs'
import {grown,headlong,literal,seedOf,NAMES} from './homes/things.mjs'
const {PI,sin,cos,round,max,min}=Math,say=v=>round(v*1000)/1000+0
const UPRIGHT=new Set(['almost','twice','certain','smile','pool']) // funny as they stand
export const PILLAR=5,NEAR=30 // blocks of pillar under it, and how many metres off a laugh reaches
export function acted(p,text){
  if(p?.kind!=='joke'||!p.houses?.length)return p
  const name=literal(text)??'smile',g0=grown(name,seedOf(text),{text}),g=UPRIGHT.has(name)?g0:headlong(g0),n=p.chief??0,h=p.houses[n],base=h.base+PILLAR,all=new Map
  for(const [x,y,z,id] of g.cells){const a=h.x+x,b=h.z+z,c=base+y;if(a>2&&b>2&&a<X-3&&b<Z-3&&c<76)all.set(a+X*(b+Z*c),id)}
  // The house it was becomes the pillar. Its big word comes down from the roof to the front of it, where people read.
  const houses=p.houses.map((q,i)=>i===n?{...q,h:PILLAR,r:max(3,min(q.r,5)),form:'dome',paint:IDS.chief,lit:false,shift:Array.from({length:PILLAR+1},()=>[0,0])}:q),at=(x,z)=>[(x-X/2+.5)*2,(z-Z/2+.5)*2],[mx,mz]=at(h.x,h.z)
  const signs=p.signs.filter(s=>!(s.of==='door'&&s.house===n)).map(s=>s.house!==n?s:{...s,heart:[say(mx),say((h.base+1)*2+7),say(mz)],out:(houses[n].r+2)*2,at:[say(mx+s.face[0]*(houses[n].r+2)*2),say((h.base+1)*2+7),say(mz+s.face[1]*(houses[n].r+2)*2)]})
  return {...p,houses,signs,things:[{id:'joke',thing:name,at:[say(mx),(base+1)*2,say(mz)],x:h.x,z:h.z,base:h.base,r:houses[n].r,h:g.h+PILLAR,hole:0,all,face:[0,1],heart:[say(mx+g.heart[0]*2),(base+g.heart[1])*2+1,say(mz+g.heart[2]*2)],post:{id:'joke',text,laugh:true},sign:-1}],
    says:`${p.says??''} In the middle stands ${NAMES[name]}${g===g0?'':', on its head'}.`.trim()}
}
const C=[[1.5,1.05,.35],[1.4,.62,.5],[.55,1.15,1.2],[1.3,1.25,.6]]
export function risen(heart,time,on,calm=false,many=9){
  if(!(on>0))return [];const o=[];for(let k=0;k<many;k++){const u=calm?(k+.5)/many:(time*(.16+.012*(k%4))+k*.381966)%1,a=k*2.39996+(calm?0:time*.35),w=3+5.5*u,hop=calm?0:.55*sin(time*5.5+k),c=C[k%4],q=on*sin(PI*min(1,u*1.08+.04))
    o.push({at:[heart[0]+cos(a)*w,heart[1]-2+u*15+hop,heart[2]+sin(a)*w],r:.55+.75*u,c:c.map(v=>max(0,v*q))})}return o
}
