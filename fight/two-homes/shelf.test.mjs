import {shelf} from './shelf.mjs'
import {createMatch} from './law.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
const cache=()=>{
 const map=new Map()
 return {getItem:k=>map.get(k)??null,setItem:(k,s)=>map.set(k,s),map}
}
const pilot={day:1,base:100,born:0,first:5,route:'cradle'}
test('leave with a bill half paid and come back without rewinding or duelling a second tab',()=>{
 const data=cache(),load=()=>shelf(100,()=>data)
 const a=load(),m=createMatch({sky:100,seed:100,seat:5,doctrines:['cradle','ship']})
 assert.equal(a.open(createMatch),null)
 m.step({gather:true})
 assert.ok(a.keep(m,pilot))
 m.run(1);assert.equal(a.keep(m,pilot),false)
 assert.ok(a.keep(m,pilot,true))
 const b=load(),file=b.open(createMatch)
 assert.deepEqual(file.pilot,pilot);assert.equal(file.match.book.save(),m.book.save())
 file.match.run(4)
 assert.ok(b.keep(file.match,pilot))
 const ok=[...data.map.values()][0]
 assert.equal(a.keep(m,pilot,true),false)
 assert.match(a.status,/Another tab/)
 assert.equal([...data.map.values()][0],ok)
 assert.equal(load().open(createMatch).match.s.tick,file.match.s.tick)
})
test('a closed store or bad page always keeps the earlier save',()=>{
 const m=createMatch({seed:100,sky:100})
 const data=cache(),a=shelf(100,()=>data)
 a.open(createMatch);a.keep(m,pilot)
 const key=[...data.map.keys()][0]
 data.setItem(key,'broken')
 for(const bad of [()=>data,()=>{throw Error('No local data')}]){
   const b=shelf(100,bad)
   assert.equal(b.open(createMatch),null)
   assert.equal(b.keep(m,pilot,true),false)
   assert.match(b.status,/unavailable|kept/)
 }
 assert.equal(data.getItem(key),'broken')
})

test('a changed route or pilot cannot quietly rewrite the last good world',()=>{
 const m=createMatch({seed:100,sky:100,seat:5}),data=cache()
 const a=shelf(100,()=>data)
 a.open(createMatch)
 assert.ok(a.keep(m,pilot))
 const [key,good]=[...data.map.entries()][0]
 for(const change of [p=>p.route='fly',p=>p.first=3]){
  const o=JSON.parse(good)
  change(o.pilot)
  const changed=JSON.stringify(o)
  data.setItem(key,changed)
  const b=shelf(100,()=>data)
  assert.equal(!!b.open(createMatch),false)
  assert.equal(b.keep(m,pilot,true),false)
  assert.equal(data.getItem(key),changed)
 }
})
