// Chimera's own controller. It presses the same buttons you do, sees the fight a little late like a person, and writes down what breaks.
export const LATE=.24,HANDS=3.5,TAP=.09 // * seconds behind the picture, presses a second, and how long a press lasts
const COST={beam:14e6,well:11e6,hurl:7e6,step:5e6},BUTTON={strike:0,hurl:1,grab:2,beam:3,down:4,up:5,guard:6,boost:7,step:10,well:11}
const {min,max,hypot,sin,cos}=Math,flat=(a,b)=>[b.x[0]-a.x[0],b.x[2]-a.x[2]]
export const stick=([dx,dz],yaw)=>[cos(yaw)*dx+sin(yaw)*dz,sin(yaw)*dx-cos(yaw)*dz]
export const fresh=()=>Object.freeze({seen:Object.freeze([]),free:0,round:1,guard:0})
// view: {now,me,you}. dice() gives 0..1. Out: which way, what is held, what is pressed.
export function decide({now,me,you},mem,dice){
  const seen=[...mem.seen,{t:now,you}],k=seen.findLastIndex(s=>s.t<=now-LATE),kept=k>0?seen.slice(k):seen,then=kept[0].t<=now-LATE?kept[0].you:null,rest=(press,want)=>({mem:Object.freeze({...mem,seen:Object.freeze(kept),...want.mem}),want:{go:want.go,held:want.held,press}})
  if(!then||me.out||me.down>0||then.out)return rest(null,{go:[0,0],held:{},mem:{}})
  const [dx,dz]=flat(me,then),far=hypot(dx,dz)||1,u=[dx/far,dz/far],side=mem.round,gap=hypot(far,me.x[1]-then.x[1]),danger=!!then.act&&gap<12||!!then.seam
  // Close in, circle, and give a tired body some room.
  const tired=me.charge<8e6,come=tired?-.5:far>30?1:far>7?.7:far<4?-.35:0,go=[u[0]*come-u[1]*side*.55,u[1]*come+u[0]*side*.55],l=max(1,hypot(...go)),guard=danger&&dice()<.9?now+.35:mem.guard
  const held={guard:now<guard&&!me.hold,boost:far>45&&!tired},able=p=>me.charge>=COST[p]*1.15;let press=null
  if(now>=mem.free&&!held.guard&&!(then.down>0)){const d=dice()
    if(me.hold)press='grab';else if(me.heldBy.length)press='strike';else if(gap<9)press=d<.72?'strike':d<.9?'grab':able('step')?'step':'strike'
    else if(gap<70)press=d<.4&&able('beam')?'beam':d<.75&&able('hurl')?'hurl':d>.95&&able('well')?'well':null}
  return rest(press,{go:[go[0]/l,go[1]/l],held,mem:{guard,...(press?{free:now+1/HANDS+dice()*.35,round:dice()<.2?-side:side}:{})}})}
// The wish as a controller the page can read, the way a browser would hand over a real one.
export function pad({go,held,press},yaw,index,taps={}){const [sx,sy]=stick(go,yaw),on=new Set([...Object.keys(held).filter(k=>held[k]),...(press?[press]:[]),...Object.keys(taps)].map(k=>BUTTON[k]))
  return {id:'Chimera (its own controller)',index,connected:true,mapping:'standard',timestamp:0,axes:[max(-1,min(1,sx)),max(-1,min(1,-sy)),0,0],buttons:Array.from({length:17},(_,i)=>({pressed:on.has(i),touched:on.has(i),value:on.has(i)?1:0}))}}
// What went wrong, each thing once.
export function watch(m,two,t){const had=m??{},next={...had},notes=[];two.forEach((f,i)=>{const bad=![...f.x,...f.v].every(Number.isFinite)?'lost its place':f.x[1]<-3?'under the ground':hypot(f.x[0]-(m?.home?.[0]??f.x[0]),f.x[2]-(m?.home?.[1]??f.x[2]))>600?'left the city':null
    if(!next.home&&!bad)next.home=[f.x[0],f.x[2]];if(bad&&!had[i+bad]){next[i+bad]=true;notes.push({t,who:i,what:bad})}});return {m:next,notes}}
