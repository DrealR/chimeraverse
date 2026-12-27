// The camera button moves the camera on at every press, also while you fly and look around. In an earlier game, 20 presses moved it on 4 times:
// with the view turned, the button only swung it back behind them, and the fourth place (free) never said that it was on.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
import {AT} from './padmap.mjs'
import {PLACES} from './freelook.mjs'
test('every press is the next camera, flying or standing, with the view turned away, and each one says its name',async()=>{
  const page=openPage({touch:false,wide:1280,tall:720});let axes=[0,0,0,0],on=[]
  globalThis.navigator.getGamepads=()=>[{connected:true,mapping:'standard',id:'pad',index:0,axes,buttons:Array.from({length:18},(_,i)=>({pressed:on.includes(i),value:+on.includes(i)}))}]
  await import('./play.mjs?nextcamera');const g=globalThis.chimera,reins=()=>globalThis.chimeraLook.reins,said=()=>globalThis.document.getElementById('caption')?.textContent??''
  const go=k=>{for(let i=0;i<k;i++){g.pad();g.one(1/60)}},press=()=>{on=[AT.l2];go(3);on=[AT.l2,AT.down];go(3);on=[AT.l2];go(2);on=[];go(2)}
  try{
    g.open();go(40);let turned=0
    for(const [name,hold] of [['flying and turning',[0,-1,.9,0]],['standing, looking aside',[0,0,.9,0]]]){
      const seen=[]
      for(let i=0;i<4;i++){axes=hold;go(26);turned+=!!reins().away;press();seen.push(reins().free?'free':reins().state.ask);assert.match(said(),/^Camera: /,`${name}, press ${i+1} says which camera: ${said()}`)}
      assert.deepEqual(seen,[PLACES.runner,PLACES.wide,'free',PLACES.shoulder],name+': '+seen.join(' | '))
    }
    assert.ok(turned>=4,'the view really was turned away before most presses: '+turned+' of 8')
  }finally{page.close()}
})
test('the three places are well apart',()=>{assert.ok(PLACES.runner>=PLACES.shoulder*1.7);assert.ok(PLACES.wide>=PLACES.runner*1.7)})
