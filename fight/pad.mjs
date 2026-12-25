// One controller, read once a frame. It never waits for a key or a finger to go
// first. The press that opened the door stays the door's until you let go.
//
// Law: the controller that changed last is the one in your hands. A seat that is empty,
// asleep or stuck never hides it, and each one keeps its own memory until it is unplugged.
// Law: there is one layout (padmap.mjs). What a button does is decided when it goes down, and it stays that until you lift it:
// so L2 may be let go first, a page that closes never leaves you flying, and nothing fires twice.
// Law: a press acts in the picture it arrives in. Still down after HOLD, it grows into its held move, once (pad-rattle, `becomes`).
//      A jump is a jump before anybody knows whether you will hold it, and no button waits for another one.
// Law: only L2 fills you with light, from its press on, and it never keeps you: a block ends it, and whatever moves you later goes first.
// Law: holding a button pours light into that move, and letting go sends it. L2 and then R1 is one job of its own (`windup`): your light goes into your hands and you may move.
// Law: R2 is only the hand. The press takes hold at once, down holds on, and letting go throws (padroom.mjs). It waits for nothing and opens nothing.
// Law: L2 and R2 are two triggers, and nobody pulls two triggers in the same picture. So R2 a breath before L2 is still both of them.
// Law: L2 opens the second table while it fills you: your three powers, the big beam, the long hand, the blade and the camera. A button that has
//      no place there does what it always does, so the dodge gets you out.
// Law: a click of the left stick goes where that stick points, from the click on, and ends when the stick is back in the middle, not when the
//      button is up. Clicked again it is the next gear (`gear`, one press a click), and never the end of the run. Clicked with the stick in the middle it is nothing.
import {AT,plain,job,becomes,N,MOVES,COUNT,PAGE,CHAT,BLOCK,FILL,OVER,LEANS,AIR,brand,say,buttonOf,LAYOUT,wear} from './padmap.mjs'
import {makeTwo,TOGETHER,ALONE} from './twosticks.mjs'
export {TOGETHER}
const quiet=()=>({hold:null,active:false,x:0,y:0,rise:0,boost:false,gear:false,guard:false,stroke:null,power:null,leave:false,lean:false,gather:false,bear:false,act:null,look:[0,0],take:false,let:false,
  blade:false,tap:false,drop:false,cast:false,pull:false,push:false,reach:false,hand:false,sheet:false,menu:false,view:false,chat:false,wish:false,swap:0,nav:[],pressed:[],asked:[],on:[],by:{},any:false,jump:false,dodge:null,out:false,chase:false,lock:false,glass:false,target:0,zoom:0,wheel:false,pour:false,windup:false,own:false,almost:false})
const STICKS=[AT.l3,AT.r3]
const SPACE=3 // pictures between two powers pressed at once, so a step of the law can take the first
const DEAD=.15,RUSH=1.5,HELD=.35 // a resting stick, how much faster a view held at the edge turns, and how long it is held first
const LOOK=[2.6,1.8] // how fast a held right stick turns the view, across and up
export const HOLD=.18    // s: a button that is still down after this is held. A quick tap is .06 to .15
export const WIND=.5     // s: a heavy blow held this long is wound up, and goes off when you let go
export const EARLY=.12   // s: how much sooner than the push of the stick its click may come
const HOP=.12,DUCK=.1    // s of the fight's own time: how long a jump pushes up and a dodge pushes sideways, while no law has a jump or a dodge of its own
// The heavy blows, drawn as a hand would draw them, by where the left stick is: up lifts, down slams, sideways sends them far. Not leaning lifts too.
// The wound ones are the same, from farther back. They are known by being these very paths.
const blow=(x,y,t)=>Object.freeze([[0,0,0],[x,y,t]]),BLOWS=[blow(0,1.5,.1),blow(0,-1.5,.1),blow(-1.5,.2,.1),blow(1.5,.2,.1)],WINDS=[blow(0,2,.1),blow(0,-2,.1),blow(-2,.25,.1),blow(2,.25,.1)]
export const wound=path=>WINDS.includes(path)
export const aimed=(x,y,hard=false)=>(hard?WINDS:BLOWS)[Math.hypot(x,y)<=.35||Math.abs(y)>=Math.abs(x)?y<-.35?1:0:x<0?2:3]
const WORN=.3,STEADY=.012,CALM=.8 // the farthest a worn stick may rest from the middle, how still it lies, and for how long before we believe it
const AGAIN=[.38,.11] // a direction kept down on a page goes on: after this long, and then this often
const num=v=>Number.isFinite(v)?Math.max(-1,Math.min(1,v)):0
// A stick is round. Its resting place is taken off the middle and what is left still runs from nothing to all the way,
// so a small push is a small move and a slanted push keeps its slant.
export function stick(x,y,dead=DEAD){const a=num(x),b=num(y),l=Math.hypot(a,b);if(l<=dead)return [0,0];const k=Math.min(1,(l-dead)/(.97-dead))/l;return [a*k,b*k]}
// Nearly straight ahead is straight ahead: up to NEAR nothing of the slant is left, from TRUE on all of it, and in between it grows evenly.
export const NEAR=16,TRUE=40 // degrees. A thumb sits 8 to 12 off and trembles by 5 more
export function onward(x,y){const l=Math.hypot(x,y),a=Math.atan2(x,y)*180/Math.PI,b=Math.abs(a);if(!l||b>=TRUE)return [x,y];const to=Math.sign(a)*Math.max(0,b-NEAR)/(TRUE-NEAR)*TRUE*Math.PI/180;return [Math.sin(to)*l,Math.cos(to)*l]}
// A worn stick does not come back to the middle. Where it rests is learned while nobody moves it, and is the middle from then on.
export const rested=()=>({mid:[0,0],last:[0,0],still:0})
export function settle(r,x,y,dt){
  const far=Math.hypot(x,y);r.still=far<WORN&&Math.hypot(x-r.last[0],y-r.last[1])<STEADY?r.still+dt:0;r.last=[x,y]
  if(r.still>CALM){const k=Math.min(1,dt*4);r.mid=[r.mid[0]+(x-r.mid[0])*k,r.mid[1]+(y-r.mid[1])*k]}
  return [0,1].map(i=>{const m=r.mid[i],v=(i?y:x)-m;return num(v/(1-Math.abs(m)))}) // the far edge stays the far edge
}
// What each job on the screen is called on the controller somebody holds. "hurl" is what the fight calls the button that brings a blade home.
const JOBS=Object.freeze({rise:'rise',fall:'drop',jump:'jump',boost:'boost',dodge:'dodge',grab:'grab',hurl:'home',city:'hurl',well:'well',gather:'charge',beam:'beam',guard:'guard',strike:'quick',heavy:'heavy',lock:'lock',leave:'world',step:'step',give:'give',ask:'ask',tag:'tag',join:'join',mend:'mend',bear:'bear',blade:'home'})
export const padNames=id=>{const k=brand(id);return Object.fromEntries(Object.entries(JOBS).map(([j,m])=>[j,say(m,k)]))}
const DIRS=[N.north,N.south,N.west,N.east],POWERS=[[N.beam,'beam'],[N.windup,'beam'],[N.step,'step'],[N.grab,'hurl'],[N.hurl,'cast'],[N.well,'well'],[N.slow,'slow'],[N.hold,'hold'],[N.again,'again']],ACTS=[[N.ask,'ask'],[N.give,'give'],[N.mend,'mend'],[N.tag,'tag'],[N.join,'join']],INTO=[N.windup,N.reach,N.bear,N.mend,N.power1,N.power2,N.power3]
export function makePad(){
  const seats=new Map(),old=new Set();let mine=-1,door=false,page=false,chat=false,stand=AIR,own=[],live=null,pace=1 // old: buttons still down since they opened the door
  const fresh=()=>({mem:{},jobs:Array(COUNT).fill(0),age:Array(COUNT).fill(0),hop:0,duck:0,way:[0,-1],was:'',push:[],left:rested(),right:rested(),go:0,back:0,gone:0,early:false,two:makeTwo(),both:false,soon:0,locked:9,owned:9,lone:-1,due:[false,false],by:Array(COUNT).fill(null),at:Array(COUNT).fill(0),n:0,goAt:0,edge:0,wait:[],rest:0,lean:[0,0]})
  function choose(list){
    let moved=-1;const all=[...(list??[])],now=[]
    for(const i of seats.keys())if(!all[i]?.connected)seats.delete(i)
    all.forEach((g,i)=>{if(!g?.connected)return
      const met=seats.has(i);if(!met)seats.set(i,fresh());const s=seats.get(i),p=plain(g,s.mem);now[i]=p;s.push=p.axes.map((v,k)=>Math.abs(v)>.6?Math.sign(v):Math.abs(v)<.3?0:s.push[k]??0) // a worn stick near halfway changes nothing
      const text=s.push+'|'+p.b.map(Number).join(''),busy=p.b.includes(true)||met&&s.push.some(Boolean) // letting go never claims the game
      if(busy&&text!==s.was&&(moved<0||i===mine))moved=i
      s.was=text})
    const next=moved>=0?moved:seats.has(mine)?mine:all.findIndex((_,i)=>seats.has(i))
    if(next!==mine){const left=seats.get(mine);if(left){left.wait.length=0;left.jobs.fill(0);left.hop=left.duck=left.go=0}mine=next}
    return now[mine]&&{g:all[mine],p:now[mine]}
  }
  let layout=LAYOUT
  const it={
    gift:false, // whether your own gift could be done now (play.mjs says so). Only then does a run wait for the other stick, and only then is it under L2.
    // Whose buttons these are: one of ours, or a layout somebody made for themselves (padmap.mjs, layoutOf).
    get layout(){return layout},set layout(l){layout=l??LAYOUT},
    read(list,inside,dt=1/60){const was=wear(layout);try{return it.taken(list,inside,dt)}finally{wear(was)}},
    // What lies over the fight decides what the thumbs mean, and how you stand which of its moves a button is (AIR, HIT, RUSH, SENT in padmap.mjs).
    over(p,c=chat,how=stand){page=!!p;chat=!!c;stand=how},
    // Jobs somebody else does by name now (README, "Jobs"): this file then only says they were asked for.
    owned(list){own=list??[]},
    get at(){return mine},get live(){return live},
    // How fast the fight goes against the clock on the wall. A jump and a dodge push for as long as the fight takes over them, so in slow practice they go as far as ever.
    get pace(){return pace},set pace(v){pace=v>0&&v<1?v:1},
    // Where both sticks are now is the middle, for one that rests too far out to be believed by itself.
    centre(){const s=seats.get(mine),a=live?.axes;if(!s||!a||a.some(v=>Math.abs(v)>.6))return false;s.left.mid=[a[0],a[1]];s.right.mid=[a[2],a[3]];return true},
    taken(list,inside,dt){
    const out=quiet(),got=choose(list);if(!got){live=null;if(door&&!inside)out.hold=false;door=false;return out}
    const {g,p}=got,s=seats.get(mine),b=p.b,any=b.includes(true);out.any=any;live={...p,id:g.id??'',index:mine}
    if(!inside){if(any!==door){door=any;out.hold=any}old.clear();b.forEach((v,i)=>v&&old.add(i));return out}
    door=false;for(const i of old)if(!b[i])old.delete(i) // only the press that opened the door waits to be lifted. The sticks and every other button are yours at once.
    const {jobs,age}=s,down=i=>b[i]&&!old.has(i),new_=new Set(),on=m=>jobs.includes(m),hit=m=>new_.has(m)
    const [lx,ly]=stick(...settle(s.left,p.axes[0],p.axes[1],dt)),[rx,ry]=stick(...settle(s.right,p.axes[2],p.axes[3],dt)),far=Math.hypot(rx,ry),leans=Math.hypot(lx,ly)>.2,how=stand|(leans?LEANS:0)
    const L1=buttonOf('guard'),L3=buttonOf('boost'),L2=buttonOf('charge') // where these three are for whoever holds it
    const block=!page&&down(L1),fill=!page&&down(L2)&&(jobs[L2]?on(N.charge):!block),going=(page?PAGE:0)|(chat?CHAT:0)|(block?BLOCK:0)|(fill?FILL:0)
    const begin=(i,m)=>{new_.add(m);s.at[i]=++s.n;out.by[MOVES[m].id]=s.by[i]} // by: which buttons a move really came from
    let hard=false // a wound blow goes off
    for(let i=0;i<COUNT;i++){
      if(!down(i)){
        if(jobs[i]===N.home&&!page)out.tap=true // it was up again before it grew into the long hand
        if(jobs[i]===N.wind&&age[i]>=WIND)hard=true
        jobs[i]=0;age[i]=0;continue}
      if(!jobs[i]){
        let to=job(i,going);if(to===N.own&&!it.gift)to=N.lock;jobs[i]=becomes(to,how)||-1;age[i]=0;out.pressed.push(i)
        s.by[i]=block&&to!==job(i,going-BLOCK)?[L1,i]:fill&&to!==job(i,going-FILL)?[L2,i]:[i]
        if(i===L1&&jobs[i]===N.guard&&on(N.charge))jobs[jobs.indexOf(N.charge)]=-1 // safety first
        const h=buttonOf('home');if(i===L2&&jobs[i]===N.charge&&jobs[h]===N.grab&&age[h]<EARLY){jobs[h]=N.home;age[h]=0;s.by[h]=[L2,h];begin(h,N.home)}
        if(jobs[i]>0)begin(i,jobs[i]);if(i===L3)s.early=!page&&jobs[i]<0}
      else if(!page){
        const was=age[i];age[i]+=dt
        if(i===L3&&s.early&&leans){s.early=false;if(was<EARLY){const to=becomes(job(i,going),how);if(to){jobs[i]=to;begin(i,to)}}} // the click came a breath before the push
        if(jobs[i]>0&&was<HOLD&&age[i]>=HOLD){const to=becomes(jobs[i],how|OVER);if(to!==jobs[i]){jobs[i]=to||-1;if(to)begin(i,to)}}}
    }
    // The click of the left stick has done its part once it is taken: from here on the stick holds the boost, the run or the chase.
    // Both sticks clicked in are your own gift (twosticks.mjs says when), and so is the right one under L2. With both ways at once it is still one press.
    const was_=s.go,clicked=out.pressed.includes(AT.l3),two=s.two.step(STICKS.map(k=>out.pressed.includes(k)),STICKS.map(down),dt),asks=!page&&hit(N.own),again=s.owned<=TOGETHER;s.owned=asks?0:s.owned+dt
    if(two.began&&!page&&!asks&&!again)s.both=true;if(!two.held)s.both=false
    const gives=!page&&(two.began||asks&&s.two.since[0]<=TOGETHER);if(gives){new_.delete(N.boost);new_.delete(N.chase);s.soon=0}
    // A run that could be the first half of it waits until its click is over, or until it is too late for the other stick.
    if(!gives&&it.gift&&!was_&&hit(N.boost)&&L3===AT.l3){s.soon=N.boost;new_.delete(N.boost);jobs[L3]=-1}
    else if(s.soon&&(!down(L3)||s.two.since[0]>TOGETHER)){const to=leans?becomes(s.soon,how):0;s.soon=0;if(to)begin(L3,to)}
    if(clicked)s.lone=!page&&!leans&&!was_?0:-1
    const go=[N.chase,N.boost].find(hit);if(go||clicked)s.back=was_;if(go){s.due[0]=go===N.boost&&was_>0;s.go=go;s.gone=0;s.goAt=s.n;jobs[L3]=-1}
    else if(s.go){s.gone+=dt;const to=!leans?0:s.gone<HOLD?s.go:becomes(s.go,how|OVER);if(to!==s.go){s.go=to;if(to){const n=s.goAt;begin(L3,to);s.goAt=n}}}
    // Both sticks clicked together are your own gift (folk.mjs asks the fight for it), and then neither half counts: no gear, no lock, and no run that was not there.
    // So a gear and a lock wait for the end of the click, or until it is too late for the other stick. The click that starts a run waits for nothing.
    if(hit(N.lock)){s.due[1]=true;new_.delete(N.lock)}
    if(gives){s.go=s.back;s.early=false;s.due=[false,false];for(const i of STICKS)if(jobs[i]!==N.own)jobs[i]=-1;if(two.began&&s.locked<=TOGETHER)out.lock=true} // what the first click changed already is changed back
    if(s.lone>=0){if(gives||s.go||page)s.lone=-1;else if((s.lone+=dt)>TOGETHER){s.lone=-1;out.almost=true}} // a click that did nothing at all
    if(page)s.soon=0;else if(two.almost)out.almost=true;out.own=!page&&(s.both||on(N.own));s.locked+=dt
    if(page||!s.go)s.due[0]=false;if(page)s.due[1]=false
    const late=it.gift?TOGETHER:ALONE,over=k=>s.due[k]&&(!down(STICKS[k])||s.two.since[k]>late);if(over(0)){s.due[0]=false;out.gear=true}if(over(1)){s.due[1]=false;out.lock=true;s.locked=0;new_.add(N.lock)}
    out.asked=[...new_].map(m=>MOVES[m].id);out.on=[...jobs,s.go].flatMap(m=>m>0?[MOVES[m].id]:[])
    // On a page: directions, from the arrows or the left stick, which go on while they are kept down.
    const wants=DIRS.map((m,k)=>on(m)||page&&(k===0?-ly:k===1?ly:k===2?-lx:lx)>.6),which=wants.indexOf(true)
    if(which<0)s.lean=[-1,0];else if(s.lean[0]!==which){s.lean=[which,AGAIN[0]];out.nav.push(MOVES[DIRS[which]].id)}else if((s.lean[1]-=dt)<=0){s.lean[1]+=AGAIN[1];out.nav.push(MOVES[DIRS[which]].id)}
    for(const m of [N.pick,N.back,N.rub,N.space])if(hit(m))out.nav.push(MOVES[m].id)
    out.sheet=hit(N.sheet);out.menu=hit(N.menu)
    if(page){s.wait.length=0;s.go=0;s.edge=0;s.hop=s.duck=0;return out}
    out.x=lx;out.y=0-ly
    // A jump and a dodge as this fight knows them: a short push up, and a short burst the way you lean, or back when you do not.
    s.hop=hit(N.jump)?HOP:Math.max(0,s.hop-dt*pace);s.duck=Math.max(0,s.duck-dt*pace);if(hit(N.dodge)){const l=Math.hypot(lx,ly);s.duck=DUCK;s.way=l>.2?[lx/l,0-ly/l]:[0,-1];out.dodge=s.way}
    out.jump=hit(N.jump);out.out=hit(N.out);out.chase=s.go===N.chase;const hops=(s.hop>0||on(N.jump))&&!own.includes('jump'),ducks=s.duck>0&&!own.includes('dodge');if(ducks)[out.x,out.y]=s.way
    out.boost=s.go>0||ducks;out.bear=on(N.bear);out.guard=on(N.guard)&&!out.bear;out.rise=(on(N.rise)||hops?1:0)-(on(N.drop)?1:0);out.windup=on(N.windup);out.lean=on(N.beam)||out.windup;out.pour=out.lean&&jobs.some((m,i)=>(m===N.beam||m===N.windup)&&age[i]>=HOLD)
    // Light comes from the press on, and goes on while you run, jump and fly. Only a break out ends it, because that needs everything you have.
    const since=(...ms)=>jobs.reduce((n,m,i)=>ms.includes(m)?Math.max(n,s.at[i]):n,0),moved=since(N.out)
    out.gather=on(N.charge)&&since(N.charge)>moved&&!INTO.some(on) // what you hold under it takes the light, so it does not go into your body meanwhile
    out.act=ACTS.find(([m])=>on(m))?.[1]??null
    if(hard||hit(N.heavy))out.stroke=aimed(lx,0-ly,hard);else if(hit(N.quick))out.stroke='next'
    s.flick=Math.abs(rx)<.25?0:(s.flick??0)+dt;if(Math.abs(rx)>.9&&s.flick<.1){out.target=Math.sign(rx);s.flick=1} // the stick thrown to one side: the next one over there
    const zooms=on(N.view)&&Math.abs(ry)>Math.abs(rx);if(zooms)out.zoom=ry // the camera's own button kept down: up comes closer, down goes farther
    // Gentle near the middle for aiming, quick at the edge, and quicker still if you keep it there: that is a turn, not an aim.
    s.edge=far>.95?s.edge+dt:0;const k=far?(.3*far+.7*far*far*far)/far*(1+(RUSH-1)*Math.min(1,Math.max(0,(s.edge-HELD)/.25))):0;out.look=[rx*k*LOOK[0]*1.35||0,zooms?0:0-ry*k*LOOK[1]*1.2||0]
    // The blade's own button calls it home for as long as it is down (play.mjs). wheel: the second table is open, for whoever shows it.
    out.hand=on(N.grab);out.blade=out.take=on(N.blade);out.drop=hit(N.blade);out.reach=on(N.reach);out.wheel=fill;out.well=on(N.well);if(on(N.again))out.late=true
    for(const [m,name] of POWERS)if(hit(m)&&s.wait.length<4&&!own.includes(MOVES[m].id==='windup'?'windup':''))s.wait.push(name) // the big beam is a beam until another part takes the job
    if(s.rest>0)s.rest--;else if(s.wait.length){const q=s.wait.shift();if(q==='cast')out.cast=true;else out.power=q;s.rest=SPACE-1}
    out.view=hit(N.view);out.glass=!gives&&hit(N.glass);out.leave=hit(N.world);out.chat=hit(N.chat);out.wish=hit(N.wish);out.swap=(hit(N.after)?1:0)-(hit(N.before)?1:0)
    out.active=!!(lx||ly||on(N.home)||out.rise||out.guard||out.gather||out.bear||out.act||out.stroke||out.power||out.cast||out.boost||out.blade||out.pull||out.push||out.reach||out.hand||out.jump||out.dodge||out.out||out.chase||out.lean||out.own||on(N.wind));return out
  }}
  return it
}
