import {keep as keep_} from './kept.mjs'
// Read a path out of a real fight. The arena is not touched: this stands beside it, watches what opens in front
// of each body and what that body does about it, and writes it down as one moment.
//
//   const w=world({seed:7,fighters:[{name:'Mei',side:'Aster',mind}, …]});  w.step();  awaken(w.lives[0])
//   const w=world({arena:a});  w.step(hands)      beside a fight that is already there, like the page’s own
//
// Rule: everything here. Mass: none, this file has no picture.
import {arena} from './arena.mjs'
import {INTAKE,LINK} from './share.mjs'
import {CELL,X,Z} from './city.mjs'
import {whens,dids,tags,PASS,LAW,LONGEST,FRIENDS,FACTS,life,waking,laws as sums,often,opens} from './awaken.mjs'
import {bend,plate,flows,ledger,books} from './awaken.bend.mjs'
import {card,ATONCE} from './awaken.law.mjs'
const {sqrt,min,max}=Math,hypot=(x,y,z)=>sqrt(x*x+y*y+z*z) // a root is the same on every machine
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],apart=(a,b)=>hypot(a.x[0]-b.x[0],a.x[1]-b.x[1],a.x[2]-b.x[2])
export const ANSWER=.6,AGAIN=.8,NEAR=60,SEEN=90   // s to answer in, s before the same thing can open again, m that counts as beside, m a friend can see
export const LASTS=.8,LANDS=1.5,REST=20           // s a bend goes on, s it waits for a push to land, s between two readings of a path
export const NOTICE=.15                           // s nobody can answer a blow in: a step taken sooner was not for them
export const AWAKE=4,FULL_=2.8e7,LOW=.7           // s after their last act that somebody still counts as there, J of a full light, plates left of a worn friend
const FULL=4e7,PATCH=12                           // J a body holds, plates a second that hands can set
const W=Object.fromEntries(whens.map((k,i)=>[k,i])),D=Object.fromEntries(dids.map((k,i)=>[k,i])),plates=f=>{let n=0;for(const c of f.armour.cells)if(c)n++;return n}
const GIVEN=Object.fromEntries(FACTS.map(k=>[k,true])) // a fall that was given is kept in a life only when every one of these held
// Somebody is there while their hands move. Hands held one way for AWAKE seconds are a chair, or tape.
const shape=u=>[u.guard===true,u.boost===true,u.grab===true,u.power??null,u.throw??null,u.stroke??null,u.gather===true,u.bear===true,u.lean??null,u.act??null,u.give??null,u.mend??null,u.move?.[0]??0,u.move?.[1]??0,u.move?.[2]??0]
const thing=u=>!!u&&typeof u==='object'&&(!!u.stroke||u.guard===true||!!u.power||u.grab===true||!!u.throw||u.boost===true||u.gather===true||u.bear===true||!!u.act||Number.isFinite(u.lean)||Array.isArray(u.move)&&u.move.some(v=>v!==0)||Number.isInteger(u.give)||Number.isInteger(u.mend))
// How far a body stands from the line between two others, and how far along that line it is.
export function between(p,from,to){const d=sub(to,from),l2=dot(d,d)||1e-9,t=dot(sub(p,from),d)/l2,k=max(0,min(1,t));return {t,off:hypot(p[0]-from[0]-d[0]*k,p[1]-from[1]-d[1]*k,p[2]-from[2]-d[2]*k)}}

export function world({arena:there,seed=1,city='four',fighters,lives,laws=[],audit=false,whole:all=there?.feel()!=null,hush}={}){
  if(!Array.isArray(laws)||laws.length>ATONCE)throw new RangeError('up to '+ATONCE+' laws hold in one world');const written=laws.map(card)
  const seen=[],eyes=there?null:fighters.map((f,i)=>typeof f.mind==='function'?{...f,mind:Object.assign((s,k)=>seen[i]=f.mind(s,k),{who:f.mind.who})}:f)
  const a=there??arena({seed,city,fighters:eyes,whole:all}),s=a.s,N=s.f.length,whole=s.f.map(plates),ally=(i,j)=>i!==j&&s.f[i].side===s.f[j].side
  const told=(i,l)=>{const f=s.f[i],pals=s.f.filter(o=>ally(i,o.i)).map(o=>o.name),old=l?life(l):{name:f.name,friends:[],path:[]};if(old.name!==f.name)throw new RangeError('that is somebody else’s life');return {name:f.name,friends:[...old.friends,...pals.filter(p=>!old.friends.includes(p)).slice(0,max(0,FRIENDS-old.friends.length))],...(old.gave===undefined?{}:{gave:old.gave}),path:old.path.map(m=>[...m])}},book=s.f.map((f,i)=>told(i,lives?.[i]))
  const readers=book.map(l=>waking(l))
  const fresh=()=>({open:[],last:whens.map(()=>-9),busy:-9,acted:-9,worn:false,full:false,far:-9,giving:false,setting:0,mending:false,hands:null}),mem=s.f.map(fresh)
  if(lives&&(!Array.isArray(lives)||lives.length>N))throw new RangeError('one life for each body')
  const w={a,s,lives:book,events:[],acts:[],bends:[],ledger:ledger(N),awake:book.map((l,i)=>readers[i].read(l)),laws:written,felt:written.map(()=>Array(N).fill(0))}
  let windows=[],read=0
  const aimed=s.f.map(()=>null),chose=s.f.map(()=>-9),given=s.f.map(()=>null) // the blow each one drew, when each last moved of their own will, a fall that waits for them to rise
  // Somebody's moment opened. If a rule of theirs is about it, the world does its part for a while. So do the laws, for anybody.
  const about=(q,o)=>whens.indexOf(q.when)===o.k&&(q.tag===null||(o.tags>>tags.indexOf(q.tag)&1)===(q.is?1:0))
  function stir(i,o){
    const foe=o.from>=0?o.from:s.f[i].target,start=(q,friend,height,vow,law)=>windows.push({did:q.did,me:i,friend,foe,law,share:sums.share(height,often(q,vow)),at:s.time,until:s.time+(flows.includes(q.did)?LANDS:LASTS)})
    const v=w.awake[i],q=s.time-mem[i].busy<AWAKE?v.rules.find(q=>about(q,o)):null
    if(q&&!hush?.(i)){const named=q.beside===null?-1:s.f.findIndex(f=>f.name===q.beside&&f.side===s.f[i].side);if(q.beside===null||named>=0&&!s.f[named].out&&o.who===named)start(q,named>=0?named:o.who,v.height,v.vow,-1)}
    written.forEach((q,n)=>{if(about(q,o))start({...q,beside:null},o.who,LAW,null,n)})
  }
  function bends(dt,pushes){
    w.bends=[];windows=windows.filter(q=>q.until>s.time&&!s.f[q.me].out&&s.phase==='fight');if(!windows.length)return
    const scene={f:s.f,loose:s.loose,dt,solid:p=>s.grid.get(Math.floor(p[0]/CELL+X/2),Math.floor(p[1]/CELL),Math.floor(p[2]/CELL+Z/2))>0},L=w.ledger,was=audit&&books(scene),out=audit&&[...L.ground,L.home,L.heat]
    for(const q of windows)for(const p of flows.includes(q.did)?pushes:[null]){const r=bend(scene,{...q,since:s.time-q.at},p,L);if(!r)continue;w.bends.push({...r,law:q.law});if(q.law>=0&&!q.felt){q.felt=true;w.felt[q.law][q.me]++}}
    if(audit){const now=books(scene);L.off=max(L.off,Math.abs(now.energy+L.home+L.heat-was.energy-out[3]-out[4]),...[0,1,2].map(k=>Math.abs(now.push[k]+L.ground[k]-was.push[k]-out[k])))}
  }
  const friendsNear=(i,r)=>{let best=-1,near=r;for(const o of s.f)if(ally(i,o.i)&&!o.out){const l=apart(o,s.f[i]);if(l<near){near=l;best=o.i}}return best}
  const foeNear=i=>{let near=1e9;for(const o of s.f)if(o.side!==s.f[i].side&&!o.out)near=min(near,apart(o,s.f[i]));return near}
  function tagsOf(i){const f=s.f[i];let us=1,them=0,near=false;for(const o of s.f)if(o.i!==i&&!o.out){const l=apart(o,f);if(o.side===f.side){if(l<NEAR)near=true;if(l<120)us++}else if(l<120)them++}
    return (near?0:1)|(f.x[1]>60?2:0)|(len(f.v)>150?4:0)|(them>us?8:0)}
  // Something opens in front of somebody. `who` is the friend it is about, `from` the foe.
  function open(i,when,{who=-1,from=-1}={}){
    const m=mem[i],f=s.f[i],k=W[when];if(f.out||s.phase!=='fight'||s.time-m.last[k]<AGAIN)return
    m.last[k]=s.time;const o={k,at:s.time,about:who,who:who>=0?who:friendsNear(i,NEAR),from,tags:tagsOf(i),x:[...f.x],foe:foeNear(i),off:who>=0&&from>=0?between(f.x,s.f[from].x,s.f[who].x).off:0};m.open.push(o);w.events.push({type:'opens',to:i,when,who,by:from});stir(i,o)
  }
  const put=(i,o,did)=>{const L=book[i];if(L.path.length>=LONGEST)return;const who=o.who<0?-1:L.friends.indexOf(s.f[o.who].name);L.path.push([o.k,did,o.tags,who])}
  // One act answers one thing: the newest that opened. What else was open is let go without a mark.
  function act(i,did){const m=mem[i];if(s.time-m.busy>=AWAKE)return;m.acted=s.time;w.acts.push({by:i,did});const o=m.open.pop();if(o)put(i,o,D[did]);m.open.length=0}
  function close(i){ // time is up, and the hands did nothing. Then the body may have answered.
    const m=mem[i],f=s.f[i]
    for(let n=0;n<m.open.length;n++){const o=m.open[n],foe=o.from>=0?s.f[o.from]:null,late=s.time-o.at>=ANSWER
      if(f.out||s.phase!=='fight'){m.open.splice(n--,1);continue}
      if(o.k===W.friend&&foe){const b=between(f.x,foe.x,s.f[o.who].x);if(b.t>.1&&b.t<1&&b.off<4&&(o.off-b.off>3||late&&o.off<5)&&s.time-m.busy<AWAKE){put(i,o,D.stand);m.open.length=0;return}}
      if(!late)continue
      m.open.splice(n--,1);if(s.time-m.busy>=AWAKE)continue // nobody is there: nothing is written
      const up=f.x[1]-o.x[1],gone=foeNear(i)-o.foe,able=f.down<=0&&f.wait<=0&&!f.heldBy.length
      put(i,o,o.k===W.open&&able&&foe&&foe.down>0&&apart(foe,f)<NEAR&&s.time-m.acted<AWAKE*3?D.spare:gone>30&&gone<1e8?D.leave:up>15?D.rise:len(f.v)<25&&able?D.still:PASS)
    }
  }
  // Somebody fell. Was it given? The blow was drawn at a friend, they were free, they saw it and stepped in, and the friend stands.
  function fell(i){
    const f=s.f[i],by=f.hurtBy,q=by>=0&&aimed[by]?.at>=0?aimed[by]:null,L=book[i];if(L.gave!==undefined)return
    const o=q?s.f[q.at]:null,known=!!q&&s.events.some(e=>e.type==='hit'&&e.by===by&&e.to===i),was=q&&between(q.x[i],q.x[by],q.x[q.at]),now=q&&between(f.x,s.f[by].x,o.x)
    given[i]={who:o?.name,facts:{known,meant:!!o&&o!==f&&ally(i,q.at),free:!f.heldBy.length&&!f.flung,chose:!!q&&chose[i]>=q.time+NOTICE&&now.t>.1&&now.t<1&&was.off-now.off>1,stands:!!o&&!o.out,awake:w.awake[i].awake}}
  }
  function rise(i){const g=given[i],L=book[i];given[i]=null;if(g&&opens(0,{...g.facts,risen:!s.f[i].out})===2&&L.gave===undefined){const k=L.friends.indexOf(g.who);L.gave=k<0?L.friends.push(g.who)-1:k}}
  function hear(){
    for(const e of s.events){
      const by=e.by,duel=N===2,to=e.to??(duel&&by>=0?1-by:-1)
      if(e.type==='swing'){act(by,'strike');const at=s.f[by].act?.at??-1;aimed[by]={at,time:s.time,x:s.f.map(f=>[...f.x])};if(at>=0)coming(by,at)}
      else if(e.type==='guard')act(by,'guard')
      else if(e.type===(all?'draw':'beam')||e.type==='well'||e.type==='hurl'){act(by,e.type==='draw'?'beam':e.type); // in a whole fight light is seen, and answered, as it is drawn
        if(to>=0){open(to,'light',{from:by});for(const o of s.f)if(ally(to,o.i)&&apart(o,s.f[to])<SEEN)open(o.i,'friend',{who:to,from:by})}}
      else if(e.type==='step')act(by,'step')
      else if(e.type==='reach')act(by,'grab')
      else if(e.type==='fling')act(by,'fling')
      // Friends in the live fight have hands of their own (friends.mjs). They are heard here, and moved by nobody else.
      else if(there&&e.type==='give')act(by,'give')
      else if(there&&e.type==='set'&&to>=0&&to!==by){if(!mem[by].mending)act(by,'mend');mem[by].mending=true}
      else if(e.type==='hit'||e.type==='burn'){if(by>=0&&by!==to)open(by,'landed',{from:to});if(to>=0)for(const o of s.f)if(o.side!==s.f[to].side&&apart(o,s.f[to])<SEEN)open(o.i,'open',{from:to})}
      else if(e.type==='miss')open(by,'missed')
      else if(e.type==='block')open(by,'missed',{from:to})
      else if(e.type==='spring'){open(by,'missed',{from:to});if(to>=0)open(to,'turned',{from:by})}
      else if(e.type==='mirror')open(by,'turned',{from:to})
      else if(e.type==='out'){fell(to);for(const o of s.f)if(ally(to,o.i))open(o.i,'down',{who:to})}
      else if(e.type==='break'||e.type==='crumble'||e.type==='topple'||e.type==='crash'){for(const f of s.f)if(f.i!==by&&hypot(e.at[0]-f.x[0],e.at[1]-f.x[1],e.at[2]-f.x[2])<25)open(f.i,'stone')}
    }
  }
  function coming(by,at){open(at,'blow',{from:by});for(const o of s.f)if(ally(at,o.i)&&apart(o,s.f[at])<SEEN)open(o.i,'friend',{who:at,from:by})}
  function watch(){
    for(const f of s.f){const m=mem[f.i];if(there&&!f.mending)m.mending=false
      const full=f.charge>FULL_;if(full&&!m.full)open(f.i,'full');m.full=full
      if((s.tick+f.i)%12)continue
      const worn=plates(f)<whole[f.i]*LOW;if(worn&&!m.worn)for(const o of s.f)if(ally(f.i,o.i)&&apart(o,f)<SEEN)open(o.i,'low',{who:f.i});m.worn=worn
      if(foeNear(f.i)>120){if(s.time-m.far>2){m.far=s.time;open(f.i,'quiet')}}else m.far=min(m.far,s.time)
    }
  }
  // Hands that give and mend, under the laws other rooms already hold: what a body can take in, and the heat of one plate.
  function hands(u,dt){
    for(const f of s.f){const q=u[f.i],m=mem[f.i],can=k=>Number.isInteger(k)&&k>=0&&k<N&&k!==f.i&&!f.out&&f.down<=0&&!s.f[k].out&&s.phase==='fight'&&apart(f,s.f[k])<=LINK
      if(q&&can(q.give)){const o=s.f[q.give],n=max(0,min(INTAKE*dt,f.charge,FULL-o.charge));if(n>0){f.charge-=n;o.charge+=n;if(!m.giving){w.events.push({type:'give',by:f.i,to:o.i});act(f.i,'give')}m.giving=true}}else m.giving=false
      if(q&&can(q.mend)&&s.f[q.mend].chips.length){const o=s.f[q.mend];m.setting+=PATCH*dt;if(!m.mending){w.events.push({type:'mended',by:f.i,to:o.i});act(f.i,'mend')}m.mending=true;while(m.setting>=1){m.setting--;const heat=plate(f,o);if(!heat)break;w.ledger.heat+=heat}}else m.mending=false
    }
  }
  w.step=inputs=>{
    w.events=[];w.acts=[];const was=s.time,had=s.f.map(f=>f.p);seen.fill(null);a.step(inputs);const dt=s.time-was,u=there?a.hands:s.f.map((f,i)=>inputs?.[i]??seen[i]??null)
    u.forEach((q,i)=>{if(s.minds[i]===true&&!inputs?.[i])mem[i].busy=s.time;if(q){const now=shape(q),had=mem[i].hands;if(thing(q)&&(!had||now.some((v,k)=>v!==had[k])))mem[i].busy=s.time;mem[i].hands=now}
      if(q&&(q.boost===true||Array.isArray(q.move)&&q.move.some(v=>v!==0))&&s.f[i].down<=0&&!s.f[i].heldBy.length&&!s.f[i].flung)chose[i]=was})
    const pushes=[];for(const e of s.events)if(['hit','soak','burn','block','pelt','slam','bump'].includes(e.type)){const to=e.to??1-e.by;if(e.by>=0&&to>=0&&e.by!==to&&!pushes.some(p=>p.to===to))pushes.push({to,by:e.by,J:sub(s.f[to].p,had[to])})}
    hear();bends(dt,pushes);if(!there)hands(u,dt);watch();for(let i=0;i<N;i++)close(i)
    if(s.events.some(e=>e.type==='ready'))for(let i=0;i<N;i++)rise(i)
    if(s.events.some(e=>e.type==='ready')||s.time-read>=REST){read=s.time;w.awake=book.map((l,i)=>l.path.length===w.awake[i].read?w.awake[i]:readers[i].read(l))} // it settles in while they rest
    return s
  }
  // Somebody else takes these hands, and brings their own life. The one that was there is handed back whole.
  w.live=(i,l)=>{const next=told(i,l),was=book[i];book[i]=next;readers[i]=waking(next);w.awake[i]=readers[i].read(next);mem[i]=fresh();given[i]=null;chose[i]=-9;windows=windows.filter(q=>q.me!==i);return was}
  // One more law holds here, from now on.
  w.hold=c=>{if(written.length>=ATONCE)throw new RangeError('up to '+ATONCE+' laws hold in one world');written.push(card(c));w.felt.push(Array(N).fill(0));return written.at(-1)}
  // And one is taken back. What it was doing stops with it.
  w.drop=n=>{written.splice(n,1);w.felt.splice(n,1);windows=windows.filter(q=>q.law!==n);for(const q of windows)if(q.law>n)q.law--}
  // Past light: the one law the awakening asks for. It is open only inside the moment of a law this body wrote itself, while
  // their last door stands open. It asks for no light, no plates and no score, so there is nothing to buy it with.
  w.past=i=>{const q=windows.find(q=>q.me===i&&q.law>=0&&written[q.law].by===book[i].name);if(!q||!opens(w.awake[i].height,book[i].gave===undefined?null:GIVEN))return null;return {law:written[q.law],since:q.at,until:q.until}}
  return  keep_(w,()=>({set:[there,seed,city,fighters,lives,laws,audit,all,hush,windows,read],held:[written,seen,eyes,a,s,N,whole,book,readers,mem,w,aimed,chose,given]}),v_=>{[there,seed,city,fighters,lives,laws,audit,all,hush,windows,read]=v_})
}
