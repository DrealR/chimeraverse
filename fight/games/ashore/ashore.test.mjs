import test from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../games.mjs'
import {steer} from '../harbor/coast.mjs'
import {shore,ground,inland} from './law.mjs'
import {stay,plan} from '../contact/stay.mjs'

const grid={X:8,Y:4,Z:8,cell:6,district:true,get:(i,y,k)=>i===6&&k===2&&y===1}
const m=shore(grid)
test('open water knows the way to the nearest ground, ground knows its height',()=>{
 assert.equal(ground(m,15,-9),12)
 assert.equal(ground(m,-15,-9),null)
 assert.equal(inland(m,15,-9),null)
 const [x,z,r]=inland(m,-21,-9);assert.ok(x>.99&&Math.abs(z)<.01&&r===36,`${x} ${z} ${r}`)
})
test('a town without anything in it asks for nothing',()=>{
 const e=shore({X:4,Y:2,Z:4,cell:6,get:()=>false});assert.equal(inland(e,0,0),null);assert.equal(ground(e,0,0),null)
})
const body=(i,x)=>({i,x,side:i,out:false,down:0,hold:null,heldBy:[],act:null})
test('whoever is under water comes up, toward the shore, and spends nothing but a wish',()=>{
 const f=body(4,[-9,-20,-9]),o=body(5,[-9,-30,-9]),u={move:[0,-1,0],boost:false,power:'beam'}
 const v=steer({grid,time:20},f,o,u)
 assert.ok(v.move[1]===1&&v.move[0]>.3&&v.boost&&v.power==='beam');assert.deepEqual(u.move,[0,-1,0])
 assert.deepEqual(f.x,[-9,-20,-9])
})
test('a foe in reach comes first: nobody walks out of a fight to look for land',()=>{
 const f=body(4,[-21,20,-9]),u={move:[0,0,1]}
 assert.deepEqual(steer({grid,time:20},f,body(5,[-21,20,-3]),u).move,[0,0,1])
 assert.ok(steer({grid,time:20},f,body(5,[-21,20,130]),u).move[0]>.3)
})
test('the harbour crew opens over the water, where everybody can see it',()=>{
 const f=body(9,[0,2.4,258]),o=body(18,[12,2.4,258])
 assert.ok(steer({grid,time:1},f,o,{move:[0,0,0]}).move[1]>.3)
 assert.equal(steer({grid,time:1},{...f,x:[0,-9,258]},o,{move:[0,0,0]}).move[1],1)
})
test('two who trade blows under water rise while they do it, and the last blow goes up',()=>{
 const one=(i,to,y)=>({...body(i,[i*4,y,0]),v:[0,0,0],wait:0,within:-1,struck:{by:to,time:9.9},meet:{to,n:1,of:5,at:9.9,born:4,first:1,rally:0}})
 const rise=y=>{const f=[null,one(1,2,y),one(2,1,y)],s={time:10,f:[body(0,[0,0,0]),f[1],f[2]]},u=s.f.map(()=>({move:[0,0,0],boost:false}));stay(s,u,0);return u.slice(1).map(w=>w.move[1]*(w.boost?300:58))}
 const deep=rise(-20),dry=rise(20);assert.ok(Math.min(...deep)-Math.max(...dry)>25,`${deep} ${dry}`)
 assert.deepEqual(plan({i:1},{to:2,n:4,of:5,born:4,first:1,rally:0},-20).shape,[[0,0,0],[0,1.4,.09]])
})
for(const seed of [3,21])test(`match ${seed}: few blows under water, no long dives, more of it at a floor`,()=>{
 const g=games({seed,many:30,show:true,own:{name:'Reemy'}}),m=shore(g.s.grid),since={};let all=0,wet=0,town=0,floor=0,longest=0
 while(g.s.time<42&&!g.result){g.step();const s=g.s
  for(const e of s.events)if(e.type==='hit'&&typeof e.to==='number'){const p=s.f[e.to].x,h=ground(m,p[0],p[2]);all++;if(p[1]<-1)wet++;else if(h!=null){town++;if(p[1]-h<4)floor++}}
  for(const f of s.f)if(f.out||f.x[1]>=-1)delete since[f.i];else longest=Math.max(longest,s.time-(since[f.i]??=s.time))}
 console.log('seed',seed,'blows',all,'wet',(wet/all).toFixed(2),'town',(town/all).toFixed(2),'floor',(floor/all).toFixed(2),'longest dive',longest.toFixed(1))
 assert.ok(all>350,`blows ${all}`);assert.ok(wet/all<.15,`wet ${wet/all}`);assert.ok(town/all>.6,`town ${town/all}`);assert.ok(floor/all>.12,`floor ${floor/all}`);assert.ok(longest<12,`dive ${longest}`)
})
