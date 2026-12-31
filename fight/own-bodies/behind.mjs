// The picture runs a little behind the count, so a body can already know what it is about to do.
// The match is counted as before and never hears of this: here is only a copy of it, taken after each step and shown BEHIND steps later.
// Whoever draws gets the copy instead of the match. Every thing in it keeps being the same thing from step to step (a fighter, a blow, a
// beam), because the drawing remembers much by thing. Events, words and broken walls wait as long as the bodies do, so sound and picture agree.
export const BEHIND=24,DEEP=9 // steps of 1/120 s; how deep one thing inside another is copied
const STAY=new Set(['grid','minds','sides','things','glass','f','events','dirty']) // read from the match itself, or carried below on their own
import {pull} from './brake.mjs'
const RING=64,NUM=11 // what the bodies may ask of the time to come: place, speed, what they do
const PART={tempo:['places']} // of these only so much is ever drawn; the rest is long, and is read from the match itself
// Most of a match does not change for seconds. What has been quiet is looked at every fourth picture only, so it may be shown up to a fifteenth of a second late;
// what moves, and what a body does or has done to it, is looked at every time.
import {watch_age} from './pace/laws.mjs'
import {sameSites} from './pace/sites.mjs'
const SLOW=4,WARM=watch_age(1,0),ALWAYS=new Set(['x','within','v','face','act','down','struck','swung','guard','out','hold','heldBy','draw','step','flung','meet','seam','chips','trail','charge','target','hands'])
const AT_ONCE=new Set(['slabs','loose','beams','wells','blasts','holds','blown','gone','shocks','duos']),FIXED=watch_age(2,0) // what flashes or grips, looked at every time as well
const JOLT=9 // m/s in one step: more than anybody's own push can do (760 m/s2 is 6.3)
const none=Object.freeze([]),HEARD=new Set(['crash','slam','break','collapse','crumble','topple','sonic','burn','splash','out','win','hit','land','throw','beam'])
/** A length for the picture. The match counts its own in a slower way that is the same on every computer. */
export const hypot=(x,y=0,z=0,w=0)=>Math.sqrt(x*x+y*y+z*z+w*w)
const SLOTS=32 // more than ever wait in the line: a tape is written again only long after it was shown
const NUMB=0,SET=1,DROP=2,ROW=3,LONG=4,LIST=5,FIELD=6,CHIPS=7 // what comes next on a tape
const WHOLE=new Set(['trail','blocks']),FAST=['x','v','face'],NEW={} // lists whose things never change once they are in; what every step carries on its own; nothing written yet
class Tape{constructor(){this.op=new Uint8Array(1<<13);this.num=new Float64Array(1<<15);this.ref=[];this.end=0}} // what changed since the moment before, written down in one line: numbers here, everything else there
class Twin{constructor(o){this.src=null;this.o=o;this.who=false;this.at=-1;this.keys=[];this.was=[];this.heat=[];this.hot=null;this.last=null}} // one thing, its copy, and what the tape said about it last
class Row{constructor(){this.o=[];this.was=[];this.rest=null}} // a small row of numbers, or a list of things that never change
const tracks=new WeakMap() // shown fighter -> what comes next for them

export function behind(live,{steps=BEHIND,hold=()=>false,slow=SLOW}={}){
  const L=live.s,N=L.f.length,twins=new WeakMap(),view=ArrayBuffer.isView
  let taken=0,given=0,heard=0;const loud=[],tapes=[] // the last bangs and flashes of the picture; the tapes
  const twin=o=>{let w=twins.get(o);if(!w){twins.set(o,w=new Twin(Array.isArray(o)?[]:view(o)?new o.constructor(o.length):{}));w.src=o}return w}
  const f=L.f.map(p=>{const w=twin(p);w.who=true;return w.o})
  // Only what changed goes on the tape, so whoever stands still costs next to nothing. Small rows of numbers (a place, a speed) belong to where they stand, because
  // the match makes most of them anew at every step. Everything else keeps its own copy for as long as it lives.
  let T=null,op=null,num=null,ref=null,o_=0,n_=0,r_=0,full=true // full: everything in this thing is looked at, not only what moves
  const room=n=>{if(n_+n>num.length){const a=new Float64Array(Math.max(num.length*2,n_+n));a.set(num);num=T.num=a}}
  const say=(kind,o)=>{if(o_>=op.length){const a=new Uint8Array(op.length*2);a.set(op);op=T.op=a}op[o_++]=kind;ref[r_++]=o}
  /** What stands at place i (called q) of w is now x. */
  function put(w,i,q,x,d,many){
    const was=w.was[i]
    if(typeof x==='number'){if(was!==x){w.was[i]=x;say(NUMB,w.o);ref[r_++]=q;if(n_>=num.length)room(1);num[n_++]=x}return}
    if(typeof x!=='object'||x===null){if(was!==x){w.was[i]=x;say(SET,w.o);ref[r_++]=q;ref[r_++]=x}return}
    if(was instanceof Twin&&was.src===x){
      if(was.at!==taken&&!was.who){
        if(q==='list'&&full&&L.shocks?.includes(w.src)&&sameSites(x,was.was))was.at=taken
        else deep(was,x,d,many)
      }
      return
    }
    if(Array.isArray(x)){
      const m=x.length
      if(q==='chips'||WHOLE.has(q)){let t=was;if(!(t instanceof Row)||t.rest===null&&q==='chips'){t=w.was[i]=new Row;if(q==='chips')t.rest=[];say(SET,w.o);ref[r_++]=q;ref[r_++]=t.o}if(q==='chips')chips(t,x,m);else list(t,x,m);return}
      if(m<17){let k=0;while(k<m&&typeof x[k]==='number')k++;if(k===m){row(w,i,q,x,m,was);return}}
    }else if(!view(x)){const p=Object.getPrototypeOf(x);if(p!==Object.prototype&&p!==null){other(w,i,q,x,was);return}}
    if(d<=0&&!twins.get(x)?.who){if(was!==x){w.was[i]=x;say(SET,w.o);ref[r_++]=q;ref[r_++]=x}return}
    const c=w.was[i]=twin(x);say(SET,w.o);ref[r_++]=q;ref[r_++]=c.o;if(c.at!==taken&&!c.who){const up=full;full=true;deep(c,x,d,many);full=up} // it may have been away: all of it
  }
  function row(w,i,q,x,m,was){
    let t=was,k=0;if(!(t instanceof Row)||t.rest!==null){t=w.was[i]=new Row;say(SET,w.o);ref[r_++]=q;ref[r_++]=t.o;k=-1}
    const a=t.was;if(k===0&&a.length===m){while(k<m&&a[k]===x[k])k++;if(k===m)return}
    a.length=m;say(ROW,t.o);room(m+1);num[n_++]=m;for(k=0;k<m;k++)num[n_++]=a[k]=x[k]
  }
  // A list that only grows at its end and falls away at its beginning (a trail) is written down as just that.
  function list(t,x,m){
    const a=t.was,n=a.length;let k=0;if(n){while(k<n&&k<9&&a[k]!==x[0])k++;if(k===9||n-k>m)k=n;for(let j=k;j<n;j++)if(a[j]!==x[j-k]){k=n;break}}
    if(k===0&&m===n)return
    say(LIST,t.o);room(2);num[n_++]=k;num[n_++]=m-n+k;for(let j=n-k;j<m;j++)ref[r_++]=x[j];if(k)a.splice(0,k);for(let j=n-k;j<m;j++)a[j]=x[j]
  }
  function other(w,i,q,x,was){
    if(x instanceof Set){if(was instanceof Set&&was.size===x.size){let all=true;for(const v of x)if(!was.has(v)){all=false;break}if(all)return}x=new Set(x)}else if(x instanceof Map)x=new Map(x);else if(was===x)return
    w.was[i]=x;say(SET,w.o);ref[r_++]=q;ref[r_++]=x
  }
  function deep(w,x,d,many){
    w.at=taken
    if(view(x)){const m=many>0&&x.length>2000?Math.min(x.length,many*3):x.length,a=w.last??=new x.constructor(x.length);let k=0;while(k<m&&a[k]===x[k])k++;if(k===m)return
      const b=x.subarray(k,m);a.set(b,k);say(FIELD,w.o);room(m-k+2);num[n_++]=k;num[n_++]=m-k;num.set(b,n_);n_+=m-k;return}
    const row=Array.isArray(x),n=!row&&x.n>0?x.n:0,heat=w.heat
    if(row&&w.was.length!==x.length){w.was.length=x.length;w.hot=null;say(LONG,w.o);room(1);num[n_++]=x.length}
    if(!full&&w.hot!==null){const h=w.hot,keys=w.keys;for(let j=0,m=h.length;j<m;j++){const i=h[j],q=row?i:keys[i],was=o_,all=heat[i]===FIXED;full=all;put(w,i,q,x[q],d-1,n);if(o_!==was&&!all)heat[i]=WARM}full=false;return}
    const up=full,hot=w.hot??=[];full=true;let c=0 // a thing seen for the first time is looked at whole
    if(row)for(let i=0,m=x.length;i<m;i++){const was=o_;put(w,i,i,x[i],d-1,0);if((heat[i]=o_!==was?WARM:heat[i]>0?heat[i]-1:0)>0)hot[c++]=i}
    else{let i=0,keys=w.keys
      for(const q in x){if(keys[i]!==q){turn(w,x);keys=w.keys;i=keys.indexOf(q)}const was=o_;put(w,i,q,x[q],d-1,n);if((heat[i]=ALWAYS.has(q)?FIXED:o_!==was?WARM:heat[i]>0?heat[i]-1:0)>0)hot[c++]=i;i++}
      if(i<keys.length)turn(w,x)}
    hot.length=c;full=up
  }
  // The names in a thing are not the same as before: those that are gone are taken away, the others keep what was said of them.
  function turn(w,x){const keys=[],was=[];for(const q in x){const k=w.keys.indexOf(q);keys.push(q);was.push(k<0?NEW:w.was[k])}for(const q of w.keys)if(!keys.includes(q)){say(DROP,w.o);ref[r_++]=q}w.keys=keys;w.was=was;w.heat.fill(WARM)}
  // Splinters: one that lies still only grows older.
  function chips(t,x,m){
    const a=t.was,rest=t.rest;if(!m&&!a.length)return
    say(CHIPS,t.o);room(m*11+1);num[n_++]=m;a.length=rest.length=m;const v=num
    for(let i=0;i<m;i++){const p=x[i],fresh=a[i]!==p;if(!fresh&&rest[i]===true&&p.still===true){v[n_++]=0;v[n_++]=p.age;continue}
      v[n_++]=fresh?2:1;v[n_++]=p.age;if(fresh){a[i]=p;ref[r_++]=twin(p).o;ref[r_++]=p}rest[i]=p.still===true
      const y=p.x,u=p.v;v[n_++]=y[0];v[n_++]=y[1];v[n_++]=y[2];v[n_++]=u[0];v[n_++]=u[1];v[n_++]=u[2];v[n_++]=p.still===undefined?-1:p.still?1:0;v[n_++]=p.near===undefined?-1:p.near;v[n_++]=p.fell===undefined?-1:p.fell}
  }
  // The tape is played: every line changes one place in the copy.
  function play(q){
    T=q.T;({op,num,ref}=T);n_=r_=0
    for(let at=0,end=T.end;at<end;at++){const o=ref[r_++];switch(op[at]){
      case NUMB:o[ref[r_++]]=num[n_++];break
      case SET:{const k=ref[r_++];o[k]=ref[r_++];break}
      case ROW:{const m=num[n_++];if(o.length!==m)o.length=m;for(let k=0;k<m;k++)o[k]=num[n_++];break}
      case LONG:o.length=num[n_++];break
      case LIST:{const k=num[n_++],m=num[n_++];if(k)o.splice(0,k);for(let j=0;j<m;j++)o.push(ref[r_++]);break}
      case FIELD:{const k=num[n_++],m=num[n_++];o.set(num.subarray(n_,n_+m),k);n_+=m;break}
      case DROP:delete o[ref[r_++]];break
      case CHIPS:heap(o)}}
  }
  function heap(t){
    const m=num[n_++],v=num;t.length=m
    for(let k=0;k<m;k++){const how=v[n_++],age=v[n_++];if(how===2){const p=ref[r_++],c=ref[r_++];if(!p.x)Object.assign(p,c,{x:[0,0,0],v:[0,0,0]});t[k]=p}
      const p=t[k];p.age=age;if(how===0)continue
      const x=p.x,u=p.v;x[0]=v[n_++];x[1]=v[n_++];x[2]=v[n_++];u[0]=v[n_++];u[1]=v[n_++];u[2]=v[n_++];const s=v[n_++],near=v[n_++],fell=v[n_++]
      if(s>=0||p.still!==undefined)p.still=s>0;if(near>=0)p.near=near;if(fell>=0||p.fell!==undefined)p.fell=fell<0?undefined:fell}
  }
  const S=Object.create(L),top=new Twin(S),odd=new Twin([])
  const fast=L.f.map(()=>null) // where each fighter's place, speed and front stand
  const A=live.a?Object.create(live.a):null
  Object.defineProperty(S,'f',{value:f,writable:true,enumerable:true,configurable:true});S.events=[];S.dirty=new Set
  let hands=null,stats=null,look=none,told=[],result=null,rest=[]
  const line=[],ring=new Float64Array(RING*N*NUM),brakes=new Float32Array(RING*N),jolts=new Float64Array(N),vel=new Float64Array(N*3)
  // A jolt is a change of speed nobody chose: a blow, a wall, a throw. The bodies must not know of it before it lands.
  function note(){const at=taken%RING*N*NUM;for(let i=0;i<N;i++){const p=L.f[i],o=at+i*NUM,j=i*3,dx=p.v[0]-vel[j],dy=p.v[1]-vel[j+1],dz=p.v[2]-vel[j+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(taken&&(p.struck?.time===L.time||d>JOLT&&!p.step||p.down>0||p.heldBy?.length))jolts[i]++
    brakes[o/NUM]=taken&&d>JOLT?pull(p,L.time,d,dx,dy,dz,vel,j):0
    vel[j]=p.v[0];vel[j+1]=p.v[1];vel[j+2]=p.v[2]
    ring[o]=p.x[0];ring[o+1]=p.x[1];ring[o+2]=p.x[2];ring[o+3]=p.v[0];ring[o+4]=p.v[1];ring[o+5]=p.v[2]
    ring[o+6]=p.out?-1:p.down>0?3:p.act?p.act.live?2:1:0;ring[o+7]=jolts[i];ring[o+8]=p.face[0];ring[o+9]=p.face[1];ring[o+10]=p.face[2]}}
  // Every second step is written down whole. For the one between, places and speeds are exact and the small things are a hundredth of a second old. Whoever plays gets every step.
  const shot=(whole=taken%2===0||want()===0)=>{T=tapes[taken%SLOTS]??=new Tape;({op,num,ref}=T);o_=n_=r_=0
    let i=0;for(const k in L)if(!STAY.has(k)){let x=L[k];if(whole&&PART[k]&&x)x=part(k,x);if(top.keys[i]!==k){const at=top.keys.indexOf(k);if(at<0){top.keys.splice(i,0,k);top.was.splice(i,0,NEW)}else{top.keys.splice(i,at-i);top.was.splice(i,at-i)}}full=(taken/2+i)%slow===0||AT_ONCE.has(k);if(whole||typeof x!=='object'||x===null)put(top,i,k,x,DEEP,0);i++}
    note()
    if(whole){L.f.forEach((p,j)=>{const w=twin(p);full=(taken/2+j)%slow===0;moved(w,j);deep(w,p,DEEP,0)});full=true
      again(0,live.hands);again(1,live.stats);again(2,live.a?.look?live.a.look():null)}
    T.end=o_;ref.length=r_;const all={T,whole,events:L.events.slice(),dirty:cells(),told:live.told?.length?live.told.slice():none,result:live.result??null};taken++;return all}
  const parts={}
  function part(k,x){let p=parts[k];if(!p||p.of!==x){p=parts[k]={of:x,cut:{}};Object.setPrototypeOf(twin(p.cut).o,x)}for(const q of PART[k])p.cut[q]=x[q];return p.cut}
  // The hands of all are made anew at every step. They are nobody's to remember, so the new ones take the place of the old.
  function again(i,x){const w=odd.was[i];if(Array.isArray(x)&&w instanceof Twin&&w.src!==x&&!twins.has(x)){w.src=x;for(let j=0;j<x.length;j++){const c=w.was[j],y=x[j];if(c instanceof Twin&&!c.who&&c.src!==y&&typeof y==='object'&&y!==null&&!Array.isArray(y)&&!view(y)&&!twins.has(y))c.src=y}}put(odd,i,i,x,3,0)}
  // Place, speed and front are shown at every step, the whole moment only at every second: so what the tape said of them last no longer stands.
  function moved(w,j){let at=fast[j];if(!at||at.keys!==w.keys)at=fast[j]={keys:w.keys,i:FAST.map(q=>w.keys.indexOf(q))};for(const i of at.i){const r=w.was[i];if(r instanceof Row)r.was[0]=NaN}}
  // The list of broken cells is for the drawing alone, and whoever draws empties it. Nobody draws the match itself any more, so it is emptied here.
  function cells(){const d=L.dirty;if(!d?.size)return none;const a=[...d];d.clear();return a}
  function show(q){play(q);if(q.whole)[hands,stats,look]=odd.o
    else{const at=given%RING*N*NUM;for(let i=0;i<N;i++){const p=f[i],o=at+i*NUM;for(let k=0;k<3;k++){p.x[k]=ring[o+k];p.v[k]=ring[o+3+k];p.face[k]=ring[o+8+k]}}}
    for(const e of q.events){S.events.push(e);if(e.at&&HEARD.has(e.type)){loud.push({type:e.type,at:e.at,time:S.time,n:++heard});if(loud.length>12)loud.shift()}}for(const i of q.dirty)S.dirty.add(i);for(const t of q.told)told.push(t)
    result=q.result;given++}
  // How many copies are shown for this step: one as a rule. None while the delay is being built up, two while it is being used up.
  function many(){const over=line.length-1-want();return over>=12?3:over>0?2:over===0?1:given<2?0:taken%4?1:0}
  const want=()=>live.seat>=0||hold()?0:steps
  function keep(){line.push(shot());S.events=[];S.dirty=new Set;told=[];for(let n=many();n>0&&line.length;n--)show(line.shift())}
  const shown=Object.create(live,{
    s:{value:S,enumerable:true},live:{value:live},told:{get:()=>told},hands:{get:()=>hands},stats:{get:()=>stats},result:{get:()=>result},
    late:{get:()=>line.length},
    step:{value:(...a)=>{const r=live.result?live.rest():live.step(...a);keep();return r}},
    rest:{value:(...a)=>{const r=live.rest(...a);keep();return r}},
    // Somebody else counted a step (a field shared with a friend): stand where they stand, at once.
    follow:{value:()=>{line.push(shot(true));S.events=[];S.dirty=new Set;told=[];while(line.length)show(line.shift())}},
  })
  if(A){Object.defineProperty(A,'s',{value:S});A.look=()=>look;Object.defineProperty(shown,'a',{value:A,enumerable:true})}
  f.forEach((p,i)=>tracks.set(p,{ring,N,i,live,loud,brakes,width:NUM,slots:RING,get left(){return line.length},get now(){return given-1}}))
  show(shot(true));S.events=L.events.slice();S.dirty=new Set(L.dirty);told=live.told?.slice()??[]
  return shown
}

/** What a shown fighter will be doing k steps from now, at most as far as the count has come: [x,y,z,vx,vy,vz,what,jolts so far,face x,y,z]. Null for anybody who is not a copy. */
export function soon(f,k,out=[]){
  const t=tracks.get(f);if(!t)return null
  const n=Math.max(0,t.now+Math.min(k,t.left)),o=(n%RING)*t.N*NUM+t.i*NUM;for(let i=0;i<NUM;i++)out[i]=t.ring[o+i]
  out.far=Math.min(k,t.left);return out
}
/** How far away another one is right now in the picture, metres. */
export function gapTo(f,j){const t=tracks.get(f);if(!t||!(j>=0&&j<t.N))return Infinity;const o=t.now%RING*t.N*NUM,a=o+t.i*NUM,b=o+j*NUM,r=t.ring;return hypot(r[a]-r[b],r[a+1]-r[b+1],r[a+2]-r[b+2])}
export const known=f=>tracks.get(f)??null
