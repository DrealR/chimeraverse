// There are two pictures: the first one, and the closer one that takes the screen on a good card. Each finishes its own frame.
// So it is not enough that the page would like ink. The picture that is on the screen has to draw it: here the card is asked what was drawn.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
import {greatest} from './greatest.mjs'
const rest=()=>new Promise(setImmediate)
async function open(tag,options){const page=openPage({byHand:true,...options});let there=false;import('./play.mjs?'+tag).then(()=>there=true);while(!there){page.turn();await rest()}chimera.hold(true);if(options.float)assert.equal(await chimera.finish(),true);return page}
function listen(gl){let now=null,n=0;const use=gl.useProgram,draw=gl.drawArrays;gl.useProgram=p=>{now=p;use?.(p)};gl.drawArrays=(...a)=>{if(now?.shaders?.some(s=>s.text.includes('sampler2D uPic,uDeep,uBrush')))n++;draw(...a)};return {take(){const k=n;n=0;return k}}}
// The hit is said inside the law's own step, so it goes the way every hit goes: through the page's present().
function strike(a,w=chimera.paths.worlds[chimera.here]){const was=w.step;w.step=(...u)=>{const r=was(...u),s=a.s;w.step=was;s.ink.last=-1e6;s.events.push({type:'win',by:0,to:1,side:0,at:[...s.f[1].x],energy:2e7});greatest(s);return r}}
for(const [name,options] of [['the closer picture',{float:true}],['the first picture',{float:false}]])test('a hit that decides is drawn in ink by '+name+', in the same frame or the next',async()=>{
  const page=await open('ink-'+options.float,options);if(options.float)assert.equal(chimera.view.closer,true)
  chimera.open();for(let i=0;i<300&&!(chimera.door.inside&&i>240);i++)chimera.one(1/60);const t0=chimera.arena.s.tick;chimera.one(1/60);chimera.one(1/60);assert.ok(chimera.arena.s.tick>t0,'the fight stands still')
  const card=listen(chimera.view.gl);chimera.one(1/60);assert.equal(card.take(),0,'ink with nobody hit')
  strike(chimera.arena);let first=-1,all=0;for(let i=0;i<70;i++){chimera.arena.s.ink.last=chimera.arena.s.ink.tick;if(!i)chimera.arena.s.ink.last=-1e6;chimera.one(1/60);const n=card.take();assert.ok(n<=1);if(n&&first<0)first=i;all+=n}
  assert.ok(first>=0&&first<=1,'asked for in frame '+first);assert.ok(all>=34&&all<=42,all+' frames of ink, about 0.66 s');page.close()
})
test('two people, two pictures: each is drawn in ink, whole, on its own; the words have an edge for as long, and calm is one still drawing',async()=>{
  const page=openPage({wide:1280,tall:720,float:true}),A=0;let list=[];Object.defineProperty(globalThis,'navigator',{value:{getGamepads:()=>list},configurable:true,writable:true});await import('./play.mjs?ink-two');const g=globalThis.chimera
  const pad=(down=[])=>({connected:true,mapping:'standard',id:'DualSense',axes:[0,0,0,0],buttons:Array.from({length:18},(_,i)=>({pressed:down.includes(i),value:down.includes(i)?1:0}))}),pads=(...l)=>{list=l.map((x,i)=>({...pad(x),index:i}))},frames=k=>{for(let i=0;i<k;i++){g.pad();g.one(1/60)}}
  g.two.set(true);g.hold(true);assert.equal(await g.finish(),true);g.open();frames(260);pads([A],[]);frames(3);pads([],[A]);frames(3);pads([],[]);frames(12);assert.ok(g.two.on,'two pictures')
  const card=listen(g.view.gl),edged=()=>page.doc.body.classList.contains('inked');frames(1);assert.equal(card.take(),0);assert.equal(edged(),false);strike(g.arena)
  const seen=[];let words=0;for(let i=0;i<70;i++){g.arena.s.ink.last=i?g.arena.s.ink.tick:-1e6;frames(1);const n=card.take();if(n)seen.push(n);if(edged())words++;assert.equal(edged(),n>0,'the edge comes and goes with the ink')}
  assert.ok(seen.length>=34&&seen.every(n=>n===2),'drawn '+[...new Set(seen)]+' times in a frame');assert.equal(edged(),false);assert.ok(words>30);page.close();try{localStorage.removeItem('chimera.two')}catch{/* the pretend page has none */}
})
