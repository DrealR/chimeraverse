import test from 'node:test'
import assert from 'node:assert/strict'
import {makeBow} from './bow.mjs'
const card=()=>{const calls=[],gl=new Proxy({},{get:(o,k)=>k in o?o[k]:/^[A-Z_0-9]+$/.test(String(k))?String(k):(...a)=>{calls.push([k,...a]);return k==='getProgramParameter'?true:k.startsWith('create')?{}:k==='getUniformLocation'?a[1]:undefined}});return {gl,calls}}
const body=(i,x,v,more={})=>({i,x,v,mass:400,heldBy:[],hold:null,down:0,within:-1,sea:{wet:0},...more})
const pen=()=>{const lines=[];return {lines,glow:(...a)=>{assert.ok(a.flat().every(Number.isFinite));lines.push(a)}}}
const go=(f,o={},more={})=>{const {gl,calls}=card(),view={gl},p=pen(),said=[],b=makeBow({say:k=>said.push(k),...o});for(let i=0;i<3;i++){view.water=null;b.draw(view,p,{s:{f},at:i=>f[i].x,me:0,dt:.016,...more});view.water?.({into:{},W:9,H:9,VP:[],off:[0,0,0],noise:{},sea:0})}return {b,p,said,view,calls}}
const two=v=>[body(0,[0,300,0],[0,-v,0],{hold:{to:1}}),body(1,[0,297.6,0],[0,-v,0],{heldBy:[0]})]
test('two in one hold share one cap, in front of the lower one',()=>{const {b,p,calls}=go(two(200));assert.equal(b.caps.length,2);assert.ok(b.caps[0].tip[1]<297.6);assert.ok(p.lines.length>0);assert.ok(calls.some(c=>c[0]==='drawArrays'))})
test('slow, sideways, or in the sea: nothing at all',()=>{for(const f of [two(40),[body(0,[0,50,0],[200,0,0])],two(200).map(q=>({...q,sea:{wet:1}}))]){const {b,view}=go(f);assert.equal(b.caps.length,0);assert.equal(view.water,null)}})
test('what was drawn before it is still drawn',()=>{const {gl}=card(),view={gl},b=makeBow();let had=0;const f=two(200);for(let i=0;i<2;i++){view.water=()=>had++;b.draw(view,pen(),{s:{f},at:i=>f[i].x,me:0,dt:.016});view.water({into:{},W:9,H:9,VP:[],off:[0,0,0],noise:{},sea:0})}assert.equal(had,2)})
test('it says one thing to the one who is held, and once',()=>{const f=two(200);const {said}=go(f,{},{me:1});assert.deepEqual(said,['held'])})
test('the controller hears the fall, and nothing when less motion is asked for',()=>{assert.ok(go(two(200)).b.roar().strong>.2);assert.equal(go(two(200),{calm:true}).b.roar(),null);assert.equal(go(two(30)).b.roar(),null)})
test('the picture goes along above the two, comes down level at the end, and a hand on the camera wins',()=>{
  const f=two(300),b=makeBow(),q=()=>({eye:[0,302,14],f:[0,-.1,-1],r:[1,0,0]}),o=more=>({s:{f},at:i=>f[i].x,me:0,base:[0,0,0],...more});let y;for(let i=0;i<60;i++)y=b.lens(q(),.016,o());assert.ok(y.eye[1]>300&&y.f[1]<-.7,JSON.stringify(y))
  f[0].x=[0,20,0];f[1].x=[0,17.6,0];for(let i=0;i<20;i++)y=b.lens({eye:[0,22,14],f:[0,-.1,-1],r:[1,0,0]},.016,o());assert.ok(y.f[1]>-.5&&y.eye[1]>19,JSON.stringify(y))
  for(let i=0;i<40;i++)y=b.lens(q(),.016,o({hand:true}));assert.ok(!y||Math.hypot(y.eye[0],y.eye[1]-302,y.eye[2]-14)<.01);const c=makeBow({calm:true});assert.equal(c.lens(q(),.016,o()),null)
})
