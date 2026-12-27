import test from 'node:test'
import assert from 'node:assert/strict'
import {STEPS,makeCheck,result,browserOf,makerOf,nameOf,PARTS,middle} from './padcheck.mjs'
import {MOVES,LAYOUT,layoutOf,wear,buttonsOf} from './padmap.mjs'
const body=(x=[0,100,0],v=[0,0,0],more={})=>({x,v,guard:-1,bear:false,hold:null,mending:false,...more}),snap=(more={})=>({f:body(),o:body([60,100,0]),yaw:0,camera:'shoulder',page:null,trip:false,cruise:60,...more})
// What the fight would show for each step, and nothing else.
const shows={fly:{f:body([9,100,0],[60,0,0])},look:{yaw:1},jump:{f:body([0,102,0],[0,30,0])},rise:{f:body([0,109,0],[0,40,0])},boost:{f:body([50,100,0],[180,0,0])},drop:{f:body([0,91,0],[0,-40,0])},dodge:{f:body([4,100,0],[70,0,0])},bear:{f:body([0,100,0],[0,0,0],{bear:true})},mend:{f:body([0,100,0],[0,0,0],{mending:true})},chat:{page:'chat'},sheet:{page:'sheet'},menu:{page:'menu'},view:{camera:'wide'},world:{trip:true},small:{f:body([0,100,0],[0,0,0],{size:.5})},big:{f:body([0,100,0],[0,0,0],{size:2})},myself:{f:body([0,100,0],[0,0,0],{size:1})},pull:{o:body([20,100,0])},push:{o:body([120,100,0])}}
const events={quick:['swing'],heavy:['swing'],wind:['swing'],guard:['guard'],parry:['parry'],windup:['draw','beam'],step:['step'],charge:['gather'],beam:['draw','beam'],grab:['reach','grab'],throw:['reach','fling'],slam:['reach','fling'],hurl:['lift'],well:['well'],let:['saber-out'],call:['call','saber-back'],ask:['ask'],small:['size'],big:['size'],myself:['size']}
const listed=()=>{const ids=makeCheck().marks.map(m=>m.id);return STEPS.filter(q=>ids.includes(q.id))},settle=c=>{for(let i=0;i<20&&c.ticked;i++)c.tick(.1)}
test('every step names a real button, and says one plain thing',()=>{
  for(const q of listed()){assert.ok(['stick','eyes'].includes(q.press)||MOVES.some(m=>m?.id===q.press),q.id);for(const k of ['play','box']){const w=q.words(k);assert.ok(w&&w.length<70&&!/undefined|null/.test(w),w)}}
  assert.equal(new Set(STEPS.map(q=>q.id)).size,STEPS.length)
})
test('a whole check, each move done right, ticks every one of them',()=>{
  const c=makeCheck();let t=0;c.saw(snap(),[],t)
  while(!c.over){const q=c.step;assert.ok(c.pressed([q.press],t),q.id);t+=11;assert.equal(c.saw(snap(shows[q.id]??{}),events[q.id]??[],t),q.id);assert.ok(c.ticked);settle(c);c.saw(snap(),[],t)}
  assert.ok(c.marks.every(m=>m.mark==='did'));assert.equal(c.delays.length,listed().length);assert.equal(middle(c.delays),11)
})
test('the button alone is not enough, and the move alone is not enough',()=>{
  for(const q of listed()){const c=makeCheck();c.saw(snap(),[],0);while(c.step!==q&&c.step){c.pressed([c.step.press],0);c.saw(snap(shows[c.step.id]??{}),events[c.step.id]??[],1);settle(c);c.saw(snap(),[],1)}
    assert.equal(c.step,q);c.saw(snap(shows[q.id]??{}),events[q.id]??[],5);assert.equal(c.ticked,false,q.id+' without its button');c.saw(snap(),[],6)
    assert.equal(c.pressed(['no such move'],7),false);c.pressed([q.press],8);c.saw(snap(),[],9);assert.equal(c.ticked,false,q.id+' with only its button')}
})
test('a button that is seen but does nothing is said so, and never counts',()=>{
  const c=makeCheck();c.saw(snap(),[],0);c.pressed(['stick'],0);for(let i=0;i<40;i++){c.tick(.1);c.saw(snap(),[],i)}assert.match(c.help,/did not come/);c.skip();assert.equal(c.marks[0].mark,'seen')
  c.saw(snap(),[],0);for(let i=0;i<200;i++)c.tick(.1);assert.match(c.help,/Hold Options/);c.skip();assert.equal(c.marks[1].mark,'skipped')
})
test('what needs the step before it is not asked for when that one was skipped',()=>{const c=makeCheck();while(c.step?.id!=='let')c.skip();c.skip();assert.notEqual(c.step.id,'call');assert.equal(c.marks.find(m=>m.id==='call').mark,'skipped')})
test('a move that is not in this build is not asked for',()=>{assert.ok(!makeCheck().marks.some(m=>m.id==='world'||m.id==='mend'),'and one without a button is not either');assert.ok(makeCheck().marks.some(m=>m.id==='pull'));assert.ok(!makeCheck({soon:['pull','push']}).marks.some(m=>m.id==='pull'||m.id==='push'));assert.equal(makeCheck({soon:['well']}).count,makeCheck().count-1)})
test('the new buttons are taught in the order you need them, and a job that moves takes its words along',()=>{
  const ids=listed().map(q=>q.id),at=['guard','parry','charge','beam','windup','grab','throw','slam','hurl','pull','push'].map(id=>ids.indexOf(id));assert.deepEqual(at,[...at].sort((a,b)=>a-b));const words=id=>STEPS.find(q=>q.id===id).words('play')
  assert.equal(words('guard'),'Hold L1');assert.equal(words('charge'),'Hold L2');assert.equal(words('beam'),'Press R1');assert.equal(words('hurl'),'Hold L2 and press □');assert.equal(words('view'),'Hold L2 and press ↓');assert.equal(words('throw'),'Hold R2, push the left stick and let go of both');assert.equal(words('push'),'Hold L2, then hold R2 too. Now let go of R2');assert.equal(words('bear'),'Hold L1, then hold L2 too')
  const was=wear(layoutOf({alone:{r1:'charge'}}));try{assert.equal(words('charge'),'Hold R1');assert.match(words('windup'),/Hold R1, then hold L2 too/)}finally{wear(was)}
})
test('stopping early keeps what was done',()=>{const c=makeCheck();c.saw(snap(),[],0);c.pressed(['stick'],0);c.saw(snap(shows.fly),[],4);settle(c);c.stop();assert.ok(c.over);assert.equal(c.marks.filter(m=>m.mark==='did').length,1)})
test('the result is short, says what was seen, and carries nobody\'s name',()=>{
  const id="Somebody's DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)",t=result({marks:[{id:'fly',mark:'did'},{id:'beam',mark:'seen'},{id:'world',mark:'skipped'},{id:'rise',mark:null}],soon:['well','push'],buttons:19,id,browser:browserOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36'),link:'Bluetooth',felt:'felt',delays:[9,14,31],fps:59.8})
  assert.ok(!/Somebody/.test(t));for(const s of ['Worked: 1 of 4.','Button seen but no move: beam.','Skipped: next world, rise.','Not in this build yet: gravity well.','054c:0ce6','Chrome 159 on Mac','Bluetooth','14 ms in the middle, 31 ms at worst','60 a second','19 of 19'])assert.ok(t.includes(s),s+'\n'+t)
  assert.ok(t.split('\n').length<=17);assert.ok(!/undefined|NaN|null/.test(result()))
})
test('browsers and controllers are named from what they say',()=>{
  assert.equal(browserOf('Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0'),'Firefox 140 on Linux');assert.equal(browserOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15'),'Safari 26 on Mac');assert.equal(browserOf('Chrome/159 Windows',[{brand:'Not A Brand',version:'8'},{brand:'Google Chrome',version:'159'}]),'Chrome 159 on Windows');assert.match(browserOf(''),/do not know/)
  assert.equal(makerOf('54c-ce6-Wireless Controller'),'054c:0ce6');assert.equal(nameOf('54c-ce6-Wireless Controller'),'PlayStation 5 controller');assert.equal(makerOf('who knows'),'numbers not given');assert.equal(PARTS.length,19)
})
