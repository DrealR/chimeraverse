import {keep as keep_} from './kept.mjs'
// The open world. Nobody has to fight, and everybody starts small.
//
//   arena({..., climb:{home:0, worlds}})      worlds: the table of voyage.mjs, home: which of them this city stands on
//
// Rule: there are 24 Super Atoms between the two of them, and what one loses the other can pick up (we = 1). Held and loose always
//       add up to 24. How many you hold decides how fast you run, what your hands can do and when your feet leave the ground.
//       A fight is a choice: it begins with a blow that lands, a challenge or a yes, and it ends when you go or say so.
//       In the air nothing steers but you. A blow helps you to its mark for a third of a second, and not if you steer away.
// Mass: none. This file has no picture of its own (free.mjs draws it). Without `climb` an arena is the old one, bit for bit.
import {body,velocity,C} from './clash.mjs'
import {read} from './stroke.mjs'
import {dice} from './build.mjs'
import {opens,takes} from './climb-laws.mjs'
import {handsOf} from './fists.mjs'
import {TABLE} from './numbers.mjs'
export {TABLE}
import * as rival from './keen.mjs'
import {mild as mild_} from './ease.mjs'
import {grip,rest,way} from './drag.mjs'
import {legsOf} from './liftoff.mjs' // the push off, and the ground's answer
import {letsDown,busyIn} from './run.land.mjs' // back on your feet
import {turnsTo,locked} from './ahead.mjs' // whoever flies looks where they fly
import {lapsOf} from './laps.mjs' // round the world on your own legs or wings
import {pullOf,at as heavy_} from './pull.mjs' // every world pulls
import {upDecision,UP_STOP_WHY} from './up-always.mjs'
import {tipOf,divesOf} from './tip.mjs' // down and up at speed
import {laws} from './clash.mjs'
import {smooth,fades} from './smooth.mjs' // a push comes and goes, and a turn swings your speed round
import {others,FALLS} from './fall.mjs' // also the one behind the door
import {place,beside} from './firstview.mjs' // where there is room to begin, and somebody in the picture
import {layersOf} from './layers.over.mjs' // inside a world or outside it, each body for itself
import {coherence_hit,form_state,attention_restore} from '../extras/coherence-laws.mjs'
const {hypot,floor,max,min,abs,sqrt,exp,sin,cos,atan2,PI,sign,round}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2])
const unit=a=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:[0,0,1]},ease=t=>{t=max(0,min(1,t));return t*t*(3-2*t)}

// ------------------------------------------------------------- the numbers are in numbers.mjs
// What each Super Atom opens is a small whole-number rule with a table of its own (rattle/src/lib.rt here, fight/climb-laws.mjs there).
export const ASKS=Object.freeze({blade:0,beam:1,hurl:2,step:3,well:4,wings:5,slow:1,hold:2,again:3})
export const can=(what,n)=>opens(max(0,min(12,n|0)),ASKS[what]??255)===1
export const needs=Object.freeze(Object.fromEntries(Object.keys(ASKS).map(k=>{let n=0;while(n<12&&!can(k,n))n++;return [k,n]})))
// What hands may ask for here and nowhere else. dare: fight, or yes. quit: stop. full: true gives everything, false starts small.
// jobs: what a body is asked to do, by name, true for as long as it is held. Whoever reads a controller fills these in and nothing else.
// aim: where a heavy blow should send them. A controller may also hand over two lists of names: `jobs` began just now, `on` are held.
import {toward} from './facing.mjs' // more than a quarter round: by way of the quarter
import {cogsOf} from './gears.mjs'
import {SIZES,sizeOf,quick,nimble,tall,between,felt,shiver} from './size.mjs'
import {swimOf} from './swim.mjs'
import {open as openWay} from './planet/way-out.mjs'
import {onTop,overEdge} from './planet/ride.mjs'
export const JOBS=Object.freeze(['quick','heavy','jump','run','boost','rise','drop','dodge','out','chase','gear'])
const SAME={wind:'heavy'},AIMS=['up','down','away']
export const asked=x=>{
  const tips=tipOf(x.on),had=asked_(x);return tips?{...(had??{dare:false,quit:false,full:null,jobs:null,aim:null}),tips}:had
}
const asked_=x=>{
  const names=Array.isArray(x.jobs)?[...x.jobs,...(Array.isArray(x.on)?x.on:[])].slice(0,64).map(k=>Object.hasOwn(SAME,k)?SAME[k]:k):null
  const jobs=names?Object.fromEntries(JOBS.map(k=>[k,names.includes(k)])):x.jobs&&typeof x.jobs==='object'?Object.fromEntries(JOBS.map(k=>[k,x.jobs[k]===true])):null
  const again=Array.isArray(x.jobs)&&x.jobs.some(k=>k==='run'||k==='boost'),auto=typeof x.auto==='boolean'?x.auto:null
  return jobs||auto!==null||x.dare===true||x.quit===true||typeof x.full==='boolean'?{...(again?{again}:null),...(auto!==null?{auto}:null),dare:x.dare===true,quit:x.quit===true,full:typeof x.full==='boolean'?x.full:null,jobs,aim:AIMS.includes(x.aim)?x.aim:null}:null
}

// ------------------------------------------------------------- the ground of a town
// Where feet can go: the quays, and the sea between them for anybody quick enough. `at` is the lowest open floor of a column as a
// cell, -1 for the sea and -2 for a place with no room to stand. `roof` is the highest.
export function groundOf(grid,{X,Y,Z}){
  const at=new Int8Array(X*Z).fill(-2),roof=new Int8Array(X*Z).fill(-1),on=(x,y,z)=>y>=0&&grid.get(x,y,z)
  for(let z=0;z<Z;z++)for(let x=0;x<X;x++)for(let y=-1;y<Y-3;y++)if((y<0||on(x,y,z))&&!on(x,y+1,z)&&!on(x,y+2,z)){if(at[x+z*X]===-2)at[x+z*X]=y;roof[x+z*X]=y}
  const open=new Uint8Array(X*Z),dry=new Uint8Array(X*Z)
  for(let z=1;z<Z-1;z++)for(let x=1;x<X-1;x++){const h=at[x+z*X];if(h<-1||h>3)continue;let ok=1,same=h>=0?1:0;for(let c=-1;c<=1;c++)for(let a=-1;a<=1;a++){const k=at[x+a+(z+c)*X];if(k<-1||abs(k-h)>1)ok=0;if(k!==h)same=0}open[x+z*X]=ok;dry[x+z*X]=ok&&same}
  // How many steps from one place to every other.
  const flood=(from,ok=open)=>{const d=new Int16Array(X*Z).fill(-1),q=[from];d[from]=0;for(let h=0;h<q.length;h++){const i=q[h];for(const k of [i+1,i-1,i+X,i-X])if(ok[k]&&d[k]<0&&abs(at[k]-at[i])<=1){d[k]=d[i]+1;q.push(k)}}return {d,q}}
  // How far you can run from a place in a straight line, in cells.
  const run=(from,a,most=70)=>{const x=from%X,z=from/X|0;let last=at[from];for(let l=1;l<most;l++){const i=round(x+cos(a)*l)+round(z+sin(a)*l)*X;if(!open[i]||abs(at[i]-last)>1)return l-1;last=at[i]}return most}
  return  keep_({at,roof,open,dry,flood,run,cell:(from,a,l)=>round(from%X+cos(a)*l)+round((from/X|0)+sin(a)*l)*X},()=>({set:[grid,X,Y,Z],held:[at,roof,open,dry]}),v_=>{[grid,X,Y,Z]=v_})
}
// ------------------------------------------------------------- the law
const cuts=[[[0,0,0],[1,0,.1]],[[1,0,0],[0,0,.1]],[[0,0,0],[0,1,.11]],[[0,1,0],[0,0,.1]]].map(q=>read(q))
const still=Object.freeze({move:[0,0,0],boost:false,stroke:null,guard:false,power:null,target:null,grab:null,throw:null,lean:null,tilt:null,gather:false,bear:false,will:false,act:null,mate:null,call:null,let:false})
// The plates somebody lost to you a moment ago. After a while without one it is forgotten: an accident is not a fight.
export const sores=(q,t,chips,W=TABLE)=>({n:(t-q.at>W.forgets?0:q.n)+chips,at:t})
export function climbing({s,opt,struck,seas=false,rock=()=>false,grid,solid,say,seed,arms,chip,shock,fill,dig=null,BITE,X,Y,Z,CELL,CRUISE,BOOST,STEP}){
  const sky=!!s.aloft,r=dice((seed^0x2c1b35)>>>0),T=TABLE,home=opt.home??0,here=opt.worlds?.[home]
  const worlds=here?opt.worlds.map(w=>({name:w.name,R:w.R,air:w.air,gravity:w.gravity??1,at:sub(w.at??[w.top[0],w.top[1]-w.R,w.top[2]],here.top)})):[]
  const cx=v=>floor(v/CELL+X/2),cy=v=>floor(v/CELL),cz=v=>floor(v/CELL+Z/2),mid=(i,h)=>[(i%X+.5-X/2)*CELL,h<0?1.5:(h+1)*CELL+T.stand,((i/X|0)+.5-Z/2)*CELL]
  const G=s.f.map(()=>({inside:!sky,gave:0,took:0,on:false,fly:sky,wet:false,up:false,upFor:0,left:-9,drop:0,wall:0,foot:0,skid:-9,base:[0,0,0],lunge:null,step:null,keep:null,want:-9,mark:null,path:null,mood:'stand',until:0,next:0,side:1,guard:0,hurt:-99,gain:-9,shed:-9,focus:0,short:-9,flee:0,had:{},hop:-9,next_:null,turn:0,wind:0,aim:null,power:1,fast:false,straight:0,nose:null,push:false,glide:null,after:null}))
  const S=s.climb={brings:[null,null],mood:'calm',inside:[!sky,!sky],since:0,asks:false,lead:0,home,over:home,high:0,near:0,atoms:[T.start,T.start],coh:[100,100],form:[0,0],blade:[false,false],wings:[sky,sky],mode:['ground','ground'],loose:[],total:T.total,leaving:0,nextAsk:40,grace:0,hush:0,sore:{n:0,at:-9},wind:[0,0],out:false}
  const past=[];let ids=0,pull=0
  // --- places: a trail of light along the quay you start on, then the other quays, then the roofs
  const land=sky?null:groundOf(grid,{X,Y,Z}),spots=[];let nest=[[-17,70,0],[17,70,0]],walks=null
  const lays=()=>{
    const all=[];for(let i=0;i<X*Z;i++)if(land.dry[i])all.push(i)
    const put=i=>mid(i,land.at[i]),flat=(p,q)=>hypot(p[0]-q[0],p[2]-q[2]),ways=[...Array(32).keys()].map(k=>k*PI/16)
    // Law of the start: on a quay near the middle, with a long way to run in front of you and somebody in sight.
    let best=null;for(const i of all){const p=put(i),l=hypot(p[0]+17,p[2]);if(l>75)continue;let long=0;for(const a of ways)long=max(long,land.run(i,a));const score=min(long,56)-l*.35;if(!best||score>best.score)best={i,score}}
    const clear=place({dry:land.dry,at:land.at,X,Z,cell:CELL,put,solid,within:p=>hypot(p[0],p[2])<60});if(clear)best=clear // a town with a square: you begin there
    if(best){
      const a=best.i,f=land.flood(a),sees=(i,k)=>{const p=put(i),q=put(k),d=sub(q,p),l=len(d);for(let t=1;t<l;t++)if(solid(add(p,d,t/l)))return false;return true}
      const b=all.filter(i=>f.d[i]>8&&flat(put(i),put(a))<46&&flat(put(i),put(a))>18&&sees(a,i)).sort((p,q)=>(clear?beside(put(a),clear.a,put(p))-beside(put(a),clear.a,put(q)):abs(flat(put(p),put(a))-32)-abs(flat(put(q),put(a))-32))||p-q)[0]??f.q.find(i=>f.d[i]>11)??a
      nest=[put(a),put(b)];walks=all.filter(i=>f.d[i]>=0&&f.d[i]<70)
      // The trail: a line of light along the longest straight run, then along the longest from its end.
      const leg=(from,at,not)=>{let w=null;for(const q of ways){if(not!==null&&cos(q-not)<-.5)continue;const l=land.run(from,q);if(!w||l>w.l)w={q,l}}let end=from;for(const m of at)if(m/CELL<=w.l){end=land.cell(from,w.q,m/CELL);spots.push(put(end))}return {end,q:w.q}}
      const one=leg(a,[14,64],null),two=leg(one.end,[84],one.q);leg(two.end,[70],two.q)
    }
    const far=(p,l=22)=>spots.every(q=>flat(q,p)>l)
    for(let t=0;t<900&&spots.length<14&&walks?.length;t++){const p=put(walks[floor(r()*walks.length)]);if(far(p))spots.push(p)}
    for(let t=0;t<4000&&spots.length<T.total;t++){const i=2+floor(r()*(X-4))+(2+floor(r()*(Z-4)))*X;if(land.roof[i]>=6){const p=mid(i,land.roof[i]);if(far(p)||t>2500)spots.push(p)}}
    for(let k=0;spots.length<T.total;k++)spots.push([cos(k)*40,12+k,sin(k)*40])
    s.f.forEach((f,i)=>{f.x=[...nest[i]];f.home=[...nest[i]];f.face=unit([nest[1-i][0]-nest[i][0],0,nest[1-i][2]-nest[i][2]])})
  };if(land)lays()
  const loose=x=>({id:ids++,x:[...x],v:[0,0,0],age:0,to:-1,rest:true})
  const settle=n=>{S.loose=[];for(let k=0;k<n;k++)S.loose.push(loose(sky?[0,70,0]:spots[k%spots.length]))}
  settle(T.total-2*T.start);if(arms)for(const f of s.f)if(f.arms.holds[0]===f.i)f.arms.holds[0]=-1
  for(const f of s.f)f.target=-1
  const steered=i=>!!s.flown[i]||s.minds[i]===false,person=()=>s.f.findIndex((_,i)=>s.flown[i]),both=()=>S.mood==='fight'
  const wield=(f,on)=>{if(!arms)return;if(on){if(!S.blade[f.i]){S.blade[f.i]=true;if(f.arms.holds[0]<0&&!f.arms.lost[0]&&arms.things[f.i]?.by===f.i)f.arms.holds[0]=f.i}}else{S.blade[f.i]=false;if(f.arms.holds[0]===f.i)f.arms.holds[0]=-1}}
  // --- gaining and losing. Nothing here makes a Super Atom or ends one.
  function grow(i,quiet){
    const f=s.f[i],n=S.atoms[i],o=1-i,waits=!steered(i)&&steered(o)&&!S.blade[o]&&n<needs.wings // hands against hands: the machine takes its blade when you have yours
    if(arms&&!S.blade[i]&&can('blade',n)&&!waits&&(s.minds[i]?.blade?.(s,i)??true)){wield(f,true);if(!quiet)say('earn',f.x,{by:i,what:'blade'});if(!steered(o)&&!S.blade[o]&&can('blade',S.atoms[o]))grow(o,quiet)}
    if(!steered(i)&&can('wings',n))S.wings[i]=true
  }
  function draws(i,most=1,from=1e9){ // the nearest loose ones come to somebody
    const f=s.f[i],room=T.most-S.atoms[i]-S.loose.filter(a=>a.to===i).length;let list=S.loose.filter(a=>a.to<0&&len(sub(a.x,f.x))<from).sort((a,b)=>len(sub(a.x,f.x))-len(sub(b.x,f.x))||a.id-b.id).slice(0,max(0,min(most,room)))
    for(const a of list){a.to=i;a.rest=false;a.age=0;const d=sub(a.x,f.x),l=len(d);if(l>70)a.x=add(f.x,d,70/l)}return list.length // light has no far: it steps out of the way it comes from
  }
  function sheds(i,n,way){ // shaken out of a body, for whoever is there first
    const f=s.f[i];let k=0;while(k<n&&S.atoms[i]>T.start){S.atoms[i]--;k++;const a=loose(f.x);a.rest=false;a.v=add(add(f.v.map(v=>v*.4),unit(way),9+6*r()),[(r()-.5)*14,8+5*r(),(r()-.5)*14]);S.loose.push(a)}
    if(k){S.shedAt=s.time;say('shed',f.x,{by:i,count:k,left:S.atoms[i]})}return k
  }
  function full(on){
    if(on){for(const i of [0,1]){const n=min(T.most-S.atoms[i],S.loose.length);S.loose.splice(0,n);S.atoms[i]+=n;S.wings[i]=true;grow(i,true)}say('earn',s.f[S.lead].x,{by:S.lead,what:'all'})}
    else{S.atoms=[T.start,T.start];for(const f of s.f){wield(f,false);S.wings[f.i]=sky;G[f.i].fly=sky}settle(T.total-2*T.start)}
  }
  // --- calm and fight
  function start(by,why){if(both())return;if(why!=='blow')comes(1-by,by);S.mood='fight';S.since=s.time;S.asks=false;S.leaving=0;s.f.forEach((f,i)=>{f.target=1-i;G[i].flee=0;G[i].next=s.time+.7;G[i].path=null});say('bout',s.f[by].x,{by,to:1-by,why})}
  // Called out from the other end of the sky, they step out of the light beside you, up there if you are up there.
  function comes(o,to){
    const f=s.f[to],q=s.f[o],d=sub(q.x,f.x),l=len(d);if(sky||l<T.comes||!G[to].fly&&l<T.gone||q.hold||q.heldBy.length)return
    const n=unit(G[to].fly?[d[0],d[1]*.2,d[2]]:[d[0],0,d[2]]);q.x=G[to].fly?add(f.x,n,T.comes*.4):[...nest[o]];q.p=body({mass:q.mass,v:G[to].fly?f.v:[0,0,0]}).p;q.v=velocity(q);q.trail=[];q.jumped=s.tick;over?.side(o,G[to].fly?G[to].inside:true);G[o].fly=G[to].fly;if(G[to].fly)S.wings[o]=true;say('comes',q.x,{by:o,to})
  }
  function stop(by,why){
    if(S.mood==='calm')return;S.mood='calm';S.since=s.time;S.asks=false;S.leaving=0;S.nextAsk=s.time+50;S.hush=s.time+T.hush;S.grace=s.time+6
    for(const f of s.f){f.target=-1;G[f.i].path=null;G[f.i].mood='stand';G[f.i].until=s.time+2;if(!steered(f.i)){fists.drop(f.i);f.act=null;f.draw=null;if(s.beams.length)s.beams=s.beams.filter(b=>b.by!==f.i||b.done);for(const w of s.wells)if(w.by===f.i)w.gone=true}}
    s.wells=s.wells.filter(w=>!w.gone);say('calm',s.f[by].x,{by,why})
  }
  // Whoever is struck is in a fight, whatever it was: a blow, a bus out of a gravity well, the wall you drove them through. A chip that flew by accident is none.
  const wakes=chips=>chips>0&&(S.sore=sores(S.sore,s.time,chips)).n>=T.sore
  const calm=i=>S.mood==='calm'||s.phase!=='fight'&&!steered(i)
  const cogs=cogsOf({s,T,G,S,say,steered})
  const laps=worlds.length&&!sky?lapsOf({s,G,S,R:here.R,say,cogs,steered}):null // how fast, in gears (gears.mjs)
  const fists=handsOf({cogs,s,struck,T,S,G,BITE,say,chip,shock,fill,armed:f=>arms?arms.armed(f):S.blade[f.i],steered})
  // --- the machine, when it is only living here
  function stroll(i){
    const f=s.f[i],g=G[i],o=s.f[1-i],d=sub(o.x,f.x),far=len(d),out={...still,move:[0,0,0]},t=s.time
    if(g.fly&&!sky){ // up here: beside you if you are up too and it cares to come, else home
      const come=g.mood==='follow'&&G[1-i].fly&&far<500,a=t*.35+i,to=come?add(add(o.x,[cos(a)*26,5+4*sin(a*.7),sin(a)*26]),o.v,.5):g.mood==='fly'&&t<g.until?[nest[i][0]+cos(a)*52,64+16*sin(a*.6),nest[i][2]+sin(a)*52]:null
      if(to){const w=sub(to,f.x),l=len(w);out.move=w.map(v=>v/max(l,14));out.boost=l>90||s.tick-f.rub<12;return out}
      const w=[nest[i][0]-f.x[0],0,nest[i][2]-f.x[2]],l=hypot(w[0],w[2]);out.move=l>3?[w[0]/max(l,12),max(-1,min(1,(max(nest[i][1]+(l>14?66:0),0)-f.x[1])*.05)),w[2]/max(l,12)]:[0,-.5,0];out.boost=l>120;return out
    }
    if(t>g.until||!g.mood){const k=r(),up=S.wings[i];g.path=null;g.mood=G[1-i].fly&&!sky&&up&&k<.6?'follow':k<.28?'stand':up&&k<.5?'fly':'walk';g.until=t+(g.mood==='stand'?3+4*r():g.mood==='walk'?14:18+10*r());if(g.mood==='follow'||g.mood==='fly'){out.move=[0,1,0];g.lift=true;return out}}
    if(g.lift){if(!g.fly)out.move=[0,1,0];else g.lift=false;if(t>g.until-10)g.lift=false;return out}
    if(g.mood==='walk'&&walks){
      if(!g.path){const to=walks[floor(r()*walks.length)];g.path=land.flood(to).d}
      const x=cx(f.x[0]),z=cz(f.x[2]),at=x+z*X;let k=at,n=g.path[k]
      if(!(n>=0)){let best=1e9;for(let c=-3;c<=3;c++)for(let a=-3;a<=3;a++){const q=x+a+(z+c)*X,l=hypot(a,c);if(g.path[q]>=0&&l<best){best=l;k=q}}if(best>9){g.mood='stand';return out}}
      else for(let h=0;h<4;h++){const m=[k+1,k-1,k+X,k-X].find(q=>g.path[q]===g.path[k]-1);if(m===undefined)break;k=m}
      const p=mid(k,0),w=[p[0]-f.x[0],0,p[2]-f.x[2]],l=hypot(w[0],w[2]);if(g.path[k]===0&&l<3){g.mood='stand';g.until=t+2+3*r();return out}
      out.move=[w[0]/max(l,1),0,w[2]/max(l,1)].map(v=>v*(far<9?.5:.62));return out
    }
    return out
  }
  const armed_=f=>arms?arms.armed(f):S.blade[f.i]
  // --- the machine with its feet on the ground: it comes in, circles, throws a punch and steps back out
  function brawl(i,u){
    const f=s.f[i],g=G[i],o=past[0]?.[1-i]??s.f[1-i],now=s.f[1-i],d=felt(f,{x:o.x,bulk:now.bulk}),flat=hypot(d[0],d[2]),n=[d[0]/max(flat,.1),0,d[2]/max(flat,.1)],side=[-n[2],0,n[0]],out={...still,move:[0,0,0]}
    if(f.hold||f.heldBy.length||f.seam)return u
    const K=rival.keen(g.gave,g.took,mild_(s,i)) // how much it wants it now
    if(now.down>0||s.time<S.since+.7){out.move=flat<9?n.map((v,k)=>-v*.4+side[k]*g.side*.5):[0,0,0];g.next=max(g.next,s.time+.55);return out} // it lets you get up
    if(s.time<g.guard){out.guard=true;return out}
    const q=f.fist,theirs=now.fist
    if(q.reel>0||q.move){g.plan=q.reel>0?0:g.plan;if(q.hit&&g.plan>0&&!q.next){g.plan--;out.stroke=g.up&&!g.plan?cuts[2]:cuts[0];g.next=s.time+rival.rest(K,r())}if(q.reel>0)g.next=min(g.next,s.time+q.reel+rival.answer(K));return out}
    if((now.act?.live||theirs.phase==='ready'&&theirs.age<.02)&&flat<(now.act?12:4)&&f.guardWait<=0&&!f.act&&r()<rival.cover(K)*(now.act?.12:1)){g.guard=s.time+.25+.35*r();out.guard=true;return out}
    if(flat>7){out.move=add(n,side,g.side*.18);out.boost=flat>16;const l=hypot(...out.move);out.move=out.move.map(v=>v/l)}
    else{out.move=add(side.map(v=>v*g.side*.5),n,flat<3?-.45:.1)}
    if(d[1]>3&&flat<16&&G[i].on&&r()<.05)out.move[1]=1 // up after you
    if(s.time>g.next&&flat<9&&abs(d[1])<7&&!f.act&&f.wait<=0&&f.down<=0){g.next=s.time+rival.rest(K,r());if(r()<.4)g.side=-g.side;const k=r();g.plan=rival.plan(K,k);g.up=k>.86;out.stroke=armed_(f)?cuts[floor(r()*4)]:cuts[0]}
    else if(can('hurl',S.atoms[i])&&flat>14&&flat<70&&s.time>g.next&&f.charge>14e6&&r()<.01){g.next=s.time+2;out.power='hurl'}
    return out
  }
  // The jobs of a controller become what the hands and feet already know. A press counts once, and early ones are kept for a moment.
  function does(f,w){
    const j=w.jobs,g=G[f.i],had=g.had,press=k=>j[k]&&!had[k],m=[...w.move],air=g.fly||!g.on&&s.time-g.left>.14,o=s.f[1-f.i];let x={...w,move:m,boost:w.boost||j.boost||j.run&&!air},want=null
    if(j.rise||j.jump&&g.fly&&!g.swim){m[1]=1;x.lifts=true;if(!x.tips)x.tips=1}else if(j.jump&&!g.fly&&!g.on&&!g.swim&&f.v[1]<-2)m[1]=1;else if(j.drop)m[1]=-1;if(g.swim){g.sinks=j.dodge?(g.sinks??0)+STEP:0;const calm=!both();if(j.drop||j.dodge&&(calm||g.sinks>.18))m[1]=-1;else if(j.jump||j.rise)m[1]=1;if(calm&&j.dodge)x={...x,jobs:{...j,dodge:false}}}else g.sinks=0
    if(press('jump'))g.hop=s.time
    if(press('quick'))want='quick';if(press('heavy'))want='heavy'
    if(want){g.next_={what:want,at:s.time};g.wind=0}
    const armed=armed_(f),q=g.next_;if(j.heavy||want)g.aim=w.aim??null
    if(q&&s.time-q.at>.38&&!(g.wind>0))g.next_=null
    if(q&&!w.stroke){
      if(!armed||q.what==='heavy'&&(!air||o.fist.lofted)){x.job=q.what;g.next_=null} // hands: fists.mjs keeps its own next one
      else if(q.what==='quick'){if(!f.act&&f.wait<=0){x.stroke=cuts[g.turn++%2];g.next_=null}}
      else if(j.heavy&&!f.act)g.wind=min(fists.HANDS.wind,g.wind+STEP)
      else if(!f.act&&f.wait<=0){g.power=1+fists.HANDS.wound*g.wind/fists.HANDS.wind;g.wind=0;if(g.power>1+fists.HANDS.wound*fists.HANDS.breaks/fists.HANDS.wind)x.will=true;x.stroke=cuts[g.aim==='away'||g.aim===null&&o.x[1]<f.x[1]-3?0:g.aim==='down'?3:2];g.next_=null}
    }
    if(!q&&g.wind>0)g.wind=0
    for(const k of JOBS)had[k]=j[k];return x
  }
  // What everybody asked for, before the arena does it. Outside hands stay as they are, but for what nobody has earned yet.
  function hands(u){
    if(s.lift)for(const g of G)g.fly=true // the ride carries whoever is on it, wings or not
    past.push(s.f.map(f=>({x:f.x,v:f.v})));if(past.length>24)past.shift()
    const p=person();if(p>=0)S.lead=p
    s.f.forEach((f,i)=>{
      let w=u[i];const g=G[i],o=s.f[1-i],mine=steered(i),far=len(felt(f,o));if(w.jobs)w=does(f,w)
      if(s.flown[i]){
        if(w.full!==null&&w.full!==undefined)full(w.full)
        if(w.dare&&s.phase==='fight'){if(!both())start(i,S.asks?'yes':'dare')}
        if(w.quit)stop(i,'asked')
        if(S.mood==='calm'&&(w.stroke||w.job||w.grab)&&far<T.near)f.target=1-i // a blow this near is meant for them
      }
      if(!mine){
        if(s.lift)w={...still,move:[0,1,0],boost:true}
        else if(calm(i))w=sky?{...still,move:[0,0,0]}:stroll(i)
        else if(!sky&&!s.minds[i]?.whole){ // a head (heads.mjs) walks and flies for itself
          const up=G[1-i].fly,mark=T.help(S.atoms[i]);
          if(!up&&g.fly&&far<140)w={...w,move:[w.move[0]*.5,-1,w.move[2]*.5],stroke:null,power:null,boost:false} // you are on the ground, so it comes down to you
          else if(!g.fly&&!(up&&S.wings[i]))w=!steered(1-i)&&S.wings[i]&&s.time-S.since>16?{...still,move:[0,1,0]}:brawl(i,w) // two machines take off by themselves, for whoever watches
          else if(!g.fly)w={...still,move:[0,1,0]}
          else{const d=sub(o.x,f.x),m=[...w.move];if(o.x[1]>110||f.x[1]>130||far>90){const l=max(far,1);for(let k=0;k<3;k++)m[k]=far>mark*.7?d[k]/l+m[k]*.35:m[k]*.8+d[k]/l*(k===1?.7:0);const n=max(1,hypot(...m));w={...w,move:m.map(v=>v/n),boost:far>70||w.boost&&far>30}}
            // It means a blow from further than a blow reaches: it flies in with it, at its own speed, where you can see it come.
            if(w.stroke&&far>mark)S.brings[i]={stroke:w.stroke,until:s.time+T.brings}
            const b=S.brings[i];if(b){if(s.time>b.until||f.down>0||f.act||o.down>0)S.brings[i]=null;else if(far>mark)w={...w,stroke:null,power:null,guard:false,boost:true,move:unit(d)};else{w={...w,stroke:b.stroke};S.brings[i]=null}}}
          if(o.down>0&&w.stroke)w={...w,stroke:null}
        }
      }
      if(mine){
        const askedUp=!!(w.jobs?.jump||w.jobs?.rise||w.lifts||w.move[1]>.35||f.last?.askedUp)
        if(askedUp){
          const roofed=!sky&&g.inside!==false&&f.x[1]<Y*CELL-2&&f.v[1]<2.5&&(solid([f.x[0],f.x[1]+2.2,f.x[2]])||solid([f.x[0],f.x[1]+3,f.x[2]]))
          const code=upDecision({drained:!!(f.last&&(f.last.phase==='empty'||f.last.phase==='hush'||f.last.phase==='sends')),held:f.heldBy.length>0,down:f.down>0||f.out,frozen:!!f.upFrozen,roof:roofed,fly:g.fly,boost:!!w.boost,swim:!!g.swim,on:!!g.on,moving:hypot(w.move[0],w.move[2])>.25})
          if(code===5)g.roofHold=(g.roofHold??0)+STEP;else g.roofHold=0
          if(code>=1&&code<=5&&(code!==5||g.roofHold>=.12)){
            if(s.time-(g.upStopAt??-9)>=2.2||g.upStopWhy!==code){
              g.upStopAt=s.time;g.upStopWhy=code
              const who=code===2&&f.heldBy[0]>=0?s.f[f.heldBy[0]]?.name:undefined
              say('up-stop',f.x,{by:i,why:UP_STOP_WHY[code],...(who?{who}:null)})
            }
          }
        }else g.roofHold=0
      }
      if(w.power&&!can(w.power,S.atoms[i])){if(mine&&s.time-g.short>1.2){g.short=s.time;say('short',f.x,{by:i,what:w.power,needs:needs[w.power],has:S.atoms[i]})}w={...w,power:null}}
      u[i]=fists.read(f,cogs.read(f,w))
    })
  }
  // --- in the air
  const heights=x=>worlds.map(w=>len(sub(x,w.at))-w.R)
  const over=worlds.length&&!sky?layersOf({s,G,S,here,say,gone:f=>worlds[home].R<here.R/2&&!onTop(s.broken?.[home],sub(f.x,worlds[home].at),false),edge:f=>worlds[home].R<here.R/2?overEdge(s.broken?.[home],here.R,f.x):null}):null,real=f=>over?over.real(f):f.x // where a body really is among the worlds
  const thin=f=>sky||!worlds.length?1:1+max(0,min(...heights(real(f)))-150)/T.thin
  const pull_=over?pullOf({s,G,S,T,worlds:[...worlds,...others(here.top)],home,say,real,steered,velocity}):null // what a world does to whoever leaves its air, passes it by, or falls (pull.mjs)
  const tips_=sky?null:divesOf({s,G,S,T,say,steered,walk:f=>T.cruise*quick(f)*min(4,1+(thin(f)-1)*.35),place:pull_?f=>pull_.place(f):null,g:heavy_})
  // How fast you want to go, before a blow or a hold has its say. Only your own hands and how high you are decide.
  function pace(f,u,want){
    const n=S.atoms[f.i],g=G[f.i],m=u.move,ml=len(m);g.after=null;if(sky)return g.base=want;const goes=legs?.goes(f,u,want);if(goes){g.after=-1;return g.base=goes}
    // Straight on in a boost, and faster: after two seconds as much again. Nose down, faster still. A turn starts it over.
    if(u.boost&&ml>.3){const w=unit(m),a=g.nose??w,lifting=!!(u.lifts||m[1]>.35),ok=dot(w,a)>(lifting?.6:.93);g.straight=ok?g.straight+STEP:max(0,g.straight-(lifting?2:6)*STEP);g.nose=unit(add(a,w,.03))}else{g.straight=max(0,g.straight-3*STEP);g.nose=null}
    const long=1+T.longer*ease((g.straight-.7)/(T.long-.7)),airThin=pull_?pull_.thin(f,m,thin(f)):thin(f),more=airThin*(1+T.dive*max(0,-m[1])),geared=cogs.air(f,more,ml),k=(u.boost?(geared===null?min(T.fast,T.boost(n)*long*more)*quick(f):geared/max(ml,.05))/BOOST:T.cruise*quick(f)/CRUISE*min(4,1+(airThin-1)*.35))*(steered(f.i)||s.lift?1:T.chase),v=want.map(v=>v*k)
    if(u.boost&&geared>0)g.after=cogs.aims(f)*len(v)/geared // the way there is what you get step by step, and this is where it goes
    if(u.boost||ml<.05)return g.base=v
    const l=len(v),keep=len(f.v)*exp(-STEP*2.4/T.let);if(keep>l)g.after=l;return g.base=keep>l?v.map(x=>x*keep/max(l,1e-9)):v // let go of a boost and you slow down, you do not stop
  }
  function steer(f,o,u,want,pull_,dt){
    const tip=tips_?.drive(f,u,STEP);if(tip)return tip
    const g=G[f.i],q=f.act,m=u.move,ml=len(m),d=between(f,o),far=len(d),n=S.atoms[f.i],sp_=len(f.v),held=grip(S.mood==='fight',far),own=ml<.05&&!u.boost?rest(sp_,held,max(T.hold,sp_*T.still)):cogs.bends(f,max(u.boost?T.push:way(held,T.hold),sp_*T.swerve)),off=ml>.2&&dot(m,d)<-.25*ml*far;g.lunge=null
    const by=fists.drive(f,u);if(by&&(g.fly||sky)){return {want:by.v.map((v,k)=>v??f.v[k]),pull:2600}}
    if(f.step){ // a step goes to the one you fight only while you steer that way. Else it goes where you steer
      if(g.step!==f.step){g.step=f.step;g.keep=[...f.v];g.sent=o.i<0||ml>.2&&dot(m,d)<.6*ml*far;if(g.sent)f.step.to=add(f.x,ml>.2?unit(m):f.face,70)}
      return {want:unit(sub(f.step.to,f.x)).map(v=>v*C*.86),pull:pull_}
    }
    if(g.step){g.step=null;if(g.sent)f.p=body({mass:f.mass,v:unit(ml>.2?m:f.face).map(v=>v*min(T.fast,max(len(g.keep),ml>.2?40:0)))}).p}
    if(!q)return {want,pull:sky?pull_:own}
    if(q.kind==='strike'){
      if(!q.live)return {want:g.base.map(v=>v*.8),pull:own}
      const age=q.age-q.ready;if(age>.5)q.until=min(q.until,q.age)
      if(o.i>=0&&far<T.help(n)&&age<T.helped&&!off){const thrown=o.down>0||o.fist.reel>0,ov=len(o.v),w_=unit(d),v=add(w_.map(v=>v*max(min(70+24*n,36+far*7),(q_=>q_>220?q_:0)(dot(f.v,w_)))),o.v,thrown?0:min(.65,T.carry/max(ov,1)));g.lunge=v;return {want:v,pull:2600}}
      return {want:g.base,pull:own}
    }
    if(q.kind==='grab'&&q.live&&far<230&&!off){const theirs=len(o.v);g.lunge=want.map(v=>v*min(1,((far<40?60:300)+(theirs>20?theirs:0))/max(len(want),1)));if(far>=40||d[1]>2.5||theirs>20)q.carried=true;g.lunge.hand=q.carried===true} // from the ground too, an open hand carries you all the way to them, up as well as along
    if(off)return {want:g.base,pull:own} // whatever the hands are doing, steering away is steering away
    return {want,pull:pull_}
  }
  // What somebody who flies does with that in one step (smooth.mjs). Whatever is quicker than flying goes past it. gain: how much harder they push than on their first flight. share: a push is a force, so it moves a light body more and a heavy one less. yours: 0 where a world has them, 1 where their way is their own. n: up, where up and to the side are two pushes.
  function glides(f,w,dt,gain,share,yours=1,n=null){
    const g=G[f.i],kin=f.fist,own=w.pull*share;if(sky||s.lift||!g.fly||g.after===-1||w.pull>=2600||f.act||f.step||f.knock||f.down>0||f.heldBy.length||f.grip?.piece||kin.dodge||kin.reel>0||!(dt>0)){g.glide=null;return w}
    const l=len(w.want),v=len(f.v),going=g.after!==null&&l>1e-6&&Math.abs(l-len(g.base))<1e-6*l,want=going?w.want.map(x=>x*g.after/l):w.want
    const heavy=v=>v*laws.weight(min(C*.99,v)),rate=going?Math.abs(heavy(l)-heavy(v))/STEP:own,more=w.pull<=760?gain(sub(want,f.v).map((x,k,a)=>x/max(len(a),1e-9)*own)):1,all=own*more
    const r=smooth({was:g.glide,v:f.v,want,own:all,up:going&&l>v?min(all,rate):all,down:going&&l<v?min(all,rate):all,dt,tick:s.tick,yours,asks:w.want,n});g.glide=r.keep
    return {want:r.want,pull:max(w.pull,r.push*1.001/more/share),flies:w.pull<=760?w.pull:0}
  }
  const fade=(f,v,own,dt,steers,share)=>{const r=fades({was:G[f.i].glide,v:f.v,want:v,dt,tick:s.tick,steers});G[f.i].glide=r?r.keep:null;return r&&{want:r.want,pull:max(own,r.push*1.001/share),flies:own<=760?own:0}}
  // Which way a body looks: at the one it fights when that is near, else where it is going.
  function look(f,u,d){
    const g=G[f.i],far=len(d),v=hypot(f.v[0],f.v[2]),blow=fists.way(f),low=!g.fly&&!sky;if(blow)return blow
    if(f.fist.reel>0)return f.fist.reelWay.map(v=>-v) // they look at whoever hit them
    // Only a blow, a guard, a lock and somebody right in front of you turn you to them. Everything else is your own way (ahead.mjs).
    const eye=locked(f,u,s.f,low);if(eye)return eye
    if(turnsTo({f,move:u.move,d,far,low,v}))return low?[d[0],0,d[2]]:undefined
    if(!g.fly&&!sky){if(v>2.5)return toward(f.face,[f.v[0],0,f.v[2]]);const h=hypot(f.face[0],f.face[2]);return h>.1?[f.face[0],0,f.face[2]]:[1,0,0]}
    const m=u.move;if(len(m)>.12)return hypot(m[0],m[2])>.12?toward(f.face,[m[0],m[1]*.4,m[2]]):[f.face[0],0,f.face[2]];return [f.face[0],f.face[1]*.9,f.face[2]]
  }
  // --- on the ground
  const R2=here?here.R:6000,sea=()=>1.5 // inside a world the sea is level under you, wherever you go: the world curves away round YOU (layers.mjs)
  // The floor under somebody: how high they would stand, and whether it is water.
  function under(x,deep=2,own=1){
    const out=hypot(x[0],x[2]);if(out>150)return {y:sea(out),wet:true}
    let y=1.5,wet=true;const top=cy(x[1]-1.2),sole=.8*own,X0=cx(x[0]-sole),X1=cx(x[0]+sole),Z0=cz(x[2]-sole),Z1=cz(x[2]+sole)
    for(let a=X0;a<=X1;a++)for(let c=Z0;c<=Z1;c++)for(let h=top;h>=max(0,top-deep);h--)if(grid.get(a,h,c)){const q=(h+1)*CELL+T.stand;if(q>y&&q<x[1]+.9){y=q;wet=false}break}
    return {y,wet}
  }
  const swim=seas&&!sky?swimOf({s,T,G,S,say,grid,rock,body,CELL,cx,cy,cz,steered}):null;swim?.over(sea) // in the water, on your own arms and legs (swim.mjs)
  function fall(f){const g=G[f.i];g.fly=false;g.on=false;g.hop=-9;S.mode[f.i]='ground'}
  function rise(f,first){const g=G[f.i];g.fly=true;g.on=false;g.wall=0;g.rose=s.time;S.wings[f.i]=true;S.mode[f.i]='air';f.onFoot=f.afoot=false;say('takeoff',f.x,{by:f.i,first:!!first,speed:len(f.v)})}
  const legs=sky||!dig||opt.answers===false?null:legsOf({s,S,G,T,CELL,X,Z,grid,dig,say,rise,steered,velocity,STEP})
  const lifted=(f,t,ask)=>{if(!t)return ask();f.x[1]+=t;const a=ask();f.x[1]-=t;return a}
  function feet(f,u,dt){const t=tall(f);if(!t)return feet_(f,u,dt,0,0);f.x=[f.x[0],f.x[1]-t,f.x[2]];const a=feet_(f,u,dt,t,SIZES.wide*(sizeOf(f)-1));f.x=[f.x[0],f.x[1]+t,f.x[2]];return a}
  function feet_(f,u,dt,taller,wider){
    const g=G[f.i];if(sky||f.step)return false
    if(g.inside===false&&!(f.down>0)){if(!g.fly){if(swim)swim.clear(f);rise(f)}f.pin=0;f.onFoot=false;g.low=0;g.on=false;g.wet=false;g.sunk=false;return false} // out in the open there is no ground and no sea: you fly
    if(g.fly&&!S.wings[f.i]&&!s.lift)fall(f) // the ride put you down
    f.pin=0;const i=f.i,n=S.atoms[i],m=u.move,up=m[1]>.35,hop=s.time-g.hop<T.early,press=up&&!g.up||hop,sped=u.boost&&!g.fast;g.up=up;g.fast=u.boost;g.upFor=up?g.upFor+dt:0
    const st=under(f.x,g.fly?4:2,sizeOf(f)),by=lifted(f,taller,()=>fists.drive(f,u));if(swim&&g.fly){if(g.swim||f.swim)swim.clear(f);if(steered(i)&&f.sea?.wet>.6&&!u.boost&&len(f.v)<40)fall(f)}
    if(swim&&!g.fly){g.sunk=false
      if(st.wet&&hypot(f.x[0],f.x[2])<=150&&rock(f.x[0],f.x[2]))st.wet=false // a broken quay is a place to stand
      if(swim.step(f,u,dt,st,by))return true
    }else if(f.sea&&st.wet){const deep=1.5-f.x[1],on_=hypot(f.v[0],f.v[2]);if(f.v[1]<-16&&deep>-3&&(on_<T.skim*.9||-f.v[1]>on_)||deep>2.5)g.sunk=true;else if(deep<.6&&f.v[1]>-6)g.sunk=false;if(g.sunk){f.onFoot=false;g.on=false;return false}}else g.sunk=false;if(!swim&&st.wet&&hypot(f.v[0],f.v[2])>=T.skim*.9)st.y+=T.wade // quick feet stay on top of it
    let gap=f.x[1]-st.y;if(g.fly&&legs?.meets(f,u,dt,{gap,wet:st.wet,floor:st.y,busy:!!by||busyIn(f,u)})){fall(f);g.drop=-f.v[1];f.x[1]=st.y;gap=0}
    if(g.fly&&hop){
      g.hop=-9
      const v=[f.v[0],max(f.v[1],0)+T.hopUp,f.v[2]]
      // Keep the usual jump. At light's edge add the push to momentum instead of asking for an impossible speed.
      f.p=len(v)<C?body({mass:f.mass,v}).p:[f.p[0],max(f.p[1],0)+T.hopUp*f.mass,f.p[2]]
      say('leap',f.x,{by:i,speed:T.hopUp,air:true})
    }
    if(g.fly){ // you come down by flying down
      f.onFoot=f.afoot=false;const o=f.target>=0?s.f[f.target]:s.f[1-i],waits=letsDown({gap,wet:st.wet||abs(st.y-sea(hypot(f.x[0],f.x[2])))<=.1,up:m[1],rising:f.v[1],boost:u.boost,flat:hypot(f.v[0],f.v[2]),since:s.time-(g.rose??-9),busy:busyIn(f,u),limp:f.down>0||!!s.lift||gap>=.35&&!steered(i),fight:S.mood==='fight',above:o?o.x[1]-tall(o)-f.x[1]:0,near:!!o&&len(sub(o.x,f.x))<90})
      g.low=waits===null?0:(g.low??0)+dt;if(gap<.35&&(m[1]<-.3||g.pull?.dive)||waits!==null&&g.low>waits){fall(f);g.drop=max(0,-f.v[1])}else return false
    }
    let [vx,vy,vz]=f.v,sp=hypot(vx,vz),ml=hypot(m[0],m[2]);const was=g.on,on=gap<.24&&vy<4&&!(g.wall>0);g.on=on;g.wet=st.wet
    const push=legs?.step(f,u,dt,{was,on,gap,wet:st.wet,floor:st.y,up,press,hop,sped,ml,sp,by});if(push===true)return true;const goes=push==='hop';if(push&&!goes){[vx,vy,vz]=push;sp=hypot(vx,vz)}
    if(on&&!was){if(g.drop>9)say('touch',f.x,{by:i,speed:g.drop,wet:st.wet});g.drop=0}
    if(on){g.left=s.time;if(vy<=0)g.push=false}else g.drop=max(g.drop,-vy)
    const swims=!swim&&st.wet&&gap<.6&&sp<T.skim&&!(u.boost&&ml>.1&&sp>T.skim*.6)
    if((press||goes)&&(on||s.time-g.left<T.late)&&f.down<=0&&!(by&&!f.fist.hit)){g.hop=-9;vy=T.jump(n)*(swims?.75:1);g.on=false;g.left=-9;g.leapt=s.time;say('leap',f.x,{by:i,speed:vy,wet:st.wet})}
    // Off your feet and into the air for good: hold up, press jump again in the air, or push off with a boost. Whatever speed you had comes along.
    else if(S.wings[i]&&f.down<=0&&(up&&(g.upFor>.2||press&&!on||u.lifts&&!on)||!on&&(hop&&s.time-(g.leapt??-9)>.12||sped&&ml>.3))){g.hop=-9;rise(f);f.p=body({mass:f.mass,v:[vx,max(vy,10),vz]}).p;return true}
    const to=ml>.05?[m[0]/ml,m[2]/ml]:null,dir=sp>.6?[vx/sp,vz/sp]:to??[f.face[0],f.face[2]]
    if(by){const k=1-exp(-dt*by.k);vx+=(by.v[0]-vx)*k;vz+=(by.v[2]-vz)*k;if(by.v[1]!==null){vy+=(by.v[1]-vy)*k;if(vy>2)g.on=false};sp=hypot(vx,vz)}
    else if(g.lunge){const l=hypot(g.lunge[0],g.lunge[2]),k=1-exp(-dt*(g.lunge.hand?24:on?13:9));vx+=(g.lunge[0]-vx)*k;vz+=(g.lunge[2]-vz)*k;if(g.lunge.hand&&g.lunge[1]>0)vy+=(g.lunge[1]-vy)*k;else if(on&&g.lunge[1]>4&&l<60)vy=min(15,g.lunge[1]*.4);sp=hypot(vx,vz)}
    else if(on&&vy<4){
      const least=(T.brake(n)+sp*T.bite)*nimble(f),top=ml*(swims?(u.boost?14:9)+n*.6:(u.boost?cogs.top(f)??T.run(n)*quick(f):T.jog(n)*quick(f))*(steered(i)?1:T.chase))*fists.slows(f),grab=st.wet?.6:1
      if(to){
        const a=atan2(dir[0]*to[1]-dir[1]*to[0],dir[0]*to[0]+dir[1]*to[1]);let h=atan2(dir[1],dir[0])
        if(sp<4||swims)h=atan2(to[1],to[0]);else if(abs(a)>1.9&&sp>16){if(s.time-g.skid>.5)say('skid',f.x,{by:i,speed:sp});g.skid=s.time;sp=max(0,sp-least*2.2*grab*dt)}
        else{const w=(cogs.turn(f,sp)??min(T.turn,T.grip(n)*grab/max(sp,3))*nimble(f))*dt;h+=sign(a)*min(abs(a),w);if(abs(a)>.5&&sp>26&&s.time-g.skid>.35){g.skid=s.time;say('skid',f.x,{by:i,speed:sp*.6})}}
        if(!(abs(a)>1.9&&sp>16)||sp<4){const goal=top*max(.6,cos(a));if(sp<T.first&&goal>T.first&&!swims)sp=min(goal,max(sp,sp+T.accel(n)*3*nimble(f)*dt));sp+=max(-(sp>top*1.15&&u.boost?6+sp*T.coast:least)*grab*dt,min((cogs.push(f,sp)??T.accel(n)*nimble(f)*grab*(1-.5*min(1,sp/max(top,1))))*dt,goal-sp))}
        vx=cos(h)*sp;vz=sin(h)*sp
      }else{const k=max(0,sp-(fists.ground(f)?T.slides:least*cogs.roll(f,sp))*grab*dt)/max(sp,1e-9);vx*=k;vz*=k;sp*=k}
    }else{ // in the air on your own legs: a little say, and a glide while you hold up. A boost pushes you on, once
      if(sped&&to&&!g.push){const l=max(sp,T.glide+2*n);vx=to[0]*l;vz=to[1]*l;sp=l;vy=max(vy,3);g.push=true;say('leap',f.x,{by:i,speed:l,air:true})}
      const glide=(up||g.push&&u.boost)&&vy<0,a=(glide?26:15)*dt,keep=max(sp,glide?16+2*n:9+n);if(to){vx+=to[0]*a;vz+=to[1]*a;const l=hypot(vx,vz);if(l>keep){vx*=keep/l;vz*=keep/l}}sp=hypot(vx,vz)
    }
    // up a wall, if you came at it fast enough
    const ahead=(far_,h)=>{if(!to)return to;const far=far_+wider;return solid([f.x[0]+to[0]*far,f.x[1]+h,f.x[2]+to[1]*far])}
    if(g.wall>0){
      if(to&&(ahead(2.6,-1)||ahead(2.6,.6))&&g.wall>3){g.wall-=T.fall*.7*dt;vy=g.wall;vx=to[0]*4;vz=to[1]*4}
      else{const go=to?max(14,g.came*.5):0;g.wall=0;vy=min(max(vy,7),11);if(to){vx=to[0]*go;vz=to[1]*go}}
    }else if(on&&to&&sp>2){
      const look=1.7+sp*.27+wider,top=cogs.goes(f)&&sp>20?3:min(3,1+floor(n/3));let h=0;const x=f.x[0]+to[0]*look,z=f.x[2]+to[1]*look,low=cy(f.x[1]-1.2);while(h<=top&&grid.get(cx(x),low+h,cz(z)))h++
      if(h&&h<=top&&!grid.get(cx(x),low+h+1,cz(z))){vy=sqrt(2*T.fall*(h*CELL+.7-(gap<0?gap:0)));g.on=false} // over a kerb without a word
    }
    if(!on&&!(g.wall>0)&&to&&vy<5&&sp>12&&cogs.goes(f)){const soon=1.7+sp*.13;if(ahead(soon,-1.4)&&!ahead(soon,2.8)&&!ahead(soon*.5,2.8)){let lip=-1.4;while(lip<2&&ahead(soon,lip+.5))lip+=.5;const t=max(.08,(soon-1)/sp);vy=max(vy,min(20,(lip+3+T.fall*.5*t*t)/t))}}
    if(!(g.wall>0)&&to&&g.pace>T.scale&&ahead(2.4,0)&&ahead(2.4,3.2)&&f.v[0]*to[0]+f.v[2]*to[1]<g.pace*.6){g.came=g.pace;g.wall=min(60,g.pace*.8+6);vy=g.wall;say('scale',f.x,{by:i,speed:g.pace});g.pace=0}
    g.pace=max(sp,(g.pace??0)-60*dt)
    if(swim&&to&&g.on&&!(g.wall>0)&&!by&&sp<12&&!ahead(2.4,.4)){const l=k=>solid([f.x[0]+to[0]*2-to[1]*k,f.x[1]+.4,f.x[2]+to[1]*2+to[0]*k]),a=l(1.45),b=l(-1.45);if(a!==b){const k=a?-7:7;vx-=to[1]*k;vz+=to[0]*k}}
    if(g.on&&vy<4)vy=st.wet&&swims?max(vy,(st.y-f.x[1])*4):max(-6,min(4,-gap*(gap<0?9:22)))-(st.wet&&!g.inside&&hypot(f.x[0],f.x[2])>150?(vx*f.x[0]+vz*f.x[2])/sqrt(max(1,R2*R2-Math.pow(f.x[0],2)-Math.pow(f.x[2],2))):0)
    else if(!(g.wall>0)&&!(by&&by.v[1]!==null)){vy=max(-75,vy-T.fall*dt);if((up||g.push&&u.boost)&&vy<-T.sink&&!on)vy+=(-T.sink-vy)*(1-exp(-dt*6))}
    f.p=body({mass:f.mass,v:[vx,vy,vz]}).p
    f.onFoot=g.on&&!swims;f.stride??={distance:0};f.stride={distance:f.stride.distance+dt*(sp<.4?0:11*Math.tanh(sp/11))/sizeOf(f)};f.gliding=!g.on&&up&&vy<0;f.afoot=!g.on&&!swims&&!(g.wall>0);f.wades=!!st.wet
    if(f.onFoot&&sp>6&&f.stride.distance-g.foot>2.83){g.foot=f.stride.distance;say('foot',[f.x[0],st.y-1.4,f.x[2]],{by:i,speed:sp,wet:st.wet,...(taller?{size:sizeOf(f),shake:shiver(f,sp)}:null)})}
    if(!S.wings[i]&&can('wings',n)&&((g.on||s.time-g.left<.4)&&sp>=T.lift&&u.boost||!g.on&&(g.upFor>.5||g.push&&u.boost)&&sp>=T.leap)){S.wings[i]=true;f.v=velocity(f);rise(f,true);f.p=body({mass:f.mass,v:[vx,17,vz]}).p}
    return true
  }
  // --- outside the town. The sea is round, the other worlds are solid, and the sky has no lid.
  function beyond(f){
    if(sky||!worlds.length)return false
    const out=hypot(f.x[0],f.x[2]);const open=G[f.i].inside===false;if(!open&&out<=150&&f.x[1]>-90)return false
    // On the level sheet the same water takes a body on either side of the quays.
    if(!open&&!swim){const y=sea(out)+tall(f);if(f.x[1]<y){if(f.downed?.part===1)f.downed.rest=s.tick;if(f.v[1]<-25)say('splash',f.x,{by:f.i,speed:len(f.v)});f.x=[f.x[0],y,f.x[2]];if(f.p[1]<0)f.p=[f.p[0],0,f.p[2]]}}
    if(open)for(const w of worlds){const d=sub(f.x,w.at),l=len(d),R_=w.R+1.5-(swim?.low(f)??0)+tall(f);if(l<R_){const n=d.map(v=>v/l),k=dot(f.p,n);if(dot(f.v,n)<-25)say('splash',f.x,{by:f.i,speed:len(f.v)});f.x=add(w.at,n,R_);if(k<0)f.p=add(f.p,n,-k)}}
    if(!G[f.i].fly&&out>T.legs&&!(S.way?.[f.i]>0)){const n=[f.x[0]/out,f.x[2]/out],v=f.p[0]*n[0]+f.p[2]*n[1],k=max(0,v)*(1-exp(-(out-T.legs)*.004*STEP));f.p=[f.p[0]-n[0]*k,f.p[1],f.p[2]-n[1]*k]} // so far from any land legs tire. Nothing pulls you back, and wings know no far
    f.v=velocity(f);return open||!swim
  }
  // --- after everybody has moved
  function step(dt,along){
    fists.step(dt);legs?.after(dt)
    for(const f of s.f){const g=G[f.i],q=f.act;S.wind[f.i]=max(g.wind,f.fist.wind)/fists.HANDS.wind;if(!steered(f.i))continue // a blow that finds nobody is over soon, and so is what comes after it
      if(q?.kind==='strike'&&q.live&&(f.target<0||len(sub(s.f[1-f.i].x,f.x))>34))q.until=min(q.until,q.ready+.22);if(f.fist.missed)f.fist.missed=false}
    for(const e of s.events)if(e.type==='miss'&&steered(e.by))s.f[e.by].wait=min(s.f[e.by].wait,T.short)
    const landed=['hit','clash','burn','soak','mirror','sunder','dive','collapse','spring']
    for(const e of [...s.events]){
      const by=e.by===0||e.by===1?e.by:-1;if(e.type==='ready'){if(opt.start>0)S.since=s.time;else stop(S.lead,'over');S.coh=[100,100];S.form=[0,0];continue}
      if(e.type==='win'&&by>=0){sheds(1-by,3,sub(s.f[1-by].x,s.f[by].x));S.leaving=0;continue}
      if(by<0)continue
      if(e.type==='grab'&&e.to===1-by&&s.flown[by])start(by,'blow')
      if(S.mood==='calm'&&s.phase==='fight'&&e.to===1-by&&s.flown[by]&&s.time>=S.hush&&(e.type==='knockout'||wakes(e.chips)))start(by,'blow')
      if(!landed.includes(e.type))continue
      if(e.type==='hit'){G[by].gave++;G[1-by].took++}
      G[0].hurt=G[1].hurt=s.time;if(S.mood==='calm'&&s.phase==='fight'&&e.type!=='collapse'&&s.time>=S.hush)start(by,'blow')
      if(!['hit','clash','beam','burn','sunder','dive','collapse'].includes(e.type))continue
      // The same whole-number rules the page has always used for coherence (extras/coherence-laws.mjs).
      const d=1-by,focus=s.f[d].guard>=0||s.f[d].gather?1:0,drop=coherence_hit(e.type==='dive'||e.type==='collapse'?12:e.type==='sunder'||e.type==='burn'?9:6,focus?11:4);if(drop>100)continue
      const old=S.form[d];S.coh[d]=max(0,S.coh[d]-drop);const form=form_state(S.coh[d],focus);if(form<=3)S.form[d]=form
      if((S.form[d]>old||S.coh[d]===0)&&s.time-G[d].shed>T.shake*(S.coh[d]>0?1:1.6)){G[d].shed=s.time;sheds(d,S.form[d]===3?2:1,sub(s.f[d].x,s.f[by].x))}
      if(e.type!=='clash'&&s.time-G[by].gain>T.gain&&(steered(by)||S.atoms[by]<=S.atoms[d]+1)){G[by].gain=s.time;draws(by)}
    }
    s.f.forEach((f,i)=>{const g=G[i];g.gave*=rival.fade(dt);g.took*=rival.fade(dt)
      if(f.guard>=0||f.gather||S.mood==='calm'){g.focus+=dt;if(g.focus>=.75&&S.coh[i]<100){g.focus=0;const k=attention_restore(10,S.form[i]);if(k<255){S.coh[i]=min(100,S.coh[i]+k);const m=form_state(S.coh[i],1);if(m<=3)S.form[i]=m}}}else g.focus=0
      if(!S.blade[i]&&arms&&f.arms.holds[0]===i)f.arms.holds[0]=-1
      if(S.mood==='calm'&&s.phase==='fight'){if(!(f.act||f.seam||f.hold))f.target=-1
        if(f.chips.length&&s.time-g.hurt>3&&s.time>(g.heal??0)){g.heal=s.time+T.heal;const c=f.chips.shift();f.armour.set(c.cell.x,c.cell.y,c.cell.z,c.id)}}
      else if(both())f.target=1-i
      S.mode[i]=g.fly?'air':g.swim||g.wet&&g.on?'water':'ground'})
    // loose Super Atoms: they lie where they are, and come to whoever is near
    for(const a of S.loose){
      a.age+=dt
      if(a.to<0&&!sky){let best=-1,near=T.gather;if(a.rest||a.age>.8)for(const f of s.f){if(S.atoms[f.i]>=T.most||f.down>0||!steered(f.i)&&S.mood==='calm'&&S.atoms[f.i]>=S.atoms[S.lead])continue;const l=len(sub(f.x,a.x));if(l<near){near=l;best=f.i}}if(best>=0){a.to=best;a.age=0;a.rest=false}}
      if(a.to>=0){const f=s.f[a.to],d=sub(f.x,a.x),l=len(d),v=26+a.age*70+len(f.v),k=min(l,v*dt);a.x=add(a.x,d,k/max(l,1e-9));if(l-k<T.take){const i=a.to;if(!takes(S.atoms[i],S.loose.filter(q=>!q.gone).length)){a.to=-1;a.rest=true;continue}a.gone=true;S.atoms[i]++;G[i].got=s.time;say('atom',f.x,{by:i,has:S.atoms[i]});grow(i)}continue}
      if(a.rest)continue
      const floor_=under(a.x),high=!sky&&a.x[1]<Y*CELL+40;a.v=a.v.map(v=>v*exp(-dt*.9));if(high)a.v[1]-=16*dt;a.x=add(a.x,a.v,dt);if(high&&a.x[1]<floor_.y){a.x[1]=floor_.y;a.v=[a.v[0]*.6,abs(a.v[1])*.35,a.v[2]*.6];if(len(a.v)<2)a.rest=true}
      if(!sky&&a.age>25&&s.f.every(f=>len(sub(f.x,a.x))>300)){a.x=[...spots[a.id%spots.length]];a.rest=true;a.v=[0,0,0]} // nobody came for it: it goes back to the town
    }
    if(S.loose.some(a=>a.gone))S.loose=S.loose.filter(a=>!a.gone)
    const lead=S.lead;if(steered(lead)&&s.phase==='fight'&&S.atoms[lead]<needs.wings&&s.time-max(G[lead].got??0,G[lead].drew??0)>T.patience){G[lead].drew=s.time;draws(lead)}
    // Two who are there for themselves gather what lies about while they fight, a little every few seconds, whoever has less first: so a fight begins on foot and ends in the sky.
    if(both()&&s.phase==='fight'&&!steered(0)&&!steered(1)&&s.minds[0]?.whole&&!opt.start&&s.time>S.since+4&&s.time>(S.feeds??0)){S.feeds=s.time+3;draws(S.atoms[0]<=S.atoms[1]?0:1)}
    // The other one keeps pace with you, out of the same 24. When it holds more than you, in calm it lets some go.
    const p=S.lead,o=1-p;if(!steered(o)&&s.phase==='fight'&&s.time>pull){const n=S.atoms[p]-S.atoms[o];if(n>0){pull=s.time+(both()?.35:5);draws(o)}else if(n<-1&&!both()){pull=s.time+3;sheds(o,1,sub(s.f[p].x,s.f[o].x))}else pull=s.time+.5}
    // where in all of it the one you follow is
    const f=s.f[S.lead],q=s.f[1-S.lead],d=sub(f.x,q.x),far=len(d);S.gap=far
    if(worlds.length){
      const from=s.f.map(g=>g.x)
      laps?.step(dt,hands_);pull_?.step(dt,hands_,STEP);if(along)along(from)
      for(const q of s.slabs)if(q.torn&&q.hands.length){const g=s.f[q.hands[0]],was=from[q.hands[0]];if(g&&g.x!==was)q.at=add(q.at,sub(g.x,was))} // and what hangs from a hand goes the same way
      over?.step();laps?.hears(s.events);const h=heights(real(f));S.near=S.over;S.out=hypot(f.x[0],f.x[2])>150||f.x[1]>260;let k=0;for(let j=1;j<h.length;j++)if(h[j]<h[k])k=j;S.over=k;S.high=h[k];S.far=h
      // Law of the way: far from every world nothing holds you, and the space itself goes along with you. Everybody beside you is carried alike, so a fight out there is still a fight.
      const w=G[S.lead].fly&&!s.seams?.length?T.tide*ease((h[k]-T.deep)/4500)*openWay(h[k])*(1-FALLS.drifts*(G[S.lead].pull?.fold??0))*dt:0;S.tide=w/dt
      if(w>0){const at=f.x,by=f.v.map(v=>v*w),before=along&&s.f.map(g=>g.x);for(const g of s.f)if(len(sub(g.x,at))<900){g.x=add(g.x,by);g.was=null;g.trail=g.trail.map(t=>[t[0]+by[0],t[1]+by[1],t[2]+by[2],t[3]]);for(const c of g.chips)c.x=add(c.x,by);if(g.step)g.step.to=add(g.step.to,by)}
        if(along)along(before)
        for(const b of s.beams)b.from=add(b.from,by);for(const a of S.loose)if(a.to>=0)a.x=add(a.x,by);for(const h of s.wells)if(len(sub(h.at,f.x))<900)h.at=add(h.at,by);for(const h of s.slabs)if(h.torn&&h.hands.length)h.at=add(h.at,by)}}
    // Going away is a way to end it.
    if(both()&&s.phase==='fight'&&!sky&&!f.hold&&!f.heldBy.length){
      const m=hands_[S.lead]?.move??[0,0,0],goes=len(m)>.2?dot(m,d)>.3*len(m)*far:false,since=max(G[0].hurt,S.since)
      S.leaving=far>T.away&&goes&&s.time-since>.8?S.leaving+dt/T.awayFor:max(0,S.leaving-dt*1.2);if(S.leaving>=1||far>T.gone&&goes||far>T.gone*3)stop(S.lead,'away')
    }
    if(S.mood==='calm'&&!sky&&s.phase==='fight'&&!S.asks&&s.time>S.nextAsk&&far<45&&S.atoms[p]>=3&&steered(p)){S.asks=true;S.nextAsk=s.time+75;S.asked=s.time;say('asks',q.x,{by:o,to:p})}
    if(S.asks&&s.time-S.asked>12)S.asks=false
    if(!both()&&!sky&&s.phase==='fight'&&!steered(0)&&!steered(1)&&s.time>max(S.since+3,S.grace))start(0,'dare') // nobody's hands on either of them: somebody asked to watch
  }
  let hands_=[]
  // A fist does not send anybody over the horizon. More Super Atoms, further.
  function thrown(f,o){if(fists.cut(f,o))return;const most=T.thrown(S.atoms[f.i]);if(S.atoms[f.i]>=12)return;for(const [g,k] of [[o,1],[f,.6]]){const v=len(g.v);if(v>most*k)g.p=body({mass:g.mass,v:g.v.map(x=>x*most*k/v)}).p;g.v=velocity(g)}}
  // Into another arena, with everything they hold. What lay loose here lies loose there: the same number of them.
  function hand(to,{put}={}){
    if(!to)return;const n=S.loose.length,B=to.state;for(const k of ['atoms','coh','form','blade','wings'])B.S[k]=[...S[k]]
    for(const k of ['mood','asks','lead','leaving'])B.S[k]=S[k];const late=B.time()-s.time;for(const k of ['glow','way'])if(S[k]&&B.S[k]){B.S[k]=[...S[k]];S[k]=S[k].map(()=>0)} // the heat is yours and not the place'sB.S.since=S.since+late;B.S.nextAsk=S.nextAsk+late
    // The fall belongs to the body. Its start can predate the next world’s clock.
    if(S.fall){B.S.fall=S.fall.map(q=>q&&{...q});S.fall.fill(null)}
    G.forEach((g,i)=>Object.assign(B.G[i],{...g,path:null,step:null,lunge:null,mood:'stand',until:B.time()+2,next:g.next+late,hurt:g.hurt+late,gain:-9,shed:-9,guard:0,skid:-9,left:-9,heal:0,short:-9,fly:B.sky||g.fly||B.sky!==sky&&S.wings[i],had:{...g.had},hop:-9,next_:null,glide:null,inside:sky&&!B.sky,lap:null,pull:g.pull?{...g.pull,v:null,by:-1,near:-1,lead:null,hand:null,since:B.S.fall?.[i]?g.pull.since+late:-1}:null}));for(const g of G)g.pull=null;B.S.inside=B.G.map(g=>g.inside)
    to.lay(n);to.greet();S.atoms=[T.start,T.start];S.mood='calm';S.wings=[sky,sky];S.asks=false;for(const f of s.f)wield(f,false);for(const g of G){g.fly=sky;g.inside=!sky}S.inside=G.map(g=>g.inside);settle(T.total-2*T.start)
  }
  if(opt.start>0){S.atoms=s.f.map(()=>min(T.most,opt.start|0));settle(T.total-S.atoms[0]*2);for(const i of [0,1])grow(i,true);start(0,'dare')}
  return  keep_({crash:(f,v)=>!!legs?.crash(f,v),state:{S,G,time:()=>s.time,sky,worlds},TABLE,fists,calm,hands(u){hands(u);hands_=u},pace,steer(f,o,u,want,p,dt=STEP,gain=()=>1,share=1){const w=steer(f,o,u,want,p),go=(z,yours,n)=>glides(f,z,dt,gain,share,yours,n);return pull_?pull_.wish(f,u,w,STEP,go,(v,steers)=>fade(f,v,w.pull,STEP,steers,share)):go(w)},outer:f=>!!pull_&&G[f.i].inside===false,feet,look,beyond,thrown,step,hand,
    lay:settle,
    ground(){if(!land)return;const g=groundOf(grid,{X,Y,Z});for(const k of ['at','roof','open','dry'])land[k].set(g[k]);spots.length=0;nest=[[-17,70,0],[17,70,0]];walks=null;lays();for(const q of G)q.path=null;settle(S.loose.length)}, // another town stands here now
    // Whoever was left a long way behind is not dragged along: somebody already lives here.
    greet(){if(sky)return;const f=s.f[S.lead],o=s.f[1-S.lead];if(len(sub(o.x,f.x))>2000){o.x=[...nest[1]];o.p=[0,0,0];o.v=[0,0,0];o.trail=[];o.chips=[];o.jumped=s.tick;over?.side(o.i,true);G[o.i].fly=false;S.mood='calm'}},
    free:(f,w)=>steered(f.i)&&(w.move[1]<-.2||hypot(w.move[0],w.move[2])>.2),force:f=>{const k=G[f.i].power;G[f.i].power=1;return T.force(S.atoms[f.i])*k},
    // For whoever wants to put somebody down somewhere: the start places, and every place light lies at.
    nest:()=>nest.map(p=>[...p]),spots:()=>spots.map(p=>[...p]),fly(i,on=true){S.wings[i]=S.wings[i]||on;G[i].fly=on;S.mode[i]=on?'air':'ground'},
    // The jobs this law does by name, so whoever reads a controller leaves them alone. Breaking out is ours only while it is a fist that holds you.
    get takes(){const f=s.f[S.lead],q=f.fist;return ['quick','heavy','wind','jump','chase','boost','rise','drop','run','dodge','gear',...(q.reel>0||f.down>0&&q.lofted)&&!f.heldBy.length?['out']:[]]},
    out:()=>over?.all(), // everybody told by the outside ruler, before the fight goes to another world
    side:(i,on)=>over?.side(i,on),line:(i,from,dir)=>over?over.line(i,from,dir):{from,dir},
    held:()=>S.atoms[0]+S.atoms[1]+S.loose.length,
    print(mix,h){for(const v of [...S.atoms,...S.coh,S.loose.length,S.mood==='fight'?1:0,...G.map(g=>g.fly?1:0)])h=mix(h,v);for(const a of S.loose)for(const v of a.x)h=mix(h,round(v*1e3));return fists.print(mix,h)}},()=>({set:[s,opt,grid,solid,say,seed,arms,chip,shock,fill,BITE,X,Y,Z,CELL,CRUISE,BOOST,STEP,ids,pull,nest,walks,hands_],held:[sky,r,T,home,here,worlds,G,S,past,land,spots,cogs,fists,R2]}),v_=>{[s,opt,grid,solid,say,seed,arms,chip,shock,fill,BITE,X,Y,Z,CELL,CRUISE,BOOST,STEP,ids,pull,nest,walks,hands_]=v_})
}
