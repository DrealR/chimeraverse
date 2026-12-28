import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,price} from '../arena.mjs'
import {forceFail,forceWords,reasonText,shortOf} from '../will.page.mjs'
import {missing,speaks} from './laws.mjs'
import {cases} from './cases.mjs'
const still={move:[0,0,0]},room=()=>arena({seed:7,minds:[false,false],whole:true,grabs:true,force:true})
const lands=(kind,light)=>{const a=room();a.s.f[0].charge=light;a.step([{...still,power:kind},still]);return a.s.f[0].charge<light-price[kind]*.5}
test('both tables give what is expected for every pair',()=>{for(let a=0;a<256;a++)for(let b=0;b<256;b++){assert.equal(missing(a,b),cases.missing(a,b));assert.equal(speaks(a,b),cases.speaks(a,b))}})
test('the number told is the light the power really needs: with it the press lands, with one less it does not',()=>{
  for(const kind of ['well','hurl','step'])for(const light of [.4e6,2.2e6,4.9e6]){const n=shortOf(price[kind],light);assert(n>0)
    assert(lands(kind,light+n*1e6),`${kind} from ${light} with ${n} more`);assert(!lands(kind,light+(n-1)*1e6-1),`${kind} from ${light} with ${n-1} more`)}
})
test('the words carry the number, and only when it is known',()=>{
  assert.equal(reasonText(4,{short:5}),'Too little light, 5 short. Stand still and hold G.');assert.equal(reasonText(4,{}),'Too little light. Stand still and hold G.')
  const said=[],s={phase:'fight',time:1,phaseAt:0},say=t=>said.push(t),short=k=>shortOf(price[k],2.5e6)
  forceFail('power','well',8,s,{say,short});forceFail('power','nothing',8,s,{say,short});forceFail('power','well',2,s,{say,short})
  assert.deepEqual(said,['Too little light, 9 short. Stand still and hold G.','Too little light. Stand still and hold G.','Finish this move first.'])
  assert.equal(forceWords({type:'force-no',by:0,code:4,move:'hurl'},0,{short})[0],'Too little light, 5 short. Stand still and hold G.')
  assert.equal(forceWords({type:'force-no',by:0,code:4,move:'mend'},0,{short})[0],'Too little light. Stand still and hold G.')
})
test('nothing odd is ever told',()=>{assert.equal(shortOf(undefined,3e6),0);assert.equal(shortOf(14e6,NaN),0);assert.equal(shortOf(14e6,14e6),0);assert.equal(shortOf(14e6,13.99e6),1);assert.equal(shortOf(1e12,0),255)})
test('on the page the answer to your press stands, and the show waits for it',async()=>{
  const {openPage}=await import('../fakepage.mjs'),page=openPage({search:'?duel',touch:false,wide:1280,tall:720})
  try{
    await import('../play.mjs?plainanswer');const g=globalThis.chimera,run=k=>{for(let i=0;i<k;i++)g.one(1/120)},words=()=>globalThis.document.getElementById('caption').textContent
    g.open();run(4);for(let i=0;i<900&&g.arena.s.phase!=='fight';i++)run(1);page.down('KeyW');run(2);page.up('KeyW');run(4)
    const s=g.arena.s,me=s.f[g.me],foe=s.f[1-g.me];s.minds[1-g.me]=false;g.arena.arms()?.settle?.()
    me.x=[0,155,0];me.p=[0,0,0];me.v=[0,0,0];me.down=0;foe.x=[60,155,0];foe.p=[0,0,0];foe.v=[0,0,0];me.charge=3.2e6;run(2);me.charge=3.2e6
    page.down('Digit3');run(3);page.up('Digit3');run(60)
    assert.match(words(),/^Too little light, \d+ short\. Stand still and hold G\.$/,words())
    const n=Number(/(\d+) short/.exec(words())[1]);assert(n>=1&&n<=14,String(n))
  }finally{page.close?.()}
})
test('a question to everybody here is not talked over by a fight',()=>{
  const held=3+4;assert.equal(speaks(3,0),1);assert.equal(speaks(3,5),1);assert.deepEqual([0,1,2,3].map(line=>speaks(line,held)),[0,0,1,1]);assert.equal(speaks(1,3),1,'and when its time is over, everything goes on')
})
