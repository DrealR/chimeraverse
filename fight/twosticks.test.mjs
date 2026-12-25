// Your own gift with human thumbs: 200 presses, 200 of the left stick alone and 200 of the right alone, on a pretend controller, sixty pictures a second.
import test from 'node:test'
import assert from 'node:assert/strict'
import {AT,COUNT,N,MOVES,becomes,buttonsOf} from './padmap.mjs'
import {makePad} from './pad.mjs'
import {makeTwo,TOGETHER,NEARLY,ALONE} from './twosticks.mjs'
import {makeChord} from './folk.mjs'
import {cardOf,placeOf,presses,makeGiftCard,LEARNED} from './giftcard.mjs'
import {dice} from './build.mjs'
const {l3,r3,l2}=AT,DT=1/60,AHEAD=[0,-1,0,0],MID=[0,0,0,0]
const pad=(down=[],axes=MID)=>({connected:true,index:0,timestamp:0,mapping:'standard',id:'DualSense Wireless Controller',axes,buttons:Array.from({length:COUNT},(_,i)=>({pressed:down.includes(i),value:+down.includes(i)}))})
// Thumbs as they are: spans are [button, from, until] in seconds. What the fight is told, and when.
function hands(spans,{gift=true,axes=MID,lasts=1.4,before=.2,p=makePad()}={}){
  const chord=makeChord(),t={gifts:0,locks:0,gears:0,runs:0,almost:0,ran:null,locked:null,given:null,ends:false};let run=false,was=false;p.gift=gift;p.read([pad()],true,DT)
  for(let n=0;n<Math.round((before+lasts)*60);n++){const s=n*DT-before,g=p.read([pad(spans.filter(([,a,z])=>s>=a-1e-9&&s<z-1e-9).map(([b])=>b),typeof axes==='function'?axes(s):axes)],true,DT),own=chord([],g,DT)
    if(own&&!was){t.gifts++;t.given??=s}if(g.lock){t.locks++;t.locked??=s}if(g.boost&&!run){t.runs++;t.ran??=s}t.gears+=+g.gear;t.almost+=+g.almost;run=g.boost;was=own;t.ends=g.boost}
  return t
}
test('200 presses, 0 to 0.25 s apart, either stick first, each kept in as long as a thumb does: every one is the gift, and nothing else happened',()=>{
  const d=dice(20261225);let apart=0
  for(let n=0;n<200;n++){const gap=.25*d(),[a,b]=d()<.5?[l3,r3]:[r3,l3],one=.05+.2*d(),two=.05+.2*d(),axes=d()<.5?MID:AHEAD
    const t=hands([[a,0,one],[b,gap,gap+two]],{axes}),why=`${n}: ${a===l3?'left':'right'} first, ${gap.toFixed(3)} s, in for ${one.toFixed(3)} and ${two.toFixed(3)}`;if(one<gap)apart++
    if(one>=gap||a===r3||axes===MID)assert.deepEqual([t.gifts,t.locks%2,t.gears,t.ends],[1,0,0,false],why)
    else assert.deepEqual([t.gifts,t.gears,t.ends],[1,0,false],why) // the left one was let go already: a short run may have begun, and it is over
  }
  assert.ok(apart>20,`${apart} of them had let the first go before the second came`)
})
test('200 times the left stick alone: a run every time, never the gift',()=>{
  const d=dice(7);let longest=0
  for(let n=0;n<200;n++){const len=.05+.3*d(),gift=d()<.7,t=hands([[l3,0,len]],{axes:AHEAD,gift});assert.deepEqual([t.gifts,t.locks,t.runs,t.gears,t.ends],[0,0,1,0,true],`${n}: ${len}`)
    if(gift){longest=Math.max(longest,t.ran);assert.ok(t.ran<=Math.min(len,TOGETHER)+2.01*DT,`${len} ${t.ran}`)}else assert.ok(t.ran<=1.01*DT,`with no gift to be had it waits for nothing: ${t.ran}`)}
  assert.ok(longest<=TOGETHER+2.01*DT)
})
test('200 times the right stick alone: the lock every time, once, never the gift',()=>{
  const d=dice(9)
  for(let n=0;n<200;n++){const len=.05+.3*d(),gift=d()<.7,t=hands([[r3,0,len]],{gift,axes:d()<.5?MID:AHEAD});assert.deepEqual([t.gifts,t.locks,t.runs,t.gears],[0,1,0,0],`${n}: ${len}`);assert.ok(t.locked<=Math.min(len,gift?TOGETHER:ALONE)+2.01*DT,`${len} ${t.locked}`)}
})
test('L2 held and the right stick clicked is the gift when there is one, and the lock when there is none',()=>{
  const d=dice(3)
  for(let n=0;n<100;n++){const at=.05+.4*d(),len=.05+.3*d(),t=hands([[l2,-.1,at+len+.1],[r3,at,at+len]]);assert.deepEqual([t.gifts,t.locks,t.runs],[1,0,0],`${n}`);assert.ok(t.given-at<=1.01*DT,'and it waits for nothing')}
  const t=hands([[l2,-.1,.6],[r3,.2,.3]],{gift:false});assert.deepEqual([t.gifts,t.locks],[0,1])
  assert.deepEqual(buttonsOf('own'),[l2,r3])
  for(let how=0;how<256;how++)assert.equal(becomes(N.own,how),N.own);assert.equal(MOVES[N.own].id,'own')
})
test('with L2 down, both sticks are still one press',()=>{for(const [a,b] of [[l3,r3],[r3,l3]])for(let gap=0;gap<=17;gap++)for(const len of [.08,.2,.5]){const t=hands([[l2,-.1,1.2],[a,0,len],[b,gap*DT,gap*DT+len]]);assert.deepEqual([t.gifts,t.locks,t.ends],[1,0,false],`${a} first, ${gap}, ${len}`)}})
test('kept in it is one long press, and it ends when one of them comes up',()=>{
  const p=makePad(),chord=makeChord(),l=[];p.gift=true;p.read([pad()],true,DT);for(let n=0;n<90;n++)l.push(chord([],p.read([pad([...(n>=10&&n<60?[l3]:[]),...(n>=16&&n<80?[r3]:[])])],true,DT),DT))
  assert.deepEqual([l.indexOf(true),l.lastIndexOf(true)],[16,59])
})
test('almost one says so once: too slow, or the left one alone that did nothing. A run, a lock and a real one never do',()=>{
  for(const gap of [.32,.4,.5,.58])for(const [a,b] of [[l3,r3],[r3,l3]]){const t=hands([[a,0,.1],[b,gap,gap+.1]]);assert.equal(t.gifts,0);assert.ok(t.almost>=1&&t.almost<=2,`${gap} ${t.almost}`)}
  assert.equal(hands([[l3,0,.1]]).almost,1);assert.equal(hands([[l3,0,.1]],{axes:AHEAD}).almost,0);assert.equal(hands([[r3,0,.1]]).almost,0);assert.equal(hands([[l3,0,.1],[r3,.1,.2]]).almost,0)
  assert.equal(hands([[r3,0,.1],[l3,.8,.9]],{axes:AHEAD}).almost,0)
})
test('while the game does not listen, or on a page, it is nobody’s press, and one begun before does not begin later',()=>{
  const p=makePad(),chord=makeChord();p.gift=true;p.read([pad()],true,DT);const l=[];for(let n=0;n<30;n++)l.push(chord([],p.read([pad([l3,r3])],true,DT),DT,n>10));assert.ok(!l.includes(true))
  p.read([pad()],true,DT);p.over(true);assert.equal(p.read([pad([l3,r3])],true,DT).own,false)
})
test('three clicks are one press and one click, and a new press needs two new clicks',()=>{
  const t=makeTwo(),go=(...l)=>l.map(([a,b])=>t.step([a,b],[a,b],.1).began);assert.deepEqual(go([true,false],[false,true],[true,false],[false,false],[false,true],[true,false]),[false,true,false,false,true,false])
  assert.ok(ALONE<TOGETHER&&TOGETHER<NEARLY)
})
// ---- the card
const look=(o={})=>({kind:'reemy',name:'Two more of you',cost:3e6,stage:0,share:1,ready:true,poor:false,...o})
test('the card is there while you could and have not learned it, and leaves for good after three',()=>{
  for(let used=0;used<LEARNED;used++)assert.equal(cardOf({look:look(),used})?.kind,'now');assert.equal(cardOf({look:look(),used:LEARNED}),null)
  assert.equal(cardOf({look:look(),free:false}),null);assert.equal(cardOf({look:null}),null);assert.equal(cardOf({look:look({stage:2,ready:false})}),null);assert.equal(cardOf({look:look({out:true})}),null,'they are out already')
  assert.deepEqual(cardOf({look:look()}).two,['L3','R3']);assert.deepEqual(cardOf({look:look(),box:true}).two,['LS','RS']);assert.equal(cardOf({look:look(),inHand:'keys'}).key,'[');assert.equal(cardOf({look:look(),inHand:'touch'}).two,undefined)
})
test('too little light: it says so, how much is missing, and what brings it, also to somebody who knows it by heart',()=>{
  const c=cardOf({look:look({ready:false,poor:true,share:.4}),used:50,told:'poor',since:.5});assert.equal(c.kind,'poor');assert.match(c.line,/60 % is missing/);assert.equal(c.share,.4);assert.match(c.small,/L2/)
  assert.match(cardOf({look:look({ready:false,poor:true,share:.9999}),told:'poor',since:0}).line,/ 1 % /,'never nothing while it is not enough')
  assert.equal(cardOf({look:look({ready:false,poor:true,share:.4}),told:'poor',since:9}),null);assert.equal(cardOf({look:look(),told:'almost',since:1}).line,'Both at once')
})
test('it stands beside the body, away from the other one, and never off the picture',()=>{
  for(const wide of [360,900,1920])for(const tall of [500,1080])for(const x of [-50,0,wide/2,wide,wide+400])for(const y of [-90,tall/2,tall+300])for(const foe of [null,{x:0,y:9},{x:wide,y:9}]){const p=placeOf({body:{x,y},foe,wide,tall});assert.ok(p.x>=12-1e-9&&p.x+214<=wide-12+1e-9&&p.y>=96,`${wide} ${x} ${p.x}`)}
  const wide=1600,tall=900;assert.ok(placeOf({body:{x:800,y:400},foe:{x:1000,y:400},wide,tall}).x<800);assert.ok(placeOf({body:{x:800,y:400},foe:{x:500,y:400},wide,tall}).x>800)
})
test('it counts what really happened, for each gift by itself, keeps it, and a browser that keeps nothing breaks nothing',()=>{
  const kept=new Map(),store={getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v)},c=makeGiftCard({document:null,store})
  c.hear({type:'more',part:'split',by:0},0);c.hear({type:'more',part:'split',by:1},0);c.hear({type:'more',part:'poor',by:0},0);c.hear({type:'own',part:'shows',kind:'oro',by:0},0);c.hear({type:'own',part:'does',kind:'oro',by:0},0)
  assert.deepEqual([c.used('reemy'),c.used('oro'),c.used('ra')],[1,1,0]);assert.equal(makeGiftCard({document:null,store}).used('reemy'),1)
  const none=makeGiftCard({document:null,store:{getItem(){throw 1},setItem(){throw 1}}});none.hear({type:'more',part:'split',by:0},0);assert.equal(none.used('reemy'),1)
  assert.equal(c.hear({type:'more',part:'poor',by:0},0),false,'without a card on the screen the old words are said');for(const k of ['keys','pad','touch'])assert.ok(presses(k).how)
})
