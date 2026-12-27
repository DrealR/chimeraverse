import test from 'node:test'
import assert from 'node:assert/strict'
import {makeBook} from './book.mjs'
import {ROOTS,VERBS,MARKS} from './words.mjs'
const speak=(b,key,energy=224000)=>b.hear({key,part:'speak',energy})
const word=i=>[ROOTS[i%10],VERBS[Math.floor(i/10)%8],...MARKS.filter((_,j)=>Math.floor(i/80)&(1<<j))].join(' ')
test('a free, broken or impossibly large receipt cannot claim a discovery even for this walk',()=>{
  const b=makeBook()
  for(const n of [0,-1,Infinity,NaN,6e6+1,'24000'])speak(b,'wind push',n)
  assert.equal(b.latest,null)
  assert.equal(b.found,0)
  speak(b,'fire push',6e6)
  assert.equal(b.found,1)
})
test('turning a page never copies a whole book into the hand',()=>{
  const b=makeBook()
  for(let i=0;i<3000;i++)speak(b,word(i))
  let most=0
  const all=Array.from
  try{
    Array.from=function(list,...args){
      const array=all.call(this,list,...args)
      most=Math.max(most,array.length)
      return array
    }
    b.leaf()
    for(let i=0;i<40;i++)b.leaf(1)
    for(let i=0;i<30;i++)b.leaf(-1)
  }finally{Array.from=all}
  assert.ok(most<=64,'copied '+most+' things to find five')
})
test('moving an old entry to the front keeps both neighbours and every page in order across a restart',()=>{
  const data=new Map(),shelf={setItem:(k,x)=>data.set(k,x),getItem:k=>data.get(k),removeItem:k=>data.delete(k)}
  const b=makeBook(shelf)
  const recent=new Set()
  for(let i=0;i<314;i++){
    const k=word(i%17===0?0:i%7===0?i-1:i)
    recent.delete(k);recent.add(k);speak(b,k)
  }
  const check=book=>{
    const target=[...recent].reverse(),keys=[]
    let p=book.leaf()
    const count=p.count
    for(let i=0;i<count;i++){
      assert.equal(p.page,i)
      keys.push(...p.rows.map(x=>x.key))
      p=book.leaf(1)
    }
    assert.deepEqual(keys,target)
    for(let i=count-2;i>=0;i--)assert.deepEqual(book.leaf(-1).rows.map(x=>x.key),target.slice(i*5,i*5+5))
    for(const page of [4,18,0,11,9,14,27]){
      assert.deepEqual(book.leaf(1,page-1).rows.map(x=>x.key),target.slice(page*5,page*5+5))
    }
    assert.equal(book.latest,target[0])
  }
  check(b)
  check(makeBook(shelf))
  b.forget()
  assert.deepEqual(b.leaf(1).rows,[])
  assert.equal(b.latest,null)
  assert.equal(data.size,0)
  speak(b,word(100))
  assert.deepEqual(b.leaf().rows.map(x=>x.key),[word(100)])
})
