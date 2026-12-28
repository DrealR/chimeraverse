// The light that does not end, joined to the arena. The numbers are last.law.mjs, the planet's clock is crack.mjs.
//
// What the hands say is what they say for the big beam, and nothing new: fill and beam held. Keep holding when your hands are full and the rest of you follows.
// What it keeps, all of it plain and all of it in `s`, so a moment can be put back whole:
//   s.f[i].last   null, or {phase, age, J, dir, ...}   pours · all · hush · sends · meets · empty
//   s.endless     the lights on their way: {by, from, dir, age, lasts, energy, far, tail, hit, met}
//   s.broken      one place for each world of voyage.mjs, the same list for every arena: null, or the state crack.mjs reads
//   s.lasts       the book, in joules
import {FULL,GAIN,LEAST,HOLD,REST,ARMS,HUSH,LASTS,WIDE,CUT,EMPTY,DEAD,OUT,head,tail,worldTakes,breaks,bodyTakes,fallSpeed,share} from './last.law.mjs'
import {tick,gone,pierce,COLUMNS,TURN,WHITE,BACK} from './crack.mjs'
import {LOAD,PRICE,styleOf} from '../pour.law.mjs'
import {carried} from './ride.mjs'
import {FREE,PUSH,wants,weak,nudge} from './way-out.mjs'
import {makeToll,meetsGuest} from './toll.mjs'
const {min,max,hypot,floor,sin,sqrt,abs}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[0,0,1]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const odd=n=>{const v=sin(n*127.1+3.7)*43758.5453;return v-floor(v)}
export const GIVES=8e6 // J/s somebody can give back to a planet
export const BESIDE=2.6 // radii from its middle: where you hang when it is gone
export const nothingBroken=n=>Array.from({length:n},()=>null)

export function makeBreaker(w){
  const {s,say,opt,home=0,grid,free,chip,shock,rise,clash,release=()=>{},still=()=>{},tough=()=>1,full=()=>1,sore=70,CELL,X,Y,Z,BITE}=w
  const worlds=opt.worlds,zero=opt.zero??(()=>worlds[home].top),owns=opt.owns??(()=>true),sky=!!s.aloft
  s.endless=[];s.broken=opt.broken??nothingBroken(worlds.length);s.lasts={paid:0,bodies:0,blocks:0,worlds:0,flown:0,back:0,lost:0,given:0,flying:0};for(const f of s.f){f.last=null;f.heals=-1}
  const book=s.lasts,centre=k=>sub(worlds[k].at,zero()),machine=f=>!!s.minds[f.i]&&!s.flown[f.i],inTown=p=>abs(p[0])<X*CELL/2&&abs(p[2])<Z*CELL/2&&p[1]>=0&&p[1]<Y*CELL
  const cx=v=>floor(v/CELL+X/2),cy=v=>floor(v/CELL),cz=v=>floor(v/CELL+Z/2),peek=(x,y,z)=>x>=0&&y>=0&&z>=0&&x<X&&y<Y&&z<Z?grid.get(x,y,z):0
  const within=f=>!!rise?.state.S.inside?.[f.i],truly=e=>rise?.line?.(e.by,e.from,e.dir)??e // inside a world or outside it (layers.mjs), and a line as it really runs
  const near=k=>sky||k!==home?max(.12,1/(1+max(0,len(centre(k))-worlds[k].R)/16000)):1
  const toll=makeToll({s,say,chip,shock,full,sore,white:WHITE,inside:within,real:f=>within(f)&&rise?.line?rise.line(f.i,f.x,[0,1,0]).from:f.x}),guests=opt.guests??[] // what a break costs (toll.mjs)
  // The big beam at a guest's world: it ends on the skin.
  const holds=(by,at,m,dir,energy)=>say('world-holds',at,{by,name:m.g.name,centre:m.at,R:m.g.R,dir:[...dir],energy,strength:min(1,energy/3e7)})
  function rests(dt){for(const b of s.beams){if(b.done||b.wait||!(b.head>0)||!b.from||f_(b))continue;const r=truly(b),m=meetsGuest(r,guests,zero(),pierce);if(m&&b.head>=m.d){b.done=dt;holds(b.by,add(b.from,b.dir,m.d),m,b.dir,b.energy??0)}}}
  const f_=b=>within(s.f[b.by]??{}) // from inside a world's air no beam of this kind gets that far
  // How far below somebody the first floor is.
  function over(x){
    if(sky)return 1e9;if(s.f.some(f=>f.x===x&&within(f)&&hypot(x[0],x[2])>150))return max(0,x[1]-1.5)
    const out=hypot(x[0],x[2]);if(out>150){let h=1e9;for(const k of worlds.keys())h=min(h,len(sub(x,centre(k)))-worlds[k].R-1.5);return max(0,h)}
    for(let y=min(Y-1,cy(x[1]-1.2));y>=0;y--)if(peek(cx(x[0]),y,cz(x[2])))return max(0,x[1]-(y+1)*CELL-1.5)
    return max(0,x[1]-1.5)
  }

  // ---- pouring in. pour.mjs asks here on every step of a wind-up. false: go on as you know it. true: this one is mine. 'go': let go, your arms give way
  function winds(f,dt){
    const w=f.wind,had=f.load*LOAD,full=f.load>=.999,dry=f.charge-had<1
    if(!f.last){
      if(machine(f)||f.charge<LEAST||!(full||dry)||s.phase!=='fight')return false
      w.over=(w.over??0)+dt;if(w.over<HOLD)return dry
      f.last={phase:'pours',age:0,J:had,dir:[...w.dir],down:f.down}
    }
    const l=f.last;l.age+=dt;l.dir=[...w.dir];l.down=f.down
    if(l.phase==='pours'){l.J=min(f.charge,l.J+max(1e6,f.charge-had)*dt/REST);if(l.J>=f.charge-1){l.phase='all';l.age=0;l.J=f.charge;say('all-in',f.x,{by:f.i,energy:l.J,strength:share(l.J),dir:[...l.dir]})}return true}
    l.J=f.charge;return l.age>=ARMS?'go':true
  }
  // Let go. Not all of it in yet: it is the big beam. All of it: one dark breath, and then this.
  function lets(f){
    const l=f.last;if(!l)return false;if(l.phase!=='all'){f.last=null;return false}
    f.last={phase:'hush',age:0,J:f.charge,dir:unit(f.wind?.dir??l.dir),down:f.down,at:[...f.x]};say('hush',f.x,{by:f.i,dir:[...f.last.dir],lasts:HUSH,energy:f.charge,strength:share(f.charge)});return true
  }
  // ---- before anyone moves. Called once before the climb reads the hands and once after the beams have. The second time a machine may step aside.
  function hands(u,late=false){
    for(const f of s.f){const l=f.last,x=u[f.i];if(!l||!x)continue;if(!late){l.push=!machine(f)&&(wants(x.move)||!!x.boost||!!x.jobs?.boost||!!x.jobs?.jump);l.askedUp=!machine(f)&&(x.move[1]>.35||!!x.jobs?.jump||!!x.jobs?.rise||Array.isArray(x.jobs)&&(x.jobs.includes('jump')||x.jobs.includes('rise'))||Array.isArray(x.on)&&(x.on.includes('jump')||x.on.includes('rise')))}
      if(l.phase==='pours'||l.phase==='all'){if(!late)u[f.i]={...x,move:x.move.map(v=>v*.25),boost:false,power:null}}
      else if(l.phase==='hush'||l.phase==='sends')u[f.i]={...x,...idle(x),move:[0,0,0],gather:false}
      else if(l.phase==='empty')u[f.i]={...x,...idle(x),...weak(x,l.age,{slow:EMPTY.slow,late,run:rises(f),up:rises(f)||!!f.swim?.low}),gather:l.age>1&&x.gather===true}
    }
    if(!late)for(const f of s.f)if(u[f.i]?.act==='give'){const k=heals(f);if(k>=0){f.heals=k;u[f.i]={...u[f.i],act:null,gather:false}}}
    if(late)for(const o of s.f){if(!machine(o)||o.down>0||o.seam||o.wind||o.draw||o.last||o.hold)continue
      const f=s.f.find(f=>f.side!==o.side&&(f.last?.phase==='hush'||f.last?.phase==='sends'&&f.last.age<.5));if(!f)continue
      const n=floor(f.last.J/7)+o.i,d=f.last.dir,v=sub(o.x,f.x),t=dot(v,d),off=sub(v,d.map(q=>q*t));if(t<0||len(off)>WIDE+9)continue
      if(f.last.phase==='hush'&&f.last.age<.14+.22*odd(n))continue
      if(odd(n+1)<.62){const side=len(off)>.5?unit([off[0],0,off[2]]):unit([-d[2],0,d[0]]).map(q=>q*(odd(n+2)<.5?1:-1));u[o.i]={...u[o.i],move:side,boost:true,stroke:null,power:null,guard:false,gather:false}}
      else u[o.i]={...u[o.i],guard:true,stroke:null,power:null,gather:false}}
    return u
  }
  const idle=x=>({boost:false,guard:false,stroke:null,power:null,grab:null,throw:null,bear:false,will:false,act:null,...(x.jobs?{jobs:null}:null),...(x.pouring?{pouring:false}:null),...(x.lifts?{lifts:false}:null)})
  // Which broken planet somebody is close enough to give light to.
  function heals(f){if(f.charge<1e5)return -1;let best=-1,d=1e9;for(const [k,q] of s.broken.entries())if(q&&q.mend==null&&q.age>WHITE+1){const l=len(sub(f.x,centre(k)))/worlds[k].R;if(l<6&&l<d){d=l;best=k}}return best}

  // ---- it leaves
  function sends(f,from,dir,J,lasts=LASTS){
    f.charge=max(0,f.charge-J);f.load=0;book.paid+=J;book.flying+=J*GAIN
    s.endless.push({by:f.i,from,dir:[...dir],age:0,lasts,J,energy:J*GAIN,whole:J*GAIN,far:0,tail:0,hit:[],met:worlds.map(()=>0),wall:0,houses:0,style:f.beam??null,id:s.tick})
    say('endless',from,{by:f.i,dir:[...dir],energy:J*GAIN,lasts,strength:share(J)});shock(add(f.x,dir,3),9e5,f.i)
  }
  const takes=(e,J,where)=>{const q=min(e.energy,J);e.energy-=q;book[where]+=q;book.flying-=q;return q}
  function lose(f){ // somebody broke it. All of it goes off right there
    const J=f.charge;f.charge=0;f.load=0;f.wind=f.going=null;f.last=null;book.lost+=J;if(s.atom)s.atom.home+=J;shock(f.x,J*GAIN*.02,f.i)
    for(const o of s.f){const d=sub(o.x,f.x),l=len(d);if(o.out||l>26)continue;const v=46*(1-l/34);o.p=add(o.p,o===f?[-f.face[0],.5,-f.face[2]]:unit(d),o.mass*v);if(o!==f&&!(o.guard>=0))o.down=max(o.down,.3)}
    f.last={phase:'empty',age:0,J:0,dir:[...f.face],down:0};say('all-in-lost',f.x,{by:f.i,energy:J,strength:share(J)});falls(f)
  }
  function falls(f){const h=over(f.x),high=!sky&&h>4&&h<2600;if(high&&rise)rise.fly(f.i,false);say('drained',f.x,{by:f.i,lasts:EMPTY.most,falls:high,strength:1});return high}
  const parted=()=>s.broken[home]&&gone(s.broken[home])
  const rises=f=>!!s.broken[home]||sky||!!rise&&!within(f) // the planet is coming apart, or there is no ground here: then nothing keeps you down

  function step(dt,u){
    for(const f of s.f){
      const l=f.last;if(!l)continue
      if(l.phase==='pours'||l.phase==='all'||l.phase==='hush'){
        if(f.down>l.down+.2||f.out){lose(f);continue}
        if(l.phase!=='hush'){if(!f.wind)f.last=null;continue}
        l.down=f.down;l.age+=dt;f.p=[0,0,0];f.face=[...l.dir];if(l.age>=HUSH){const J=f.charge;f.last={phase:'sends',age:0,J,dir:l.dir,down:0,at:[...f.x]};sends(f,add(add(f.x,l.dir,1.6),[0,1,0],.3),l.dir,J)}
      }else if(l.phase==='sends'){l.age+=dt;f.p=[0,0,0];f.down=0;f.face=[...l.dir];if(l.push&&l.age>=FREE-HUSH&&l.age<(l.lasts??LASTS)){l.lasts=l.age;for(const e of s.endless)if(e.by===f.i&&!e.over)e.lasts=min(e.lasts,e.age)}if(l.age>=(l.lasts??LASTS)){f.last={phase:'empty',age:0,J:0,dir:l.dir,down:0};falls(f)}}
      else if(l.phase==='meets')met(f,l,dt)
      else{l.age+=dt;if(l.push&&l.age>=FREE&&rises(f)&&rise&&!rise.state.G[f.i].fly&&!f.onFoot&&!(f.sea?.wet>0)&&!(f.down>0)&&rise.state.S.wings[f.i]&&over(f.x)>4)rise.fly(f.i,true);if(!sky&&!rise?.state.G[f.i].fly&&(!parted()||within(f))&&f.p[1]<0){const v=-fallSpeed(over(f.x));if(f.p[1]<v*f.mass){f.p=[f.p[0],v*f.mass,f.p[2]];f.v=f.p.map(q=>q/f.mass)}}if(l.age>=EMPTY.least&&f.charge>=EMPTY.enough||l.age>=EMPTY.most){f.last=null;say('light-back',f.x,{by:f.i,strength:share(f.charge)})}}
    }
    for(const f of s.f){const k=f.heals;f.heals=-1;const q=k>=0?s.broken[k]:null;if(!q||q.mend!=null)continue;const J=min(f.charge,GIVES*dt);if(!q.given)say('world-gift',f.x,{by:f.i,world:k,strength:near(k)});f.charge-=J;q.given=(q.given??0)+J;book.given+=J}
    for(const e of s.endless)if(!e.over)flies(e,dt)
    if(s.endless.some(e=>e.over)){for(const e of s.endless)if(e.over){takes(e,e.energy,'flown');if(!e.kept&&s.atom)s.atom.home+=e.J};s.endless=s.endless.filter(e=>!e.over)}
    rests(dt);if(owns(s))sorrow(dt)
  }

  // ---- on its way
  function flies(e,dt){
    e.age+=dt;const was=e.far;e.far=head(e.age);if(e.stop===undefined){const r=truly(e),m=meetsGuest(r,guests,zero(),pierce);if(m&&e.far>=m.d){e.stop=m.d;holds(e.by,add(e.from,e.dir,m.d),m,e.dir,e.energy)}}if(e.stop!==undefined)e.far=min(e.far,e.stop);e.tail=max(0,head(e.age-e.lasts))
    const f=s.f[e.by];if(was<460&&answered(e,f,was))return
    for(const o of s.f){if(o.i===e.by||o.out||o.within>=0||e.hit.includes(o.i)||f&&o.side===f.side)continue
      const v=sub(o.x,e.from),t=dot(v,e.dir);if(t<max(-1,e.tail)||t>e.far)continue;const off=sub(v,e.dir.map(q=>q*t));if(len(off)>WIDE+1)continue
      e.hit.push(o.i);strikes(e,o,off)}
    if(!sky)town(e,was)
    for(const k of worlds.keys()){
      if(e.met[k]>1)continue;const at=centre(k),R=worlds[k].R,r=truly(e),p=pierce(r.from,r.dir,at,R-1);if(!p||p[1]<30)continue
      if(e.met[k]===0&&e.far>=p[0]){e.met[k]=1;const a=add(e.from,e.dir,p[0]);if(!s.broken[k]){say('through',a,{what:'ground',by:e.by,world:k,took:0,left:e.energy,dir:[...e.dir],strength:near(k),centre:at,R});takes(e,toll.first(e,a,k),'bodies');if(k===home&&!sky)shock([a[0],max(0,a[1]),a[2]],2.6e6,e.by)}}
      if(e.met[k]===1&&e.far>=p[1]){e.met[k]=2;if(s.broken[k])continue
        const way=p[1]-p[0],T=worldTakes(way,R),a=add(e.from,e.dir,p[0]),b=add(e.from,e.dir,p[1]);if(e.energy<T){takes(e,T,'worlds');e.over=true;continue}
        const took=takes(e,T,'worlds');if(!breaks(way,R))continue
        say('through',a,{what:'world',by:e.by,world:k,took,left:e.energy,dir:[...e.dir],out:b,strength:near(k)})
        s.broken[k]={age:0,mend:null,given:0,k,by:e.by,J:took,hole:unit(sub(add(r.from,r.dir,p[0]),at)),out:unit(sub(add(r.from,r.dir,p[1]),at)),took:null,wings:null}
        say('world-cracks',a,{by:e.by,world:k,out:b,centre:at,R,white:WHITE,strength:near(k)})}
    }
    if(e.energy<DEAD||e.far>OUT&&e.tail>OUT*.5||e.tail>=(e.stop??1e9))e.over=true
  }
  function strikes(e,o,off){
    const g=o.guard>=0,took=takes(e,bodyTakes(e.energy)*(g?.5:1),'bodies'),side=len(off)>.3?unit(off):unit(cross(e.dir,abs(e.dir[1])<.9?[0,1,0]:[1,0,0]))
    o.p=add(add(o.p,e.dir,o.mass*(g?34:78)),side,o.mass*(g?16:34));o.down=g?max(o.down,.2):max(o.down,1);o.act=null;o.draw=null
    const chips=chip(o,BITE*(g?.45:1.5)*(.5+.5*share(e.J)),e.from,e.by,'light');shock(o.x,3e5,e.by)
    say('burn',o.x,{by:e.by,to:o.i,energy:took,chips,from:[...e.from],last:true},e.dir);say('through',o.x,{what:'body',by:e.by,to:o.i,took,left:e.energy,dir:[...e.dir],guard:g,strength:min(1,took/6e6)})
  }
  // The town opens where it passes. Every block of the road goes into the air and none is lost.
  function town(e,was){
    if(was>X*CELL*2)return
    for(let t=floor(was/1.7)*1.7;t<e.far;t+=1.7){if(t<was-1e-9)continue;const p=add(e.from,e.dir,t);if(!inTown(p)){if(e.wall>9)house(e,p);e.wall=0;continue}
      const n=Math.ceil(CUT/CELL),a=cx(p[0]),b=cy(p[1]),c=cz(p[2]);let got=0
      for(let y=-n;y<=n;y++)for(let z=-n;z<=n;z++)for(let x=-n;x<=n;x++){
        const id=peek(a+x,b+y,c+z);if(!id)continue;const m=[(a+x+.5-X/2)*CELL,(b+y+.5)*CELL,(c+z+.5-Z/2)*CELL],v=sub(m,e.from),k=dot(v,e.dir),off=sub(v,e.dir.map(q=>q*k)),l=len(off);if(l>CUT||k<2)continue
        const h=odd((a+x)*7+(b+y)*13+(c+z)*31),out=l>.2?unit(off):[0,1,0];if(free(a+x,b+y,c+z,add(add(e.dir.map(q=>q*(18+34*h)),out,14+16*h),[0,1,0],5+6*h))){takes(e,12*tough(id&7),'blocks');got++}}
      if(got)e.wall+=got;else{if(e.wall>9)house(e,p);e.wall=0} // out on the other side of a house
    }
  }
  function house(e,p){if(e.houses++<8){shock(p,4e5,e.by);say('through',p,{what:'house',by:e.by,took:0,left:e.energy,dir:[...e.dir],strength:min(1,e.wall/80)})}}

  // ---- somebody answers. Then both lights stand against each other as any two beams do, and what was thrown comes back to the hands to push with.
  function answered(e,f,was){
    const kin=clash?.();if(!kin||!f||f.seam||e.energy<1e6)return false
    for(const o of s.f){if(o.side===f.side||o.out||o.down>0||o.seam)continue
      const b=s.beams.find(b=>b.by===o.i&&!b.done&&!b.wait&&!b.last&&dot(b.dir,e.dir)<-.5&&(q=>{const t=dot(q,e.dir);return t>0&&t<=e.far+24&&len(sub(q,e.dir.map(v=>v*t)))<9})(sub(add(b.from,b.dir,b.head),e.from)))
      const v=sub(o.x,e.from),t=dot(v,e.dir),inWay=t>0&&len(sub(v,e.dir.map(q=>q*t)))<WIDE+3,holds=inWay&&e.far>=t-7&&was<=t+2&&(o.draw||o.going||o.wind&&o.load>.2||o.last?.phase==='all'||o.last?.phase==='hush'),two=inWay&&!e.met.some(q=>q)&&s.endless.find(q=>q.by===o.i&&!q.over&&dot(q.dir,e.dir)<-.5&&e.far+q.far>=t-4) // both threw all they had
      if(!b&&!holds&&!two)continue
      const J=e.energy/GAIN,mine={by:f.i,from:[...e.from],dir:[...e.dir],born:s.time,head:max(0,min(was,410)),energy:e.energy,done:0,hit:false,big:J/PRICE,how:styleOf(f.beam),paid:J,loaded:min(J,LOAD),n0:s.time,pace:1e-3,last:true}
      if(s.pours){s.pours.paid+=J;s.pours.sent+=J}
      const holdsOn=(f,J,dir)=>{f.last={phase:'meets',age:0,J,dir:[...dir],down:0,met:s.time}},spent=(e,J)=>{book.flying-=e.energy;book.paid-=J;e.energy=0;e.over=e.kept=true}
      const over=()=>{spent(e,J);holdsOn(f,J,e.dir);if(two){const K=two.energy/GAIN;spent(two,K);o.charge=min(FULL,o.charge+K);holdsOn(o,K,two.dir)}else if(o.last?.phase==='hush')holdsOn(o,o.charge,o.last.dir);s.beams=s.beams.filter(q=>q!==mine);return true}
      if(b){mine.from=add(add(b.from,b.dir,b.head),e.dir,-1.2-mine.head);s.beams.push(mine);kin.cross();if(f.seam)return over()}
      if(!f.seam&&o.down<=0){const was_=o.draw;o.draw={at:f.i,age:was_?.age??.18};if(kin.caught(mine,o)){o.wind=null;return over()}o.draw=was_}
      s.beams=s.beams.filter(q=>q!==mine);if(s.pours){s.pours.paid-=J;s.pours.sent-=J}
    }
    return false
  }
  function met(f,l,dt){
    l.age+=dt;const q=s.seams?.find(q=>q.born>=l.met-.05&&q.it.s.lean.some(x=>x.id===f.i)),z=q?.it.s.over
    if(q&&!z&&f.seam)return
    const beat=z&&z.side!==null&&z.side!==undefined&&q.teams[z.side]!==f.side&&(z.how==='reached'||z.how==='burst')
    if(beat&&f.charge>1.5e6&&f.down<=0){const o=s.f.find(o=>o.side===q.teams[z.side]),dir=unit(sub(o?o.x:add(f.x,l.dir,50),f.x)),J=f.charge;f.last={phase:'sends',age:0,J,dir,down:0,at:[...f.x],lasts:1.4};sends(f,add(f.x,dir,1.6),dir,J,1.4)}
    else if(f.charge<EMPTY.enough){f.last={phase:'empty',age:0,J:0,dir:l.dir,down:0};falls(f)}else f.last=null
  }

  // ---- what a broken planet does to whoever is on it, and how it comes back
  function sorrow(dt){
    for(const [k,q] of s.broken.entries()){
      if(rise?.state.worlds?.[k])rise.state.worlds[k].R=q&&gone(q)?worlds[k].R*.02:worlds[k].R
      if(!q)continue;const was=q.age,here=k===home&&!sky,at=centre(k),what=tick(q,dt),top=add(at,q.hole,worlds[k].R)
      if(here){
        for(const c of COLUMNS)if(was<c.at&&q.age>=c.at&&q.age<WHITE){const p=[c.x,0,c.z];shock(p,4.5e5,-1);say('world-column',p,{world:k,r:c.r,k:c.k,strength:.4+.6*c.k/COLUMNS.length})
          for(const f of s.f){const d=[f.x[0]-c.x,0,f.x[2]-c.z],l=hypot(d[0],d[2]);if(l>c.r+5||f.x[1]>70||f.out)continue;f.p=add(add(f.p,[0,1,0],f.mass*30),l>.1?unit(d):[1,0,0],f.mass*17);f.down=max(f.down,.25)}}
        if(gone(q))for(const f of s.f)if(!within(f)&&!f.out)drifts(f,q,at,worlds[k].R,dt)
      }
      if(what==='breaks')toll.breaks(q,{here,R:worlds[k].R});toll.step(q,k,at,worlds[k].R,here);if(what==='whole')toll.shut(q)
      if(what==='breaks')say('world-breaks',top,{by:q.by,world:k,centre:at,R:worlds[k].R,here,strength:near(k)})
      if(what==='mends')say('world-mends',top,{by:-1,world:k,centre:at,how:q.how,lasts:BACK,strength:near(k)})
      if(what==='whole'){s.broken[k]=null;if(s.atom)s.atom.home+=q.given;if(rise?.state.worlds?.[k])rise.state.worlds[k].R=worlds[k].R;if(here)for(const f of s.f)if(!within(f)&&len(sub(f.x,at))<worlds[k].R-90)lands(f,q);say('world-whole',top,{by:-1,world:k,strength:near(k)})}
    }
  }
  // Outside, beside a piece: it takes you along, and it is stone. Whoever stands in the town needs none of this: their piece is the one everything is measured from.
  function drifts(f,q,at,R,dt){
    if(rise&&!rise.state.G[f.i].fly&&!(f.down>0))rise.fly(f.i,true)
    const d=sub(f.x,at),l=len(d),out=nudge(l,R,dt,q.mend,BACK);if(out>0){const n=l>1?d.map(v=>v/l):[0,1,0],k=dot(f.p,n);f.x=add(f.x,n,out);if(k<0){f.p=add(f.p,n,-k);f.v=f.p.map(v=>v/f.mass)}}
    const c=carried(q,sub(f.x,at),R,dt,{go:f.v.map(v=>v*dt*(1+(rise?.state.S.tide??0)))});if(!c)return;f.x=add(at,c.x);if(!c.n)return // the stone
    const k=dot(f.p,c.n);if(k<0){f.p=add(f.p,c.n,-k);f.v=f.p.map(v=>v/f.mass)}
  }
  function moves(f,x,face){release();f.x=x;f.p=[0,0,0];f.v=[0,0,0];f.was=null;f.trail=[];f.step=null;f.act=null;f.draw=null;f.jumped=s.tick;f.face=face;for(const c of f.chips)c.x=[...x]}
  // Beside it, on the side the light falls on, as far from each other as they were.
  function beside(f,k){
    const at=centre(k),sun=unit(sub(sub(opt.heart??[11500,7000,-29500],zero()),at)),side=unit(cross(sun,[0,1,0])),d=unit(add(add(sun.map(v=>v*.62),side,.74),[0,1,0],.24)),C=add(at,d,worlds[k].R*BESIDE),o=s.f[1-f.i]??f,gap=max(9,min(34,len(sub(o.x,f.x))*.5)),wide=unit(cross(d,[0,1,0]))
    moves(f,add(C,wide,f.i?gap:-gap),unit(sub(at,C)));rise?.side?.(f.i,false);f.down=0;if(f.last?.phase==='empty')f.last=null;if(rise){rise.fly(f.i,true);const g=rise.state.G[f.i];if(machine(f)){g.mood='follow';g.until=s.time+APART_}}
  }
  const APART_=50
  function lands(f,q){const n=rise?.nest()[f.i]??[f.i?17:-17,40,0];moves(f,[n[0],n[1]+46,n[2]],unit([-n[0],0,-n[2]||1]));rise?.side?.(f.i,true);if(rise){rise.fly(f.i,true);if(q.wings&&!q.wings[f.i])rise.state.S.wings[f.i]=false}}
  function clear(){for(const f of s.f)if(f.last&&['pours','all','hush','meets'].includes(f.last.phase))f.last=null}
  // For the machine that reads the other one's hands: somebody has let go of it.
  const leaves=o=>o?.last?.phase==='hush'||o?.last?.phase==='sends'
  return {winds,lets,hands,step,clear,leaves,over}
}
