// One controller, read once a frame. It never waits for a key or a finger to go
// first. The press that opened the door stays the door's until you let go.
//
// Law: the controller that changed last is the one in your hands. A seat that is empty,
// asleep or stuck never hides it, and each one keeps its own memory until it is unplugged.
const quiet=()=>({hold:null,active:false,x:0,y:0,rise:0,boost:false,guard:false,stroke:null,power:null,leave:false,lean:false,gather:false,act:null,look:[0,0],take:false,let:false})
const powers=[[2,'hurl'],[3,'beam'],[4,'step'],[5,'well']],SPACE=3 // pictures between two powers pressed at once, so a step of the law can take the first
const DEAD=.15,RUSH=1.5,HELD=.35 // a resting stick, how much faster a view held at the edge turns, and how long it is held first
const LOOK=[2.6,1.8],EDGE=.25 // how fast a held right stick turns the view, across and up, and how far it leans before it does
const num=v=>Number.isFinite(v)?Math.max(-1,Math.min(1,v)):0,pressed=g=>[...(g.buttons??[])].map(b=>!!b?.pressed)
// A stick is round. Its resting place is taken off the middle and what is left still runs from nothing to all the way,
// so a small push is a small move and a slanted push keeps its slant.
export function stick(x,y,dead=DEAD){const a=num(x),b=num(y),l=Math.hypot(a,b);if(l<=dead)return [0,0];const k=Math.min(1,(l-dead)/(.97-dead))/l;return [a*k,b*k]}
const JOBS=['rise','fall','hurl','well','gather','beam','guard','strike','leave','step','give','ask','tag','join']
const PLAY=['✕','○','□','△','L1','R1','L2','R2','Options','R3','D-pad up','D-pad down','D-pad left','D-pad right'],BOX=['A','B','X','Y','LB','RB','LT','RT','Menu','RS',...PLAY.slice(10)]
// What each job is called on the controller somebody holds. One the browser cannot name is read as a PlayStation one.
export const padNames=id=>{const n=/xbox|xinput|045e/i.test(id??'')?BOX:PLAY;return Object.fromEntries(JOBS.map((j,i)=>[j,n[i]]))}
// `glide` is the layout people know from fast games: the right stick only ever looks, the right trigger strikes,
// a click of the left stick runs until you let the stick go. Cross goes up and circle goes down, where those games jump and crouch. Without it, a flick of the right stick strikes.
export function makePad({glide=false}={}){
  const seats=new Map(),old=new Set();let mine=-1,door=false // old: buttons still down since they opened the door
  // A controller the browser cannot name lists its triggers among its sticks. A trigger rests at the very end, a stick in the middle.
  const fresh=g=>({run:false,edge:0,flick:false,gone:0,rise:0,held:{},wait:[],rest:0,shed:0,was:'',push:[],pulls:g.mapping===''?[...(g.axes??[])].flatMap((v,i)=>i>1&&v===-1?[i]:[]):[]})
  function choose(list){
    let moved=-1;const all=[...(list??[])]
    for(const i of seats.keys())if(!all[i]?.connected)seats.delete(i)
    all.forEach((g,i)=>{if(!g?.connected)return
      const met=seats.has(i);if(!met)seats.set(i,fresh(g));const s=seats.get(i),down=pressed(g);s.push=[...(g.axes??[])].map((v,k)=>Math.abs(num(v))>.6?Math.sign(v):Math.abs(num(v))<.3?0:s.push[k]??0) // a worn stick near halfway changes nothing
      const now=s.push+'|'+down.map(Number).join(''),busy=down.includes(true)||met&&s.push.some(Boolean) // letting go never claims the game
      if(busy&&now!==s.was&&(moved<0||i===mine))moved=i
      s.was=now})
    const next=moved>=0?moved:seats.has(mine)?mine:all.findIndex((_,i)=>seats.has(i))
    if(next!==mine){const old=seats.get(mine);if(old)old.wait.length=0;mine=next}
    return all[mine]
  }
  return {read(list,inside,dt=1/60){
    const out=quiet(),g=choose(list);if(!g){if(door&&!inside)out.hold=false;door=false;return out}
    const s=seats.get(mine),b=pressed(g),down=i=>!!b[i]&&!old.has(i),any=b.includes(true)
    if(!inside){if(any!==door){door=any;out.hold=any}old.clear();b.forEach((v,i)=>v&&old.add(i));return out}
    door=false;for(const i of old)if(!b[i])old.delete(i) // only the press that opened the door waits to be lifted. The sticks and every other button are yours at once.
    const axes=[...(g.axes??[])].filter((_,i)=>!s.pulls.includes(i)),pull=k=>s.pulls.length>k&&num(g.axes[s.pulls[k]])>-.4
    const [lx,ly]=stick(axes[0],axes[1]),[rx,ry]=stick(axes[2],axes[3]),far=Math.hypot(rx,ry)
    const once=i=>{const d=down(i),was=s.held[i];s.held[i]=d;return d&&!was}
    if(glide){
      const pulled=i=>down(i)||!old.has(i)&&(g.buttons?.[i]?.value??0)>.3,trigger=(i,k)=>{const d=pulled(i)||pull(k),was=s.held['t'+i];s.held['t'+i]=d;return d&&!was}
      out.x=lx;out.y=0-ly;if(once(10))s.run=!s.run;if(Math.hypot(lx,ly)<.2)s.run=false
      out.boost=s.run;out.guard=pulled(6)||pull(0);out.rise=(down(0)?1:0)-(down(1)?1:0);out.gather=down(4);out.lean=down(5)
      out.act=down(13)?'ask':down(12)?'give':down(14)?'tag':down(15)?'join':null
      if(trigger(7,1))out.stroke=far>.3?[[0,0,0],[rx/far,0-ry/far,.11]]:'next'
      // Gentle near the middle for aiming, quick at the edge, and quicker still if you keep it there: that is a turn, not an aim.
      s.edge=far>.95?s.edge+dt:0;const k=far?(.3*far+.7*far*far*far)/far*(1+(RUSH-1)*Math.min(1,Math.max(0,(s.edge-HELD)/.25))):0;out.look=[rx*k*LOOK[0]*1.35,0-ry*k*LOOK[1]*1.2]
      // The hurling button also takes and calls, for as long as it is down (play.mjs). With the guard up a tap hurls and a hold lets go of what you have.
      out.take=down(2);const sheds=out.guard||s.shed>0;if(down(2)&&sheds&&s.held[2]!==true){s.shed=dt;s.held[2]=true}else if(s.shed>0){if(!down(2)){s.shed=0;if(s.wait.length<4)s.wait.push('hurl')}else if((s.shed+=dt)>.3){s.shed=-1;out.let=true;out.power='hurl'}}else if(!down(2))s.shed=0;if(sheds||s.shed<0)out.take=false
      for(const [i,p] of [[5,'beam'],[11,'step'],[2,'hurl'],[3,'well']])if(once(i)&&s.wait.length<4)s.wait.push(p)
      if(s.rest>0)s.rest--;else if(s.wait.length&&!out.let){out.power=s.wait.shift();s.rest=SPACE-1}
      if(once(8))out.view=true;out.leave=once(9);if(once(17))out.chat=true
      out.active=!!(lx||ly||out.rise||out.guard||out.gather||out.act||out.stroke||out.power||out.boost);return out
    }
    out.x=lx;out.y=0-ly;out.rise=(down(7)||pull(1)?1:0)-(down(6)||pull(0)?1:0);out.boost=down(0)||down(10);out.guard=down(1);out.lean=down(3);out.gather=down(13)
    out.act=down(11)?'ask':down(12)?'give':down(14)?'tag':down(15)?'join':null // click and hold the right stick to call; up on the arrows gives, left tags, right joins
    // Pushed from rest to the edge within a tenth of a second is a strike. Slower, or still held a quarter second on, is a look.
    if(far<.3){s.flick=false;s.rise=0}else s.rise+=dt
    s.gone=far>EDGE?s.gone+dt:0
    if(far>.7&&!s.flick&&s.rise<=.1001){s.flick=true;out.stroke=[[0,0,0],[rx,-ry,.11]]}
    if(far>EDGE&&(s.flick?s.rise>.25:s.gone>.09)){const k=Math.min(1,(far-EDGE)/(1-EDGE))/far;out.look=[rx*k*LOOK[0],0-ry*k*LOOK[1]]}
    out.take=down(powers.find(([,p])=>p==='hurl')[0]);for(const [i,p] of powers)if(once(i)&&s.wait.length<4)s.wait.push(p)
    if(s.rest>0)s.rest--;else if(s.wait.length){out.power=s.wait.shift();s.rest=SPACE-1}
    const a=once(8),c=once(9);out.leave=a||c
    out.active=!!(lx||ly||out.rise||out.boost||out.guard||out.gather||out.act||out.stroke||out.power);return out
  }}
}
