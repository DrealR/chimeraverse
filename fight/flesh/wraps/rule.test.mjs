// Which turban who wears. Nothing here asks a clock or throws dice.
import test from 'node:test'
import assert from 'node:assert/strict'
import {WRAPS,OWN,pick,wrapOf} from './rule.mjs'
const fight=(kinds,rounds={})=>({twins:kinds.map((k,i)=>({gift:k==='reemy',round:rounds[i]??0}))})
const all=(s,i)=>[wrapOf(s,i),wrapOf(s,i,0),wrapOf(s,i,1)]

test('There are six, and Reemy wears an own one of them',()=>{assert.equal(WRAPS.length,6);assert.equal(new Set(WRAPS.map(w=>w.name)).size,6);assert.ok(WRAPS[OWN]);assert.equal(wrapOf(fight(['reemy','deji']),0),OWN);assert.equal(wrapOf({},0),undefined)})
test('Reemy and both twins never wear the same one, in any round',()=>{for(let n=0;n<200;n++)assert.equal(new Set(all(fight(['deji','reemy'],{1:n}),1)).size,3,'round '+n)})
test('Who comes back wears another one than the last time, and nobody of the last pair is seen again at once',()=>{for(let n=1;n<200;n++){const a=all(fight(['reemy'],{0:n-1}),0),b=all(fight(['reemy'],{0:n}),0);assert.equal(a[0],b[0]);assert.notEqual(a[1],b[1]);assert.notEqual(a[2],b[2]);assert.ok(!a.slice(1).some(w=>b.slice(1).includes(w)),'round '+n)}})
test('In five rounds every one of the other five has been worn',()=>{const seen=new Set();for(let n=0;n<5;n++)for(const w of all(fight(['reemy'],{0:n}),0).slice(1))seen.add(w);assert.deepEqual([...seen].sort(),[0,1,2,3,4,5].filter(w=>w!==OWN))})
test('Two Reemys with two twins each are six people in six turbans, whatever round each is in',()=>{for(let a=0;a<9;a++)for(let b=0;b<9;b++){const s=fight(['reemy','oro','reemy'],{0:a,2:b});assert.equal(new Set([...all(s,0),...all(s,2)]).size,6,a+' '+b);if(a)assert.ok(all(s,0)[1]!==all(fight(['reemy','oro','reemy'],{0:a-1,2:b}),0)[1])}})
test('More of them than turbans: the ones they own stay apart as long as there are enough',()=>{for(let m=3;m<=9;m++){const s=fight(Array(m).fill('reemy')),own=s.twins.map((_,i)=>wrapOf(s,i));assert.equal(new Set(own).size,Math.min(6,m));for(let i=0;i<m;i++){const w=all(s,i);assert.ok(w.every(v=>Number.isInteger(v)&&v>=0&&v<6));assert.ok(w[1]!==w[2]&&w[1]!==w[0]&&w[2]!==w[0])}}
  const s=fight(['reemy','reemy','reemy'],{1:3});assert.equal(new Set([wrapOf(s,0),wrapOf(s,2),...all(s,1)]).size,5)})
test('Whoever is not Reemy wears none',()=>{const s=fight(['deji','reemy','chai']);assert.equal(wrapOf(s,0),undefined);assert.equal(wrapOf(s,2,1),undefined);assert.equal(wrapOf(s,9),undefined);assert.equal(wrapOf(null,0),undefined)})
test('Odd numbers never leave the six',()=>{for(const r of [NaN,-1,1.5,1e12,undefined,null])for(const k of [0,1]){const w=pick(1,0,k,r);assert.ok(Number.isInteger(w)&&w>=0&&w<6,`${r} ${k} ${w}`)}})
