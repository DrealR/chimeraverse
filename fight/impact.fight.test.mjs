// Laid out as fight/impact.fight.test.mjs: held under water inside the real fight. Hold on and go deeper, or blast free.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from './arena.mjs'
import {near as townOf} from './skyline.mjs'
import {worlds} from './voyage.mjs'
const wet={whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,things:true,seas:true,wakes:true}
const town=()=>arena({seed:worlds[0].seed,minds:[false,false],...wet,city:townOf(worlds[0].key,worlds[0].seed).grid})
function water(a,wide=6){const X=144,c=a.origin;let best=null;for(let z=wide;z<X-wide&&!best;z++)for(let x=wide;x<X-wide&&!best;x++){let ok=true;for(let i=-wide;i<=wide&&ok;i++)for(let j=-wide;j<=wide&&ok;j++)if(c[x+i+X*(z+j)])ok=false;if(ok)best=[(x+.5-72)*2,0,(z+.5-72)*2]}return best}
const put=(a,i,x)=>{const f=a.s.f[i];f.x=[...x];f.p=[0,0,0];f.v=[0,0,0];f.sea.at=[...x];f.was=null}
function held(charge=2e7){const a=town();for(let i=0;i<600&&a.s.phase!=='fight';i++)a.step([{},{}]);const at=water(a);assert.ok(at,'no open water here');put(a,0,[at[0],-10,at[2]]);put(a,1,[at[0]+1.6,-10,at[2]]);a.s.f[0].face=[1,0,0];for(let i=0;i<30;i++)a.step([{},{}]);for(const f of a.s.f)f.charge=charge
  for(let i=0;i<90&&!a.s.f[1].heldBy.length;i++)a.step([{grab:true,to:1},{}]);return a}
const watch=(a,n,u)=>{const seen=[];for(let i=0;i<n;i++){a.step(u(i));seen.push(...a.s.events)}return seen}
test('held under water: hold your guard and the hands let go',()=>{const a=held();assert.equal(a.s.f[1].heldBy.length,1,'nobody was caught');const was=a.s.f[1].charge,seen=watch(a,200,i=>[{},{guard:i<100}]);const e=seen.find(q=>q.type==='blast');assert.ok(e,'no blast');assert.equal(e.by,1);assert.equal(a.s.f[1].heldBy.length,0);assert.ok(a.s.f[1].charge<was-2e6);assert.ok(seen.findIndex(q=>q.type==='winding')<seen.indexOf(e))})
test('without a guard, or without the light for it, nothing bursts',()=>{for(const [c,u] of [[2e7,{}],[1e6,{guard:true}]]){const a=held(c);for(const f of a.s.f)f.charge=c;assert.ok(!watch(a,60,()=>[{},u]).some(q=>q.type==='blast'))}})
test('in the air it is as it was: a guard does not free anybody',()=>{const a=held();const at=[...a.s.f[0].x];for(const i of [0,1]){const f=a.s.f[i];f.x=[f.x[0],60,f.x[2]];f.sea.at=[...f.x];f.sea.wet=0}assert.ok(!watch(a,80,()=>[{rise:1},{guard:true}]).some(q=>q.type==='blast'));assert.ok(at)})
test('the same hands give the same fight',()=>{const go=()=>{const a=held();watch(a,240,i=>[{},{guard:i>20&&i<90}]);return a.print()};assert.equal(go(),go())})
test('in the open world a dive goes into the sea, on wings and on legs, and nobody is kept down there',()=>{
  for(const wings of [true,false]){
    const a=arena({seed:worlds[0].seed,climb:{home:0,worlds},minds:[false,false],whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,things:true,seas:true,wakes:true,city:townOf(worlds[0].key,worlds[0].seed).grid}),S=a.sea(),f=a.s.f[0];let P=null
    for(let r=20;r<140&&!P;r+=3)for(let k=0;k<32&&!P;k++){const x=Math.cos(k/5.09)*r,z=Math.sin(k/5.09)*r;let ok=true;for(let u=-8;u<=8;u+=4)for(let w=-8;w<=8;w+=4)if(!S.open(x+u,z+w))ok=false;if(ok)P=[x,z]}
    for(let i=0;i<600&&a.s.phase!=='fight';i++)a.step([{},{}])
    if(wings)a.climb().fly(0,true);f.x=[P[0],70,P[1]];f.v=[0,-70,0];f.p=f.v.map(v=>v*f.mass);f.sea.at=[...f.x];f.sea.wet=0;f.was=null
    let hit=null,low=0;for(let i=0;i<240;i++){a.step([{move:[0,i<90?-1:0,0],boost:i<90},{}]);hit??=a.s.events.find(e=>e.type==='splash'&&e.by===0)??null;low=Math.min(low,f.x[1])}
    assert.ok(hit&&hit.speed>40,`${wings?'wings':'legs'}: ${JSON.stringify(hit)}`);assert.ok(low<-2,`${low}`)
    let n=0;while(f.x[1]<1&&n++<1200)a.step([{move:[0,1,0],boost:true},{}]);assert.ok(n<600,`${wings?'wings':'legs'}: ${n} steps to come up, at ${f.x[1]}`)
  }
})
