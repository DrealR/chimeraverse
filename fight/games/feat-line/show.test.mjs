// feat-line@1: the glue between a match and the glass. Fake matches, a fake page, a fake pen.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeFeat,frameOf,placesOf} from './show.mjs'
import {FLOOR,SHOW} from './law.mjs'

const DT=1/120,V=FLOOR*2
const body=(i,x,extra={})=>({i,x:[...x],v:[0,0,0],out:false,within:-1,down:0,knock:null,flung:null,hold:null,heldBy:[],seam:null,jumped:null,size:1,...extra})
// A match that holds still except for body 0, which flies along x at V from step 6 for `secs`, then stops.
function fakeMatch({secs=2,many=30,grid=null,extra={}}={}){
  const g={many,flight:null,s:{tick:0,time:0,f:[body(0,[0,50,0]),body(1,[40,50,40])],beams:[],grid},result:null}
  let k=0
  g.step=()=>{k++;g.s.tick++;g.s.time=g.s.tick*DT;const f=g.s.f[0],n=k-6;if(n>0&&n<=secs/DT)f.x=[f.x[0]+V*DT,f.x[1],f.x[2]];Object.assign(f,extra.f0?.(k)??{})}
  return g
}
// A camera that always has body 0 in the middle of its glass (and everything else off to the side), asked once a step like a drawing page does.
const midOf=g=>({project:p=>({x:(p[0]-g.s.f[0].x[0])/640,y:(p[1]-50)/-360,w:1}),at:i=>g.s.f[i].x,w:1280,h:720})
const play=(feat,g,steps,cam='page',lens=midOf(g))=>{const out=[];for(let k=0;k<steps;k++){g.step();feat.hear(g);feat.look(cam,lens);const c=feat.cardNow(g.s.time,cam);if(c&&!out.some(o=>o===c))out.push(c)}return out}
const grid={district:true,cell:8,landmarks:[{name:'The Harbor Light',height:552,x:700,z:0,r:30},{name:null,height:200,x:0,z:0,r:30}],docks:Object.assign(new Uint8Array(144*144),{})}
for(let z=0;z<144;z++)for(let x=0;x<144;x++)if(x<76&&x>=71)grid.docks[x+144*z]=1   // voxels 71..75 are dock: x metres (71-72)*8 = -8 .. 24

test('a frame is read from the match, nothing else',()=>{
  const g=fakeMatch();g.s.f[0].out=true;g.s.f[1].knock={by:0};g.s.f.push(body(2,[1,2,3],{within:3}),body(3,[1,2,3],{jumped:5}))
  g.s.tick=6;g.s.time=6*DT
  const fr=frameOf(g)
  assert.equal(fr.t,6*DT);assert.equal(fr.clash,false)
  const b=i=>fr.bodies.find(x=>x.i===i)
  assert.deepEqual([b(0).here,b(0).own],[false,false])
  assert.deepEqual([b(1).here,b(1).own],[true,false])
  assert.deepEqual([b(2).here,b(2).own],[false,false])
  assert.equal(b(3).jumped,true)
  g.s.beams=[{}];assert.equal(frameOf(g).clash,true)
  g.s.beams=[];g.s.f[1].seam={};assert.equal(frameOf(g).clash,true)
  g.s.f[1].seam=null;g.flight={};assert.equal(frameOf(g).clash,true,'between worlds')
  assert.equal(frameOf(null),null)
})

test('a flight that beats the round puts one line up for 2.5 s beside the flier, with no place names when the game has none',()=>{
  const g=fakeMatch(),feat=makeFeat({doc:null}),cards=play(feat,g,6+240+30)
  assert.equal(cards.length,1)
  const c=cards[0]
  assert.equal(c.by,0);assert.equal(c.big,`${Math.round(V)} m/s`);assert.match(c.small,/^\d+ m in 2\.0 s$/)
  // it stands until t+2.5 and then it is gone
  assert.ok(feat.cardNow(c.t+SHOW-.01));assert.equal(feat.cardNow(c.t+SHOW+.01),null)
})

test('places come from the grid the match already has: the tower, the pier, else none',()=>{
  const at=placesOf(grid)
  assert.equal(at([700,100,0]),'The Harbor Light')
  assert.equal(at([700,700,0]),null,'far above the tower')
  assert.equal(at([0,10,0]),'the pier')    // voxel x=floor(0/8)+72=72, in the dock band
  assert.equal(at([0,100,0]),null,'high above the pier')
  assert.equal(at([-400,10,0]),null)
  assert.equal(at([0,10,'x']),null);assert.equal(at(null),null)
  assert.equal(placesOf(null)([0,0,0]),null);assert.equal(placesOf({district:false})([0,0,0]),null)
  assert.equal(placesOf({district:true,cell:8})([0,0,0]),null,'no docks, no landmarks')
})

test('the match is only read: with every write refused the feat still hears it',()=>{
  const g=fakeMatch({grid}),mute=o=>new Proxy(o,{set(){throw new Error('write')},defineProperty(){throw new Error('write')},deleteProperty(){throw new Error('write')},get(t,k){const v=t[k];return v&&typeof v==='object'?mute(v):v}})
  const feat=makeFeat({doc:null});let steps=0
  for(let k=0;k<400;k++){g.step();feat.hear(mute(g));steps++}
  assert.equal(steps,400)
  assert.ok(feat.state.fast>0)
})

test('only a match of thirty gets lines, and none after it is decided',()=>{
  const few=fakeMatch({many:2}),f1=makeFeat({doc:null});play(f1,few,6+240+30);assert.equal(f1.state.fast,0)
  const done=fakeMatch(),f2=makeFeat({doc:null});done.result={over:true};play(f2,done,6+240+30);assert.equal(f2.state.fast,0)
})

test('hearing never throws, whatever the match looks like',()=>{
  const feat=makeFeat({doc:null})
  for(const bad of [null,undefined,{},{s:null},{s:{f:null}},{s:{time:'x',f:[null,{i:'a'}]}},{s:{time:1,f:[{i:0,x:null}]}}])assert.doesNotThrow(()=>feat.hear(bad))
  assert.equal(feat.cardNow(1),null)
})

test('the round names its fastest flight once, said by the page and asked for again by the stream',()=>{
  const g=fakeMatch(),feat=makeFeat({doc:null});play(feat,g,6+240+30)
  const name=i=>i===0?'Kestrel':'Other'
  const a=feat.toast(name);assert.match(a,/^Fastest flight: Kestrel, \d+ m\/s, \d+ m in 2\.0 s$/)
  assert.equal(feat.toast(name),null)
  assert.equal(feat.line(name),a)
  assert.equal(feat.line(()=>''),null)
  assert.equal(makeFeat({doc:null}).line(name),null)
})

// A page with just enough of a DOM: elements are plain objects.
function fakeDoc(){
  const mk=tag=>({tag,children:[],style:{set(){},setProperty(k,v){this.vars={...this.vars,[k]:v}}},textContent:'',dataset:{},classList:{toggle(){}},
    append(...c){this.children.push(...c)},remove(){this.removed=true},setAttribute(k,v){this[k]=v},getBoundingClientRect(){return {left:0,top:0,right:0,bottom:0,width:0,height:0}}})
  const head=mk('head'),doc={createElement:mk,head,querySelectorAll:()=>[],getElementById:()=>stage}
  const stage={...mk('div'),clientWidth:1280,clientHeight:720,getBoundingClientRect:()=>({left:0,top:0,right:1280,bottom:720,width:1280,height:720})}
  return {doc,stage}
}
const view={project:p=>({x:(p[0]-640)/640,y:(360-p[1]*3-120)/360,w:1}),old:null}

test('on the glass: one element, no box, two lines, beside the flier, gone after its time',()=>{
  const {doc,stage}=fakeDoc(),g=fakeMatch(),feat=makeFeat({doc,stage})
  let t0=null,seen=[]
  const at=i=>g.s.f[i].x
  for(let k=0;k<6+240+400;k++){
    g.step();feat.hear(g)
    // the flier is in the middle of the picture all along
    const mid={project:p=>({x:(p[0]-g.s.f[0].x[0])/640,y:(p[1]-50)/360*-1,w:1})}
    feat.draw(mid,at,{eye:[0,0,0]},DT,[],()=>false)
    const el=stage.children.find(c=>c.id==='feat-line')
    if(el)seen.push({t:g.s.time,o:+(el.style.opacity??0),text:el.children.map(c=>c.textContent)})
  }
  const el=stage.children.find(c=>c.id==='feat-line')
  assert.ok(el,'the element is made on the first line, not before')
  assert.equal(stage.children.filter(c=>c.id==='feat-line').length,1)
  assert.equal(el.children.length,2)
  const shown=seen.filter(s=>s.o>.5)
  assert.ok(shown.length>0)
  assert.match(shown[0].text[0],/^\d+ m\/s$/);assert.match(shown[0].text[1],/^\d+ m in 2\.0 s$/)
  const span=shown.at(-1).t-shown[0].t
  assert.ok(span>1.5&&span<=SHOW+.05,String(span))
  assert.equal(seen.at(-1).o,0,'nothing left at the end')
  assert.equal(doc.head.children.filter(c=>c.tag==='style').length,1,'its ink is added once')
  assert.doesNotMatch(doc.head.children.find(c=>c.tag==='style').textContent,/background|border|box-shadow/,'no box')
})

test('a flier that is off the picture gets no line: no body on the glass, nothing drawn; and no page, no throw',()=>{
  const {doc,stage}=fakeDoc(),g=fakeMatch(),feat=makeFeat({doc,stage})
  const off={project:()=>({x:5,y:0,w:1})}
  for(let k=0;k<6+240+20;k++){g.step();feat.hear(g);feat.draw(off,i=>g.s.f[i].x,{eye:[0,0,0]},DT,[],()=>false)}
  const el=stage.children.find(c=>c.id==='feat-line')
  assert.ok(!el||+(el.style.opacity??0)===0,'a body off the glass has no line, not even at an edge')
  assert.equal(feat.camState('page').best,0,'and what it did there raises nothing the camera has seen')
  assert.ok(feat.state.fast>0,'the round still knows it flew')
  const bare=makeFeat({doc:null})
  assert.doesNotThrow(()=>bare.draw(view,()=>[0,0,0],{eye:[0,0,0]},DT,[],()=>false))
  assert.doesNotThrow(()=>bare.look('x',{}))
})

test('two cameras keep two records: the one that saw the flight shows it, the one that did not shows nothing; the round names it either way',()=>{
  const g=fakeMatch(),feat=makeFeat({doc:null})
  const watching=midOf(g),away={...midOf(g),project:()=>({x:5,y:0,w:1})}
  const a=[]
  for(let k=0;k<6+240+30;k++){g.step();feat.hear(g);feat.look('page',watching);feat.look('kick',away);feat.look('x',watching)
    for(const id of ['page','kick','x'])if(feat.cardNow(g.s.time,id))a.push(id)}
  assert.ok(a.includes('page')&&a.includes('x'));assert.ok(!a.includes('kick'))
  const p=feat.cardNow(g.s.time-.2,'page')
  assert.equal(feat.camState('kick').best,0)
  assert.ok(feat.camState('page').best>0)
  assert.match(feat.line(i=>'Kestrel'),/^Fastest flight: Kestrel, \d+ m\/s/,'the round-end line is the true fastest for everybody')
})

test('a card already on the glass leaves at once when a clash begins: the page and every camera, for a beam or a seam',()=>{
  for(const kind of ['beams','seams']){
    const {doc,stage}=fakeDoc(),g=fakeMatch(),feat=makeFeat({doc,stage}),lens=midOf(g)
    const pen={font:'',fillStyle:'',textAlign:'',textBaseline:'',globalAlpha:1,save(){},restore(){},fillText(){calls.push(1)},measureText:s=>({width:s.length*8}),strokeText(){}},calls=[]
    const tick=()=>{g.step();feat.hear(g);feat.draw({project:lens.project},lens.at,{eye:[0,0,0]},DT,[],()=>false);feat.paint(pen,{...lens,blocks:[],id:'first-person',t:g.s.time});feat.paint(pen,{...lens,blocks:[],id:'kick',t:g.s.time})}
    let k=0;while(k++<6+240+60&&!(feat.cardNow(g.s.time,'page')&&feat.cardNow(g.s.time,'first-person')&&feat.cardNow(g.s.time,'kick')))tick()
    assert.ok(feat.cardNow(g.s.time,'page')&&feat.cardNow(g.s.time,'first-person')&&feat.cardNow(g.s.time,'kick'),'the card is up on all three')
    for(let j=0;j<20;j++)tick()   // it stands a while
    const el=stage.children.find(c=>c.id==='feat-line');assert.ok(+el.style.opacity>.5)
    g.s[kind]=[kind==='seams'?{gone:false}:{}]
    tick();calls.length=0;tick()
    for(const id of ['page','first-person','kick'])assert.equal(feat.cardNow(g.s.time,id),null,kind+' '+id)
    assert.equal(+el.style.opacity,0,'the page draws nothing')
    calls.length=0;feat.paint(pen,{...lens,blocks:[],id:'first-person',t:g.s.time});assert.equal(calls.length,0,'nor the stream')
    for(let j=0;j<60;j++)tick()
    g.s[kind]=[];for(let j=0;j<200;j++)tick()
    for(const id of ['page','first-person','kick'])assert.equal(feat.cardNow(g.s.time,id),null,'it does not come back after the clash')
  }
})

test('a camera that has not drawn for a while sees nothing',()=>{
  const g=fakeMatch(),feat=makeFeat({doc:null}),lens=midOf(g)
  for(let k=0;k<6;k++){g.step();feat.hear(g)}
  feat.look('page',lens)
  const cards=[]
  for(let k=0;k<240+30;k++){g.step();feat.hear(g);if(feat.cardNow(g.s.time,'page'))cards.push(1)}   // it never draws again
  assert.equal(cards.length,0,'its glass went stale after a quarter of a second')
  assert.equal(feat.camState('page').best,0)
})

test('on the stream: big number and small line drawn on the pen, beside the flier, only when the camera saw it',()=>{
  const calls=[],pen={font:'',fillStyle:'',textAlign:'',textBaseline:'',globalAlpha:1,save(){},restore(){},fillText(s,x,y){calls.push([s,x,y,this.font])},measureText:s=>({width:s.length*8}),strokeText(){}}
  const g=fakeMatch(),feat=makeFeat({doc:null})
  const mid=()=>({...midOf(g),blocks:[],id:'first-person'})
  feat.paint(pen,{...mid(),t:g.s.time});assert.equal(calls.length,0)
  for(let k=0;k<6+240+30;k++){g.step();feat.hear(g);feat.paint(pen,{...mid(),t:g.s.time});if(feat.cardNow(g.s.time,'first-person'))break}
  calls.length=0
  feat.paint(pen,{...mid(),t:g.s.time})
  assert.deepEqual(calls.map(c=>c[0].replace(/\d+/g,'N')),['N m/s','N m in N.N s'])
  assert.ok(calls[0][1]>640&&calls[0][1]<640+260,'beside the body, which is at the middle')
  calls.length=0;feat.paint(pen,{...mid(),t:g.s.time+SHOW+1});assert.equal(calls.length,0)
  calls.length=0;feat.paint(pen,{id:'first-person',w:1280,h:720,t:g.s.time});assert.equal(calls.length,0,'no projection, no line')
  calls.length=0;feat.paint(pen,{...mid(),project:()=>({x:-4,y:0,w:1}),t:g.s.time});assert.equal(calls.length,0,'off the picture: no edge tag, nothing at all')
  assert.doesNotThrow(()=>feat.paint(null,{}));assert.doesNotThrow(()=>feat.paint({},{project:()=>null,at:()=>null}))
})
