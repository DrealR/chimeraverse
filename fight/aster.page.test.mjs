// Five in one fight, each for themselves: three people at one screen, the first with the twins, one in Aster, one in Oro. All three press at once.
import test from 'node:test'
import assert from 'node:assert/strict'
import {people,only,GIFT,JOIN} from './oro.stage.mjs'
import {BESIDE} from './more.mjs'
test('three people, three gifts, at the same moment',only,()=>people('?crowd=5&each&you=reemy',p=>{
  p.hold(3,[],[],[]);p.hold(3,JOIN,[],[]);p.hold(6,[],[],[]);p.hold(3,[],JOIN,[]);p.hold(6,[],[],[]);p.hold(3,[],[],JOIN);p.hold(6,[],[],[])
  const at=[1,2,3].map(p.body),own=i=>p.g.arena.own(i);assert.equal(p.name(at[0]),'Reemy');assert.deepEqual([p.name(at[1]),p.name(at[2])].sort(),['Aster','Oro'],'the second and the third');const aster=p.at('Aster'),oro=p.at('Oro');p.calm();p.hold(10,[],[],[]);assert.deepEqual([own(aster).name,own(oro).name],['First light','Take mine'])
  p.hold(4,GIFT,GIFT,GIFT);assert.ok(own(aster).stage>0&&own(oro).stage>0,'both have begun');p.hold(50,[],[],[]);assert.ok(p.s().twins[at[0]].two.every(t=>t.stage===BESIDE),'the twins are out')
  assert.ok(![...p.said].some(t=>/sleeping/.test(t)),[...p.said].join(' / '));for(const i of [aster,oro])assert.ok(p.been[i].has(1)&&p.been[i].has(2),p.name(i)+': shown, then done')
  for(const b of p.g.view.flesh.list)assert.ok(b.at.every(Number.isFinite))
}))
