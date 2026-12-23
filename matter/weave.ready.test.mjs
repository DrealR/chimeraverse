// The closer picture gets ready behind the first one, one small step a look, and nobody ever waits for it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {city} from '../fight/city.mjs'
import {dice} from '../fight/build.mjs'
import {worlds} from '../fight/voyage.mjs'
import {makeView as firstView} from '../fight/view.mjs'
import {fakeGL} from '../fight/fakepage.mjs'
import {makeView} from './weave.mjs'
import {makeMaps} from './weave/maps.mjs'
import {weights} from './weave/dial.mjs'
globalThis.matchMedia=()=>({matches:true}) // somebody who asked for less motion: the climb is one step, so the tests need no clock
// A pretend card that counts, and a programme is done only after it was asked `slow` times.
function card({slow=0,beside=true}={}){
  const {gl}=fakeGL(),n={programs:0,last:'',checks:0},asked=new Map(),was={getExtension:gl.getExtension,createProgram:gl.createProgram,getProgramParameter:gl.getProgramParameter}
  gl.getExtension=k=>k==='KHR_parallel_shader_compile'?beside?{COMPLETION_STATUS_KHR:37297}:null:was.getExtension?.(k)??{}
  gl.createProgram=(...a)=>{n.programs++;return was.createProgram?.(...a)??{}}
  gl.getProgramParameter=(p,k)=>{if(k===37297){const c=(asked.get(p)??0)+1;asked.set(p,c);return c>slow}n.checks++;return was.getProgramParameter(p,k)}
  return {n,gl,canvas:{clientWidth:64,clientHeight:36,width:64,height:36,getContext:()=>gl,addEventListener(){}}}
}
const eyeAt=(w,up=60,back=150)=>[w.top[0],w.top[1]+up,w.top[2]-back],look=(grid,where=0,more={})=>({eye:eyeAt(worlds[where]),f:[0,0,1],r:[-1,0,0],fov:.9,time:1,city:where,grid,base:null,cut:true,...more})
const once=(v,grid,where,more)=>{v.begin();v.draw(look(grid,where,more))}
const until=(v,grid,{where=0,most=6000,each=()=>{},done=()=>v.closer}={})=>{let n=0;while(!done()){assert.ok(n++<most,'it never got ready');once(v,grid,where);each(n)}return n}
const crash=(g,r)=>{const gone=new Set();for(let k=0;k<220;k++){const i=Math.floor(r()*g.cells.length*.4);if(g.cells[i]){g.cells[i]=0;gone.add(i)}}return gone}

test('the dial can leave the costly light out, and only that',()=>{
  assert.deepEqual(weights(7,{light:0}),[0,1,1,1,0,1,1,1]);assert.deepEqual(weights(7,{light:.5}),[0,1,1,1,.5,1,1,1]);assert.deepEqual(weights(0,{light:0}),weights(0));for(const bad of [-1,2,NaN,'1'])assert.throws(()=>weights(3,{light:bad}),RangeError)
})
test('until everything is there the first picture is drawn, and no look starts or checks more than one programme',()=>{
  const c=card({slow:3}),v=makeView(c.canvas,{rung:7,spare:0,light:false}),g=city(5);v.work(g,1e9);let was=c.n.programs,checks=c.n.checks,most=0
  const n=until(v,g,{each:()=>{most=Math.max(most,c.n.programs-was);was=c.n.programs;if(!v.closer)assert.deepEqual(v.size,v.old.size)}});assert.equal(most,1);assert.ok(n>300,`${n} looks`);assert.ok(c.n.checks>checks);assert.equal(v.failed,'')
  once(v,g);assert.equal(v.stats.cubes!==undefined&&v.rungs[7],1);assert.equal(v.rungs[4],0)
})
test('blocks that break while it gets ready are gone when it shows, every one',()=>{
  const c=card(),v=makeView(c.canvas,{rung:7,spare:0,light:false}),g=city(5),r=dice(9);v.work(g,1e9);let gone=0
  until(v,g,{each:n=>{if(n%40===0){const d=crash(g,r);gone+=d.size;v.mark(g,d)}}});assert.ok(gone>400,`${gone} broke`);once(v,g)
  const m=v.peek.maps.get(g),fresh=makeMaps(g.cells);let bad=0;for(let i=0;i<g.cells.length;i++)if(m.near[i]!==fresh.near[i])bad++;assert.equal(bad,0);for(let i=0;i<g.cells.length;i++)if((g.cells[i]>0)!==(m.state[i]===1||m.state[i]===3))bad++;assert.equal(bad,0)
})
test('a wall is never shown in a poorer light: without the first picture\'s light the closer one waits',()=>{
  const c=card(),old=firstView(c.canvas,{}),v=makeView(c.canvas,{over:old,rung:7,spare:0}),g=city(5),lit=old.outdoors.lit;let there=false;old.outdoors.lit=x=>there&&lit(x);v.work(g,1e9)
  until(v,g,{done:()=>v.peek.maps.has(g)&&!v.busy&&!!v.peek.S&&!!v.peek.glow||v.peek.maps.size===1&&!v.busy});once(v,g);assert.equal(v.closer,false);assert.equal(v.rungs[0],1,'the first picture is still up');assert.deepEqual(v.size,old.size)
  there=true;once(v,g);assert.equal(v.closer,true);assert.equal(v.rungs[4],1,'the light is whole from its first look')
})
test('back to the first picture and up again, without making anything twice',()=>{
  const c=card(),v=makeView(c.canvas,{rung:7,spare:0,light:false}),g=city(5);v.work(g,1e9);until(v,g);once(v,g);const made=c.n.programs;v.setLook(0);once(v,g);assert.equal(v.rungs[0],1);assert.deepEqual(v.size,v.old.size);assert.equal(v.closer,true,'it is still ready')
  v.setLook(1);once(v,g);assert.equal(v.rungs[7],1);assert.equal(c.n.programs,made);assert.throws(()=>v.setLook(3),RangeError)
})
test('a page that waits for a word shows the first picture until it is given',()=>{
  const c=card(),v=makeView(c.canvas,{rung:7,spare:0,light:false}),g=city(5);v.setLook(0);v.work(g,1e9);until(v,g);once(v,g);assert.equal(v.rungs[0],1);v.setLook(1);once(v,g);assert.equal(v.rungs[7],1)
})
test('it stands on the first picture it is given, and builds no second one',()=>{
  const c=card(),old=firstView(c.canvas,{}),had=c.n.programs,g=city(5);old.work(g,1e9);old.setScale(.74);const v=makeView(c.canvas,{over:old,rung:7,spare:0});assert.equal(c.n.programs,had);assert.ok(v.old===old);assert.equal(v.scale,.74);v.finish();v.work(g,1e9);once(v,g);assert.equal(v.failed,'');assert.equal(v.rungs[4],1)
})
test('the other cities are made ready too, and one that is not is shown by the first picture meanwhile',()=>{
  const c=card(),v=makeView(c.canvas,{rung:7,spare:0,light:false}),A=city(5),B=city(6);v.work(A,1e9);v.work(B,1e9);until(v,A);once(v,A)
  once(v,B,1);assert.deepEqual(v.size,v.old.size,'the first picture stands in');assert.equal(v.closer,false);until(v,B,{where:1});once(v,B,1);assert.equal(v.rungs[7],1);once(v,A);assert.equal(v.closer,true)
  const d=card(),w=makeView(d.canvas,{rung:7,spare:0,light:false});w.work(A,1e9);w.work(B,1e9);until(w,A);until(w,A,{done:()=>w.peek.maps.size===2&&!w.busy});once(w,B,1);assert.equal(w.closer,true,'no wait at all')
})
test('finish waits here for all of it, as stills and tests need',()=>{
  const c=card({slow:1e9}),v=makeView(c.canvas,{rung:7}),g=city(5);v.work(g,1e9);assert.equal(v.finish(),true);once(v,g);assert.equal(v.rungs[4],1);assert.equal(v.closer,true)
})
