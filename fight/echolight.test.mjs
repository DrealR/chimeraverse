import assert from 'node:assert/strict';import test from 'node:test'
import {makeEchoLight,tells,ago} from './echolight.mjs'
import {makeClockLight,words,NOTES} from './clocklight.mjs'
import {arena,STEP} from './arena.mjs'
import {GRAIN} from './seconds.mjs'
import {SLOTS} from './flesh/body.mjs'
const still=()=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null}),len=a=>Math.hypot(...a)
const bones=x=>{const n=Object.keys(SLOTS).length*8,b=new Float32Array(n);for(const [name,i] of Object.entries(SLOTS)){b[i*8]=name.endsWith('A')?.4:name.endsWith('B')?-.4:0;b[i*8+1]=x+i*.05;b[i*8+7]=1}return b}
// A fight that is really fought, with a page that only counts what is drawn.
const page=({calm=false,me=0,d=3,eye=[0,190,-20]}={})=>{
  const a=arena({seed:5,minds:[false,false],pours:true,whole:true,might:true,force:true,tempo:true}),s=a.s,light=makeClockLight({calm}),out=[];let puts=0,shells=0
  for(const f of s.f)f.charge=4e7;const b=s.tempo.secs;b.hand[0]+=8*GRAIN;b.lent[1]+=8*GRAIN;b.own[1]-=8*GRAIN
  const puppets=s.f.map(()=>({kind:'x',rig:{bones:bones(0)},health:1,hand:[0,0,0],tip:[0,0,0]})),pen={glow:(...g)=>{assert.ok(g.every(v=>typeof v!=='number'||Number.isFinite(v)),'a number');out.push(g)},shell:()=>shells++},view={flesh:{put:()=>puts++}},notes=[]
  const draw=(time=s.time,from=eye)=>{out.length=puts=shells=0;puppets.forEach((p,i)=>{p.hand=[s.f[i].x[0]+.5,s.f[i].x[1]+1,s.f[i].x[2]];p.tip=[p.hand[0],p.hand[1]+1,p.hand[2]]});light.draw(view,pen,{me,s,law:a.clock(),at:i=>s.f[i].x,puppets,hue:()=>[1,1,1],hold:()=>({has:-1}),dt:1/60,lag:1,step:STEP,time,eye:from});return {n:out.length,puts,shells,all:out.map(g=>[...g])}}
  const go=(sec,hands=()=>({...still(),move:[1,0,0]}))=>{let last=null;for(let n=0;n<Math.round(sec/STEP);n++){a.step([hands(n),still()]);for(const e of s.events){light.hear(e);notes.push(e)}if(n%2)last=draw()}return last}
  s.f[0].x=[-60,190,-60];s.f[1].x=[0,190,160];go(d+1.4);return {a,s,light,go,draw,notes,out:()=>go(1.3,n=>({...still(),move:[1,0,0],...(n<[0,29,0,70,0,0,0,0,0,0,118][d]?{late:true}:null)}))}
}
test('the echo is drawn as light only: no body, no lamp, and only while it is out',()=>{
  const p=page(),before=p.draw().n,o=p.out();assert.ok(p.s.tempo.st[0].late);assert.equal(o.puts,0,'no body of flesh and plates');assert.ok(o.n>before+10,'and it is there');const x=p.s.tempo.st[0].late.x;assert.ok(o.all.some(g=>len([0,1,2].map(k=>g[0][k]-x[k]))<3),'where it is')
  p.go(8);assert.equal(p.s.tempo.st[0].late,null);assert.ok(p.draw().n<=before+1,'and gone with its seconds')
})
test('it reads as a person: the chest is broader than the arms, the head has a bright middle, near and far',()=>{
  for(const eye of [[0,190,-20],[0,420,-260]]){
    const p=page({me:1,eye}),o=p.out(),x=p.s.tempo.st[0].late.x,at=n=>{const b=bones(0),i=SLOTS[n]*8;return [0,1,2].map(k=>x[k]+b[i+k])},near=(a,b)=>len([0,1,2].map(k=>a[k]-b[k]))<.06,neck=[0,1,2].map(k=>(at('shoulderA')[k]+at('shoulderB')[k])/2),spot=n=>n==='neck'?neck:at(n),limb=(m,n)=>o.all.filter(g=>near(g[0],spot(m))&&near(g[1],spot(n))),wide=l=>Math.max(...l.map(g=>g[2])),lit=g=>g[4]+g[5]+g[6]
    const chest=limb('pelvis','neck'),arm=limb('elbowA','wristA'),thigh=limb('hipA','kneeA'),head=o.all.filter(g=>near(g[0],at('head'))&&near(g[1],at('head')));assert.ok(chest.length&&arm.length&&thigh.length);for(const [m,n] of [['shoulderA','shoulderB'],['hipA','shoulderA'],['hipB','shoulderB'],['neck','head']])assert.ok(limb(m,n).length,`a trunk between hips and shoulders: ${m} ${n}`)
    assert.ok(wide(chest)>1.9*wide(arm),`chest ${wide(chest)} arm ${wide(arm)}`);assert.ok(wide(thigh)>1.2*wide(arm),'thigh');assert.ok(head.length>=2,'a glow and a middle');const mid=head.reduce((a,b)=>b[2]<a[2]?b:a);assert.ok(lit(mid)>lit(chest[0]),'the head is the brightest');assert.ok(o.all.filter(g=>len([0,1,2].map(k=>g[0][k]-x[k]))<4).every(g=>lit(g)<=9),'nothing in it glares')
  }
})
test('what is only yours, the way to it and its seconds, nobody else is shown: they see a light and have to look',()=>{const mine=page({me:0}).out().n,theirs=page({me:1}).out().n;assert.ok(theirs>10&&mine>theirs+12,`${mine} ${theirs}`)})
test('far away you still find your own: the ring of its seconds keeps its size on the screen up to 200 m, and never covers it when it is near',()=>{
  const angle=away=>{const p=page({me:0});p.out();const e=p.s.tempo.st[0].late,at=e.x,q=p.draw(p.s.time,[at[0],at[1],at[2]-away]);const far=q.all.filter(g=>g[3]===0).map(g=>Math.max(len([0,1,2].map(k=>g[0][k]-at[k])),0)).filter(l=>l<12);return Math.max(...far)/away}
  const near=angle(20),mid=angle(100),wide=angle(200);assert.ok(mid>.035&&wide>.035,`${near} ${mid} ${wide}`);assert.ok(Math.max(near,mid,wide)<.09&&angle(8)*8<4,`and no bigger than it has to be: ${wide} ${angle(8)*8}`)
})
test('ten seconds late it still stands as you stood then, and one frame stays cheap',()=>{
  const p=page({d:10}),o=p.out(),e=p.s.tempo.st[0].late;assert.equal(e.d,10);const to=new Float32Array(bones(0).length);assert.ok(p.light.stood(0,p.s.time-e.lag,to));assert.ok(Math.abs(p.light.stood(0,p.s.time-e.lag,to).time-(p.s.time-e.lag))<.05,'that very moment')
  assert.ok(o.n<230,'strokes: '+o.n);const t=performance.now();for(let n=0;n<300;n++)p.draw();const ms=(performance.now()-t)/300;assert.ok(ms<1.2,ms.toFixed(3)+' ms a picture')
})
test('calm: the same figure, and nothing in it moves by itself',()=>{
  const p=page({calm:true}),o=p.out();assert.ok(o.n>10);const a=p.draw(1),b=p.draw(3.7);const at=q=>q.all.map(g=>[g[0],g[1]]);assert.deepEqual(at(a),at(b))
})
test('no light changes more than three times a second: what goes and comes takes its time',()=>{
  const p=page(),b=[];for(let n=0;n<135;n++){const q=p.go(1/60,()=>({...still(),move:[1,0,0],...(n<15?{late:true}:null)}));const e=p.s.tempo.st[0].late;if(!e)continue;const near=q.all.filter(g=>len([0,1,2].map(k=>g[0][k]-e.x[k]))<3);b.push(near.reduce((k,g)=>k+g[4]+g[5]+g[6],0))}
  const full=Math.max(...b),first=b.findIndex(v=>v>0),up=b.findIndex(v=>v>.9*full)-first;assert.ok(up>=10,'it comes in a sixth of a second at least, in pictures: '+up)
  let turns=0,way=0;for(let n=1;n<b.length;n++){const d=b[n]-b[n-1];if(Math.abs(d)>.12*Math.max(...b)){const w=Math.sign(d);if(w!==way&&way)turns++;way=w}}assert.ok(b.length>80);assert.ok(turns<=6,'in two seconds: '+turns)
})
test('few words, plain ones, and each part says the right seconds',()=>{
  const me={me:0,mine:true,who:['A','B']};assert.equal(ago(1),'One second ago');assert.equal(ago(3),'Three seconds ago');assert.equal(ago(10),'Ten seconds ago')
  for(const e of [{part:'late',by:0,late:3},{part:'later',by:0,late:10},{part:'home',by:0,left:3.2},{part:'home',by:0,left:0},{part:'spent',by:0},{part:'through',by:1,to:0},{part:'through',by:0,to:1},{part:'late',by:1,to:0,late:1}]){const w=words({type:'again',...e},me);assert.ok(w&&w[0].length<=64&&w[1]<=3,JSON.stringify([e,w]))}
  assert.match(words({type:'again',part:'late',by:0,late:3},me)[0],/3 s/);assert.match(words({type:'again',part:'there',by:0,plates:0,long:10},me)[0],/^Ten seconds ago/);assert.match(words({type:'again',part:'there',by:0,plates:2,long:3},me)[0],/^Three seconds ago, and 2 plates/)
  assert.equal(words({type:'again',part:'late',by:1,to:2,late:1},me),null,'not everybody has to hear everything');for(const k of ['late','home','spent','through'])assert.ok(NOTES.again[k].length>1);assert.equal(tells({type:'again',part:'hit',by:0,to:1},me),null);assert.ok(makeEchoLight({}))
})
