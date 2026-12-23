// The clear screen: a picture that keeps its size, a chat of glass, words that leave, and a lens that opens without stretching a face.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {openPage} from './fakepage.mjs'
import {makeGlass,wider,reads,STILL,NEWS,RESTS,EDGE,MOST} from './glass.mjs'
import {opening} from './voyage.mjs'
const css=readFileSync(new URL('./index.html',import.meta.url),'utf8')
const el=()=>{const on=new Set;return {textContent:'',focused:0,attrs:{},classList:{add:c=>on.add(c),contains:c=>on.has(c),toggle:(c,v)=>{v?on.add(c):on.delete(c)}},setAttribute(k,v){this.attrs[k]=String(v)},focus(){this.focused=1},blur(){this.focused=0}}}
const made=(store=null)=>{const all={body:el()};for(const n of ['mid','mode','whisper','talkto','broad','line'])all[n]=el();const g=makeGlass({body:all.body,get:n=>all[n],store});return {g,all,is:(n,c)=>all[n].classList.contains(c),run(s,o){for(let i=0;i<Math.round(s*60);i++)g.step(1/60,o)}}}
let n=0
async function visit(size,run,store){
  const page=openPage(size),had=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),kept=store??new Map;Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v),removeItem:k=>kept.delete(k)}})
  await import('./play.mjs?glass='+n++);const g=globalThis.chimera;g.open()
  try{await run({page,g,body:page.doc.body,sky:page.get('sky'),frames(k){for(let i=0;i<k;i++){g.pad();g.one(1/60)}},is:c=>page.doc.body.classList.contains(c)})}finally{page.close();had?Object.defineProperty(globalThis,'localStorage',had):delete globalThis.localStorage}
}
test('the lens opens as far as a face at the edge still looks like a face, and no further',()=>{
  for(const aspect of [.46,.56,.75,1,1.33,1.6,1.78,2.17,2.4,3.5])for(const wide of [0,.4,1]){const o=opening(wide,aspect),k=wider(o),far=Math.max(o.tx,o.ty)*k
    assert.ok(k>=1&&k<=MOST);if(k>1)assert.ok(Math.hypot(1,far)<=EDGE+1e-9,`${aspect} ${wide}: ${Math.hypot(1,far)}`)}
  assert.ok(wider(opening(0,16/9))>1.2,'on a laptop it is worth the button');for(const bad of [{tx:0,ty:0},{tx:NaN,ty:1},{tx:1/0,ty:1}])assert.equal(wider(bad),1)
})
test('the choice is remembered on the device, and a device that keeps nothing still works',()=>{
  const kept=new Map,store={getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v)},a=made(store);assert.equal(a.g.wide,false);assert.equal(a.g.broad({tx:1,ty:.5}),1);a.g.broaden();assert.equal(made(store).g.wide,true)
  const broken={getItem(){throw 1},setItem(){throw 1}},b=made(broken);assert.equal(b.g.wide,false);b.g.broaden();assert.equal(b.g.wide,true);let was=1;for(let i=0;i<200;i++){b.g.step(1/60);const k=b.g.broad({tx:1,ty:.5});assert.ok(k>=was&&k-was<.03,'it opens, it does not jump');was=k}assert.ok(was>1.2)
})
test('words are there while they are news',()=>{
  const {g,all,is,run}=made();all.mid.textContent='0 – 0';all.mode.textContent='Aster plays itself';run(1);assert.ok(is('mid','fresh')&&is('mode','fresh')&&!is('body','still'));run(NEWS);assert.ok(!is('mid','fresh')&&!is('mode','fresh')&&is('body','still'))
  all.mid.textContent='1 – 0';run(.1);assert.ok(is('mid','fresh')&&!is('mode','fresh'));g.stir();run(.1);assert.ok(!is('body','still'));run(STILL+.2);assert.ok(is('body','still'));run(1,{far:true});assert.ok(is('mid','fresh')&&is('body','far'));assert.ok(!is('mode','fresh'),'who flies your body is old news on the way too')
})
test('a closed chat shows a line you asked for, and only now and then one about the fight',()=>{
  const {g,is,run}=made();assert.equal(g.said('Oro takes the beam on the guard.',false),true);run(.1);assert.ok(is('whisper','fresh'));run(10);assert.ok(!is('whisper','fresh'))
  let shown=0,told=0;for(let i=0;i<120;i++){if(i%3===0&&g.said('Aster lands one on the shoulder.',false))told++;run(1);if(is('whisper','fresh'))shown++}assert.ok(told>=5&&shown<60,`${told} lines, ${shown} s of 120`)
  assert.equal(g.said('That was the spring law.'),true,'an answer never waits');assert.equal(g.said(''),false);g.talk(true);assert.equal(g.said('x'),false,'an open chat needs no second line');run(.1);assert.ok(!is('whisper','fresh'));assert.ok(reads('a '.repeat(500))<=9&&RESTS>5)
})
for(const [name,size] of [['laptop',{wide:1280,tall:720}],['phone',{touch:true,wide:390,tall:844}],['phone on its side',{touch:true,wide:844,tall:390}]])test(`${name}: the chat starts closed, opens over the picture, and the picture never changes size`,()=>visit(size,({page,sky,frames,is,g})=>{
  const full=()=>assert.deepEqual([sky.clientWidth,sky.clientHeight,page.get('stage').clientWidth,page.get('stage').clientHeight],[size.wide,size.tall,size.wide,size.tall])
  frames(30);full();assert.ok(is('glass')&&!is('talk')&&!is('alone'));page.click(page.get('talkto'));assert.ok(is('talk'));frames(20);full();page.click(page.get('talkto'));assert.ok(!is('talk'));full()
  page.down('KeyT');page.up('KeyT');assert.ok(is('talk'));frames(5);full();page.down('KeyT');page.up('KeyT');assert.ok(!is('talk'));page.down('Enter');page.up('Enter');assert.ok(is('talk'));page.down('Escape');assert.ok(!is('talk'));assert.equal(g.arena.s.minds[g.me]!==false,true,'none of it takes over a fighter')
}))
test('typing moves nobody, and Escape or an empty line closes the chat',()=>visit({wide:1280,tall:720},({page,frames,is,g})=>{
  const box=page.get('line'),type=(code,key=code)=>{const e=new Event('keydown',{cancelable:true});Object.assign(e,{code,key,repeat:false});Object.defineProperty(e,'target',{value:box});page.world.dispatchEvent(e);return e}
  page.down('KeyT');page.up('KeyT');for(const k of ['KeyW','Space','KeyJ','KeyF','Digit1','KeyI','KeyH','KeyT','KeyO'])assert.equal(type(k).defaultPrevented,false,k);frames(4);assert.equal(!!g.arena.s.minds[g.me],true,'the fighter still plays itself');assert.equal(g.trip,null);assert.ok(is('talk')&&!is('alone'))
  type('Escape','Escape');assert.ok(!is('talk'));page.down('KeyT');page.get('talk').dispatchEvent(new Event('submit',{cancelable:true}));assert.ok(!is('talk'),'an empty line closes it');page.down('KeyT');box.value='why?';page.get('talk').dispatchEvent(new Event('submit',{cancelable:true}));assert.ok(is('talk'),'a line of yours does not');assert.equal(box.value,'')
}))
test('the touchpad of a controller opens it and closes it',()=>visit({wide:1280,tall:720},({frames,is})=>{
  const pad=on=>{globalThis.navigator.getGamepads=()=>[{connected:true,mapping:'standard',id:'DualSense',axes:[0,0,0,0],buttons:Array.from({length:18},(_,i)=>({pressed:i===17&&on,value:i===17&&on?1:0}))}]};pad(false);frames(3);pad(true);frames(3);assert.ok(is('talk'));pad(false);frames(3);pad(true);frames(2);assert.ok(!is('talk'))
}))
test('the voice above the fight takes the place of a line about the fight, never of a line somebody asked for',()=>{const g=makeGlass({body:{classList:{add(){},toggle(){},contains:()=>false}},get:()=>null});g.step(20);assert.ok(g.said('They crossed in the air.',false));assert.ok(!g.busy);assert.ok(g.yield());g.step(1);assert.ok(!g.said('And again.',false),'it rests as after any line');g.said('You asked.',true);assert.ok(g.busy);assert.ok(!g.yield());g.step(20);assert.ok(!g.busy)
  assert.match(css,/body\.alone :is\(#crier,#hurts\),[^{]*\{display:none\}/,'neither the voice nor the numbers are in the picture with the controls hidden')})
test('the picture with the controls hidden is reached as before, and none of the new styles touch it',()=>visit({wide:1280,tall:720},({page,frames,is})=>{
  page.down('KeyH');page.up('KeyH');assert.ok(is('alone')&&!is('talk'));frames(3);page.click(page.get('fold'));assert.ok(!is('alone'));page.click(page.get('fold'));assert.ok(is('alone'));page.down('KeyH');assert.ok(!is('alone'))
  const sheet=css.slice(css.indexOf('<style>'),css.indexOf('</style>')).replace(/\/\*[\s\S]*?\*\//g,'');for(const m of sheet.matchAll(/([^{}]+)\{[^{}]*\}/g))for(const one of m[1].split(/,(?![^(]*\))/))if(/\.(glass|talk|still|fresh|hands|far)\b/.test(one))assert.match(one,/\.glass:not\(\.alone\)|^\s*body:is\(\.alone,\.glass\)/,one)
}))
test('the wide camera opens the lens of the real page and is there again next time',async()=>{
  const kept=new Map,fov=async(press)=>{let f=9;await visit({wide:1280,tall:720},({page,g,frames})=>{if(press)for(const n of [1,2])page.click(page.get('broad'));frames(110);const draw=g.view.draw;g.view.draw=function(q){f=Math.min(f,q.fov);return draw.call(this,q)};frames(60)},kept);return f} // a blow opens the lens for a moment, so what is measured is the quietest picture
  const usual=await fov(false),wide=await fov(true),again=await fov(false);assert.ok(Math.tan(wide/2)>Math.tan(usual/2)*1.08,`${usual} ${wide}`);assert.ok(Math.tan(again/2)>Math.tan(usual/2)*1.08) // the shoulder camera opens a little by itself with speed, so the gap is smaller than it was
})
