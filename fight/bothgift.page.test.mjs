// Both sticks together on the real page: whoever has a gift of their own begins it, and nobody locks on or runs because of it. Two controllers.
// Who you are comes with the address here.
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {AT} from './padmap.mjs'
const fitted=['./twohands.mjs','./own.mjs'].every(n=>existsSync(new URL(n,import.meta.url))),{visit}=fitted?await import('./twohands.mjs'):{},only={skip:!fitted&&'it needs the page around it'}
const {l3,r3}=AT,ANOTHER=['lock','run','gear','step']
// who: 0 the first controller, 1 the second.
const gift=(search,who)=>visit(search,p=>{
  p.tap(0);p.tap(1);const {g}=p,s=()=>g.arena.s,i=who?1-g.me:g.me,own=()=>g.arena.own(i);assert.ok(own(),'this one has a gift')
  const press=(n,down)=>{const heard=[];let began=false;for(let k=0;k<n;k++){p.hold(1,...who?[[],down]:[down]);heard.push(...g.padroom.player(who+1).asked);began||=own().stage>0}return {began,heard:[...new Set(heard)]}}
  const both=n=>p.hold(n,...who?[[],[l3,r3]]:[[l3,r3]])
  const rest=()=>{for(let k=0;k<900&&own().stage>0;k++){if(k%150===60)both(6);p.hold(1)} // what stays out until you call it comes home by the same two sticks
    assert.equal(own().stage,0,'rested');p.hold(30);for(const f of s().f){f.x=[f.i*8,190,0];f.down=0;f.v=[0,0,0];f.p=[0,0,0];f.charge=4e7}}
  // One stick alone is what it always was: this is what the two together must not do.
  rest();const alone=press(20,[r3]);press(20,[]);assert.ok(alone.heard.includes('lock'),'the right stick alone locks: '+alone.heard);assert.equal(alone.began,false,'and is no gift');press(6,[r3]);press(30,[])
  for(const [name,first] of [['both at once',[l3,r3]],['left first',[l3]],['right first',[r3]]]){
    rest();const a=press(3,first),b=press(14,[l3,r3]),c=press(20,[]),heard=[...a.heard,...b.heard,...c.heard];console.log(`${name}: ${[...new Set(heard)].join(' ')||'nothing else'}`)
    assert.ok(b.began,name+': the gift begins');if(name!=='left first')assert.deepEqual(heard.filter(j=>ANOTHER.includes(j)),[],name+': and nothing but the gift');else assert.ok(!b.heard.concat(c.heard).some(j=>ANOTHER.includes(j)),'left first: the run it began is over')
  }
},{pages:true})
// The page reads who is who once per run, so both have a gift here. The Wizard's needs somebody within reach, so they stand close.
test('the first player: L3 and R3 together begin the gift, a breath apart as well, and nothing else',only,()=>gift('?open&you=reemy&rival=wizard',0))
test('the second player has it too',only,()=>gift('?open&you=reemy&rival=wizard',1))
