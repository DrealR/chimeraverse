import {keep as keep_} from './kept.mjs'
// What two on one side can do that one cannot. Give light, trade places, fire as one,
// become one body, carry the pieces home, and call on everyone who is watching.
// The sums are in share.mjs. This file says who asked, who answered, and who paid.
//
// Rule: nothing here makes light. It moves, or the Super Atom lends it (`s.atom.lent`) and gets it back (`s.atom.home`).
// Rule: whatever takes two needs a yes from both. A yes lasts WISH seconds.
import * as share from './share.mjs'
import {materialOf} from './law.mjs'
import {dice} from './build.mjs'
import {mendWindow,mendStep,mendPopCost,pickMendBatch,MEND_G,MEND_MIN,MEND_TAP_WINDOW,MEND_BRACE} from './mend.mjs'
const {min,max,hypot,abs,floor,PI}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[0,0,1]},mid=(a,b)=>a.map((v,k)=>(v+b[k])/2)
export const ACTS=Object.freeze(['give','ask','tag','join','part','mend','pact','repay','shake'])
export const WISH=1.6      // s a yes waits for the other one
export const STREAM=1.4e7  // J/s one hand can send to another
export const ABOVE=9       // m over your head, where the light from everyone comes together
export const TOP=1.2e8     // J, the most one call can throw
export const CARRY=10      // pieces one pair of hands can bring home at once
const BEAT=.625,WINDOW=2e4,RISE=1.4,MOTES=24,PARKED=[0,-5000,0],CARRIED=99 // Reading: 2e4 J from one lit window, the quarter of what a watcher holds

// Law of the call: the first lights come one by one and ragged. The more there are, the more come, and the closer they keep to the beat.
export const crowd=(k,count)=>({lights:min(90,18+6*k),ragged:.13*max(.12,1-count/900)})
// Law of the meeting place: two who fire together cross their light a little way ahead, on the line from between them.
export const ahead=(a,b,to)=>{const m=mid(a,b);return add(m,unit(sub(to,m)),max(12,min(34,len(sub(a,b))*.8+8)))}

export function friends(w){
  const {s,FULL,BITE,price,CELL,say,chip,shock,cast,drop,grid,home,L,touch,mid:middle,letBlock,DRAW}=w,r=dice((w.seed^0x7f4a)>>>0),ties=new Map(),left=new Map()
  s.motes=[];s.pacts=[]
  for(const f of s.f){f.within=-1;f.wish=null;f.giving=-1;f.asking=false;f.mending=false;f.call=null;f.mendHeld=0;f.mendGrace=0;f.mendTapUntil=0;f.mendDryAt=-9;f.mendDryTold=false;f.mendDryCharge=-1;f.mendLook=null}
  const key=(a,b)=>min(a.i,b.i)*64+max(a.i,b.i),tie=(a,b)=>ties.get(key(a,b))??null,bondOf=(a,b)=>tie(a,b)?.r??0
  const kin=(a,b)=>a!==b&&a.side===b.side,here=f=>!f.out&&f.within<0
  const held=f=>f.heldBy.some(i=>s.f[i].side!==f.side),free=f=>here(f)&&s.phase==='fight'&&f.down<=0&&!f.seam&&!f.draw&&!f.act&&!f.step&&!held(f)
  const pay=v=>{if(v>=0)s.atom.home+=v;else s.atom.lent-=v}
  // The first deed between two on one side opens the bond. Choosing a side is each one's yes to that.
  function begin(a,b){const q=share.bond(share.choose(a,'bond',b),share.choose(b,'bond',a));if(!q.ok)return null;say('bond',mid(a.x,b.x),{by:a.i,to:b.i});return q.bond}
  function deed(a,b,worth){
    if(!kin(a,b)||!(worth>0))return
    const k=key(a,b);if(left.get(k)===a.i)left.delete(k);if(left.has(k))return // a deed by the one who left is their yes again
    const t=tie(a,b)??begin(a,b);if(t)ties.set(k,share.grow(t,{by:a.i,to:b.i,worth:min(1,worth)}))
  }
  // Two at one work. What `a` spent on it counts for each friend at it with them, once that friend has matched it.
  function work(a,b,joules){
    const k=key(a,b);if(!kin(a,b)||!(joules>0)||left.has(k))return
    const t=tie(a,b)??begin(a,b);if(t)ties.set(k,share.match(t,{by:a.i,joules}))
  }
  // Either one can go, at any moment. The bond is over at once, and only a deed of their own begins another.
  function leave(a,b){const t=tie(a,b);if(!t)return false;ties.delete(key(a,b));share.leave(t,a);left.set(key(a,b),a.i);return true}
  const nearest=(f,ok=()=>true)=>{let best=null,near=Infinity;for(const o of s.f){if(!kin(f,o)||!here(o)||!ok(o))continue;const l=len(sub(o.x,f.x));if(l<near){near=l;best=o}}return best}
  // Who you mean: the one you name, or the one who is asking you, or whoever is nearest.
  const mateOf=(f,x,act)=>{const o=Number.isInteger(x.mate)?s.f[x.mate]:null;if(o&&o!==f&&here(o)&&(kin(f,o)||act==='pact'||act==='repay'||act==='shake'))return o
    return s.f.find(o=>o!==f&&here(o)&&o.wish?.act===act&&o.wish.to===f.i&&s.time<o.wish.until)??(act==='give'?s.f.find(o=>kin(f,o)&&here(o)&&o.call):null)??nearest(f)}
  const both=(a,act)=>{const b=a.wish?.act===act&&s.time<a.wish.until?s.f[a.wish.to]:null;return b&&b.wish?.act===act&&b.wish.to===a.i&&s.time<b.wish.until?b:null}

  // ---- before anyone flies: what each one asked for
  function hands(u){
    // A person inside another body still has a say in it: their will comes first, the host's fills the rest.
    for(const a of s.f){const j=a.joined;if(!j||s.minds[j.with])continue;const x=u[j.with],h=u[a.i];u[a.i]={...h,move:len(x.move)>.05?x.move:h.move,boost:x.boost||h.boost,stroke:x.stroke??h.stroke,power:x.power??h.power,guard:x.guard||h.guard,gather:x.gather||h.gather}}
    for(const f of s.f){
      const x=u[f.i],act=x.act;f.giving=-1;f.mending=false
      if(f.within>=0){if(act==='part'||act==='join'&&!f.wasAct)part(s.f[f.within]);f.wasAct=act;u[f.i]={...x,move:[0,0,0],boost:false,stroke:null,guard:false,power:null,grab:null,throw:null,gather:false};continue}
      const ok=free(f)&&!x.power&&!x.stroke&&!x.guard,fresh=act!==f.wasAct;f.wasAct=act
      if(f.call&&!(ok&&act==='ask')){throwAll(f,here(f)&&f.down<=0&&s.phase==='fight'&&!held(f));if(x.power==='beam')u[f.i]={...x,power:null}}
      if(act==='ask'&&ok){if(!f.call)start(f);u[f.i]={...x,move:[0,0,0],boost:false,grab:null,throw:null,gather:false};continue}
      if(act==='mend'&&ok){const started=(f.mendGrace??0)===0&&fresh;f.mendGrace=3;f.mending=true;f.mendLook=x.gaze??f.ahead??f.face;if(started&&(f.chips.length>0||s.f.some(o=>kin(f,o)&&here(o)&&o.chips.length>0&&len(sub(o.x,f.x))<=48)))f.mendTapUntil=s.time+MEND_TAP_WINDOW;u[f.i]={...x,move:x.move.map(v=>v*.45),boost:false,grab:null,throw:null,gather:false};continue}
      if((f.mendGrace??0)>0&&ok&&!act&&!x.gather&&!x.grab&&!x.throw&&!x.pull&&!x.push&&!x.placing){f.mendGrace--;f.mending=true;if(x.gaze||f.ahead)f.mendLook=x.gaze??f.ahead;u[f.i]={...x,move:x.move.map(v=>v*.45),boost:false,grab:null,throw:null,gather:false};continue}
      f.mendGrace=0;f.mendHeld=0;f.mendDryTold=false;f.mendDryCharge=-1;if(!here(f)||f.down>0||held(f)||s.phase!=='fight')f.mendTapUntil=0
      if(act==='give'&&ok){const o=mateOf(f,x,'give');if(o){if(f.gaveTo!==o.i){f.gaveTo=o.i;say('give',f.x,{by:f.i,to:o.i})}f.giving=o.i;u[f.i]={...x,move:x.move.map(v=>v*.6),boost:false,gather:false}}continue}
      f.gaveTo=-1
      if(f.joined&&(act==='part'||act==='join'&&fresh)){part(f);continue} // the same key that made one makes two
      if(fresh&&(act==='tag'||act==='join'||act==='pact')&&s.phase==='fight'&&!f.out&&!f.seam&&!(act==='join'&&f.joined)){const o=mateOf(f,x,act);if(o){f.wish={act,to:o.i,until:s.time+WISH};say('wish',f.x,{by:f.i,to:o.i,act})}else say('alone',f.x,{by:f.i,act})}
      if(fresh&&(act==='repay'||act==='shake'))free_(f,act)
      const o=both(f,'join');if(o){const d=sub(o.x,f.x);u[f.i]={...u[f.i],move:unit(d),boost:len(d)>30,stroke:null,power:null,guard:false,grab:null}}
    }
    // He steers by his share of all that holds you. Your own will is always part of it.
    for(const q of s.pacts){const f=s.f[q.f],h=s.f[q.h],g=share.steer(q.k,u[f.i].move,u[h.i].move,[...ties.values()]);q.grip=g.grip;u[f.i]={...u[f.i],move:g.move}}
    return u
  }

  // ---- lend me your light
  const above=f=>add(f.x,[0,ABOVE,0])
  function start(f){const q=share.ask(share.choose({...f,x:above(f)},'ask'),s.time);if(!q.ok)return;f.call={light:q.light,sparks:[],k:0,next:(floor(s.time/(BEAT/2))+1)*BEAT/2,count:0,r:0,born:s.time};say('ask',f.x,{by:f.i})}
  function windowNear(at){for(let t=0;t<30;t++){const i=floor(r()*grid.cells.length);if((grid.cells[i]&7)!==1)continue;const XZ=grid.X*grid.Z,y=floor(i/XZ),q=i-y*XZ,p=middle(q%grid.X,y,floor(q/grid.X));if(len(sub(p,at))<190)return p}return null}
  function calls(dt){
    for(const f of s.f){const c=f.call;if(!c)continue
      const at=above(f);for(const q of c.sparks)q.age+=dt;c.sparks=c.sparks.filter(q=>q.age<.9)
      if(s.time<c.next)continue
      const now=s.time,{lights,ragged}=crowd(c.k++,c.count),gifts=[],sum=c.light.shares.reduce((n,q)=>n+q.joules,0),beat=c.next;c.next+=BEAT/2
      if(sum<TOP)for(let k=0;k<lights;k++)gifts.push({from:{id:'light '+(c.count+k),charge:WINDOW,cap:WINDOW*4,will:[{by:'light '+(c.count+k),act:'give',with:'#'+f.i}]},joules:WINDOW,at:max(0,floor(beat/BEAT+1e-6)*BEAT+ragged*(r()-.5)*2)})
      const all=gifts.length,mates=s.f.filter(o=>kin(f,o)&&o.giving===f.i);for(const o of mates)gifts.push({from:share.choose(o,'give',f),joules:min(o.charge,STREAM*BEAT/2),bond:tie(o,f),at:beat})
      const g=share.gather(c.light,gifts,now+.12);c.light=g.light
      let lent=0;for(const q of g.givers){const o=mates.find(o=>o.i===q.i&&q.i!==undefined);if(o){const gave=o.charge-q.charge;o.charge=q.charge;deed(o,f,gave/FULL)}else lent+=WINDOW-q.charge}s.atom.lent+=lent;c.count+=all
      for(let k=0;k<min(14,all);k++){const from=windowNear(at);if(from)c.sparks.push({from,age:-.1*r(),by:-1})}for(const o of mates)c.sparks.push({from:[...o.x],age:0,by:o.i})
      c.joules=share.ripe(c.light,now+.2);c.r=share.tight(c.light,now+.2);if(c.k%2)say('gift',at,{by:f.i,count:c.count,energy:c.joules,r:c.r})
    }
  }
  // Let go and it all goes out as one. Struck down first, it goes back to everyone who gave.
  function throwAll(f,whole){
    const c=f.call,now=s.time+1;f.call=null;const u=whole?share.use(c.light,f,TOP,now):null
    if(!u?.ok||u.joules<8e5){const mates=s.f.filter(o=>kin(f,o)),g=share.giveBack(c.light,mates);g.givers.forEach((q,k)=>{mates[k].charge=q.charge});pay(g.back+g.light.shares.reduce((n,q)=>n+q.joules,0));say('scatter',above(f),{by:f.i,count:c.count});return}
    pay(u.back+u.light.shares.reduce((n,q)=>n+q.joules,0));s.atom.home+=u.joules
    const o=w.foe(f),from=above(f),to=add(o.x,o.v,len(sub(o.x,from))/1200),dir=unit(sub(to,from)),energy=u.joules*2.4;f.p=add(f.p,dir,-energy/1200*.5)
    s.beams.push({by:f.i,from,dir,born:s.time,head:0,energy,paid:u.joules,homePaid:u.joules,done:0,hit:false,crowd:c.count,big:max(.3,min(2.6,energy/(price.beam*2.4)))});say('release',from,{by:f.i,...(o.i>=0?{to:o.i}:null),energy,count:c.count,r:u.r})
  }
  function gives(dt){
    for(const f of s.f){if(f.sip!==undefined&&f.sip<3e6)f.sip=share.breathe(f,dt).sip
      const o=f.giving>=0?s.f[f.giving]:null;if(!o||o.call)continue
      const g=share.give(share.choose(f,'give',o),o,STREAM*dt,tie(f,o));f.flow=g.ok?g.arrived/dt:0;if(!g.ok)continue
      f.charge=g.from.charge;o.charge=g.to.charge;o.sip=g.to.sip;pay(g.back);deed(f,o,g.deed.worth)}
  }

  // ---- trade places
  function swaps(){
    for(const a of s.f){
      const b=both(a,'tag');if(!b||b.i<a.i)continue;a.wish=b.wish=null;if(!here(a)||!here(b)||a.seam||b.seam)continue
      const g=share.tag(share.choose(a,'tag',b),share.choose(b,'tag',a),tie(a,b));if(!g.ok){say('alone',a.x,{by:a.i,act:'tag'});continue}
      drop(a);drop(b);const x=a.x,y=b.x;for(const [f,q] of [[a,g.a],[b,g.b]]){f.x=q.x;f.charge=q.charge;f.trail=[];f.step=null;f.jumped=s.tick}pay(g.back)
      for(const f of [a,b])if(f.down>0)f.down=min(f.down,.15) // out of reach at last, and back on your feet
      say('tag',mid(x,y),{by:a.i,to:b.i,from:x,into:y,energy:g.back});deed(a,b,.15)
    }
  }

  // ---- fire as one
  const mate=f=>f.draw?s.f.find(o=>kin(f,o)&&o.draw&&o.draw.at===f.draw.at&&len(sub(o.x,f.x))<60):null
  // Two who draw at the same one wait for each other, and cross their light ahead of them.
  function waits(f){const o=mate(f);if(!o)return false;const to=s.f[f.draw.at],at=ahead(f.x,o.x,add(to.x,to.v,len(sub(to.x,f.x))/1200));f.duo={with:o.i,at,until:s.time+.2};o.duo={with:f.i,at,until:s.time+.2};return o.draw.age<DRAW&&f.draw.age<DRAW*2}
  const aim=f=>f.duo&&s.time<f.duo.until?unit(sub(f.duo.at,f.x)):null
  function sent(f,b){if(f.duo&&s.time<f.duo.until)b.duo={with:f.duo.with,far:len(sub(f.duo.at,b.from)),until:s.time+.12}}
  function beams(dt){
    for(const b of s.beams){const d=b.duo;if(!d||b.done)continue
      if(s.time>d.until){b.duo=null;b.wait=false;continue}
      if(d.far-b.head>1200*dt+.1)continue;b.head=d.far;b.wait=true
      const c=s.beams.find(c=>c!==b&&c.duo?.with===b.by&&c.by===d.with&&c.wait&&!c.done);if(!c)continue
      const f=s.f[b.by],o=s.f[c.by],act=q=>({by:q.by,at:q.from,way:q.dir,joules:q.energy,reach:q.duo.far,since:s.time-.1,until:s.time+.1}),p=share.pair(act(b),act(c),tie(f,o));deed(f,o,.2)
      let paid=0,homePaid=0;for(const q of [b,c]){q.duo=null;q.wait=false;if(p){const qp=q.left??(q.paid??q.energy/2.4),qh=q.homePaid??0;paid+=qp*p.share;homePaid+=qh*p.share;q.energy*=1-p.share;q.left=qp*(1-p.share);if(q.homePaid!=null)q.homePaid=qh*(1-p.share)}}
      if(!p)continue;s.beams.push({by:f.i,also:o.i,from:p.at,dir:p.way,born:s.time,head:0,energy:p.joules,paid,homePaid,done:0,hit:false,r:p.r,big:max(.3,min(2.6,p.joules/(price.beam*2.4)))})
      for(const q of [b,c])if(q.energy<4e6)q.done=dt
      say('pair',p.at,{by:f.i,with:o.i,energy:p.joules,r:p.r,kind:'beam'})}
  }
  // Two blows on one body within a third of a second are one blow, as far as the two are in step.
  function landed(f,o,joules,at){
    const q=o.lastBlow,now=s.time;o.lastBlow={by:f.i,time:now,joules,at:[...at],way:unit(sub(o.x,f.x))};if(!q||q.by===f.i||now-q.time>1.4||!kin(f,s.f[q.by]))return
    const g=s.f[q.by],t=share.answer({by:g.i,at:q.time},{by:f.i,at:now});deed(f,g,.04+(t?.worth??0));if(now-q.time>.34)return
    const act=(by,z,t0)=>({by,at:z.at,way:z.way,joules:z.joules,kilos:400,reach:4,since:t0,until:t0+.35}),p=share.pair(act(g.i,q,q.time),act(f.i,o.lastBlow,now),tie(f,g));if(!p)return
    chip(o,BITE*.8*p.share,f.x,f.i);o.p=add(o.p,p.way,o.mass*70*p.share);shock(at,min(9e5,p.loose*.035),f.i);say('pair',at,{by:f.i,with:g.i,to:o.i,energy:p.joules+p.loose,r:p.r,kind:'blow'})
  }

  // ---- two become one, and two again
  function joins(){
    for(const a of s.f){
      const b=both(a,'join');if(!b||b.i<a.i||!here(a)||!here(b)||a.joined||b.joined||len(sub(a.x,b.x))>share.TOUCH)continue
      drop(a);drop(b);const g=share.merge(share.choose(a,'merge',b),share.choose(b,'merge',a),tie(a,b));a.wish=b.wish=null;if(!g.ok)continue
      const m=g.body;for(const f of [a,b]){f.act=null;f.guard=-1;f.seam=null;f.draw=null}
      a.joined={body:m,with:b.i,born:s.time};a.crew=2;a.x=m.x;a.p=m.p;a.v=m.v;a.mass=m.mass;a.charge=m.charge;a.cap=m.cap;a.sip=m.sip;a.down=0
      b.within=a.i;b.x=[...PARKED];b.p=[0,0,0];b.v=[0,0,0];b.charge=0;b.trail=[];for(const o of s.f)if(o.target===b.i)o.target=a.i
      say('join',a.x,{by:a.i,with:b.i,energy:m.charge,r:m.r});deed(a,b,.2)
    }
  }
  // Any one inside can end it, alone, whenever they like.
  function part(a){
    const j=a.joined;if(!j)return;const b=s.f[j.with],g=share.split({...j.body,x:a.x,p:a.p,v:a.v,mass:a.mass,charge:a.charge,sip:a.sip??0},b)
    drop(a);a.joined=null;a.crew=undefined;b.within=-1;for(const [f,q] of [[a,g.a],[b,g.b]]){f.x=q.x;f.p=q.p;f.v=q.v;f.mass=q.mass;f.charge=q.charge;f.cap=q.cap;f.sip=q.sip;f.trail=[];f.jumped=s.tick;f.wish=null;f.down=0}
    if(b.x[1]<1.5)b.x[1]=1.5;b.face=[...a.face];say('part',a.x,{by:a.i,with:b.i})
  }
  // A joined body whose armour breaks lets go of the one inside, and that one fights on.
  const broken=f=>{if(f.joined)part(f)}

  // ---- carry the pieces home
  const six=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],coat=[7,13,4]
  const placeOf=i=>{const XZ=grid.X*grid.Z,y=floor(i/XZ),q=i-y*XZ;return [q%grid.X,y,floor(q/grid.X)]}
  const seatOf=(f,c)=>{const side=[f.face[2],0,-f.face[0]];return add(add(add(f.x,side,(c.x-(coat[0]-1)/2)*.24),[0,1,0],(c.y-6)*.24),f.face,(c.z-(coat[2]-1)/2)*.24)}
  const stands=h=>{const [x,y,z]=placeOf(h);if(y===0)return true;return six.some(([a,b,c])=>{const nx=x+a,ny=y+b,nz=z+c;if(nx<0||ny<0||nz<0||nx>=grid.X||ny>=grid.Y||nz>=grid.Z)return false;const ni=nx+grid.X*(nz+grid.Z*ny);return grid.cells[ni]!==0&&!home.has(ni)})}
  const lay=(f,p)=>{f.charge=p.who.charge;f.p=p.who.p;f.v=p.who.v;pay(p.back);if(p.paid>0)s.total.paid+=p.paid}
  const tellDry=f=>{if(!f.mendDryTold&&s.time-(f.mendDryAt??-9)>=1.0){f.mendDryAt=s.time;say('mend-dry',f.x,{by:f.i})}f.mendDryTold=true;f.mendDryCharge=f.charge}
  const kiloOf=m=>materialOf(m).density*CELL*CELL*.02
  function mends(dt){
    let any=false;for(const f of s.f)if(f.mending||f.carries||s.time<(f.mendTapUntil??0))any=true;if(!any)return
    const brace=w.brace?.()??MEND_BRACE,room=w.room??L.age.length,pullStill=w.pullStill??w.pull
    for(const f of s.f){
      const tapOn=s.time<(f.mendTapUntil??0)&&here(f)&&f.down<=0&&!held(f)&&s.phase==='fight'
      if(!f.mending){
        if(f.carries){for(let n=0;n<L.n;n++)if(L.mode[n]===CARRIED&&L.by[n]===f.i){L.mode[n]=0;L.age[n]=0}f.carries=0}
      }else{
        f.mendHeld=min(30,(f.mendHeld??0)+dt)
        if(f.mendDryTold&&f.charge>(f.mendDryCharge??-1)+MEND_MIN){f.mendDryTold=false;f.mendDryCharge=-1}
        const win=mendWindow({held:f.mendHeld,active:true,charge:f.charge,tap:tapOn})
        let mine=0;for(let n=0;n<L.n;n++)if(L.mode[n]===CARRIED&&L.by[n]===f.i)mine++
        if(!win.hasLight){
          let dropped=false
          for(let n=0;n<L.n;n++)if(L.mode[n]===CARRIED&&L.by[n]===f.i){L.mode[n]=0;L.age[n]=0;dropped=true}
          f.carries=0;if(dropped)tellDry(f)
        }else{
          let dryNow=false
          if(mine<win.cap&&!f.mendDryTold&&(f.mendHeld<=dt*1.5||s.tick%2===0)){
            const picks=pickMendBatch({f,look:f.mendLook??f.face,reach:win.reach,minCos:win.minCos,want:min(win.cap-mine,5),grid,home,L,slabs:s.slabs,brokeAt:w.brokeAt,placeOf,middle,stands,spot:w.spot,canLiftMore:L.n<room-16})
            for(const item of picks){
              if(mine>=win.cap)break
              if(item.kind==='loose'){
                if(item.ref<L.n&&L.mode[item.ref]===0){
                  const j=item.ref*3,m=L.id[item.ref]&7,h=L.home[item.ref]
                  const pre=mendStep(f,{x:[L.x[j],L.x[j+1],L.x[j+2]],v:[L.v[j],L.v[j+1],L.v[j+2]],kilos:kiloOf(m),home:middle(...placeOf(h)),mat:m,cell:CELL},dt,{brace,reach:win.reach})
                  if(!pre.ok){if(pre.dry)dryNow=true;continue}
                  L.mode[item.ref]=CARRIED;L.by[item.ref]=f.i;L.age[item.ref]=0;mine++
                }
              }else if(item.kind==='home'){
                if(L.n<room-16&&grid.cells[item.ref]&&home.has(item.ref)){
                  const m=grid.cells[item.ref]&7,h=home.get(item.ref),p0=middle(...placeOf(item.ref)),hPos=middle(...placeOf(h)),kilos=kiloOf(m)
                  const pre=mendStep(f,{x:p0,v:[0,0,0],kilos,home:hPos,mat:m,cell:CELL},dt,{brace,reach:win.reach})
                  const liftNeed=kilos*(MEND_G*max(0,hPos[1]-p0[1])+18)
                  if(!pre.ok||f.charge<pre.paid+liftNeed){if(pre.dry||f.charge<pre.paid+liftNeed)dryNow=true;continue}
                  if(pullStill(...placeOf(item.ref))&&L.n>0){const idx=L.n-1;L.mode[idx]=CARRIED;L.by[idx]=f.i;L.age[idx]=0;mine++}
                }
              }else if(item.kind==='squatter'){
                if(L.n<room-16&&grid.cells[item.curIdx]&&home.has(item.curIdx)){
                  const m=grid.cells[item.curIdx]&7,sh=home.get(item.curIdx),p0=middle(...placeOf(item.curIdx)),kilos=kiloOf(m)
                  if(!grid.cells[sh]&&stands(sh)){
                    const hPos=middle(...placeOf(sh))
                    const pre=mendStep(f,{x:p0,v:[0,0,0],kilos,home:hPos,mat:m,cell:CELL},dt,{brace,reach:win.reach})
                    const liftNeed=kilos*(MEND_G*max(0,hPos[1]-p0[1])+18)
                    if(!pre.ok||f.charge<pre.paid+liftNeed){if(pre.dry||f.charge<pre.paid+liftNeed)dryNow=true;continue}
                    if(pullStill(...placeOf(item.curIdx))&&L.n>0){const idx=L.n-1;L.mode[idx]=CARRIED;L.by[idx]=f.i;L.age[idx]=0;mine++}
                  }else{
                    const pop=mendPopCost(f,{kilos,v:[0,0,0]},[0,8,0],{brace})
                    if(!pop.ok){if(pop.dry)dryNow=true;continue}
                    if(pullStill(...placeOf(item.curIdx))&&L.n>0){const idx=L.n-1;lay(f,pop);L.v[idx*3+1]=8;L.age[idx]=.2}
                  }
                }
              }else if(item.kind==='slab'&&w.shedSlab){
                const q=s.slabs[item.ref],bi=q?.blocks?.findIndex(b=>b.home===item.homeIdx)??-1
                if(bi>=0&&L.n<room-16){
                  const b=q.blocks[bi],m=b.id&7,p0=w.spot(q,b.o),hPos=middle(...placeOf(b.home)),kilos=kiloOf(m)
                  const pre=mendStep(f,{x:p0,v:[0,0,0],kilos,home:hPos,mat:m,cell:CELL},dt,{brace,reach:win.reach})
                  const liftNeed=kilos*(MEND_G*max(0,hPos[1]-p0[1])+18)
                  if(!pre.ok||f.charge<pre.paid+liftNeed){if(pre.dry||f.charge<pre.paid+liftNeed)dryNow=true;continue}
                  const idx=w.shedSlab(q,bi,f.i);if(idx>=0){L.age[idx]=0;mine++}
                }
              }
            }
          }
          for(let n=L.n-1;n>=0;n--){if(L.mode[n]!==CARRIED||L.by[n]!==f.i)continue
            const j=n*3,m=L.id[n]&7,h=L.home[n],q={x:[L.x[j],L.x[j+1],L.x[j+2]],v:[L.v[j],L.v[j+1],L.v[j+2]],kilos:kiloOf(m),home:middle(...placeOf(h)),mat:m,cell:CELL}
            const blocked=grid.cells[h]!==0&&!home.has(h)
            const g=blocked?null:mendStep(f,q,dt,{brace,reach:win.reach});L.age[n]+=dt
            if(g?.dry){L.mode[n]=0;L.age[n]=0;mine--;dryNow=true;continue}
            if(!g?.ok||L.age[n]>14){L.mode[n]=0;L.age[n]=0;mine--;continue}
            if(g.set){
              if(grid.cells[h]!==0){
                if(!home.has(h)||L.n>=room||!w.evict){L.mode[n]=0;L.age[n]=0;mine--;continue}
                const ev=mendPopCost(g.who,{kilos:kiloOf(grid.cells[h]&7),v:[0,0,0]},[0,2,0],{brace})
                if(!ev.ok){if(ev.dry)dryNow=true;L.mode[n]=0;L.age[n]=0;mine--;continue}
                if(!w.evict(h)||!letBlock(n)){L.mode[n]=0;L.age[n]=0;mine--;continue}
                lay(f,{who:ev.who,paid:g.paid+ev.paid,back:g.back+ev.back})
              }else{
                if(!letBlock(n)){L.mode[n]=0;L.age[n]=0;mine--;continue}
                lay(f,g)
              }
              mine--;f.fixed=(f.fixed??0)+1;if(s.time-(f.setAt??-1)>.09){f.setAt=s.time;say('set',q.home,{by:f.i,mat:m})}
            }else{
              lay(f,g);for(let k=0;k<3;k++){L.x[j+k]=g.piece.x[k];L.v[j+k]=g.piece.v[k]}
            }
          }
          if(dryNow&&mine===0)tellDry(f)
          f.carries=max(0,mine)
        }
      }
      // Armour plates: holding Mend puts friends' first then yours; tapping Mend on your own hurt finishes bringing your plates home.
      if(f.mending||tapOn){
        const pWin=mendWindow({held:f.mendHeld,active:f.mending,charge:f.charge,tap:tapOn})
        const pReach=max(48,pWin.reach)
        if(!pWin.hasLight){
          if(f.chips.length>0||s.f.some(o=>kin(f,o)&&here(o)&&o.chips.length>0&&len(sub(o.x,f.x))<=pReach))tellDry(f)
          f.mendTapUntil=0
        }else{
          const ordered=[...s.f].sort((a,b)=>f.mending?(a===f)-(b===f):(b===f)-(a===f))
          let n=0,dryChip=false
          for(const o of ordered){if(!(o===f||kin(f,o))||!here(o))continue
            for(let k=o.chips.length-1;k>=0&&n<8;k--){const c=o.chips[k];if(len(sub(c.x,f.x))>pReach||c.age<.12)continue;const to=seatOf(o,c.cell);if(len(sub(to,f.x))>pReach)continue;n++
              const g=mendStep(f,{x:c.x,v:c.carry??c.v??[0,0,0],kilos:.8,home:to,mat:c.id&7,cell:.19},dt,{brace,reach:pReach,snap:.65})
              if(g.dry){dryChip=true;break}
              if(!g.ok)continue
              c.carried=s.tick;lay(f,g);if(g.set||len(sub(to,c.x))<.65){o.armour.set(c.cell.x,c.cell.y,c.cell.z,c.id);o.chips.splice(k,1);f.fixed=(f.fixed??0)+1;if(o!==f)deed(f,o,.05);if(s.time-(f.setAt??-1)>.09){f.setAt=s.time;say('set',to,{by:f.i,to:o.i,mat:1})}}else{c.x=g.piece.x;c.carry=g.piece.v;c.still=false;c.v=[0,0,0]}}
            if(dryChip)break}
          if(dryChip){tellDry(f);f.mendTapUntil=0}
          else if(!f.mending&&!ordered.some(o=>(o===f||kin(f,o))&&here(o)&&o.chips.some(c=>len(sub(c.x,f.x))<=pReach&&len(sub(seatOf(o,c.cell),f.x))<=pReach)))f.mendTapUntil=0
        }
      }
    }
  }
  // Nothing loose near by: pick up a block that lies in the wrong place.
  function lift(f){for(const [i] of home){const p=middle(...placeOf(i)),h=home.get(i);if(len(sub(p,f.x))<26&&!grid.cells[h]&&stands(h)&&L.n<L.age.length){w.pull(...placeOf(i));return L.mode[L.n-1]===0?L.n-1:-1}}return -1}

  // ---- light on the ground
  function spill(o,joules){if(s.motes.length>=MOTES)return;const g=share.spill(o,joules);if(!g.ok||g.mote.joules<2e5)return;o.charge=g.body.charge;const a=r()*2*PI;s.motes.push({...g.mote,x:[...o.x],v:[Math.cos(a)*16,9,Math.sin(a)*16],age:0});say('spill',o.x,{by:o.i,energy:g.mote.joules})}
  function motes(dt){
    for(const m of s.motes){m.age+=dt;m.v=m.v.map(v=>v*(1-min(1,dt*1.6)));const x=add(m.x,m.v,dt);if(!w.solid(x)&&x[1]>1.6)m.x=x
      if(m.age>.5)for(const f of s.f){if(!here(f)||abs(f.x[0]-m.x[0])>share.TOUCH)continue;const g=share.pick(f,m);if(!g.ok)continue;f.charge=g.body.charge;f.sip=g.body.sip;m.joules=g.mote?g.mote.joules:0;if(!m.said){m.said=true;say('pick',m.x,{by:f.i,from:Number(m.of.slice(1)),energy:m.joules})}}
      if(m.age>14){pay(m.joules);m.joules=0}}
    s.motes=s.motes.filter(m=>m.joules>1)
  }

  // ---- the pact, which is quick, and has a hand on it
  function pacts(){
    for(const a of s.f){const b=both(a,'pact');if(!b||b.i<a.i)continue;a.wish=b.wish=null;const [h,f]=a.charge>=b.charge?[a,b]:[b,a];if(f.joined||h.joined||s.pacts.some(q=>q.f===f.i))continue
      const g=share.pact(share.choose(h,'pact',f),share.choose(f,'pact',h),min(1.6e7,h.charge*.6));if(!g.ok)continue
      h.charge=g.lender.charge;f.charge=g.borrower.charge;f.cap=g.borrower.cap;f.under=g.borrower.under;s.pacts.push({k:g.pact,h:h.i,f:f.i,grip:0});say('pact',f.x,{by:h.i,to:f.i,energy:g.pact.lent})}
  }
  function free_(f,act){
    const q=s.pacts.find(q=>q.f===f.i);if(!q)return;const h=s.f[q.h],me=share.choose(f,act,h)
    const g=act==='shake'?share.shake(q.k,h,me,[...ties.values()]):share.repay(q.k,me,h,f.charge*.5);if(!g.ok){say('alone',f.x,{by:f.i,act});return}
    settle(q,g,act)
  }
  function settle(q,g,act){const f=s.f[q.f],h=s.f[q.h];h.charge=g.lender.charge;f.charge=g.borrower.charge;f.cap=g.borrower.cap;pay(g.back);q.k=g.pact;if(!g.pact){f.under=null;f.cap=undefined;s.pacts=s.pacts.filter(p=>p!==q);say('unbound',f.x,{by:f.i,to:h.i,act})}}

  function step(dt){
    gives(dt);calls(dt);swaps();joins();mends(dt);if(s.motes.length)motes(dt);pacts()
    if(s.tick%12===0&&ties.size)for(const [k,t] of ties)ties.set(k,share.fade(t,dt*12))
  }
  // The fight is over, or someone is moving bodies by hand: everything borrowed goes back.
  function clear(){for(const f of s.f){if(f.call)throwAll(f,false);if(f.joined)part(f);f.wish=null;f.giving=-1;f.mending=false;f.mendHeld=0;f.mendGrace=0;f.mendTapUntil=0;f.mendDryAt=-9;f.mendDryTold=false;f.mendDryCharge=-1;f.duo=null}mends(0);for(const m of s.motes)pay(m.joules);s.motes=[]
    for(const q of [...s.pacts]){const h=s.f[q.h],g=share.repay(q.k,share.choose(s.f[q.f],'repay',h),h,q.k.owed);if(g.ok)settle(q,g,'repay');else{s.f[q.f].cap=undefined;s.f[q.f].under=null}}s.pacts=[]}

  // ---- a machine friend. It watches the others the way a good friend does.
  function mind(i,m,out,seen){
    const f=s.f[i];if(s.phase!=='fight'||f.within>=0){return f.within>=0&&s.time>(m.until??0)&&r()<.01?{...out,act:'part'}:out}
    if(f.seam||f.draw||out.gather)return out
    const foe=f.target>=0?seen.f[f.target]:null,far=foe?len(sub(foe.x,f.x)):1e9,calm=!foe||far>38&&!(foe.live&&far<110)
    if(f.joined){if(s.time-f.joined.born>9+i%3*2)return {...out,act:'part'};return out}
    // Keep on with what was begun, while it is still safe.
    if(m.busy){const b=m.busy;if(s.time<b.until&&calm&&f.down<=0&&b.go())return {...out,act:b.act,mate:b.mate,move:b.move?.()??[0,0,0],boost:false,stroke:null,power:null,guard:false,grab:null};m.busy=null;m.idle=s.time+3+6*r()}
    for(const o of s.f){ // someone is asking me
      if(!kin(f,o)||!here(o))continue
      if(o.wish?.to===i&&s.time<o.wish.until&&f.wish?.act!==o.wish.act&&o.wish.act!=='pact'&&r()<.2){m.until=s.time+6+5*r();return {...out,act:o.wish.act,mate:o.i,stroke:null,power:null}}
      if(o.call&&f.charge>3e6&&calm&&len(sub(o.x,f.x))<200&&r()<.06){m.busy={act:'give',mate:o.i,until:s.time+3,go:()=>!!o.call&&f.charge>1e6};return out}
      if(o.draw&&o.draw.at===f.target&&o.draw.age<.2&&f.charge>=price.beam&&f.down<=0&&len(sub(o.x,f.x))<58&&r()<.05)return {...out,power:'beam',stroke:null}
      if(f.down>0&&f.down<.6&&o.charge>6e6&&o.down<=0&&len(sub(o.x,f.x))<150&&r()<.01)return {...out,act:'tag',mate:o.i}
    }
    if(s.tick%24!==i%24||s.time<(m.idle??4))return out
    const o=nearest(f),gap=o?len(sub(o.x,f.x)):1e9
    if(o&&calm&&gap<58&&f.charge>1.1e7&&o.charge<f.charge*.55&&r()<.6){m.busy={act:'give',mate:o.i,until:s.time+1.6,go:()=>f.charge>5e6&&o.charge<f.charge*1.3&&here(o)};return out}
    if(o&&calm&&o.chips.length>12&&gap<26&&f.charge>4e6&&r()<.3){m.busy={act:'mend',until:s.time+3,go:()=>f.charge>2e6,move:()=>unit(sub(o.x,f.x)).map(v=>v*.7)};return out}
    if(o&&!o.joined&&gap<70&&bondOf(f,o)>.12&&f.charge+o.charge>1.6e7&&r()<.12)return {...out,act:'join',mate:o.i}
    if(calm&&far>85&&r()<.05){const until=s.time+3.5+3*r();m.busy={act:'ask',until,go:()=>true};return out}
    if(calm&&far>60&&L.n>20&&r()<.05){m.busy={act:'mend',until:s.time+2.6,go:()=>f.charge>1e6};return out}
    return out
  }
  // Everything the picture and the sound may want to know.
  const look=()=>({now:s.time,
    bonds:[...ties].map(([k,t])=>({a:floor(k/64),b:k%64,r:t.r,hold:t.hold,pull:share.pull(t)})),
    gives:s.f.filter(f=>f.giving>=0&&here(f)).map(f=>({from:f.i,to:f.giving,rate:f.flow??0,r:bondOf(f,s.f[f.giving]),call:!!s.f[f.giving].call})),
    calls:s.f.filter(f=>f.call).map(f=>({by:f.i,at:above(f),joules:f.call.joules??0,count:f.call.count,r:f.call.r,sparks:f.call.sparks,age:s.time-f.call.born})),
    joined:s.f.filter(f=>f.joined).map(f=>({by:f.i,with:f.joined.with,r:f.joined.body.r,age:s.time-f.joined.born})),
    wishes:s.f.filter(f=>f.wish&&s.time<f.wish.until).map(f=>({by:f.i,...f.wish})),motes:s.motes,
    pacts:s.pacts.map(q=>({h:q.h,f:q.f,owed:q.k.owed,grip:q.grip})),carried:s.f.filter(f=>f.carries||f.mending).map(f=>f.i)
  })
  const print=(mix,h)=>{for(const f of s.f){h=mix(h,Math.round((f.mendHeld??0)*1e3));h=mix(h,f.mendGrace??0);h=mix(h,f.carries??0);h=mix(h,(s.time<(f.mendTapUntil??0)?1:0)|(f.mendDryTold?2:0))}return h}
  return  keep_({hands,step,beams,waits,aim,sent,landed,spill,broken,clear,mind,look,deed,work,leave,pull:(a,b)=>share.pull(tie(a,b)),bond:(a,b)=>tie(a,b)?.hold?tie(a,b).r:undefined,CARRIED,print},()=>({set:[w],held:[s,FULL,BITE,price,CELL,say,chip,shock,cast,drop,grid,home,L,touch,middle,letBlock,DRAW,r,ties,left,six,coat]}),v_=>{[w]=v_})
}
