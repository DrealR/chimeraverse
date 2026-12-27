// The Games in the real page, through its own picture loop, with a controller and nothing else.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
const {hypot}=Math
test('a pad alone: the stick chooses, up steps in, the stick flies, right lets go twice, and no key was touched',async()=>{
  const page=openPage({search:'?open&games=5&watch',audio:false}),axes=[0,0,0,0],on=new Set();let stamp=0
  const pad=()=>({connected:true,index:0,mapping:'standard',id:'DualSense Wireless Controller',timestamp:++stamp,axes:[...axes],buttons:Array.from({length:18},(_,i)=>({pressed:on.has(i),touched:on.has(i),value:on.has(i)?1:0}))})
  globalThis.navigator.getGamepads=()=>[pad()]
  try{
    await import('../play.mjs');const c=globalThis.chimera,t=c.thirty,go=n=>{for(let i=0;i<n;i++)page.turn()},stick=(x,y,n=10)=>{axes[0]=x;axes[1]=y;go(n);axes[0]=axes[1]=0;go(6)},press=(k,n)=>{on.add(k);go(n);on.delete(k);go(6)}
    go(6);assert.ok(t.active);press(0,3)
    stick(1,0);let i=t.follow;assert.ok(i>=0,'the stick picks somebody');press(15,6);assert.ok(t.active&&t.follow>=0&&t.follow!==i,'the right arrow, short, goes to another');press(14,6);assert.ok(t.active&&t.seat<0);i=t.follow;stick(0,-1);assert.equal(t.seat,i,'and up is: be them')
    c.run(.1);const f=()=>t.match.s.f[i],x=[...f().x];axes[1]=-1;go(70);axes[1]=0;go(3);assert.ok(hypot(...f().x.map((v,k)=>v-x[k]))>4||f().out,'the stick flies them: '+x+' to '+f().x)
    assert.ok(t.match.tape.length>1,'and the presses are kept')
    if(t.seat>=0){press(15,60);assert.equal(t.seat,-1,'right kept down lets go of the body');assert.ok(t.active)}press(15,60);assert.equal(t.active,false,'and once more leaves')
  }finally{page.close()}
})
