// A well in the fight: how you put it, how heavy you make it, and what falls into it. The law is well.law.mjs.
//
// What the hands say, each step, and nothing else is read here:
//   power    'well' on the step the button goes down
//   placing  true while it is down
//   gaze     a direction from your body to where you look, if the hands have one
//   move     while you hold: along your look it sends the place farther or brings it nearer, across it you still fly, slower
// Down: it hangs where you look and your own light runs into it (f.star). Up: it opens there. Nothing is paid before it opens, and
// somebody who strikes you down ends it. With no `placing` at all (a story's turn, an older pad) it opens at once toward the one you fight.
// What it keeps: f.star {J,m,far,dir,at,age}, f.starred (a state of well.law.mjs), and more on every well in s.wells: m, J, axis.
import {keep as keep_} from './kept.mjs'
import {WELL,PRICE,STATES,weightOf,softOf,lives,loads,openAt,gAt,pullAt,clockAt,firstWall,move,holds,begins,swirl} from './well.law.mjs'
const {min,max,hypot,abs,cos,sin,PI,cbrt,exp,floor}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[0,0,1]}
export const HANDS=Object.freeze({
  meets:.97,   // cosine: look this near to the one you fight and it hangs at their distance (14 degrees)
  tears:95,    // m/s²: from here a wall gives, block by block
  lifts:24,    // m/s²: from here a car stands up and goes. It only has its own weight to hold it
  clear:5,     // m: it hangs this far before a wall or a floor
  swirls:1.5,  // 1/s: how quickly what falls in learns to go round
  sees:.3,     // s before a machine has seen where you hold it
  dodges:.7})  // how often it then gets out of the way

export function makeWells(w){
  const {s,L,say,foe,pals,solid,free,lift,placeOf,seen,shock,machine,mild=()=>false,dice:r,step:STEP,struck=()=>{},refuse=()=>{}}=w

  for(const f of s.f){f.star=null;f.starred=0;f.fears=null;f.asked=false}
  const free_=f=>s.phase==='fight'&&f.down<=0&&!f.out&&!f.wind&&!f.pour&&!f.seam&&!f.hold&&!f.step&&!(f.within>=0)&&!f.heldBy?.length
  const lead=(f,o)=>{const d=sub(o.x,f.x);return add(d,o.v,seen(len(d)))}
  const keep=(f,p)=>[p[0],f.x[1]<3?p[1]:max(3,p[1]),p[2]] // over ground it stays above it. Everywhere else it hangs where you look: a power works in every place you can be
  // Where it hangs: along your look, as far as you sent it, and never inside a wall or the ground.
  function hang(f,q){const wall=firstWall(f.x,q.dir,solid,q.far+HANDS.clear);q.at=keep(f,add(f.x,q.dir,max(0,min(q.far,wall-HANDS.clear))));q.wall=wall<q.far+HANDS.clear?wall-HANDS.clear:null}

  function starts(f,o,x){
    const to=o.i>=0?lead(f,o):null,dir=x.gaze??(to?unit(to):unit(f.face)),meets=to&&dot(unit(to),dir)>HANDS.meets
    f.star={J:PRICE,m:1,far:max(WELL.near,min(WELL.far,meets?len(to):x.gaze?min(60,firstWall(f.x,dir,solid,66)-HANDS.clear):60)),dir,at:[...f.x],age:0,moved:false,on:meets?o.i:-1}
    if(machine(f))f.star.until=s.time+.55+(mild(f.i)?.9:.5)*r()
    f.act=null;f.guard=-1;f.draw=null;hang(f,f.star);say('well-held',f.x,{by:f.i,place:[...f.star.at]})
  }
  function opens(f){
    const q=f.star;f.star=null;const J=min(q.J,f.charge);if(J<PRICE*.999){say('well-lost',f.x,{by:f.i});return null}
    f.charge-=J;const m=weightOf(J),o=foe(f),h={by:f.i,at:[...q.at],born:s.time,life:lives(m),m,J,fed:0,homeFed:0,axis:unit([-.42*q.dir[0],1,-.42*q.dir[2]])};s.wells.push(h);say('well',f.x,{by:f.i,...(o.i>=0&&s.f.length>2?{to:o.i}:null),energy:J,place:[...h.at],m});return h
  }

  // Before anybody moves: what holding it does to the rest of the body, and what a machine makes of all this.
  function hands(u){
    for(const f of s.f){
      let x=u[f.i];const bot=machine(f),o=foe(f)
      if(f.asked){f.asked=false;x=u[f.i]={...x,power:'well'}}
      if(bot)x=u[f.i]=thinks(f,o,x)
      const asked=x.power==='well',may=free_(f)&&f.charge>=PRICE,was=f.starred
      if(asked&&x.placing!==true){u[f.i]={...x,power:null};if(was===0){if(f.charge<PRICE||f.down>0||s.phase!=='fight')refuse(f);else{starts(f,o,x);opens(f)}}continue}
      if(asked&&was===0&&f.charge<PRICE)refuse(f)
      const now=holds(was,{down:x.placing===true,asked,may,late:!!f.star&&f.star.age>WELL.holds,struck:!!f.star&&!free_(f)});f.starred=now
      if(begins(was,now))starts(f,o,x)
      if(was===STATES.held&&now!==STATES.held){if(free_(f))opens(f);else{f.star=null;say('well-lost',f.x,{by:f.i})}}
      if(now===STATES.held)u[f.i]=aims(f,o,x);else if(asked)u[f.i]={...x,power:null}
    }
  }
  const busy=x=>({...x,boost:false,gather:false,guard:false,stroke:null,power:null,grab:null,throw:null,pouring:false})
  function late(u){for(const f of s.f){if(!f.star&&u[f.i].power==='well'){f.asked=true;u[f.i]={...u[f.i],power:null}}if(f.star)u[f.i]=busy(u[f.i])}} // whatever another rule put back in, and a well one of them asked for: that one begins on the next step
  function aims(f,o,x){
    const q=f.star,g=x.gaze??(o.i>=0?unit(lead(f,o)):q.dir),flat=hypot(g[0],g[2])>.3?unit([g[0],0,g[2]]):g,push=dot(x.move,flat),k=1-exp(-STEP*18)
    q.dir=unit(add(q.dir.map(v=>v*(1-k)),g,k))
    if(abs(push)>.12){q.moved=true;if(q.wall!==null&&push<0)q.far=min(q.far,q.wall);q.far=move(q.far,push,STEP)}
    else if(!q.moved&&o.i>=0){const d=lead(f,o);if(dot(unit(d),q.dir)>HANDS.meets){q.far+=(max(WELL.near,min(WELL.far,len(d)))-q.far)*(1-exp(-STEP*9));q.on=o.i}else q.on=-1}
    return busy({...x,move:add(x.move,flat,-push).map(v=>v*WELL.still)})
  }
  // A machine holds it too, so you see the ring round you before it opens. And it sees yours.
  function thinks(f,o,x){
    if(f.star)return {...x,placing:s.time<f.star.until&&o.i>=0,gaze:o.i>=0?unit(lead(f,o)):undefined,power:null}
    if(x.power==='well')return free_(f)&&f.charge>=PRICE&&f.starred===0?{...x,placing:true}:{...x,power:null}
    const near=s.f.find(e=>e.i!==f.i&&e.star&&e.star.age>HANDS.sees&&!pals(e.i,f.i)&&len(sub(e.star.at,f.x))<softOf(e.star.m)*1.8)
    if(!near){f.fears=null;return x}
    if(f.fears?.of!==near.i){const d=sub(f.x,near.star.at),k=r()<.5?1:-1,go=r()<HANDS.dodges*(mild(f.i)?.55:1);f.fears={of:near.i,go,way:unit(add([d[2]*k*.8,abs(d[1])*.4+6,-d[0]*k*.8],d))}}
    return f.fears.go&&f.down<=0&&!f.act?{...x,move:f.fears.way,boost:true,gather:false,stroke:null}:x
  }

  // After everybody moved: it follows your look, and your light goes on running into it.
  function step(dt){
    for(const f of s.f)if(f.star){const q=f.star;q.age+=dt;q.J=loads(q.J,dt,f.charge);q.m=weightOf(q.J);hang(f,q)}
    for(const h of s.wells){if(h.gone)continue
      if(s.tick%4===0)tears(h)
      if(s.tick%12===3)stands(h)
    }
    if(s.wells.length)for(const q of s.slabs){const a=pullAt(s.wells,q.at,s.time),g=len(a);if(g<1)continue;q.v=add(q.v,a,dt);q.spin+=(min(5,g*.012)-q.spin)*min(1,dt*2);for(const h of s.wells)q.v=round(h,q.at,q.v,dt)}
  }
  // What falls in is turned until it goes round. Nothing is stopped.
  function round(h,x,v,dt){const out=sub(x,h.at),l=len(out),R=softOf(h.m);if(l>R*2.4||l<.5)return v;const t=swirl(h,out),k=min(1,dt*HANDS.swirls*(1-l/(R*2.4))*openAt(h,s.time-h.born));return [0,1,2].map(i=>v[i]+(t[i]-v[i])*k)}
  // A wall gives where the pull is stronger than it is. From the well outward, the first stone in the way.
  function tears(h){
    const k=openAt(h,s.time-h.born);if(k<.5)return
    const most=6+4*h.m,far=softOf(h.m)*3.2
    for(let n=0;n<most;n++){
      const a=r()*2*PI,y=2*r()-1,c=Math.sqrt(1-y*y),d=[cos(a)*c,y,sin(a)*c],l=firstWall(h.at,d,solid,far);if(l>=far)continue
      const g=gAt(h.m,l)*k;if(g<HANDS.tears||r()>g/420)continue
      const p=add(h.at,d,l+.2),t=swirl(h,sub(p,h.at));free(p,add(t.map(v=>v*.55),d,-6-10*r()))
    }
  }
  function stands(h){ // cars, lamps and signs only have their weight to hold them
    for(const t of s.things??[])if(t.cells?.length&&s.grid.cells[t.cells[0].i]){const at=placeOf(t.cells[0].i);if(len(sub(at,h.at))>140)continue;if(len(pullAt([h],at,s.time))<HANDS.lifts)continue;const q=lift(t.cells,t.kind,h);if(q)q.v=[0,9,0]}
  }

  // One loose block at x, moving v: what this step adds.
  function stone(j,dt){
    const x=[L.x[j],L.x[j+1],L.x[j+2]];let v=add([L.v[j],L.v[j+1],L.v[j+2]],pullAt(s.wells,x,s.time),dt);for(const h of s.wells)v=round(h,x,v,dt)
    L.v[j]=v[0];L.v[j+1]=v[1];L.v[j+2]=v[2]
  }
  function body(f,dt){for(const h of s.wells){const a=pullAt([h],f.x,s.time);f.p=add(f.p,a,f.mass*dt*(h.by===f.i||pals(h.by,f.i)?WELL.own:1))}}
  const clock=f=>s.wells.length?clockAt(s.wells,f.x,s.time):1

  // The end: it lets go of everything at once.
  function ends(){
    for(const h of s.wells){if(s.time-h.born<=h.life)continue
      const m=h.m??1,fed=max(0,h.fed??0),homeAdd=max(0,fed-max(0,h.homeFed??0)),k=cbrt(m),R=26*k,burst=3.5e6*m+fed,boost=1+min(1.5,fed/(2*PRICE));shock(h.at,burst,h.by)
      for(let n=0;n<L.n;n++){const d=[L.x[n*3]-h.at[0],L.x[n*3+1]-h.at[1],L.x[n*3+2]-h.at[2]],l=len(d);if(l<R){const g=(60+70*r())*boost;for(let q=0;q<3;q++)L.v[n*3+q]+=d[q]/max(1,l)*g}}
      for(const q of s.slabs){const d=sub(q.at,h.at),l=len(d);if(l<R)q.v=add(q.v,unit(d),50*boost)}
      for(const f of s.f){const d=sub(f.x,h.at),l=len(d);if(l<30*k){f.p=add(f.p,unit(d),f.mass*(200-5*l/k)*boost);if(f.i!==h.by&&!pals(h.by,f.i))struck(f,h,l/k,k)}}
      if(homeAdd>0&&s.atom)s.atom.home+=homeAdd
      s.total.returned=(s.total.returned??0)+fed
      say('collapse',h.at,{by:h.by,energy:burst,fed,m});h.fed=0;h.homeFed=0;h.gone=true}
    s.wells=s.wells.filter(h=>!h.gone)
  }
  function reset(){for(const f of s.f){f.star=null;f.starred=0;f.fears=null}}
  const print=(mix,h)=>{for(const f of s.f)if(f.star)for(const v of [...f.star.at,f.star.J/1e3])h=mix(h,Math.round(v*1e3));for(const q of s.wells)for(const v of [...q.at,q.m??1,(q.fed??0)/1e3,(q.homeFed??0)/1e3])h=mix(h,Math.round(v*1e3));return h}
  return keep_({hands,late,step,stone,body,clock,ends,reset,print,busy:f=>!!f.star},()=>({set:[],held:[s,L,r]}),()=>{}) // its own dice go into every copy of the fight
}
