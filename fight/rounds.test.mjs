import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from './arena.mjs'
const still={move:[0,0,0],boost:false,stroke:null,guard:false,power:null},count=f=>f.armour.cells.reduce((n,c)=>n+(c>0),0)

test('one thrown volley is one blow, not a hundred',()=>{
  const worst=[]
  for(const seed of [4,9,21]){
    const a=arena({seed,minds:[false,false]}),full=count(a.s.f[1]);let pelts=0
    for(let i=0;i<120*5;i++){a.step([i===0?{...still,power:'hurl'}:still,still]);pelts+=a.s.events.filter(e=>e.type==='pelt').length}
    const lost=1-count(a.s.f[1])/full;worst.push(lost);assert.ok(pelts<=46,`46 blocks landed ${pelts} times`)
  }
  assert.ok(Math.max(...worst)<.36,'took '+worst.map(x=>x.toFixed(2)));assert.ok(Math.max(...worst)>.08,'and it still matters: '+worst.map(x=>x.toFixed(2)))
})
for(const seed of [4,9,21])test('a round is long enough to be a fight, world '+seed,()=>{
  const a=arena({seed,minds:[true,true]}),rounds=[],gaps=[],full=count(a.s.f[0]);let from=0,last=a.s.f.map(count),blow=0
  for(let i=0;i<120*75;i++){a.step([null,null]);const left=a.s.f.map(count);left.forEach((n,k)=>{blow=Math.max(blow,(last[k]-n)/full)});last=left;if(i%30===0&&a.s.phase==='fight')gaps.push(Math.hypot(...a.s.f[0].x.map((v,k)=>v-a.s.f[1].x[k])));for(const e of a.s.events){if(e.type==='win')rounds.push((i-from)/120);if(e.type==='ready')from=i}}
  console.log('world',seed,'rounds',rounds.map(x=>x.toFixed(1)).join(' '),'gap median',gaps.sort((x,y)=>x-y)[gaps.length>>1].toFixed(0),'p90',gaps[gaps.length*.9|0].toFixed(0))
  assert.ok(blow<.34,'one blow took '+blow.toFixed(2)+' of the armour')
  assert.ok(gaps[gaps.length*.9|0]<130,'they stay in each other\'s fight')
  assert.ok(rounds.length>=1,'somebody wins');assert.ok(Math.min(...rounds)>7,'shortest '+Math.min(...rounds))
})
