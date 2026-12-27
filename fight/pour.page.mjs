// What the page does with a beam that is wound up, let go, poured, and met by another: where the hands are, which picture belongs where, and the few words.
// It keeps only what a picture needs from one moment to the next, and asks the arena for everything else.
import {LOAD,PRICE,SHAKE,LIES,styleOf,inHands,inBody,running} from './pour.law.mjs'
import {drawLoad,drawPour,drawHeavy,drawFront,drawSwells,drawLeave,drawLands,drawHot,drawLies,swellOf,joins} from './pour.light.mjs'
import {bow} from './beam/bow.page.mjs'
import {SLOTS} from './flesh/body.mjs'
import {BONE} from './flesh/rig.mjs'
const {min,max,hypot,sin,exp}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[0,0,1]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t)
const ARMS=[['chest','shoulderA','elbowA','wristA'],['chest','shoulderB','elbowB','wristB']]
const right=f=>{const r=cross([0,1,0],f.face),l=len(r);return l>1e-3?r.map(v=>v/l):[1,0,0]}
// How far out the hands are, 0 while they gather and 1 once it has left.
const out=f=>f.pour||f.seam?1:f.wind?0:f.going?.6:f.draw?min(1,max(0,f.draw.age/.35-.45)/.55):0
export const busy=f=>f.load!==undefined&&(f.load>.012||!!f.wind||!!f.draw||!!f.pour||!!f.seam)
// Where the light is: before the chest while it gathers, at the end of both arms when it leaves.
export function heart(f,x=f.x){
  const d=f.pour?.dir??f.face,k=out(f),s=styleOf(f.beam),t=f.wind?.shake??0,w=.012+.05*min(1,t/SHAKE),tremble=t>0?[sin(t*83)*w,sin(t*97+1)*w,sin(t*71+2)*w]:[0,0,0] // arms that cannot hold it any more
  if(s.from==='eyes')return add(add(x,d,.35),[0,1,0],1.62);return add(add(add(x,d,.62+.58*k),[0,1,0],.18+.24*k),tremble)
}
// Both hands round it. Null for everybody whose hands are free.
export function cups(f){
  if(!busy(f)||f.down>0||f.guard>=0||f.act||f.hold)return null
  const c=heart(f),r=right(f),s=styleOf(f.beam),k=out(f),w=.20+.24*min(1,inHands(f)/LOAD)*(1-k)+.02*k;if(s.from!=='hands')return null
  return {a:add(add(c,r,-w),[0,1,0],-.10),b:add(add(c,r,w),[0,1,0],.10)}
}
// The body gives what the hands have: it is dimmer by just that much.
export const dimmed=f=>f.load===undefined?f:{...f,charge:inBody(f)}

export function makePour(w){ // w: puppets, tint, calm, touch
  const {puppets,tint,calm=false,touch=false}=w,swells=[],hot=[],ends=[],left=[],last=[],told=new WeakSet;let quiet=0,before=0,sight=null
  const clear=()=>{swells.length=hot.length=ends.length=left.length=0}
  function hear(e,s,me,mine,say){
    if(e.type==='burn'||e.type==='seam-reached')joins(swells,swellOf({at:e.at,way:e.from?sub(e.at,e.from):[0,1,0],energy:max(e.energy??0,e.type==='burn'?2e7:6e7),time:s.time,by:e.by??-1}),s.time)
    if(e.type==='beam'){const b=s.beams.findLast?.(b=>b.by===e.by&&!b.piece);if(b?.how){left.push({by:e.by,at:heart(s.f[e.by]),dir:[...b.dir],born:s.time,k:min(1,.25+(b.big-1)/1.6)});if(left.length>6)left.shift()}}
    if(!mine||!say)return
    if(e.type==='wind')e.by===me?say('beam-winds','Your light runs into your hands. Let go of the beam to send it.',3.2):say('beam-theirs','They run their light into their hands. Hit them now and it goes off.',3.2)
    if(e.type==='loaded'&&e.by===me)say('beam-full','Your arms can’t hold more. Let go!',1.1)
    if(e.type==='well-fed'&&e.by===me)say('beam-fell','Your light fell into the well. It is heavier now.',2.4)
    if(e.type==='glean'&&e.by===me)say('beam-lies','Light lay here from a miss. You take it in twice as fast.',2.4)
    if(e.type==='spilt')say('beam-spilt',e.by===me?'It went off in your hands.':'You hit them, and it went off in their hands.',2.4)
  }
  // Where the end of a pour is now: where its newest length was stopped, or as far as the first one got.
  function reach(s,q,by){
    let end=null,run=0;for(const b of s.beams){if(b.by!==by||b.n0!==q.n0)continue;if(b.done){if(b.done<5&&(!end||b.born>end.born))end={born:b.born,head:b.head}}else run=max(run,b.head)}
    const m=ends[by]?.n0===q.n0?ends[by]:ends[by]={n0:q.n0,far:0,stop:false,born:-1}
    if(end&&end.born>=m.born){m.born=end.born;m.stop=end.head;m.seen=s.time}
    const far=m.stop!==false&&s.time-m.seen<.6?m.stop:max(run,m.stop||0);m.far=far;return {far,stop:m.stop!==false&&s.time-m.seen<.6}
  }
  // Which beams of the arena are part of a picture here, so the game's own beam is not drawn over it.
  const mine=(s,b)=>!!b.piece||!!b.how&&[s.f[b.by]?.pour,s.f[b.by]?.poured].some(q=>q&&q.n0===b.n0&&(q.over===undefined||s.time-q.over<.4))
  function draw(pen,s,{at,eye,time,met=[]}){
    for(const f of s.f){
      const x=at(f.i);if(!x||f.out)continue;const hue=tint(f.i),p=puppets[f.i],bones=p?.rig?.bones,bone=n=>{const o=SLOTS[n]*BONE;return bones&&o>=0?[x[0]+bones[o],x[1]+bones[o+1],x[2]+bones[o+2]]:null}
      const helped=.28*(s.twins?.[f.i]?.two?.filter?.(t=>t.pours).length??0) // each who pours with you makes it thicker
      const J=inHands(f),core=heart(f,x),style=styleOf(f.beam)
      if(J>2e5&&!f.pour&&!f.seam){const arms=ARMS.map((a,n)=>{const l=a.map(bone);return l.every(Boolean)?l:[add(x,[0,.45,0]),add(x,right(f),n?.3:-.3),add(core,right(f),n?.35:-.35),add(core,right(f),n?.2:-.2)]});drawLoad(pen,{core,face:f.face,arms,joules:J,grains:f.grains?running(f.grains,s.time):[],hue,eye,time,calm,full:f.load>=.97,style,winds:!!f.wind,shake:min(1,(f.wind?.shake??0)/SHAKE)})}
      const q=f.pour??(f.poured&&s.time-f.poured.over<.4?f.poured:null)
      if(q){const e=reach(s,q,f.i),over=q.over===undefined?0:s.time-q.over,from=q.over===undefined?core:last[f.i]??core;if(q.over===undefined)last[f.i]=core
        if(!(f.seam)){const pen_=bow(pen,{from,dir:q.dir,far:e.far,wells:s.wells,time:s.time});drawPour(pen_,{from,dir:q.dir,far:e.far,stop:e.stop,flow:Math.min(1.6,q.flow+helped),style:(q.wide??1)===1?q.how:{...q.how,wide:q.how.wide*q.wide},hue,eye,time,age:q.age,calm,over});if(e.stop&&over<.22)drawLands(pen_,{at:add(from,q.dir,e.far),dir:q.dir,flow:q.flow,hue,eye,time,calm,k:1-over/.22})}}
    }
    for(const b of s.beams){
      if(!b.how)continue;const hue=tint(b.by)
      if(b.done&&b.done<.1&&!told.has(b)&&!b.hit&&b.head<(b.far??420)-1){told.add(b);const p=add(b.from,b.dir,b.head),o=hot.find(h=>len(sub(h.at,p))<4);if(o){o.born=s.time;o.k=min(1,o.k+.2)}else{hot.push({at:p,born:s.time,k:min(1,.45+.3*(b.big??1)),size:3+3.5*min(2,b.big??1)});if(hot.length>16)hot.shift()}}
      if(!mine(s,b))drawHeavy(pen,b,{hue,time,calm,eye})
    }
    for(let i=hot.length-1;i>=0;i--){const h=hot[i],k=h.k*(1-(s.time-h.born)/2.8);if(k<=0||s.time<h.born)hot.splice(i,1);else drawHot(pen,{at:h.at,k,size:h.size,eye})}
    for(let i=left.length-1;i>=0;i--){const l=left[i],age=s.time-l.born;if(age>.5||age<0)left.splice(i,1);else drawLeave(pen,{from:l.at,dir:l.dir,age,k:l.k,hue:tint(l.by),eye,time,calm})}
    for(const q of met){if(q.gone||pen.met?.(q))continue;front(pen,s,q,{at,eye,time})}
    for(const q of s.lies??[]){const g=q.to>=0?at(q.to):null;drawLies(pen,{at:q.at,J:q.J,age:s.time-q.born,life:LIES.life,hue:tint(q.by),eye,time,calm,to:g&&add(g,[0,.35,0])})}
    drawSwells(pen,swells,{hue:tint,eye,time:s.time,calm})
  }
  // Just before it goes, the whole picture gets a little quieter, and the light in the hands does not.
  function dim(s,f=null,eye=null,key=1){
    if(f&&eye)sight=[[...eye],[...f]]
    if(s.f.some(f=>f.pour?.all&&f.pour.age<.6)){quiet=0;before=s.time;return min(3,1/max(.2,key))} // it leaves: the light comes back at once, also the game's own dark before a hit
    const dt=min(.1,max(0,s.time-before));before=s.time;let want=0;for(const f of s.f)if(f.wind)want=max(want,max(0,f.load-.6)/.4*.6+.4*min(1,f.wind.shake/.7))
    quiet+=(want-quiet)*(1-exp(-dt*(want>quiet?3.5:9)));return 1-(calm?.14:.36)*quiet
  }
  const ahead=x=>sight?unit(sub(add(sight[0],sight[1],90),x)):null // what you look at, as seen from your chest
  // The meeting place, on top of the game's own sheet of light: who pushes, how hard, which way it goes, and how soon it is over.
  function front(pen,s,q,{at,eye,time}){
    const sides=[...new Set(q.lines.map(l=>l.side))];if(sides.length<2)return
    const of=k=>q.lines.filter(l=>l.side===k),watt=k=>of(k).reduce((n,l)=>n+l.power,0),body=k=>{const l=of(k).map(l=>s.f[l.id]).filter(Boolean)[0];return l?heart(l,at(l.i)??l.x):q.at},[a,b]=sides,A=body(a),B=body(b),push=[watt(a),watt(b)],all=push[0]+push[1],span=max(1,len(sub(B,A))),u=min(1,max(0,len(sub(q.at,A))/span)),lean=all>0?(push[0]-push[1])/all:0
    // The end is close when the place is close to somebody, or when it cannot hold any more.
    const near=max(0,1-min(u,1-u)*span/26),end=max(q.warning??0,near),id=k=>of(k)[0]?.id
    drawFront(pen,{at:q.at,axis:sub(B,A),one:tint(id(a)),two:tint(id(b)),push,lean:max(-1,min(1,lean*2.2)),end,a:A,b:B,loser:end>.12?(near>(q.warning??0)?(u>.5?B:A):q.at):null,eye,time,age:q.age,calm})
  }
  return {hear,draw,mine,dim,ahead,clear,cups}
}
