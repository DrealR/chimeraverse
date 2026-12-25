// The moment of a gift: the slow breath, who stands under which name, the bar cut in shares, and the two manners in the law.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,FULL} from './arena.mjs'
import {IN,BORN,BESIDE,GOES,MANNER} from './more.mjs'
import {OWNS} from './own.mjs'
import {begin,step as arm,PLACES} from './freelook.mjs'
import {makeGiftShow,paceAt,saysOver,sharesOf,SLOW,BACK,LASTS,ROOM} from './giftshow.mjs'
const still={move:[0,0,0],boost:false,stroke:null,guard:false,power:null},press={...still,own:true},who=['Reemy','Aster','Oro']
const open=(owns=['reemy','aster'])=>{const a=arena({seed:7,whole:true,pours:true,might:true,minds:owns.map(()=>false),owns});a.s.f.forEach((f,i)=>{f.x=[i*30,90,0];f.v=[0,0,0];f.p=[0,0,0];f.charge=3e7});a.forget();return a}
const run=(a,n,u,each=()=>{})=>{const E=[];for(let i=0;i<n;i++){a.step(typeof u==='function'?u(i):u??a.s.f.map(()=>still));E.push(...a.s.events);each()}return E}
test('the picture slows at once, stays slow for a breath and comes back without a jump',()=>{
  assert.equal(paceAt(-1,.6),1);assert.equal(paceAt(0,.6),SLOW);let was=SLOW;for(let t=.59;t<.6+BACK+.1;t+=1/120){const v=paceAt(t,.6);assert.ok(v>=was-1e-9&&v-was<.06,`${t}`);was=v}assert.equal(was,1)
  const g=makeGiftShow({document:null}),me=0,ctx={me,mine:true,who},secs=()=>{let n=0;g.hear({type:'more',part:'split',by:0,to:-1},ctx);while(g.time<1&&n<600){g.step(1/60,true);n++}return n/60}
  const l=LASTS.map(secs);assert.ok(l[0]<=1.05&&l[0]>.8,`${l}`);assert.ok(l.at(-1)<l[0]-.2,'shorter once you know it')
  for(const no of [{...ctx,mine:false},{...ctx,me:1},{...ctx,alone:false}]){g.hear({type:'more',part:'split',by:0},no);assert.equal(g.time,1)}
})
test('the camera makes room for all three, keeps a little of it while they are out and gives it back',()=>{
  const g=makeGiftShow({document:null});g.hear({type:'more',part:'split',by:0},{me:0,mine:true,who});let top=1;for(let i=0;i<60;i++){const was=g.room;g.step(1/60,true);assert.ok(Math.abs(g.room-was)<.08);top=Math.max(top,g.room)}assert.ok(top>ROOM[0]-.06);for(let i=0;i<400;i++)g.step(1/60,true);assert.ok(Math.abs(g.room-ROOM[1])<.01);for(let i=0;i<900;i++)g.step(1/60,false);assert.equal(g.room,1)
})
test('the shares in the bar lie one behind the other and are together what you had',()=>{
  const a=open(),had=a.s.f[0].charge;assert.deepEqual(sharesOf(had,a.s.twins[0].two,FULL),[]);run(a,1,[press,still]);const f=a.s.f[0],L=sharesOf(f.charge,a.s.twins[0].two,FULL);assert.equal(L.length,2);assert.ok(Math.abs(L[0][0]-f.charge/FULL)<1e-9&&Math.abs(L[1][0]-L[0][0]-L[0][1])<1e-9&&Math.abs(L[1][0]+L[1][1]-had/FULL)<1e-6)
})
test('Oro’s and Aster’s gifts say what they are and over whom, for you and for somebody else',()=>{
  const a=open(['oro','aster']);const E=run(a,60,i=>[i<4?press:still,still]).filter(e=>e.type==='own'&&e.part==='does');assert.equal(E.length,1);let l=saysOver(E[0],{me:0,mine:true,who:['Oro','Aster']});assert.equal(l[0][1],OWNS.oro.name);assert.match(l[0][2],/your next blow/);assert.match(saysOver(E[0],{me:1,mine:true,who:['Oro','Aster']})[0][2],/the next blow/)
  l=saysOver({...E[0],to:2},{me:0,mine:true,who:['Oro','Aster','Mei']});assert.deepEqual(l.map(q=>q[0]),[0,2]);assert.equal(l[1][2],'light from you')
  const b=open(['oro','aster']);b.s.f[0].face=[1,0,0];const B=run(b,60,i=>[still,i<4?press:still]);const does=B.find(e=>e.type==='own'&&e.part==='does');assert.equal(saysOver(does,{me:1,mine:true,who:['Oro','Aster']})[0][1],'First light')
  assert.deepEqual(saysOver({type:'own',part:'caught',kind:'ra',by:1,to:0},{me:1,mine:true,who})[0].slice(0,3),[0,'Reemy','cannot look']);assert.deepEqual(saysOver({type:'own',part:'poor',kind:'oro',by:0},{me:0,mine:true,who}),[])
})
test('each of the two has a place and a way of its own: one low and near, one high and farther, and their blows come from there',()=>{
  const a=open();run(a,5);run(a,1,[press,still]);run(a,90);const f=a.s.f[0],[l,r]=a.s.twins[0].two,mean=[[],[]];a.s.f[1].x=[200,90,0]
  run(a,900,null,()=>[l,r].forEach((t,k)=>{if(t.stage===BESIDE)mean[k].push([t.x[1]-f.x[1],Math.hypot(t.x[0]-f.x[0],t.x[2]-f.x[2])])}));const m=(k,j)=>mean[k].reduce((n,v)=>n+v[j],0)/mean[k].length
  assert.ok(m(0,0)<-.3&&m(1,0)>1.2,`high and low: ${m(0,0)} ${m(1,0)}`);assert.ok(m(1,1)>m(0,1)+.4,`far and near: ${m(1,1)} ${m(0,1)}`)
  const o=a.s.f[1];o.x=[f.x[0]+4,f.x[1],f.x[2]];o.v=[0,0,0];o.p=[0,0,0];a.forget();const stroke=[[0,0,0],[1,-.2,.11]],from=[null,null];run(a,120,i=>[i===4?{...still,stroke}:still,still],()=>[l,r].forEach((t,k)=>{if(t.stage===GOES&&!t.done)from[k]=t.x[1]-o.x[1]}))
  assert.ok(from[0]<-.5,`from below: ${from[0]}`);assert.ok(from[1]>1.2,`from above: ${from[1]}`);assert.notEqual(MANNER[0].says,MANNER[1].says)
})
test('names and shares over the heads: three while they step out, none for whoever fights them, none when it is not free',()=>{
  const els=[],El=class{constructor(){Object.assign(this,{style:{opacity:0,setProperty(){}},kids:[],classList:{toggle(){}},innerHTML:''});els.push(this)}append(k){this.kids.push(k);k.parentNode=this}setAttribute(){}querySelector(){return null}},ids={stage:new El(),gas0:new El(),gas1:new El()};for(const k of ['gas0','gas1']){const bar=new El();bar.append(ids[k])}
  const doc={createElement:()=>new El(),getElementById:i=>ids[i],head:new El()},g=makeGiftShow({document:doc}),a=open(),paint=(o={})=>g.paint({s:a.s,me:0,mine:true,free:true,see:p=>({x:600+60*Math.hypot(p[0]-a.s.f[0].x[0],p[2]-a.s.f[0].x[2])*(p[0]<a.s.f[0].x[0]||p[2]<a.s.f[0].x[2]?-1:1),y:300-20*(p[1]-a.s.f[0].x[1])}),at:i=>a.s.f[i].x,who,full:FULL,pairs:[0,1],...o})
  assert.equal(paint(),0);const E=run(a,1,[press,still]),split=E.find(e=>e.part==='split');for(const e of E)g.hear(e,{me:0,mine:true,who});assert.equal(g.tells(split,0),true,'the names say it, so no line goes across the picture');assert.equal(paint(),1,'still in one place: one name');run(a,100);assert.equal(paint(),3);const text=ids.stage.kids.map(k=>k.innerHTML).join();for(const m of MANNER)assert.ok(text.includes(m.name)&&text.includes(m.says));assert.ok(text.includes('You'))
  assert.equal(paint({free:false}),0);assert.equal(g.tells(split,0),false);g.hear(split,{me:0,mine:true,who,alone:false});paint();assert.equal(g.tells(split,0),false,'two at one screen: the line is needed');assert.equal(g.tells(split,1),false);assert.equal(paint({me:1}),0,'nobody tells a rival');assert.equal(paint({see:()=>null}),0)
  for(let i=0;i<400;i++)g.step(1/60,true);assert.equal(paint(),2,'later the two keep their names and their light, you do not need one');run(a,6,[press,still]);run(a,300);assert.ok(a.s.twins[0].two.every(t=>t.stage===IN));assert.equal(paint(),0)
})
test('the arm of your own camera grows while they are out and is as long as you asked for afterwards',()=>{
  const hero={x:[0,90,0],v:[0,0,0],face:[0,0,-1]},go=(s,n,room)=>{for(let i=0;i<n;i++)s=arm(s,{},{hero,room},1/60);return s};let s=go(begin({}),60);assert.ok(Math.abs(s.dist-PLACES.shoulder)<.01);const ask=s.ask;s=go(s,90,ROOM[1]);assert.ok(Math.abs(s.dist-PLACES.shoulder*ROOM[1])<.05);assert.equal(s.ask,ask);s=go(s,90,1);assert.ok(Math.abs(s.dist-PLACES.shoulder)<.01);s=go(s,90,1e9);assert.ok(s.dist<=PLACES.shoulder*2+1e-6);assert.deepEqual(go(begin({}),30,undefined),go(begin({}),30,NaN))
})
