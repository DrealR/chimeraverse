// Looking is free. Giving is the same held act friends use. A friend has
// first claim on it. Neither a glance nor an old press is consent to spend.
import {C} from '../clash.mjs'
import {busyIn} from '../run.land.mjs'
import {RATE} from '../past.mjs'
import {choose,give,SMALL} from '../share.mjs'
import {point,square,clear,eyeOf} from './sight.mjs'
import {WALLS,intact,strip} from './walls.mjs'
import {read} from './law.mjs'

export const DWELL=Math.round(.8*RATE),HOLD=RATE/2,SPARK=SMALL/4 // joules from one lit window (friends.mjs)
const REACH=18,rest=Object.freeze({})
const {abs,hypot,ceil}=Math
function beside(r,wall,grid){
  // A planted wind-up can be perfectly still. The hands have already
  // committed to a move, even before the feet or the body follow.
  if(!r||!wall||!point(r.x)||r.out||r.down>0||r.downed?.part>0||r.within>=0||r.asleep||
      r.awake===false||busyIn(r,rest)||r.fist?.next||r.fist?.spear||r.v&&hypot(...r.v)>5)return false
  if(square(r.x,wall.at)>Math.pow(REACH,2)||wall.face[0]*(r.x[0]-wall.at[0])+wall.face[1]*(r.x[2]-wall.at[2])<.7)return false
  return intact(grid,wall)&&clear(grid,eyeOf(r),wall.at)
}
// A hand can lose the particular line even when the mounting is visible.
function lettersVisible(r,w,list,j,grid){
  if(j<0)return false
  return clear(grid,eyeOf(r),strip(w,list.length,j))
}
export const sameLook=(a,b)=>a===b||a&&b&&a.wall===b.wall&&a.id===b.id&&a.by===b.by

// No camera or input changes. The relaxed centre of this over-the-shoulder
// view is just above the fighter's head. Leave a little slack either side.
export function aim(q,tick,grid,r,{VP:v,off,W,H}){
  if(!r||!q.topics.length||!point(off))return null
  let best=1,look=null
  for(let i=0;i<WALLS.length;i++){
    const w=WALLS[i]
    if(!beside(r,w,grid))continue
    const {at,face}=w,x=at[0]+off[0],z=at[2]+off[2]
    if(face[0]*x+face[1]*z>=-1)continue
    const list=read(q,i,tick)
    for(let j=0;j<list.length;j++){
      const id=list[j].id,remains=q.reading?.wall===i&&q.reading.id===id
      if(q.reading?.open!=null&&q.reading.wall===i&&!remains)continue
      const target=strip(w,list.length,j),y=target[1]+off[1]
      const depth=x*v[3]+y*v[7]+z*v[11]
      if(!(depth>.5))continue
      const u=(x*v[0]+y*v[4]+z*v[8])/depth,t=(x*v[1]+y*v[5]+z*v[9])/depth
      const dx=u*(W/H||1),dy=t-.24
      const slack=remains&&q.reading.open!=null?1.55:remains?1.12:1
      const score=hypot(dx/.42,dy/.40)/slack
      if(abs(u)>.82||abs(t)>.89||!(score<best))continue
      if(!clear(grid,eyeOf(r),target)||!clear(grid,off.map(a=>-a),target))continue
      best=score;look={by:r.i,wall:i,id}
    }
  }
  return look
}

function refused(t,p,ctx){
  if(t.spark)return t.spark.by===p.i?'sent':'carried'
  if((t.sheltered||t.lines.some(l=>l.role==='worry'))&&!t.lines.some(l=>l.role==='peace'))return 'quiet'
  if(ctx.hasMate||p.giving>=0||p.joined||p.call)return 'friend'
  if(ctx.shared||p.willing===false)return 'busy'
  if(t.gone-ctx.tick<5*RATE)return 'late'
  if(!(p.charge>=SPARK))return 'empty'
  return null
}
const no=state=>({state,payment:null})

export function attend(q,ctx){
  const {tick,grid,person:p,look}=ctx
  const w=look&&WALLS[look.wall],t=look&&q.topics.find(a=>a.id===look.id)
  const was=q.reading
  const list=t&&read(q,look.wall,tick)
  if(ctx.busy||!t||p?.i!==look.by||!beside(p,w,grid)||
    !lettersVisible(p,w,list,list.indexOf(t),grid))return no(was?{...q,reading:null}:q)
  const down=p.wasAct==='give'
  if(!sameLook(was,look))return no({...q,reading:{...look,since:tick,open:null,down,hold:null,why:null}})
  const open=was.open??(tick-was.since>=DWELL?tick:null)
  const why=refused(t,p,ctx)
  const hold=down&&!why&&was.open!=null?(was.down?was.hold:tick):null
  if(hold!=null&&tick-hold>=HOLD){
    const lamp={id:'Spark City',charge:0,cap:SMALL,x:w.at}
    const g=give(choose(p,'give',lamp),lamp,SPARK)
    if(g.ok&&g.sent===SPARK){
      const arrival=WALLS.map(dest=>tick+ceil(Math.sqrt(square(w.at,dest.at))*RATE/C))
      const spark={by:p.i,wall:look.wall,tick,arrival,sent:g.sent,arrived:g.arrived}
      const topics=q.topics.map(a=>a===t?{...a,spark}:a)
      const reading={...was,open,down,hold:null,why:'sent'}
      // The lamp spends its share as light at once. Both that light and
      // what went astray return home. A gift gives nobody momentum.
      const payment={by:p.i,charge:g.from.charge,sent:g.sent,arrived:g.arrived,back:g.back,home:g.back+g.arrived}
      return {state:{...q,topics,reading},payment}
    }
  }
  if(open===was.open&&down===was.down&&hold===was.hold&&why===was.why)return no(q)
  return no({...q,reading:{...was,open,down,hold,why}})
}
