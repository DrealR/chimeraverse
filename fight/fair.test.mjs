// The fight around the blows: how long you wait, who gets a brace, and that an old recording still means what it meant.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from './arena.mjs'
import {mind} from './minds.mjs'
const waits=(whole,seeds=[1,2,3,4])=>{const out=[];for(const seed of seeds){const a=arena({seed,minds:[mind('hero',{side:0,seed}),mind('ra',{side:1,seed})],whole});let won=0,got=0;for(let i=0;i<120*110&&got<3;i++)for(const e of a.step().events){if(e.type==='win')won=i;if(e.type==='ready'){got++;out.push((i-won)/120)}}}return out}
test('the next round begins within eight seconds of your own clock, and still leaves time to see how the last one ended',()=>{
  const all=waits(true);assert.ok(all.length>4,'control: rounds do end, '+all.length)
  assert.ok(Math.max(...all)<8,all.map(x=>x.toFixed(1)).join(', '));assert.ok(Math.min(...all)>3.5,'the last blow keeps its slow second: '+Math.min(...all))
})
// 3.4 of the eight seconds are the slow moment on the page. The town has the rest, however much of it lies in the street.
test('a town that is mostly rubble still mends in time for the next round, and every stone of it goes home',()=>{
  const mend=(rows,seconds,whole=true)=>{const a=arena({seed:1,minds:[false,false],whole}),s=a.s,town=s.grid.cells.slice();for(const y of rows)a.fell(y);for(let i=0;i<120*seconds;i++)a.step();s.f[1].armour.cells.fill(0);let from=0
    for(let i=0;i<120*20;i++){a.step();if(s.phase==='mend')from||=s.time;else if(from)return {took:s.time-from,home:s.grid.cells.every((id,k)=>id===town[k])}}}
  for(const [rows,seconds] of [[[2],20],[[2,6],8],[[2],5]]){const m=mend(rows,seconds);assert.ok(m.home,rows+': something is missing');assert.ok(m.took<4.6,`${rows}: ${m.took.toFixed(1)} s`)}
  assert.ok(mend([2],20,false).took>8,'control: an old recording keeps its own time')
})
test('a brace is for two. In a crowd a friend can still be knocked about, so a friend can still be helped',()=>{
  const go=who=>{const a=arena({seed:5,whole:true,...who});let n=0,hits=0;for(let i=0;i<120*25;i++){const s=a.step();for(const e of s.events)if(e.type==='hit')hits++;for(const f of s.f)if(f.braced>0)n++}return {n,hits}}
  const two=go({minds:[true,true]}),many=go({fighters:[{side:'us'},{side:'us'},{side:'us'},{side:'them'}]});assert.ok(two.n>0&&two.hits>0,'control: two do brace');assert.ok(many.hits>0,'control: the crowd does land blows');assert.equal(many.n,0)
})
test('with none of the new powers switched on, none of this is there',()=>{
  const a=arena({seed:5,minds:[true,true]});let hits=0;for(let i=0;i<120*25;i++){const s=a.step();for(const e of s.events)if(e.type==='hit')hits++;assert.ok(!s.f.some(f=>f.braced>0))}assert.ok(hits>0)
})
