import test from 'node:test'
import assert from 'node:assert/strict'
import {samePicture} from './pair.mjs'
const page=(owner,seat,names=['Kite','Mica'])=>({
  seat,match:{people:[{name:'Kite'},{name:'Mica'}]},
  sharing:{owner,ready:true,painted:true,names,step:60},sharedSum:()=>417
})
test('a two-hand photograph never certifies a missing name or the same body twice',()=>{
 const host=page(true,0),guest=page(false,1)
 assert.throws(()=>samePicture(host,page(false,0)))
 assert.throws(()=>samePicture(host,page(false,1,['Mica'])))
 assert.deepEqual(samePicture(host,guest),{step:60,sum:417,name:'Mica',keeper:'Kite'})
})
