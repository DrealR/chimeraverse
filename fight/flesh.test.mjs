import test from 'node:test'
import assert from 'node:assert/strict'
import {makePuppet,weigh} from './flesh.mjs'
import {makePuppet as today,SHELL_MASS} from './figure.mjs'
import {arena,wear,MASS} from './arena.mjs'
import {body} from './flesh/fixture.mjs'
import {look} from './view.mjs'
import * as city from './city.mjs'

const KINDS=['aster','oro'],full=wear()
const quiet={cube(){},glow(){}} // a view that shows nothing: only the numbers matter here

test('the hand, the tip of the blade and all sixteen joints are today\'s, bit for bit, through a whole fight',()=>{
  const a=arena({seed:21,minds:[true,true]}),old=KINDS.map((k,i)=>today(i,full,k)),now=KINDS.map((k,i)=>makePuppet(i,full,k));let seen=0
  for(let k=0;k<2400;k++){a.step();if(k%2)continue
    a.s.f.forEach((f,i)=>{const o={dt:a.s.pace/60,time:k/120,foe:a.s.f[1-i]};old[i].draw(quiet,f,f.x,o);now[i].draw(quiet,f,f.x,o)
      assert.deepEqual(now[i].hand,old[i].hand);assert.deepEqual(now[i].tip,old[i].tip);assert.deepEqual([...now[i].pose.bone],[...old[i].pose.bone])
      for(let b=0;b<16;b++){const n=now[i].bones.subarray(b*8,b*8+8),o=new Float32Array(old[i].pose.bone.subarray(b*7,b*7+7));assert.deepEqual([...n],[...o.subarray(0,3),1,...o.subarray(3)],'the skin hangs on those joints and no others')};seen++})}
  assert.equal(seen,2400)
})

test('looking at a fighter changes nothing about the fighter',()=>{
  const f=body({v:[30,4,90],act:{kind:'strike',shape:'down',tip:120,left:1,age:.1,ready:.17,live:false,until:0}}),p=makePuppet(0,full,'aster'),say=()=>JSON.stringify(f,(k,v)=>ArrayBuffer.isView(v)?[...v]:v),was=say()
  for(let k=0;k<30;k++)p.draw(quiet,f,f.x,{dt:1/60,time:k/60});assert.equal(say(),was)
})

test('body, cloth, hair and armour together weigh what the fight says a fighter weighs',()=>{
  for(const kind of KINDS){const w=weigh(kind),sum=Object.values(w.parts).reduce((a,b)=>a+b,0)
    assert.ok(Math.abs(sum-MASS)<1e-9,`${kind} ${sum}`);assert.ok(Math.abs(w.parts.armour-SHELL_MASS)<1e-9);for(const [k,v] of Object.entries(w.parts))assert.ok(v>0,k)}
})

test('it takes the calls of the game that is being built now: a look as its third word, chips in its own colours, and one body inside another',()=>{
  const seen=[],view={cube(){},flesh:{put:p=>seen.push([p.kind,p.bare])}},f=body({v:[0,0,0]}),dress=()=>{}
  assert.equal(makePuppet(1,full,{}).kind,'oro');assert.deepEqual(makePuppet(0,full,{name:'Aster',paint:[1,2,3,4],dress,slot:0}).paint,[1,2,3,4]);assert.deepEqual(makePuppet(0,full,{paint:'no'}).paint,makePuppet(0,full).paint)
  const a=makePuppet(0,full,{}),b=makePuppet(1,full,{});a.draw(view,f,f.x,{dt:1/60});b.draw(view,f,f.x,{dt:1/60,bare:true});a.draw(view,f,f.x,{dt:1/60});assert.deepEqual(seen,[['aster',false],['oro',true],['aster',false]])
})
test('a chip that flies off is the colour of the one who wore it, whichever numbers this game paints with',()=>{
  // The numbers moved once (48 to 125) and nothing here noticed: a chip of Aster would have been a piece of far town. So ask the picture's own table.
  const [a,o]=[0,1].map(i=>makePuppet(i,full).paint.map(id=>look[id]));for(const c of [...a,...o])assert.ok(Array.isArray(c),'a number nobody painted')
  const gold=c=>c[0]>c[1]&&c[1]>c[2]*2,lit=c=>c[4]+c[5]+c[6]>1;assert.ok(a[0][1]>a[0][0]*3&&a[0][2]>a[0][0]*3,'Aster is teal');assert.ok(o[0][0]>o[0][1]*5&&o[0][0]>o[0][2]*5,'Oro is crimson')
  assert.ok(gold(a[1])&&gold(o[1]),'both wear gold');assert.ok(lit(a[2])&&a[2][6]>a[2][4],'Aster lights blue');assert.ok(lit(o[2])&&o[2][4]>o[2][6],'Oro lights ember');assert.ok(Math.min(...a[3].slice(0,3))>.5&&Math.max(...o[3].slice(0,3))<.3,'pale, and dark')
  for(const [i,k] of ['aster','oro'].entries())for(const id of makePuppet(i,full).paint)assert.ok(Object.values(city.coats[k]).includes(id),`${k} wears ${id}, which is not in that coat`)
})
