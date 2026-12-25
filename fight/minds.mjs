import {keep as keep_} from './kept.mjs'
// Five minds that fight. Each one looks at the world, chooses, and moves its hands.
//
//   arena({seed:7,minds:[mind('ra',{side:0,seed:7}),mind('mei',{side:1,seed:7})]})   sits two of them down
//   const think=mind('ra',{side:1,seed:7}); a.step([mine,think(a.s)])                 asks one by hand
//
// Harder means wiser, never faster. All five, at every level, share one pair of eyes and
// one pair of hands: a look is a fifth of a second old (their own body too), an order takes
// a twentieth to reach the fingers, and no two presses come closer than a fifth of a second.
// What practice changes is in minds.tables.mjs: small tables of whole numbers, found by
// fighting, with a tool that is not in this box. Nothing here learns, waits, draws or reads a clock.
//
// Only + - * / and the square root are used, because sine and its friends end in different
// digits on different chips. So the same look gives the same order on every machine.
//
// Rule: everything below. Mass: none, this file has no picture of its own.
import {dice} from './build.mjs'
import {tables} from './minds.tables.mjs'
const {sqrt,max,min,floor,imul}=Math
export const SIGHT=24,HAND=6,BEAT=6,PRESS=24,TICKS=120 // ticks of 1/120 s: eyes, nerve, how often it looks, fastest two presses
const RING=25,EASE=11,CLOSE=40,WIDE=110,ARM=215 // plates that still ring, plates a second that settle, metres
export const moves=Object.freeze(['wait','flick','heave','flurry','guard','slip','beam','well','hurl','step'])
const cost={beam:14e6,well:11e6,hurl:7e6,step:5e6},strokes=['flick','heave','flurry']
const states=['open','striking','guarding','down'],bands=['close','at mid distance','far off']
// What it can notice, in words. One row of odds stands behind each.
const plain=[...[0,1].flatMap(p=>[0,1].flatMap(r=>states.flatMap(s=>bands.map(b=>`they are ${s}, ${b}${r?', armour still ringing':''}${p?', power ready':''}`)))),'I am down','I am down, power ready']
// Light crosses the gap in a tenth of a second, and nobody can answer that. Whoever has been shot at once watches the bar,
// and starts to worry a little before it is full: a bar is all the warning light gives.
const lit='their light is nearly ready',rowsLit=[lit,'power ready, and '+lit,'I am down, and '+lit,'I am down, power ready, and '+lit]
export const rows=Object.freeze([...plain,...rowsLit])
export const genes=Object.freeze(['range','height','orbit','haste','turn','fear','care','tempo','trust','lead','hold','heft'])
// A style is a set of walls that practice may never cross: which moves it has, where it likes to be, how it
// carries itself. Inside the walls, the numbers are found by fighting.
// range, height: m · orbit: how much it circles · haste: m off its mark before it sprints · turn: s before it circles
// the other way · fear: how hard it leaves a well · care: how hard it avoids walls · tempo: s between choices ·
// trust: m/s it expects a blow to come at · lead: s early it guards · hold: s it keeps a guard · heft: m/s of a heavy tip
const common={fear:[0,1.6],care:[0,1.6],trust:[150,520],lead:[-.05,.3],hold:[.12,1.1],heft:[150,240]}
const style=(title,says,own,draws,walls)=>Object.freeze({title,says,moves:Object.freeze(own),draws:Object.freeze(draws),walls:Object.freeze({...common,...walls})})
export const styles=Object.freeze({
  wizard:style('the Wizard','Hangs high and nearly still, and lets all three powers do the walking.',['wait','flick','guard','slip','beam','well','hurl'],{flick:'circle'},{range:[70,130],height:[75,115],orbit:[0,.35],haste:[35,90],turn:[1.5,4],tempo:[.45,1.1]}),
  chai:style('Chai','Stays low and close, moves little, and brings the whole weight of the world down once.',['wait','flick','heave','guard','well'],{flick:'square',heave:'down'},{range:[12,45],height:[8,34],orbit:[0,.45],haste:[40,120],turn:[1.5,4],tempo:[.5,1.2]}),
  mei:style('Mei','Never stops circling. Quick cuts from the side, and she throws the street at you as she passes.',['wait','flick','flurry','guard','slip','hurl','step'],{flick:'left',flurry:'zed'},{range:[35,90],height:[35,80],orbit:[1,2],haste:[4,28],turn:[.5,1.6],tempo:[.3,.8]}),
  ra:style('Ra','Keeps far away and above, waits for the clear line, and answers with light.',['wait','flick','guard','slip','beam'],{flick:'up'},{range:[105,160],height:[115,165],orbit:[.4,1.1],haste:[10,50],turn:[1,3],tempo:[.4,1]}),
  hero:style('the first hero','Goes straight in and stays in. Guards at the last moment, and comes back with three.',['wait','flick','heave','flurry','guard','step'],{flick:'right',heave:'up',flurry:'triangle'},{range:[8,30],height:[40,72],orbit:[.2,.9],haste:[8,50],turn:[.6,2],tempo:[.3,.8]})
})
export const names=Object.freeze(Object.keys(styles)),TOP=tables.wizard.length-1
// The shapes a hand draws, one unit wide, and how long each line is. A quicker line is a harder blow with a longer wind-up.
const h=.8660254,drawn={up:[[0,0],[0,1]],down:[[0,1],[0,0]],right:[[0,0],[1,0]],left:[[1,0],[0,0]],triangle:[[0,0],[.5,.9],[1,0],[0,0]],zed:[[0,1],[1,1],[0,0],[1,0]],square:[[0,0],[1,0],[1,1],[0,1],[0,0]],circle:[[1,0],[h,.5],[.5,h],[0,1],[-.5,h],[-h,.5],[-1,0],[-h,-.5],[-.5,-h],[0,-1],[.5,-h],[h,-.5],[1,0]]}
const wide={circle:2}
export function draw(shape,tip){
  const P=drawn[shape],along=[0];for(let i=1;i<P.length;i++){const x=P[i][0]-P[i-1][0],y=P[i][1]-P[i-1][1];along.push(along[i-1]+sqrt(x*x+y*y))}
  const long=along.at(-1),seconds=13*long/(wide[shape]??1)/tip;return P.map((p,i)=>[p[0],p[1],seconds*along[i]/long])
}
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k),num=v=>typeof v==='number'&&v-v===0,three=v=>Array.isArray(v)&&v.length===3&&num(v[0])&&num(v[1])&&num(v[2])
export function check(name,t){ // a table is refused unless it stays inside its style
  if(!own(styles,name))throw new TypeError('no such mind');const q=styles[name],bad=()=>{throw new RangeError('a table that is not '+q.title)}
  if(!t||!Array.isArray(t.body)||t.body.length!==genes.length||!Array.isArray(t.odds)||t.odds.length!==rows.length)bad()
  Array.from(t.body).forEach((v,i)=>{const [a,b]=q.walls[genes[i]];if(!num(v)||v<a||v>b)bad()})
  for(const r of t.odds)if(!Array.isArray(r)||r.length!==q.moves.length||!Array.from(r).every(v=>Number.isSafeInteger(v)&&v>=0&&v<=1000)||!r.some(v=>v>0))bad()
  return t
}
for(const n of names)for(const t of tables[n])check(n,t)
const nothing=()=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null})
const plates=g=>{let n=0;for(let i=0;i<g.cells.length;i++)if(g.cells[i])n++;return n}
export const SEATS=40
const good=f=>f&&three(f.x)&&three(f.v)&&f.armour?.cells
// Whom a body faces: the arena says in a crowd, and between two there is only the other.
const facing=(s,i)=>{const t=s.f[i]?.target;return Number.isSafeInteger(t)?t:s.f.length===2?1-i:-1}
// One look. Only what the screen shows: bodies, speeds, swings, guards, the two bars, the wells, and walls in the way.
function look(s,i,j){ // i is this mind, j the one it faces
  const see=f=>({x:[f.x[0],f.x[1],f.x[2]],v:[f.v[0],f.v[1],f.v[2]],charge:num(f.charge)?f.charge:0,plates:plates(f.armour),swing:f.act?f.act.live?2:1:0,guard:f.guard>=0,down:f.down>0})
  const me=see(s.f[i]),wells=[];for(const w of s.wells??[])if(wells.length<4&&w.by!==i&&three(w.at))wells.push([...w.at])
  return {tick:s.tick,fight:s.phase==='fight',round:s.round,home:three(s.f[i].home)?s.f[i].home:[i?17:-17,70,0],me,who:j,foe:see(s.f[j]),light:!!s.beams?.some(b=>b.by===j),wells,way:feel(s.grid,me)}
}
// Walls ahead at this speed, and the first way round that is open.
function feel(g,me){
  const v=me.v,l=sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]);if(!g||l<25)return null
  const full=(d,t)=>{const k=l*t;return g.get(floor((me.x[0]+d[0]*k)/g.cell+g.X/2),floor((me.x[1]+d[1]*k)/g.cell),floor((me.x[2]+d[2]*k)/g.cell+g.Z/2))>0},a=[v[0]/l,v[1]/l,v[2]/l]
  if(!(full(a,.12)||full(a,.25)||full(a,.38)||full(a,.5)))return null
  const f=sqrt(a[0]*a[0]+a[2]*a[2])||1,side=[a[2]/f,0,-a[0]/f],lean=(d,k)=>[a[0]*.8+d[0]*k,a[1]*.8+d[1]*k,a[2]*.8+d[2]*k]
  for(const [d,k] of [[side,.6],[side,-.6],[[0,1,0],.6]]){const b=lean(d,k);if(!full(b,.2)&&!full(b,.4))return [d[0]*(k>0?1:-1),d[1],d[2]*(k>0?1:-1)]}
  return [0,1,0]
}
export function mind(name,{side=0,seed=1,wisdom=TOP,table=null}={}){
  if(!own(styles,name))throw new TypeError('no such mind')
  if(!Number.isSafeInteger(side)||side<0||side>=SEATS)throw new RangeError('a side is 0 to '+(SEATS-1));if(!Number.isSafeInteger(seed))throw new RangeError('a seed is a whole number')
  if(!table&&!(Number.isSafeInteger(wisdom)&&wisdom>=0&&wisdom<=TOP))throw new RangeError('wisdom is 0 to '+TOP)
  const q=styles[name],t=check(name,table??tables[name][wisdom]),G=Object.fromEntries(genes.map((g,i)=>[g,t.body[i]])),r=dice((seed^imul(side+1,0x9e3779b1)^imul(names.indexOf(name)+1,0x85ebca6b))>>>0)
  const choice={saw:'',did:'wait',row:-1,move:0,tick:0,count:0},swings=q.moves.map(m=>strokes.includes(m)),price=q.moves.map(m=>cost[m]??0),dearest=max(...price)
  let looks,m
  const wake=()=>{looks=[];m={at:-1,looked:-1,round:-1,who:-1,seen:-1,plates:0,ring:0,state:-1,next:0,free:0,busy:0,up:-1,shut:-1,slip:-1,shines:false,shone:-999,press:null,spent:[],turn:r()<.5?-1:1,turnAt:0,now:null,then:null}}
  wake()
  function choose(left,tick,row,far,eta){
    const odds=t.odds[row]
    const can=odds.map((o,k)=>swings[k]&&far>ARM||price[k]>left?0:o);let sum=0;for(const o of can)sum+=o
    let k=0;if(sum){let x=r()*sum;while(k<can.length-1&&(x-=can[k])>=0)k++}
    const did=q.moves[k],at=tick+HAND;choice.saw=rows[row];choice.did=did;choice.row=row;choice.move=k;choice.tick=tick;choice.count++
    m.next=tick+G.tempo*TICKS*(.6+.8*r())
    if(swings[k]){m.press={at,stroke:draw(q.draws[did],did==='flick'?95:did==='heave'?G.heft:240),power:null};m.free=at+PRESS;m.busy=at+SIGHT+HAND;m.shut=min(m.shut,at)}
    else if(price[k]){m.press={at,stroke:null,power:did};m.free=at+PRESS;m.spent.push([at,price[k]]);if(did==='beam')m.shone=at}
    else if(did==='slip')m.slip=at+54
    else if(did==='guard'&&at>=m.shut){m.up=at+floor(max(0,min(.6,eta-G.lead))*TICKS);m.shut=m.up+floor(G.hold*TICKS);m.free=m.up+PRESS}
  }
  function ponder(v,tick){ // one look becomes a plan for the body, and now and then a choice for the hands
    if(v.who!==m.who)m.shines=false
    if(v.light&&v.tick-m.shone>TICKS)m.shines=true // their own light, not mine coming back
    if(v.round!==m.round||v.who!==m.who){m.round=v.round;m.who=v.who;m.ring=0;m.plates=v.foe.plates;m.seen=v.tick;m.state=-1}
    if(!v.fight){const d=[v.home[0]-v.me.x[0],v.home[1]-8-v.me.x[1],v.home[2]-v.me.x[2]],l=sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]),k=min(1,l/30)/(l||1);m.press=null;m.shut=min(m.shut,tick);m.slip=-1;return {move:[d[0]*k,d[1]*k,d[2]*k],boost:false}}
    m.ring=max(0,m.ring-EASE*(v.tick-m.seen)/TICKS)+max(0,m.plates-v.foe.plates);m.plates=v.foe.plates;m.seen=v.tick
    // Where both will be by the time the hands move, if nobody turns.
    const late=(tick+HAND-v.tick)/TICKS,d=[0,1,2].map(k=>v.foe.x[k]-v.me.x[k]+(v.foe.v[k]-v.me.v[k])*late),far=sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2])||1,n=[d[0]/far,d[1]/far,d[2]/far]
    let left=v.me.charge;m.spent=m.spent.filter(p=>p[0]>v.tick);for(const p of m.spent)left-=p[1] // what the bar shows, less what is already on its way
    const ready=left>=dearest?1:0,state=v.foe.down?3:v.foe.swing?1:v.foe.guard?2:0,bright=m.shines&&!v.foe.down&&v.foe.charge>=cost.beam*.9
    const row=bright?plain.length+(v.me.down?2:0)+ready:v.me.down?48+ready:(((ready*2+(m.ring>RING?1:0))*4)+state)*3+(far<CLOSE?0:far<WIDE?1:2)
    // A blow still winding up needs a moment more, and then it has to cross the gap.
    const was=[0,1,2].map(k=>v.foe.x[k]-v.me.x[k]),gap=sqrt(was[0]*was[0]+was[1]*was[1]+was[2]*was[2]),eta=state===1?(v.foe.swing===1?.12:0)+gap/G.trust-late:0
    const news=bright?8:v.me.down?9:state,turned=news!==m.state;m.state=news
    if(tick>=m.free&&tick>=m.busy&&!v.me.swing&&(turned||tick>=m.next))choose(left,tick,row,far,eta)
    if(tick>=m.turnAt){m.turnAt=tick+G.turn*TICKS*(.6+.8*r());if(r()<.5)m.turn=-m.turn}
    const f=sqrt(n[0]*n[0]+n[2]*n[2])||1,a=[n[2]/f*m.turn,0,-n[0]/f*m.turn],slip=tick+HAND<m.slip,off=far-G.range,pull=slip?-.6:max(-1.2,min(1.2,off/25)),go=slip?1.2:G.orbit
    const w=[a[0]*go+n[0]*pull,n[1]*pull*.5+max(-.9,min(.9,(G.height-v.me.x[1])*.035)),a[2]*go+n[2]*pull];let run=slip||off>G.haste||-off>G.haste
    for(const p of v.wells){const u=[p[0]-v.me.x[0],p[1]-v.me.x[1],p[2]-v.me.x[2]],l=sqrt(u[0]*u[0]+u[1]*u[1]+u[2]*u[2])||1;if(l<70){for(let k=0;k<3;k++)w[k]-=u[k]/l*G.fear;if(l<50&&G.fear>.5)run=true}}
    if(v.way)for(let k=0;k<3;k++)w[k]+=v.way[k]*G.care
    const l=sqrt(w[0]*w[0]+w[1]*w[1]+w[2]*w[2]);return {move:l>1?[w[0]/l,w[1]/l,w[2]/l]:w,boost:run}
  }
  function think(s,seat=side){ // the arena passes the seat; by hand, it is the side it was made for
    const tick=s?.tick,out=nothing();if(!s||!Number.isSafeInteger(tick)||!Array.isArray(s.f)||!good(s.f[seat]))return out
    const other=facing(s,seat);if(!good(s.f[other]))return out
    if(tick<m.at)wake() // another fight began
    m.at=tick
    if(m.looked<0||tick-m.looked>=BEAT){
      m.looked=tick;looks.push(look(s,seat,other));while(looks.length>1&&looks[1].tick<=tick-SIGHT)looks.shift()
      if(looks[0].tick<=tick-SIGHT){m.now=m.then&&m.then.at<=tick?m.then:m.now;m.then={at:tick+HAND,...ponder(looks[0],tick)}}
    }
    if(m.then&&m.then.at<=tick){m.now=m.then;m.then=null}
    if(m.now){out.move=[...m.now.move];out.boost=m.now.boost}
    out.guard=tick>=m.up&&tick<m.shut&&m.up>=0
    if(m.press&&m.press.at<=tick){out.stroke=m.press.stroke;out.power=m.press.power;m.press=null}
    return out
  }
  think.who=name;think.choice=choice;return  keep_(think,()=>({set:[name,side,seed,wisdom,table,looks,m],held:[q,t,G,r,choice,swings,price,dearest]}),v_=>{[name,side,seed,wisdom,table,looks,m]=v_})
}
