// The light that does not end, inside real fights on a laid-out game.   node fight/planet/whole.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {game,has,all,place,blocks,still,near,len,sub,unit,N,worlds,FULL} from './rig.mjs'
import {HUSH,LASTS,LEAST,EMPTY} from './last.law.mjs'
import {WHITE,APART,BACK,gone,crack} from './crack.mjs'

test('ten seconds, then the white, and both of you are still where you were, on your piece, able to fly',()=>{
  const g=game();place(g,[0,120,0],[70,130,60]);all(g,[0,-1,0],{after:3});const s=g.s,C=sub([0,0,0],[0,worlds[0].R,0]);while(!has(g,'world-breaks').length&&s.time<60)g.step([still,still]);assert.equal(has(g,'world-breaks').length,1);assert.ok(has(g,'world-breaks')[0].here);near(has(g,'world-breaks')[0].t-has(g,'world-cracks')[0].t,WHITE,.05)
  for(const f of s.f){const d=len(sub(f.x,C))/worlds[0].R;assert.ok(d>.99&&d<1.1,'on it '+d);assert.ok(f.x.every(Number.isFinite))}assert.ok(len(sub(s.f[0].x,s.f[1].x))<600,'near each other');assert.ok(has(g,'world-column').length>15)
  const a=[...s.f[1].x];for(let i=0;i<240;i++)g.step([still,{move:[0,1,0]}]);assert.ok(len(sub(s.f[1].x,a))>10,'and can fly there')
})
test('light puts it together sooner, and you are still in the town',()=>{
  const g=game();place(g,[0,120,0],[70,130,60]);all(g,[0,-1,0],{after:3});const s=g.s;while(!(g.broken[0]?.age>13))g.step([still,still]);s.f[1].charge=3e7;let n=0;while(g.broken[0]&&g.broken[0].mend==null&&n++<120*6)g.step([still,{move:N,act:'give'}]);assert.equal(has(g,'world-mends')[0]?.how,'light');assert.ok(s.lasts.given>=1.1e7);n=0;while(g.broken[0]&&n++<120*12)g.step([still,still]);assert.equal(g.broken[0],null);assert.equal(has(g,'world-whole').length,1);for(const f of s.f)assert.ok(len(f.x)<600&&f.x[1]>-60,'in the town '+f.x)
})
test('somebody who pours against it stands against it, and what was thrown is still there to push with',()=>{
  // held in the hands, just let go, already flying, and the plain big beam: every one of them can stand against it
  for(const [late,name] of [[9,'still held'],[.12,'just let go'],[-.35,'one on its way'],[-.05,'both on their way'],[0,'both at once']]){
    const g=game();place(g,[0,150,0],[0,150,90]);const s=g.s;s.f[1].charge=FULL;let met=false,off=false,both=false;const E=()=>s.f.reduce((n,f)=>n+f.charge,0)
    all(g,[0,0,1],{after:2,hold:12,other:(s,t)=>{met||=!!s.f[0].seam&&!!s.f[1].seam;both||=s.endless.length>1;if(met)return {move:N,gather:true,lean:1};off||=late<=0?s.f[1].last?.phase==='all'&&s.f[0].last?.phase==='all'&&s.f[0].last.age>.3+late:!!t&&s.time-t>=HUSH*.2+late;return {move:N,gather:!off,pouring:!off,power:s.f[1].wind?null:'beam',along:[0,0,-1]}}})
    assert.ok(met,'the lights met, '+name);if(late<=0&&late>-.1)assert.ok(both,'two in the air, '+name);assert.ok(E()<=FULL*2.001,'nothing for free')
  }
})
test('machines on both sides: no beam of this kind by itself, and every number stays a number',()=>{const g=game({minds:[true,true],up:false});for(let i=0;i<120*40;i++)g.step([null,null]);assert.equal(has(g,'all-in').length,0);for(const f of g.s.f)assert.ok([...f.x,...f.p,f.charge].every(Number.isFinite))})
test('the same hands give the same world, block for block',()=>{const run=()=>{const g=game({minds:[false,true],seed:9});place(g,[0,120,0],[50,120,40]);all(g,[0,-.9,.3],{after:4,other:()=>null});return JSON.stringify([g.s.f.map(f=>[f.x,f.p,f.charge]),g.s.endless,g.broken,g.s.lasts,g.log.length])};assert.equal(run(),run())})
test('no joule from nowhere',()=>{const g=game();place(g,[0,150,0],[0,150,60]);all(g,[0,0,1],{after:16,hold:30});const b=g.s.lasts;assert.equal(g.s.endless.length,0);near(b.paid*2.4,b.bodies+b.blocks+b.worlds+b.flown+b.flying,b.paid*1e-6,'spent');near(b.flying,0,1,'nothing is left in the air')})
