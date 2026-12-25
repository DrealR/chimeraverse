import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,FULL,STEP} from './arena.mjs'
import {beginVerge,verge,seedOf,TELL,REACH,MEET} from './verge.mjs'
import {deeds,near,mark} from './verge-rattle/laws.mjs'
import {copy,back} from './kept.mjs'
const none={move:[0,0,0],boost:false,stroke:null,guard:false,power:null}
const wound=(f,share)=>{const c=f.armour.cells,all=c.reduce((n,v)=>n+(v>0),0);let gone=0;for(let i=0;i<c.length&&gone<all*share;i++)if(c[i]){c[i]=0;gone++}}
const two=(apart=8)=>{const a=arena({minds:[false,false],pours:true,whole:true});a.s.verge=beginVerge(2);const [p,q]=a.s.f;p.x=[-apart/2,60,0];q.x=[apart/2,60,0];a.step([none,none]);return a}
const run=(a,n,each=()=>{})=>{const all=[];for(let i=0;i<n;i++){a.step([none,none]);all.push(...a.s.events);each(a.s)}return all}
const close=(a,i,rises=5)=>{const q=a.s.verge.f[i];q.poured=75;q.rises=rises;wound(a.s.f[i],.5)}
test('neither what they did nor what it cost is enough alone',()=>{let top=0;for(let p=0;p<256;p++)for(let r=0;r<256;r+=5)top=Math.max(top,near(deeds(p,r),0));assert.ok(top<150);assert.ok(near(0,255)<150);assert.equal(mark(near(deeds(75,3),45),0),1)})
test('light that is given away counts, and light that only leaks does not',()=>{const a=two(60),f=a.s.f[0];f.charge=3e7;run(a,1);for(let i=0;i<20;i++){f.charge-=1e6;run(a,1)}assert.equal(a.s.verge.f[0].poured,50);const was=a.s.verge.f[0].joules;f.charge-=5e4;run(a,1);assert.equal(a.s.verge.f[0].joules,was);assert.equal(a.s.verge.f[1].poured,0)})
test('to be laid down is nothing. To stand up again is one',()=>{const a=two(60),f=a.s.f[0];run(a,2);f.down=.6;run(a,10);assert.equal(a.s.verge.f[0].rises,0);run(a,200);assert.equal(f.down,0);assert.equal(a.s.verge.f[0].rises,1)})
test('others see it first: the one who has it is told two seconds later, once',()=>{const a=two(60);close(a,0);const all=run(a,TELL*2),seen=all.filter(e=>e.type==='verge'),told=all.filter(e=>e.type==='verge-told');assert.equal(seen.length,1);assert.equal(told.length,1);assert.equal(told[0].tick-seen[0].tick,TELL);assert.ok(all.filter(e=>e.type==='verge-bolt'&&e.tick<told[0].tick).length>=3)})
test('whoever is near is pushed away a little, and it is paid with light',()=>{const a=two(5);close(a,0);const f=a.s.f[0];f.charge=2e7;let paid=0;const b=run(a,240).filter(e=>e.type==='verge-bolt');for(const e of b)paid+=e.energy;assert.ok(b.some(e=>e.pushed.includes(1)));assert.ok(paid>0&&paid<2e5);const far=two(REACH+20);close(far,0);assert.ok(run(far,240).filter(e=>e.type==='verge-bolt').every(e=>!e.pushed.length&&e.energy===0))})
test('without light there is no push',()=>{const a=two(5);close(a,0);a.s.f[0].charge=0;const b=run(a,120).filter(e=>e.type==='verge-bolt');assert.ok(b.length);assert.ok(b.every(e=>e.energy<=a.s.f[0].charge+1e6))})
test('two of them: the bolts meet in the middle',()=>{const a=two(16);close(a,0);close(a,1);const m=[];run(a,360,s=>{for(const e of s.events)if(e.type==='verge-meet')m.push([e,s.f.map(f=>[...f.x])])});assert.ok(m.length>=2);for(const [e,x] of m){const d=k=>Math.hypot(...x[k].map((v,j)=>v-e.at[j]));assert.ok(Math.abs(d(0)-d(1))<.6);assert.ok(d(0)>2)}const b=two(MEET+10);close(b,0);close(b,1);assert.equal(run(b,240).filter(e=>e.type==='verge-meet').length,0)})
test('it ends when it is no longer so, and it does not flicker',()=>{const a=two(60);close(a,0);let turns=0,was=0;run(a,1200,s=>{const n=s.verge.f[0].on;if(n!==was)turns++;was=n});assert.ok(turns<=2)})
test('without the mark the fight is the same fight to the last bit',()=>{const run_=v=>{const a=arena({seed:5,minds:[true,true],pours:true,whole:true});if(v)a.s.verge=beginVerge(2);for(let i=0;i<360;i++)a.step([null,null]);return a.print()};assert.equal(run_(true),run_(false))})
test('back in time and forward again: the same bolts',()=>{const a=two(6);close(a,0);run(a,40);const c=copy([a]),one=run(a,300).filter(e=>/^verge/.test(e.type)).map(e=>JSON.stringify(e));back(c);const again=run(a,300).filter(e=>/^verge/.test(e.type)).map(e=>JSON.stringify(e));assert.ok(one.length>3);assert.deepEqual(again,one)})
test('seeds are whole, spread out and the same every time',()=>{const all=new Set;for(let i=0;i<4000;i++){const n=seedOf(i,3);assert.ok(Number.isInteger(n)&&n>=0&&n<2**32);all.add(n)}assert.ok(all.size>3995);assert.equal(seedOf(7,9),seedOf(7,9));assert.equal(STEP,1/120);assert.equal(FULL,4e7)})
