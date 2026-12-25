// One races at the other: the row under each picture, two controllers, the real page.
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {AT} from './padmap.mjs'
const fitted=['./twohands.mjs','./numbers.mjs','./see.page.mjs'].every(n=>existsSync(new URL(n,import.meta.url))),{visit}=fitted?await import('./twohands.mjs'):{}
test('racing at somebody says Hit on arrival, they see Block, for either player, and the sign and the row tell the truth about a press',{skip:!fitted&&'it needs the page around it'},()=>visit('?open',p=>{
  p.tap(0);p.tap(1);const {g}=p,s=()=>g.arena.s,me=g.me,you=1-me,chips=n=>g.see.players.find(q=>q.n===n).chips.list,said=n=>chips(n).map(c=>c.word+(c.lit?' (pressed)':c.now?' (now)':'')+(c.why?': '+c.why:'')),keys=(n,id)=>chips(n).find(c=>c.id===id)?.keys
  for(let i=0;i<240&&s().f[me].onFoot!==true;i++)p.hold(1);const x0=[...s().f[me].x]
  const stand=(who,d,v)=>{const a=s().f[who],b=s().f[1-who];for(const q of s().f){q.v=[0,0,0];q.p=[0,0,0];q.down=0;q.charge=6e7}a.x=[x0[0],x0[1]+260,x0[2]];b.x=[x0[0]+d,x0[1]+260,x0[2]];p.hold(2);a.v=[v,0,0]}
  const both=(who,...d)=>who===me?d:[[],...d]
  for(const [who,n] of [[me,1],[you,2]]){
    stand(who,400,120);p.hold(6);assert.ok(!said(n).join().includes('arrival')&&!chips(3-n).some(c=>c.now),'slow: nothing is on the way, '+said(n));p.hold(60)
    stand(who,600,620);p.hold(3);assert.deepEqual(said(n).slice(0,2),['Hit on arrival (now)','Heavy hit on arrival (now)'],`player ${n} races`);assert.deepEqual(keys(n,'quick'),[AT.square]);assert.deepEqual(said(3-n).slice(0,1),['Block (now)'],`player ${3-n} is told`);assert.deepEqual(keys(3-n,'guard'),[AT.l1])
    p.hold(4,...both(who,[AT.square]));assert.ok(s().f[who].fist.spear,'the blow waits');assert.equal(said(n)[0],'Hit on arrival (pressed)');assert.equal(said(3-n)[0],'Block (now)')
    let met=false;for(let i=0;i<90&&!met;i++){p.hold(1);met=!s().f[who].fist.spear}assert.ok(met,'and it is there');p.hold(50);assert.ok(!said(n).join().includes('arrival')&&!chips(3-n).some(c=>c.now),'over: '+said(n)+' | '+said(3-n));p.hold(60)
  }
  // A blow of a bare hand that begins is a blow. Before, the row said "Nothing came of it" under every one.
  stand(me,2.4,0);p.hold(30);p.hold(4,[AT.square]);const now=chips(1).find(c=>c.id==='quick');assert.deepEqual([now.lit,now.why],[true,'']);p.hold(50);assert.equal(chips(1).find(c=>c.id==='quick')?.why??'','')
}))
