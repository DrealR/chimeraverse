// The real page, where the closer picture arrives behind the first one.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
const rest=()=>new Promise(setImmediate)
async function until(page,over,most=9000){for(let n=0;n<most;n++){if(over())return n;page.turn();if(n%8===0)await rest()}assert.fail('it never came')}
const up=()=>chimera.view.closer&&chimera.view.rungs[1]===1&&!chimera.view.moving
const ink=()=>{const s=chimera.cities[chimera.here].s;return [s.tick,s.round,...s.f.flatMap(f=>[...f.x,...f.v,f.charge]),s.loose.n]}

test('the page opens on today\'s picture, and the closer one takes over by itself',async()=>{
  const page=openPage({float:true});await import('./play.mjs?closer');const was=chimera.view;assert.equal(was.old,undefined);page.turn();assert.ok(page.seen.cubes>500)
  await until(page,()=>chimera.view!==was);assert.equal(chimera.view.old,was);assert.equal(chimera.view.closer,false,'nobody waited for it');assert.equal(chimera.view.rungs[0],1)
  await until(page,up);assert.equal(chimera.view.failed,'');assert.equal(chimera.view.rungs[1],1);assert.equal(chimera.view.look_,2)
  chimera.strike('light',null);for(let i=0;i<60;i++)page.turn();page.close()
})
test('a phone gets it too, in the light of the first picture and with fewer dots',async()=>{
  const page=openPage({float:true,wide:390,tall:844,touch:true});await import('./play.mjs?closerphone');await until(page,up)
  assert.equal(chimera.view.look_,2);assert.equal(chimera.view.rungs[4],1);assert.equal(chimera.view.rungs[7],1);assert.equal(chimera.view.scale,.8);page.close()
})
test('a card that cannot draw it plays on with the first picture',async()=>{
  const page=openPage();await import('./play.mjs?plain');const was=chimera.view;for(let i=0;i<60;i++){page.turn();await rest()}assert.equal(chimera.view,was);assert.ok(page.seen.cubes>500);page.close()
})
test('when the card comes back, the first picture stands in and the closer one returns',async()=>{
  const page=openPage({float:true});await import('./play.mjs?back2');await until(page,()=>chimera.view.closer);const was=chimera.view
  page.get('sky').dispatchEvent(new Event('webglcontextlost',{cancelable:true}));page.get('sky').dispatchEvent(new Event('webglcontextrestored'));assert.notEqual(chimera.view,was);assert.equal(chimera.view.old,undefined);page.turn();assert.ok(page.seen.cubes>500)
  await until(page,()=>chimera.view.closer);assert.equal(chimera.view.failed,'');page.close()
})
test('stills can wait for it: finish() answers when all of it is there',async()=>{
  const page=openPage({float:true,search:'?rung=5',byHand:true});let there=false;import('./play.mjs?still').then(()=>there=true);while(!there){page.turn();await rest()}
  chimera.hold(true);assert.equal(await chimera.finish(),true);chimera.one(1/60);assert.equal(chimera.view.closer,true);assert.equal(chimera.view.dial,5);assert.equal(chimera.view.rungs[5],1);assert.equal(chimera.view.rungs[6],0);page.close()
})
test('the fight is the same fight under either picture',async()=>{
  const go=async(float,tag)=>{const page=openPage({float});await import('./play.mjs?same'+tag);chimera.hold(true);if(float)assert.equal(await chimera.finish(),true);const out=[];for(let i=0;i<4;i++){chimera.run(1);chimera.one(1/60);out.push(ink())}page.close();return out}
  assert.deepEqual(await go(true,1),await go(false,2))
})
test('the town beyond the fight stays whole in the closer picture, and what the fight broke still falls',async()=>{
  const page=openPage({float:true,search:'?rung=7',byHand:true});let there=false;import('./play.mjs?town').then(()=>there=true);while(!there){page.turn();await rest()}
  chimera.hold(true);assert.equal(await chimera.finish(),true);assert.equal(chimera.view.rungs[6],1,'pieces break the way their stuff breaks')
  const s=chimera.arena.s,seen=[],was=chimera.view.cube;chimera.view.cube=(...a)=>{seen.push(a);was(...a)}
  let broke=false;for(let i=0;i<240&&!broke;i++){chimera.run(.5);seen.length=0;chimera.one(1/60);broke=s.loose.n+s.slabs.length>0&&chimera.view.stats.fallen>0}assert.ok(broke,'nothing broke in two minutes')
  const town=seen.filter(a=>a[11]&32),fight=seen.filter(a=>!(a[11]&44)&&a[3]!==.23);assert.ok(town.length>100,`${town.length} blocks of the town`)
  const stats=chimera.view.stats;assert.ok(stats.cubes>=town.length,`${stats.cubes} drawn of ${town.length}`);assert.ok(stats.fallen>=fight.filter(a=>a[3]===2).length*.9,`${stats.fallen} of ${fight.length} pieces fell`);page.close()
})
