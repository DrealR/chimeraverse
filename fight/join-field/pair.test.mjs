import test from 'node:test'
import assert from 'node:assert/strict'
import {samePicture,meet} from './pair.mjs'

const side=(owner,n=5220)=>({
  match:{people:[{name:'Mica'},{name:'Julep II'}]},
  sharing:{owner,step:n,ready:true,painted:true,names:['Julep II']},
  seat:owner?-1:1,sharedSum:()=>3042992991
})
test('the photograph requires a real visitor, the same fighter, step and whole reading',()=>{
  const a=side(true),b=side(false)
  assert.deepEqual(samePicture(a,b),{step:5220,sum:3042992991,name:'Julep II'})
  for(const k of ['ready','painted'])assert.throws(()=>samePicture(a,{...b,sharing:{...b.sharing,[k]:false}}))
  assert.throws(()=>samePicture(side(true,5221),b))
  assert.throws(()=>samePicture(a,{...b,seat:-1}))
  assert.throws(()=>samePicture(a,{...b,sharedSum:()=>99}))
  assert.throws(()=>samePicture(a,{...b,match:{people:[{}, {name:'Other'}]}}))
  assert.throws(()=>samePicture(b,a))
})
test('the lenses choose a standing visitor and measure from the invitation, including navigation',async()=>{
  const a=side(true),b=side(false)
  const held=[false,false],url='local game#field=123',opening=[]
  let time=0
  for(const p of [a,b]){
    p.active=true
    p.match.s={tick:120,f:[{i:0,out:true},{i:1,out:false}]}
    p.sharing=null
    p.to=i=>{p.follow=i}
    p.seat=-1
  }
  a.share=async()=>{assert.equal(a.match.s.tick,4800);a.sharing=side(true,4800).sharing;return url}
  b.take=k=>{if(k!=='join')throw Error('No such hand');b.seat=b.follow;return true}
  const make=(p,i)=>({thirty:p,hold:on=>{held[i]=on},run:n=>{p.match.s.tick+=120*n}})
  const keeper=make(a,0),guest=make(b,1)
  const photo=await meet({
    keep:()=>keeper,visit:()=>b.sharing?guest:null,
    start:link=>{opening.push(link);time+=350;b.sharing={...side(false,4800).sharing,firstMs:1980}},
    now:()=>time,opened:()=>350,progress:()=>{},
    next:async()=>{time+=16;if(a.sharing&&!held[0])a.sharing.step+=2;if(b.sharing)b.sharing.step=a.sharing.step}
  })
  assert.equal(photo.ms,2330)
  assert.equal(photo.first,4800)
  assert.equal(photo.keeperFirst,4800)
  assert.equal(photo.name,'Julep II')
  assert.ok(photo.step>4800)
  assert.deepEqual(opening,[url])
  assert.deepEqual(held,[true,true])
})
