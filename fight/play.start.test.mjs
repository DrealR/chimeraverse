// The page while it is still opening. Its picture is made over several loading frames, and play waits for it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
const rest=()=>new Promise(setImmediate)
// The card takes `wait` looks before it says its programs are linked.
function slow(page,wait){const ext=page.gl.getExtension,ask=page.gl.getProgramParameter,link=page.gl.LINK_STATUS,card={looks:0,links:0};page.gl.getExtension=k=>k==='KHR_parallel_shader_compile'?{COMPLETION_STATUS_KHR:'linked?'}:ext(k)
  page.gl.getProgramParameter=(p,k)=>{if(k==='linked?')return ++card.looks>wait;if(k===link)card.links++;return ask(p,k)};page.gl.isContextLost=()=>false;return card}
async function until(over,page,each=()=>{}){let n=0;for(;n<600;n++){for(let i=0;i<4;i++)await rest();if(over())return n;each();page.turn()}assert.fail('it never opened')}

test('the page stays awake while the picture is made, and nothing moves or shows until it is whole',async()=>{
  const page=openPage({byHand:true}),card=slow(page,20);let there=false;const opening=import('./play.mjs?slow').then(()=>there=true)
  const frames=await until(()=>there,page,()=>{assert.equal(globalThis.chimera,undefined);assert.equal(page.seen.draws+page.seen.shells,0);assert.notEqual(page.get('pinsay').textContent,'Hold the pin');if(card.looks<=20)assert.equal(card.links,0)})
  await opening;assert.ok(frames>=20,'frames '+frames);assert.equal(page.seen.draws,0,'open, but no frame has come yet');assert.equal(page.get('pinsay').textContent,'Hold the pin')
  page.turn();assert.ok(page.seen.draws>0,'the first frame is a whole one');assert.deepEqual(globalThis.chimera.view.flesh.list.filter(p=>!p.slight).map(p=>p.kind),['aster','oro'],'both fighters are in it');page.close()
})
test('the two bodies are made in the loading frames too, a piece at a time, and the first picture makes nothing',async()=>{
  const page=openPage({byHand:true}),{gl}=page,put=gl.bufferData;globalThis.Worker=class{postMessage(){}terminate(){}} // a helper that has not answered yet
  const grown=[],looks=new Map(),early=[];let turnAt=0,there=false;gl.bufferData=(...a)=>{if(a[1] instanceof ArrayBuffer&&a[1].byteLength>1e5)grown.push(turnAt);return put(...a)}
  // The card links each program on its own time, and is asked how it went only once it has said it is done.
  const ext=gl.getExtension,ask=gl.getProgramParameter,link=gl.LINK_STATUS;gl.isContextLost=()=>false;gl.getExtension=k=>k==='KHR_parallel_shader_compile'?{COMPLETION_STATUS_KHR:'linked?'}:ext(k)
  gl.getProgramParameter=(p,k)=>{if(k==='linked?'){looks.set(p,(looks.get(p)??0)+1);return looks.get(p)>3}if(k===link&&!(looks.get(p)>3))early.push(p);return ask(p,k)}
  import('./play.mjs?bodies').then(()=>there=true);await until(()=>there,page,()=>turnAt++)
  assert.equal(early.length,0,early.length+' programs were waited for');assert.equal(grown.length,2,'bodies on the card: '+grown.length)
  turnAt=-1;page.turn();assert.ok(!grown.includes(-1),'a body was grown while the player waited');assert.ok(page.seen.draws>0);page.close()
})
test('a tab at the back has no frames, and opens all the same',async()=>{
  const page=openPage({byHand:true});slow(page,2);page.doc.hidden=true;let there=false;import('./play.mjs?back').then(()=>there=true);for(let i=0;i<4000&&!there;i++)await new Promise(f=>setTimeout(f,1));assert.ok(there);assert.ok(globalThis.chimera);page.close()
})
test('a picture that cannot be made says so, and play never starts',async()=>{
  const page=openPage({byHand:true});slow(page,2);const ask=page.gl.getProgramParameter,link=page.gl.LINK_STATUS;page.gl.getProgramParameter=(p,k)=>k===link?false:ask(p,k);let why=null;import('./play.mjs?bad').catch(e=>why=e)
  await until(()=>why,page);assert.match(why.message,/^sky: /);assert.equal(globalThis.chimera,undefined);assert.equal(page.seen.draws,0);page.close()
})
