// There are two pictures: the first one, and the closer one that takes the screen on a good card. The one on the screen has to draw the light close to the body: here the card is asked what was drawn.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
import {sources,flat,makeCharge} from './charge.look.mjs'
const rest=()=>new Promise(setImmediate)
async function open(tag,options){const page=openPage({byHand:true,...options});let there=false;import('./play.mjs?'+tag).then(()=>there=true);while(!there){page.turn();await rest()}chimera.hold(true);if(options.float)assert.equal(await chimera.finish(),true);return page}
for(const [name,options] of [['the closer picture',{float:true}],['the first picture',{float:false}]])test('whoever gathers wears their light in '+name,async()=>{
  const page=await open('charge-'+options.float,options);if(options.float)assert.equal(chimera.view.closer,true)
  let now=null,n=0;const gl=chimera.view.gl,use=gl.useProgram;gl.useProgram=p=>{now=p;use?.(p)};for(const k of ['drawArrays','drawArraysInstanced']){const was=gl[k];gl[k]=(...a)=>{if(now?.shaders?.some(s=>s.text===sources.skin[1]))n++;was?.(...a)}}
  for(let i=0;i<60*40&&!n;i++){chimera.run(1/30);chimera.one(1/60)}
  assert.ok(n,'nobody gathering in eighty seconds was drawn with their light');page.close()
})
test('the skin is as large as the body, however long the eye\'s own directions are',()=>{
  // The page hands over right and up already shortened by how wide the eye sees. Taken as they are, the light shrinks into the body and nobody sees it.
  const one={r:[1,0,0],u:[0,1,0],f:[0,0,1],off:[0,0,10]},page={...one,r:[1.02,0,0],u:[0,.58,0]},a=flat(one,[0,0,0],null,[0,1,0]),b=flat(page,[0,0,0],null,[0,1,0])
  for(const k of ['side','rise','segments','box','crown'])a[k].forEach((v,i)=>assert.ok(Math.abs(v-b[k][i])<1e-5,k+' '+v+' became '+b[k][i]))
  assert.ok(b.box[3]-b.box[1]>3,'a body three and a half metres tall')
})
test('the ring lies on whatever they stand over, the level sea too, and never above somebody who is under it',()=>{
  const sea={cell:2,X:8,Y:8,Z:8,inside:()=>true,get:()=>0},pen=new Proxy({},{get:()=>()=>{}})
  const rings=y=>{const c=makeCharge();for(let i=0;i<40;i++)c.draw(pen,{bodies:[{id:0,lens:{bend:0},glow:{radius:1},hush:0}],stones:[],bolts:[],cracks:[]},{at:()=>[0,y,0],door:()=>1,tint:()=>[1,1,1],time:i/60,f:()=>({charge:4e7,v:[0,0,0]}),grid:sea});return c.now.rings.length}
  assert.equal(rings(2),1);assert.equal(rings(9),0);assert.equal(rings(-3),0)
})
