// The tournament of thirty, once by the JavaScript rules and once by the Blood rules: every number the same.
import test from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../games/games.mjs'
import {use,ready} from './bridge.mjs'
const start=(blood,seed,town)=>{use.blood=blood;const g=games({seed,many:30,town,place:seed,show:true,own:{name:'You'},routing:1,contest:2,mediumRevision:1,walls:2,powers:1});use.blood=true;return g}
const same=(a,b,t)=>{const L=a.s.loose,M=b.s.loose;assert.equal(L.n,M.n,`stones in the air at ${t}`);for(const k of ['x','v'])for(let i=0;i<L.n*3;i++)if(L[k][i]!==M[k][i])assert.fail(`${k} ${i} at ${t}`);for(const k of ['id','home','age','mode','by'])for(let i=0;i<L.n;i++)if(L[k][i]!==M[k][i])assert.fail(`${k} ${i} at ${t}`)
  const p=a.s.grid.cells,q=b.s.grid.cells;for(let i=0;i<p.length;i++)if(p[i]!==q[i])assert.fail(`stone ${i} at ${t}`)}
for(const [seed,town] of [[4,'lantern'],[5,'bell']])test(`thirty fighters over ${town}: stones, walls and bodies are the same number for number`,async()=>{
  assert.ok(await ready());const js=start(false,seed,town),bl=start(true,seed,town);let most=0
  for(let t=1;t<=120*20;t++){js.step();bl.step();most=Math.max(most,js.s.loose.n)
    for(let i=0;i<30;i++){const f=js.s.f[i],g=bl.s.f[i];for(let q=0;q<3;q++)if(f.x[q]!==g.x[q]||f.p[q]!==g.p[q])assert.fail(`fighter ${i} at ${t}`);if(f.charge!==g.charge)assert.fail(`light of ${i} at ${t}`)}
    assert.equal(js.s.events.length,bl.s.events.length,`events at ${t}`);if(t%60===0)same(js,bl,t)}
  assert.ok(most>200,`enough came down: ${most}`);assert.equal(js.arena?.blood?.()??null,null);const info=bl.arena?.blood?.();if(info){assert.ok(info.active,'Blood really ran');assert.equal(info.trapCount,0)}else assert.equal(bl.s.loose.x.buffer,bl.s.grid.cells.buffer,'Blood really ran: stones and walls live in its memory')
})
