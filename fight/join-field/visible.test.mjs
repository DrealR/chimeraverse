import test from 'node:test'
import assert from 'node:assert/strict'
import * as portrait from './pair.mjs'
const words=[{name:'Kite'},{name:'Kite'}],glass={left:12,top:9,right:842,bottom:586}
const ink=(i,x)=>({dataset:{seat:String(i)},textContent:'Kite · '+(i+1),
    getBoundingClientRect:()=>({left:x,top:88,right:x+75,bottom:105}),opacity:'1',visibility:'visible'})
const shown=(...marks)=>portrait.bothNamed({querySelectorAll:()=>marks,defaultView:{getComputedStyle:q=>q}},
    glass,[0,1],words)
test('a seated name in the corner is no substitute for the two legible names over their fighters',()=>{
 const a=ink(0,110),b=ink(1,405)
 assert.equal(shown(a,b),true)
 for(const mask of [{opacity:'0.22'},{visibility:'hidden'},{textContent:'Not their coat'},ink(1,825),ink(1,115),ink(0,405)]){
   assert.equal(shown(a,{...b,...mask}),false)
 }
 assert.equal(shown(a),false)
})
test('the two views wait for their ink instead of stopping on a fixed beat',async()=>{
 const both=async reader=>{
   const hand=i=>({active:true,seat:-1,match:{s:{tick:120,f:[{i:0},{i:1}]},people:[{name:'Kite'},{name:'Halo'}]},
     sharing:{owner:i===0,step:120,painted:true,ready:true,names:['Kite','Halo'],firstMs:140},
     sharedSum:()=>5345,to(){},share:async()=>'a link',take(){this.seat=i;return true},key(){this.seat=i;return true}})
   const a=hand(0),b=hand(1)
   let now=0
   const keep={thirty:a,hold:on=>{a.held=on},run:seconds=>{a.match.s.tick+=Math.round(seconds*120)}},visit={thirty:b,hold:on=>{b.held=on}}
   return portrait.meet({keep:()=>keep,visit:()=>visit,hands:{i:0,against:true},marked:reader,
      start:()=>{},now:()=>now,opened:()=>0,progress:()=>{},next:async()=>{
        now+=16;if(!a.held)a.sharing.step+=2
        b.sharing.step=a.sharing.step
      }})
 }
 const proof=await both(a=>a.sharing.step>=220)
 assert.ok(proof.step>=220)
 await assert.rejects(both(()=>false),/names/)
})
