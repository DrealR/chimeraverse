// The view can be made in one go, or a piece at a time on successive loading frames. Both must be the same view.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {fakeGL} from './fakepage.mjs'
import {makeView} from './view.mjs'
import {city} from './city.mjs'
import {worlds} from './voyage.mjs'
const DONE='has it linked yet',PROGRAMS=12,home=worlds[0],built=city(home.seed,home.city)
// A card that writes down every word sent to it, in order. `parallel`: it can say whether a program is linked without making anyone wait.
function studio({parallel=true,bad=-1,float=false}={}){
  const {gl}=fakeGL(undefined,{float}),calls=[],names=new Map(),programs=[],card={calls,linked:false,lost:false,polls:0,flushes:0,links:0}
  const name=o=>{if(!names.has(o))names.set(o,'thing '+names.size);return names.get(o)}
  const plain=a=>ArrayBuffer.isView(a)?createHash('sha256').update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)).digest('hex'):a&&typeof a==='object'?Array.isArray(a)?a.map(plain):name(a):a
  const own={
    getExtension:k=>k==='KHR_parallel_shader_compile'?parallel?{COMPLETION_STATUS_KHR:DONE}:null:gl.getExtension(k),isContextLost:()=>card.lost,flush(){card.flushes++},
    createProgram(){const p=gl.createProgram();programs.push(p);return p},getProgramInfoLog:()=>'it does not fit',
    getProgramParameter(p,k){if(k===DONE){card.polls++;return card.linked}if(k===gl.LINK_STATUS){card.links++;if(programs.indexOf(p)===bad)return false}return gl.getProgramParameter(p,k)}}
  const pen=new Proxy(gl,{get(t,k){const v=own[k]??t[k];if(typeof v!=='function')return v
    return (...a)=>{const out=v(...a);if(k!=='flush'&&k!=='isContextLost'&&a[0]!=='KHR_parallel_shader_compile'&&a[1]!==DONE)calls.push([k,...a.map(x=>x===undefined?null:plain(x)),out&&typeof out==='object'&&!Array.isArray(out)&&k.startsWith('create')?name(out):null]);return out}}})
  card.canvas={getContext:()=>pen,clientWidth:640,clientHeight:360,width:640,height:360};return card
}
const drawn=card=>card.calls.filter(c=>/^(draw(Arrays|Elements)|clear$|blit)/.test(c[0])).length
// One picture of the first town, with something of every kind in it.
// Every view gets a town of its own, because the light of a town is kept with it, and a clock of its own that ticks each time it is read, because that light is worked out for so many milliseconds a look.
function picture(v){const town={...built,cells:built.cells.slice()},own=performance.now;let t=0;performance.now=()=>t+=.25;try{sketch(v,town)}finally{performance.now=own}}
function sketch(v,town){v.work(town,1e9);v.begin();v.cube(0,70,0,.3,0,0,0,1,112);v.glow([0,70,0],[0,72,0],.4,0,1,1,1);v.shell([0,70,0],2,[1,1,1],1)
  v.draw({eye:[home.top[0],home.top[1]+80,home.top[2]+120],f:[0,0,-1],r:[1,0,0],fov:1,time:0,city:0,grid:town,base:home.top,cut:true})}
function finish(it,card,wait=0){const steps=[];for(let i=0;i<200;i++){if(i>wait)card.linked=true;const before=card.links,q=it.next();if(q.done)return {view:q.value,steps};steps.push({said:q.value,asked:card.links-before,drawn:drawn(card)})}assert.fail('it never finished')}

test('left alone, makeView still hands back the view itself, at once',()=>{
  const card=studio(),v=makeView(card.canvas,{phone:true});assert.equal(typeof v.draw,'function');assert.equal(v.next,undefined)
  assert.equal(card.links,PROGRAMS);assert.equal(card.polls+card.flushes,0,'the old way asks nothing new of the card');assert.equal(drawn(card),0)
})
test('at once or a piece at a time, the card hears the same words in the same order, and so does the first picture',()=>{
  for(const phone of [true,false])for(const float of [false,true]){
    const whole=studio({float}),v=makeView(whole.canvas,{phone});picture(v);assert.ok(drawn(whole)>10)
    for(const parallel of [true,false]){const card=studio({parallel,float}),{view}=finish(makeView(card.canvas,{phone,sliced:true}),card,5);assert.equal(view.scale,v.scale);picture(view);assert.deepEqual(card.calls,whole.calls)}
  }
})
test('a piece at a time, nobody waits for the card: it is asked once the programs are linked, one program to a piece',()=>{
  const card=studio(),it=makeView(card.canvas,{phone:true,sliced:true}),{steps}=finish(it,card,12),said=k=>steps.filter(s=>s.said===k).length
  assert.ok(said('pending')>=8,'it waited '+said('pending')+' frames');assert.equal(card.flushes,1)
  assert.equal(steps.slice(0,steps.findLastIndex(s=>s.said==='pending')+1).reduce((n,s)=>n+s.asked,0),0,'asked before it was linked');assert.ok(steps.every(s=>s.asked<=1))
  assert.equal(said('uniforms'),PROGRAMS);assert.equal(said('noise'),4);assert.equal(card.links,PROGRAMS)
})
test('nothing is drawn, and there is no view to draw with, before the last piece',()=>{
  const card=studio(),{steps,view}=finish(makeView(card.canvas,{sliced:true}),card,3);assert.ok(steps.length>PROGRAMS)
  for(const s of steps){assert.equal(typeof s.said,'string');assert.equal(s.drawn,0)}assert.equal(typeof view.draw,'function')
})
test('a program that will not link is named, both ways',()=>{
  const one=studio({bad:2});assert.throws(()=>makeView(one.canvas),/^Error: face: it does not fit/)
  const card=studio({bad:2});assert.throws(()=>finish(makeView(card.canvas,{sliced:true}),card),/^Error: face: it does not fit/)
})
test('a card taken away while it is waiting stops the wait, in plain words',()=>{
  // A card that is gone says every program is linked, so that alone must not be believed.
  for(const linked of [false,true])for(const parallel of [true,false])for(const float of [false,true]){const card=studio({parallel,float}),it=makeView(card.canvas,{sliced:true}),last=parallel?'pending':float?'air':'daylight',most=float&&!parallel?3:1;let n=0;for(let i=0;n<most;i++){assert.ok(i<20);const q=it.next();assert.equal(q.done,false);if(q.value===last)n++}
    card.lost=true;card.linked=linked;assert.throws(()=>it.next(),/picture went away/);assert.equal(card.links,0);assert.equal(it.next().done,true)}
})
// The closer picture shares this canvas and sizes it too. On a busy machine it left the canvas larger than this
// view remembered, and the fight was drawn into 83% of the window with black above it and to its right, until a reload.
test('when the other picture has resized the canvas, this one takes it back before it draws',()=>{
  const card=studio({float:true}),v=makeView(card.canvas,{phone:false,scale:.8});picture(v);const [w,h]=v.size;assert.deepEqual([card.canvas.width,card.canvas.height],[w,h])
  card.canvas.width=w+300;card.canvas.height=h+200;picture(v)
  assert.deepEqual([card.canvas.width,card.canvas.height],v.size);assert.deepEqual(v.size,[w,h])
})
