import test from 'node:test'
import assert from 'node:assert/strict'
import * as S from './share.mjs'
import * as A from './arena.mjs'
import {body,energyOf,velocity,C} from './clash.mjs'
import {materials} from './law.mjs'
import {BEAT} from './sound.mjs'
import {dice} from './build.mjs'
const {give,breathe,choose,bond,grow,fade,leave,answer,viewer,ask,gather,ripe,tight,use,pour,giveBack,tag,pair,doing,merge,split,pact,call,repay,steer,shake,mend,spill,pick,laws,says,FULL}=S
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e*Math.max(1,Math.abs(a),Math.abs(b)),`${a} and ${b}`)
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);Object.values(o).forEach(freeze)}return o}
const one=(id,o={})=>{const b=body({mass:o.mass??400,v:o.v??[0,0,0]});return freeze({id,x:[0,50,0],p:b.p,v:o.v??[0,0,0],mass:400,charge:2e7,note:220,...o})}
const both=(a,b,act)=>[choose(a,act,b),choose(b,act,a)]
// A bond grown the honest way: by gifts and time, never set by hand.
const grown=(a,b,want,note)=>{let t=bond(...both(one(a,{note}),one(b,{note}),'bond')).bond;for(let k=0;k<4e4&&t.r<want;k++)t=grow(fade(t,1),{act:'give',by:a,to:b,worth:1});assert.ok(t.r>=want);return t}
const kin=b=>energyOf({mass:b.mass,p:b.p})

test('the numbers here are the arena\'s own',()=>{assert.equal(S.FULL,A.FULL);assert.equal(S.TOUCH,A.REACH)})

// ---- the bond
test('how well two notes hold is the exact answer for two noisy clocks',()=>{
  const bessel=(n,x)=>{let t=1;for(let k=1;k<=n;k++)t*=x/2/k;let s=t;for(let k=1;k<90;k++)s+=t*=x*x/4/k/(k+n);return s}
  for(const k of [0,.1,.5,1,2,4,8,12])near(laws.lock(k,0),bessel(1,k)/bessel(0,k),1e-10)
  const r=dice(4),gauss=()=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(6.283185307*r())
  for(const [k,slip] of [[1.5,0],[3,1],[1,1.5]]){let d=0,x=0,y=0,n=0;const dt=.01
    for(let i=0;i<6e5;i++){d+=(slip-k*Math.sin(d))*dt+Math.sqrt(2*dt)*gauss();if(i>2000){x+=Math.cos(d);y+=Math.sin(d);n++}}
    near(Math.hypot(x,y)/n,laws.lock(k,slip),.03)}
})
test('a bond is between 0 and 1, rises with hold and is harder for notes that rub',()=>{
  let last=-1;for(let k=0;k<=12;k+=.25){const r=laws.lock(k,0);assert.ok(r>last&&r<1);last=r;assert.ok(k===0||laws.lock(k,1)<r)}
  near(laws.slip(220,440),0);near(laws.slip(220,330),0,1e-9);assert.ok(laws.slip(440,466.16)>.9);assert.ok(laws.slip(100,141.4)>.9)
  for(const [a,b] of [[220,311],[97,340],[50,5000]])near(laws.slip(a,b),laws.slip(b,a))
})
test('a bond needs two yeses, starts at nothing and either one can walk away alone',()=>{
  const a=one('Chai'),b=one('Mei')
  assert.equal(bond(a,b).ok,false);assert.equal(bond(choose(a,'bond',b),b).ok,false);assert.equal(bond(a,choose(b,'bond',a)).ok,false)
  assert.equal(bond(choose(a,'bond',b),choose(b,'bond',one('Ra'))).ok,false)
  const t=bond(...both(a,b,'bond')).bond;assert.equal(t.r,0)
  assert.equal(leave(t,a),null);assert.equal(leave(t,b),null);assert.throws(()=>leave(t,one('Ra')));assert.throws(()=>grow(t,{by:'Chai',to:'Ra',worth:.1}));assert.throws(()=>grow(t,{by:'Chai',to:'Chai',worth:.1}))
  assert.equal(bond(...both(a,{...b,shut:true},'bond')).ok,false)
})
test('work sets how strongly two pull into step, and only as far as the other matched it',()=>{
  const a=one('Chai'),b=one('Mei'),t=bond(...both(a,b,'bond')).bond;assert.equal(S.pull(t),0)
  const alone=S.match(t,{by:'Chai',joules:4e7});assert.equal(S.pull(alone),0,'one side alone makes no pull');assert.equal(S.pull(t),0);assert.ok(Object.isFrozen(alone)&&Object.isFrozen(alone.work))
  const met=S.match(alone,{by:'Mei',joules:1e7});assert.equal(S.pull(met),.5);assert.equal(S.pull(alone),0,'the one it came from is as it was');assert.equal(S.pull(S.match(met,{by:'Mei',joules:3e7})),.8)
  assert.equal(met.r,t.r,'work is not what makes a gift arrive whole');assert.equal(S.pull(grow(t,{by:'Chai',to:'Mei',worth:1})),0,'a deed is not work')
  assert.equal(S.pull(S.match(S.match(t,{by:'Chai',joules:4e7,kept:4e7}),{by:'Mei',joules:4e7,kept:4e7})),0,'energy somebody still holds is not work')
  assert.throws(()=>S.match(t,{by:'Ra',joules:1}),RangeError);for(const joules of [NaN,-1,Infinity])assert.throws(()=>S.match(t,{by:'Chai',joules}),RangeError);assert.equal(S.match(null,{by:'Chai',joules:1}),null)
})
test('whoever leaves ends the pull at once, and beginning again begins at nothing',()=>{
  const a=one('Chai'),b=one('Mei'),t=['Chai','Mei'].reduce((t,by)=>S.match(t,{by,joules:4e8}),bond(...both(a,b,'bond')).bond);assert.ok(S.pull(t)>.97)
  for(const who of [a,b])assert.equal(S.pull(leave(t,who)),0);assert.equal(S.pull(bond(...both(a,b,'bond')).bond),0)
})
test('what two have matched fades at the pace the rest of the bond does',()=>{
  const t=['Chai','Mei'].reduce((t,by)=>S.match(t,{by,joules:4e7}),bond(...both(one('Chai'),one('Mei'),'bond')).bond);let last=S.pull(t)
  for(const s of [1,60,900,9000]){const now=S.pull(fade(t,s));assert.ok(now<last,`${s} s ${now}`);last=now}
  near(fade(t,S.FADE??900).work.shared,4e7/Math.E,1e-9);assert.ok(S.pull(fade(t,5))>.79,'five seconds take next to nothing')
})
test('a bond has no top and no bottom: swap the two and nothing changes',()=>{
  const a=one('Chai',{note:196}),b=one('Mei',{note:277}),t=bond(...both(a,b,'bond')).bond,u=bond(...both(b,a,'bond')).bond
  assert.deepEqual(t,u);assert.deepEqual(grow(t,{by:'Chai',to:'Mei',worth:.1}),grow(u,{by:'Mei',to:'Chai',worth:.1}))
  for(const k of Object.keys(t))assert.ok(!/rank|level|score|lead|own/i.test(k),k)
})
test('a bond is slow to grow however hard you farm it, and slow to fade',()=>{
  let t=bond(...both(one('a'),one('b'),'bond')).bond
  for(let i=0;i<120*30;i++)t=grow(fade(t,1/120),{by:'a',to:'b',worth:1})
  assert.ok(t.hold<=.25+.04*30+1e-9);assert.ok(t.r>.4&&t.r<.65,`${t.r}`)
  const strong=grown('a','b',.8),minute=fade(strong,60),hour=fade(strong,3600)
  assert.ok(minute.r>strong.r*.95);assert.ok(hour.r<.1);assert.ok(grown('a','b',.95).r<1)
})
test('answering on the beat grows it, off the beat hardly does, and you cannot answer yourself',()=>{
  const on=answer({by:'a',at:1},{by:'b',at:1+BEAT}),off=answer({by:'a',at:1},{by:'b',at:1+BEAT*1.5}),late=answer({by:'a',at:1},{by:'b',at:1+BEAT*1.1})
  assert.ok(on.worth>.09);assert.equal(off,null);assert.ok(late.worth<on.worth&&late.worth>0)
  assert.equal(answer({by:'a',at:1},{by:'a',at:1+BEAT}),null);assert.equal(answer({by:'a',at:1},{by:'b',at:1+BEAT*9}),null);assert.equal(answer({by:'a',at:1},{by:'b',at:1.01}),null);assert.equal(answer({by:'a',at:2},{by:'b',at:1}),null)
})

// ---- lend me your light
test('a gift leaves the giver with less, and every joule is found again',()=>{
  const r=dice(9),ties=[null,grown('a','b',.3),grown('a','b',.6),grown('a','b',.9)]
  for(let i=0;i<2000;i++){
    const a=choose(one('a',{charge:r()*FULL}),'give',one('b')),b=one('b',{charge:r()*FULL}),g=give(a,b,r()*2e7,ties[i%4])
    near(g.from.charge+g.to.charge+g.back,a.charge+b.charge,1e-12);near(g.sent,g.arrived+g.back,1e-12)
    assert.ok(g.back>=0&&g.from.charge>=0&&g.to.charge<=FULL);if(g.ok)assert.ok(g.from.charge<a.charge&&g.to.charge>b.charge)
  }
})
test('less is lost on the way as the bond holds better: half between strangers, almost none between close friends',()=>{
  const a=choose(one('a'),'give',one('b')),b=one('b',{charge:0});let last=1
  for(const t of [null,grown('a','b',.3),grown('a','b',.6),grown('a','b',.9)]){const g=give(a,b,1e6,t),lost=g.back/g.sent;assert.ok(lost<last);last=lost;if(!t)near(lost,.5)}
  assert.ok(last<.1);near(laws.arrive(0),.5);near(laws.arrive(.5),.625);near(laws.arrive(1),1)
})
test('ten friends at once cannot pour faster than one body can take in',()=>{
  let to=one('b',{charge:0,cap:1e9}),took=0;const seconds=2,start=S.INTAKE/4
  for(let i=0;i<120*seconds;i++){to=breathe(to,1/120);for(let k=0;k<10;k++){const g=give(choose(one('f'+k),'give',to),to,1e7);to=g.to;took+=g.arrived}}
  assert.ok(took<=start+S.INTAKE*seconds+1);assert.ok(took>S.INTAKE*seconds*.98);near(to.charge,took)
  assert.equal(breathe(one('a'),60).sip,start);const m=merge(...both(one('a'),one('b'),'merge')).body;assert.equal(breathe(m,60).sip,2*start);assert.equal(breathe({...m,sip:undefined},0).sip,2*start)
})
test('nobody gives by accident and nobody is made to take',()=>{
  const a=one('a'),b=one('b'),same=g=>{assert.equal(g.ok,false);assert.equal(g.from.charge,2e7);assert.equal(g.to.charge,2e7);assert.ok(g.why.length>5)}
  same(give(a,b,1e6));same(give(choose(a,'give',one('c')),b,1e6));same(give(choose(a,'tag',b),b,1e6));same(give(choose(a,'give',b),{...b,shut:true},1e6))
  same(give(choose(a,'give',b),{...b,x:[500,0,0]},1e6));assert.equal(give(choose(a,'give',a),a,1e6).ok,false)
  // A yes belongs to the one who said it.
  same(give({...a,will:choose(b,'give',b).will},b,1e6))
  assert.throws(()=>give(choose(a,'give',b),b,1e6,grown('a','c',.3)))
})
test('passing the same light back and forth makes no light',()=>{
  let a=one('a',{charge:1e7}),b=one('b',{charge:1e7}),t=grown('a','b',.9),gone=0
  for(let i=0;i<4000;i++){a=breathe(a,.1);b=breathe(b,.1);const g=i%2?give(choose(a,'give',b),b,2e6,t):give(choose(b,'give',a),a,2e6,t);gone+=g.back;[a,b]=i%2?[g.from,g.to]:[g.to,g.from]}
  assert.ok(a.charge+b.charge<2e7);near(a.charge+b.charge+gone,2e7,1e-9)
})

// ---- the shared light
const crowd=(n,to,phase=()=>0)=>Array.from({length:n},(_,k)=>({from:choose(viewer('viewer'+k).body,'give',to),joules:1e9,at:10+BEAT*(16+phase(k))}))
test('three thousand small lights become one, and no one light counts for more than another',()=>{
  const holder=choose(one('Aster'),'ask'),{light}=ask(holder,10);assert.equal(ask(one('Aster'),10).ok,false)
  const g=gather(light,crowd(3000,holder),30);assert.equal(g.light.shares.length,3000)
  for(const s of g.light.shares)near(s.joules,S.SMALL/4)
  near(ripe(g.light,99),3000*S.SMALL/4);near(g.givers.reduce((n,v)=>n+v.charge,0)+ripe(g.light,99),3000*S.SMALL,1e-12)
  assert.equal(light.shares.length,0)
  const again=gather(g.light,g.givers.slice(0,9).map(from=>({from,joules:5e4})),31);assert.equal(again.took,0);assert.equal(again.refused,9)
})
test('the same giver twice in one breath cannot spend the same light twice',()=>{
  const holder=choose(one('Aster'),'ask'),{light}=ask(holder,0),f=choose(one('Oro',{charge:6e6}),'give',holder)
  const g=gather(light,[{from:f,joules:4e6},{from:f,joules:4e6},{from:f,joules:4e6}],1);near(ripe(g.light,9),6e6);assert.equal(g.givers.length,1);near(g.givers[0].charge,0)
})
test('light takes time to arrive, so a far friend\'s gift lands later',()=>{
  const holder=choose(one('Aster'),'ask'),{light}=ask(holder,0),near_=choose(one('n',{x:[12,50,0]}),'give',holder),far=choose(one('f',{x:[240,50,0]}),'give',holder)
  const g=gather(light,[{from:near_,joules:1e6},{from:far,joules:1e6}],1).light
  near(ripe(g,1),0);near(ripe(g,1+13/C),1e6);near(ripe(g,1+241/C),2e6)
  assert.equal(use(g,holder,1e6,1).ok,false)
})
test('a crowd that gives on the beat makes a tighter light than one that does not',()=>{
  const holder=choose(one('Aster'),'ask'),{light}=ask(holder,0),r=dice(3)
  const on=gather(light,crowd(800,holder,()=>(r()-.5)*.15),30).light,off=gather(light,crowd(800,holder,()=>r()),30).light
  assert.ok(tight(on,40)>.93);assert.ok(tight(off,40)<.12)
  const x=use(on,holder,1e6,40),y=use(off,holder,1e6,40);near(x.joules+x.back,1e6);assert.ok(x.joules>y.joules*1.8)
})
test('a friend is in step even when the hand is late',()=>{
  const holder=choose(one('a'),'ask'),{light}=ask(holder,0),late=k=>({from:choose(one(k),'give',holder),joules:1e6,at:BEAT*.45}),beat=k=>({from:choose(one(k),'give',holder),joules:1e6,at:0})
  const stranger=gather(light,[beat('c'),late('b')],1).light,friend=gather(light,[beat('c'),{...late('b'),bond:grown('a','b',.9)}],1).light
  assert.ok(tight(friend,9)>.95);assert.ok(tight(stranger,9)<.3)
})
test('what is not used goes home to each giver, to the joule',()=>{
  const holder=choose(one('Aster'),'ask'),{light}=ask(holder,0),r=dice(8)
  const start=Array.from({length:500},(_,k)=>choose(one('f'+k,{charge:1e6+r()*2e6}),'give',holder)),g=gather(light,start.map(from=>({from,joules:3e5*r()})),1)
  const all=giveBack(g.light,g.givers);assert.equal(all.light.shares.length,0);assert.equal(all.back,0);all.givers.forEach((v,k)=>near(v.charge,start[k].charge,1e-12))
  const half=use(g.light,holder,ripe(g.light,9)/2,9),home=giveBack(half.light,g.givers);home.givers.forEach((v,k)=>near(start[k].charge-v.charge,(start[k].charge-g.givers[k].charge)/2,1e-9))
  // Anyone can take back their own share at any time, and only their own.
  const mine=giveBack(g.light,[g.givers[7]]);assert.equal(mine.light.shares.length,499);near(mine.givers[0].charge,start[7].charge,1e-12)
  assert.equal(giveBack(g.light,[one('nobody')]).light.shares.length,500)
  // Someone who filled up again in the meantime gets what fits. The rest goes home to the Super Atom.
  const full=giveBack(g.light,[{...g.givers[7],charge:FULL}]);assert.equal(full.givers[0].charge,FULL);near(full.back,start[7].charge-g.givers[7].charge)
})
test('only the one who asked can lift the shared light, and a light has a top',()=>{
  const holder=choose(one('Aster'),'ask'),{light}=ask(holder,0),g=gather(light,Array.from({length:60},(_,k)=>({from:choose(one('f'+k,{charge:FULL}),'give',holder),joules:1e7})),1)
  near(ripe(g.light,9),S.MOST);assert.ok(g.refused>0)
  assert.equal(use(g.light,one('Oro'),1e6,9).ok,false);const u=use(g.light,holder,1e12,9);near(u.joules+u.back,S.MOST);assert.equal(u.light.shares.length,0);assert.ok(u.by.length>=16)
})
test('drinking from the shared light is held to the same pace as any gift',()=>{
  const holder=choose(one('Aster',{charge:0}),'ask'),{light}=ask(holder,0),g=gather(light,Array.from({length:9},(_,k)=>({from:choose(one('f'+k),'give',holder),joules:5e6})),1).light
  const p=pour(g,holder,9),q=pour(p.light,p.holder,9);assert.ok(p.holder.charge<=S.INTAKE/4+1e-6&&p.holder.charge>0);assert.equal(q.ok,false)
  near(p.holder.charge+p.back+ripe(p.light,9),ripe(g,9))
})

// ---- tag
test('two swap places, each keeps their own momentum, and both pay',()=>{
  const a=one('a',{x:[0,40,0],v:[210,5,0]}),b=one('b',{x:[60,70,10],v:[0,-30,4]}),r=tag(...both(a,b,'tag'))
  assert.deepEqual(r.a.x,b.x);assert.deepEqual(r.b.x,a.x);assert.deepEqual(r.a.p,a.p);assert.deepEqual(r.b.p,b.p)
  near(r.a.charge+r.b.charge+r.back,4e7);assert.ok(r.a.charge<2e7&&r.b.charge<2e7);assert.ok(r.late>0)
  const friend=tag(...both(a,b,'tag'),grown('a','b',.9));assert.ok(friend.back<r.back*.6)
  assert.ok(r.back<A.price.step)
})
test('a tag needs both, and light to pay with; the friend who has more can cover',()=>{
  const a=one('a'),b=one('b',{x:[60,50,0]});assert.equal(tag(choose(a,'tag',b),b).ok,false);assert.equal(tag(a,choose(b,'tag',a)).ok,false)
  assert.equal(tag(...both({...a,charge:0},{...b,charge:10},'tag')).ok,false)
  const c=tag(...both({...a,charge:0},b,'tag'));assert.ok(c.ok);assert.equal(c.a.charge,0);near(c.b.charge+c.back,2e7)
})
test('lifting the heavier one is paid for too',()=>{
  const G=9.8*1.7,a=one('a',{mass:900,x:[0,10,0]}),b=one('b',{mass:100,x:[0,110,0]}),up=tag(...both(a,b,'tag')),high=m=>m.mass*G*m.x[1]
  near(a.charge+b.charge+high(a)+high(b),up.a.charge+up.b.charge+high(up.a)+high(up.b)+up.back)
  const down=tag(...both(up.a,up.b,'tag'));near(up.a.charge+up.b.charge+high(up.a)+high(up.b),down.a.charge+down.b.charge+high(down.a)+high(down.b)+down.back)
})

// ---- pair moves
const light_=(by,way,o={})=>({by,at:[0,0,0],way,joules:1e7,reach:300,since:1,until:2,...o})
const P=a=>{const l=Math.hypot(...a.way);return a.way.map(v=>l?v/l*Math.sqrt((a.joules/C)**2+2*(a.kilos??0)*a.joules):0)}
test('a pair move keeps the momentum and the energy of the two moves it came from',()=>{
  const r=dice(21),t=grown('a','b',.8);let found=0
  for(let i=0;i<3000;i++){
    const mk=by=>({by,at:[r()*9,r()*9,r()*9],way:r()<.1?[0,0,0]:[r()-.5,r()-.5,r()-.5],joules:r()*2e7,kilos:r()<.5?0:r()*3000,reach:r()*50,since:r(),until:1+r(),kelvin:r()*2000,hz:100+r()*400,pull:r()})
    const a=mk('a'),b=mk('b'),m=pair(a,b,t);if(!m)continue;found++
    const [x,y]=m.left,p0=P(a).map((v,k)=>v+P(b)[k]),p1=P(x).map((v,k)=>v+P(y)[k]+m.p[k])
    for(let k=0;k<3;k++)near(p0[k],p1[k],1e-8)
    near(m.joules+m.loose+x.joules+y.joules,a.joules+b.joules,1e-9);near(m.kilos+(x.kilos??0)+(y.kilos??0),(a.kilos??0)+(b.kilos??0),1e-9)
    assert.ok(m.loose>=0&&m.drive>=0&&m.drive<=1);for(const v of [...m.at,...m.way,...m.spin,m.beat])assert.ok(Number.isFinite(v))
  }
  assert.ok(found>1500)
})
test('two lights side by side drive on; head to head they burst; between, a little of each',()=>{
  const t=grown('a','b',.8);let last=2
  for(let k=0;k<=12;k++){const q=k/12*Math.PI,m=pair(light_('a',[1,0,0]),light_('b',[Math.cos(q),Math.sin(q),0]),t);assert.ok(m.drive<last);last=m.drive;if(!k)near(m.drive,1);if(k===12)near(m.drive,0,1e-6)}
})
test('a pair move is read from what they do, so a name changes nothing',()=>{
  const t=grown('a','b',.8),a=light_('a',[1,0,0]),b={...light_('b',[0,0,0]),pull:1,kilos:40,kelvin:900},m=pair(a,b,t),n=pair({...a,name:'comet',kind:'beam'},{...b,name:'moon',kind:'well'},t)
  const bare=({left,...o})=>o;assert.deepEqual(bare(m),bare(n));assert.ok(m.kelvin>290&&m.pull>0)
  const swap=pair(b,a,t);near(swap.joules,m.joules);near(swap.loose,m.loose);assert.deepEqual([...swap.by].sort(),['a','b'])
  // Passing each other an arm apart turns the push into a whirl.
  const w=pair({...light_('a',[1,0,0]),reach:0,at:[0,2,0]},{...light_('b',[-1,0,0]),reach:0},t);assert.ok(Math.abs(w.spin[2])>1000);near(w.drive,0,1e-6)
})
test('no pair without the same moment, the same place and a bond, and a closer bond joins more',()=>{
  const a=light_('a',[1,0,0]),b=light_('b',[1,0,0]),t=grown('a','b',.8)
  assert.equal(pair(a,b,null),null);assert.equal(pair(a,{...b,since:3,until:4},t),null);assert.equal(pair(a,{...b,at:[0,90,0]},t),null);assert.equal(pair(a,{...b,by:'a'},t),null)
  let last=0;for(const r of [.2,.5,.9]){const m=pair(a,b,grown('a','b',r));assert.ok(m.share>last);last=m.share;near(m.share,m.r**2)}
  assert.ok(pair(a,{...b,since:1.7,until:2.7},t).share<pair(a,b,t).share)
})
test('it reads real moves out of the real arena',()=>{
  const w=A.arena({seed:2,minds:[false,false]});for(let i=0;i<30;i++)w.step()
  for(const f of w.s.f){f.charge=FULL;f.x=[f.i?50:-50,150,0]} // far enough apart that the well opens in the path of the beam
  w.step([{move:[0,0,0],power:'beam'},{move:[0,0,0],power:'well'}]);const [a]=doing(w.s.f[0],w.s),[b]=doing(w.s.f[1],w.s);assert.ok(a.joules>1e7&&b.pull>0)
  let t=bond(...both({...w.s.f[0]},{...w.s.f[1]},'bond')).bond;for(let i=0;i<200;i++)t=grow(fade(t,1),{by:0,to:1,worth:1})
  const m=pair(a,b,t);assert.ok(m.loose>0&&m.joules>0);near(m.joules+m.loose+m.left[0].joules+m.left[1].joules,a.joules+b.joules)
  const z=A.arena({seed:2,minds:[false,false]});z.step([{stroke:[[0,0,0],[1,0,.1]]},null]);let live=[];for(let i=0;i<90&&!live.length;i++){z.step();live=doing(z.s.f[0],z.s)}
  assert.equal(live.length,1);assert.ok(live[0].kilos===400&&live[0].joules>1e5&&live[0].until>live[0].since)
})

test('the arena\'s own fighters can give, swap and fight on',()=>{
  const w=A.arena({seed:5,minds:[true,true]}),[f,o]=w.s.f;f.charge=o.charge=1e7;let gifts=0,swaps=0
  for(let i=0;i<900;i++){
    for(const q of [f,o])Object.assign(q,breathe(q,1/120))
    if(i%3===0){const before=f.charge+o.charge,g=give(choose(f,'give',o),o,2e5);Object.assign(f,g.from);Object.assign(o,g.to);gifts+=g.ok;near(f.charge+o.charge+g.back,before)}
    if(i%300===150){const g=tag(choose(f,'tag',o),choose(o,'tag',f));Object.assign(f,g.a);Object.assign(o,g.b);swaps+=g.ok}
    w.step();for(const q of [f,o])assert.ok([...q.x,...q.p,q.charge].every(Number.isFinite)&&q.charge>=0&&q.charge<=FULL)
  }
  assert.ok(gifts>20&&swaps>0,`${gifts} gifts, ${swaps} swaps`)
})

// ---- two become one, and two again
const plain=b=>{const {will,...o}=b;return o}
test('when both choose, two become one; when either chooses, they are two again, exactly',()=>{
  const r=dice(5)
  for(let i=0;i<400;i++){
    const a=one('Chai',{mass:100+r()*900,note:196,charge:r()*FULL,x:[r()*2,50+r()*2,r()*2],v:[r()*500-250,r()*90,r()*400]}),b=one('Mei',{mass:100+r()*900,note:293.66,charge:r()*FULL,v:[r()*500-250,r()*90,-r()*400]})
    const m=merge(...both(a,b,'merge')).body;assert.equal(m.mass,a.mass+b.mass);near(m.charge,a.charge+b.charge,1e-12);for(let k=0;k<3;k++)near(m.p[k],a.p[k]+b.p[k],1e-12)
    assert.deepEqual(m.notes,[196,293.66]);assert.ok(m.stir>=0);near(kin(m)+m.stir,kin(a)+kin(b),1e-9)
    const two=split(m,r()<.5?'Chai':b);assert.deepEqual(plain(two.a),{...plain(a),sip:two.a.sip});assert.deepEqual(plain(two.b),{...plain(b),sip:two.b.sip});assert.ok(!two.a.will)
  }
})
test('one body is never made without two yeses, close enough to touch, and with no hand on either',()=>{
  const a=one('a'),b=one('b');assert.equal(merge(a,b).ok,false);assert.equal(merge(choose(a,'merge',b),b).ok,false);assert.equal(merge(a,choose(b,'merge',a)).ok,false)
  assert.equal(merge(...both(a,{...b,x:[40,50,0]},'merge')).ok,false);assert.equal(merge(...both(a,{...b,under:'Oro'},'merge')).ok,false)
  const m=merge(...both(a,b,'merge')).body;assert.throws(()=>split(m,'Ra'));assert.throws(()=>split(a,'a'))
})
test('whatever happened while they were one is shared out, and nothing is lost in the parting',()=>{
  const r=dice(6)
  for(let i=0;i<600;i++){
    const a=one('a',{mass:100+r()*900,charge:r()*FULL,x:[1,50,0],v:[r()*300,0,r()*300]}),b=one('b',{mass:100+r()*900,charge:r()*FULL,v:[-r()*300,0,r()*100]}),m=merge(...both(a,b,'merge')).body
    const p=m.p.map(v=>v+(r()-.5)*4e5),n={...m,p,v:velocity({mass:m.mass,p}),x:[90,20,-7],charge:r()*2*FULL},{a:c,b:d}=split(n,'a')
    near(c.charge+d.charge,n.charge,1e-12);assert.ok(c.charge>=0&&d.charge>=0&&c.charge<=FULL*(1+1e-12)&&d.charge<=FULL*(1+1e-12))
    for(let k=0;k<3;k++){near(c.p[k]+d.p[k],n.p[k],1e-9);near((c.x[k]*c.mass+d.x[k]*d.mass)/n.mass,n.x[k],1e-9);near(c.v[k],velocity(c)[k])}
    near(kin(c)+kin(d),kin(n)+n.stir,1e-9)
    if(n.charge<m.charge)near(c.charge*b.charge,d.charge*a.charge,1e-9) // both have less in the same part
  }
})
test('joining and parting is no way to drink faster',()=>{
  let a=one('a',{charge:0}),b=one('b',{charge:0}),took=0
  for(let i=0;i<50;i++){const m=merge(...both(a,b,'merge')).body,g=give(choose(one('c'),'give',m),m,2e7);took+=g.arrived;({a,b}=split(g.to,'a'))}
  assert.ok(took<=2*S.INTAKE/4+1)
})
test('three can be one, the notes stay apart inside, and a joined body gives only if everyone in it agrees',()=>{
  const [a,b,c]=[one('Chai',{note:146.83}),one('Mei',{note:220}),one('Ra',{note:293.66})],ab=merge(...both(a,b,'merge')).body
  const said=choose(choose(ab,'merge',c,'Chai'),'merge',c,'Mei'),all=merge(said,choose(c,'merge',ab)).body;assert.deepEqual(all.notes,[146.83,220,293.66]);assert.equal(all.mass,1200)
  assert.equal(merge(choose(ab,'merge',c,'Chai'),choose(c,'merge',ab)).ok,false)
  const f=one('f',{charge:0}),half=choose(ab,'give',f,'Chai');assert.equal(give(half,f,1e6).ok,false);assert.equal(give(choose(half,'give',f,'Mei'),f,1e6).ok,true)
  const two=split(all,'Ra'),three=split(two.a,'Mei');near(three.a.charge+three.b.charge+two.b.charge,6e7);assert.deepEqual(plain(two.b),{...plain(c),sip:two.b.sip})
})

// ---- the Wizard's loan
const lord=(o={})=>one('Wizard',{charge:3e8,cap:4e8,...o}),loan=(joules=FULL,o={})=>pact(...both(lord(),one('Oro',{charge:1e7,...o}),'pact'),joules)
test('a pact is at once and large, moves light and makes none',()=>{
  const r=loan();assert.equal(r.borrower.charge,1e7+FULL);assert.equal(r.lender.charge,3e8-FULL);assert.equal(r.pact.owed,FULL);assert.ok(r.borrower.charge<=r.borrower.cap);assert.ok(r.borrower.charge>FULL)
  assert.ok(FULL>S.INTAKE,'more than a friend could pass in a second')
  assert.equal(pact(lord(),one('Oro'),1e6).ok,false);assert.equal(pact(choose(lord(),'pact',one('Oro')),one('Oro'),1e6).ok,false);assert.equal(pact(lord(),choose(one('Oro'),'pact',lord()),1e6).ok,false)
  assert.equal(pact(...both(lord({id:'Other'}),r.borrower,'pact'),1e6).ok,false,'one hand at a time')
})
test('he can call it back at once, never more than he lent, and only he can',()=>{
  const r=loan(),L=choose(r.lender,'call',r.borrower),part=call(r.pact,L,r.borrower,1e7);assert.equal(part.pact.owed,3e7);near(part.lender.charge+part.borrower.charge,3.1e8)
  const all=call(r.pact,L,r.borrower);assert.equal(all.pact,null);assert.equal(all.borrower.charge,1e7);assert.equal(all.borrower.cap,FULL);assert.ok(!all.borrower.under);assert.equal(all.lender.charge,3e8)
  assert.equal(call(r.pact,r.lender,r.borrower).ok,false);assert.throws(()=>call(r.pact,choose(one('Mei'),'call',r.borrower),r.borrower))
  const spent={...r.borrower,charge:4e6},dry=call(r.pact,L,spent);assert.equal(dry.borrower.charge,0);assert.equal(dry.pact.owed,FULL-4e6)
})
test('his hand is never the whole of you, and friends or paying it down loosen it',()=>{
  const r=loan(),own=[1,0,0],his=[-1,0,0],a=steer(r.pact,own,his,[]);assert.ok(a.grip>.5&&a.grip<1);near(a.move[0],1-2*a.grip)
  const friend=grown('Mei','Oro',.6),b=steer(r.pact,own,his,[friend]);assert.ok(b.grip<a.grip);assert.equal(steer(r.pact,own,his,[friend,friend]).grip,b.grip,'one friend counts once')
  assert.equal(steer(r.pact,own,his,[grown('Oro','Wizard',.6)]).grip,a.grip,'his own friendship does not loosen it');assert.equal(steer(r.pact,own,his,[grown('Mei','Ra',.6)]).grip,a.grip)
  const p=repay(r.pact,choose(r.borrower,'repay',r.lender),r.lender,3e7);assert.ok(steer(p.pact,own,his,[]).grip<a.grip);assert.deepEqual(steer(null,own,his,[]),{move:own,grip:0})
  assert.ok(Math.hypot(...steer(r.pact,[0,1,0],[0,0,1],[]).move)<=1)
})
test('paying it all back ends it, with nothing added on top',()=>{
  const r=loan(1e7),p=repay(r.pact,choose(r.borrower,'repay',r.lender),r.lender,1e12);assert.equal(p.pact,null);assert.equal(p.borrower.charge,1e7);assert.equal(p.lender.charge,3e8);assert.equal(p.borrower.cap,FULL)
  assert.equal(repay(r.pact,r.borrower,r.lender,1e6).ok,false)
})
test('friends who hold you harder than he does can break it, and what is left of the loan goes home',()=>{
  const r=loan(),B=choose(r.borrower,'shake',r.lender),weak=[grown('Mei','Oro',.5)],strong=[grown('Mei','Oro',.8),grown('Oro','Ra',.8)]
  assert.equal(shake(r.pact,r.lender,B,[]).ok,false);assert.equal(shake(r.pact,r.lender,B,weak).ok,false);assert.equal(shake(r.pact,r.lender,B,[...weak,...weak,...weak,...weak,...weak]).ok,false)
  assert.equal(shake(r.pact,r.lender,r.borrower,strong).ok,false,'it is the borrower\'s choice')
  const f=shake(r.pact,r.lender,B,strong);assert.ok(f.ok);assert.equal(f.pact,null);assert.equal(f.borrower.charge,1e7);assert.equal(f.lender.charge,3e8)
  const spent=shake(r.pact,r.lender,{...B,charge:3e6},strong);assert.equal(spent.borrower.charge,0);assert.equal(spent.lender.charge,3e8-FULL+3e6);assert.equal(spent.borrower.cap,FULL)
  // Some paid back and some friendship do together what neither did alone.
  const paid=repay(r.pact,choose(r.borrower,'repay',r.lender),r.lender,3.2e7);assert.equal(shake(paid.pact,paid.lender,choose(paid.borrower,'shake',paid.lender),[]).ok,false);assert.equal(shake(paid.pact,paid.lender,choose(paid.borrower,'shake',paid.lender),weak).ok,true)
})
test('nobody is their own friend: a tie from you to yourself never helps you shake a lender off',()=>{
  const r=loan(),B=choose(r.borrower,'shake',r.lender),me=r.pact.borrower,strong=grown('Mei','Oro',.8)
  const self={...strong,pair:[me,me],hold:5,slip:0};assert.equal(shake(r.pact,r.lender,B,[self]).ok,false,'a self-bond broke the pact')
  const back={...strong,pair:[...strong.pair].reverse()};assert.equal(shake(r.pact,r.lender,B,[strong]).ok,false);assert.equal(shake(r.pact,r.lender,B,[strong,back]).ok,false,'one friend counted twice')
  assert.equal(steer(r.pact,[1,0,0],[0,0,1],[self]).grip,steer(r.pact,[1,0,0],[0,0,1],[]).grip)
})

// ---- mending
const G=9.8*1.7,stone=(o={})=>freeze({x:[14,2,3],v:[0,0,0],kilos:216,home:[-4,31,5],mat:materials.stone.id,cell:2,...o})
const world=(who,q)=>who.charge+kin(who)+(q?energyOf(body({mass:q.kilos,v:q.v}))+q.kilos*G*q.x[1]:0)
test('a piece is carried back to where it came from, and the ledger closes at every step',()=>{
  let who=choose(one('Mei',{x:[0,20,0]}),'mend'),q=stone(),back=0,steps=0,done=null,moved=null;const start=world(who,q)
  while(!done&&steps<1200){const r=mend(who,q,1/120);assert.ok(r.ok,r.why);steps++;who=r.who;back+=r.back;if(r.set)done=r;else{const push=(w,z)=>w.p.map((v,k)=>v+body({mass:216,v:z.v}).p[k]);if(steps>1)push(who,r.piece).forEach((v,k)=>near(v,moved[k],1e-9));moved=push(who,r.piece);q=r.piece;near(world(who,q)+back,start,1e-9);assert.ok(Math.hypot(...q.v)<60)}}
  assert.ok(done&&steps<600,`${steps}`);assert.equal(done.piece,null);assert.deepEqual(done.set.at,[-4,31,5])
  assert.ok(done.healed>0);near(world(who,null)+216*G*31+back-done.healed,start,1e-9);assert.ok(who.charge<2e7)
})
test('mending gives back no more than breaking cost, and a piece heals once',()=>{
  for(const m of Object.values(materials)){const r=mend(choose(one('a'),'mend'),stone({x:[0,50,0],home:[0,50,.1],mat:m.id}),1/120);assert.ok(r.set);const broke=6*4*m.toughness;assert.ok(r.healed>0&&r.healed<=broke*.35+1e-9);assert.ok(r.back>=r.healed);assert.equal(r.piece,null)}
  assert.throws(()=>mend(choose(one('a'),'mend'),null,1/120))
})
test('mending another\'s armour brings the two closer, and so does carrying one piece together',()=>{
  const chip=stone({x:[0,50,0],home:[0,50,.1],cell:.19,kilos:3,of:'Oro'}),a=choose(one('Aster'),'mend'),o=one('Oro'),r=mend(a,chip,1/120,o)
  assert.deepEqual(r.deeds.map(d=>[d.by,d.to]),[['Aster','Oro']]);const t=bond(...both(one('Aster'),o,'bond')).bond;assert.ok(grow(t,r.deeds[0]).r>t.r)
  assert.equal(mend(a,chip,1/120).ok,false,'ask whose it is');assert.equal(mend(a,chip,1/120,{...o,shut:true}).ok,false)
  assert.equal(mend(choose(o,'mend'),chip,1/120).deeds.length,0,'your own repair is no bond')
  const far=stone({x:[3,50,0],home:[0,50,0]});let q=far,end=null,k=0;const hands=['Chai','Mei'].map(n=>choose(one(n),'mend'));while(!end&&k<900){const s=mend(hands[k++%2],q,1/120);q=s.piece;if(s.set)end=s}
  assert.deepEqual(end.deeds.map(d=>[d.by,d.to].sort()),[['Chai','Mei']])
})
test('carrying needs a choice, a near hand and light enough to lift',()=>{
  const a=one('a',{x:[0,20,0]});assert.equal(mend(a,stone(),1/120).ok,false);assert.equal(mend(choose({...a,x:[300,20,0]},'mend'),stone(),1/120).ok,false)
  const q=stone(),poor=mend(choose({...a,charge:0},'mend'),q,1/120);assert.equal(poor.ok,false);assert.equal(poor.piece,q)
})

// ---- a knock
test('a knock spills light into the world, not into the hand that struck',()=>{
  const a=one('a'),r=spill(a,5e6);near(r.body.charge+r.mote.joules,2e7);assert.ok(r.mote.joules>0&&r.mote.joules<2e7*.2);assert.equal(r.mote.of,'a');assert.equal(spill(one('a',{charge:0}),5e6).mote,null)
  assert.ok(spill(a,1e12).mote.joules<=4e6+1e-6);const k=pick(one('c',{x:[1,50,0]}),r.mote);near(k.body.charge+(k.mote?.joules??0),2e7+r.mote.joules);assert.equal(pick(one('c',{x:[90,50,0]}),r.mote).ok,false)
})

// ---- the whole ledger
test('twenty thousand mixed deeds: every joule is on a body, in a light, or home',()=>{
  const r=dice(77),names=['a','b','c','d','Wizard','e'],bodies=Object.fromEntries(names.map(n=>[n,one(n,{charge:n==='Wizard'?2e8:r()*FULL,cap:n==='Wizard'?4e8:FULL,x:[r()*4,50,r()*4],p:[0,0,0]})]))
  const bonds=new Map(),pacts=new Map();let light=null,home=0,motes=[];const key=(a,b)=>[a,b].sort().join(),sum=()=>Object.values(bodies).reduce((n,b)=>n+b.charge,0)+(light?ripe(light,1e9):0)+motes.reduce((n,m)=>n+m.joules,0)+home
  const start=sum(),count={};let now=1
  for(let i=0;i<2e4;i++){
    now+=.05;const [x,y]=[names[Math.floor(r()*6)],names[Math.floor(r()*6)]];if(x===y)continue
    let a=breathe(bodies[x],.05),b=breathe(bodies[y],.05);const w=Math.floor(r()*11),t=bonds.get(key(x,y))??null,J=r()*1e7;let did=null
    const put=(...l)=>{for(const q of l)bodies[q.id]={...q,will:null}}
    if(w<3){did=give(choose(a,'give',b),b,J,t);put(did.from,did.to);if(t&&did.deed)bonds.set(key(x,y),grow(fade(t,8),did.deed))}
    else if(w===3){did=tag(...both(a,b,'tag'),t);put(did.a,did.b)}
    else if(w===4){did=bond(...both(a,b,'bond'));if(!t)bonds.set(key(x,y),did.bond);put(a,b)}
    else if(w===5&&!pacts.has(y)&&x==='Wizard'){did=pact(...both(a,b,'pact'),J*4);if(did.ok)pacts.set(y,did.pact);put(did.lender,did.borrower)}
    else if(w===6&&pacts.has(y)){a=bodies.Wizard;did=r()<.5?call(pacts.get(y),choose(a,'call',b),b,J):repay(pacts.get(y),choose(b,'repay',a),a,J);if(did.pact)pacts.set(y,did.pact);else pacts.delete(y);put(did.lender,did.borrower)}
    else if(w===7&&pacts.has(y)){a=bodies.Wizard;did=shake(pacts.get(y),a,choose(b,'shake',a),[...bonds.values()]);if(did.ok)pacts.delete(y);put(did.lender,did.borrower)}
    else if(w===8){if(!light||light.for!==x){if(light){const g=giveBack(light,Object.values(bodies));home+=g.back;put(...g.givers)}a=bodies[x];b=bodies[y];light=ask(choose(a,'ask'),now).light}did=gather(light,[{from:choose(b,'give',a),joules:J,bond:t}],now);light=did.light;put(...did.givers)}
    else if(w===9&&light){a=bodies[light.for];did=pour(light,a,now);light=did.light;put(did.holder)}
    else if(w===10){did=spill(a,J);put(did.body);if(did.mote)motes.push(did.mote);if(motes.length>4){const k=pick(bodies[y],motes.shift());put(k.body);if(k.mote)motes.push(k.mote)}}
    if(!did)continue;home+=did.back??0;count[w]=(count[w]??0)+(did.ok!==false)
    if(i%50===0){near(sum(),start,1e-9);for(const q of Object.values(bodies))assert.ok(q.charge>=0&&q.charge<=(q.cap??FULL)*(1+1e-12),`${q.id} ${q.charge} ${q.cap}`)}
  }
  near(sum(),start,1e-9);for(const w of [0,3,4,5,6,7,8,9,10])assert.ok(count[w]>5,`deed ${w}: ${count[w]}`)
})
test('whoever did not agree never loses a joule',()=>{
  const r=dice(12),t=grown('a','b',.8)
  for(let i=0;i<500;i++){
    const quiet=one('b',{x:[r()*3,50,0]}),me=one('a'),acts=['give','ask','tag','bond','merge','pact','mend','call','repay','shake'],loud=choose(me,acts[i%acts.length],quiet)
    for(const g of [give(quiet,loud,1e7,t),give(loud,quiet,1e7,t)])for(const q of [g.from,g.to])if(q.id==='b')assert.ok(q.charge>=quiet.charge)
    assert.equal(tag(loud,quiet,t).b,quiet);assert.equal(merge(loud,quiet).ok,false);assert.equal(pact(loud,quiet,1e6).ok,false);assert.equal(pact(quiet,loud,1e6).ok,false)
    const {light}=ask(choose(me,'ask'),1),g=gather(light,[{from:quiet,joules:1e7}],1);assert.equal(g.givers[0].charge,quiet.charge);assert.equal(g.light.shares.length,0)
  }
})
test('hostile names and numbers are refused, and nothing given in is ever changed',()=>{
  const a=choose(one('a'),'give',one('b')),b=one('b')
  for(const n of [NaN,Infinity,-Infinity,-1,1e99,'5',null,undefined,{}]){
    assert.throws(()=>give(a,b,n));assert.throws(()=>give({...a,charge:n},b,1));assert.throws(()=>spill(a,n));assert.throws(()=>breathe(a,n));assert.throws(()=>fade(grown('a','b',.2),n));assert.throws(()=>grow(grown('a','b',.2),{by:'a',to:'b',worth:n}))
    assert.throws(()=>pact(...both(lord(),b,'pact'),n));assert.throws(()=>pair(light_('a',[1,0,0],{joules:n}),light_('b',[1,0,0]),null));if(n!==-1)assert.throws(()=>pair(light_('a',[1,n,0]),light_('b',[1,0,0]),null))
    if(n!==-1)assert.throws(()=>merge(...both(one('a'),{...one('b'),x:[n,0,0]},'merge')));assert.throws(()=>mend(choose(one('a'),'mend'),{...stone(),kilos:n},.01));if(n!=null)assert.throws(()=>viewer('v',n));if(n!==undefined)assert.throws(()=>viewer('v',null,n))
  }
  for(const id of ['','__proto__','constructor','toString','a+b','#0','x'.repeat(41),-1,1.5,{},[],null])for(const f of [()=>S.idOf({id}),()=>viewer(id)])assert.throws(f,String(id))
  assert.throws(()=>choose(a,'steal',b));assert.throws(()=>gather(ask(choose(b,'ask'),0).light,Array(S.SEATS+1).fill({from:a,joules:1}),0));assert.throws(()=>gather(null,[],0))
  assert.equal(S.idOf({i:0}),'#0');assert.notEqual(S.idOf({i:0}),S.idOf({id:'0'}))
})
test('the same deeds give the same bytes, and each law has a plain sentence',()=>{
  const run=()=>{const holder=choose(one('Aster'),'ask'),r=dice(1),g=gather(ask(holder,0).light,crowd(200,holder,()=>r()),30);return JSON.stringify([use(g.light,holder,1e6,40),pair(light_('a',[1,0,.2]),light_('b',[.3,1,0]),grown('a','b',.7)),tag(...both(one('a'),one('b',{x:[9,3,1]}),'tag'))])}
  assert.equal(run(),run());assert.deepEqual(Object.keys(laws).sort(),Object.keys(says).sort());for(const s of Object.values(says))assert.ok(s.length>20&&s.length<140)
})

// ---- found by trying to break it
test('a lender who joins somebody is still the lender: you can pay him, he can call, and friends can free you',()=>{
  const r=loan(1e7),imp=one('Imp'),joined=merge(...both(r.lender,imp,'merge')).body
  const p=repay(r.pact,choose(r.borrower,'repay',joined),joined,4e6);assert.ok(p.ok);assert.equal(p.pact.owed,6e6);near(p.lender.charge+p.borrower.charge,joined.charge+r.borrower.charge);assert.ok(repay(r.pact,choose(r.borrower,'repay',r.lender),joined,4e6).ok,'a word given to him before he joined still counts')
  const f=shake(r.pact,joined,choose(r.borrower,'shake',joined),[grown('Mei','Oro',.8)]);assert.ok(f.ok);assert.ok(!f.borrower.under)
  assert.ok(call(r.pact,choose(joined,'call',r.borrower,lord()),r.borrower).ok,'he speaks for his own loan');assert.equal(call(r.pact,choose(joined,'call',r.borrower,imp),r.borrower).ok,false,'and nobody inside speaks for him')
  assert.throws(()=>repay(r.pact,choose(r.borrower,'repay',imp),imp,4e6))
})
test('one friend counts once, alone or joined, in any order',()=>{
  const r=loan(),x=one('Mei'),y=one('Ra'),B=one('Oro'),k=r.pact,full=(a,b)=>{let t=bond(a,b).bond;for(let i=0;i<400;i++)t=grow(fade(t,1),{act:'give',by:t.pair[0],to:t.pair[1],worth:1});return t}
  const tx=full(...both(x,B,'bond')),ty=full(...both(y,B,'bond')),join=(a,b)=>merge(...both(a,b,'merge')).body,joint=(m,...who)=>full(who.reduce((o,w)=>choose(o,'bond',B,w),m),choose(B,'bond',m)),xy=joint(join(x,y),x,y),yx=joint(join(y,x),x,y)
  const grip=l=>steer(k,[0,0,0],[1,0,0],l).grip,two=grip([tx,ty]);for(const l of [[tx,ty,xy],[xy,tx,ty],[yx,ty,xy,tx]])near(grip(l),two);near(grip([xy,yx]),grip([xy]));assert.ok(grip([xy])<grip([])&&grip([xy])>two)
  const his=joint(join(one('Wizard'),x),one('Wizard'),x);assert.equal(grip([his]),grip([]),'a helper joined to him does not count as your friend')
})
test('a gift cannot be dated from before anyone asked',()=>{
  const H=choose(one('Aster'),'ask'),{light}=ask(H,100),v=choose(viewer('far').body,'give',H),early=gather(light,[{from:v,joules:2e4,at:0}],100).light;assert.equal(ripe(early,100),0,'it still has to cross the sky');near(ripe(early,100+S.FAR/C),2e4)
})
test('a quarter is a quarter, however often they give and however often it is spent',()=>{
  const H=choose(one('Aster'),'ask');let {light}=ask(H,0),giver=choose(one('Pal',{charge:FULL}),'give',H),sum=0
  for(let i=0;i<8;i++){const g=gather(light,[{from:giver,joules:FULL}],i);sum+=g.took;giver=g.givers[0];light=use(g.light,H,1e12,i+.9).light}
  near(sum,FULL/4);near(giver.charge,FULL*.75)
  const once=gather(ask(H,0).light,[{from:giver,joules:1e7}],0),home=giveBack(once.light,once.givers);near(gather(home.light,[{from:home.givers[0],joules:1e7}],1).took,1e7) // taking it back before it was used does not count against them
})
test('his way is at most one long, so he cannot throw you further than you could go',()=>{
  const r=loan();for(const far of [[0,1e9,0],[0,-7,7],[1e-9,0,0]])assert.ok(Math.hypot(...steer(r.pact,[1,0,0],far,[]).move)<=1+1e-12);assert.ok(Math.hypot(...steer(r.pact,[1e6,0,0],[1,0,0],[]).move)<=1+1e-12);near(steer(r.pact,[.5,0,0],[.5,0,0],[]).move[0],.5)
})
test('an open hand is not a strike, so it does not spoil a friend\'s beam',()=>{
  const w=A.arena({seed:3,minds:[false,false],grabs:true}),f=w.s.f[0];f.act={kind:'grab',shape:'grab',tip:0,left:1,age:.2,ready:.08,live:true,until:1.03,at:1};assert.deepEqual(doing(f,w.s),[])
  f.act={...f.act,kind:'strike',shape:'line',tip:80};assert.equal(doing(f,w.s).length,1)
})
test('one light never remembers more givers than it has seats, however many come and go',()=>{
  const H=choose(one('Aster'),'ask');let light=ask(H,0).light;const wave=(n,w)=>Array.from({length:n},(_,i)=>({from:choose(viewer(`w${w}n${i}`).body,'give',H),joules:10}))
  for(let w=0;w<3;w++){const g=gather(light,wave(2400,w),w*2);assert.equal(g.took,w<2?24e3:2e3);light=use(g.light,H,1e12,w*2+1).light;assert.ok(Object.keys(light.put).length<=S.SEATS)}
  const g=gather(ask(H,0).light,wave(5,9),0),home=giveBack(g.light,g.givers);assert.equal(Object.keys(home.light.put).length,0,'a seat given back whole is free again')
})
