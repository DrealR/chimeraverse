// The body goes first: on one scripted fighter, so it is known to the step when the push begins.
import test from 'node:test'
import assert from 'node:assert/strict'
import {behind} from './behind.mjs'
import {course,front,will,eager,FIRST,RULES} from './first.mjs'
import {play} from './fixture.mjs'
RULES.upto=1 // this rule alone
const SCALE=[1.023,.989]
const START=150,go=k=>k<START?[0,0,0]:[58,0,0]
const first=(o,f)=>o.find(f)?.tick??1e9
test('whoever is not a copy is drawn as before, to the last digit',()=>{const a=play({way:go,copy:false});FIRST.on=false;const b=play({way:go,copy:false});FIRST.on=true;assert.deepEqual(a,b);const f={v:[1,2,3],face:[0,0,1]};assert.equal(eager(f),f);assert.equal(will(f,1).load,0)})
test('they load 80 to 200 ms before the first bit of speed, and stretch while it grows',()=>{for(const kind of [0,1,2,3]){const o=play({way:go,kind}),t0=first(o,q=>q.v[0]>.01),l=first(o,q=>q.load>.25),peak=Math.max(...o.map(q=>q.load)),lead=(t0-l)/120*1000
  assert.ok(lead>=80&&lead<=200,'kind '+kind+' loads '+lead.toFixed(0)+' ms ahead');assert.ok(peak>.6,'loaded only '+peak);const e=o.find(q=>q.v[0]>25);assert.ok(e.go>.5&&e.load<.35,'at 25 m/s go '+e.go+' load '+e.load)}})
test('the pose already shows the speed that comes, every weight in its own time',()=>{const leads=[300,400,900].map(mass=>{const o=play({way:go,mass}),at=k=>first(o,q=>q[k]>20||q[k][0]>20);return at('v')-at('early')});assert.ok(leads.every(l=>l>=4&&l<=20),'steps ahead '+leads)})
test('the hips go back and down first, then ahead; the knees fold and then push out',()=>{const o=play({way:go}),rest=o.filter(q=>q.tick>70&&q.tick<START-24),mid=(a,k)=>a.reduce((s,q)=>s+q.belt[k],0)/a.length,x=mid(rest,0),y=mid(rest,1),load=o.filter(q=>q.load>.6),push=o.filter(q=>q.go>.6&&q.load<.2)
  assert.ok(Math.min(...load.map(q=>q.belt[0]))<x-.12);assert.ok(Math.min(...load.map(q=>q.belt[1]))<y-.08);const r=a=>a.reduce((s,q)=>s+q.reach[0]+q.reach[1],0)/a.length;assert.ok(r(load)<r(rest)-.25,'knees '+r(load)+' '+r(rest));assert.ok(r(push)>r(load)+.5,'push '+r(push)+' '+r(load))})
test('every bone keeps its length',()=>{for(const kind of [0,1,2,3]){const o=play({way:k=>k<100?[0,0,0]:k<150?[58,0,0]:k<200?[-40,20,30]:[0,-50,0],kind}),a=o[20],rest=play({way:k=>k<100?[0,0,0]:k<150?[58,0,0]:k<200?[-40,20,30]:[0,-50,0],kind,copy:false}),give=[0,1,2].map(i=>Math.max(...rest.map(q=>Math.abs(q.trunk[i]-a.trunk[i]))));for(const q of o){q.legs.forEach((l,i)=>assert.ok(Math.abs(l-SCALE[i%2])<.012,'leg '+l));q.trunk.forEach((l,i)=>assert.ok(Math.abs(l-a.trunk[i])<give[i]+.05,'trunk '+i+' '+l+' '+a.trunk[i]+' today '+give[i]));for(const [u,d] of q.arms)assert.ok(Math.abs(u-1)<.02&&Math.abs(d-1)<.02,'arm '+u+' '+d)}}})
test('nobody knows of a blow before it lands',()=>{const way=()=>[0,0,0],a=play({way,blow:170}),b=play({way});a.forEach((q,n)=>{if(q.tick<170)assert.deepEqual(q,b[n])});assert.ok(a.some(q=>q.tick>171&&q.v[0]<-20))})
test('nothing jumps: no joint of the trunk moves faster than a body can',()=>{const o=play({way:go});for(let n=30;n<o.length;n++)for(let k=0;k<3;k++){assert.ok(Math.abs(o[n].belt[k]-o[n-1].belt[k])<.12,'belt jumps '+(o[n].belt[k]-o[n-1].belt[k])+' at '+o[n].tick)}})
test('heavy ones take longer to load than light ones',()=>{const t=m=>{const o=play({way:go,mass:m});return first(o,q=>q.load>.5)};assert.ok(t(490)<=t(330))})
test('people: the same rules on their bones, no length changes and every child hangs where its parent turned',async()=>{
  const {up,down}=await import('./people.mjs'),{lean}=await import('./first.mjs'),{rest,BONES,LINKS,spin}=await import('../pose.mjs')
  for(const kind of ['aster','oro','chai','mei','ra'])for(const [load,go] of [[1,0],[0,1],[.5,.5]])for(const u of [[1,0,0],[0,1,0],[-.6,-.5,.62],[0,-1,0]]){
    const R=rest(kind),b=new Float64Array(112),q0=[.13,.2,-.1,Math.sqrt(1-.0169-.04-.01)]
    BONES.forEach((n,i)=>{const p=LINKS[n],o=p?spin(q0,R[n].at):R[n].at,j=p?BONES.indexOf(p)*7:-1;for(let k=0;k<3;k++)b[i*7+k]=o[k]+(p?b[j+k]:0);for(let k=0;k<4;k++)b[i*7+3+k]=q0[k]})
    const before=b.slice(),held={bone:b,hand:[b[56]+.1,b[57]-.1,b[58]],tip:[b[56],b[57],b[58]+3]};lean(up(b),{load,go,u,look:0},{s:1,yaw:.3});down(b,held)
    let most=0
    for(const [n,p] of Object.entries(LINKS)){const i=BONES.indexOf(n)*7;assert.ok(Math.abs(Math.hypot(b[i+3],b[i+4],b[i+5],b[i+6])-1)<1e-6);if(!p)continue;const j=BONES.indexOf(p)*7,l=a=>Math.hypot(a[i]-a[j],a[i+1]-a[j+1],a[i+2]-a[j+2])
      const slack=/ankle|wrist|knee|elbow/.test(n)?.012:.12;assert.ok(Math.abs(l(b)-l(before))<slack,kind+' '+n+' '+(l(b)-l(before)));const o=spin([b[j+3],b[j+4],b[j+5],b[j+6]],R[n].at);if(!/shoulder|hip|back|chest/.test(n))assert.ok(Math.hypot(b[j]+o[0]-b[i],b[j+1]+o[1]-b[i+1],b[j+2]+o[2]-b[i+2])<.03,kind+' '+n+' does not hang on '+p);most=Math.max(most,Math.hypot(b[i]-before[i],b[i+1]-before[i+1],b[i+2]-before[i+2]))}
    assert.ok(most>.28*Math.max(load,go),'nothing moved '+most);assert.ok(Math.abs(Math.hypot(...held.tip.map((v,k)=>v-held.hand[k]))-Math.hypot(...[0,0,3].map((v,k)=>v-[.1,-.1,0][k])))<1e-6)
  }
})

test('who flies fast turns into the path, who hovers or strikes faces the foe',()=>{
  const run=(v,act=null,far=60)=>{const mk=i=>({i,x:[0,60,0],v:[0,0,0],mass:400,face:[0,0,1],down:0,act:null,heldBy:[],out:false,guard:-1,target:1-i,struck:null}),a=mk(0),b=mk(1);b.x=[0,60,far];const s={tick:0,time:0,f:[a,b],events:[],dirty:new Set},live={s,seat:-1,result:null,told:[],hands:[],stats:[],step(){s.tick++;s.time+=1/120;const w=s.tick>60?v:[0,0,0];for(let k=0;k<3;k++){a.v[k]+=Math.max(-3,Math.min(3,w[k]-a.v[k]));a.x[k]+=a.v[k]/120;b.x[k]+=a.v[k]/120}a.act=act?.(s.tick)??null}},g=behind(live),o=[];let last=0;for(let k=0;k<300;k++){g.step();if(k%2)continue;const p=g.s.f[0],c=course(p,g.s.time,0);assert.ok(Math.abs(c-last)<.24,'whips '+(c-last));last=c;o.push([g.s.tick,c,p.v[0],g.s.f[1]])}return {o,g}}
  const side=run([60,0,0]).o;assert.ok(Math.abs(side.at(-1)[1]-Math.PI/2)<.1,'side '+side.at(-1)[1]);assert.ok(side.find(q=>q[1]>.15)[0]<=side.find(q=>q[2]>30)[0]+6,'too late')
  assert.ok(Math.abs(Math.abs(run([0,0,-60]).o.at(-1)[1])-Math.PI)<.15,'backwards');assert.ok(Math.abs(run([10,0,0]).o.at(-1)[1])<.02,'hovering');assert.ok(Math.abs(run([60,0,0],null,4).o.at(-1)[1])<.02,'hand to hand')
  const hit=run([60,0,0],k=>k>200?{live:false,age:0}:null).o;assert.ok(Math.abs(hit.find(q=>q[0]>=200)[1])<1.2,'faces the foe too late');assert.ok(Math.abs(hit.at(-1)[1])<.05)
  const {g}=run([60,0,0]),p=g.s.f[0],w=front(p,p,g.s.f[1],g.s.time);assert.ok(w.x[0]-p.x[0]>50&&Math.abs(w.x[2]-p.x[2])<9);const f={x:[0,0,0],face:[0,0,1]},foe={x:[0,0,9]};assert.equal(front(f,f,foe,1),foe)})
test('who flies flat rears up to brake and never folds head down',()=>{for(const [fast,pull] of [[58,300],[240,1500]])for(const kind of [0,1,2,3]){const way=k=>k<30?[0,0,0]:k<200?[0,0,fast]:[0,0,0],o=play({way,kind,pull}),b=(FIRST.on=false,play({way,kind,pull}));FIRST.on=true
  const rise=o.map((q,n)=>({t:q.tick,load:q.load,by:(q.top[1]-q.belt[1])-(b[n].top[1]-b[n].belt[1])})).filter(q=>q.t>170&&q.load>.4);assert.ok(rise.length>4);assert.ok(Math.min(...rise.map(q=>q.by))>-.06,'kind '+kind+' at '+fast+' head goes down '+Math.min(...rise.map(q=>q.by)))}})
