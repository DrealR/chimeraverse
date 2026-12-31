// The dial climbs, the fight does not move, and a card that cannot climb still shows the fight.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {city} from '../fight/city.mjs'
import {dice} from '../fight/build.mjs'
import * as first from '../fight/view.mjs'
import * as weave from './weave.mjs'
import {arena} from '../fight/arena.mjs'
import {cast,seats,tints} from '../fight/train.mjs'
import {fakeGL} from '../fight/fakepage.mjs'
import {worn} from './weave/matter.mjs'
import {paints} from '../fight/city.mjs'
import {thingFS,lightFS} from './weave/pass.mjs'
import {fallFS} from './weave/fall.mjs'
import {brokeVS,brokeFS} from './weave/mesh.mjs'
import {weights,TOP,nameAt,rungs} from './weave/dial.mjs'
import {makeMaps} from './weave/maps.mjs'
const firstView=first.makeView,{makeView,makePuppet}=weave
const read=p=>readFileSync(({'./weave.mjs':new URL('./weave.mjs',import.meta.url),'./weave/maps.mjs':new URL('./weave/maps.mjs',import.meta.url),'./weave/plan.mjs':new URL('./weave/plan.mjs',import.meta.url),'./weave/mesh.mjs':new URL('./weave/mesh.mjs',import.meta.url),'./weave/fall.mjs':new URL('./weave/fall.mjs',import.meta.url),'./weave/body.mjs':new URL('./weave/body.mjs',import.meta.url),'./weave/dial.mjs':new URL('./weave/dial.mjs',import.meta.url)})[p],'utf8')

const sum=v=>{let h=2166136261;for(const b of new Uint8Array(v.buffer,v.byteOffset,v.byteLength))h=Math.imul(h^b,16777619)>>>0;return h}
const ids=new Map(),id=k=>{if(!ids.has(k))ids.set(k,ids.size+1);return ids.get(k)}
// A card that says yes to everything, or no to every program whose words hold `refuse`.
function card({refuse=null,log=null}={}){
  const seen={draws:0,programs:0}
  const real={getExtension:()=>({TEXTURE_MAX_ANISOTROPY_EXT:1}),createShader:()=>({text:''}),shaderSource(s,t){s.text=t},createProgram:()=>(seen.programs++,{list:[]}),attachShader(p,s){p.list.push(s)},getAttachedShaders:p=>p.list,getShaderInfoLog:()=>'no',getProgramInfoLog:()=>'no',
    getProgramParameter:(p,k)=>k===id('ACTIVE_UNIFORMS')?0:k===undefined||!(refuse&&p.list.some(s=>s.text.includes(refuse))),getShaderParameter:(s,k)=>!(refuse&&s.text.includes(refuse)),getActiveUniform:()=>null,getUniformLocation:(p,n)=>n,getParameter:()=>16,
    drawArrays(){seen.draws++},drawArraysInstanced(){seen.draws++}}
  for(const k of ['Texture','Framebuffer','Renderbuffer','Buffer','VertexArray'])real['create'+k]=()=>({})
  const wrote=(k,f)=>log?(...a)=>{const o=f(...a);log.push(k+' '+a.map(v=>ArrayBuffer.isView(v)?`${v.constructor.name} ${v.length} ${sum(v)}`:typeof v==='object'&&v?'thing':String(v)).join());return o}:f
  const gl=new Proxy(real,{get:(t,k)=>k in t?wrote(k,t[k]):typeof k==='string'&&/^[A-Z0-9_]+$/.test(k)?id(k):wrote(String(k),()=>{}),set:(t,k,v)=>{t[k]=v;return true}})
  return {canvas:{clientWidth:64,clientHeight:36,width:64,height:36,getContext:()=>gl,addEventListener(){}},seen}
}
const frame=grid=>({eye:[0,60,-150],f:[0,0,1],r:[-1,0,0],fov:.9,time:1,city:0,grid,base:null,cut:true})

test('the dial: 0 is only today\'s picture, and every rung is turned up in its own turn',()=>{
  assert.equal(TOP,7);assert.equal(rungs.length,8);assert.deepEqual(weights(0),[1,0,0,0,0,0,0,0]);assert.deepEqual(weights(7),[0,1,1,1,1,1,1,1]);assert.deepEqual(weights(2.5),[0,1,1,.5,0,0,0,0])
  let was=weights(0);for(let x=.01;x<=7;x+=.01){const w=weights(x);for(let k=1;k<8;k++)assert.ok(w[k]>=was[k]&&w[k]>=0&&w[k]<=1);assert.equal(w[0],0);was=w}
  for(const bad of [-1,8,NaN,'3',undefined])assert.throws(()=>weights(bad),RangeError);assert.equal(nameAt(0),'Block');assert.equal(nameAt(7),'Seamless')
})
test('it answers every call the first picture answers',()=>{
  const a=firstView(card().canvas),b=makeView(card().canvas)
  for(const k of Object.keys(a)){assert.ok(k in b,`the page may ask for ${k}`);const [p,q]=[a,b].map(v=>Object.getOwnPropertyDescriptor(v,k));if(typeof p.value==='function')assert.equal(typeof q.value,'function',k)}
})
test('at 0 the card is told exactly what the first picture tells it, word for word',()=>{
  const told=make=>{const log=[],v=make(card({log}).canvas,{rung:0}),g=city(5),r=dice(4),u=()=>r()*40-20;v.work(g,1e9);log.length=0
    for(let n=0;n<4;n++){v.begin();for(let k=0;k<40;k++)v.cube(u(),u(),u(),[2,.23,.4][k%3],0,0,0,1,k%64,k,k,k%16);for(let k=0;k<30;k++)v.glow([u(),u(),u()],[u(),u(),u()],r(),k%5,r(),r(),r(),r());v.shell([u(),u(),u()],3,[1,1,1],.5)
      const gone=[];for(let k=0;k<30;k++){const i=Math.floor(r()*g.cells.length);if(g.cells[i]){g.cells[i]=0;gone.push(i)}}v.mark(g,new Set(gone));v.work(g,6);v.crown([0,60,-150],[0,0,0],n);v.draw({...frame(g),time:n/60,lamps:[{at:[1,2,3],power:9,color:[1,.5,.2]}]});if(n===2)v.setScale(.8)}return log}
  // the light is worked out for so many milliseconds a look, so each gets a clock that ticks when it is read
  const own=performance.now,timed=make=>{let t=0;performance.now=()=>t+=.25;return told(make)};let a,b;try{a=timed(firstView);b=timed(makeView)}finally{performance.now=own}assert.ok(a.length>500,`${a.length} commands`);assert.deepEqual(b,a)
})
test('a card that cannot draw the climb goes back to today\'s picture and says why',()=>{
  const real=console.error,said=[];console.error=(...a)=>said.push(a.join(' '));try{
    const c=card({refuse:'bool march('}),v=makeView(c.canvas,{rung:7}),g=city(5);v.work(g,1e9);for(let n=0;n<400&&!v.failed;n++){v.begin();v.draw(frame(g))}assert.equal(v.dial,0);assert.match(v.failed,/weave city/);assert.ok(c.seen.draws>0)
    const made=c.seen.programs;v.setDial(6);assert.equal(v.dial,0,'it does not try the same thing again');v.draw(frame(g));assert.equal(c.seen.programs,made);assert.equal(said.length,1)
  }finally{console.error=real}
})
test('a block whose pieces lie there is hidden, and is back when they are gone',()=>{
  const g=city(5),m=makeMaps(g.cells),was=Uint8Array.from(m.out),i=g.cells.findIndex((v,k)=>v&&k>144*144*3),set=new Map([[i,1]]);assert.ok(was[i]!==2)
  assert.ok(m.lay(set).includes(i));assert.equal(m.out[i],2);assert.ok(g.cells[i],'the city itself is never written');m.lay(new Map());assert.deepEqual(m.out,was)
})
test('the picture never writes to the fight, and takes no chance or clock into it',()=>{
  for(const f of ['weave.mjs','weave/maps.mjs','weave/plan.mjs','weave/mesh.mjs','weave/fall.mjs','weave/body.mjs','weave/dial.mjs']){const s=read('./'+f);assert.ok(!/Math\.random|Date\.now|performance\.now/.test(s),f);assert.ok(!/\bs\.(f|grid|loose|slabs|time)\b[^=\n;]{0,24}[^=!<>]=[^=>]/.test(s.replace(/const [^;\n]*/g,'')),f+' writes into the fight')}
})

// ---- the training room: five people, two of whom have grown bodies
const wornBy=kit=>{const a=arena({seed:3,seats:seats()}),s=a.s,f=s.f[0],kept={...f.armour,cells:f.armour.cells.slice()};kept.get=(x,y,z)=>kept.cells[x+kept.X*(z+kept.Z*y)]??0;return {f,kept,kit}}
const watcher=(w5=1)=>{const said={ids:new Set(),flesh:0,boxes:0};return {said,rungs:[0,1,1,1,1,w5,1,1],look:first.look,cube:(x,y,z,s,a,b,c,d,id)=>said.ids.add(id),box:()=>said.boxes++,flesh:{put:()=>said.flesh++,ready:()=>true}}}
test('it gives out every name the first picture gives, so the training room can be dressed',()=>{
  for(const k of Object.keys(first))assert.ok(k in weave,`${k} is missing`);assert.equal(weave.wings,first.wings);assert.equal(weave.blackSun,first.blackSun)
})
test('a puppet says what it is painted with, as the first one does',()=>{
  const {kept}=wornBy();assert.deepEqual([0,1].map(i=>makePuppet(i,kept).paint),[0,1].map(i=>first.makePuppet(i,kept).paint));for(const c of cast)assert.deepEqual(makePuppet(c.slot,kept,c).paint,c.paint,c.name)
})
test('nobody wears another\'s body: who has none of their own keeps their own paint and dress at every rung',()=>{
  const {f,kept}=wornBy();for(const c of cast){const v=watcher(),p=makePuppet(c.slot,kept,c);p.draw(v,f,[0,60,0],{dt:1/60,time:1})
    if(c.name==='Aster'){assert.equal(v.said.flesh,1);assert.equal(v.said.ids.size,0)}
    else{assert.equal(v.said.flesh,0,`${c.name} was given somebody else's body`);assert.equal(v.said.boxes,0);assert.deepEqual([...v.said.ids].filter(i=>!c.paint.includes(i)),[],c.name);assert.ok(v.said.ids.size>=3,c.name)}
    assert.ok(p.hand.every(Number.isFinite)&&Math.hypot(...p.hand.map((q,k)=>q-[0,60,0][k]))<6,c.name)}
})
test('one who is inside another shows only what they wear, never a second body',()=>{
  const {f,kept}=wornBy();for(const w5 of [0,1]){const v=watcher(w5),p=makePuppet(0,kept,cast[0]);p.draw(v,f,[0,60,0],{dt:1/60,time:1,bare:true});assert.equal(v.said.flesh+v.said.boxes,0);assert.ok(v.said.ids.size>0);assert.ok(v.said.ids.size<=4)}
})
test('the light each of the five gives is the light the page asks for',()=>{
  const {gl}=fakeGL(undefined,{float:true}),told=[],was=gl.uniform3fv;gl.uniform3fv=(l,v)=>{if(String(l).startsWith('uTint'))told.push([...v]);was(l,v)}
  const v=makeView({clientWidth:64,clientHeight:36,width:64,height:36,getContext:()=>gl,addEventListener(){}},{rung:7}),g=city(5);v.finish();v.work(g,1e9);v.begin();v.cube(0,60,0,.2,0,0,0,1,40,9,1,1);v.draw({...frame(g),tints});assert.equal(v.failed,'');assert.equal(v.dial,7)
  assert.ok(told.length>0);for(const t of told)assert.deepEqual(t.map(x=>+x.toFixed(4)),tints.flat());told.length=0;v.draw(frame(g));for(const t of told)assert.deepEqual(t.map(x=>+x.toFixed(4)),first.hues.flat())
})
test('a chip of somebody\'s armour keeps its colour, and is never read as glass or cedar',()=>{
  for(const id of Object.values(paints))assert.equal(worn(id),false,`${id} belongs to the city`);for(const c of cast)for(const id of c.paint)assert.equal(worn(id),true,`${c.name} ${id}`);for(const id of Object.keys(first.look))assert.equal(worn(+id),!Object.values(paints).includes(+id),id)
  assert.match(lightFS({}),/bool worn\(int id\)/);assert.match(lightFS({}),/kind==3\|\|worn\(id\)/)
})
test('a piece that is drawn smaller is the whole piece, smaller: never a slice, never a screen of dots',()=>{
  // A block of a falling wall: the look goes into its own measure, and only the way there is measured back.
  const f=fallFS.slice(fallFS.lastIndexOf('void main(){'));assert.ok(f.includes('o/=sc;'));assert.ok(!/vI\.w/.test(f.replace('max(vI.w,1e-4)','')),'only the measure knows how small it is');assert.ok(f.indexOf('o/=sc')<f.indexOf('float t=max')&&f.lastIndexOf('t*=sc')<f.indexOf('paint(t'))
  // A shard shrinks about its own middle in the picture. In the shadow it is whole: nobody sets uSmall there.
  assert.equal(brokeVS.split('turnS(q,r)*small(at)').length,2);assert.ok(brokeVS.indexOf('float small(')<brokeVS.indexOf('void shard('));assert.equal(brokeVS.split('uniform float uFlip').length,2)
  assert.ok(!/discard/.test(brokeFS.slice(brokeFS.lastIndexOf('void main(){'))));const own=read('./weave.mjs');assert.ok(/use\(S\.broke,[^;]*uSmall:1/.test(own)&&!/S\.brokeD,[^;]*uSmall/.test(own))
})
test('the closer picture paints the avenue too: in the main view and in the water',()=>{
  for(const look of [0,1]){
    const {canvas}=card(),v=makeView(canvas,{phone:false}),g=city({}).grid??city({}),told=[]
    v.avenue=(gl,kind,o)=>{assert.ok(o.lamps.length===32&&o.grid===g);told.push('avenue '+kind+' '+o.VP.length)};assert.equal(typeof v.old.avenue,'function','the word goes through to the first picture')
    v.settle(g);v.setLook(look);if(look){v.finish?.();v.setDial(TOP)}
    for(let k=0;k<3;k++)v.draw({...frame(g),time:1+k/60})
    for(const who of ['avenue'])for(const kind of ['main','mirror'])assert.ok(told.includes(`${who} ${kind} 16`),`look ${look}: ${who} ${kind}, told ${[...new Set(told)]}`)
  }
})
