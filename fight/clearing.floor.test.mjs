// The window through a wall opens for walls. A floor under the lens hides nobody, however much of the glass it fills.
import test from 'node:test'
import assert from 'node:assert/strict'
import {crowd,wider} from './clearing.mjs'
const unit=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)}
const look=down=>({f:unit([0,-down,1]),r:[1,0,0],tx:.4,ty:.9}) // a phone held upright: taller than wide
const floor=p=>p[1]<0,folk=[[0,3,9],[3,3,12]],eye=[0,3.2,0]
test('standing on open ground, no window opens, however far the lens looks down',()=>{
  for(const down of [0,.15,.3,.6,1])assert.equal(wider(crowd(eye,look(down),folk,floor)),0,'looking down '+down)
})
test('a wall right before the lens still opens it, on the same floor',()=>{
  const wall=p=>p[2]>3&&p[2]<5&&p[1]<30,both=p=>floor(p)||wall(p)
  for(const down of [0,.15,.3])assert.equal(wider(crowd(eye,look(down),folk,both)),1,'looking down '+down)
})
test('a ceiling over the lens still counts, and a floor of single steps does not',()=>{
  const lid=p=>p[1]>4&&p[1]<6;assert.ok(crowd(eye,look(-.3),folk,lid)>.2)
  const steps=p=>p[1]<-2+2*Math.floor(Math.max(0,p[2])/6);assert.equal(wider(crowd([0,5.2,0],look(.3),folk,steps)),0)
})
