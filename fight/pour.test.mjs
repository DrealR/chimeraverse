// The beam you load and pour: its rules alone, its picture with a pen that only counts, and then all of it inside real fights.
//   node --test fight/pour.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {existsSync} from 'node:fs'
import * as law from './pour.law.mjs'
import {drawLoad,drawPour,drawFront,drawSwells,swellOf,joins,WHITE} from './pour.light.mjs'
const near=(a,b,e,m='')=>assert.ok(Math.abs(a-b)<=e,`${m} ${a} is not ${b}`),N=[0,0,0],len=a=>Math.hypot(...a),sub=(a,b)=>a.map((v,k)=>v-b[k])
const here=existsSync(new URL('./arena.mjs',import.meta.url)),fight=(name,f)=>test(name,{skip:!here&&'needs a laid-out copy'},f)
const {arena,price,FULL}=here?await import('./arena.mjs'):{},{DRAW}=here?await import('./clashes.mjs'):{}

test('what is in the hands and what is in the body are what there was',()=>{
  for(const load of [0,.2,.7,1])for(const age of [null,0,.1,.35]){const f={charge:3e7,load,draw:age===null?null:{age}};near(law.inBody(f)+law.inHands(f),3e7,1e-3);assert.ok(law.inBody(f)>=0)}
  assert.equal(law.inHands({charge:9e6,load:1}),9e6,'nobody holds more than they have')
})
test('every grain is the same light, and as many run down the arms as joules went in',()=>{
  const j=law.stream();let sent=0;for(let t=0;t<120;t++)sent+=law.runs(j,2.4e6*(t+1)/12,t/120);near(sent*law.GRAIN,2.4e7,law.GRAIN)
  const on=law.running(j,1);assert.ok(on.length>4&&on.length<=law.MOST);for(const g of on)assert.ok(g.u>=0&&g.u<=1);assert.ok(on.some(g=>g.arm)&&on.some(g=>!g.arm),'down both arms')
})
test('a style only says how the light is spent: every row spends all of it, and none makes any',()=>{
  for(const name of ['wave','needle','eyes']){const q=law.styleOf(name),p=law.spends(q,1e7,false),g=law.spends(q,1e7,true);for(const v of [p,g])near(v.push+v.bite+v.through+v.shine,1e7,1,name)}
  const [w,n,e]=['wave','needle','eyes'].map(law.styleOf);assert.ok(w.wide>n.wide*2&&w.wide>e.wide*2);assert.ok(law.spends(w,1,false).push>law.spends(n,1,false).push*2);assert.equal(law.spends(w,1,true).through,0,'a guard stops the wide one');assert.ok(law.spends(n,1,true).through>.3,'the thin one goes through a guard');assert.ok(e.ready<w.ready&&w.ready<n.ready)
})
test('a card can bring a style of its own, a strange one becomes a fair one, and nothing at all is the wave',()=>{
  assert.equal(law.styleOf(undefined).name,'wave');assert.equal(law.styleOf('no such').name,'wave');assert.equal(law.styleOf('__proto__').name,'wave')
  const q=law.styleOf({name:'mine',wide:99,push:50,bite:NaN,through:-4,ready:0,from:'knee'});assert.equal(q.from,'hands');const p=law.spends(q,1e7,false);near(p.push+p.bite+p.through+p.shine,1e7,1);for(const v of Object.values(p))assert.ok(v>=0&&v<=1e7);assert.ok(q.wide<=2&&q.ready>=.4)
})
test('hands turn only so fast while it pours, and always the short way',()=>{let d=[1,0,0];for(let t=0;t<30;t++)d=law.follows(d,[-1,.01,.2],law.TURN/120);near(len(d),1,1e-9);near(Math.acos(d[0]),law.TURN/4,.01)})

// ---- the picture, with a pen that only counts
const pen=()=>{const got=[],put=n=>(...a)=>got.push([n,...a]);return {got,glow:put('glow'),shell:put('shell'),sheet:put('sheet'),lamp:put('lamp'),bend:put('bend'),ring:put('ring'),of:k=>got.filter(g=>g[0]==='glow'&&Math.floor(g[4]+.5)===k)}}
const arms=[[[-.2,70,0],[-.7,70.8,0],[-.7,70.3,.6],[-.3,70.3,1.1]],[[.2,70,0],[.7,70.8,0],[.7,70.3,.6],[.3,70.3,1.1]]],HUE=[.4,1.4,1.6]
const loaded=(joules,more)=>({core:[0,70.3,1.2],face:[0,0,1],arms,joules,grains:[{u:.2,arm:0},{u:.6,arm:1}],hue:HUE,eye:[0,72,-9],time:3,...more})
const poured=more=>({from:[0,70,1],dir:[0,0,1],far:60,flow:1,style:law.styleOf('wave'),hue:HUE,eye:[0,72,-9],time:3,age:1,...more})
const met=more=>({at:[0,70,0],axis:[1,0,0],one:HUE,two:[1.7,.6,.3],push:[1.4e7,2.8e7],lean:-.4,end:.3,gap:80,eye:[0,74,-70],time:3,age:1,...more})
const finite=got=>{for(const g of got)for(const v of g.flat(9))if(typeof v==='number')assert.ok(Number.isFinite(v),JSON.stringify(g).slice(0,200));else if(v&&typeof v==='object')for(const q of Object.values(v).flat(3))if(typeof q==='number')assert.ok(Number.isFinite(q))}
const scenes={load:p=>drawLoad(p,loaded(2.4e7)),pour:p=>drawPour(p,poured()),front:p=>drawFront(p,met())}
test('the same moment is the same picture for both players, it keeps nothing, and it is not too much light',()=>{for(const [name,draw] of Object.entries(scenes)){const a=pen(),b=pen();draw(a);draw(b);assert.deepEqual(a.got,b.got);finite(a.got);assert.ok(a.got.length>8&&a.got.length<240,name+' '+a.got.length)}})
test('it can be seen from the other side of the arena, loading, pouring and meeting',()=>{
  const reach=(p,far)=>Math.max(...p.of(0).map(g=>g[3]))/far;let p=pen();drawLoad(p,loaded(2.6e7,{eye:[120,70,0]}));assert.ok(reach(p,120)>.03,'load '+reach(p,120))
  p=pen();drawPour(p,poured({eye:[130,70,30]}));assert.ok(reach(p,130)>.02,'pour '+reach(p,130));p=pen();drawFront(p,met({eye:[0,70,-160]}));assert.ok(reach(p,160)>.06,'front '+reach(p,160))
})
test('more light in the hands is a bigger thing, first a spark, then a thread, then a beam',()=>{const size=J=>{const p=pen();drawLoad(p,loaded(J));return Math.max(...p.of(8).map(g=>g[3]))};let was=0;for(const J of [1e6,6e6,1.4e7,2.4e7,3.4e7]){const now=size(J);assert.ok(now>was,`${J}: ${now} after ${was}`);was=now}assert.ok(size(1e6)<.25&&size(3.4e7)>.9)})
test('a poured beam is as thick as the light that goes through it, and has light wound round it',()=>{const wide=flow=>{const p=pen();drawPour(p,poured({flow}));return Math.max(...p.of(8).map(g=>g[3]))};assert.ok(wide(1)>wide(.35)*1.5);const p=pen();drawPour(p,poured());assert.ok(p.of(7).length>=20);const n=pen();drawPour(n,poured({style:law.styleOf('needle')}));assert.ok(Math.max(...n.of(8).map(g=>g[3]))<wide(1)*.5)})
test('where two beams meet, more light flies off the harder they push, straight out to the sides, and the end tells you it is coming',()=>{
  const some=pen(),much=pen(),soon=pen();drawFront(some,met({push:[4e6,4e6]}));drawFront(much,met({push:[2.8e7,2.8e7]}));drawFront(soon,met({end:.95}))
  const bright=p=>p.got.filter(g=>g[0]==='glow'&&[4,7].includes(g[4])).reduce((n,g)=>n+len(g.slice(5,8)),0);assert.ok(bright(much)>bright(some)*1.3)
  const out=much.of(7).map(g=>sub(g[2],g[1]).map(v=>v/len(sub(g[2],g[1]))));assert.ok(out.length>6);assert.ok(out.reduce((n,d)=>n+Math.abs(d[0]),0)/out.length<.6,'sideways')
  assert.ok(soon.of(3).length>much.of(3).length)
})
test('a beam never opens a black well: only gravity does that',()=>{const p=pen();drawLoad(p,loaded(3.4e7));drawPour(p,poured());drawFront(p,met({push:[2.8e7,2.8e7],end:.9}));drawSwells(p,[{at:N,way:[0,0,1],k:1,born:0,by:0}],{hue:()=>[.3,1,1],eye:[0,2,20],time:.1});assert.ok(p.got.length>50);assert.ok(!p.got.some(g=>g[0]==='bend'))})
test('whoever it lands on is not blinded: from close by the light is weaker and smaller in the picture than from across the arena',()=>{
  const part=z=>{const p=pen();drawSwells(p,[{at:N,way:[0,0,1],k:1,born:0,by:0}],{hue:()=>[.3,1,1],eye:[0,2,z],time:.1});const g=p.of(0)[0],d=Math.hypot(...sub(g[1],[0,2,z]));return {wide:g[3]/d,light:Math.max(...g.slice(5,8))}},a=part(8),b=part(50)
  assert.ok(a.light<b.light*.6);assert.ok(a.wide<1.05);assert.ok(b.wide>.3,'and from across it is still a quarter of the picture')
})
test('with less motion nothing turns, trembles or bends',()=>{for(const draw of [(p,t)=>drawLoad(p,loaded(3e7,{calm:true,time:t})),(p,t)=>drawPour(p,poured({calm:true,time:t})),(p,t)=>drawFront(p,met({calm:true,time:t,end:.9}))]){const a=pen(),b=pen();draw(a,3);draw(b,9.1);assert.deepEqual(a.got,b.got);assert.ok(!a.got.some(g=>g[0]==='bend'))}})
test('a hit is wide from any distance, never white, and never more than three in a second',()=>{
  const q=swellOf({at:N,way:[0,0,1],energy:8e7,time:0,by:0})
  for(const far of [12,40,120])for(const t of [.05,.15,.3,.6]){const p=pen();drawSwells(p,[q],{hue:()=>HUE,eye:[0,0,-far],time:t});finite(p.got);const soft=p.of(0);if(t===.15)assert.ok(Math.max(...soft.map(g=>g[3]))/far>.35,`${far} m: ${Math.max(...soft.map(g=>g[3]))}`);for(const g of soft)assert.ok(Math.min(...g.slice(5,8))<=WHITE,'white '+g.slice(5,8))}
  const list=[];let shown=0;for(let t=0;t<1;t+=.05)if(joins(list,swellOf({at:N,way:[0,0,1],energy:6e7,time:t,by:0}),t))shown++;assert.ok(shown<=3,'shown '+shown);assert.ok(list.length<=8)
})

// ---- inside a fight
const all={city:'sky',whole:true,might:true,grabs:true,dives:true,force:true,pours:true}
function scene(play,steps,put,{seed=5,every,...more}={}){
  const a=arena({seed,minds:[false,false],...all,...more}),[f,o]=a.s.f,seen=[];if(a.s.aloft)a.s.aloft.reach=400;f.x=[-40,70,0];o.x=[60,70,0];f.face=[1,0,0];o.face=[-1,0,0];f.charge=3.9e7;put?.(f,o,a)
  for(let t=0;t<steps;t++){a.step(play(a,t));for(const e of a.s.events)seen.push({...e,t});every?.(a,t)}
  return {a,f,o,seen,book:a.s.pours,got:n=>seen.filter(e=>e.type===n)}
}
// The beam's button goes down at T0. wound(n): with `gather` down as well, so the light runs into the hands, and let go n steps later. held(n): the beam alone, for n steps.
const T0=20,TAPS=(a,t)=>[{move:N,power:t===T0?'beam':null},{move:N}],held=n=>(a,t)=>[{move:N,power:t===T0?'beam':null,pouring:t>=T0&&t<T0+n},{move:N}]
const wound=(n,more)=>(a,t)=>[{move:N,gather:t>=T0-10&&t<T0+n,power:t===T0?'beam':null,pouring:t>=T0&&t<T0+n,...more?.(a,t)},{move:N}],full=s=>{s.charge=FULL}
const chips=q=>q.got('burn').reduce((n,e)=>n+(e.chips??0),0),gave=q=>q.book.sent
fight('a tap is a small quick blast: half the light of the old beam, and sooner',()=>{const a=scene(TAPS,240),b=scene(TAPS,240,null,{pours:false});assert.equal(a.got('beam').length,1);assert.equal(a.got('beam')[0].energy,law.TAP);assert.ok(a.got('beam')[0].t<b.got('beam')[0].t);assert.ok(chips(a)>0&&chips(a)<chips(b));assert.equal(a.f.pour,null)})
fight('without the word nothing of this is there, and the beam of today is the beam of today',()=>{const b=scene(wound(200),300,null,{pours:false});assert.equal(b.f.wind,undefined);assert.equal(b.got('wind').length,0)})
fight('both down: the light runs into the hands, all of it in two and a half seconds, and the body has that much less',()=>{
  const seen=[];const q=scene(wound(250),260,full,{every:a=>{const f=a.s.f[0];seen.push([f.load,law.inBody(f),f.charge])}});for(const [,b,c] of seen)assert.ok(b>=0&&c<=FULL+1);near(seen[T0+150][0],.5,.03);assert.equal(q.got('beam').length,0,'nothing leaves yet');assert.ok(seen[T0+230][1]<seen[0][1]*.4,'dark')
})
fight('while it runs you may move and fly, but there is no guard and no blow',()=>{let v=0,g=0;const q=scene(wound(200,(a,t)=>({move:[0,1,0],boost:true,guard:t>120,stroke:t===90?[[0,0,0],[.02,0,.12]]:null})),200,full,{every:a=>{v=Math.max(v,len(a.s.f[0].v));g+=a.s.f[0].wind&&a.s.f[0].guard>=0}});assert.ok(v>20,String(v));assert.equal(+g,0);assert.equal(q.got('swing').length,0)})
fight('let go, and all of it leaves: longer held is more, and it is all gone in about a second',()=>{
  const short=scene(wound(60),500,full),half=scene(wound(150),500,full),whole=scene(wound(310),700,full);for(const q of [short,half,whole])assert.equal(q.got('beam').length,1);near(gave(half),law.LOAD/2,law.LOAD*.04);near(gave(whole),law.LOAD,law.LOAD*.02);assert.ok(gave(short)<gave(half));assert.ok(chips(whole)>chips(half)&&chips(half)>chips(short),[short,half,whole].map(chips).join())
  const e=whole.got('poured')[0];assert.ok(e.t-whole.got('beam')[0].t<140,`${e.t-whole.got('beam')[0].t}`);assert.ok(whole.f.load===0)
})
fight('arms can hold it for a second and a half more. Then it goes by itself, and the same press does not begin another',()=>{const q=scene(wound(900),900,full),e=q.got('loaded')[0],b=q.got('beam');assert.equal(b.length,1);near((e.t-T0)/120,law.WIND,.1);near((b[0].t-e.t)/120,law.SHAKE,.12);assert.equal(q.got('wind').length,1)})
fight('who is nearly empty has little to give: it goes at once with what there is',()=>{const q=scene(wound(900),160,f=>{f.charge=9e6}),b=q.got('beam')[0];assert.ok(b&&(b.t-T0)/120<1,String(b?.t));near(gave(q),9e6,3e5);assert.ok(q.f.charge<3e5)})
fight('held alone, it is a thin beam straight from the body, until it is let go or empty',()=>{
  const flow=[];const q=scene(held(1100),1100,null,{every:a=>{const p=a.s.f[0].pour;if(p)flow.push(p.flow)}});assert.equal(q.got('beam').length,1);assert.ok(Math.max(...flow)<.6);assert.equal(q.f.pour,null);assert.equal(q.got('poured')[0].why,'empty');assert.ok(q.f.charge<1e6)
  const short=scene(held(80),400);assert.ok(short.got('poured')[0].t<=T0+82);assert.ok(short.f.charge>2e7,'the rest stays yours')
})
fight('every joule is somewhere: what left the body is what flew, or came back',()=>{
  for(const [name,play] of [['tap',TAPS],['held',held(300)],['short',wound(50)],['half',wound(150)],['long',wound(900)]])for(const beam of ['wave','needle','eyes']){let flown=0,sum=null,worst=0;const seen=new Set();const q=scene((a,t)=>{const u=play(a,t);return u},640,f=>{f.beam=beam},{every:a=>{for(const b of a.s.beams)if(!seen.has(b)){seen.add(b);flown+=b.paid;near(b.energy,b.paid*law.GAIN,b.paid*.02)}}});near(q.book.paid,q.book.sent+q.book.back+q.book.lost,1,`${beam} ${name}`);near(flown,q.book.sent,1)}
})
const miss=(more,put)=>(a,t)=>[{move:N,gather:t<T0+130,pouring:t>=T0&&t<T0+130,along:[1,-1.2,0],...more?.(a,t)?.[0]},{move:N,...more?.(a,t)?.[1]}],low=(f,o)=>{f.charge=FULL;f.x=[-40,24,0];o.x=[60,70,30];o.charge=5e6}
fight('a miss lies on the ground as grains for eight seconds, and then it goes home',()=>{
  let most=0,at=null,first=null,end=null;const q=scene(miss(),1700,low,{city:'four',every:(a,t)=>{const all=a.s.lies.reduce((n,q)=>n+q.J,0);if(all>0){first??=t;at=a.s.lies[0].at}else if(first!==null)end??=t;most=Math.max(most,all)}});assert.ok(first!==null,'it lies there');assert.ok(at.every(Number.isFinite));near(q.book.lain,q.book.sent*law.LIES.part,1);assert.ok(most>4e6&&most<=q.book.lain+1);near((end-first)/120,law.LIES.life+.5,1.2);near(q.book.lain,q.book.taken+q.book.faded,1);assert.equal(q.book.taken,0)
})
fight('whoever gathers by it fills up twice as fast, friend or not, and that light is gone from the ground',()=>{
  const at=(who,close)=>{let spot=null,from=null,to=null;const q=scene(miss((a,t)=>{const u=t>520?{gather:true}:{};return who?[{},u]:[u,{}]}),620,low,{city:'four',every:(a,t)=>{const f=a.s.f[who];if(t===515&&a.s.lies.length){spot=[...a.s.lies].sort((p,q)=>q.J-p.J)[0].at;f.x=[spot[0]+(close?0:-34),spot[1]+1.5,spot[2]];f.v=f.p=N;f.charge=5e6}if(t===521)from=f.charge;if(t===600)to=f.charge}});assert.ok(spot,'it lies there');return {got:to-from,q}}
  for(const who of [0,1]){const by=at(who,true),far=at(who,false);assert.ok(by.got>far.got*1.6,`${who}: ${by.got} and ${far.got}`);near(by.q.book.lain,by.q.book.taken+by.q.book.faded+by.q.a.s.lies.reduce((n,q)=>n+q.J,0),1);assert.ok(by.q.book.taken>1e6);assert.equal(far.q.book.taken,0)}
})
fight('what hits somebody leaves nothing on the ground',()=>{const q=scene(wound(100),320,full);assert.ok(q.got('burn').length>0);assert.equal(q.got('burn').length>0&&q.book.lain>q.book.sent*.2,false)})
fight('the three styles are fed exactly the same light',()=>{const fed=['wave','needle','eyes'].map(beam=>gave(scene(wound(250),560,f=>{f.beam=beam;f.charge=FULL})));near(fed[0],fed[1],1);near(fed[0],fed[2],1)})
fight('wide pushes and a guard stops it, thin goes through the guard and hardly pushes, the eyes are first',()=>{
  const go=(beam,guard,play=wound(220))=>{let v=0;const q=scene((a,t)=>[play(a,t)[0],{move:N,guard:!!guard&&t>225}],520,f=>{f.beam=beam;f.charge=FULL},{every:a=>{v=Math.max(v,a.s.f[1].v[0])}});return {v,hurt:chips(q),t:q.got('beam')[0].t}}
  const [w,n]=['wave','needle'].map(b=>go(b)),[wg,ng]=['wave','needle'].map(b=>go(b,true)),t=['wave','needle','eyes'].map(b=>go(b,false,TAPS).t);assert.ok(w.v>n.v*2,`${w.v} and ${n.v} m/s`);assert.ok(wg.hurt<w.hurt*.4,`${wg.hurt} of ${w.hurt}`);assert.ok(ng.hurt>n.hurt*.5,`${ng.hurt} of ${n.hurt}`);assert.ok(t[2]<t[0]&&t[0]<t[1])
})
fight('light pushes back the one who throws it, harder the more it is',()=>{const kick=play=>{let back=0;scene(play,420,full,{every:a=>{back=Math.min(back,a.s.f[0].v[0])}});return -back},[a,b]=[kick(TAPS),kick(wound(300))];assert.ok(b>a*2&&b>3,`${a} then ${b}`)})
fight('the more is in your hands the slower you turn, nothing helps you aim, and somebody who is quick gets out of the line',()=>{
  let off=[0,0];const run=n=>{let most=0;const q=scene(wound(n),n+T0+130,(f,o)=>{f.charge=FULL;f.x=[0,70,0];o.x=[40,70,0]},{every:(a,t)=>{const [f,o]=a.s.f;if(t>T0+n-30){const u=(t-T0-n+30)/120;o.x=[40*Math.cos(1.1*u),70,40*Math.sin(1.1*u)];o.p=N}if(f.wind){const d=sub(o.x,f.x);most=Math.acos(Math.min(1,d.reduce((s,v,k)=>s+v*f.wind.dir[k],0)/len(d)))}}});return {most,hit:q.got('burn').length}}
  const little=run(40),much=run(300);assert.ok(much.most>.04,String(much.most));assert.ok(little.most<much.most);assert.equal(much.hit,0,'it went past');assert.ok(law.turns(0)>law.turns(1)*3)
})
fight('an aim of your own is followed',()=>{const q=scene(wound(120,()=>({along:[0,0,1]})),200,full),b=q.got('beam')[0];assert.ok(b);assert.equal(q.got('burn').length,0)})
fight('with nobody to fight it goes where you look, and in the open world it is earned first',()=>{
  const go=(atoms,play)=>{const q=scene(play,330,null,{city:'four',climb:{},every:a=>{a.s.climb.atoms[0]=atoms;a.s.f[0].charge=Math.max(a.s.f[0].charge,2e7)}});return q},look=(a,t)=>[{move:N,gather:t<150,pouring:t>=T0&&t<150,power:t===T0?'beam':null,along:[0,.2,-1]},{move:N}],tap=(a,t)=>[{move:N,power:t===T0?'beam':null,along:[0,.2,-1]},{move:N}]
  for(const play of [look,tap]){const q=go(12,play),b=q.got('beam');assert.equal(b.length,1);assert.equal(go(0,play).got('beam').length,0,'not yet')}
  const q=go(12,look);assert.ok(q.f.pour||q.f.poured);assert.ok((q.f.pour??q.f.poured).dir[2]<-.9)
})
fight('a hard blow breaks it: all that is in the hands goes off right there, and throws both apart',()=>{
  const q=scene((a,t)=>{if(t===T0+200)a.s.f[0].down=.6;return wound(400)(a,t)},T0+240,(f,o)=>{f.charge=FULL;o.x=[-40,63,9]}),e=q.got('spilt')[0];assert.ok(e&&e.off);near(e.energy,law.LOAD*2/3,law.LOAD*.05);near(q.book.lost,e.energy,1);assert.ok(len(sub(q.f.x,q.o.x))>14,`${len(sub(q.f.x,q.o.x))}`);assert.equal(q.f.wind,null);assert.equal(q.got('beam').length,0)
})
fight('light that never left runs home',()=>{const q=scene((a,t)=>{if(t===T0+100){a.s.f[0].wind=null}return wound(100)(a,t)},T0+230,full);assert.ok(q.f.load<.01);assert.equal(q.book.lost,0);assert.equal(q.book.sent,0);assert.ok(q.f.charge>FULL*.99)})
const meet=(mine,theirs,{n=900,put,fill=[FULL,FULL]}={})=>{let last=.5,open=0,peak=0;const hand=(q,t,f)=>({move:N,gather:t<T0+q.wind,pouring:t>=T0+(q.late??0)&&(t<T0+q.wind||t>=T0+q.wind+36&&t<T0+q.wind+36+(q.push??0)),lean:f.seam?(t<T0+q.wind+36+(q.push??0)?1.7:.75):null})
  const q=scene((a,t)=>[hand(mine,t,a.s.f[0]),hand(theirs,t,a.s.f[1])],n,(f,o)=>{f.charge=fill[0];o.charge=fill[1];f.x=[-50,70,0];o.x=[50,70,0];put?.(f,o)},{every:a=>{const m=a.look().find(m=>!m.gone);if(!m)return;open++;const [f,o]=a.s.f,d=sub(o.x,f.x),l=len(d);last=sub(m.at,f.x).reduce((n,v,k)=>n+v*d[k]/l,0)/l;peak=Math.max(peak,last)}});return {last,open,peak,q}}
fight('two beams meet, and holding is the push: whoever goes on pushing drives the front to the other',()=>{
  const even=meet({wind:120,push:900},{wind:120,push:900}),win=meet({wind:120,push:900},{wind:120,push:0}),lose=meet({wind:120,push:0},{wind:120,push:900});for(const r of [even,win,lose])assert.ok(r.open>40,'they met for '+r.open);assert.ok(win.last>.62&&lose.last<.38,`${lose.last} · ${even.last} · ${win.last}`)
  for(const r of [even,win,lose]){const b=r.q.book;near(b.paid,b.sent+b.back+b.lost,1)}
})
fight('a meeting is paid from the same light: who runs dry loses it, and two who only hold with enough left stay in the middle',()=>{const r=meet({wind:60,push:900},{wind:60,push:900},{fill:[FULL,1.2e7]}),e=meet({wind:290,push:900},{wind:290,late:150,push:900});assert.ok(r.open>60&&r.last>.8,`${r.open} ${r.last}`);assert.ok(Math.abs(e.last-.5)<.05,String(e.last))})
const film=(seed,more,look)=>{const a=arena({seed,minds:[true,true],whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,things:true,force:true,...more}),h=createHash('sha1'),n={};for(let t=0;t<120*30;t++){a.step([]);for(const e of a.s.events)n[e.type]=(n[e.type]??0)+1;if(t%30===0)h.update(JSON.stringify(a.s.f.map(f=>[f.x,f.p,f.charge])));look?.(a.s,t)}return [h.digest('hex'),n]}
fight('machines wind up and pour too, the book closes, and the same seed is the same fight',()=>{let n=0;for(const seed of [1,2,3]){const [a,e]=film(seed,{pours:true},s=>{const b=s.pours,on=s.f.reduce((n,f)=>n+(f.pour?.held??0),0);near(b.paid,b.sent+b.back+b.lost+on,2);for(const f of s.f)assert.ok(f.charge>=0&&f.load>=0&&f.load<=1)});n+=e.poured??0;assert.equal(a,film(seed,{pours:true})[0])}assert.ok(n>0,'no machine poured')})
// The .36 s rule governs emission. A moving target can meet two pieces
// closer together. Judge the actual light seen on screen, and independently
// preserve every paid hit, the energy, and the end of the loaded beam.
fight('a closing target keeps all beam contacts, with at most three bright starts in any second',async()=>{
  const {makePour}=await import('./pour.page.mjs')
  for(const [play,count,paid] of [[held(900),14,39994580.25438708],[wound(300),5,34000000]]){
    const glow=makePour({puppets:[],tint:()=>[1,.5,.2]}),starts=[],launches=[],seen=new Set()
    const q=scene(play,900,full,{every(a,t){
      for(const b of a.s.beams)if(!seen.has(b)){seen.add(b);launches.push(t)}
      for(const e of a.s.events)if(e.type==='burn'&&glow.hear(e,a.s,0,false))starts.push(t)
    }})
    const hits=q.got('burn')
    assert.equal(hits.length,count)
    near(q.book.sent,paid,.1)
    near(hits.reduce((j,v)=>j+v.energy,0),law.GAIN*q.book.sent,.1)
    if(count===14){
      assert.deepEqual(hits.slice(5,9).map(e=>e.t),[326,364,400,439])
      // The last length is the remainder when the beam runs out.
      for(let i=2;i<launches.length-1;i++)assert.ok(launches[i]-launches[i-1]>=Math.floor(law.PULSE*120))
    }
    assert.ok(starts.length>=3&&starts.length<hits.length)
    for(let i=3;i<starts.length;i++)assert.ok(starts[i]-starts[i-3]>=120,starts.slice(i-3,i+1).join(','))
  }
})
fight('the numbers here are the numbers of the fight',()=>{assert.equal(law.PRICE,price.beam);assert.equal(law.DRAW,DRAW)})
// ---- the page's side: it looks and never touches
fight('the picture never changes the fight, puts both hands round the light, and dims the body by just what they hold',async()=>{
  const page=await import('./pour.page.mjs'),pen=()=>{const all=[],p={all};for(const n of ['glow','shell','sheet','lamp','ring','bend'])p[n]=(...a)=>all.push(a);return p},heard=[],glow=page.makePour({puppets:[],tint:i=>i?[.3,.9,1.6]:[1.7,.9,.3]})
  const film=draws=>{const h=createHash('sha1');let drew=0,round=0;scene((a,t)=>[{move:N,gather:t<330,pouring:t>=20&&t<330},{move:N,gather:t<400,pouring:t>=170&&t<336||t>=380}],620,f=>{f.charge=3.9e7},{every:(a,t)=>{
    const s=a.s;h.update(JSON.stringify([s.f.map(f=>[f.x,f.p,f.charge,f.load,f.pour]),s.beams]));if(!draws)return
    for(const e of s.events)glow.hear(e,s,0,true,(n,text)=>heard.push([n,text]));const q=pen(),met=a.look();glow.draw(q,s,{at:i=>s.f[i].x,eye:[0,80,60],time:s.time,met});drew=Math.max(drew,q.all.length);assert.ok(q.all.flat(3).every(v=>typeof v!=='number'||Number.isFinite(v)),'a number that is none, at '+t)
    for(const f of s.f){const c=page.cups(f);near(page.dimmed(f).charge+law.inHands(f),f.charge,1);if(!c)continue;round++;for(const p of [c.a,c.b])assert.ok(len(sub(p,f.x))<1.7,'out of reach '+len(sub(p,f.x)))}
  }});return [h.digest('hex'),drew,round]}
  const a=film(true),b=film(false);assert.equal(a[0],b[0]);assert.ok(a[1]>40&&a[1]<700,`${a[1]} strokes`);assert.ok(a[2]>100);assert.ok(heard.some(h=>h[0]==='beam-full'||h[0]==='beam-winds'));for(const [,t] of heard)assert.ok(t.length<90)
})
fight('somebody without this rule is drawn as before',async()=>{const page=await import('./pour.page.mjs'),a=arena({seed:1}),f=a.s.f[0];assert.equal(f.load,undefined);assert.equal(page.cups(f),null);assert.equal(page.dimmed(f),f)})
fight('it needs time to get there, the big one more than the small one, and it comes out of a wall with less light than it went in',()=>{
  const at=(walls,play=wound(200))=>{const L={};scene(play,420,(f,o,a)=>{f.charge=FULL;o.x=[60,70,0];f.x=[-60,70,0];if(!walls)return;const g=a.s.grid;for(let y=66;y<76;y+=2)for(let z=-6;z<=6;z+=2)for(let x=0;x<walls*2;x+=2)g.cells[Math.floor(x/2+g.X/2)+g.X*(Math.floor(z/2+g.Z/2)+g.Z*Math.floor(y/2))]=1},{every:(a,t)=>{for(const e of a.s.events){if(e.type==='beam')L.left??=t;if(e.type==='burn'&&L.came===undefined){L.came=t;L.energy=e.energy}}}});return L}
  const open=at(0),thin=at(1),quick=at(0,TAPS);near((open.came-open.left)/120,118/law.PACE,.04,'its way takes time');near((quick.came-quick.left)/120,118/law.DART,.03);assert.ok(thin.energy<open.energy*.999,`${open.energy} ${thin.energy}`)
})
// ---- together: a hand on your back, what it costs, and what two beams learn from each other
const crew=(play,steps,put,every,sides=['a','b','a','a'])=>{const a=arena({seed:9,minds:[false,false,false,false],city:'sky',whole:true,might:true,grabs:true,dives:true,force:true,pours:true,fighters:sides.map((side,i)=>({name:'ABCD'[i],side,mind:false}))}),seen=[];if(a.s.aloft)a.s.aloft.reach=400
  a.s.f.forEach((f,i)=>{f.x=[[-40,70,0],[60,70,0],[-44,70,3],[-44,70,-3]][i];f.charge=2e7;f.target=i===1?0:1});put?.(...a.s.f);const flow=[];for(let t=0;t<steps;t++){const u=play(a,t);a.step(u);for(const e of a.s.events)seen.push({t,...e});every?.(a,t);if(a.s.f[0].pour)flow.push(a.s.f[0].pour.watt??0)}return {a,seen,flow,got:n=>seen.filter(e=>e.type===n)}}
fight('a friend’s hand on your back puts their own light into your beam: more friends, more light, and never more than there was',()=>{
  const at=n=>{let most=0,sum=null,worst=0;const q=crew((a,t)=>[{move:N,power:t===T0?'beam':null,pouring:t>=T0},{move:N},...[1,2].map(k=>({move:N,act:k<=n&&t>=T0?'give':null,mate:0}))],T0+260,null,a=>{const s=a.s,all=s.f.reduce((m,f)=>m+f.charge+(f.pour?.held??0),0);if(sum!==null)worst=Math.max(worst,all-sum);sum=all;if(s.f[0].pour)most=Math.max(most,s.f[0].pour.watt)});return {most,worst,left:q.a.s.f.map(f=>f.charge),q}}
  const [none,one,two]=[0,1,2].map(at);assert.ok(one.most>none.most*1.3&&two.most>one.most*1.2,`${none.most} ${one.most} ${two.most}`);for(const r of [one,two])assert.ok(r.worst<4e5,'light out of nowhere: '+r.worst);assert.ok(one.left[2]<none.left[2]-2e6,'it is their own')
  assert.ok(two.most<=law.BARE+2*law.HANDS+1,'no faster than it leaves a hand')
})
fight('while it pours there is no guard and no dodge, and you walk slowly',()=>{
  let guarded=0,far=0,top=0;scene((a,t)=>[{move:[0,1,0],boost:true,guard:t>T0+60,power:t===T0?'beam':null,pouring:true},{move:N}],T0+140,(f,o)=>{o.x=[0,70,0]},{every:(a,t)=>{const f=a.s.f[0];if(f.pour&&t>T0+100){guarded+=f.guard>=0;far++;top=Math.max(top,len(f.v))}}});assert.ok(far>20,'it still pours');assert.equal(guarded,0);const free=scene(()=>[{move:[0,1,0],boost:true},{move:N}],150);assert.ok(top<len(free.f.v)*.5,`${top} of ${len(free.f.v)}`)
})
test('two swings that push on each other fall into step, sooner the more even they are, and never by themselves',()=>{
  const run=(a,b,t=5)=>{const q=law.swing();let when=null;for(let i=0;i<t*120;i++){law.learn(q,a,b,1/120);if(when===null&&law.joined(q))when=i/120}return when}
  const even=run(1.5,1.5),close=run(1.5,1.4);assert.ok(even>1.6&&even<3.2,String(even));assert.ok(close===null||close>=even);assert.equal(run(1.7,1,8),null,'one is far ahead');assert.equal(run(.5,.5),null,'nobody really pushes')
  assert.ok(law.counts(0)===1&&law.counts(1)<.35&&law.counts(.5)>law.counts(.9),'a lead counts less the closer they are')
})
fight('a long, even meeting ends in one blast, and never as a quiet light',()=>{
  const q=meet({wind:60,push:900},{wind:60,push:900}).q,b=q.got('clash-blast');assert.equal(q.got('seam-one').length,0);assert.equal(b.length,1);assert.ok(b[0].energy>3e7&&b[0].at.every(Number.isFinite));near(b[0].shock+b[0].light,b[0].energy,1)
})

test('the row of buttons knows that a beam began: into the hands, out of the body, or a tap',async()=>{
  const {press,observe}=await import('./see.watch.mjs'),f={x:[0,0,0],v:[0,0,0],charge:3e7,down:0,guard:-1}
  for(const move of ['beam','windup'])for(const [now,yes] of [[{wind:{age:0}},true],[{pour:{}},true],[{charge:2.3e7},true],[{},false]]){
    const got=observe(press([],{move,t:0,f}),{t:5,f:{...f,...now}}).done[0];assert.equal(got.came,yes,move+JSON.stringify(now));if(!yes)assert.equal(got.why,'Nothing came of it')}
})
