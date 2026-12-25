// The small card on the real page, from the first second to the third time, with a controller in the hands.
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {AT} from './padmap.mjs'
const fitted=['./twohands.mjs','./more.mjs'].every(n=>existsSync(new URL(n,import.meta.url))),{visit}=fitted?await import('./twohands.mjs'):{}
const {l3,r3,l2,options}=AT
test('it stands there from the start, says what is missing, says both at once, is on the pause page, and is gone after the third time',{skip:!fitted&&'it needs the page around it'},()=>visit('?open',p=>{
  p.tap(0);const {g}=p,s=()=>g.arena.s,me=()=>s().f[g.me],own=()=>g.arena.own(g.me),stage=document.getElementById('stage'),el=()=>stage.kids.find(k=>k.id==='giftcard'),card=()=>el()?.classList.contains('on')?{kind:el().dataset.kind,html:el().innerHTML}:null
  const calm=()=>{s().minds.fill(false);s().f.forEach((f,i)=>{f.x=[i*40,190,0];f.v=[0,0,0];f.p=[0,0,0];f.down=0});me().charge=2e7},until=(ok,n)=>{for(let k=0;k<n;k++){if(ok())return k;if(k%30===0)calm();p.hold(1)}return -1}
  const came=until(card,900);assert.ok(came>=0,'the card comes');assert.equal(card().kind,'now');for(const w of [own().name,'>L3<','>R3<','L2'])assert.ok(card().html.includes(w),w);console.log(`the card came ${(came/60).toFixed(1)} s after the hands were yours`)
  // Nearly one: the two too far apart.
  calm();p.hold(6,[l3]);p.hold(20);p.hold(6,[r3]);p.hold(2);assert.equal(card()?.kind,'almost');assert.match(card().html,/Both at once/);assert.equal(own().stage,0);p.hold(12);p.hold(5,[r3]);p.hold(20);console.log('almost: said')
  // Too little light.
  calm();me().charge=5e5;p.hold(5,[l3,r3]);p.hold(3);assert.equal(card()?.kind,'poor');assert.match(card().html,/\d+ % is missing/);assert.ok(!document.getElementById('caption').textContent.includes('Not enough light'),'said once, not twice');console.log('too little: said')
  // On the pause page, always, and it can be begun from there.
  calm();p.hold(12);p.hold(4,[options]);p.hold(10);const texts=()=>document.body.querySelectorAll('button').map(b=>b.textContent);assert.ok(texts().some(t=>t.includes(own().name)&&/L3 \+ R3/.test(t)),'its row: '+texts().slice(-14).join(' | '));console.log('pause page: there');p.hold(4,[AT.circle]);p.hold(20)
  // Three times, one of them with L2, and the card is gone for good.
  const home=()=>{const q=s().own?.[g.me];for(const t of s().twins)Object.assign(t,{rest:0,fist:0});for(const t of s().twins[g.me].two)Object.assign(t,{J:0,stage:0,did:0});if(q)Object.assign(q,{stage:0,t:0})}
  for(let k=0;k<3;k++){calm();home();until(()=>own().stage===0&&own().ready&&!own().out,300);calm();p.hold(2);assert.ok(card(),`before the ${k+1}. time it is there`);if(k===1){p.hold(6,[l2]);p.hold(5,[l2,r3])}else p.hold(5,[l3,r3]);p.hold(6);assert.ok(own().out||own().stage>0,`the ${k+1}. time it begins`)}
  calm();home();until(()=>own().stage===0&&own().ready&&!own().out,300);for(let k=0;k<20&&card();k++)p.hold(15);assert.equal(card(),null,'learned')
},{pages:true}))
