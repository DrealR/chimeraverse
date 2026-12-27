// Whoever loses the size they paid for is told why, once, in one short line.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from './arena.mjs'
import {worlds} from './voyage.mjs'
import {sizeOf} from './size.mjs'
import {forceWords} from './will.page.mjs'
const still={move:[0,0,0],jobs:[],on:[],stroke:null,power:null}
const city=()=>{const A=arena({seed:worlds[0].seed,climb:{home:0,worlds},sizes:true,minds:[false,false],pours:true,whole:true,might:true,grabs:true,force:true});let n=0;while(A.s.phase!=='fight'&&n++<900)A.step([still,still]);const [f,o]=A.s.f;f.x=[-60,520,0];o.x=[60,520,0];f.v=[0,0,0];f.p=[0,0,0];return A}
const run=(A,n,u={},each=()=>{})=>{const told=[];for(let i=0;i<n;i++){each(i);A.step([{...still,...u},still]);for(const e of A.s.events)if(e.type==='size-lost')told.push(e)}return told}
const line=e=>forceWords(e,0)?.[0]??''
for(const [name,press,large] of [['large',{big:true},true],['small',{small:true},false]])test(`${name}, and knocked down: the size goes, and one line says why`,()=>{
  const A=city(),f=A.s.f[0];assert.deepEqual(run(A,90,press),[]);const had=sizeOf(f);assert.ok(large?had>1.5:had<.7,had)
  const told=run(A,240,{},i=>{if(i===0)f.down=.6});assert.equal(told.length,1);assert.equal(told[0].by,0);assert.equal(told[0].why,'down');assert.ok(Math.abs(told[0].size-had)<.05);assert.ok(Math.abs(sizeOf(f)-1)<.02)
  const s=line(told[0]);assert.match(s,/knocked/i);assert.match(s,/size/);assert.ok(s.length<=48,s);assert.equal(forceWords(told[0],1),null,'only the one it happened to')
})
test('held by somebody says so too',()=>{const A=city(),f=A.s.f[0];run(A,90,{big:true});let told=[];for(let i=0;i<30;i++){f.heldBy=[1];A.step([still,still]);told.push(...A.s.events.filter(e=>e.type==='size-lost'));if(told.length)break}assert.equal(told[0]?.why,'held');assert.match(line(told[0]),/held/i)})
test('at your own size nothing is said, and neither when you ask for it yourself',()=>{
  const A=city(),f=A.s.f[0];assert.deepEqual(run(A,120,{},i=>{if(i===0)f.down=.6}),[]);run(A,90,{big:true});assert.deepEqual(run(A,240,{myself:true}),[]);assert.ok(Math.abs(sizeOf(f)-1)<.02)
})
test('the light goes on as it was: what was paid is neither given back nor paid again',()=>{const A=city();run(A,90,{big:true});run(A,60);const f=A.s.f[0],paid=A.s.total.paid,had=f.charge,rest=run(A,2);assert.deepEqual(rest,[]);const idle=had-f.charge;run(A,2,{},()=>{f.down=.6});assert.equal(A.s.total.paid,paid);assert.ok(Math.abs(had-f.charge-idle*2)<Math.abs(idle)+1e4,`${had-f.charge} ${idle}`)})
