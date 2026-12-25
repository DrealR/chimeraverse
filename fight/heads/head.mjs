// A head: somebody who is there for themselves. It looks, wants something, tries it, sees whether it worked, and is glad or cross about it.
// Rule: everything below. It never sees more than a person could: the other one a fifth of a second ago (`old`), and its own body now. It moves the same hands and feet
// a person has at a controller, by the same names (quick, heavy, jump, dodge, rise ...), so it can do nothing a person cannot.
// Mass: none. No page and no clock; its chance is its own dice, counted in its own memory, so the same fight comes out the same everywhere and a copy of a fight copies its thoughts too.
import {PHRASES,wayOf} from './ways.mjs'
import {reader,read,answer} from './deji.mjs'
import {holdsOf} from './holds.mjs'
import {FAST} from './fast.mjs'
const {min,max,abs,sqrt,imul}=Math,len=a=>sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]),sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const AIR=Object.freeze({top:62,wide:95}) // m: how high and how far from the middle of the town a fight goes by itself. Whoever wants to see one should not have to look for it
export const TIMES=Object.freeze({turn:[.8,2.4],give:1.6,hot:7,glad:6,tired:11,calm:.5,answer:[.28,.6],breath:1.6,turnOf:3}) // s
const hash=t=>{let h=2166136261;for(let i=0;i<t.length;i++)h=imul(h^t.charCodeAt(i),16777619);return h|0}
export function mind(name,seed=1,{fast=false}={}){const {kind,way:own}=wayOf(name),way=fast&&FAST[kind]||own;return {kind,name:String(name),n:(hash(kind)^imul(seed,2654435761))|0,mood:'look',since:0,until:0,side:1,turnAt:0,phrase:null,step:0,at:0,pressed:-9,hits:0,done:[],tried:{},hot:0,glad:0,tired:0,ward:0,wardAt:-9,slipAt:-9,saw:{},stuck:0,outAt:0,hop:-9,airAt:0,up:false,wound:null,fake:null,landed:false,tale:null,reads:kind==='deji'?reader():null,way,next:0,bend:0,bentAt:-9,shut:false,shows:-20,rests:-9,sway:0,heard:-1,dir:null,met:-9,cover:0,wards:0,arms:0,parry:false,met_:false,rows:0,rowAt:-9,then:null,never:new Set(way.press?['blade']:holdsOf(kind).never),carry:null,echo:null,last:null,rose:-9,fell:false,even:0,helped:-20,highAt:null,opened:-1}}
const roll=m=>{m.n=m.n+0x6D2B79F5|0;let t=imul(m.n^m.n>>>15,1|m.n);t=t+imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const span=(m,[a,b])=>a+(b-a)*roll(m)
// What is worth trying now: what they like, times how it went with this one, and hardly ever what they did last.
export function choose(m,v){
  const W=m.way,N=m.never,poor=N.has('last')&&(v.me?.light??1)<.42,able=k=>{const l=PHRASES[k];return !(poor&&/^(beam|light|hurl|well|own)$/.test(k))&&!(N.has('feint')&&l.includes('f'))&&!(N.has('keeps')&&k==='grab')&&!(l.includes('b')&&!v.can('beam'))&&!(l.includes('d<')&&k==='light'&&!v.can('beam'))&&!(k==='hurl'&&!v.can('hurl'))&&!(k==='well'&&!v.can('well'))&&!(k==='own'&&!v.can('own'))&&!(k==='grab'&&!v.can('grab'))&&!(k==='past'&&(v.wet||v.far<9))}
  if(m.echo&&able(m.echo)&&roll(m)<.6){const k=m.echo;m.echo=null;return k}
  if(v.above&&W.fly<=.1)return able('hurl')?'hurl':able('own')&&m.kind!=='deji'?'own':null // up there is not their place: a stone goes up, or they wait until the other one comes down
  const last=m.done.slice(-3),list=Object.entries(W.phrases).filter(([k])=>able(k)).map(([k,w])=>{const t=m.tried[k]??{good:1,all:2},b=last.lastIndexOf(k);let u=w*(.35+1.3*t.good/t.all)*(b<0?1:b===last.length-1?.12:.5);if(m.hot>.6&&/three|crush|wound|grab|jumpin/.test(k))u*=1.8;if(m.hot>.6&&/feint|counter|light/.test(k))u*=.4;if(m.tired>.7&&/lift|three|past/.test(k))u*=.5;if(k==='counter'&&!v.near)u*=.5;return [k,u]})
  if(!list.length)return 'onetwo';let sum=0;for(const [,u] of list)sum+=u;let x=roll(m)*sum;for(const [k,u] of list){x-=u;if(x<=0)return k}return list[0][0]
}
// Where the feet can go. Nine ways, turned by 0, 26, 53, 80 and 115 degrees to either side: the nearest to what they want that is open for a while, and dry if they are dry.
const BENDS=[[1,0],[.9,.436],[.9,-.436],[.6,.8],[.6,-.8],[.174,.985],[.174,-.985],[-.423,.906],[-.423,-.906]]
function bend(m,v,x,z){
  if(!v.way)return [x,z]
  if(v.t-m.bentAt>.1){m.bentAt=v.t;let best=-9,k_=0;for(let k=0;k<BENDS.length;k++){const [c,q]=BENDS[k],w=v.way(x*c-z*q,x*q+z*c),u=c*.9+min(w.far,14)/14*(k===m.bend?1.25:1.05)-(w.wet&&!v.me.wet&&!v.me.fly?.8:0);if(u>best){best=u;k_=k}if(!k)m.shut=w.far<12}m.bend=k_}
  const [c,q]=BENDS[m.bend];return [x*c-z*q,x*q+z*c]
}
const LOWS=/^(quick|heavy|guard|dodge|jump|power|grab|back)$/
// What the other one was just seen to begin, by one name.
export function seen(o,was){if(!o)return null
  if(o.down>0)return null;if(o.grab&&!was.grab)return 'grab';if(o.power&&!was.power)return 'power';if(o.move&&o.move!==was.move)return /launch|kick|slam|send|spike/.test(o.move)?'heavy':'quick';if(o.act&&!was.act)return o.heavy?'heavy':'quick';if(o.guard&&!was.guard)return 'guard';if(o.dodge&&!was.dodge)return 'dodge';if(o.up&&!was.up)return 'jump';return null}
export function begin(m,k,t){m.phrase=k;m.step=0;m.at=t;m.mood='go';m.since=t;m.hits=0;m.done.push(k);if(m.done.length>6)m.done.shift();(m.tried[k]??={good:1,all:2}).all++}
function over(m,v,good){const t=m.tried[m.phrase];if(t){if(good)t.good++;if(t.all>14){t.all*=.6;t.good*=.6}}m.phrase=null;m.since=v.t;if(m.way.press){m.mood='near';m.until=v.t;m.next=v.t+rest(m,v);if(roll(m)<m.way.ward){m.cover=v.t+.75+.3*roll(m);m.wards=0}/* that was my turn. Now it is theirs */m.arms=0;return}m.mood=good&&roll(m)<.45?'near':'back';m.until=v.t+(m.mood==='near'?.25+.5*roll(m):.5+.9*roll(m));m.next=v.t+rest(m,v)}
// How long until they go again. The rival wants it even (`k`, from keen.mjs, 0 lets you be, 1 is wide awake); hot is sooner, tired is later.
const rest=(m,v)=>m.way.pace*(.35+1.7*(1-v.keen)+.7*roll(m))*(1-.55*m.hot)*(1+.9*m.tired)
// Do they go now? Here their belief has the word (holds.mjs), before any habit has.
export function goes(m,v,out){const N=m.never,t=v.t
  if(N.has('first')&&t-m.rose<TIMES.turnOf)return false
  if(N.has('empty')&&(v.old.light??1)<.15){if(t-m.helped>9){m.helped=t;out.shows='help'}m.mood='back';m.until=t+.6;return false}
  if(N.has('uneven')&&m.even>=5){m.even=0;m.rests=t;m.mood='rest';m.since=t;m.until=t+TIMES.breath;out.shows='rest';return false}
  return true}
// v: what they see now. t, dt; me {x,v,on,fly,wet,hit,move,phase,reel,down,held,light,lofted}; old and now {x,v,...}: the other one; far, can(name), keen, mild, dizzy
export function think(m,v){
  const W=m.way,N=m.never,t=v.t,out={move:[0,0,0],jobs:{},guard:false,power:null,grab:null,throw:null,call:null,own:false,gather:false,boost:false,aim:null,shows:null},J=out.jobs,me=v.me,o=v.old,d=sub(o.x,me.x),flat=sqrt(d[0]*d[0]+d[2]*d[2]),far=v.far=len(d),n=flat>.3?[d[0]/flat,0,d[2]/flat]:[1,0,0],s=[-n[2],0,n[0]],K=v.mild?min(v.keen,.25):v.keen
  v.near=far<9;v.wet=me.wet;v.above=o.fly&&d[1]>12
  const cool=(k,s_)=>max(0,m[k]-v.dt/s_);m.hot=cool('hot',TIMES.hot);m.glad=cool('glad',TIMES.glad);m.tired=cool('tired',TIMES.tired)
  // --- what just happened
  const what=seen(o,m.saw);m.saw={act:o.act,move:o.move,guard:o.guard,dodge:o.dodge,up:o.up,power:o.power,grab:o.grab}
  if(what&&m.reads&&LOWS.test(what))read(m.reads,what)
  if(what)m.last=what;if(o.fly)m.highAt??=t;else m.highAt=null
  if(o.down>0)m.fell=true;else if(m.fell){m.fell=false;m.rose=t;m.opened=-1}else if(what)m.rose=-9
  m.even=max(0,m.even-v.dt/2.5)+v.gave;if(v.took)m.even=0
  if(v.took){m.hot=min(1,m.hot+W.temper*.22*v.took);m.glad=max(0,m.glad-.2);if(m.phrase)over(m,v,m.hits>0);m.caught=m.last;if(m.kind==='deji')m.echo=m.last==='heavy'?'wound':m.last==='power'?'hurl':'onetwo';if(m.kind==='oro'&&m.last==='heavy'&&t-m.shows>6&&v.chained<2){m.shows=t;out.shows='laugh';m.next=t+.2}}
  if(v.gave){m.hits+=v.gave;m.glad=min(1,m.glad+.16*v.gave);m.hot=max(0,m.hot-.06)}
  if(t>m.turnAt){m.turnAt=t+span(m,TIMES.turn);if(roll(m)<.55)m.side=-m.side;m.sway=.5+roll(m)}
  // In the air speed is carried a long way, so one asks for the speed one wants to have: towards them as fast as it can still be stopped, along with them when near, and never far above the town.
  const soar=(f,c,k)=>{
    const quick=f>0?min(150,(m.phrase?34:14)+far*(m.phrase?2.1:1.1)):46,off=m.phrase?0:m.kind==='wizard'?9:m.kind==='ra'?6:m.kind==='deji'?-4:2*m.side,along=min(1,34/max(far,1)),y=max(9,min(AIR.top-8,o.x[1]+off)),h=sqrt(me.x[0]*me.x[0]+me.x[2]*me.x[2]),V=[(n[0]*f+s[0]*c*m.side)*quick*k+o.v[0]*along,max(-60,min(60,(y-me.x[1])*2)),(n[2]*f+s[2]*c*m.side)*quick*k+o.v[2]*along]
    if(h>AIR.wide){const e=min(220,(h-AIR.wide)*1.1+12);V[0]-=me.x[0]/h*e;V[2]-=me.x[2]/h*e}
    if(me.x[1]>AIR.top)V[1]=-min(190,(me.x[1]-AIR.top)*1.1+14);if(m.shut&&far>12&&me.x[1]<70)V[1]=max(V[1],38)
    const l=len(V),now=len(me.v),fast=l>52&&now<l*1.1;out.boost=fast;const q=min(1,l/(fast?105:40))/max(l,1e-6);out.move=[V[0]*q,V[1]*q,V[2]*q];if(v.way&&v.t-m.bentAt>.1&&l>8){m.bentAt=v.t;m.shut=v.way(V[0]/l,V[2]/l).far<12}
  }
  const go=(f,c,k=1)=>{if(f<0&&N.has('ground')){f=0;k*=.6}if(f>0&&m.phrase&&far>10&&N.has('straight')&&!m.shut)c=c<0?min(c,-.55):max(c,.55);if(me.fly)return soar(f,c,k);let x=n[0]*f+s[0]*c*m.side,z=n[2]*f+s[2]*c*m.side,l=sqrt(x*x+z*z);if(l<1e-6)return;const h=sqrt(me.x[0]*me.x[0]+me.x[2]*me.x[2]);if(h>115){const e=min(1.5,(h-115)/25);x-=me.x[0]/h*e;z-=me.x[2]/h*e;l=sqrt(x*x+z*z)} // the fight stays over the town
    const size=min(1,l)*k,b=l>.15?bend(m,v,x/l,z/l):[x/l,z/l];out.move=[b[0]*size,0,b[1]*size]}
  const press=k=>{J[k]=true;m.pressed=t}
  const end=()=>{
    if(!me.fly&&!me.wet){const g=min(1,v.dt*(m.phrase||J.dodge?26:13)),w=m.dir??me.v.map(q=>q/12),k=out.move.map((q,i)=>w[i]+(q-w[i])*g);if(!J.dodge)out.move=[k[0],out.move[1],k[2]];m.dir=[out.move[0],0,out.move[2]]}else m.dir=null // feet turn, they do not jump from one way to the other
    if(W.press&&me.fly&&!me.wet&&!m.phrase&&!o.lofted&&!m.shut&&far<14){out.move=[out.move[0]*.5,-1,out.move[2]*.5];out.boost=me.x[1]>26;J.drop=true} // the street is where it is fought out: whoever was thrown up comes down again, arms up on the way
    if(me.fly&&!len(out.move)&&!out.guard)soar(0,.3,.4);if(out.guard||J.dodge||J.quick||J.heavy)m.stuck=0;else if(!me.fly&&len(out.move)>.5&&len(me.v)<2.5){m.stuck+=v.dt;if(m.stuck>.35){J.jump=true;if(m.stuck>.5){m.stuck=0;m.side=-m.side}}}else m.stuck=0;return out}
  // --- not my own: stumbling, thrown, held
  if(me.holds){ // somebody in the hands: to the nearest wall or the ground with them, and let go
    if(!m.carry){let best=99,w=null;if(v.way)for(let k=0;k<8;k++){const a=k&1?.7071:1,c=[1,.7071,0,-.7071,-1,-.7071,0,.7071][k],q=[0,.7071,1,.7071,0,-.7071,-1,-.7071][k],f=v.way(c,q).far;if(f>2&&f<16&&f<best){best=f;w=[c,0,q]}}m.carry={way:me.fly||!w?[n[0]*.4,-1,n[2]*.4]:w,until:t+(N.has('keeps')?.12:.45+.4*roll(m))}}
    out.move=m.carry.way;out.boost=true;if(t>m.carry.until){out.throw=true;m.carry=null}m.phrase=null;return out}
  m.carry=null
  if(me.caught){m.phrase=null;m.pull??=t+.3+.3*roll(m)+(1-K)*.5;if(t>m.pull){const h=me.x[1]>AIR.top;out.move=[-n[0]*.8,h?-.8:.35,-n[2]*.8];out.boost=true}return out}m.pull=null
  if(v.took&&W.press){m.cover=roll(m)<W.ward?t+1.1:0;m.wards=0}
  if(W.press&&me.clash){if(!m.met_){m.met_=true;m.phrase=null;m.cover=0;m.rows=t-(m.rowAt??-9)<1?m.rows+1:1;m.rowAt=t;const x=roll(m);m.then=x<W.flurry-.06*m.rows?'flurry':x<W.flurry+.12?'behind':W.after[0]}return out}
  if(m.met_){m.met_=false;if(!me.down&&far<9){begin(m,m.then,t)}}
  if(me.reel>0||me.down>0){if(t<m.cover)out.guard=true;m.mood='look';m.phrase=null;if(v.took&&v.chained>=2)m.outAt=!v.mild&&roll(m)<.12+.4*K+.15*m.hot?t+.08+.2*roll(m):0;if(m.outAt&&t>m.outAt){J.out=true;m.outAt=0}m.until=t+.1;m.next=min(m.next,t+(TIMES.answer[0]+(TIMES.answer[1]-TIMES.answer[0])*roll(m)+(1-K)*.7)*(W.press?.25:1));return out}
  // --- they are down: let them get up. And that is the moment to be pleased with oneself
  if(o.down>0&&!(m.phrase&&PHRASES[m.phrase][m.step]?.startsWith('+'))){
    if(m.phrase)over(m,v,m.hits>0);m.next=max(m.next,t+(W.press?.04:.55))
    if(t-m.shows>9&&far>4&&roll(m)<W.show*v.dt*2.2*(1+2*m.glad)){m.shows=t;m.mood='show';m.since=t;m.until=t+1+.8*roll(m);m.tale=m.glad>.5?'laugh':'taunt';out.shows=m.tale}
    if(m.mood!=='show'){if(far<W.near*.8+3)go(-.8,.5,.7);else go(0,.6*W.circle+.2,.4);return end()}
  }
  if(W.press&&me.wet&&v.can('wings')){J.rise=true;m.up=true;m.airAt=t+1.2}
  if(m.mood==='show'){if(t>m.until||far<5&&v.now.act||v.took){m.mood='look';m.until=t+.2}else{const k=t-m.since;if(k<.25)go(0,1,.3);else if(k>.5&&k<.56)J.jump=m.tale==='laugh';return end()}}
  // --- so near, and nothing arrives: there is a wall between them. Over it.
  if(W.press){if(v.gave||v.took||v.blocked||me.clash||far>11||m.lastAt==null)m.lastAt=t
    if(t-m.lastAt>1.7){m.lastAt=t-1.2;if(flat>1.5&&v.way&&v.way(n[0],n[2]).far<flat-1){m.phrase=null;m.cover=0;m.overAt=t+.3+.2*m.sway}}
    if(t<(m.overAt??-9)&&!me.move){if(!me.fly&&v.can('wings')){J.rise=true;m.up=true;m.airAt=t+1.2}out.move=[s[0]*m.side*.5,1,s[2]*m.side*.5];return out}}
  // --- something is coming
  const danger=(what==='quick'||what==='heavy'||what==='grab')&&far<(me.fly?16:10)||what==='power'&&far<90,go_=m.phrase&&m.hits>0
  if(danger&&!go_&&!me.move){
    const hot=W.press?1:1-.5*m.hot,see=W.press?1:.35+.75*K,x=roll(m),slip=W.slip*see*hot,ward=W.ward*see*hot,again=N.has('twice')&&m.caught===what&&!v.mild;if(again)m.caught=null
    if(N.has('hides')){}else if(again||what!=='power'&&x<slip||what==='power'&&x<slip*1.4){m.phrase=null;m.mood='slip';m.since=t;m.until=t+.3;m.slipAt=t;const back=roll(m)<.35;go(back?-1:.15,1);press('dodge');m.next=min(m.next,t+.32+.3*(1-K));return end()}
    if(!N.has('hides')&&m.mood!=='slip'&&x<slip+ward&&what!=='grab'){m.phrase=null;m.mood='ward';m.since=t;m.until=t+.28+.4*roll(m);m.wardAt=t;if(W.press){m.cover=m.until=t+.7+.3*roll(m);m.wards=0}m.next=min(m.next,m.until+.05+.4*(1-K))}
  }
  if(W.press&&t<m.cover&&!m.phrase&&far<9&&m.mood!=='ward'){m.mood='ward';m.since=t;m.until=m.cover}
  if(m.mood==='ward'&&W.press){if(v.blocked&&!m.parry){m.wards++;m.until=max(m.until,t+.3)}m.parry=v.blocked;if(m.wards>=3+(m.side>0)||t>m.until||o.reel||far>10||o.guard&&t-m.since>.2+.3*(m.sway-.5)){m.cover=0;m.wards=0;m.mood='near';m.until=t;if(far<60&&goes(m,v,out))begin(m,W.after[roll(m)<.6?0:1],t)}else{out.guard=true;return end()}}
  if(m.mood==='ward'){if(t<m.until){out.guard=true;return end()}m.mood='near';m.until=t+.3;if(roll(m)<.35+.5*K&&far<7&&goes(m,v,out)){begin(m,W.after?W.after[roll(m)<.6?0:1]:'onetwo',t)}}
  if(m.mood==='slip'){if(t<m.until){go(.2,.9);return end()}m.mood='near';m.until=t+.35;if(roll(m)<.4+.5*K&&far<9&&goes(m,v,out))begin(m,W.after?W.after[roll(m)<.6?0:1]:roll(m)<.5?'send':'onetwo',t)}
  // --- the one who reads has the answer ready
  if(m.reads?.expects&&!m.phrase&&far<11&&t>m.next-.4){const a=answer(m.reads);if(a&&a!=='wait'&&goes(m,v,out)){m.tale='read';out.shows='read';begin(m,a==='first'?'poke':a==='wait'?'counter':a in PHRASES?a:'counter',t);m.reads.expects=null}}
  // --- a phrase, one step after the other
  if(m.phrase){
    const l=PHRASES[m.phrase];let q=l[m.step],since=t-m.at
    if(!q){if(me.move&&!me.hit&&since<.9){go(1,0,.6);return end()}over(m,v,m.hits>0);return end()} // the last blow is seen through
    const follows=q[0]==='+';if(follows)q=q.slice(1)
    const next=()=>{m.step++;m.at=t;m.landed=false},give=TIMES.give+(m.step?0:.9+max(0,far-20)/30)
    if(v.gave||W.press&&me.met>m.met){m.landed=true;if(v.gave)m.arms=0;else m.arms++}
    if(W.press&&m.arms>=(m.sway>1?4:3)&&!me.move){over(m,v,false);return end()} // three on the arms: enough of that. Now they will come
    m.met=me.met??m.met
    if(since>give||far>(W.press?160:95)&&!/^[bdl]/.test(q)){over(m,v,m.hits>0);return end()}
    if(follows&&!m.landed&&(since>.5||W.press&&!me.move&&since>.12)){over(m,v,m.hits>0);return end()} // it did not land: that is the end of that
    if(W.press&&!me.fly&&v.can('wings')&&(me.wet||far>17)&&!me.move){J.rise=true;m.up=true;m.airAt=t+1.2}
    const reach=me.fly?14:o.lofted?14:v.armed?11:8,ready=!me.move||me.hit,close=()=>{ // to where they will be, not to where they were
      const T=min(.45,far/60),a=[d[0]+(o.v[0]-me.v[0]*.25)*T,d[2]+(o.v[2]-me.v[2]*.25)*T],l=sqrt(a[0]*a[0]+a[1]*a[1]);if(l>.5){n[0]=a[0]/l;n[2]=a[1]/l;s[0]=-n[2];s[2]=n[0]}
      go(1,far>18?W.circle*.12:0);if(far>reach+1.5&&!me.fly){out.boost=true;J.run=true}
      if(W.press&&me.fly&&!me.wet&&!o.fly&&d[1]<3&&flat<14)J.drop=true
      if(!me.fly&&(d[1]>5||o.fly&&!W.press)&&(me.on||me.v[1]>0)&&flat<30){if(v.can('wings')&&W.fly>.1){J.rise=true;m.up=true;m.airAt=t+3+2*m.sway}else if(me.on&&flat<12&&t-(m.hop??-9)>.7){m.hop=t;J.jump=true}}
    }
    const c=q[0]
    if(c==='q'||c==='H'||c==='w'){
      if(far>reach){if(N.has('chases')&&far>W.near+16&&since>.8){over(m,v,m.hits>0);return end()}close();return end()}
      if(m.step===0&&N.has('behind')&&!me.move&&o.face&&o.face[0]*n[0]+o.face[2]*n[2]>.3){go(.1,1);return end()} // round to where they can see it come
      go(1,0,.6)
      if(ready&&(m.step===0||m.landed||!follows)&&t-m.pressed>.1){
        const aim=q.includes('^')?'up':q.includes('v')?'down':q.includes('>')?'away':null
        if(c==='q'){press('quick');next();m.landed=false}
        else if(c==='H'){press('heavy');out.aim=aim;next();m.landed=false}
        else{J.heavy=true;out.aim=aim;m.wound??=t;if(t-m.wound>.42+.25*(m.tired<.5?1:0)||far<3.4&&t-m.wound>.36){m.wound=null;m.pressed=t;next()}}
      }else if(c==='w'&&m.wound!=null){J.heavy=true;out.aim='away';if(t-m.wound>.55){m.wound=null;m.pressed=t;next()}}
      return end()}
    if(c==='c'){go(1,0);if(since<.04)return end();if(!W.press||!me.fly){press('jump');out.move[1]=.6}J.chase=true;m.landed=true;m.step++;m.at=t;return end()}
    if(c==='j'){if(far>13&&!me.fly){close();return end()}go(1,.1);if(!me.fly)out.boost=far>9;press('jump');next();return end()}
    if(c==='d'){if(q[1]==='>'){if(far>22){close();return end()}go(1,.12)}else if(q[1]==='<')go(-1,.25);else go(.25,1);press('dodge');next();m.landed=true;return end()}
    if(c==='g'){if(far>W.near+5){close();return end()}if(since<.45+.35*roll(m)&&!v.blocked){out.guard=true;return end()}next();return end()} // stands there with the arms up until something hits them
    if(c==='f'){if(far>reach+1&&since<1.6){close();return end()}if(m.fake==null)m.fake=t;const k=t-m.fake;if(k<.16)go(1,.1);else if(k<.42)go(-1,.5);else{m.fake=null;out.shows='feint';next()}return end()}
    if(c==='p'){const k=len(me.v);if(k>34&&far<14||since>1.4){next();return end()}if(far<10&&k<20&&since<.5)go(-.6,1);else go(1,.22);if(!me.fly){out.boost=true;J.run=true}return end()}
    if(c==='b'||c==='l'||c==='t'){if(far<8&&c==='b'){go(-1,.3);if(!me.fly)out.boost=true;if(since<.6)return end()}out.power=c==='b'?'beam':c==='l'?'well':'hurl';next();m.hits=max(m.hits,.5);return end()}
    if(c==='s'){if(far>12&&v.can('step')){out.power='step';m.pressed=t+.2}else{if(far>9){close();return end()}go(.45,1);press('dodge')}next();m.landed=true;return end()} // behind them
    if(c==='o'){out.own=true;next();return end()}
    if(c==='G'){if(far>6){close();return end()}out.grab=true;go(1,0);next();return end()}
    next();return end()
  }
  // --- nothing agreed yet: look, walk round, keep the distance one likes, and mean something by it
  const low=!W.press&&me.light<.3&&!me.wet&&far>W.near+4;if(low&&t-m.rests>10&&K<.8&&roll(m)<.02){m.rests=t;m.mood='rest';m.since=t;m.until=t+.9+.8*roll(m);out.shows='rest'}
  if(m.mood==='rest'){if(t<m.until&&far>7&&!danger){out.gather=true;return end()}m.mood='look';m.until=t+.2}
  const want=(m.mood==='back'?W.out*(.7+.3*m.sway):W.near*(.8+.4*m.sway))*(me.fly?1.5:1),gap=far-want
  if(m.mood==='back'&&(t>m.until||gap>0)){m.mood='look';m.until=t+W.wary*(.5+roll(m))*(1-.6*m.hot)}
  if(me.fly)go(gap>4?.9:gap<-3?-.6:0,.4+W.circle*.5,gap>W.run?1:.8)
  else if(gap>W.run&&!(N.has('chases')&&far<60)){go(1,W.circle*.3);out.boost=true;J.run=true}
  else if(gap>2.5)go(.85,W.circle*.6,.9)
  else if(gap<-2.5){go(-.9,W.circle*.7);out.boost=m.mood==='back'&&far<want*.6;J.run=out.boost}
  else go(gap*.12,.35+W.circle*.65,W.circle>1?1:.45+.3*m.sway)
  if(W.circle>1&&!me.wet&&!me.fly){out.boost=true;J.run=true}
  // up, or down again, for its own sake
  if(v.can('wings')&&t>(m.airAt??0)){m.airAt=t+3.5+3*roll(m);m.up=roll(m)<W.fly*(o.fly?1.7:1)*(.6+.8*m.sway)}
  // Whoever is at home on the ground comes down as soon as nothing keeps them up, whether the other one is up there or not. They will have to come down too.
  const wants=m.up||o.fly&&d[1]>12&&W.fly>.4;if(wants&&!me.fly&&v.can('wings'))J.rise=true
  else if(me.fly&&!wants){out.move=[out.move[0]*.6,-1,out.move[2]*.6];out.boost=me.x[1]>30;J.drop=true}
  // light comes back to whoever stands still for it: those who live by it do that while they look
  if(W.fills&&me.light<W.fills&&far>14&&!danger&&!v.now.act)out.gather=true
  if(v.lost&&far>7&&me.light>.2)out.call=true // the blade was knocked out of the hand: it comes when it is called
  if((t>m.next||W.press&&far>16)&&t>m.until&&(far<W.near+34||W.press&&far<140||far<70&&/beam|light|hurl|well/.test(Object.keys(W.phrases).join()))){
    if(W.wary>0&&m.mood!=='sure'&&roll(m)<.3+W.wary*.3-m.hot*.4){m.mood='sure';m.until=t+W.wary*(.3+.7*roll(m));out.shows='look';return end()} // a breath, and then
    if(!goes(m,v,out))return end()
    if(W.press&&o.move&&far<10&&roll(m)<W.ward){m.cover=t+.8;m.wards=0;out.guard=true;return end()}
    const pick=choose(m,v);if(!pick){m.next=t+.5;return end()}const first=m.kind==='ra'&&m.opened<0&&v.can('beam')&&me.light>.5;begin(m,first?'beam':pick,t);m.opened=t
  }
  return end()
}
