// The two people while the closer picture arrives over the first one, and on a machine that cannot hold it. The real page, run where there is no screen.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
import {work} from './keep-up.mjs'
const rest=()=>new Promise(setImmediate)
async function open(tag,o={}){const page=openPage({float:true,byHand:true,...o});let there=false;import('./play.mjs?'+tag).then(()=>there=true);while(!there){page.turn();await rest()}return page}
const now=()=>chimera.cities[chimera.here].s
test('when the closer picture arrives, the two are the same people with the same pose and light, and it draws both',async()=>{
  const page=await open('stay',{search:'?rung=7'});chimera.hold(true);chimera.open()
  try{ // the card is taken away and given back, so the first picture stands in and the closer one arrives while somebody watches
    assert.equal(await chimera.finish(),true);for(const e of ['webglcontextlost','webglcontextrestored'])page.get('sky').dispatchEvent(new Event(e,{cancelable:true}));const first=chimera.view;assert.equal(first.old,undefined);for(let i=0;i<30;i++)chimera.one(1/60)
    const people=chimera.people;assert.deepEqual(first.flesh.list.filter(p=>!p.slight).map(p=>p.kind),['aster','oro'],'the first picture shows them meanwhile');assert.equal(await chimera.finish(),true);assert.notEqual(chimera.view===first,true);let thrown=0;const F=chimera.view.flesh,put=F.put;F.put=function(p){if(p.slight)thrown++;return put.call(this,p)};chimera.one(1/60)
    assert.deepEqual(chimera.people.map((p,i)=>p===people[i]),[true,true],'somebody was made anew');assert.equal(chimera.view.stats.people-thrown,2);assert.equal(chimera.view.failed,'')
  }finally{page.close()}
})
test('a phone that stays slow ends on the first picture with the simpler skin: still two people, with their blocks flying and the light round them',async()=>{
  const page=await open('slow',{wide:390,tall:844,touch:true,search:''});chimera.hold(true);chimera.open()
  try{
    assert.equal(await chimera.finish(),true);const closer=chimera.closer;assert.ok(closer,'the page tells how rich its picture is');for(let i=0;i<4000;i++)closer.step(work(closer.at,true)*.006)
    assert.equal(closer.at.look,0);const see=[],draw=chimera.view.draw;chimera.view.draw=function(o){see.push(o.see);return draw.call(this,o)};for(let i=0;i<4;i++)chimera.one(1/60)
    const first=chimera.view.old,flesh=first.flesh;assert.equal(flesh.tier,'least');assert.equal(flesh.list.filter(p=>!p.slight).length,2);assert.ok(flesh.stats.triangles>9000);
    // a wall between you and them still opens, with a rim of their own colour
    const F=now().f;let open_=null;now().minds.fill(false);for(let n=0;n<40&&!open_;n++){F.forEach((f,i)=>{f.x=[(i?24:-24)+n*3-60,14,n*2-40];f.v=[0,0,0]});for(let i=0;i<12;i++)chimera.one(1/60);open_=see.at(-1).find(o=>o.r>1)}assert.ok(open_,'no wall ever opened');assert.ok(open_.color.some(c=>c>.02))
    const f=now().f[1],sent=[],cube=chimera.view.cube;f.x=[0,90,0];now().f[0].chips=[];f.chips=Array.from({length:60},(_,k)=>({cell:{x:-9,y:-9,z:-9},id:1,x:[k*.1,93,0],v:[0,0,0],age:0,still:false}));chimera.view.cube=function(...a){sent.push(a);return cube.apply(this,a)};chimera.one(1/60)
    assert.equal(sent.filter(a=>a[3]===.23&&Math.abs(a[1]-93)<1).length,60,'blocks knocked off a body')/* only those, up here: somebody down in the street has arms as wide */
  }finally{page.close()}
})
