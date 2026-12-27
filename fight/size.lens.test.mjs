// The lens of somebody small and of somebody large: never in a wall, as far as it should be where there is room. Runs beside the game's files.
import test from 'node:test'
import assert from 'node:assert/strict'
import {begin,step,eyeOf} from './freelook.mjs'
import {armOf} from './size.view.mjs'
const len=v=>Math.hypot(...v),hero=(x,face=[0,0,-1])=>({x,v:[0,0,0],face}),solidOf=boxes=>x=>x[1]<2||boxes.some(([a,b])=>x.every((v,i)=>v>a[i]&&v<b[i])),free=()=>false
function run(k,{x=[0,0,0],yaw=0,tilt=-.14,solid=x=>x[1]<2,ticks=240,turn=0}={}){
  const w={foes:[],size:armOf(k),target:null,solid,low:2,aspect:1.6,hero:hero([x[0],2+2.2*k,x[2]])};let s=begin({yaw,tilt,dist:10}),worst=null
  for(let i=0;i<ticks;i++){s=step(s,{turn:[turn/60,0],zoom:1},w,1/60);const e=eyeOf(s,w);assert.ok(e.every(Number.isFinite));if(solid(e))worst=e}
  return {s,e:eyeOf(s,w),w,worst}
}
test('in the open the lens stands as many metres away as the size asks, and above the street',()=>{for(const k of [.2,.5,1,2,4]){const {e,w,worst}=run(k);assert.equal(worst,null);const d=len(e.map((v,i)=>v-w.hero.x[i]));assert.ok(d>10*armOf(k)*.8&&d<10*armOf(k)*1.25,k+': '+d);assert.ok(e[1]>2)}})
test('with walls behind and beside, whatever the size and however fast one looks round, the lens is never in a wall',()=>{
  const solid=solidOf([[[-60,0,3],[60,40,9]],[[4,0,-60],[10,40,9]],[[-30,0,-40],[-14,30,-10]]]);for(const k of [.2,.5,1,1.6])for(const turn of [0,.8,-2]){const {worst}=run(k,{solid,turn,ticks:400});assert.equal(worst,null,k+' '+turn+' '+worst)}
})
test('somebody large with a wall behind them is still seen from as far away as they are tall',()=>{
  const solid=solidOf([[[-60,0,7],[60,60,20]]]);for(const k of [2,3.5]){const {e,w,worst}=run(k,{solid});assert.equal(worst,null);const d=len(e.map((v,i)=>v-w.hero.x[i]));assert.ok(d>3.4*k,k+': '+d)}
})
