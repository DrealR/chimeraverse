// Laid out as fight/water-wake.test.mjs: the sea and being down inside the real fight, over many seeds.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,STEP} from './arena.mjs'
import {near as townOf} from './skyline.mjs'
import {worlds} from './voyage.mjs'
import {SEA} from './sea.mjs'
import {TOTAL,PAY,FAR} from './downed.mjs'
const full={whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,things:true},wet={...full,seas:true,wakes:true}
const town=(k=0,extra=wet,minds=[true,true],seed=worlds[k].seed)=>arena({seed,minds,...extra,city:townOf(worlds[k].key,worlds[k].seed).grid})
const none=[{},{}],kin=f=>f.p.reduce((n,x)=>n+x*x,0)/(2*f.mass),far=(a,b)=>Math.hypot(...a.x.map((v,k)=>v-b.x[k]))
// open water with room on every side, found in the town and not written down
function water(a,wide=5){const X=144,c=a.origin;let best=null;for(let z=20;z<124&&!best;z++)for(let x=20;x<124&&!best;x++){let ok=true;for(let i=-wide;i<=wide&&ok;i++)for(let j=-wide;j<=wide&&ok;j++)if(c[x+i+X*(z+j)])ok=false;if(ok)best=[(x+.5-72)*2,0,(z+.5-72)*2]}return best}
function quay(a){const X=144,c=a.origin,g=a.s.grid;for(let z=20;z<124;z++)for(let x=20;x<124;x++){let ok=true;for(let i=-2;i<=2&&ok;i++)for(let j=-2;j<=2&&ok;j++)for(let y=0;y<12&&ok;y++)ok=y===0?!!c[x+i+X*(z+j)]:!g.get(x+i,y,z+j);if(ok)return [(x+.5-72)*2,3.5,(z+.5-72)*2]}return null}
const put=(a,i,x,v=[0,0,0])=>{const f=a.s.f[i];f.x=[...x];f.p=v.map(q=>q*f.mass);f.v=[...v];if(f.sea)f.sea.at=[...x];f.was=null}
test('the same seed gives the same fight, with the water and without',()=>{
  const go=extra=>{const a=town(1,extra);for(let i=0;i<120*20;i++)a.step([null,null]);return a.print()};assert.equal(go(wet),go(wet));assert.equal(go(full),go(full));assert.notEqual(go(wet),go(full))
})
test('many towns, many seeds: nobody stuck under water, nobody down for ever, every block accounted for',()=>{
  let under=0,downs=0,total=0
  for(let n=0;n<9;n++){const a=town(n%3,wet,[true,true],worlds[n%3].seed+n*17),blocks=a.blocks(),was=[0,0],lost=[0,0],air=[0,0]
    for(let i=0;i<120*50;i++){a.step([null,null]);total++
      for(const f of a.s.f){assert.ok(f.x.every(Number.isFinite)&&f.p.every(Number.isFinite));assert.ok(f.x[1]>SEA.bed)
        if(f.sea.wet>.5){under++;was[f.i]+=STEP}else was[f.i]=0;assert.ok(was[f.i]<20,`seed ${n}: ${was[f.i].toFixed(1)} s under water at ${f.x}`)
        if(f.downed.part){if(!lost[f.i])downs++;lost[f.i]=a.wake().falls(f)?STEP:lost[f.i]+STEP;air[f.i]+=STEP;assert.ok(air[f.i]<FAR+3+TOTAL,'down for ever')}else lost[f.i]=air[f.i]=0;assert.ok(lost[f.i]<=TOTAL+.05,`seed ${n}: ${lost[f.i].toFixed(2)} s down`)
        if(f.downed.part)assert.equal(f.act,null)}
      if(i%600===0)assert.equal(a.blocks(),blocks)}
    assert.equal(a.blocks(),blocks)}
  assert.ok(downs>20,`${downs} times down`);assert.ok(under/total/2<.3,`${(under/total/2).toFixed(3)} of the time under water`)
})
test('knocked into the sea: a splash, a slower body, and never more energy than before',()=>{
  const a=town(0,wet,[false,false]),w=water(a);assert.ok(w,'there is open water');put(a,1,[w[0],80,w[2]+40]);put(a,0,[w[0],12,w[2]],[10,-90,0]);const f=a.s.f[0];f.down=.8
  let splash=null,had=kin(f);for(let i=0;i<240;i++){const y=f.x[1];a.step(none);for(const e of a.s.events)if(e.type==='splash')splash=e;const now=kin(f),fell=f.mass*14*Math.max(0,y-f.x[1]);assert.ok(now<=had+fell+f.mass*14*STEP*Math.hypot(...f.v)+1,`${now} after ${had}`);had=now}
  assert.ok(splash&&splash.speed>60);assert.ok(f.sea.wet===1&&f.x[1]<-4&&f.x[1]>SEA.bed)
})
test('under water a player flies slower, turns slower, and comes up again',()=>{
  const run=(y,extra)=>{const a=town(0,extra,[false,false]),w=water(a);put(a,1,[w[0],120,w[2]]);put(a,0,[w[0],y,w[2]]);for(let i=0;i<14;i++)a.step([{move:[1,0,0]},{}]);return Math.hypot(...a.s.f[0].v)}
  assert.ok(run(-12,wet)<run(40,wet)*.85);const a=town(0,wet,[false,false]),w=water(a);put(a,0,[w[0],-30,w[2]]);let n=0;do a.step([{move:[0,1,0],boost:true},{}]);while(a.s.f[0].sea.wet>0&&n++<1200);assert.ok(n>30);assert.ok(n<240,`${n} steps to come up`);assert.ok(a.s.f[0].x[1]>1)
})
test('a big blow puts somebody out, pressing brings them back sooner, and both get their hands back',()=>{
  const time=press=>{const a=town(0,wet,[false,false]);put(a,0,[0,90,0]);put(a,1,[30,90,0]);for(let i=0;i<5;i++)a.step(none);a.s.f[0].down=0;assert.ok(a.wake().struck(a.s.f[0],2e7,1));let n=0;while(a.s.f[0].downed.part&&n<600){a.step([{move:[1,0,0],wake:press&&n%16<8},{}]);n++}assert.equal(a.s.f[0].down,0);const v=a.s.f[0].v[0];for(let i=0;i<30;i++)a.step([{move:[1,0,0]},{}]);assert.ok(a.s.f[0].v[0]>v);return n*STEP}
  const slow=time(false),fast=time(true);assert.ok(slow<=FAR+3+TOTAL&&slow>2.5&&fast<=1.7,`${fast} and ${slow}`)
})
test('slammed onto a quay: on the floor for a beat, then up, or a blast that throws back who stands there',()=>{
  const go=(guard,back=false)=>{const a=town(0,wet,[false,false]),q=quay(a);assert.ok(q,'there is a bare quay');put(a,1,[q[0]+5,q[1]+1,q[2]]);put(a,0,[q[0],q[1]+6,q[2]],[0,-95,0]);const f=a.s.f[0];f.down=.8;const seen=[];let most=0,lie=0
    for(let i=0;i<400;i++){a.step([{guard},{move:back&&f.downed.part===4?[1,.2,0]:[0,0,0],boost:back}]);for(const e of a.s.events)if(['floored','rising','winding','blast','wake'].includes(e.type))seen.push(e);if(f.downed.part){most+=STEP;lie=Math.max(lie,f.downed.lie)}if(seen.some(e=>e.type==='wake'))break}
    return {a,f,seen,most,lie,names:seen.map(e=>e.type).join(' ')}}
  const plain=go(false);assert.equal(plain.names,'floored rising wake');assert.ok(plain.most>.9&&plain.most<=2.03);assert.ok(plain.lie>.9)
  const hit=go(true);assert.equal(hit.names,'floored winding blast wake');const b=hit.seen.find(e=>e.type==='blast');assert.deepEqual(b.hits,[1]);assert.ok(b.energy>=PAY);for(let i=0;i<30;i++)hit.a.step(none);assert.ok(far(hit.a.s.f[1],hit.f)>12)
  const miss=go(true,true);assert.deepEqual(miss.seen.find(e=>e.type==='blast').hits,[],'who steps back is not there')
})
test('a big burst under water breaks nothing in the town, the same burst above it does',()=>{
  const go=y=>{const a=town(0,wet,[false,false]),g=a.s.grid,o=(x,z)=>a.origin[x+144*z];let at=null // two cells of water beside a quay with a wall on it
    for(let z=2;z<142&&!at;z++)for(let x=2;x<141&&!at;x++)if(!o(x,z)&&!o(x-1,z)&&!o(x-2,z)&&!o(x-1,z-1)&&!o(x-1,z+1)&&!o(x-2,z-1)&&!o(x-2,z+1)&&g.get(x+1,0,z)&&g.get(x+2,1,z)&&g.get(x+2,2,z))at=[(x-.5-72)*2,y,(z+.5-72)*2]
    assert.ok(at);const f=a.s.f[0];put(a,0,at);put(a,1,[at[0],100,at[2]]);a.step(none);const n=a.s.total.block;f.charge=2e7;Object.assign(f.downed,{part:4,t:.7,held:false});let blast=0;for(let i=0;i<40;i++){a.step(none);blast+=a.s.events.filter(e=>e.type==='blast').length}assert.equal(blast,1);return a.s.total.block-n}
  assert.equal(go(-6),0);assert.ok(go(4)>0,`${go(4)}`)
})
test('without the two words an arena keeps no sea and nobody down',()=>{const a=town(0,full,[false,false]);assert.equal(a.sea(),null);assert.equal(a.wake(),null);assert.equal(a.s.f[0].sea,undefined);assert.equal(a.s.f[0].downed,undefined)})
