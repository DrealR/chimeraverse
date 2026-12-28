// The same two people in both pictures: whoever is handed over once is drawn by whichever picture is on the screen.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeView} from './weave.mjs'
import {folkFS,folkVS} from './weave/mesh.mjs'
import {makeView as firstView} from '../fight/view.mjs'
import {makeFlesh} from '../fight/flesh.mjs'
import {makePerson} from '../fight/person.mjs'
import {fakeGL} from '../fight/fakepage.mjs'
import {wear,arena} from '../fight/arena.mjs'
import {worlds} from '../fight/voyage.mjs'
// A card that writes down which program drew which triangles, and what it was told.
function set({phone=false,rung=7,flesh=true}={}){
  const {gl}=fakeGL(undefined,{float:true}),drawn=[],told=[];let now=null;gl.useProgram=p=>{now=p};gl.bindVertexArray=v=>{gl.vao=v}
  gl.drawElements=(m,n)=>drawn.push({folk:now.shaders.some(s=>s.text===folkFS(phone)),n,vao:gl.vao});for(const k of ['uniform1f','uniform4fv','uniform3fv','uniform2fv']){const was=gl[k];gl[k]=(l,v)=>{was(l,v);told.push([l,typeof v==='number'?v:Array.from(v),now])}}
  const canvas={clientWidth:640,clientHeight:360,width:640,height:360,getContext:()=>gl},old=firstView(canvas,{phone}),put=[];if(flesh)old.flesh=makeFlesh(gl,{tier:phone?'phone':'wide',bake:null})
  const uploads=gl.bufferData;gl.bufferData=(t,d,...r)=>{if(d instanceof ArrayBuffer)put.push(d.byteLength);return uploads(t,d,...r)}
  const a=arena({seed:3}),s=a.s,view=makeView(canvas,{phone,over:old,rung}),W=worlds[0],kept=wear(),people=[0,1].map(i=>makePerson(i,kept))
  view.work(s.grid,1e9,0);view.finish()
  const show=(more={})=>{const m=s.f[0].x.map((v,k)=>(v+s.f[1].x[k])/2);view.begin();people.forEach((p,i)=>p.draw(view,s.f[i],s.f[i].x,{dt:1/60,time:1}));drawn.length=told.length=0;view.draw({eye:[m[0]+W.top[0],m[1]+W.top[1]+2,m[2]+W.top[2]+40],f:[0,0,-1],r:[1,0,0],fov:1,time:20,city:0,grid:s.grid,base:W.top,lamps:[],blur:0,cut:true,...more})}
  return {gl,view,old,s,people,show,drawn,told,put}
}
test('at every rung of the closer picture both are people, never blocks and never missing',()=>{
  const {view,show,drawn,old}=set();for(const r of [.4,1,3,4.6,5,7]){view.setDial(r);show();assert.equal(view.rungs[0],0,'the closer picture is up');assert.equal(view.stats.people,2);const mine=drawn.filter(d=>d.folk);assert.ok(mine.length>=2,`rung ${r}: ${mine.length} drawn`);assert.ok(mine.every(d=>d.n>9000),'whole bodies')}
  assert.equal(old.flesh.list.length,2)
})
test('while the first picture stands in, it shows the same two',()=>{
  const {view,show,drawn,old}=set();view.setLook(0);show();assert.equal(view.rungs[0],1);assert.equal(old.flesh.list.length,2);assert.equal(drawn.filter(d=>d.folk).length,0);assert.ok(drawn.length>=2)
})
test('a body is grown and sent to the card once, whichever picture asked first',()=>{
  const {view,show,drawn,put}=set();view.setLook(0);show();const first=new Set(drawn.map(d=>d.vao)),sent=put.length;view.setLook(2);view.finish();show();const then=drawn.filter(d=>d.folk);assert.ok(then.length>=2);assert.equal(put.length,sent,'sent again');assert.ok(then.every(d=>first.has(d.vao)),'other triangles')
})
test('every number the closer picture\'s body shader reads is one it was promised',()=>{
  for(const text of [folkFS(false),folkFS(true),folkVS]){const has=new Set([...text.matchAll(/uniform\s+(?:highp\s+|mediump\s+)?\w+\s+([^;]+);/g)].flatMap(([,l])=>l.split(',').map(n=>/\w+/.exec(n)[0]))),used=new Set([...text.replace(/\/\/[^\n]*/g,'').matchAll(/\bu[A-Z]\w*/g)].map(m=>m[0]));assert.deepEqual([...used].filter(n=>!has.has(n)),[])}
})
test('Oro\'s ring shows his charge there too',()=>{
  const {show,s,told,view}=set();s.f[1].charge=2.4e7;for(let i=0;i<120;i++)show();const said=told.filter(([l])=>l==='uCharge').map(([,v])=>v);assert.ok(said.length>=2,'nobody told it');assert.ok(said.some(v=>Math.abs(v-.6)<.02),said.join());assert.equal(view.failed,'')
})
test('who gathers stands before their own well, and dust in the air is there in the closer picture',()=>{
  const {show,told,s}=set(),dust=[{at:[0,60,0],foot:6,tall:9,thick:.05}];show({wells:[{at:[...s.f[0].x],size:3,a:1,own:true},{at:[...s.f[1].x],size:4,a:1}],dust})
  const last=n=>told.filter(([l])=>l===n||l===n+'[0]').at(-1)?.[1],well=last('uWell');assert.ok(well[3]>40,'holder at '+well[3]);assert.ok(well[7]<0,'a thrown well hides nobody who is clear before it: '+well[7]);assert.equal(last('uDust')[3],6);assert.deepEqual(last('uDustUp').slice(0,2).map(v=>+v.toFixed(3)),[9,.05]);assert.ok(last('uDustC').every(v=>v>0));assert.ok(Math.hypot(...last('uSun'))>.99)
})
test('without grown bodies of its own, as in the training room, the closer picture makes them beside the page and the plates wait',()=>{
  const {view}=set({flesh:false});assert.equal(view.flesh.ready('aster'),false);assert.equal(view.failed,'')
})
// A friend who was already watching joins over a line: the page calms the bodies and starts the list again, through the closer picture.
test('the closer picture hands on every word the bodies know outside of a picture: tier, ease and begin',()=>{
  const {view,old,show}=set();show();assert.equal(old.flesh.list.length,2)
  assert.equal(view.flesh.tier,old.flesh.tier);view.flesh.ease(true);view.flesh.begin();assert.equal(old.flesh.list.length,0,'the list starts again');view.flesh.ease(false);show();assert.equal(old.flesh.list.length,2)
  const bare=set({flesh:false}).view;assert.equal(bare.flesh.tier,undefined);bare.flesh.ease(true);bare.flesh.begin()
})
