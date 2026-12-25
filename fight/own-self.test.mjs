// You always begin as yourself (own-self). Stepping into another body is for this visit: it never decides who you are the next time.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {read} from './folk.mjs'
const page=readFileSync(new URL('./index.html',import.meta.url),'utf8'),door=readFileSync(new URL('./arrive.page.mjs',import.meta.url),'utf8')
const mine=page.match(/<html[^>]*data-you="(\w+)"/)?.[1],script=page.match(/<script>(if\(\/\[\?&\]enter[^<]*)<\/script>/)?.[1]
const visit=kept=>{const classes=new Set(),d={dataset:{you:mine},classList:{add:c=>classes.add(c)}};new Function('document','location','localStorage',script)({documentElement:d},{search:'?enter'},{getItem:k=>kept[k]??null});return {who:read('?enter',false,{first:d.dataset.you}).list[0].kind,classes}}
test('the page still opens on the way in',()=>{assert.ok(mine&&script);assert.ok(visit({}).classes.has('arriving'))})
test('you begin as yourself, whoever you were last',()=>{assert.equal(visit({}).who,mine);for(const was of ['aster','oro','mei','wizard'])assert.equal(visit({'chimera.you':was}).who,mine,'after '+was)})
test('somebody asked for by name is still somebody else',()=>assert.equal(read('?enter&you=mei',false,{first:mine}).list[0].kind,'mei'))
test('the body you stand in is never written down',()=>assert.ok(!/setItem\(/.test(door)))
