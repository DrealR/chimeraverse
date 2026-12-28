import test from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../games.mjs'

test('a setting on an ordinary small match gives no pilot extra help',()=>{
 const g=games({seed:7,town:'bell',routing:1,many:2,show:true})
 assert.equal(g.routing,0)
})
