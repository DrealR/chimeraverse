import test from 'node:test'
import assert from 'node:assert/strict'
import {offersTown} from './door.mjs'

test('the street stays smooth with the card alone, as well as with a worker',()=>{
  for(const host of [{WebGL2RenderingContext:class{}},{Worker:class{}},{WebGL2RenderingContext:class{},Worker:class{}}]){
    assert.equal(offersTown(false,'?open',host),true)
    assert.equal(offersTown(false,'?open&city=smooth',host),true)
    assert.equal(offersTown(false,'?open&city=blocks',host),false)
    assert.equal(offersTown(false,'?city=blocks&open',host),false)
    assert.equal(offersTown(true,'?open',host),false)
  }
  assert.equal(offersTown(false,'?open',{}),false)
})
