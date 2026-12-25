import test from 'node:test'
import assert from 'node:assert/strict'
import {hints,waiting,LEARN} from './padhints.mjs'
import {LAYOUT,holding,wear} from './padmap.mjs'
const calm={page:null,trip:false,force:false,down:0,held:false,holding:null,seam:false,drawing:false,loose:false,charge:4e7,low:1.4e7,far:60,reach:18,fresh:999,soon:[]},ids=q=>hints({...calm,...q}).map(x=>x.keys.join('+'))
test('somebody who knows the game and stands well sees nothing',()=>assert.deepEqual(hints(calm),[]))
test('never more than four, and with L2 down everything that comes out of it',()=>{for(const force of [false,true])for(const fresh of [0,20,999])for(const loose of [false,true])for(const charge of [0,4e7])for(const far of [5,90]){const n=hints({...calm,force,fresh,loose,charge,far}).length;assert.ok(n<=(force?8:4),n+'')}})
test('what is happening to you comes before what you could do',()=>{assert.deepEqual(ids({held:true,fresh:3,charge:0}),['1']);assert.deepEqual(ids({down:1,wakes:true,held:true}),['1','4']);assert.deepEqual(ids({down:1}),['1'],'there is always a way out');assert.deepEqual(ids({reels:true,fresh:3,force:true}),['1'],'somebody is hitting you');assert.deepEqual(ids({holding:'leg'}),['7','2','3','0']);assert.deepEqual(ids({holding:'arm',force:true}),['7','2','3','0','1'],'somebody in your hands comes before the powers');assert.deepEqual(ids({lifts:true,holding:null}),['7'],'a thing in your hands: letting go throws it');assert.deepEqual(ids({loose:true}),['6+7']);assert.deepEqual(ids({charge:1e6}),['6']);assert.deepEqual(ids({drawing:true}),['5']);assert.deepEqual(ids({seam:true}),['5']);assert.deepEqual(ids({sent:true}),['10'])})
test('a move that is not in this build is never offered',()=>{const w=hints({...calm,force:true,soon:['pull','push']}).map(x=>x.word);assert.ok(!w.includes('Pull')&&!w.includes('Push'));const was=wear(Object.freeze({...LAYOUT,load:{...LAYOUT.load,r1:'pull'}}));try{assert.ok(hints({...calm,force:true}).some(x=>x.word==='Pull'),'with a place it is there by itself');assert.ok(!hints({...calm,force:true,soon:['pull']}).some(x=>x.word==='Pull'))}finally{wear(was)}})
test('the lock is always there while somebody is near, and says let go while it holds',()=>{assert.deepEqual(hints({...calm,near:true}).map(h=>h.word+h.keys),['Lock on11']);assert.deepEqual(hints({...calm,near:true,locked:true}).map(h=>h.word+h.keys),['Let go11']);assert.deepEqual(ids({fresh:20,far:5,near:true}),['2','3','7','4','11'],'and takes the place of nothing')})
test('a page over the fight has its own words',()=>assert.deepEqual(hints({...calm,page:'menu',held:true}),[]))
test('the first moves are shown first, and go away',()=>{assert.equal(ids({fresh:1})[0],'ls');assert.ok(ids({fresh:20}).includes('6'),'L2 is where the powers are');assert.deepEqual(ids({fresh:20,far:5}),['2','3','7','4']);assert.deepEqual(ids({fresh:LEARN+1}),[])})
test('L2 shows only the other button, because the first one is already down, and a card by its own name',()=>{
  const all=hints({...calm,force:true});assert.ok(all.every(x=>x.keys.length===1));assert.deepEqual(all.map(x=>x.keys+x.word),['2Throw the city','3Gravity well','0Step behind them','5Big beam','7Tap: blade. Hold: long hand','13Camera','15Next three powers'])
  const was=wear(holding(LAYOUT,['hurl','power2','step']));try{assert.equal(hints({...calm,force:true,cards:{power2:'Water whip'}})[1].word,'Water whip')}finally{wear(was)}
  assert.deepEqual(hints({...calm,force:true,drawing:true}).map(x=>x.word),['Let go to send it'])
})
test('with nobody to aim at no hint offers a blast',()=>{
  const q={page:null,trip:null,down:0,charge:4e7,low:1.4e7,far:60,reach:18,fresh:20,soon:[]},words=x=>hints({...q,...x}).map(h=>h.word)
  assert.ok(words({}).includes('Blast'));assert.ok(!words({alone:true}).includes('Blast'));const low=words({charge:2e6});assert.equal(new Set(low).size,low.length,'nothing is said twice')
})
test('one calm line waits for the first press, and for nothing else',()=>{
  const q={open:true,busy:false,here:false,left:6,away:false};assert.equal(waiting(q),'Press any button on your controller');assert.equal(waiting({...q,away:true}),'Click the game first. Press any button on your controller')
  for(const no of [{open:false},{busy:true},{here:true},{left:0}])assert.equal(waiting({...q,...no}),'')
})
