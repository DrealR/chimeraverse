// The real page with the people in it: they are drawn, they speak on the glass, they go back in time with the fight, and they are gone in the sky.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {show} from './body.mjs'
import {lively} from './on.mjs'
import {WIDE} from './pose.mjs'
const page=openPage({wide:1280,tall:720});await import('../play.mjs');const g=globalThis.chimera,frames=(k,dt=1/60)=>{for(let i=0;i<k;i++)g.one(dt)}
test('the street is alive on the real page',()=>{
  const t0=performance.now();g.open();frames(20);console.log('one picture of the whole page, slow cores:',((performance.now()-t0)/20).toFixed(1),'ms');const f=g.folks;assert.ok(f&&f.on);const {S}=f.life;assert.ok(S.people.length>=40);assert.ok(show.on&&show.n>0,'somebody is drawn: '+show.n);assert.ok(lively.on);assert.equal(show.many[0]+show.many[1]+show.many[2],show.n);for(let i=0;i<show.n*WIDE*4;i++)if(!Number.isFinite(show.rows[i]))assert.fail('number '+i)
  console.log('drawn',show.n,'near/mid/far',show.many.join(' '),'draws',show.stats.draws,'triangles',show.stats.triangles)
  let words=0,most=0;for(let i=0;i<120;i++){frames(1,1/20);const on=page.all?.('.said')??[];most=Math.max(most,show.n);words=Math.max(words,S.words)}console.log("lines said so far:",words)})
test('five seconds back and the same street again',()=>{const {S}=g.folks.life,people=S.people,T=globalThis.chimeraTime;g.run(6);frames(2);const t=S.time;T.back();let most=0;while(T.busy&&most++<900)frames(1);assert.ok(!T.busy,'it is over after '+most+' pictures');assert.ok(S.time<t-1.5,`${t} → ${S.time}`);assert.equal(g.folks.life.S.people,people);const n=S.n;assert.ok(Math.abs(S.time-g.arena.s.time)<.12,'the street and the fight stand at one moment');frames(6);assert.ok(S.n>n)})
test('switched off nothing of it is left',()=>{g.folks.set(false);frames(3);assert.equal(show.n,0);assert.equal(lively.on,false);const n=g.folks.life.S.n;frames(8);assert.equal(g.folks.life.S.n,n);g.folks.set(true);frames(3);assert.ok(show.n>0)})
test.after(()=>page.close())
