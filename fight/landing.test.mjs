// Somebody lands hard and is high up again a moment later: a step behind the one above, or a trip to another world. Their light must stay a number.
import test from 'node:test'
import assert from 'node:assert/strict'
import {presence} from './presence.mjs'
const MASS=424,G=16.66
// Lands with a hard push for `steps`, waits `wait`, is `up` metres higher at once, and falls again.
function fall({push,steps,wait,up,dt=1/60}){
  const k=presence();let y=.1,v=0
  for(let n=0;n<1500;n++){
    const leave=5+steps+wait;if(n===leave)y=up;if(n>leave){v-=G*dt;y=Math.max(.1,y+v*dt);if(y===.1)v=0}
    const b=k.step([{id:0,side:'a',x:[0,y,0],v:[0,v,0],mass:MASS,charge:3.9e7,door:0,bear:false,fist:0,thrust:[0,n>=5&&n<5+steps?push*MASS:0,0]}],dt,{g:G,air:820,floor:[{y:0,mat:0}]}).bodies[0]
    for(const key of ['spend','load','out','rise'])if(!Number.isFinite(b[key]))return `${key} is ${b[key]} after ${n} steps, ${y.toFixed(1)} m up`
  }
  return 'fine'
}
test('a hard landing and then high up again never spoils the light',()=>{
  const bad=[];let all=0;for(const push of [100,300,760])for(const steps of [1,3,8,30])for(const wait of [0,1,4,15])for(const up of [8,30,90,190,400]){all++;const said=fall({push,steps,wait,up});if(said!=='fine')bad.push(`push ${push} for ${steps}, ${wait} later at ${up} m: ${said}`)}
  assert.deepEqual(bad.slice(0,4),[],`${bad.length} of ${all} break`)
})
