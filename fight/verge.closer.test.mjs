// There are two pictures: the first one, and the closer one that takes the screen on a good card. The one on the screen has to draw the bolts: here the card is asked what was drawn.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
const rest=()=>new Promise(setImmediate)
async function open(tag,options){const page=openPage({byHand:true,...options});let there=false;import('./play.mjs?'+tag).then(()=>there=true);while(!there){page.turn();await rest()}chimera.hold(true);if(options.float)assert.equal(await chimera.finish(),true);return page}
function listen(gl){let now=null,n=0;const use=gl.useProgram,draw=gl.drawArraysInstanced;gl.useProgram=p=>{now=p;use?.(p)};gl.drawArraysInstanced=(...a)=>{if(now?.shaders?.some(s=>s.text.includes('uniform vec4 uA[')&&s.text.includes('uPen')))n++;draw?.(...a)};return {take(){const k=n;n=0;return k}}}
// Said inside the law's own step, so it goes the way every event goes: through the page's present().
function bolt(a,w=chimera.paths.worlds[chimera.here]){const was=w.step;w.step=(...u)=>{const r=was(...u),s=a.s;w.step=was;s.events.push({type:'verge-bolt',by:0,at:[...s.f[0].x],seed:4711,close:180,pushed:[],energy:0,hops:0});return r}}
for(const [name,options] of [['the closer picture',{float:true}],['the first picture',{float:false}]])test('black lightning is drawn by '+name+', in the same frame or the next, and then no more',async()=>{
  const page=await open('verge-'+options.float,options);if(options.float)assert.equal(chimera.view.closer,true);chimera.open();for(let i=0;i<300&&!(chimera.door.inside&&i>240);i++)chimera.one(1/60);const t0=chimera.arena.s.tick;chimera.one(1/60);chimera.one(1/60);assert.ok(chimera.arena.s.tick>t0,'the fight stands still')
  const card=listen(chimera.view.gl);chimera.one(1/60);assert.equal(card.take(),0);bolt(chimera.arena)
  let first=-1,last=-1;for(let i=0;i<40;i++){chimera.one(1/60);if(card.take()){if(first<0)first=i;last=i}}
  assert.ok(first>=0&&first<=1,'drawn in frame '+first);assert.ok(last<=14,'still there in frame '+last);page.close()
})
