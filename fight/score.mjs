// The score. The music is the fight itself, heard as notes: no recordings, no
// tracks to switch between. A world gives the root, charge bends a note toward
// home, two beams share one string, friends lock in step, and the time between
// a choice and its blow is a held breath.
//
// Rule: which note, how tense, how in tune and when it breathes come from the
// laws below. Mass: slow partials, echoes and soft attacks, where the ear rests.
import {tune,hear,BEAT} from './sound.mjs'
import {dice} from './build.mjs'
import {FULL,price} from './arena.mjs'
import {C} from './clash.mjs'
import {DRAW} from './clashes.mjs'
import {worlds} from './voyage.mjs'
const {PI,max,min,abs,sqrt,floor,round}=Math,TAU=2*PI
// Plus, minus, times, divide and square root round the same on every machine. Sine, powers and logs do not, so here they are made of the first five.
const sin=x=>{let u=x/TAU;u-=floor(u+.5);const y=TAU*(u>.25?.5-u:u<-.25?-.5-u:u),z=y*y;return y*(1-z/6*(1-z/20*(1-z/42*(1-z/72*(1-z/110*(1-z/156*(1-z/210)))))))}
const pow2=x=>{x=max(-1000,min(1000,x));const n=floor(x+.5),y=(x-n)*.6931471805599453;let s=1,p=n<0?.5:2;for(let k=12;k;k--)s=1+y*s/k;for(let q=abs(n);q;q>>=1){if(q&1)s*=p;p*=p}return s}
const log2=x=>{if(!(x>0))return -1074;let n=0;while(x>1.4142135623730951){x/=2;n++}while(x<.7071067811865476){x*=2;n--}const s=(x-1)/(x+1),z=s*s;let q=0;for(let k=19;k>0;k-=2)q=q*z+1/k;return n+2.8853900817779268*s*q}
const exp=x=>pow2(x*1.4426950408889634),pow=(a,b)=>a>0?pow2(b*log2(a)):0,tanh=x=>1-2/(exp(2*x)+1),sq=x=>x*x,grid=x=>round(x*1e9)/1e9 // `grid` takes the last bits off a number another file made
const clamp=(x,a,b)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
const some=(x,a=0,b=1)=>typeof x==='number'&&x===x?clamp(x,a,b):clamp(0,a,b) // a missing or broken number is nothing at all
const paced=x=>typeof x==='number'&&x===x?clamp(x,.05,1):1 // and a broken pace is the everyday one

// --- the laws, one line each
// A world's note is how fast you would circle it at the ground. Spark City's is called D. The rest follow, leaned to the shared five.
const HOME=73.416,round1=w=>sqrt(w.gravity/w.R)
export const roots=Object.freeze(Object.fromEntries(worlds.map(w=>[w.key,grid(tune(HOME*round1(w)/round1(worlds[0])))])))
const known=(key,or=worlds[0].key)=>typeof key==='string'&&Object.hasOwn(roots,key)?key:or
// All five notes belong to every world. Each world starts the walk from its own.
const five=[0,3,5,7,10]
const walks=Object.fromEntries(Object.entries(roots).map(([k,hz])=>{const from=round(12*log2(hz/HOME));return [k,Object.freeze(five.map(n=>((n-from)%12+12)%12).sort((a,b)=>a-b))]}))
export const scaleOf=key=>walks[known(key)]
// Charge is felt as what it could pay for. The first beam matters more than the third.
const beam=price.beam/FULL,pays=c=>1-exp(-c/beam);export const swell=c=>pays(some(c))/pays(1)
// A charged note leans toward home and stops half a step short. Only the release lets it arrive.
const SHORT=12*log2(16/15);export function lean(key,side,pull){const s=scaleOf(key),from=side?s[1]:12-s[4];return roots[known(key)]*4*pow2((side?1:-1)*mix(from,SHORT,some(pull))/12)}
// Two beams share one string and the seam is its bridge. Each side sings the length it has left.
export const seam=(at,hz)=>{const a=some(at,-.875,.875);return [hz/(1+a),hz/(1-a)]}
// Two notes lock when the pull between them beats their difference (Adler). `off` is how far out of step, `drift` the difference in turns a second.
const hold=r=>r<=0?0:4*r/(6*(1.02-r));export const lock=(off,drift,r,dt)=>off+dt*TAU*(drift-min(28,abs(drift)*hold(some(r)))*sin(off))
// Waves in step add by height, waves out of step by strength: between them, the bond.
export const together=(n,r)=>n*(1+(n-1)*sq(some(r)))
// Tensions add the way chances do, so nothing runs past everything.
export const tension=parts=>1-parts.reduce((q,t)=>q*(1-some(t)),1)
// The breath is the time between the choice and the blow, for the last part of it.
export const HELD=.7;export const breath=(left,size)=>left>=0&&left<HELD?some(size)*ease((HELD-left)/(HELD-.12)):0

// --- what the fight is now. `s` is the arena's own state, `more` is what the arena does not know yet.
const list=x=>Array.isArray(x)?x:[],real=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),apart=(a,b)=>real(a)&&real(b)?sqrt(sq(a[0]-b[0])+sq(a[1]-b[1])+sq(a[2]-b[2])):1e9
// The seam as its own file tells it, `a` and `b` where the two sides stand. It reaches somebody with its edge, not its middle, so
// the way left is counted from there. What glows and what strains both pull at the music.
export function meeting(look,a,b){
  if(!look||typeof look!=='object'||look.over||!real(look.at)||!real(a)||!real(b))return null
  const l=apart(a,b);if(!(l>1e-3&&l<1e6))return null
  const along=[0,1,2].reduce((n,k)=>n+(look.at[k]-a[k])*(b[k]-a[k]),0)/l-l/2,strain=some(look.warning)
  return {at:some(along/max(.1*l,l/2-some(look.width,0,1e6)/2),-1,1),power:tension([look.glow,strain]),strain}
}
// An arena opened whole keeps its seams in its own state. This finds the first that still holds, the way the first fighter sees it.
// Whoever leans on your side is a friend, and so is anyone who leads the light away the same way as you.
function held(s,first){
  const q=list(s.seams).slice(0,8).find(q=>q&&typeof q==='object'&&!q.gone&&typeof q.it?.look==='function'),look=q?.it.look();if(!look||typeof look!=='object')return null
  const on=list(q.it.s?.lean).slice(0,64).filter(l=>l?.on),mine=max(0,list(q.teams).indexOf(first)),ours=on.filter(l=>l.side===mine),at=l=>list(s.f)[l?.id]?.x,tune=list(look.tune),one=look.together===true
  return {seam:meeting(look,at(ours[0]),at(on.find(l=>l.side!==mine))),friends:{n:(one?on:ours).length-1,r:one?tune.reduce((a,b)=>min(a,some(b)),1):tune[mine]}}
}
export const BENDS=400 // cents: the furthest a hit can bend the band
export function read(s,more){
  s=s&&typeof s==='object'?s:{};more=more&&typeof more==='object'?more:{}
  const f=[0,1].map(i=>{const q=list(s.f)[i];return q&&typeof q==='object'?q:{}}),gap=apart(f[0].x,f[1].x),pace=paced(s.pace),now=some(s.time,0,1e9),own=held(s,f[0].side);let hush=0
  // Everything already on its way: a wind-up, a beam in flight, a well about to fall in.
  const due=(left,size)=>{hush=max(hush,breath(left/pace,size))}
  // A strike is a wind-up, then a rush at up to 430 m/s. Once they rush, what is left is the gap over how fast it closes.
  f.forEach((q,i)=>{if(!q.act)return;const o=f[1-i],v=real(q.v)&&real(o.v)&&gap<1e6?[0,1,2].reduce((c,k)=>c+(q.v[k]-o.v[k])*(o.x[k]-q.x[k]),0)/max(1,gap):0
    if(!q.act.live)due(q.act.ready-q.act.age+max(0,gap-6)/430,.8*some(q.act.tip/240));else if(v>60)due(max(0,gap-6)/v,.8*some(q.act.tip/240))})
  for(const w of list(s.wells).slice(0,8))if(w)due(w.life-(now-w.born),1)
  for(const b of list(s.beams).slice(0,8))if(b&&!b.done&&real(b.from))due(max(0,apart(b.from,f[b.by===0?1:0].x)-b.head)/C,.8)
  for(const q of f)if(q.draw)due(DRAW-some(q.draw.age,0,DRAW),1);else hush=max(hush,ease(some(q.brink))) // light drawn into the hands, or a body that can take no more
  const b=more.seam&&typeof more.seam==='object'?more.seam:own?.seam??null,n=more.friends&&typeof more.friends==='object'?more.friends:own?.friends??{}
  if(b)hush=max(hush,ease((abs(some(b.at,-1,1))-.8)/.12),ease((some(b.strain)-.6)/.25)) // the seam is about to reach somebody, or to tear
  return {world:known(more.world,null),phase:s.phase==='slow'||s.phase==='mend'?s.phase:'fight',pace,charge:f.map(q=>some(q.charge/FULL)),door:f.map(q=>some(q.door)),near:exp(-gap/40),breath:hush,
    seam:b?{at:some(b.at,-1,1),power:some(b.power)}:null,friends:{n:some(floor(some(n.n,0,8))/8),r:some(n.r)},wizard:some(more.wizard),talk:some(more.talk),air:exp(-some(more.height,0,1e6)/900),...(more.cents<0?{cents:some(more.cents,-BENDS,0)}:null)}
}
// What just happened, in the one form the score takes. It comes with the sound's own lateness, so sight and sound part in the music too.
// A throw, an opening well, beams that meet and a body at its brim only begin something, whatever they hold. How a seam ends is the end of a long pull.
const weight={clash:1.6,spring:4,soak:.7,mirror:1,burn:1.2,win:9,collapse:4,hurl:.6,well:.4,brink:0,crackle:.4,'seam-open':.15,'seam-reached':8,'seam-burst':6,'seam-away':9}
export function cue(event,ear){
  if(!event||typeof event!=='object'||!real(event.at)||!ear||!real(ear.x))return null
  const energy=some(event.energy,0,1e9),h=hear({type:String(event.type),at:event.at,energy,blocks:some(event.blocks,0,1e6),speed:some(event.speed,0,1e4)},{x:ear.x,right:real(ear.right)?ear.right:undefined})
  return h?{type:h.name,by:event.by===0||event.by===1?event.by:-1,size:1-exp(-energy*(weight[h.name]??1)/12e6),late:grid(min(3,h.late)),gain:grid(some(h.gain))}:null
}

// Only so much can be heard at once. When it is full, the smallest thing makes room for a greater one.
const MOST=64,worth=c=>c.size+c.gain,admit=(list,c)=>{if(list.length<MOST)return list.push(c);let k=0;list.forEach((q,i)=>{if(worth(q)<worth(list[k]))k=i});if(worth(c)>worth(list[k]))list[k]=c}

// --- the instruments
const SIZE=2048,MASK=SIZE-1,N=64
// One turn of a tone, built only from whole-number partials, so notes in simple ratios can truly lock. Level is the same for every colour.
function turn(parts,limit){
  const w=new Float32Array(SIZE+1);let e=0;parts.slice(0,max(1,floor(limit))).forEach((a,i)=>{const h=i+1;for(let k=0;k<SIZE;k++)w[k]+=a*sin(TAU*h*k/SIZE+h*h*.7);e+=a*a})
  for(let k=0;k<SIZE;k++)w[k]/=sqrt(e);w[SIZE]=w[0];return w
}
const colours={sine:[1],soft:[1,.34,.16,.07,.04,.02],string:[1,.62,.46,.32,.29,.2,.18,.14,.12,.1,.09,.08,.07,.06,.05,.05],reed:[1,.62,.46,.3,.24,.16],harp:[1,.5,.22,.28,.1,.14,.06,.1,.03,.06],throat:[1,.85,.55,.16,.07,.12,.1,.05],glass:[1,.08,.4,.02,.16,.01,.07]}
// The chords all come from the shared five, over one low note that never moves. First home, then each a little further from it. Numbers are half steps above D.
const chords={spark:[[0,7,0,3],[3,10,0,7],[10,5,7,0],[5,0,3,10],[7,0,5,10]],lantern:[[3,10,3,7],[0,7,10,3],[10,5,7,0],[5,0,3,10],[7,0,5,10]],bell:[[7,0,7,3],[7,0,5,10],[3,10,0,7],[10,5,7,0],[5,0,3,10]]}
// Home as the ear finds it purest: small whole numbers over the world's root.
const pure={spark:[1,3/2,2,12/5,3],lantern:[1,3/2,2,5/2,3],bell:[1,4/3,2,8/3,16/5]}
// The gift from the far side: the home chord, with one sour note over it.
const gift={spark:[1,6/5,3/2,15/4],lantern:[1,5/4,3/2,15/4],bell:[1,4/3,8/5,5]}
const whole=[1,16/15,9/8,6/5,5/4,4/3,45/32,3/2,8/5,5/3,16/9,15/8]
// Two tunes that are each other's mirror, so they fit together when the two meet: a call, then one of three answers, and every answer ends at home. [beat, steps from home, beats long]
const call=[[1,-2,.5],[1.5,-1,.5],[2,0,1.4],[3.5,1,.5]],answers=[[[4,2,1],[5,1,.5],[5.5,-1,.5],[6,0,1.9]],[[4,1,.5],[4.5,2,.5],[5,3,.9],[6,1,.5],[6.5,0,1.4]],[[4,2,1.4],[5.5,-1,.5],[6,1,.5],[6.5,0,1.4]]]
const tunes=answers.map(a=>{const line=[...call,...a];return [line,line.map(([b,k,d])=>[b,-k,d])]})
// The nearest way from one chord to the next: every voice moves as little as it can.
function nearest(from,set){
  let best=null,cost=1e9;const place=(p,at)=>at+((p-at+6)%12+12)%12-6
  const go=(i,left,out,c)=>{if(c>=cost)return;if(i===from.length){cost=c;best=out;return}for(let k=0;k<left.length;k++){let q=place(left[k],from[i]);if(q<9)q+=12;if(q>27)q-=12;go(i+1,[...left.slice(0,k),...left.slice(k+1)],[...out,q],c+sq(q-from[i])+(out.includes(q)?30:0))}}
  go(0,set,[],0);return best
}
// The whole band. Tell it how things are (`feel`), tell it what just happened (`cue`), and let it fill two channels.
// Everything is decided once per 64 samples and glides between, so nothing can click and it does not matter how the time is cut.
export function makeScore({world='spark',seed=1,rate=48000,hiss=1}={}){
  if(typeof rate!=='number'||!(rate>=8000&&rate<=192000))throw new RangeError('the score needs a rate from 8000 to 192000')
  const D=N/rate,rnd=dice(floor(some(seed,0,2147483648))),slide=(a,b,tau)=>b+(a-b)*exp(-D/tau),top=.45*rate
  const wave={},colour=(name,hz)=>{const h=min(16,floor(top/hz));return wave[name+h]??=turn(colours[name],h)} // no partial above what this rate can carry
  const L=new Float64Array(N),R=new Float64Array(N),W=new Float64Array(N) // left, right and what goes to the hall
  const voice=(dark,bright,most,pan=0,wet=.3)=>({w:colour(dark,most),b:colour(bright,most),p:rnd()*SIZE,inc:0,a:0,c:0,l:sin((3+pan)*PI/4),r:sin((pan+1)*PI/4),wet})
  // One note for one block: loudness, pitch and colour each glide to where they should be by its end.
  function sing(v,a,hz,c=0){
    const inc=hz*bent*SIZE/rate;if(!v.inc||(v.a<1e-7&&a<1e-7)){v.inc=inc;v.c=c;v.a=a<1e-7?0:v.a;if(a<1e-7){v.p=(v.p+inc*N)%SIZE;return}}
    const {w,b,l,r,wet}=v,da=(a-v.a)/N,di=(inc-v.inc)/N,dc=(c-v.c)/N;let {p,a:g,inc:q,c:m}=v
    for(let i=0;i<N;i++){g+=da;q+=di;m+=dc;p+=q;if(p>=SIZE)p-=SIZE;const k=p|0,f=p-k,x=w[k]+f*(w[k+1]-w[k]),y=b[k]+f*(b[k+1]-b[k]),s=g*(x+m*(y-x));L[i]+=s*l;R[i]+=s*r;W[i]+=s*wet}
    v.p=p;v.a=a;v.inc=inc;v.c=c
  }
  const parts=[1,2,3,4,5,6,8],owns=Object.fromEntries(Object.entries(roots).map(([k,hz])=>[k,parts.map(p=>five.includes(round(12*log2(hz*p/HOME)+120)%12))])),many= // a world sounds only those partials of its note that are among the five
    (n,f)=>Array.from({length:n},(_,i)=>f(i))
  const ground=many(2,()=>many(7,h=>voice('sine','sine',600,(h%2?-1:1)*h*.12,.12))),pad=many(4,i=>many(3,()=>many(2,k=>voice('soft','string',800,k?.7:-.7,.45))))
  const plucks=many(10,i=>({...voice('soft','harp',1400,(i%2?1:-1)*(.25+.07*i),.5),t:9,size:0,hz:300,long:.3})),strain=many(2,i=>voice('soft','reed',420,i?.45:-.45,.3)),strings=many(2,i=>voice('soft','string',2400,i?.6:-.6,.35))
  const friends=many(5,i=>many(2,k=>voice('soft','throat',900,(k?1:-1)*(.2+.1*i),.55))),lent=many(4,i=>many(2,k=>voice('glass','throat',900,(k?1:-1)*(.3+.1*i),.6)))
  const lead=[voice('soft','harp',1200,-.25,.5),voice('soft','string',700,.25,.45)],home=many(6,i=>voice('soft','string',1200,(i%2?1:-1)*i*.13,.6)),thread=voice('sine','soft',900,0,.6)
  for(const [a,b] of friends)b.p=a.p // `off` is then the whole difference between a friend and the beat they keep
  const off=new Float64Array(5),drift=[.31,-.47,.62,-.85,1.1],bend=[.75,-1.2,1.7,-2.5]
  let f=read({},{world:known(world)}),key=f.world,root=roots[key],ready=0,at=N,beat=0,tempo=1,heat=0,strainLevel=0,hush=0,heldFor=0,rise0=0,low=0,mid=0,talk=0,nears=0,wiz=0,pal=0,bond=0,bridge=0,where=0,dim=0,bar=0
  let bent=1,was_=1 // the whole band a little flat, after a hit that cracked it (crack.mjs). The beat never moves
  let told=0,foot=12,way=1,mends=0,front=0,holds=0,tired=0,winded=false,swelling=.62,turnOf=0,depth=0,since=0,notes=[12,19,24,27],who=-1,accent=0,earned=0,bloom={t:99,size:0},due=[],tune=null,ground0=0,step=0,swellNow=[0,0],let0=[0,0],still=[-1,-1],leanHz=[0,1].map(i=>lean(key,i,0)),padHz=notes.map(k=>[k,k,k]),padSide=[0,0,0,0],padOn=notes.map(()=>[0,0,0]),air=0,noise=floor(rnd()*2147483648)|1,n1=0,n2=0,n3=0,shine=0,was=[0,0,0]
  // Friends in step pull the whole band from the ear's everyday tuning into whole-number tune, counted from the world's root.
  const tuned=()=>clamp(pal,0,1)*ease(bond*1.2),pitch=k=>{const n=round(k-12*log2(roots[key]/HOME)),o=floor(n/12);return HOME*pow2(k/12)*(1+(roots[key]*pow2(o)*whole[n-12*o]/(HOME*pow2(k/12))-1)*tuned())}
  const heard=[],now={t:0,world:key,beat:0,chord:0,tension:0,breath:0,heat:0,lead:-1},note=(kind,hz,size)=>{heard.push({t:ready/rate,kind,hz,size});if(heard.length>512)heard.shift()}
  const leads=[{hz:0,on:0,left:0,age:0},{hz:0,on:0,left:0,age:0}]
  // The hall: eight echoes that feed each other, a little darker each time round.
  const long=[.0297,.0371,.0411,.0437,.0531,.0599,.0673,.0739],lag=Int32Array.from(long,s=>round(s*rate)),keep=Float64Array.from(long,s=>pow(10,-3*s/2.6)),dark=new Float64Array(8),RING=pow2(Math.ceil(log2(.08*rate))),ring=many(8,()=>new Float32Array(RING)),damp=1-exp(-TAU*4200/rate),crisp=1-exp(-TAU*4500/rate),thin=1-exp(-TAU*190/rate);let head=0,hp=0
  const ceiling=x=>{const a=abs(x);if(a<=.5)return x;const y=.5+.34*tanh((a-.5)/.34);return x<0?-y:y}
  function change(set){const next=nearest(notes,set);next.forEach((k,i)=>{if(k!==notes[i]){const a=(padSide[i]+1)%3,b=(a+1)%3,j=padSide[i]=padOn[i][a]<=padOn[i][b]?a:b;padHz[i][j]=k}});notes=next;note('chord',pitch(next[0]),depth)}
  function pluck(hz,size,long,kind='pluck'){const p=plucks[turnOf=(turnOf+1)%plucks.length];p.t=0;p.size=size;p.hz=hz;p.long=long;note(kind,hz,size)}
  // A great blow is a landing: home, on the first beat, as bright as it was strong. Then it has to be earned again.
  // A hit and the win it brings come a moment apart, and are one landing.
  function land(c){if(bloom.t<.12){bloom.size=max(bloom.size,c.size);return}bloom={t:0,size:c.size};earned=1;beat=0;bar=0;step=0;since=0;depth=0;change(chords[key][0]);heldFor=0;winded=false;if(c.by>=0)who=c.by;const by=c.type==='clash'||c.type==='seam-away'?2:who<0?told%2:who;sings(by,tune&&tune.by===by&&tune.beat<4);note('land',root,c.size)}
  // The running line walks: the next step up or down inside one octave, a note of the chord on every beat. It keeps out of the octave the tune is in.
  function walk(lo,strong,up){
    if(up)way=1;const from=foot,can=[];for(let k=floor(lo);k<floor(lo)+13;k++)if((strong?notes.some(n=>(k-n)%12===0):five.includes(k%12)))can.push(k)
    const next=d=>d>0?can.find(k=>k>from):can.findLast(k=>k<from);return foot=next(way)??(up?can[0]:next(way=-way))??can[0]
  }
  const shy=['mend','ready','win','seam-together','seam-warning'] // small signals that must not be sung over
  const great=c=>c.type==='win'||c.size>.35+.9*earned
  // The tune comes in a beat after its landing, so neither covers the other. A second blow by the same hand goes straight to the answer.
  function sings(by,on){tune=on?{...tune,beat:3,from:4}:{by,beat:0,from:0,way:told++%3}}
  function tick(){ // one step of a sixteenth
    const s=chords[key][depth],busy=f.phase==='fight'?max(2,round(12*heat)):f.phase==='mend'?min(12,3+floor(mends/1.2)):0,i=step%16
    if(i===0&&step){since++;bar++;const hurry=heat>.55?1:2;if(wiz>.3)since=0;else if(since>=hurry){since=0;const far=min(4,floor(4.2*now.tension+rnd()*1.4));depth=depth&&far<=depth&&rnd()<.55?0:far===depth?(far+1)%5:far;change(chords[key][depth])}
      if(!tune&&bar%4===0&&(who>=0||rnd()<.4))sings(who>=0?who:rnd()<.5?0:1)}
    if(busy&&(i*busy)%16<busy){const up=f.phase==='mend',k=walk(up?12+min(20,2*mends):tune?.by===1?27:tune?12:15,i%4===0||wiz>.3,up),shared=f.friends.n>.3&&f.friends.r>.6?[0,0,0,12][step%4]:0
      pluck(pitch(clamp(k+shared,3,43)),(i%4===0?1:.62)*(up?.3+.04*min(10,mends):.42+.58*heat)+.5*accent,.16+.2*(1-heat));accent=0}
    if(heat>.3&&f.phase==='fight'&&(i===0||i===6||(heat>.6&&(i===8||i===14))))pluck(root*2*(i===14?pure[key][1]:1),.55+.5*heat,.34,'heart') // the heart, once it is running
    step++
  }
  function block(){
    L.fill(0);R.fill(0);W.fill(0);const t=ready/rate,F=f,slow=F.phase!=='fight'
    was_=bent;bent=slide(bent,pow2((F.cents??0)/1200),F.cents?.012:.05);if(abs(bent-1)<1e-7)bent=1
    if(F.world!==key){key=F.world;ground0^=1;depth=0;since=0;change(chords[key][0])}
    root=slide(root,roots[key],.5);tempo=slide(tempo,sqrt(F.pace)*(F.phase==='mend'?.75:1),.18);talk=slide(talk,F.talk,.2);nears=slide(nears,F.near,.8);dim=slide(dim,slow?1:0,.3);mends=F.phase==='mend'?mends+D:0;front=slide(front,leads.some(q=>q.left>0)?1:0,.12)
    heat=slide(heat,slow?0:.12*nears,slow?2.5:7);earned=slide(earned,0,4);low=slide(low,0,.45);mid=slide(mid,0,.22);accent=slide(accent,0,.4)
    // What has reached the ear by now. A great blow still on its way holds everybody's breath.
    let coming=0;due=due.filter(c=>{if(c.at>ready){if(great(c))coming=max(coming,1);return true}low=max(low,c.gain*.9);mid=max(mid,shy.includes(c.type)?.8:0,c.gain*.6);heat=min(1,heat+.34*c.size);accent=max(accent,c.size);if(c.by>=0&&c.size>.3)who=c.by;if(great(c))land(c);return false})
    const pulls=F.charge.map(swell),want=max(F.breath>.85?F.breath:F.breath*(1-.95*tired),coming);if(hush>.3)holds=1;else if(holds&&hush<.12){holds=0;tired=1}tired=slide(tired,0,6);heldFor=want>.1?min(2.4,heldFor+D):max(0,heldFor-2*D);if(heldFor>1.6)winded=true;else if(heldFor<.4)winded=false;const b=winded?0:want;hush=slide(hush,b,b>hush?.05:bloom.t<.2?.02:.25)
    const strained=tension([.5*max(...F.door),.75*max(...pulls),.5*min(...pulls),.6*F.seam?.power||0,.35*heat,.5*F.wizard]);strainLevel=slide(strainLevel,strained,.5)
    beat+=D/BEAT*tempo;while(step<=beat*4)tick()
    rise0=slide(rise0,1,.7);const open=1.5*rise0*pow(10,-26*hush/20),full=.55+1.35*heat,bars=(heat>.55?1:2)*4,swells=swelling=slide(swelling,.62+.5*sq(sin(PI*clamp((since*4+beat%4)/bars,0,1))),.15),bright=clamp(.1+.5*strainLevel+.35*heat-.3*dim,0,1),mids=(1-.8*mid)*(1-.55*talk),behind=1-.5*front,lows=1-.95*low
    const breathing=(i,x)=>.72+.28*sin(TAU*(t*(.043+.017*i)+x+i*.37))
    // The ground: the world's own note and its first partials, each breathing by itself.
    ground.forEach((g,j)=>g.forEach((v,h)=>sing(v,slide(v.a,(j===ground0?1:0)*open*(1-.5*dim)*(owns[key][h]?[.05,.062,.03,.03,.012,.01,.022][h]:0)*breathing(h,.1)*(h<2?lows:mids),.015),(j===ground0||!v.inc?roots[key]:v.inc*rate/SIZE/parts[h]/was_)*parts[h])))
    // The chord: four voices, each fading from one note to the next.
    const wide=.0011*(1-tuned()) // in step, even the chord stops shimmering
    pad.forEach((slots,i)=>slots.forEach((pair,j)=>{const on=j===padSide[i],hz=pitch(padHz[i][j]),e=padOn[i][j]=slide(padOn[i][j],on?1:0,on?.3:.45);pair.forEach((v,k)=>sing(v,e<1e-4?0:open*.023*full*swells*e*breathing(i,.5)*(1-.65*dim)*behind*(hz<200?min(lows,mids):mids),hz*(1+(k?wide:-wide)),bright*(1-.5*tuned())))}))
    for(const p of plucks){p.t+=D;const e=p.t<.004?p.t/.004:exp(-(p.t-.004)/p.long);sing(p,p.t>8*p.long?0:open*.18*p.size*e*behind*(p.hz<200?min(lows,mids):mids),p.hz,bright*exp(-p.t/.12)+.1)}
    // Charge leans. When it is spent, the note is let go and goes home.
    pulls.forEach((q,i)=>{const was=swellNow[i],wait=hush>.4&&let0[i]>.2;if(was-q>.12&&let0[i]<.2&&still[i]<0){let0[i]=1;still[i]=q;note('home',root*4,was)}if(still[i]>=0){still[i]=min(still[i],q);if(q>still[i]+.06&&let0[i]<.5)still[i]=-1} // once home it rests until that fighter gathers again
      if(!wait){let0[i]=slide(let0[i],0,.55);swellNow[i]=q<was?slide(was,q,let0[i]>.05?.5:.15):slide(was,q,.12)}
      const free=wait||hush>.4?0:still[i]>=0?1:ease(let0[i]*2.5),quiet=still[i]>=0?ease(let0[i]*3):1;leanHz[i]=slide(leanHz[i],mix(lean(key,i,swellNow[i])*root/roots[key],root*4,free),.06);sing(strain[i],slide(strain[i].a,open*.075*(1+.8*F.door[i])*pow(swellNow[i],.9)*quiet*mids*(.8+.2*sin(TAU*t*(3+3*swellNow[i])+i)),.04),leanHz[i],swellNow[i]*.8)})
    // Two beams, one string.
    if(F.seam&&bridge<.03)where=F.seam.at;bridge=slide(bridge,F.seam?F.seam.power*.8+.2:0,F.seam?.06:.2);if(F.seam)where=slide(where,F.seam.at,.05);seam(where,root*4).forEach((hz,i)=>sing(strings[i],bridge<1e-4?0:open*.055*bridge*mids*min(1,pow(root*7/hz,1.6)),hz,.35+.6*bridge))
    // Friends: near in step, they lock; and in step they are louder than their number.
    pal=slide(pal,F.friends.n*8,.6);bond=slide(bond,F.friends.r,.5);const loud=pal>.01?sqrt(together(pal,bond)/pal/8)*(1+.5*wiz*bond):0
    friends.forEach((pair,i)=>{const was=off[i];off[i]=lock(was,drift[i],bond,D);const move=(off[i]-was)/TAU/D,a=open*.05*loud*clamp(pal-i,0,1)*mids*breathing(i,.8)/(1+i*.18);if(abs(off[i])>1e3)off[i]%=TAU;pair.forEach((v,k)=>sing(v,a,root*2*pure[key][i]+(k?move:0),.4-.3*bond))})
    // That gift comes at once and large, and nothing in it stays in step.
    wiz=slide(wiz,F.wizard,F.wizard>wiz?.05:.5);if(wiz>.3&&depth&&F.wizard){depth=0;change(chords[key][0])};gift[key].forEach((q,i)=>lent[i].forEach((v,k)=>sing(v,wiz<1e-4?0:open*.034*wiz*mids*breathing(i,.2),root*2*q+(k?bend[i]:0),.3+.3*wiz)))
    // The tune belongs to whoever landed last. When the two meet they play it together, one the mirror of the other.
    if(tune){const b0=tune.beat;tune.beat+=D/BEAT*tempo;tunes[tune.way].forEach((line,i)=>{if(tune.by!==i&&tune.by!==2)return;for(const [s,k,d] of line)if(s>=b0&&s<tune.beat&&s>=tune.from){const sc=scaleOf(key),hz=roots[key]*(i?4:8)*pow2((sc[((k%5)+5)%5]+12*floor(k/5))/12);Object.assign(leads[i],{hz,left:d*BEAT,age:0});note(i?'oro':'aster',hz,.7)}});if(tune.beat>=8)tune=null}
    leads.forEach((q,i)=>{q.left-=D*tempo;q.age+=D;q.on=slide(q.on,q.left>0?1:0,q.left>0?.035:.16);sing(lead[i],open*(i?.1:.09)*q.on*(.55+.45*min(1,2.5*heat))*(.75+.25*exp(-q.age/.3))*mids*(1-.55*dim),(q.hz||400)*(1+.006*sin(TAU*5.1*t+i)*ease((q.age-.2)/.4)),.2+.5*bright)})
    bloom.t+=D;const e=bloom.t<.012?bloom.t/.012:exp(-(bloom.t-.012)/(.5+1.5*bloom.size));home.forEach((v,i)=>sing(v,slide(v.a,open*.125*bloom.size*e*(i?1:ease(bloom.t/.4))/(1+.12*i),.008),root*(i?2*(pure[key][i-1]):1),clamp(bloom.size*1.1*exp(-bloom.t/(.25+.9*bloom.size)),0,1)))
    sing(thread,rise0*.011*hush,root*8,.2);air=slide(air,.0035+.01*F.air*(1-hush)+.012*hush,.15)
    // Air, the hall, and the two channels. Every start of a note has a little breath in it, and so has the tune.
    shine=slide(shine,open*mids*(.03*plucks.reduce((q,p)=>q+p.size*exp(-p.t/.02),0)+.02*leads.reduce((q,p)=>q+p.on*(.35+exp(-p.age/.05)),0)+.09*bloom.size*e*exp(-bloom.t/.5)),.003)
    const cut=1-exp(-TAU*mix(900,2600,hush)/rate),wash=.55*open*(1-.3*talk)
    let z=noise,u1=n1,u2=n2,h=hp;let u3=n3,sheen=was[0],puff=was[1],tail=was[2];const to=[shine*some(hiss),air*rise0*some(hiss),wash],[ds,dp,dw]=to.map((v,i)=>(v-was[i])/N);was=to;const M=RING-1
    for(let i=0;i<N;i++){
      sheen+=ds;puff+=dp;tail+=dw;z^=z<<13;z^=z>>>17;z^=z<<5;const white=z/2147483648;u3+=crisp*(white-u3);u1+=cut*(white-u1);u2+=.35*cut*(u1-u2);const wind=(u1-u2)*puff+(white-u3)*sheen,w=W[i];h+=thin*(w-h);const send=(w-h)*.5+wind*.4;let sum=0,l=0,r=0
      for(let j=0;j<8;j++){const y=ring[j][(head-lag[j])&M],d=dark[j]+=damp*(y-dark[j]);sum+=d*keep[j];if(j&1)r+=j&2?-y:y;else l+=j&2?-y:y}
      sum=send-sum*.25;for(let j=0;j<8;j++)ring[j][head]=dark[j]*keep[j]+sum
      head=(head+1)&M;const x=L[i]+l*tail+wind,y=R[i]+r*tail+wind*.8;L[i]=ceiling(x);R[i]=ceiling(y)
    }
    noise=z;n1=u1;n2=u2;n3=u3;hp=h
    Object.assign(now,{t,swell:swells,world:key,beat:beat%4,chord:depth,tension:strainLevel,breath:hush,heat,lead:tune?tune.by:-1})
    ready+=N
  }
  return {get now(){return {...now}},get heard(){return heard.map(e=>({...e}))},
    feel(x){if(!x||typeof x!=='object')return;const s=x.seam&&typeof x.seam==='object'?x.seam:null,p=x.friends&&typeof x.friends==='object'?x.friends:{}
      f={world:known(x.world,f.world),phase:x.phase==='slow'||x.phase==='mend'?x.phase:'fight',pace:paced(x.pace),charge:[0,1].map(i=>some(list(x.charge)[i])),door:[0,1].map(i=>some(list(x.door)[i])),near:some(x.near),breath:some(x.breath),seam:s?{at:some(s.at,-1,1),power:some(s.power)}:null,friends:{n:some(p.n),r:some(p.r)},wizard:some(x.wizard),talk:some(x.talk),air:some(x.air),cents:some(x.cents,-BENDS,0)}},
    cue(c){if(!c||typeof c!=='object'||typeof c.type!=='string')return;admit(due,{type:c.type,by:c.by===0||c.by===1?c.by:-1,size:some(c.size),gain:some(c.gain),at:ready+some(c.late,0,3)*rate})},
    fill(l,r,from=0,to=l.length){from=some(from,0,1e9);to=min(some(to,0,1e9),l.length,r.length);for(let i=Math.ceil(from);i<floor(to);){if(at===N){block();at=0}const k=min(N-at,floor(to)-i);for(let j=0;j<k;j++){l[i+j]=L[at+j];r[i+j]=R[at+j]}at+=k;i+=k}}}
}
// In a page the band plays on the sound's own thread. `tell` it the fight each picture and `cue` it each event.
// Music is a guest here: where it cannot play there is only quiet, `on` says so, and nothing is thrown.
export function band(ctx,out,{world,seed=1,level=1,url=import.meta.url}={}){
  let node=null,over=false,cues=[],gain=null
  const ready=(async()=>{try{
    await ctx.audioWorklet.addModule(url);if(over)return false
    const n=new AudioWorkletNode(ctx,'score',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],processorOptions:{world:known(world),seed}});gain=ctx.createGain();gain.gain.value=some(level,0,2);n.connect(gain);gain.connect(out)
    const left=()=>{node=null;over=true;n.disconnect();gain?.disconnect();gain=null};n.onprocessorerror=left;n.port.onmessage=left;node=n;return true
  }catch{return false}})()
  return {ready,get on(){return !!node},
    tell(state,more){if(node)try{node.port.postMessage({feel:read(state,more),cues});cues=[]}catch{}},
    cue(event,ear,pace=1){if(node)try{const c=cue(event,ear);if(c)admit(cues,{...c,late:min(3,c.late/max(.15,paced(pace)))})}catch{}},
    level(v,k=.05){gain?.gain.setTargetAtTime(some(v,0,2),ctx.currentTime,k)},
    stop(){over=true;node?.port.postMessage({stop:true});node=null}}
}
if(typeof registerProcessor==='function')registerProcessor('score',class extends AudioWorkletProcessor{
  constructor(options){super();const o=options?.processorOptions??{},m=this.m=makeScore({world:o.world,seed:o.seed,rate:sampleRate});this.spare=new Float32Array(0);this.over=false;this.left=1
    this.port.onmessage=e=>{const x=e.data;if(!x||typeof x!=='object')return;if(x.stop===true)this.over=true;m.feel(x.feel);list(x.cues).forEach(m.cue)}}
  process(_,[out]){
    if(out?.[0]){const l=out[0],r=out[1]??(this.spare.length===l.length?this.spare:this.spare=new Float32Array(l.length));this.m.fill(l,r)
      if(this.over)for(let i=0;i<l.length;i++){const g=ease(this.left=max(0,this.left-4/sampleRate));l[i]*=g;r[i]*=g}} // a quarter of a second to leave
    const more=this.left>0&&(!this.over||!!out?.[0]);if(!more)this.port.postMessage({gone:true});return more}
})
