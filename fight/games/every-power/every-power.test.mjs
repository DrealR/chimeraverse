// Whoever steps in among the thirty has every power they have in the city and in the duel, has the light for one, and a press that
// cannot land never stops the round. A round written down before this keeps the rules it was fought by.
import test from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../games.mjs'
import {pose} from '../harbor/paint.mjs'
import {price} from '../../arena.mjs'
import {putSize,sizeOf} from '../../size.mjs'
const still={move:[0,0,0],boost:false,guard:false,gather:false,pull:false,push:false,bear:false,stroke:null,power:null,act:null}
const round=(seed,o={powers:2})=>games({seed,many:30,town:['spark','lantern','bell'][seed%3],place:seed,show:true,own:{name:'Reemy'},routing:1,contest:2,mediumRevision:1,walls:2,...o})
const powers={hurl:[{power:'hurl'},'throw'],well:[{power:'well'},'well'],step:[{power:'step'},'step'],beam:[{power:'beam'},'beam'],pour:[{power:'beam',pouring:true},'pour',200],
  slow:[{power:'slow'},'slow'],hold:[{power:'hold',holding:true},'hold'],again:[{power:'again'},'again'],small:[{small:true},'size'],big:[{big:true},'size'],blade:[{let:true},'saber-out'],
  own:[{own:true},'more'],mend:[{act:'mend'},'mend'],pull:[{pull:true},'will-pull'],push:[{push:true},'will-push'],bear:[{guard:true,bear:true},'will-bear']}
const press=(o,k,seed=4)=>{const g=round(seed,o),[u,,hold=90]=powers[k],seen=new Set;while(g.s.tick<300)g.step();const f=g.s.f[2];for(const q of g.s.f)if(q.i!==2&&q.side!==f.side)q.down=Math.max(q.down,3);f.down=0;f.charge=4e7
  for(let t=0;t<hold+90;t++){g.step({seat:2,...still,...(t<hold?u:null)});for(const e of g.s.events)if(e.by===2||e.to===2||e.i===2||e.who===2||e.by===undefined)seen.add(e.type)}return seen}
for(const k of Object.keys(powers))test('among the thirty your own hands have: '+k,()=>assert.ok([4,5].some(seed=>press({powers:2},k,seed).has(powers[k][1])),k+' does nothing'))
test('a round from before keeps its own rules',()=>{assert.equal(round(4,{}).powers,0);assert.equal(round(4,{powers:1}).powers,1);assert.equal(round(4).powers,2);for(const k of ['slow','small'])assert.ok(!press({},k).has(powers[k][1]),k)})

test('thirty lose no hands, and a blade that flew off comes home',()=>{
  const g=round(4),n={},without=new Map;let longest=0
  while(!g.result&&g.s.tick<4200){g.step();for(const e of g.s.events)n[e.type]=(n[e.type]??0)+1;for(const f of g.s.f){const bare=!f.out&&f.arms.holds[0]<0&&f.arms.holds[1]<0,k=bare?(without.get(f.i)??0)+1:0;without.set(f.i,k);longest=Math.max(longest,k)}}
  assert.equal(n['hand-off']??0,0);assert.ok(n['saber-out']>0&&n['saber-back']>0,JSON.stringify(n));assert.ok(longest<120*20,'nobody fights on bare handed for more than 20 s: '+longest/120)
})

test('whoever steps in has the light for a beam within three seconds',()=>{
  let ready=0,all=0;for(const seed of [1,2,4,5,6])for(const from of [900]){const g=round(seed);while(g.s.tick<from&&!g.s.f[2].out)g.step();const f=g.s.f[2];if(f.out)continue;f.charge=1e6;all++;let most=0;for(let i=0;i<360&&!f.out;i++){g.step({seat:2,...still});most=Math.max(most,f.charge)}if(most>=price.beam)ready++}
  assert.ok(all>=4);assert.ok(ready/all>=.6,ready+' of '+all)
  const g=round(4);while(g.s.tick<600)g.step();const f=g.s.f[2];f.charge=1e6;f.down=0;for(let i=0;i<30;i++)g.step({seat:2,...still,guard:true});assert.ok(!g.hands[2].gather,'hands that do something else are left alone')
})

test('the picture: grown is taller, and a blade that is away is not in the hand',()=>{
  const g=round(4);for(let i=0;i<60;i++)g.step();const f=g.s.f[2],h={index:0},tall=(size,k)=>{putSize(f,size);assert.ok(Math.abs(sizeOf(f)-size)<.02);let r;for(let i=0;i<30;i++)r=pose(f,h,f.x,k+i/60);const low=q=>typeof q?.y==='number'?q.y:Math.min(...Object.values(q??{}).filter(v=>typeof v?.y==='number').map(v=>v.y));return r.top.y-Math.min(...r.feet.map(low))}
  const one=tall(1,10),two=tall(2,20);assert.ok(two>one*1.6,one+' to '+two);putSize(f,1)
  f.arms.holds=[2,-1];let r=pose(f,h,f.x,30);assert.ok(r.beams.some(b=>b.lit));f.arms.holds=[-1,-1];r=pose(f,h,f.x,30.1);assert.ok(r.beams.every(b=>!b.lit));f.arms.holds=[2,-1];r=pose(f,h,f.x,30.2);assert.ok(r.beams.some(b=>b.lit),'and back')
})
