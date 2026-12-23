import test from 'node:test'
import assert from 'node:assert/strict'
import * as I from './ink.mjs'

const PI=Math.PI
const near=(a,b,part=.02)=>assert.ok(Math.abs(a-b)<=Math.abs(b)*part+1e-9,`${a} is not near ${b}`)

// ------------------------------------------------------------- the laws that turn joules into sizes
test('an impact is drawn as far as its blast still cracks a window',()=>{
  const {crack}=I.laws
  // the energy spread through that ball is a pressure of 2.6 kPa
  for(const E of [1e5,3.57e6,5.66e7])near(E/(4/3*Math.PI*crack(E)**3),2600)
  near(crack(8e6)/crack(1e6),2);assert.equal(crack(0),0)
})
test('a blast wave is fast while it is young and then travels at the speed of sound',()=>{
  const {front}=I.laws,E=1.5e5
  for(let t=1e-4,was=0;t<.2;t*=1.2){const r=front(E,t);assert.ok(r>was);was=r}
  near(front(E,.2)-front(E,.1),34.3,.001);assert.ok(front(E,1e-4)/1e-4>343*3);assert.equal(front(E,0),0)
  let jump=0;for(let t=1e-4;t<.01;t+=1e-5)jump=Math.max(jump,front(E,t+1e-5)-front(E,t));assert.ok(jump<.35,`no jump where the two meet (${jump})`)
})
test('dust spreads with the fifth root of its energy and the two fifths of its age',()=>{
  const {billow}=I.laws;near(billow(32e6,1)/billow(1e6,1),2);near(billow(1e6,.64)/billow(1e6,.02),4);assert.equal(billow(1e6,0),0)
})
test('hot smoke climbs with the root of its age and widens by a quarter of its climb',()=>{
  const {plume}=I.laws,a=plume(3e6,1),b=plume(3e6,4);near(b.rise/a.rise,2);near(a.wide/a.rise,.25);near(plume(48e6,1).rise/a.rise,2);assert.ok(a.rise>4&&a.rise<12,`${a.rise} m`)
})
test('a flame stands as high as Heskestad measured and beats slower when it is wide',()=>{
  const {flame,beat}=I.laws;near(flame(1000,1),.235*1000**.4-1.02);near(beat(4),.75);near(beat(1),1.5);assert.equal(flame(0,3),0)
  for(const D of [.3,1,4,12])assert.ok(beat(D)<3,'a fire never beats three times a second')
})
test('a splash digs a bowl whose missing water weighs what the blow could lift',()=>{
  const {bowl,FALL}=I.laws;for(const E of [5.5e5,4.2e6,2.7e7]){const R=bowl(E);near(Math.PI/4*1000*FALL*R**4,E*.5)}
})
test('rings on deep water: long waves lead, and each crest runs twice as fast as its group',()=>{
  const {crests,FALL}=I.laws,R=4.5
  for(const t of [2.5,3.5,5]){const c=crests(R,t);assert.ok(c.length>0,`rings at ${t}`)
    for(const q of c){near(q.r,FALL*t*t/(8*Math.PI*q.n));near(q.long,q.r/q.n);assert.ok(q.long>=.7*R&&q.long<=5*R)
      const later=FALL*(t+.001)**2/(8*Math.PI*q.n);near((later-q.r)/.001,Math.sqrt(FALL*q.long/(2*Math.PI)),.01)} // the phase speed of a deep-water wave
    for(let i=1;i<c.length;i++)assert.ok(c[i].r<c[i-1].r&&c[i].long<c[i-1].long)}
  assert.deepEqual(crests(R,0),[]);assert.deepEqual(crests(R,1),[],'short ripples do not come from a wide bowl')
})
test('every event of the fight has an energy, worked out from its own numbers',()=>{
  const {energyOf}=I
  assert.equal(energyOf({type:'hit',energy:3.5e6}),3.5e6);assert.equal(energyOf({type:'hit',energy:0}),0)
  near(energyOf({type:'splash',speed:145}),.5*400*145**2,.02);near(energyOf({type:'land',mat:6,speed:39}),.5*2700*.08*39**2,.01)
  near(energyOf({type:'crumble',mat:1,blocks:8,speed:20}),8*.5*200*400,.01);near(energyOf({type:'topple',mat:1,blocks:800,tall:100}),800*200*9.8*1.7*50,.01)
  assert.ok(energyOf({type:'fall',mat:1,blocks:24})>energyOf({type:'fall',mat:1,blocks:4}));assert.equal(energyOf({type:'swing',tip:140}),0)
  for(const bad of [null,7,{type:'hit',energy:NaN},{type:'hit',energy:Infinity},{type:'splash',speed:-4},{type:'splash',speed:'9'},{type:'constructor'},{type:'__proto__',energy:4},JSON.parse('{"type":"land","__proto__":{"speed":90}}')])assert.equal(energyOf(bad),0)
})

// ------------------------------------------------------------- the pen: what it is fed, when it draws
const body=(x,v=[0,0,0])=>({x,v,trail:[]}),pair=()=>[body([-5,40,0]),body([5,40,0])]
// A fight made by hand: events by tick, and a pace for each tick.
function feed(pen,ticks,events={},{pace=()=>1,f=pair,beams=()=>[]}={}){let time=0;for(let tick=1;tick<=ticks;tick++){time+=pace(tick)/120;pen.feed({tick,time,events:(events[tick]??[]).map(e=>({tick,...e})),f:f(tick,time),beams:beams(tick)})}return pen}
const from=(eye,at,more={})=>{const d=at.map((x,k)=>x-eye[k]),l=Math.hypot(...d),f=d.map(x=>x/l),r=[-f[2],0,f[0]],n=Math.hypot(...r)||1;return {eye,f,r:r.map(x=>x/n),fov:1,aspect:16/9,pix:1/540,...more}}
const far=from([0,48,60],[0,40,0])
function drawn(pen,tick,scene=far){const out=[],said=pen.draw((a,b,w,kind,r,g,l,o)=>out.push([...a,...b,w,kind,r,g,l,o]),{tick,...scene});return {out,said}}
const big={type:'hit',at:[0,40,0],by:0,tip:200,energy:9e6},dusty={type:'crumble',at:[0,6,0],mat:6,blocks:12,speed:30}

test('nothing is drawn before something happens, and nothing is left when it is over',()=>{
  const e={50:[big],60:[dusty]},pen=feed(I.ink(),1000,e)
  assert.equal(drawn(pen,49).out.length,0);assert.ok(drawn(pen,50).out.length>0,'a hit shows on the tick it lands');assert.ok(drawn(pen,90).out.length>0);assert.equal(drawn(pen,1000).out.length,0)
  assert.equal(drawn(feed(I.ink(),1400,e),50).out.length,0,'older than the pen remembers')
})
test('a drawing is held on the pose clock: 5, 10 or 15 steps and nothing between',()=>{
  for(const kind of ['impact','ring','spark','dust','smoke','fire','water']){let was=-1;const holds=new Set();for(let age=0,at=0;age<400;age++){const p=I.poseOf(kind,age);assert.ok(p<=age&&p>=was);if(p!==was){if(was>=0)holds.add(age-at);at=age;was=p}assert.equal(p,at)}
    for(const h of holds)assert.ok([5,10,15].includes(h),`${kind} held ${h}`)}
  const pen=feed(I.ink(),200,{50:[dusty]}),a=JSON.stringify(drawn(pen,130).out);let same=0;for(let t=131;t<145;t++)same+=JSON.stringify(drawn(pen,t).out)===a;assert.ok(same>=4&&same<14,`held for ${same}`)
})
test('the same fight gives the same drawings, forwards, backwards and on another machine',()=>{
  const e={50:[big],52:[dusty],90:[{type:'splash',at:[8,1.5,4],by:1,speed:180}]},a=feed(I.ink({seed:4}),220,e),b=feed(I.ink({seed:4}),220,e),ticks=[60,75,95,140,200]
  const go=(p,ts)=>ts.map(t=>JSON.stringify(drawn(p,t).out)),one=go(a,ticks);assert.deepEqual(go(b,ticks),one);assert.deepEqual(go(a,[...ticks].reverse()).reverse(),one)
  assert.notEqual(go(feed(I.ink({seed:5}),220,e),ticks)[1],one[1],'another seed is another hand')
})
test('when the fight slows down, what it threw slows down with it',()=>{
  const size=p=>{const {out}=drawn(p,120);return Math.max(...out.map(q=>Math.hypot(q[0],q[2])))}
  assert.ok(size(feed(I.ink(),130,{50:[dusty]},{pace:t=>t>50?.05:1}))<size(feed(I.ink(),130,{50:[dusty]}))*.7)
})
test('more energy is a bigger drawing, for every kind of blow',()=>{
  const reach=e=>{const pen=feed(I.ink(),100,{50:[e]}),{out}=drawn(pen,75);assert.ok(out.length,e.type);const c=e.at;return Math.max(...out.filter(q=>q[7]===5||q[7]===6).map(q=>Math.hypot(q[3]-c[0],q[4]-c[1],q[5]-c[2])+q[6]))}
  for(const [a,b] of [[{...big,energy:1e6},{...big,energy:4e7}],[{...dusty,blocks:2},{...dusty,blocks:33}],[{type:'splash',at:[0,1.5,0],by:0,speed:52},{type:'splash',at:[0,1.5,0],by:0,speed:368}],[{type:'burn',at:[0,40,0],by:0,energy:2e6,chips:3},{type:'burn',at:[0,40,0],by:0,energy:3.4e7,chips:50}],[{type:'crash',at:[0,30,0],by:0,mat:6,speed:70},{type:'crash',at:[0,30,0],by:0,mat:6,speed:134}]])assert.ok(reach(b)>reach(a)*1.1,`${a.type}: ${reach(a).toFixed(1)} then ${reach(b).toFixed(1)}`)
})
test('a few strong drawings: blows in one place and moment join, and the weak give way',()=>{
  const many=Array.from({length:30},(_,i)=>({type:'land',at:[i*.1,1,0],mat:6,speed:39})),pen=feed(I.ink(),60,{50:many});assert.equal(pen.s.marks.filter(m=>m.kind==='dust').length,1)
  const one=pen.s.marks.find(m=>m.kind==='dust');near(one.adds.at(-1)[1],30*I.energyOf(many[0]),1e-6) // the energy is all there
  const wide=Array.from({length:40},(_,i)=>({type:'crumble',at:[(i%8)*30-105,6,Math.floor(i/8)*30-60],mat:6,blocks:1+i%33,speed:20})),p2=feed(I.ink(),60,{50:wide}),live=p2.s.marks.filter(m=>m.kind==='dust'&&!(m.gone<=60)),kept=live.map(m=>m.adds.at(-1)[1]).sort((a,b)=>b-a)
  assert.equal(live.length,I.slots(false).dust);assert.deepEqual(kept,wide.map(I.energyOf).sort((a,b)=>b-a).slice(0,live.length))
})
test('bad input is refused and counted, and never reaches the picture',()=>{
  for(const bad of [{seed:NaN},{seed:'1'},{seed:-1},{calm:1},{phone:'yes'},null,7])assert.throws(()=>I.ink(bad),TypeError)
  const pen=I.ink(),wrong=[null,3,{type:'hit',at:[0,NaN,0],energy:1e6,by:0},{type:'hit',at:[0,0],energy:1e6,by:0},{type:'hit',at:[0,1e9,0],energy:1e6,by:0},{type:'hit',at:'000',energy:1e6,by:0},{type:'hit',at:[0,1,0],energy:Infinity,by:0},{type:'__proto__',at:[0,1,0],energy:1e6},{type:'splash',at:[0,1,0],speed:NaN}]
  pen.feed({tick:1,time:.01,events:wrong,f:pair(),beams:[]});assert.equal(pen.s.marks.length,0);assert.ok(pen.s.refused>=7)
  for(const bad of [null,{},{tick:NaN,time:1,events:[],f:pair()},{tick:2,time:Infinity,events:[],f:pair()},{tick:2,time:1,events:'x',f:pair()}])pen.feed(bad)
  assert.equal(pen.s.tick,1);feed(pen,60,{50:[big]});for(const eye of [[NaN,0,0],[0,0],null,'x'])assert.equal(drawn(pen,55,{...far,eye}).out.length,0)
  const flood=I.ink();flood.feed({tick:1,time:.01,events:Array.from({length:50000},()=>dusty),f:pair(),beams:[]});assert.ok(flood.s.marks.length<200)
})
test('every number that reaches the renderer is finite, positive in width and one of two flat kinds',()=>{
  const pen=feed(I.ink(),300,{50:[big,dusty],70:[{type:'splash',at:[8,1.5,4],by:1,speed:180}],90:[{type:'burn',at:[0,40,0],by:0,energy:3.4e7,chips:9}],100:[{type:'sonic',at:[0,30,9],by:0,speed:400}],120:[{type:'collapse',at:[0,50,0],by:1,energy:3.5e6}],140:[{type:'win',at:[0,30,0],by:0,energy:2e7}]});let n=0
  for(let t=50;t<300;t+=3)for(const q of drawn(pen,t).out){n++;assert.ok(q.every(Number.isFinite),JSON.stringify(q));assert.ok(q[6]>0);assert.ok(q[7]===5||q[7]===6);assert.ok(q[8]>=0&&q[9]>=0&&q[10]>=0);assert.ok(q[11]>=0&&q[11]<128)}assert.ok(n>5000)
})

test('drawn water runs like water: every drop is on the path its first push gave it, and it all comes down',()=>{
  const wet={type:'splash',at:[0,1.5,0],by:0,speed:145},pen=feed(I.ink(),1000,{50:[wet]}),R=I.laws.bowl(I.energyOf(wet)),up=[]
  for(const t of [60,80,110,140,170,200,260,340]){const {out}=drawn(pen,t);assert.ok(out.length>10,`tick ${t}: ${out.length}`);up.push(Math.max(...out.map(q=>Math.max(q[1],q[4])+q[6])))}
  const top=Math.max(...up),peak=[60,80,110,140,170,200,260,340][up.indexOf(top)],rise=Math.sqrt(2*top/I.laws.FALL)*120
  assert.ok(top>R*.8&&top<R*2.2,`${top.toFixed(1)} m high from a ${R.toFixed(1)} m bowl`);assert.ok(Math.abs(peak-50-rise)<45,`highest ${peak-50} steps after, a free throw takes ${rise.toFixed(0)}`)
  assert.equal(drawn(pen,1000).out.length,0);for(const t of [60,110,170,260])for(const q of drawn(pen,t).out)assert.ok(Math.min(q[1],q[4])>-.6,'nothing falls through the sea')
})
// Strokes that touch are one piece of water. This is how high each piece reaches.
function pieces(out){
  const dots=out.map(q=>[0,.25,.5,.75,1].map(k=>[0,1,2].map(i=>q[i]+(q[i+3]-q[i])*k))),home=out.map((_,i)=>i),root=i=>{while(home[i]!==i)i=home[i];return i}
  for(let i=0;i<out.length;i++)for(let j=0;j<i;j++)if(root(i)!==root(j)&&dots[i].some(p=>dots[j].some(q=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])<(out[i][6]+out[j][6])*.9)))home[root(i)]=root(j)
  const high=new Map();out.forEach((q,i)=>high.set(root(i),Math.max(high.get(root(i))??0,q[1],q[4])));return [...high.values()]
}
test('a sheet of water keeps its volume: as it stretches it thins, then it breaks into drops',()=>{
  const pen=feed(I.ink(),400,{50:[{type:'splash',at:[0,1.5,0],by:0,speed:145}]}),fat=t=>{const w=drawn(pen,t).out.filter(q=>q[7]===6&&q[4]>2).map(q=>q[6]).sort((a,b)=>a-b);return w[w.length>>1]??0},drops=t=>pieces(drawn(pen,t).out).filter(p=>p>2.5).length
  assert.ok(fat(75)>fat(115)*1.15,`${fat(75)} then ${fat(115)}`);assert.ok(drops(165)>drops(70)+6,`${drops(70)} drops, then ${drops(165)}`)
})

// ------------------------------------------------------------- speed, flashes, and staying out of the way
const dash=(v,curve=0)=>(tick,time)=>[{x:[v*time-60,40+curve*time*time,0],v:[v,2*curve*time,0],trail:[]},body([400,40,0])]
test('speed lines lie on the path the body really flew, start at the body, and grow with its speed',()=>{
  const at=(v,c)=>{const pen=feed(I.ink(),120,{},{f:dash(v,c)});const head=[v-60,40+c,0];return {out:drawn(pen,120,from([v-90,60,90],[v-90,40,0])).out,head}},reach=({out,head})=>Math.max(0,...out.map(q=>Math.hypot(q[3]-head[0],q[4]-head[1],q[5]-head[2])))
  assert.equal(at(35,0).out.length,0,'walking pace has no lines');const slow=at(90,0),fast=at(260,60);assert.ok(slow.out.length&&fast.out.length>slow.out.length);assert.ok(reach(fast)>reach(slow)*1.8)
  for(const q of fast.out)for(const p of [q.slice(0,3),q.slice(3,6)]){const t=(p[0]+60)/260;assert.ok(t<=1.001,'nothing ahead of the body');assert.ok(Math.hypot(p[1]-40-60*t*t,p[2])<3.2,'on the curve')}
  assert.ok(Math.min(...fast.out.map(q=>Math.hypot(q[0]-fast.head[0],q[1]-fast.head[1],q[2])))<4)
})
test('a body put somewhere else leaves no line across the city',()=>{
  const pen=feed(I.ink(),120,{},{f:(k,t)=>{const p=dash(200)(k,t);if(k>=112)p[0].x[1]=300;return p}}),{out}=drawn(pen,120,from([110,200,300],[110,200,0]));assert.ok(out.length>4);for(const q of out)assert.ok(q[1]>290&&q[4]>290)
})
// A small painter: 48 by 27 pixels, flat shapes laid in order over a middle grey, and the mean light of each ninth of the frame.
const lum=q=>Math.min(1,(q[8]*.2126+q[9]*.7152+q[10]*.0722)*.9)
function ninths(out,cam,W=48,H=27){
  const px=new Float32Array(W*H).fill(.3),u=[cam.r[1]*cam.f[2]-cam.r[2]*cam.f[1],cam.r[2]*cam.f[0]-cam.r[0]*cam.f[2],cam.r[0]*cam.f[1]-cam.r[1]*cam.f[0]],k=H/2/Math.tan(cam.fov/2),pt=(x,y,z)=>{const d=[x-cam.eye[0],y-cam.eye[1],z-cam.eye[2]],l=d[0]*cam.f[0]+d[1]*cam.f[1]+d[2]*cam.f[2];return l<.3?null:[W/2+(d[0]*cam.r[0]+d[1]*cam.r[1]+d[2]*cam.r[2])/l*k,H/2-(d[0]*u[0]+d[1]*u[1]+d[2]*u[2])/l*k,l]}
  for(const q of out){const a=pt(q[0],q[1],q[2]),b=pt(q[3],q[4],q[5]);if(!a||!b)continue;const w=q[6]*k/a[2],dx=b[0]-a[0],dy=b[1]-a[1],ll=dx*dx+dy*dy,l=lum(q)
    for(let y=Math.max(0,Math.floor(Math.min(a[1],b[1])-w));y<=Math.min(H-1,Math.max(a[1],b[1])+w);y++)for(let x=Math.max(0,Math.floor(Math.min(a[0],b[0])-w));x<=Math.min(W-1,Math.max(a[0],b[0])+w);x++){const t=ll?Math.max(0,Math.min(1,((x+.5-a[0])*dx+(y+.5-a[1])*dy)/ll)):0,far=Math.hypot(x+.5-a[0]-dx*t,y+.5-a[1]-dy*t);if(far<w*(q[7]===6?1-t:1))px[y*W+x]=l}}
  const out9=new Float64Array(9);for(let y=0;y<H;y++)for(let x=0;x<W;x++)out9[Math.floor(y*3/H)*3+Math.floor(x*3/W)]+=px[y*W+x]*9/W/H;return out9
}
// A flash is a rise and a fall, or a fall and a rise, of a tenth of full white or more. Count the most in any second, in any ninth.
function flashes(series,step){let worst=0;for(let n=0;n<9;n++){const turns=[];let low=series[0][n],high=low,way=0;series.forEach((v,i)=>{const x=v[n];if(way>=0){high=Math.max(high,x);if(high-x>=.1){turns.push(i);way=-1;low=x}}if(way<=0){low=Math.min(low,x);if(x-low>=.1){turns.push(i);way=1;high=x}}});for(let i=0;i<turns.length;i++){let j=i;while(j+1<turns.length&&(turns[j+1]-turns[i])*step<120)j++;worst=Math.max(worst,Math.ceil((j-i+1)/2))}}return worst}
const storm=Object.fromEntries(Array.from({length:60},(_,i)=>[20+i*8,[{...big,at:[(i*7%13)-6,38+i%5,i%3],energy:2e6+i%7*3e6}]]))
const watch=(pen,cam,from,to)=>{const s=[];for(let t=from;t<to;t+=5)s.push(ninths(drawn(pen,t,cam).out,cam));return s},near30=from([0,41,30],[0,40,0])
test('blows every fifteenth of a second still flash three times a second at most, and the rest are lines',()=>{
  const pen=feed(I.ink(),520,storm),lit=pen.s.marks.filter(m=>m.kind==='impact'&&m.flash).map(m=>m.tick);assert.ok(lit.length>=6);for(const t of lit)assert.ok(lit.filter(u=>u>=t&&u<t+120).length<=3,`${lit}`)
  const plain=pen.s.marks.filter(m=>m.kind==='impact'&&!m.flash);assert.ok(plain.length>6);const n=flashes(watch(pen,near30,20,520),5);assert.ok(n>=1&&n<=3,`${n} flashes in a second`)
})
test('other parts of the picture can share the three',()=>{
  const pen=I.ink(),got=[];for(let t=1;t<=135;t++){pen.feed({tick:t,time:t/120,events:t===40?[big]:[],f:pair(),beams:[]});if([5,10,15,20,130].includes(t))got.push(pen.ask(),pen.ask())}
  assert.deepEqual(got,[true,true,true,true,true,true,false,false,true,true],'one moment is one flash, three moments fill the second, and the second moves on');assert.ok(!pen.s.marks.some(m=>m.flash));assert.equal(I.ink({calm:true}).ask(),false)
})
test('the calm version never flashes and still shows every blow',()=>{
  const pen=feed(I.ink({calm:true}),520,storm);assert.ok(drawn(pen,60).out.length>10);assert.equal(flashes(watch(pen,near30,20,520),5),0);assert.ok(!pen.s.marks.some(m=>m.flash))
})
test('no cloud, flame or foam ever stands in front of a fighter',()=>{
  const eye=[0,8,40],two=()=>[body([-3,7,0]),body([3,7,0])],cam=from(eye,[0,7,0]),e={50:[{...dusty,at:[0,7,12],blocks:33,speed:60},{type:'burn',at:[2,6,14],by:0,energy:3.4e7,chips:9},{type:'splash',at:[-3,1.5,9],by:1,speed:300}]},pen=feed(I.ink(),200,e,{f:two});let front=0
  for(let t=55;t<200;t+=5)for(const s of drawn(pen,t,cam).out)if(s[6]>.35)for(const {x} of two())for(let i=0;i<4;i++){const h=i/4,q=[0,1,2].map(k=>s[k]+(s[k+3]-s[k])*h);q[6]=s[6]*(s[7]===6?1-h:1);const d=x.map((v,k)=>v-eye[k]),l=Math.hypot(...d),n=d.map(v=>v/l),p=[0,1,2].map(k=>q[k]-eye[k]),along=p[0]*n[0]+p[1]*n[1]+p[2]*n[2];if(along>l-1||along<1)continue;front++
    const off=Math.hypot(...p.map((v,k)=>v-n[k]*along));assert.ok(off-q[6]>=along/l*.6,`tick ${t}: ${q[6].toFixed(1)} m wide, ${off.toFixed(1)} m off the line of sight`)}
  assert.ok(front>200)
})
test('a drawing next to the lens stays small on screen',()=>{
  const pen=feed(I.ink(),200,{50:[{...dusty,blocks:33,speed:60},{...big,energy:4e7}]});for(let t=50;t<200;t+=5)for(const q of drawn(pen,t,from([0,7,3],[0,7,-20])).out){const l=Math.hypot(q[0],q[1]-7,q[2]-3);assert.ok(q[6]/l<.45,`${q[6]} at ${l}`)}
})

test('the shader strokes use only what the air shader already has, and every other light is left alone',()=>{
  assert.equal(typeof I.inkGLSL,'string');const code=I.inkGLSL.replace(/\/\/.*$/gm,''),declared=[...code.matchAll(/\b(?:float|vec[234]|int)\s+(\w+=[^;]+);/g)].flatMap(m=>{let deep=0,flat='';for(const c of m[1]){if(c===')')deep--;if(!deep)flat+=c;if(c==='(')deep++}return flat.split(',').map(x=>x.trim().match(/^\w+/)[0])})
  assert.match(code.trim(),/^if\(vK>4\.5\)\{[\s\S]*return;\}$/);assert.ok(!/`|\$\{|uEmit|uT\b/.test(code)) // held still between poses: no clock in it
  const known=new Set(['if','else','return','discard','float','vec2','vec3','vec4','vU','vC','vK','vS','vL','oC','uNoise','texture','length','smoothstep','fwidth','floor','fract','mod','atan','abs','max','min','cos','sin','clamp','mix','r','x','y','xy','rgb','a','step',...declared]);for(const [w] of code.matchAll(/\b[a-zA-Z_]\w*/g))assert.ok(known.has(w),w)
})
test('a cloud is lit on the side of the sun, seen from anywhere',()=>{
  // the shader's own axes for a round shape, and the bite it cuts: see inkGLSL
  const X3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],U=a=>{const l=Math.hypot(...a);return a.map(x=>x/l)},pen=feed(I.ink(),70,{50:[{...dusty,at:[0,60,0]}]});let n=0
  for(const eye of [[0,60,50],[50,70,0],[-30,40,-40]])for(const sun of [[1,.3,0],[0,1,.2],[-.6,.2,.8]]){const light={dir:U(sun),lit:[1,1,1],shade:[.2,.2,.2],emit:1};for(const q of drawn(pen,70,from(eye,[0,60,0],{light})).out){if(q[8]>.25||q[8]<.05||q[7]!==5)continue;n++ // the shade tone
    const v=U([q[0]-eye[0],q[1]-eye[1],q[2]-eye[2]]),r=X3(U(X3(v,[.3,1,.2])),v),ax=X3(v,r),g=Math.floor(q[11])%64*2.4,cut=r.map((x,k)=>x*Math.cos(g)+ax[k]*Math.sin(g)),face=light.dir.reduce((s,x,k)=>s+x*v[k],0),way=light.dir.map((x,k)=>x-v[k]*face);if(Math.hypot(...way)<.3)continue;assert.ok(U(way).reduce((s,x,k)=>s+x*cut[k],0)>.9,'the lit side is cut out of the shade');assert.ok(q[11]%1>.3)}}assert.ok(n>30)
})

// ------------------------------------------------------------- second look: what the first stills got wrong
test('a fireball is five point eight metres across for each cube root of a kilogram of fuel',()=>{near(I.laws.fireball(46e6),5.8);near(I.laws.fireball(8*46e6),11.6);assert.equal(I.laws.fireball(0),0)})
test('a blow in the air throws light and lines; only a burn sets anything on fire',()=>{
  const kinds=e=>[...new Set(feed(I.ink(),60,{50:[e]}).s.marks.map(m=>m.kind))].sort();assert.deepEqual(kinds({...big,energy:4e7}),['impact','ring','spark']);assert.deepEqual(kinds({type:'burn',at:[0,40,0],by:0,energy:3e7,chips:4}),['fire','impact','ring','smoke','spark'])
})
test('a beam that ends in the city sets fire to the place it ends, once',()=>{
  const b={by:1,from:[0,40,0],dir:[1,0,0],born:0,head:60,energy:1.4e7,done:0,hit:false},pen=feed(I.ink(),200,{},{beams:t=>t<50?[{...b,head:t}]:t<80?[{...b,done:(t-49)/60}]:[]});const f=pen.s.marks.filter(m=>m.kind==='fire');assert.equal(f.length,1);assert.deepEqual(f[0].at,[60,40,0]);assert.ok(pen.s.marks.some(m=>m.kind==='smoke'))
  const lost=feed(I.ink(),200,{},{beams:t=>t<50?[{...b,head:420.4}]:t<80?[{...b,head:420.4,done:(t-49)/60}]:[]});assert.equal(lost.s.marks.length,0,'a beam that left the city burns nothing')
  const hit=feed(I.ink(),200,{},{beams:t=>t<50?[{...b,head:t}]:t<80?[{...b,done:(t-49)/60,hit:true}]:[]});assert.equal(hit.s.marks.length,0,'a beam that met a fighter was already counted as a burn')
})
test('the crown is one closed sheet while it is young, and torn when it has thinned',()=>{
  const pen=feed(I.ink(),400,{50:[{type:'splash',at:[0,1.5,0],by:0,speed:145}]}),above=from([0,60,.01],[0,0,0])
  const closed=t=>{const {out}=drawn(pen,t,above),body=out.filter(q=>q[7]===5&&Math.max(q[1],q[4])>.8);let n=0;for(let a=0;a<360;a+=3){const d=[Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180)];n+=body.some(q=>{for(let i=0;i<=6;i++){const x=q[0]+(q[3]-q[0])*i/6,z=q[2]+(q[5]-q[2])*i/6,along=x*d[0]+z*d[1];if(along>0&&Math.abs(x*d[1]-z*d[0])<q[6])return true}return false})}return n/120}
  assert.ok(closed(70)>.99,`${closed(70)}`);assert.ok(closed(150)<.8,`${closed(150)}`)
})
test('old dust goes puff by puff: fewer and smaller, never a heap of scales',()=>{
  const pen=feed(I.ink(),900,{50:[{...dusty,blocks:20}]}),life=pen.s.marks[0].life*120,at=u=>drawn(pen,Math.round(50+life*u)).out.filter(q=>q[7]===5);const mid=at(.45),late=at(.9);assert.ok(late.length&&late.length<mid.length*.7,`${mid.length} then ${late.length}`)
  assert.ok(Math.max(...late.map(q=>q[6]))<Math.max(...mid.map(q=>q[6]))*.8);const lines=late.filter(q=>q[8]<.06);assert.ok(lines.length);for(const q of lines)assert.ok(q[11]%1<.45,'a bite at most, not a sliver')
})
test('a fire stands in front of its own smoke while it burns',()=>{
  const pen=feed(I.ink(),200,{50:[{type:'burn',at:[0,40,0],by:0,energy:3e7,chips:4}]}),{out}=drawn(pen,95),light=q=>q[8]*.21+q[9]*.72+q[10]*.07;const hottest=out.findLastIndex(q=>light(q)>1.5),smoke=out.findLastIndex(q=>q[7]===5&&light(q)<.25&&light(q)>.03&&q[8]-q[10]<.05)
  assert.ok(hottest>=0&&smoke>=0);assert.ok(smoke<hottest,`smoke at ${smoke}, fire at ${hottest}`)
})
test('the lines a blow throws come to a point at both ends',()=>{
  const pen=feed(I.ink(),200,{50:[{type:'spring',at:[0,40,0],by:0,energy:9e6}]});pen.s.marks.splice(0,99,...pen.s.marks.filter(m=>m.kind==='impact'));for(const t of [61,66]){ // a heavy blow holds its card for ten steps first
    const {out}=drawn(pen,t),darts=out.filter(q=>q[7]===6);assert.ok(darts.length>8)
    for(const q of darts)assert.ok(darts.some(p=>p!==q&&Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])<1e-6&&Math.hypot(p[3]-q[3],p[4]-q[4],p[5]-q[5])>.5),`tick ${t}: a blunt end`)}
})
test('foam lies over the foot of the near wall of water',()=>{
  const pen=feed(I.ink(),400,{50:[{type:'splash',at:[0,1.5,0],by:0,speed:145}]}),{out}=drawn(pen,75,from([0,12,40],[0,2,0]));const low=out.filter(q=>Math.max(q[1],q[4])<1.6&&q[2]>1),last=low.slice(-12);assert.ok(last.every(q=>q[8]>.25) /* foam in light or in shade; water is under .2 red */,JSON.stringify(last.map(q=>+q[8].toFixed(2))))
})

test('dust has a bumpy edge: many small puffs round a few big ones, never a bare ball',()=>{
  for(const seed of [1,2,3,4,5]){const pen=feed(I.ink({seed}),200,{50:[{...dusty,at:[0,40,0],blocks:20}]}),{out}=drawn(pen,95,from([0,44,60],[0,40,0]));const puffs=out.filter(q=>q[7]===5&&q[8]<.06),c=[0,1].map(k=>puffs.reduce((a,q)=>a+q[k],0)/puffs.length)
    const edge=Array.from({length:72},(_,i)=>{const d=[Math.cos(i*PI/36),Math.sin(i*PI/36)];let best=-1,on=0;puffs.forEach((q,j)=>{const x=q[0]-c[0],y=q[1]-c[1],b=x*d[0]+y*d[1],h=q[6]**2-(x*x+y*y-b*b);if(h>0&&b+Math.sqrt(h)>on){on=b+Math.sqrt(h);best=j}});return best}),share=new Map();for(const j of edge)share.set(j,(share.get(j)??0)+1)
    assert.ok(share.size>=6,`seed ${seed}: ${share.size} bumps`);assert.ok(Math.max(...share.values())<=26,`seed ${seed}: one ball is ${Math.max(...share.values())*5} degrees of the edge`)}
})

test('dust beside the lens gives way: nothing of it hangs between the eye and the fight',()=>{
  const at=z=>feed(I.ink(),200,{50:[{...dusty,at:[1.5,43,z],blocks:20}]}),cam=from([0,48,60],[0,40,0]);assert.ok(drawn(at(0),95,cam).out.length>20);const close=drawn(at(48),95,cam).out;for(const q of close)assert.ok(q[6]<.35,`${q[6]}`)
})
test('a puff carries the mark that gives it a scalloped edge, and a drop of water does not',()=>{
  const flat=e=>drawn(feed(I.ink(),200,{50:[e]}),95).out.filter(q=>q[7]===5&&q[0]===q[3]&&q[1]===q[4]);const puffs=flat({...dusty,blocks:20});assert.ok(puffs.length&&puffs.every(q=>q[11]>=64&&q[11]<128));assert.match(I.inkGLSL,/64\./)
  const blow=drawn(feed(I.ink(),200,{50:[big]}),52).out;assert.ok(blow.length&&blow.every(q=>q[11]<64))
})

test('ground dust runs out with the root of time, and sixteen times the fall reaches twice as far',()=>{
  const {surge}=I.laws;near(surge(1.5e8,4)/surge(1.5e8,1),2);near(surge(16e8,2)/surge(1e8,2),2);assert.equal(surge(1e8,0),0);assert.equal(surge(0,3),0)
  // a tenth of the fall grinds stone at 47 kJ a kilogram; that dust is the weight that drives the front, dr/dt = 1.19 root(g'h), h = V/(pi r r)
  const E=1.5e8,push=I.laws.FALL*(.1*E/47e3)/1.2;let r=.01;for(let t=0;t<3;t+=1e-4)r+=1.19*Math.sqrt(push/PI)/r*1e-4;near(surge(E,3),r,.01)
})
test('a falling tower throws a skirt of dust along the ground, all the way round',()=>{
  const fall={type:'topple',mat:1,blocks:900,tall:100,at:[0,6,0]},E=I.energyOf(fall),pen=feed(I.ink(),500,{50:[fall]}),{out}=drawn(pen,470,from([0,70,130],[0,6,0])),reach=I.laws.surge(.9*E,3.5-Math.sqrt(12/I.laws.FALL)),low=out.filter(q=>q[7]===5&&q[1]<reach*.5)
  for(let k=0;k<8;k++){const way=[Math.sin(k*PI/4),Math.cos(k*PI/4)],far=Math.max(...low.map(q=>q[0]*way[0]+q[2]*way[1]+q[6]));assert.ok(far>reach*.75,`way ${k}: ${far} of ${reach}`);assert.ok(far<reach*1.6,`way ${k}: ${far} of ${reach}`)}
  assert.ok(low.every(q=>q[1]>=0));near(pen.s.marks.reduce((a,m)=>a+m.adds.at(-1)[1],0),E,1e-9) // the fall is spent once
})

test('eight times the fuel is a fire twice as wide',()=>{
  const wide=energy=>{const pen=feed(I.ink(),100,{50:[{type:'burn',at:[0,60,0],by:1,energy,chips:4}]});for(const m of pen.s.marks)if(m.kind!=='fire')m.gone=50
    const {out}=drawn(pen,75,from([0,60,120],[0,60,0]));assert.ok(out.length>10);return Math.max(...out.map(q=>Math.max(q[0],q[3])+q[6]))-Math.min(...out.map(q=>Math.min(q[0],q[3])-q[6]))}
  near(wide(3.2e7)/wide(4e6),2,.2)
})

test('the curtain has folds and an uneven lip: it is thrown water, not a bucket',()=>{
  for(const seed of [1,2,3,4]){const {out}=drawn(feed(I.ink({seed}),200,{50:[{type:'splash',at:[0,1.5,0],by:0,speed:145}]}),108,from([0,9,26],[0,3,0]))
    const near=out.filter(q=>q[2]>.5&&q[5]>.5&&q[9]>q[8]*1.5&&q[9]>.12),tones=new Set(near.map(q=>q[9].toFixed(3)));assert.ok(tones.size>=2,`seed ${seed}: ${tones.size} tone`)
    const lip=new Map();for(const q of near){const k=Math.floor(Math.max(-5,Math.min(5,q[3]))*.8);lip.set(k,Math.max(lip.get(k)??0,q[1]+q[6],q[4]+q[6]))}const h=[...lip.values()];assert.ok(Math.min(...h)<Math.max(...h)*.8,`seed ${seed}: ${h.map(x=>x.toFixed(1))}`)}
})

// ------------------------------------------------------------- two to forty bodies
const crowd=(n,side=i=>i%2,v=()=>[0,0,0])=>()=>Array.from({length:n},(_,i)=>({...body([(i%8-3.5)*5,30+Math.floor(i/8)*5,0],v(i)),side:side(i),mass:400}))
const hued=(pen,t,cam)=>drawn(pen,t,cam).out.map(q=>q.map(x=>+x.toFixed(6))),blowBy=(by,f,more={})=>{const pen=feed(I.ink(),120,{100:[{type:'hit',at:[0,60,0],by,energy:9e6,...more}]},{f});return {pen,out:hued(pen,104,from([0,60,50],[0,60,0]))}}
test('a blow by any of forty is drawn, in the colour of its side',()=>{
  const teal=blowBy(0,crowd(4)),red=blowBy(1,crowd(4)),late=blowBy(38,crowd(40)),other=blowBy(37,crowd(40)),third=blowBy(2,crowd(6,i=>i%3))
  for(const q of [teal,red,late,other,third]){assert.equal(q.pen.s.refused,0);assert.ok(q.out.length>20)}
  const paint=q=>new Set(q.out.map(x=>x.slice(8,11).join())),same=(a,b)=>assert.deepEqual([...paint(a)].sort(),[...paint(b)].sort())
  same(teal,late);same(red,other);assert.notDeepEqual([...paint(teal)].sort(),[...paint(red)].sort());for(const q of [teal,red])assert.notDeepEqual([...paint(third)].sort(),[...paint(q)].sort(),'a third side borrows nobody’s colour')
  const ghost=feed(I.ink(),3,{2:[{...big,by:4},{...big,by:1.5},{...big,by:-2},{...big,by:'1'}]},{f:crowd(4)});assert.equal(ghost.s.refused,4,'a body that is not here strikes nobody');assert.equal(ghost.s.marks.length,0)
  const loose=feed(I.ink(),3,{2:[{type:'pelt',at:[0,40,0],by:-1,to:2,mat:6}]},{f:crowd(4)});assert.equal(loose.s.refused,0);assert.ok(loose.s.marks.length>0,'a stone nobody threw still hits')
})
test('a blow given back wears the colour of the one who gave it back',()=>{
  const hues=(e,n)=>feed(I.ink(),3,{2:[{at:[0,40,0],energy:9e6,type:'spring',...e}]},{f:crowd(n)}).s.marks.map(m=>m.hue)
  assert.ok(hues({by:0},2).every(h=>h===1));assert.ok(hues({by:0,to:6},8).every(h=>h===0),'two of one side');assert.ok(hues({by:0,to:7},8).every(h=>h===1))
})
test('two bodies that collide, a throw, a torn wall and a thrown one each have the energy the arena gave them',()=>{
  const {energyOf}=I;for(const type of ['bump','fling','tear'])assert.equal(energyOf({type,energy:4e6}),4e6)
  near(energyOf({type:'slam',mat:1,blocks:30,speed:90}),30*.5*200*90**2,.01);near(energyOf({type:'splash',speed:100},4000),.5*4000*1e4,.01);near(energyOf({type:'crash',speed:100},4000),10*energyOf({type:'crash',speed:100}),.01)
  const fell=mass=>feed(I.ink(),3,{2:[{type:'splash',at:[0,1.5,0],by:0,speed:100}]},{f:()=>[{...body([0,2,0]),mass},body([9,40,0])]}).s.marks[0].adds[0][1];near(fell(4000),10*fell(400),.01);for(const odd of [NaN,-4,0,Infinity,'9'])assert.equal(fell(odd),fell(400),'a mass that makes no sense is the usual one')
  const kinds=e=>feed(I.ink(),3,{2:[{at:[0,40,0],by:3,to:5,...e}]},{f:crowd(8)}).s
  for(const [e,want] of [[{type:'bump',energy:4e6,speed:150},['impact','ring','spark']],[{type:'fling',energy:9e6,speed:120},['ring']],[{type:'tear',energy:3e6,mat:1,blocks:30},['dust','shard']],[{type:'slam',mat:1,blocks:30,speed:90},['dust','ring','spark']]]){const s=kinds(e);assert.equal(s.refused,0);assert.deepEqual(s.marks.map(m=>m.kind).sort(),want,e.type)}
  for(const type of ['grab','reach','slip','strain','drive','out']){const s=kinds({type});assert.equal(s.refused,0,type);assert.equal(s.marks.length,0,type)}
})
test('in a crowd the nearest six who race leave lines, and the rest leave none',()=>{
  const race=n=>(tick,time)=>Array.from({length:n},(_,i)=>({x:[150*(time-1),40,-i*12],v:[150,0,0],side:i%2,mass:400})),cam=from([-10,46,40],[-10,40,-60]),lines=n=>drawn(feed(I.ink(),120,{},{f:race(n)}),120,cam).out
  const of=out=>new Set(out.map(q=>Math.round(-q[2]/12))),one=of(lines(1)),all=of(lines(40));assert.deepEqual([...one],[0]);assert.deepEqual([...all].sort(),[0,1,2,3,4,5]);assert.ok(lines(40).length<=lines(6).length*1.05)
})
test('no cloud stands in front of any of the nearest fighters in a crowd',()=>{
  const eye=[0,34,50],eight=crowd(8),f=()=>[...Array.from({length:20},(_,i)=>({...body([i*9-90,20,-150]),side:i%2})),...eight()],cam=from(eye,[0,30,0]),pen=feed(I.ink(),160,{50:[{...dusty,at:[0,30,16],blocks:60,speed:70},{...dusty,at:[12,31,14],blocks:60,speed:70}]},{f});let front=0
  for(let t=60;t<160;t+=10)for(const s of drawn(pen,t,cam).out)if(s[6]>.35)for(const {x} of eight()){const d=x.map((v,k)=>v-eye[k]),l=Math.hypot(...d),n=d.map(v=>v/l),p=[0,1,2].map(k=>s[k]-eye[k]),along=p[0]*n[0]+p[1]*n[1]+p[2]*n[2];if(along>l-1||along<1)continue;front++;assert.ok(Math.hypot(...p.map((v,k)=>v-n[k]*along))-s[6]>=along/l*.6,`tick ${t}`)}
  assert.ok(front>50)
})

test('in a crowd the lens chooses: heavier blows behind it never take the place of the one in front',()=>{
  const cam=from([0,60,50],[0,60,0]),front=[{type:'hit',at:[0,60,0],by:0,energy:5e6},{...dusty,at:[0,50,-20]}],behind=Array.from({length:14},(_,i)=>[{type:'hit',at:[i*30-200,60,300],by:1,energy:5e7},{...dusty,at:[i*30-200,6,300],blocks:400,speed:60}]).flat()
  const out=e=>drawn(feed(I.ink(),130,{100:e},{f:crowd(8)}),110,cam).out.length,alone=out(front);assert.ok(alone>40);assert.ok(out([...behind,...front])>=alone*.95,`${out([...behind,...front])} of ${alone}`)
  const many=Array.from({length:12},(_,i)=>({type:'hit',at:[(i-6)*9,60,-i*6],by:0,energy:9e6})),pen=feed(I.ink(),130,{100:many},{f:crowd(8)});assert.ok(drawn(pen,103,cam).out.length<=2.4*drawn(feed(I.ink(),130,{100:[many[6]]},{f:crowd(8)}),103,cam).out.length+200,'still a few strong drawings')
})
test('a cloud makes way for the eight nearest fighters, and not for a crowd far behind it',()=>{
  const eight=Array.from({length:8},(_,i)=>({...body([i%2?-30-i:30+i,30,0]),side:i%2})),rest=Array.from({length:32},(_,i)=>({...body([(i%8-3.5)*6,22+Math.floor(i/8)*6,-160]),side:i%2})),cam=from([0,34,50],[0,30,0]),out=f=>hued(feed(I.ink(),120,{50:[{...dusty,at:[0,30,0],blocks:60,speed:70}]},{f:()=>f}),100,cam)
  const near=out(eight);assert.ok(near.length>8);assert.deepEqual(out([...eight,...rest]),near)
})

// ------------------------------------------------------------- what a real fight costs
const {arena}=await import('./arena.mjs')
const W=64,H=36,ninth=(x,y)=>Math.floor(y/H*3)*3+Math.floor(x/W*3)
// Fly a camera round two minds that fight, and paint every stroke on a small sheet of paper: how often each bit of it is painted, and how bright it ends up.
function filmed(seed,secs,{fighters,...options}={}){
  const a=arena({seed,minds:[true,true],...(fighters?{fighters}:{})}),pen=I.ink({seed,...options}),frames=[];let watch=[0,1],cut=1
  for(let t=1;t<=secs*120;t++){a.step([]);pen.feed(a.s);if(t>=cut)for(const e of a.s.events)if(e.type==='hit'&&e.to>=0&&e.by>=0){watch=[e.by,e.to];cut=t+90} // in a crowd, go to a blow and stay for three quarters of a second
    if(t%5)continue
    const [p,q]=watch.map(i=>a.s.f[i].x),mid=p.map((v,k)=>(v+q[k])/2),gap=Math.hypot(...p.map((v,k)=>v-q[k])),d=Math.max(14,gap*1.1),turn=t/900,cam=from([mid[0]+Math.sin(turn)*d,mid[1]+d*.25,mid[2]+Math.cos(turn)*d],mid,{pix:1/720}),{eye,f,r}=cam,u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],K=H/2/Math.tan(.5)
    const {out}=drawn(pen,a.s.tick,cam),light=new Float32Array(W*H);let painted=0,lost=0
    for(const s of out){const at=i=>{const v=[s[i]-eye[0],s[i+1]-eye[1],s[i+2]-eye[2]],z=v[0]*f[0]+v[1]*f[1]+v[2]*f[2];return [v[0]*r[0]+v[1]*r[1]+v[2]*r[2],v[0]*u[0]+v[1]*u[1]+v[2]*u[2],z]};const A=at(0),B=at(3);if(A[2]<.3&&B[2]<.3){lost++;continue}
      const cut=(P,Q)=>P[2]>=.3?P:P.map((v,i)=>v+(Q[i]-v)*(.3-P[2])/(Q[2]-P[2])),to=P=>[W/2+P[0]/P[2]*K,H/2-P[1]/P[2]*K],C=cut(A,B),D=cut(B,A),c=to(C),e=to(D),wide=[s[6]*K/C[2],s[6]*K/D[2]],w=Math.max(...wide),dx=e[0]-c[0],dy=e[1]-c[1],ll=dx*dx+dy*dy;let on=0
      const lum=s[8]*.21+s[9]*.72+s[10]*.07;for(let y=Math.max(0,Math.floor(Math.min(c[1],e[1])-w));y<Math.min(H,Math.max(c[1],e[1])+w);y++)for(let x=Math.max(0,Math.floor(Math.min(c[0],e[0])-w));x<Math.min(W,Math.max(c[0],e[0])+w);x++){const k=ll?Math.max(0,Math.min(1,((x+.5-c[0])*dx+(y+.5-c[1])*dy)/ll)):0;if(Math.hypot(x+.5-c[0]-dx*k,y+.5-c[1]-dy*k)<Math.max(wide[0]+(wide[1]-wide[0])*k,.5)){on=1;if(w>=.5){painted++;light[y*W+x]=lum}}}
      if(!on&&Math.min(c[0],e[0])-w>W+2||Math.max(c[0],e[0])+w<-2||Math.min(c[1],e[1])-w>H+2||Math.max(c[1],e[1])+w<-2)lost++
    }
    const bright=new Float32Array(9);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(light[y*W+x]>.8)bright[ninth(x,y)]+=9/W/H
    frames.push({t,n:out.length,screens:painted/W/H,lost,bright})}
  frames.refused=pen.s.refused;return frames
}
const share=(list,p)=>[...list].sort((a,b)=>a-b)[Math.min(list.length-1,Math.floor(p*list.length))]
const films={21:filmed(21,20),9:filmed(9,20),4:filmed(4,20,{phone:true})}
test('a real fight costs few strokes and little paint, on a desk and on a phone',()=>{
  for(const [seed,f] of Object.entries(films)){const n=f.map(x=>x.n),s=f.map(x=>x.screens),phone=seed==='4';assert.ok(Math.max(...n)<=(phone?1000:1800),`seed ${seed}: ${Math.max(...n)} strokes`);assert.ok(share(s,.95)<(phone?1.5:2.5)&&Math.max(...s)<(phone?2.5:4),`seed ${seed}: ${share(s,.5).toFixed(2)} ${share(s,.95).toFixed(2)} ${Math.max(...s).toFixed(2)} screens`)}
})
test('no stroke is sent that the lens cannot see',()=>{for(const f of Object.values(films)){const lost=f.reduce((a,x)=>a+x.lost,0),all=f.reduce((a,x)=>a+x.n,0);assert.ok(lost<all*.02,`${lost} of ${all}`)}})
test('a real fight never flashes any ninth of the picture more than three times in a second',()=>{
  for(const [seed,f] of Object.entries(films))for(let k=0;k<9;k++){const ups=[];let on=false;for(const x of f){const now=x.bright[k]>.25;if(now&&!on)ups.push(x.t);on=now}for(let i=3;i<ups.length;i++)assert.ok(ups[i]-ups[i-3]>=120,`seed ${seed}, ninth ${k}: ${ups.slice(i-3,i+1)}`)}
})
const crowds=arena({fighters:[{side:'a'},{side:'a'},{side:'b'}]}).s.f.length===3 // an older arena holds two and ignores the rest
for(const [seed,secs,count] of [[4,6,16],[9,5,40]])test(`a real fight of ${count} draws every blow, inside the same budget and the same three flashes`,{skip:!crowds&&'this arena holds two bodies'},()=>{
  const f=filmed(seed,secs,{fighters:Array.from({length:count},(_,i)=>({side:i%2?'east':'west'}))}),n=f.map(x=>x.n),s=f.map(x=>x.screens)
  assert.equal(f.refused,0);assert.ok(Math.max(...n)<=2400,`${Math.max(...n)} strokes`);assert.ok(share(s,.95)<2.5&&Math.max(...s)<4,`${share(s,.5).toFixed(2)} ${share(s,.95).toFixed(2)} ${Math.max(...s).toFixed(2)} screens`)
  let seen=0;for(let k=0;k<9;k++){const ups=[];let on=false;for(const x of f){const now=x.bright[k]>.25;if(now&&!on)ups.push(x.t);on=now}seen+=ups.length;for(let i=3;i<ups.length;i++)assert.ok(ups[i]-ups[i-3]>=120,`ninth ${k}: ${ups.slice(i-3,i+1)}`)}assert.ok(seen>0,'the film saw a flash at all')
})
