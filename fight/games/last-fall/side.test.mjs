import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sideCam,makeLens,open,EVERY,AWAY,HOLDS} from './side.mjs'
const pen=()=>({drawn:0,drawImage(){this.drawn++}})
function rig({fails=false}={}){
 const p=pen(),el={classList:{on:new Set,add(x){this.on.add(x)},remove(x){this.on.delete(x)}},getContext:()=>p,setAttribute(){}},home=[],calls=[];let t=0
 const view={gl:{canvas:{height:720}},size:[320,180],brush:'mine',flesh:{aside:'main'},picture:n=>calls.push('picture '+n),dropSide:()=>calls.push('drop'),draw:o=>{calls.push('draw');view.seen=o;if(fails)throw new RangeError('no room')}}
 const cam=sideCam({now:()=>t,canvas:()=>el,home:()=>({append:x=>home.push(x)})}),g={s:{f:[{i:0,x:[0,60,0],v:[0,-9,4],out:true}]}}
 return {cam,view,g,el,home,calls,p,tick:ms=>{t+=ms}}}
test('Given somebody falls and the main picture has gone back, When the page draws, Then the small one has its own picture and the main one gets everything back',()=>{
 const r=rig();r.tick(100);r.cam.draw(r.view,{base:[0,0,0],harbor:null},{g:r.g,i:0})
 assert.deepEqual(r.calls,['picture 3','draw','picture 0']);assert.equal(r.view.brush,'mine');assert.equal(r.view.flesh.aside,'main');assert.equal(r.p.drawn,1);assert.ok(r.el.classList.on.has('on'));assert.equal(r.cam.shot.i,0)
 r.tick(EVERY/2);r.cam.draw(r.view,{base:[0,0,0]},{g:r.g,i:0});assert.equal(r.p.drawn,1,'not more often than it needs')
 r.tick(EVERY);r.cam.draw(r.view,{base:[0,0,0]},{g:r.g,i:0});assert.equal(r.p.drawn,2);assert.equal(r.home.length,1)
 r.cam.draw(r.view,{},{g:r.g,i:-1});assert.equal(r.cam.shot,null);assert.ok(!r.el.classList.on.has('on'));assert.equal(r.calls.at(-1),'drop')
 const n=r.calls.length;r.cam.draw(r.view,{},{g:r.g,i:-1});assert.equal(r.calls.length,n,'nothing to do costs nothing')})
test('Given the small picture cannot be drawn, When it fails, Then the main picture is whole, the error is told once and the round goes on',()=>{
 const told=[],was=globalThis.reportError;globalThis.reportError=e=>told.push(e)
 try{const r=rig({fails:true});r.tick(100);r.cam.draw(r.view,{base:[0,0,0]},{g:r.g,i:0});r.tick(100);r.cam.draw(r.view,{base:[0,0,0]},{g:r.g,i:0})
  assert.equal(told.length,1);assert.deepEqual(r.calls.slice(-2),['picture 0','drop']);assert.equal(r.view.brush,'mine');assert.equal(r.cam.shot,null)}finally{globalThis.reportError=was}})
test('Given the body ends inside a house, When nobody can see it any more, Then the last good picture stays a moment, the small one closes and does not come back for this fall',()=>{
 const r=rig();r.tick(100);let shut=false;const at={g:r.g,i:0,solid:()=>shut};r.cam.draw(r.view,{base:[0,0,0]},at);assert.equal(r.p.drawn,1);shut=true
 for(let k=0;k<HOLDS;k++){r.tick(EVERY);r.cam.draw(r.view,{base:[0,0,0]},at);assert.equal(r.p.drawn,1,'it filmed a wall');assert.ok(r.cam.shot)}
 r.tick(EVERY);r.cam.draw(r.view,{base:[0,0,0]},at);assert.equal(r.cam.shot,null);shut=false;r.tick(EVERY);r.cam.draw(r.view,{base:[0,0,0]},at);assert.equal(r.cam.shot,null)
 r.cam.draw(r.view,{},{g:r.g,i:-1});r.tick(EVERY);r.cam.draw(r.view,{base:[0,0,0]},at);assert.ok(r.cam.shot,'the next fall has it again')})
test('Given a wall on one side, When the lens takes its place, Then it stands on the open side, looks at the body and stays there',()=>{
 const wall=p=>p[0]>3,l=makeLens(),a=[0,40,0],L=l.look(0,a,[0,-20,8],[0,0,0],wall)
 assert.ok(L.eye[0]<3);assert.equal(open(a,L.eye,wall),1);const w=a.map((x,k)=>x-L.eye[k]),n=Math.hypot(...w);assert.ok(n>AWAY*.8&&n<AWAY*1.5);assert.ok(Math.abs(w.reduce((s,x,k)=>s+x/n*L.f[k],0)-1)<1e-9)
 let before=L.eye;for(let k=1;k<60;k++){const M=l.look(0,[0,40-k*.3,0],[0,-20,8],[0,0,0],wall);assert.ok(Math.hypot(...M.eye.map((x,j)=>x-before[j]))<.31,'it jumped');before=M.eye}})
test('Given two renderers, one in front of the other, When the small picture asks for its own frames, Then both know the word',()=>{
 for(const f of ['../../view.mjs','../../../matter/weave.mjs']){const s=readFileSync(new URL(f,import.meta.url),'utf8');assert.match(s,/dropSide/,f);assert.match(s,/twin===3\?20/,f)}})
