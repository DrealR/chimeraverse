// Chai · different answers to the same opening. A pilot reads only the
// present exchange and what this fighter has already lived through.
// Nothing on this page changes a verdict, a name, a held button or a hit.
import {walking,track,footRecord} from './feet.mjs'
import {guided} from '../../join-field/hands.mjs'
import {movementRevision} from './steps.mjs'
const {min,max,hypot,abs,sign,sin,cos}=Math
// Call, turn response, climb rate, tendency to pass on the right (+),
// preferred distance, preferred answer. Numbers are tendencies, not damage.
const habits=[
 ['Wait for the turn',.83,.79,-.38,36,'counter'],
 ['Follow the throw',.82,.52,.07,43,'throw'],
 ['Read the room',1,.84,.17,17,'study'],
 ['Cut the corner',.89,.28,-.24,22,'drive'],
 ['Heavy jet',.71,.69,.08,21,'catch'],
 ['Split jet',1,.71,-.42,39,'pass'],
 ['Anchor',.51,.38,0,18,'brace'],
 ['Long glide',.68,.32,.58,34,'pass'],
 ['Skip a roof',.92,.82,.36,9,'edge'],
 ['Vault',.84,.96,-.46,14,'wheel'],
 ['Wall runner',.98,.37,.64,11,'pass'],
 ['Stair of hands',.49,.82,-.14,12,'catch'],
 ['Hold the line',.61,.62,.014,24,'shield'],
 ['Turn inside',1,.94,.83,13,'circle'],
 ['Look down',.57,.39,-.12,52,'perch'],
 ['Cast wide',.84,.64,.29,31,'throw'],
 ['Reach down',.52,.42,-.07,14,'catch'],
 ['Pressure hop',.72,.88,-.31,39,'brace'],
 ['Rake the wave',.46,.63,-.89,28,'dive'],
 ['Hook swing',.73,.78,.69,16,'wheel'],
 ['Glass slide',.96,.34,-.61,23,'counter'],
 ['Roll',.63,.45,.51,10,'drive'],
 ['Claw climb',.81,.98,-.23,8,'climb'],
 ['Wait for a word',.94,.45,.21,38,'counter'],
 ['Wrestle',.58,.59,-.05,5,'catch'],
 ['Sprint through',.76,.36,.018,9,'drive'],
 ['Surface',.67,.44,-.27,34,'throw'],
 ['Find a ledge',.97,.75,.43,48,'perch'],
 ['Cloud leap',.55,1,.12,15,'leap'],
 ['Turn at dusk',.92,.84,-.74,14,'circle']
]
export const TRAITS=Object.freeze(habits.map(([name,turn,climb,bend,gap,answer])=>Object.freeze({name,turn,climb,bend,gap,answer})))
export const recollect=()=>({miss:0,saved:0,landed:0,hit:0,last:-10,threat:-1,lastBlow:-10,lesson:'opening',guarded:-1,confidence:0,side:1,atoms:1,...footRecord()})
export function learn(rows,e,time){
 if(!Number.isFinite(time)||!e)return
 const a=rows[e.by],b=rows[e.to]
 if(a&&e.type==='miss'){
   a.miss=min(99,a.miss+1);a.confidence=max(-4,a.confidence-1)
   if(a.miss%2===0){a.side*=-1;a.lesson='change side';a.last=time}
 }else if(a&&b&&a!==b&&['hit','burn','fling','drive','spring','grab'].includes(e.type)){
   if(time-a.lastBlow>.27){
     a.landed++;a.confidence=min(4,a.confidence+1);a.lastBlow=time
     if(a.confidence>=2)a.lesson='press'
   }
   if(time-b.last>.36||e.by!==b.threat){
     b.hit++;b.last=time;b.threat=e.by
     b.confidence=max(-4,b.confidence-1)
     if(b.hit>=2){b.lesson='watch the return';b.side*=-1}
   }
 }else if(a&&e.type==='guard'){a.guarded=time}
}
const vector=(x,y,z,limit=1)=>{const m=hypot(x,y,z);return m>1e-7?[x*limit/m,y*limit/m,z*limit/m]:[0,0,0]}
const free=(f)=>f&&!f.out&&f.down<=0&&!f.hold&&!f.heldBy.length&&!f.step&&!f.draw&&!f.act?.live&&!f.seam&&!(f.within>=0)
export function approach(s,f,o,u,p,m,walk,low){
 if(!free(f)||s.phase!=='fight'||s.aloft||!o||o.out||o.side===f.side||!u?.move||u.liftout||u.stays||u.throw||u.pull||u.push||u.act||u.power||u.grab)return u
 const [x,y,z]=o.x.map((v,i)=>v-f.x[i]),flat=hypot(x,z),gap=hypot(flat,y)
 const [a,b,c]=u.move,l=min(1,hypot(a,b,c))
 if(gap<1||l<.025||flat<.22||gap>600)return u
 const time=s.time,near=gap<14,alert=o.act&&o.act.at===f.i
 const mood=m.confidence*.04,drive=p.answer,pass=drive==='pass'||drive==='circle',watches=drive==='counter'||drive==='brace'||drive==='shield'
 const guard=m.hit>=2&&m.threat===o.i&&time-m.last<4&&gap<24&&alert&&f.guardWait<=0
 // An opponent can punish this. Waiting costs the first strike.
 if(guard&&!u.stroke&&!f.act&&time-m.guarded>.68&&drive!=='circle')return {...u,guard:true,boost:false}
 if(u.guard||f.act||near&&u.stroke)return u
 const n=1/flat,head=x*n,yaw=z*n,aim=a*head+c*yaw
 const fold=min(1,max(0,(gap-5)/max(22,p.gap)))
 let sweep=p.bend*m.side*fold*(.55-mood)*Math.min(1,64/gap)
 let rise=b,close=gap>42&&time>1?max(.72,aim):low&&gap>16?max(.6,aim):aim
 if(gap>50&&!walk&&abs(y)>flat*.44){
   rise=(low?1:.82)*y/gap
   close*=max(.2,flat/gap)
 }
 if((drive==='perch'||drive==='throw')&&gap<40){
   if(gap>18&&gap<p.gap*1.5){close-=.34*(1-gap/(p.gap*1.5));rise+=.24*sign(y+9)}
 }else if(pass){
   sweep*=1.18
   if(drive==='circle')rise+=.38*sign(y+6)*fold
 }else if(drive==='dive'){
   rise=gap>55?max(rise,.49):min(rise,-.23)
 }else if(drive==='leap'){rise+=gap>65?.62:-.19}
 else if(watches&&gap<p.gap&&time-m.lastBlow>.4)close-=.18
 else if(drive==='drive'||drive==='catch')close+=.14*fold
 const angle=(a*yaw-c*head)*(gap<40?.65:.24)+sweep
 const newX=head*close+yaw*angle,newZ=yaw*close-head*angle
 if(low&&!walk&&y< -2)rise=min(rise,-min(.97,(-y+7)/max(flat,6)))
 if(walk){
   const reach=min(34,flat*.6)
   rise=m.mode==='climb'||m.approach>20&&m.ground&&y>7&&flat>reach?.45:0
   if(y< -3)rise=-.2
   const [dx,,dz]=vector(newX,0,newZ,flat>9?1:l)
   return {...u,move:[dx,rise,dz],boost:flat>min(12,p.gap*.66)||u.boost}
 }
 const height=(low||y< -10?1:.68+.32*p.climb)*rise
 // A pass has a long entry and a brief coast. A sprint commits until
 // the target turns. A lookout brakes before entering grabbing range.
 const stop=gap<24&&drive==='perch'&&gap<p.gap||watches&&alert&&gap<19
 const push=gap>40||low&&gap>12||drive==='pass'&&gap>46||drive==='dive'&&gap>28&&y< -12||drive==='drive'&&gap>19
 const ease=gap<20?.68:1
 const mix=walk||low?1:gap<40?.31:gap>75?.68:.42
 const v=vector(newX,height,newZ,(push?1:l)*(stop?.77:1))
 return {...u,move:vector(a*(1-mix)+v[0]*mix,b*(1-mix)+v[1]*mix,c*(1-mix)+v[2]*mix,push?1:l*ease),boost:stop?false:push||u.boost}
}
export function school(revision){
 movementRevision(revision)
 if(!revision)return null
 const rows=TRAITS.map(recollect)
 const walker=i=>walking(i,revision,rows[i]?.atoms)
 function prepare(s,inputs,who,grow){
   if(s.aloft||s.phase!=='fight')return
   for(const f of s.f){
     const i=f.i,m=rows[i],u=inputs[i]
     m.atoms=min(12,1+(grow.who[i]?.steps??0))
     m.automatic=!guided(who,i)
     if(!m.automatic||!u?.move||revision<2||!free(f))continue
     const o=s.f[u.target??f.target]
     if(!o||o.out||o.side===f.side)continue
     const walk=walker(i),low=walker(o.i)
     if(!walk&&f.x[1]<0)continue
     inputs[i]=approach(s,f,o,u,TRAITS[i],m,walk,low)
   }
 }
 function feet(s,f,o,u,dt,say){
   if(!walker(f.i)||s.aloft||s.phase!=='fight')return false
   // The joint, a beam or a carrier may move us, but the unearned
   // flight controller may not steer the body through that contact.
   if(f.heldBy.length||f.seam||f.within>=0){
     release(f)
     if(!(f.within>=0))f.p[1]-=f.mass*14*dt
     return true
   }
   return track(s,f,o,u,dt,rows[f.i],say)
 }
 function release(f){
   if(!walker(f.i))return
   const m=rows[f.i]
   m.wall=0;m.brace=0;m.ground=false;f.motion=f.heldBy.length?'carried':f.within>=0?'aboard':f.down>0?'tumble':null
   if(f.down>0||f.heldBy.length||f.v[1]>41)m.thrown=true
   m.land=-10;m.pushed=-10;m.approach=0
   f.onFoot=f.afoot=f.gliding=false
 }
 function flight(s,f,want,pull){
   if(s.aloft||s.phase!=='fight'){
     if(f.motion)f.motion=null
     return null
   }
   if(walker(f.i))return null
   if(revision<2||f.down>0||f.act?.live||f.step||f.draw||f.seam||f.heldBy.length){
     if(f.motion)f.motion=null
     return null
   }
   const p=TRAITS[f.i]
   // Turn rate and vertical authority belong to the body, including a human pilot.
   // Never add speed. Momentum and the bill for changing it stay in arena.fly.
   f.motion=p.answer
   return {pull:pull*(.82+.18*p.turn),want:[want[0],want[1]*(want[1]>0?.67+.33*p.climb:1),want[2]]}
 }
 return {rows,walker,prepare,feet,release,flight,watch:(e,t)=>{if(revision>=2)learn(rows,e,t)}}
}
