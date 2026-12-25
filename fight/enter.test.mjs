import test from 'node:test'
import assert from 'node:assert/strict'
import {phrase,aim,beside,makeEntry,WAIT,QUEUE,LIFE,link,codeOf,qr,qrPath,swipe,turnOf,makeGrip,makeLines} from './enter.mjs'
import {makeDesk,readLine,HOLD,IDLE,BURST,LONG,strokes} from './seat.mjs'
import {arena,powers,still} from './arena.mjs'
import {dice} from './build.mjs'
// The stand-in crowd: only what the desk and the entry lean on.
function crowd(n){
  const f=Array.from({length:n},(_,i)=>({i,x:[i*20,70,0],v:[0,0,0],guard:-1,down:0,charge:4e7})),s={tick:0,phase:'fight',f,events:[],minds:f.map(()=>true)},seen=[]
  return {s,seen,step(inputs){s.events=[];s.tick++;seen.push(inputs);f.forEach((b,i)=>{const u=inputs?.[i]??still;b.v=u.move.map(v=>v*58);b.x=b.x.map((v,k)=>v+b.v[k]/120);b.guard=u.guard?0:-1;if(u.power)s.events.push({type:u.power,by:i});if(u.stroke)s.events.push({type:'swing',by:i})});return s}}
}
const room=(n=8,mode='all',o={})=>{const a=crowd(n),d=makeDesk(a),e=makeEntry(d,o);if(mode)e.open(mode);return {a,d,e}}
const run=(e,n)=>{for(let i=0;i<n;i++)e.step()}
const no=(a,why)=>{assert.equal(a?.ok,false,JSON.stringify(a));assert.equal(a.no,why);assert.ok(a.say);assert.ok(Number.isInteger(a.tick));return a}
const bot=(o={})=>JSON.stringify({seat:'guest',tick:0,...o})
const move=(text,o)=>phrase(text,o)?.turn

// ------------------------------------------------------------------ words
test('the dice for a code are looked at where they are used: ten zeros in front are refused',()=>{
  const {e}=room(6);assert.throws(()=>e.mint([0,0,0,0,0,0,0,0,0,0,1,2,3]));assert.throws(()=>e.mint([...Array(10).fill(7),1,2,3,4,5,6]))
})
test('when the world starts over at tick 0, asks, codes and a no keep the time they had left, no more and no less',()=>{
  const {a,e}=room(6,'ask');run(e,9000);const code=e.mint([1,2,3,4,5,6,7,8,9,10],{life:600,uses:9}),yes=e.hear('ann','!join').ticket,nope=e.hear('bob','!join').ticket;assert.equal(e.dismiss(nope),true);assert.ok(yes)
  run(e,500);a.s.tick=0;run(e,90);assert.equal(e.scan('cat',code).woke,true,'ten ticks left');run(e,20);no(e.scan('dan',code),'code')
  run(e,WAIT-500-110-10);assert.equal(e.waiting().length,1);no(e.hear('bob','!join'),'dismissed');run(e,20);assert.equal(e.waiting().length,0);assert.ok(e.hear('bob','!join').ticket)
})
test('the words the training room already agreed read the same here',()=>{
  assert.equal(phrase('!join').kind,'join');assert.equal(phrase('!join fight').kind,'join');assert.equal(phrase('!leave').kind,'leave');assert.equal(phrase('!leave fight').kind,'leave')
  assert.deepEqual(phrase('!move north rise boost guard zed beam'),{kind:'move',knock:true,turn:{move:[0,1,-1],way:[0,0],boost:true,guard:true,stroke:'zed',power:'beam'}})
  for(const [w,m] of Object.entries({west:[-1,0,0],east:[1,0,0],fall:[0,-1,0],rise:[0,1,0],north:[0,0,-1],south:[0,0,1]}))assert.deepEqual(move('!move '+w).move,m)
  for(const w of strokes)assert.equal(move('!move '+w).stroke,w);for(const w of powers)assert.equal(move('!move '+w).power,w)
})
test('a word that is not known, said twice or fighting another is refused by name',()=>{
  const bad={'!move':'?','!move dance':'dance','!move beam beam':'beam','!move beam well':'well','!move up down':'down','!move north south':'south','!move north north':'north','!move boost':'boost','!move west boost fast':'fast','!move beam <script>':'script','!move xxxxxxxxxxxxxxxxxx':'?','!move chase away':'away'}
  for(const [t,word] of Object.entries(bad))assert.deepEqual(phrase(t),{kind:'invalid',word},t)
})
test('people say it their own way',()=>{
  const same={'!move laser':'!move beam','!beam':'!move beam','!BEAM!!!':'!move beam','!shoot the laser please':'!move beam','!throw':'!move hurl','!teleport':'!move step','!block':'!move guard','!fly up fast':'!move rise boost','!fly down':'!move fall','!slam':'!move down','!strike up':'!move up','!punch':'!move tap','!spin':'!move circle','!combo':'!move triangle','!strike':'!move tap','  !beam \n':'!move beam','!move 🔥 beam':'!move beam','!climb and beam':'!move rise beam'}
  for(const [a,b] of Object.entries(same))assert.deepEqual(move(a),move(b),a)
  assert.deepEqual(move('!chase').way,[1,0]);assert.deepEqual(move('!move away boost').way,[-1,0]);assert.deepEqual(move('!fly left').way,[0,-1]);assert.deepEqual(move('!fly right fast').way,[0,1])
})
test('ordinary talk and other people\'s commands are left alone',()=>{
  for(const t of ['beam','I love the beam','hello !beam','!discord','!uptime','!so someone','!8ball','!','!!','?','!join?','!beam how do I do that?','!leave me alone','!join my discord','!joined','!','',' '.repeat(50),'!'+'beam '.repeat(100),null,undefined,7,{},[],'!__proto__','!constructor','!toString'])assert.equal(phrase(t),null,String(t))
})
test('a box that carries nothing but orders needs no mark',()=>{
  assert.equal(phrase('beam',{bare:true}).turn.power,'beam');assert.equal(phrase('join',{bare:true}).kind,'join');assert.equal(phrase('!beam',{bare:true}).turn.power,'beam');assert.deepEqual(phrase('dance',{bare:true}),{kind:'invalid',word:'dance'});assert.equal(phrase('what is this?',{bare:true}),null)
})
test('words that stream chats use for other things wake nobody',()=>{for(const t of ['!back','!hit','!up','!fast','!right'])assert.ok(!phrase(t).knock,t);for(const t of ['!beam','!move up','!well','!hurl','!step'])assert.equal(phrase(t).knock,true,t)})

test('a line that defends never fires or strikes: what you block is coming at you',()=>{
  const guard=move('!move guard');for(const t of ['!block the laser','!block laser','!shield from the blast','!guard against the beam','!block the punch','!block that attack','!block the throw','!guard up','!block his kick','!laser block','!beam shield','!block it'])assert.deepEqual(move(t),guard,t)
  assert.equal(phrase('!block the laser').knock,false,'and it wakes nobody')
  assert.deepEqual(move('!block then beam'),move('!move guard beam'));assert.deepEqual(move('!shoot and block'),move('!move beam guard'),'two orders are still two orders');assert.deepEqual(move('!block and fly up'),move('!move guard rise'))
  assert.deepEqual(move('!block left'),guard);assert.deepEqual(move('!block back'),move('!move back guard'),'you can guard and give ground')
  const {a,e}=room();e.hear('ann','!join');e.step();assert.equal(e.hear('ann','!block the laser').ok,true);e.step();assert.equal(a.seen.at(-1)[5].guard,true);assert.equal(a.seen.at(-1)[5].power??null,null);assert.ok(!a.s.events.some(x=>x.type==='beam'))
})
test('a step with a direction is feet: it costs nothing and never lands beside the rival',()=>{
  for(const [t,way] of Object.entries({'!step back':[-1,0],'!step away':[-1,0],'!take a step back':[-1,0],'!step closer':[1,0],'!step forward':[1,0],'!step left':[0,-1],'!step to the right':[0,1],'!teleport away':[-1,0],'!warp back':[-1,0],'!blink away fast':[-1,0],'!move step back':[-1,0]})){const m=move(t);assert.equal(m?.power,null,t);assert.deepEqual(m.way,way,t);assert.equal(m.stroke,null,t)}
  assert.deepEqual(move('!step up').move,[0,1,0]);assert.deepEqual(move('!step west').move,[-1,0,0]);assert.equal(move('!step').power,'step');assert.equal(move('!teleport').power,'step');assert.equal(move('!step then beam')?.power??null,null,'two powers in one line are refused')
  assert.deepEqual(move('!step back and shoot'),{...move('!step back'),power:'beam'});assert.equal(phrase('!step back').knock,false)
  const {a,e}=room();a.s.f.forEach((f,i)=>{f.x=i===5?[0,70,0]:i===6?[0,70,-30]:[900+i,70,0]});e.hear('ann','!join');run(e,30);a.s.f[5].x=[0,70,0];e.hear('ann','!step back');e.step();const u=a.seen.at(-1)[5];assert.equal(u.power??null,null);assert.ok(u.move[2]>.9,'away from the rival')
})

// ------------------------------------------------------------------- the door
test('the door starts shut, and shut means nobody comes in by any way',()=>{
  const {d,e}=room(8,null);no(e.hear('ann','!join'),'shut');no(e.hear('ann','!beam'),'shut');no(e.hear('ann',bot()),'shut');assert.equal(e.hear('ann','hello'),null);assert.deepEqual(d.seats().filter(s=>s.held),[]);assert.throws(()=>e.open('wide'))
})
test('one typed word, and a body wakes and does it in the same breath',()=>{
  const {a,e}=room();const r=e.hear('ann','!beam');assert.equal(r.ok,true);assert.equal(r.seat,'guest-1');assert.equal(r.woke,true);e.step();assert.equal(a.seen[0][5].power,'beam');assert.equal(a.s.events[0].type,'beam')
})
test('join alone wakes a body that rises',()=>{const {a,e}=room();assert.equal(e.hear('ann','!join').seat,'guest-1');e.step();assert.deepEqual(a.seen[0][5].move,[0,1,0]);assert.equal(e.hear('ann','!join').woke,undefined,'joining twice is one body')})
test('a bot asks with the same line it plays with, and may say tick 0 until it has been told the time',()=>{
  const {a,e}=room();run(e,500);const r=e.hear('bot',bot({move:[1,0,0]}));assert.deepEqual(r,{ok:true,seat:'guest-1',tick:500,woke:true});e.step();assert.deepEqual(a.seen.at(-1)[5].move,[0,1,0],'tick 0 only knocks');assert.equal(e.hear('bot',bot({tick:501,power:'beam'})).ok,true);const q=e.hear('quick',bot({tick:500,move:[1,0,0]}));assert.equal(q.woke,true);e.step();assert.deepEqual(a.seen.at(-1)[6].move,[1,0,0],'a line that knows the time is played too');no(e.hear('bot',bot({tick:501})),'again')
  no(e.hear('old',bot({tick:100})),'late');no(e.hear('new',bot({tick:900})),'early');no(e.hear('new',bot({seat:'hero'})),'seat');no(e.hear('new',bot({seat:'guest-1'})),'seat');no(e.hear('new','{"seat":'),'json')
})
test('chase goes to the nearest body, away goes the other way, and left is left of that',()=>{
  const {a,e}=room();e.hear('ann','!join');run(e,40);const w=t=>{e.hear('ann',t);e.step();return a.seen.at(-1)[5].move.map(v=>Math.round(v*10)/10+0)}
  a.s.f.forEach((f,i)=>{f.x=i===5?[0,70,0]:i===6?[0,70,-30]:[900+i,70,0]});run(e,30);assert.deepEqual(w('!chase').filter((_,k)=>k!==1),[0,-1]);assert.deepEqual(w('!move away').filter((_,k)=>k!==1),[0,1]);assert.deepEqual(w('!fly left'),[-1,0,0]);assert.deepEqual(w('!fly right'),[1,0,0])
})
test('between typed lines the body keeps its own mind; a bot\'s body waits for its bot',()=>{const {a,e}=room();e.hear('ann','!beam');e.hear('bot',bot({guard:true}));run(e,HOLD+5);assert.equal(a.seen.at(-1)[5],null);assert.deepEqual(a.seen.at(-1)[6],still)})
test('leave gives the body back, and only your own',()=>{const {d,e}=room();e.hear('ann','!join');e.hear('bob','!join');assert.deepEqual(e.hear('ann','!leave'),{ok:true,left:'guest-1',tick:0});assert.deepEqual(d.seats().filter(s=>s.held).map(s=>s.seat),['guest-2']);no(e.hear('ann','!leave'),'none')})
test('words that wake nobody still work for someone who is in',()=>{const {a,e}=room();assert.equal(e.hear('ann','!back'),null);e.hear('ann','!join');e.step();assert.equal(e.hear('ann','!hit').ok,true);e.step();assert.ok(a.seen.at(-1)[5].stroke)})
test('a wrong word is answered by name, and wakes nobody',()=>{const {d,e}=room();const r=no(e.hear('ann','!move dance'),'word');assert.equal(r.word,'dance');assert.equal(d.seats().some(s=>s.held),false)})

test('two ways at once are one push, no stronger than one',()=>{const {a,e}=room();e.hear('ann','!move north east boost');e.step();assert.ok(Math.abs(Math.hypot(...a.seen[0][5].move)-1)<1e-9)})
test('a command that only looks like ours is met with silence from someone who is not in, and by name from someone who is',()=>{const {e}=room();assert.equal(e.hear('ann','!laser pointers'),null);e.hear('ann','!join');no(e.hear('ann','!laser pointers'),'word')})
test('forward is a real direction even with a body on top of yours, nobody in sight, or nobody at all',()=>{
  const b=(seat,...position)=>({seat,position}),you={seat:'guest-1',position:[0,70,0]};assert.deepEqual(aim({you,bodies:[b('guest-1',0,70,0),b('hero',0,70,0),b('wizard',0,70,50)]}),[0,0,1])
  assert.deepEqual(aim({you:{...you,position:[70,70,0]},bodies:[]}),[-1,0,0]);assert.deepEqual(aim({you,bodies:[]}),[0,0,0]);assert.deepEqual(aim({you:null}),[0,0,-1]);assert.deepEqual(beside([0,1,0]),[1,0,0])
})

// ------------------------------------------------------- the host's own hand
test('when the host wants to be asked, nobody wakes until the host says so, and an earlier move does not ride in',()=>{
  const {a,d,e}=room(8,'ask');const r=e.hear('ann','!beam');assert.deepEqual(r,{ok:true,waiting:1,ticket:1,tick:0});assert.equal(e.hear('ann',bot()).ticket,1,'asking again is the same ticket');assert.equal(d.seats().some(s=>s.held),false)
  assert.deepEqual(e.waiting(),[{ticket:1,by:'chat',since:0}]);assert.ok(!JSON.stringify(e.waiting()).includes('ann'));run(e,10);assert.equal(e.approve(1).seat,'guest-1');e.step();assert.equal(a.seen.at(-1)[5].power,null);assert.deepEqual(e.waiting(),[]);no(e.approve(1),'ticket')
})
test('the host may give any seat, a line may not',()=>{const {d,e}=room(8,'ask');e.hear('ann','!join');assert.equal(e.approve(1,'chai').seat,'chai');assert.equal(d.seatOf('ann'),'chai');e.hear('bob','!join');no(e.approve(2,'chai'),'taken');assert.equal(e.waiting().length,1,'a refused seat keeps the place');assert.equal(e.approve(2,'ra').seat,'ra')})
test('a dismissed asker cannot knock again at once',()=>{const {e}=room(8,'ask');e.hear('ann','!join');assert.equal(e.dismiss(1),true);assert.equal(e.dismiss(1),false);no(e.hear('ann','!join'),'dismissed');run(e,WAIT+1);assert.equal(e.hear('ann','!join').ticket,2)})
test('the host can send anyone home, and they stay home until the door is opened again',()=>{const {d,e}=room();e.hear('ann','!join');assert.equal(e.remove('guest-1'),true);assert.equal(d.seatOf('ann'),null);run(e,WAIT*2);no(e.hear('ann','!join'),'dismissed');assert.equal(e.remove('guest-1'),false);e.shut();e.open('all');assert.equal(e.hear('ann','!join').ok,true)})
test('an ask runs out, and leaving takes it back',()=>{const {e}=room(8,'ask');e.hear('ann','!join');e.hear('bob','!join');assert.deepEqual(e.hear('bob','!leave'),{ok:true,left:null,tick:0});assert.equal(e.waiting().length,1);run(e,WAIT+1);assert.equal(e.waiting().length,0);no(e.approve(1),'ticket')})
test('shutting the door sends the waiting away and lets those inside finish; clear sends everyone the door let in home',()=>{
  const {d,e}=room(7);d.sit('hal','hero');for(const w of ['a','b','c'])e.hear(w,'!join');assert.equal(e.waiting().length,1);e.shut();assert.equal(e.waiting().length,0);no(e.hear('c','!join'),'shut');assert.equal(e.hear('a','!beam').ok,true);e.clear();assert.deepEqual(d.seats().filter(s=>s.held).map(s=>s.seat),['hero'])
})
test('when every body is taken people wait in line, and the first in line wakes when one is free',()=>{
  const {d,e}=room(7);for(const w of ['a','b'])e.hear(w,'!join');assert.deepEqual(e.hear('c','!join'),{ok:true,waiting:1,ticket:1,tick:0});assert.equal(e.hear('d',bot()).waiting,2);e.step();e.hear('a','!leave');e.step();assert.equal(d.seatOf('c'),'guest-1');assert.equal(e.waiting().length,1);assert.equal(e.hear('d','!join').waiting,1)
})
test('nobody who comes later goes ahead of the line',()=>{const {d,e}=room(6);e.hear('a','!join');e.hear('b','!join');e.hear('a','!leave');assert.equal(e.hear('c','!join').waiting,2);e.step();assert.equal(d.seatOf('b'),'guest-1')})
test('asking again keeps a place warm',()=>{const {e}=room(8,'ask');e.hear('ann','!join');run(e,WAIT-10);e.hear('ann','!join');run(e,100);assert.equal(e.waiting().length,1);e.clear();assert.equal(e.waiting().length,0)})
test('someone sent home does not get back in because the host changed how the door opens',()=>{const {e}=room();e.hear('ann','!join');e.remove('guest-1');e.open('ask');no(e.hear('ann','!join'),'dismissed')})
test('the line of people waiting is bounded',()=>{const {e}=room(5);let full=0;for(let i=0;i<QUEUE+50;i++){if(i%50===0)e.step();if(e.hear('p'+i,'!join')?.no==='full')full++}assert.equal(e.waiting().length,QUEUE);assert.equal(full,50)})
test('the news says who woke and who left, in order, once, and never grows without end',()=>{
  const {e}=room();e.hear('ann','!join');e.hear('bot',bot());e.step();e.hear('ann','!leave');assert.deepEqual(e.news().map(n=>[n.type,n.who,n.seat,n.by]),[['woke','ann','guest-1','chat'],['woke','bot','guest-2','bot'],['left','ann','guest-1','chat']]);assert.deepEqual(e.news(),[])
  run(e,IDLE+2);assert.deepEqual(e.news().map(n=>[n.type,n.who]),[['left','bot']]);for(let i=0;i<600;i++){e.hear('ann','!join');e.hear('ann','!leave');run(e,2)}assert.ok(e.news().length<=256)
})
test('a flood of any kind is told once and then not heard, and talk never counts',()=>{
  const {e}=room();for(let i=0;i<500;i++)assert.equal(e.hear('ann','nice fight'),null);assert.equal(e.hear('ann','!join').ok,true);const out=Array.from({length:300},()=>e.hear('ann','!move dance'));assert.equal(out.filter(a=>a?.no==='flood').length,1);assert.ok(out.filter(Boolean).length<=BURST+1)
})
test('nothing thrown at the door makes it throw, seats a named body or lets one person hold two',()=>{
  const {d,e}=room(9),r=dice(11),bits=['!','join','leave','move','beam',' ','up','{','}','"seat"',':','"guest"','"hero"','"tick"','0',',','\u202e','__proto__','?','boost','chase','\n']
  for(let n=0;n<30000;n++){let t=r()<.3?'!':r()<.3?bot({tick:Math.floor(r()*5)*d.tick}):'';for(let k=r()*8;k>0;k--)t+=bits[Math.floor(r()*bits.length)]+(r()<.5?' ':'');e.hear('w'+Math.floor(r()*30),t);if(r()<.3)e.step()}
  for(const x of [null,undefined,7,{},[],Symbol('x'),()=>{}]){assert.doesNotThrow(()=>e.hear('z',x));assert.doesNotThrow(()=>e.hear(x,'!join'))}
  const held=d.seats().filter(s=>s.held).map(s=>s.seat);assert.ok(held.every(s=>s.startsWith('guest')));assert.ok(held.length<=4)
})
test('in the arena as it stands, the body that woke has visibly moved well inside a second',()=>{
  const a=arena({seed:4,minds:[false,true]}),d=makeDesk(a,{order:['guest-1','wizard']}),e=makeEntry(d);e.open('all');run(e,200);const y=a.s.f[0].x[1];assert.equal(e.hear('ann','!join').woke,true);let n=0;while(Math.abs(a.s.f[0].x[1]-y)<2){e.step();assert.ok(++n<120)}
})

// ------------------------------------------------------------------- codes
const bytes=(seed=1,n=10)=>{const r=dice(seed);return Uint8Array.from({length:n},()=>Math.floor(r()*256))} // a test may roll dice; a host must not
test('a scanned code wakes a body that is theirs',()=>{const {d,e}=room();const c=e.mint(bytes());assert.match(c,/^[A-HJ-NP-Z2-9]{10}$/);assert.deepEqual(e.scan('phone',c),{ok:true,seat:'guest-1',tick:0,woke:true});assert.equal(e.hear('phone',bot({tick:0,move:[1,0,0]})).ok,true);assert.equal(d.seatOf('phone'),'guest-1');assert.equal(e.news()[0].by,'code')})
test('a code typed by hand works in small letters and with gaps',()=>{const {e}=room();const c=e.mint(bytes());assert.equal(e.scan('phone',' '+c.slice(0,5).toLowerCase()+'-'+c.slice(5)+' ').ok,true)})
test('a code is used as many times as it says; scanning again from the same phone costs nothing',()=>{const {e}=room(9);const c=e.mint(bytes(),{uses:2});assert.equal(e.scan('a',c).ok,true);assert.equal(e.scan('a',c).ok,true);assert.equal(e.scan('b',c).ok,true);no(e.scan('c',c),'code')})
test('a wrong, old, used or taken back code all get the same answer',()=>{
  const {e}=room(9),c=e.mint(bytes(1)),t=e.mint(bytes(2)),said=[e.scan('a','AAAAAAAAAA')];assert.equal(e.burn(t),true);assert.equal(e.burn(t),false);said.push(e.scan('b',t));e.scan('x',c);said.push(e.scan('c',c));const l=e.mint(bytes(3));run(e,LIFE+1);said.push(e.scan('d',l))
  for(const a of said){no(a,'code');assert.deepEqual({...a,tick:0},{...said[0],tick:0})}for(const x of [null,undefined,7,{},'','A'.repeat(1e6),'__proto__'])no(e.scan('z'+typeof x+String(x).length,x),'code')
})
test('a code opens nothing while the door is shut, and shutting it ends every code',()=>{const {e}=room();const c=e.mint(bytes());e.shut();no(e.scan('a',c),'shut');e.open('all');no(e.scan('a',c),'code')})
test('a code from the host is the host\'s yes, and may name a seat',()=>{const {d,e}=room(8,'ask');assert.equal(e.scan('a',e.mint(bytes(1))).woke,true);const c=e.mint(bytes(2),{seat:'mei'});assert.equal(e.scan('b',c).seat,'mei');const t=e.mint(bytes(3),{seat:'mei'});no(e.scan('c',t),'taken');e.remove('mei');assert.equal(e.scan('c',t).seat,'mei','a code that could not be used is not used up');no(e.scan('b',e.mint(bytes(4))),'dismissed')})
test('a code scanned when every body is taken holds a place that needs no second yes',()=>{const {d,e}=room(6,'ask');const c=e.mint(bytes(1),{uses:3});e.scan('a',c);const r=e.scan('b',c);assert.equal(r.waiting,1);e.step();assert.equal(d.seatOf('b'),null);e.hear('a','{"seat":"guest","tick":1}');e.remove('guest-1');e.step();assert.equal(d.seatOf('b'),'guest-1');e.hear('chat','!join');run(e,3);assert.equal(d.seatOf('chat'),null)})
test('people with a code keep their own order, and a code turns an ask into a yes',()=>{
  const {d,e}=room(6,'ask'),c=e.mint(bytes(1),{uses:9});for(const w of ['a','b'])e.scan(w,c);e.hear('a','!leave');assert.equal(e.scan('c',c).waiting,2);e.step();assert.equal(d.seatOf('b'),'guest-1')
  e.hear('z','!join');e.hear('b','!leave');e.scan('z',c);e.step();assert.equal(d.seatOf('c'),'guest-1');e.hear('c','!leave');e.step();assert.equal(d.seatOf('z'),'guest-1')
})
test('scan your own code and your body comes with you to the phone',()=>{
  const {a,d,e}=room();e.hear('laptop',bot({power:'beam'}));run(e,3);const c=e.mint(bytes(),{hand:'laptop'}),r=e.scan('phone',c);assert.deepEqual(r,{ok:true,seat:'guest-1',tick:3,moved:true});assert.equal(d.seatOf('laptop'),null);assert.equal(d.seatOf('phone'),'guest-1');assert.deepEqual(e.news().map(n=>n.type),['woke','moved'])
  no(e.scan('third',c),'code');e.step();assert.deepEqual(e.news(),[],'nobody left');e.hear('laptop',bot());no(e.scan('third',c),'code');e.hear('laptop','!leave');e.news();e.hear('phone',"!leave");const gone=e.mint(bytes(5),{hand:'phone'});no(e.scan('x',gone),'code');e.hear('p','!join');e.hear('q','!join');no(e.scan('q',e.mint(bytes(6),{hand:'p'})),'taken');assert.equal(d.seatOf('p'),'guest-1')
})
test('a host that forgot its dice, or asks for nonsense, is stopped at once',()=>{const {e}=room();for(const b of [undefined,[],new Uint8Array(10),bytes(1,9),'0123456789',Array(10).fill(300)])assert.throws(()=>e.mint(b));assert.throws(()=>e.mint(bytes(),{seat:'king'}));assert.throws(()=>e.mint(bytes(),{uses:0}));assert.throws(()=>e.mint(bytes(),{uses:1e9}));assert.throws(()=>e.mint(bytes(),{life:Infinity}));for(let i=0;i<64;i++)e.mint(bytes(i+1));assert.throws(()=>e.mint(bytes(99)));run(e,LIFE+1);assert.ok(e.mint(bytes(99)))})
test('guessing codes is hopeless: the wire goes quiet long before the numbers run out',()=>{const {e}=room();e.mint(bytes());let heard=0;for(let t=0;t<200;t++){for(let i=0;i<100;i++)if(e.scan('thief',i.toString(32).toUpperCase().padStart(10,'A')))heard++;e.step()}assert.ok(heard<300,heard+' guesses answered in 200 ticks');assert.ok(32**10>1e15)})
test('the code rides after the # so no server on the way is told it',()=>{
  const u=link('https://example.org/fight','ABCDEFGH23');assert.equal(u,'https://example.org/fight#ABCDEFGH23');assert.equal(new URL(u).pathname,'/fight');assert.equal(codeOf(u),'ABCDEFGH23');assert.equal(codeOf('#abcde-fgh23'),'ABCDEFGH23');for(const x of ['https://example.org/',null,'#short','#'+'A'.repeat(99),'#ABCDEFGH0O','ABCDEFGH23'])assert.equal(codeOf(x),null)
  for(const b of ['javascript:alert(1)','ftp://a.b/','https://a.b/#x','nope','https://a.b/ x'])assert.throws(()=>link(b,'ABCDEFGH23'));assert.throws(()=>link('https://a.b/','nope'));assert.equal(link('http://localhost:8080/','ABCDEFGH23').length,33)
})

// ------------------------------------------------- the picture of a code
// A reader written from the standard's own tables, sharing nothing with the writer: it unmasks, checks every error-correcting sum, and reads the text back.
function decode(q){
  const n=q.size,v=(n-17)/4,bit=(x,y)=>q.at(x,y)?1:0,finder=(X,Y)=>{for(let y=0;y<7;y++)for(let x=0;x<7;x++){const r=Math.max(Math.abs(x-3),Math.abs(y-3));if(bit(X+x,Y+y)!==(r===2?0:1))return false}return true}
  assert.ok(finder(0,0)&&finder(n-7,0)&&finder(0,n-7),'three corner eyes');for(let i=8;i<n-8;i++)assert.ok(bit(i,6)===(i+1)%2&&bit(6,i)===(i+1)%2,'the ruler');assert.equal(bit(8,n-8),1)
  const M=['101010000010010','101000100100101','101111001111100','101101101001011','100010111111001','100000011001110','100111110010111','100101010100000']
  const one=[0,1,2,3,4,5,7].map(x=>bit(x,8)).concat([8,7,5,4,3,2,1,0].map(y=>bit(8,y))).join(''),two=[...Array(7).keys()].map(i=>bit(8,n-1-i)).concat([...Array(8).keys()].map(i=>bit(n-8+i,8))).join('');assert.equal(one,two);const mask=M.indexOf(one);assert.ok(mask>=0,'level M')
  const flip=[(i,j)=>(i+j)%2===0,i=>i%2===0,(i,j)=>j%3===0,(i,j)=>(i+j)%3===0,(i,j)=>((i>>1)+Math.floor(j/3))%2===0,(i,j)=>i*j%2+i*j%3===0,(i,j)=>(i*j%2+i*j%3)%2===0,(i,j)=>((i+j)%2+i*j%3)%2===0][mask]
  const fixed=(x,y)=>x===6||y===6||x<9&&y<9||x>=n-8&&y<9||x<9&&y>=n-8||v>1&&Math.abs(x-(n-7))<3&&Math.abs(y-(n-7))<3
  const raw=[];let up=true;for(let c=n-1;c>0;c-=2){if(c===6)c--;for(let k=0;k<n;k++){const y=up?n-1-k:k;for(const x of [c,c-1])if(!fixed(x,y))raw.push(bit(x,y)^(flip(y,x)?1:0))}up=!up}
  const [blocks,total,data]=[[1,26,16],[1,44,28],[1,70,44],[2,50,32],[2,67,43],[4,43,27]][v-1],ec=total-data,w=[];for(let i=0;i+8<=raw.length;i+=8)w.push(parseInt(raw.slice(i,i+8).join(''),2))
  const B=Array.from({length:blocks},(_,b)=>Array.from({length:total},(_,i)=>w[i*blocks+b])),mul=(a,b)=>{let r=0;while(b){if(b&1)r^=a;a<<=1;if(a&256)a^=0x11d;b>>=1}return r}
  for(const b of B){let a=1;for(let e=0;e<ec;e++){assert.equal(b.reduce((s,c)=>mul(s,a)^c,0),0,'error sum '+e);a=mul(a,2)}}
  const all=B.flatMap(b=>b.slice(0,data)).map(c=>c.toString(2).padStart(8,'0')).join('');assert.equal(all.slice(0,4),'0100');const len=parseInt(all.slice(4,12),2);return {text:Array.from({length:len},(_,i)=>String.fromCharCode(parseInt(all.slice(12+i*8,20+i*8),2))).join(''),mask,v}
}
test('the picture of a code reads back, letter for letter, at every size and mask',()=>{
  const masks=new Set,sizes=new Set,r=dice(8);for(let n=1;n<=106;n++){const text=Array.from({length:n},()=>String.fromCharCode(33+Math.floor(r()*94))).join('');const d=decode(qr(text));assert.equal(d.text,text);masks.add(d.mask);sizes.add(d.v)}
  assert.deepEqual([...sizes].sort(),[1,2,3,4,5,6]);assert.ok(masks.size>=6,'the mask is chosen, not fixed: '+[...masks]);assert.equal(decode(qr(link('https://example.org/fight','ABCDEFGH23'))).v,3)
})
test('what a picture cannot hold is refused',()=>{for(const x of ['','x'.repeat(107),'é',null,7])assert.throws(()=>qr(x))})
test('the picture is drawn with a quiet edge, one square for each dark cell',()=>{const q=qr('HELLO'),p=qrPath(q);assert.equal(p.side,q.size+8);assert.match(p.d,/^(M\d+ \d+h\d+v1h-\d+z)+$/);let dark=0;for(let y=0;y<q.size;y++)for(let x=0;x<q.size;x++)dark+=q.at(x,y)?1:0;assert.equal([...p.d.matchAll(/h(\d+)v/g)].reduce((s,m)=>s+ +m[1],0),dark);assert.ok(p.d.startsWith('M4 4h7v1'));assert.equal(q.at(-1,0),false);assert.equal(q.at(0,99),false)})

// ------------------------------------------------------------- controllers
const pad=(axes=[0,0,0,0],on=[],o={})=>({connected:true,mapping:'standard',index:0,axes,buttons:Array.from({length:17},(_,i)=>({pressed:on.includes(i),value:on.includes(i)?1:0})),...o})
const small=(axes,on=[],n=2)=>pad(axes,on,{mapping:'',buttons:Array.from({length:n},(_,i)=>({pressed:on.includes(i)}))})
test('a finger\'s path becomes the nearest stroke word',()=>{assert.equal(swipe([[0,0,0],[1,0,.1]]),'right');assert.equal(swipe([[0,0,0],[0,1,.1]]),'up');assert.equal(swipe([[0,0,0]]),'tap');assert.equal(swipe([[0,0,0],[1,0,.1],[1,1,.2],[0,1,.3],[0,0,.4]]),'triangle','the line has no word for a square');assert.equal(swipe(Array.from({length:25},(_,i)=>[Math.cos(i/12*Math.PI),Math.sin(i/12*Math.PI),i/60])),'circle');for(const x of [null,[],'x',[[NaN,0,0],[1,0,1]],{}])assert.equal(swipe(x),null)})
test('stick, height and side become one push in the world',()=>{
  const f=[0,0,-1];assert.deepEqual(turnOf({y:1},f).move,[0,0,-1]);assert.deepEqual(turnOf({x:1},f).move,[1,0,0]);assert.deepEqual(turnOf({rise:-1},f).move,[0,-1,0]);assert.ok(Math.hypot(...turnOf({x:1,y:1,rise:1},[1,0,0]).move)<=1+1e-9);assert.deepEqual(turnOf({y:.5},f).move,[0,0,-.5])
  assert.deepEqual(turnOf({x:NaN,y:Infinity,rise:'1',boost:1,guard:'yes',stroke:'square',power:'nuke'},f),{move:[0,0,0],boost:false,guard:false,stroke:null,power:null});assert.deepEqual(turnOf(null,f).move,[0,0,0]);assert.deepEqual(turnOf({y:1},[NaN,0,0]).move,[0,0,-1])
})
test('any button on a controller wakes a body, and that press is not also a move',()=>{
  const {a,d,e}=room();e.pads([pad(),pad([0,0,0,0],[],{index:1})]);assert.equal(d.seats().some(s=>s.held),false,'a pad lying on the table wakes nobody');e.pads([pad([0,0,0,0],[5])]);assert.equal(d.seatOf('pad 0'),'guest-1');e.step();assert.equal(a.seen.at(-1)[5].power,null);e.pads([pad([0,0,0,0],[5])]);e.step();assert.equal(a.seen.at(-1)[5].power,null,'still the same press')
  e.pads([pad()]);e.step();e.pads([pad([0,0,0,0],[5])]);e.step();assert.equal(a.seen.at(-1)[5].power,'beam')
})
test('two controllers are two people',()=>{const {d,e}=room();e.pads([pad([0,0,0,0],[0]),null,pad([0,0,0,0],[0],{index:2})]);assert.equal(d.seatOf('pad 0'),'guest-1');assert.equal(d.seatOf('pad 2'),'guest-2')})
test('a controller already in the hero\'s hands is left alone',()=>{const {d,e}=room();e.pads([pad([0,0,0,0],[0]),pad([0,0,0,0],[0],{index:1})],{skip:[0]});assert.equal(d.seatOf('pad 0'),null);assert.equal(d.seatOf('pad 1'),'guest-1')})
const seated=(p=pad)=>{const r=room();r.e.pads([p([0,0,0,0],[0])]);r.e.step();r.e.pads([p([0,0,0,0])]);r.e.step();return {...r,go(x,o){r.e.pads([x],o);r.e.step();return r.a.seen.at(-1)[5]}}}
test('the stick flies where the camera looks, and letting go stops',()=>{const {go}=seated();assert.deepEqual(go(pad([0,-1,0,0]),{forward:[1,0,0]}).move,[1,0,0]);assert.deepEqual(go(pad([1,0,0,0]),{forward:[1,0,0]}).move,[0,0,1]);assert.deepEqual(go(pad()),{...still,move:[0,0,0]})})
test('the square is a stroke, looking never is, the d-pad flies too, and a held cross rises',()=>{const {go}=seated();assert.equal(go(pad([0,0,0,-1])).stroke,null);assert.ok(go(pad([0,0,0,-1],[2])).stroke);assert.deepEqual(go(pad([0,0,0,0],[12]),{forward:[0,0,-1]}).move,[0,0,-1]);assert.deepEqual(go(pad([0,0,0,0],[0])).move,[0,1,0])})
test('a press between two steps is kept until the desk can take it',()=>{const {a,e}=seated();e.pads([pad([0,1,0,0])]);e.pads([pad([0,0,0,0],[5])]);e.pads([pad()]);e.step();e.pads([pad()]);e.step();assert.equal(a.seen.at(-1)[5].power,'beam')})
test('a strike between two steps is kept too, and played once',()=>{const {a,e}=seated();e.pads([pad([0,1,0,0])]);e.pads([pad([0,1,0,0],[2])]);let n=0;for(let i=0;i<60;i++){e.step();n+=a.s.events.filter(x=>x.type==='swing').length;e.pads([pad([0,1,0,0])])}assert.equal(n,1)})
test('the only stick says which way the only button strikes, once a press, and the d-pad is a stick',()=>{
  const {a,d,go}=seated((x,on)=>small([0,0],on,10)),hit=(x,y)=>{const u=go(small([x,y],[0],10));go(small([0,0],[],10));return u.stroke&&swipe(u.stroke)};assert.deepEqual([hit(1,0),hit(-1,0),hit(0,-1),hit(0,1),hit(0,0)],['right','left','up','down','tap'])
  let n=0;for(let i=0;i<200;i++){go(small([0,0],[0],10));n+=a.s.events.filter(x=>x.type==='swing').length}assert.equal(n,1,'holding the button is one strike');go(small([0,0],[9],10));assert.equal(d.seatOf('pad 0'),null)
  const s=seated(),f={forward:[0,0,-1]},w=i=>s.go(pad([0,0,0,0],[i]),f).move;assert.deepEqual([w(12),w(13),w(14),w(15)],[[0,0,-1],[0,0,1],[-1,0,0],[1,0,0]]);const t=seated((x,on)=>pad([0,0],on));assert.ok(t.go(pad([0,0],[0])).stroke,'no second stick to flick, so the button strikes')
})
test('one stick and one button are enough to play',()=>{
  const {d,go}=seated((x,on)=>small([0,0],on,1));assert.equal(d.seatOf('pad 0'),'guest-1');assert.deepEqual(go(small([1,0],[],1),{forward:[0,0,-1]}).move,[1,0,0]);assert.deepEqual(go(small([0,-1],[],1)).move,[0,1,0],'up on the only stick is up in the air');const u=go(small([0,0],[0],1));assert.ok(u.stroke);assert.equal(u.stroke.length,1)
  const b=seated((x,on)=>small([0,0],on,6));assert.equal(b.go(small([0,0],[1],6)).guard,true);assert.equal(b.go(small([0,0],[2],6)).power,'beam');b.go(small([0,0],[],6));assert.equal(b.go(small([0,0],[3],6)).power,'step')
})
test('start or select lets go of the body, and a controller of nonsense does nothing',()=>{
  const {d,go,e}=seated();go(pad([0,0,0,0],[9]));assert.equal(d.seatOf('pad 0'),null);go(pad([0,0,0,0],[9]));assert.equal(d.seatOf('pad 0'),null,'the press that left does not come back in');go(pad());go(pad([0,0,0,0],[0]));assert.equal(d.seatOf('pad 0'),'guest-1')
  for(const x of [null,undefined,[],[null],[{}],[{connected:true}],[{connected:true,axes:[NaN,'x'],buttons:[null,{}]}],'pads',7])assert.doesNotThrow(()=>{e.pads(x);e.step()})
})
test('a controller at rest is quiet, so its body goes back in the end',()=>{const {d,e}=seated();for(let i=0;i<IDLE+5;i+=2){e.pads([pad()]);e.step();e.step()}assert.equal(d.seatOf('pad 0'),null)})
test('in ask mode a controller asks like everyone else',()=>{const {d,e}=room(8,'ask');e.pads([pad([0,0,0,0],[0])]);assert.deepEqual(e.waiting().map(w=>w.by),['pad']);e.pads([pad()]);e.step();assert.equal(e.waiting().length,1);e.approve(1);assert.equal(d.seatOf('pad 0'),'guest-1')})
test('forward is towards the nearest standing foe, not a friend and not someone who is out',()=>{
  const b=(seat,side,x,out=false)=>({seat,side,out,position:[x,70,0]}),you={seat:'guest-1',side:0,out:false,position:[0,70,0]}
  assert.deepEqual(aim({you,bodies:[b('hero',0,5),b('mei',1,9,true),b('ra',1,-30)]}),[-1,0,0]);assert.deepEqual(aim({you,bodies:[b('hero',0,5),b('mei',0,-9)]}),[1,0,0],'with no foe left, towards whoever is near')
})
test('when every free body is out, people wait in line and wake as soon as one can stand',()=>{
  const {a,e}=room(6);a.s.f[5].out=true;assert.equal(e.hear('ann','!join').waiting,1);for(let i=0;i<50;i++)e.step();assert.deepEqual(e.news(),[]);a.s.f[5].out=false;e.step();assert.equal(e.news()[0].type,'woke')
})
test('a controller that left mid-push comes back clean, and its new body still rises by itself',()=>{
  const {a,d,e}=room(7),up=pad([0,-1,0,0]),rest=pad([0,0,0,0]),press=i=>pad([0,0,0,0],[i])
  e.pads([press(0)]);e.step();e.pads([rest]);e.step();e.pads([up]);e.step();e.pads([pad([0,-1,0,0],[9])]);e.step();assert.equal(d.seatOf('pad 0'),null)
  e.pads([rest]);e.step();e.pads([press(0)]);e.pads([rest]);e.step();const i=d.seats().find(s=>s.held).i;assert.deepEqual(a.seen.at(-1)[i].move,[0,1,0],'the waking rise')
})

// ------------------------------------------------------- the wire
test('a stream is cut into lines, whole however it arrives, and a line that never ends costs nothing',()=>{
  const c=makeLines();assert.deepEqual(c('{"a":'),[]);assert.deepEqual(c('1}\n!join\r\n\n!m'),['{"a":1}','!join']);assert.deepEqual(c('ove up\n'),['!move up'])
  assert.deepEqual(c('x'.repeat(1e6)),[]);assert.ok(c.held<=LONG+2,'held '+c.held);for(let i=0;i<1000;i++)c('y'.repeat(1000));assert.ok(c.held<=LONG+2)
  const [cut,next]=c('\n!join\n');assert.equal(readLine(cut).no,'long','the long one is refused once, whole');assert.equal(next,'!join')
  for(const x of [null,7,{},undefined])assert.deepEqual(c(x),[]);assert.equal(c('\n'.repeat(1e5)).length,0);assert.equal(c('a\n'.repeat(1e5)).length,BURST,'no more lines at once than a sender may save up');assert.deepEqual(c('!join\n'),['!join'],'the rest of a flood is gone, not kept');for(const x of '!move up')c(x);assert.deepEqual(c('\n'),['!move up'],'a letter at a time')
})

// -------------------------------------------- what the attacker found, each one kept
const press=(...on)=>pad([0,0,0,0],on),charged=n=>{const r=room(n);r.a.s.f.forEach(f=>f.charge=4e7);return r}
const fired=({a,d,e},who,n=20)=>{let k=0;for(let i=0;i<n;i++){e.step();const s=d.seats();k+=a.s.events.filter(x=>x.type==='beam'&&s[x.by].seat===d.seatOf(who)).length}return k}
test('a body carried to a phone belongs to one person: the laptop cannot wake a second, and a removal bars both',()=>{
  const {d,e}=room();e.hear('laptop','!join');run(e,2);e.scan('phone',e.mint(bytes(1),{hand:'laptop'}))
  no(e.hear('laptop',bot({tick:2})),'carried');no(e.hear('laptop','!join'),'carried');no(e.scan('laptop',e.mint(bytes(2))),'carried');assert.equal(d.seats().filter(s=>s.held).length,1)
  e.scan('tablet',e.mint(bytes(3),{hand:'phone'}));no(e.hear('laptop','!join'),'carried');assert.equal(e.scan('laptop',e.mint(bytes(4),{hand:'tablet'})).moved,true,'it may be carried back');no(e.hear('tablet','!join'),'carried')
  assert.equal(e.remove('guest-1'),true);for(const w of ['laptop','phone','tablet'])no(e.hear(w,'!join'),'dismissed')
})
test('when the phone lets go, the laptop may come in again',()=>{const {d,e}=room();e.hear('laptop','!join');e.scan('phone',e.mint(bytes(1),{hand:'laptop'}));e.hear('phone','!leave');assert.equal(e.hear('laptop','!join').woke,true);assert.equal(d.seatOf('laptop'),'guest-1')})
test('a controller is known by its place in the list, never by what it says it is',()=>{
  const {d,e}=room();const as=(index,...on)=>({...press(...on),index});e.pads([as(0,0),as(1)]);assert.equal(d.seatOf('pad 0'),'guest-1');e.pads([as(0),as(1)]);e.pads([as(0),as(0,9)]);assert.equal(d.seatOf('pad 0'),'guest-1','another reading cannot let go for it')
  e.pads([as(0),as(1)]);e.pads([as(0),as(1,0)]);const seat=d.seatOf('pad 1');assert.ok(seat);e.remove(seat);e.pads([as(0),as(1)]);e.pads([as(0),as(99,0)]);assert.equal(d.seats().filter(s=>s.held).length,1,'and a removed one cannot come back under another number')
})
test('a controller of plain data cannot stop the others being read',()=>{
  const {d,e}=room(),bad={toString:1,valueOf:1};for(const x of [{buttons:{length:bad}},{axes:{length:bad},mapping:'standard'},{buttons:{length:1e9}},{buttons:{length:-1}},{buttons:{length:2.5}},{buttons:'xxxx',axes:7}])assert.doesNotThrow(()=>{e.pads([{connected:true,...x},press()]);e.pads([{connected:true,...x},press(0)])})
  assert.equal(d.seatOf('pad 1'),'guest-1');assert.doesNotThrow(()=>{e.pads([null,{...press(),axes:{length:bad}}]);e.pads([null,{...press(),axes:{length:bad}}])},'nor once it is in')
})
test('one noisy stranger cannot stop anyone else being heard',()=>{const {e}=room();let got=0;for(let t=0;t<600;t++){for(let i=0;i<64;i++)e.hear('noisy','{"');if(e.hear('new'+t,'!join'))got++;e.step()}assert.ok(got>=590,`${got} of 600 newcomers answered`)})
test('a shared code is spent by bodies, not by scans: one phone in line cannot burn it',()=>{
  const {d,e}=room(6),c=e.mint(bytes(1),{uses:3});e.hear('a','!join');for(let i=0;i<50;i++)assert.equal(e.scan('greedy',c).waiting,1);assert.equal(e.scan('next',c).waiting,2);assert.equal(e.scan('third',c).waiting,3);no(e.scan('fourth',c),'code')
  e.hear('a','!leave');run(e,1);assert.equal(d.seatOf('greedy'),'guest-1');no(e.scan('fourth',c),'code');assert.equal(e.hear('next','!leave').ok,true);assert.equal(e.scan('fourth',c).waiting,2,'a place given up is a use given back')
})
test('someone already in line who scans keeps a use of that code',()=>{const {e}=room(6),c=e.mint(bytes(1));e.hear('a','!join');e.hear('ann','!join');assert.equal(e.scan('ann',c).waiting,1);no(e.scan('bob',c),'code')})
test('a code for one that meets a full world is still good when a body is free',()=>{
  const {d,e}=room(6),c=e.mint(bytes(1),{life:LIFE});e.hear('a',bot());const keep=t=>e.hear('a',bot({tick:t}));assert.equal(e.scan('phone',c).waiting,1)
  for(let i=0;i<WAIT+50;i++){e.step();if(i%600===0)keep(e.step().s?.tick??0)}
  assert.equal(e.waiting().length,0,'the place ran out');assert.equal(e.scan('phone',c).waiting,1,'but not the code');assert.equal(e.scan('phone',c).waiting,1,'and scanning again keeps the place');no(e.scan('other',c),'code')
  e.hear('a','!leave');run(e,1);assert.equal(d.seatOf('phone'),'guest-1');e.hear('phone','!leave');no(e.scan('phone',c),'code')
})
test('the same line never plays twice, not even by leaving and coming back',()=>{
  const r=charged(8),{e}=r;run(e,300);e.hear('bot',bot());e.step();const line=bot({tick:301,power:'beam'});assert.equal(e.hear('bot',line).ok,true);assert.equal(fired(r,'bot'),1);e.hear('bot','!leave');no(e.hear('bot',line),'again');assert.equal(fired(r,'bot'),0)
  assert.equal(e.hear('bot',bot()).woke,true,'but a bot may knock again');const t=r.d.tick;assert.equal(e.hear('bot',bot({tick:t,power:'beam'})).ok,true);e.hear('bot','!leave');e.hear('bot','!join');no(e.hear('bot',bot({tick:t,power:'beam'})),'again')
})
test('a line that does not know the time knocks and does nothing else, so it can never be played again',()=>{
  const r=charged(8),{e}=r;run(e,300);for(let k=0;k<3;k++){assert.equal(e.hear('bot',bot({power:'beam'})).woke,true);assert.equal(fired(r,'bot'),0);e.hear('bot','!leave')}
})
test('the host can send home anyone, however they came to sit there',()=>{const {d,e}=room();d.sit('hal','hero');assert.equal(e.remove('hero'),true);assert.equal(d.seatOf('hal'),null);no(e.hear('hal','!beam'),'dismissed');e.hear('ann','!join');d.hand('ann','ben');assert.equal(e.remove('guest-1'),true);assert.equal(d.seatOf('ben'),null);assert.equal(e.remove('mei'),false)})
test('the line moves on when the host seats someone who was waiting in it',()=>{const {d,e}=room(6);e.hear('a','!join');e.hear('hal','!join');e.hear('bob','!join');d.sit('hal','hero');e.hear('a','!leave');run(e,1);assert.equal(d.seatOf('bob'),'guest-1');assert.equal(d.seatOf('hal'),'hero');assert.equal(e.waiting().length,0)})
test('talk in any language stays talk, and a brace is not a bot',()=>{
  for(const t of ['!join мой дискорд','!beam を使わないで','!beam？','!beam؟','!join für alle','!join 我的','{laughs} nice','{lol}','{ }?'])assert.equal(room().e.hear('ann',t),null,t)
  assert.equal(phrase('beam を',{bare:true}).kind,'invalid');assert.equal(phrase('!beam 🔥').kind,'move')
  for(const t of ['{"seat"','{}',' { }',"{'seat':'guest'}",'{seat:"guest",tick:0}'])assert.equal(room().e.hear('bot',t)?.ok,false,'a bot that is nearly right is told: '+t)
  const {e}=room();e.hear('ann','!join');e.step();for(let i=0;i<61;i++)e.hear('ann','{lol}');assert.equal(e.hear('ann','!beam').ok,true)
})
test('a body carried over after a quiet minute stays awake',()=>{const {d,e}=room();e.hear('laptop','!join');run(e,IDLE-1);assert.equal(e.scan('phone',e.mint(bytes(1),{hand:'laptop'})).moved,true);run(e,IDLE-1);assert.equal(d.seatOf('phone'),'guest-1');run(e,2);assert.equal(d.seatOf('phone'),null)})
test('dice that would make a poor code or one already open are refused',()=>{const {e}=room();for(const b of [[0,0,0,0,0,0,0,0,0,0,1,2,3],[0,32,64,96,128,160,192,224,0,32]])assert.throws(()=>e.mint(b),TypeError);const c=e.mint(bytes(1),{uses:9});assert.throws(()=>e.mint(bytes(1),{seat:'hero'}),RangeError);assert.equal(e.scan('a',c).seat,'guest-1')})
test('a drawn path of any length is read in a moment, and reads the same thinned',()=>{
  const ringOf=n=>Array.from({length:n},(_,i)=>[Math.cos(i/n*6.283),Math.sin(i/n*6.283),i/n]);assert.equal(swipe(ringOf(200)),'circle');assert.equal(swipe(ringOf(60000)),'circle');assert.equal(swipe([...Array(5001).fill([0,0,0]),[1,0,.1]]),'right')
  const t=performance.now();swipe(Array.from({length:60000},(_,i)=>[i/6e4,i%2,i/1000]));assert.ok(!process.env.SPEED||performance.now()-t<250)
})
test('every way named straight after a step belongs to the step',()=>{
  const turn=t=>phrase(t).turn
  for(const [t,like] of Object.entries({'!step back left':'!step left back','!step forward to the right':'!step right forward','!take a step back left':'!step left back'}))assert.deepEqual(turn(t),turn(like),t)
  const up=turn('!step left up');assert.deepEqual([up.move,up.way,up.stroke],[[0,1,0],[0,-1],null])
  for(const t of ['!step left left','!step left right'])assert.equal(phrase(t).kind,'invalid',t)
  for(const [t,stroke] of Object.entries({'!step left hit right':'right','!step back and left':'left','!step back jab':'tap'}))assert.equal(turn(t).stroke,stroke,t)
})
test('gather goes in every way a line does: a first line that only gathers is acted on, and a second controller holds its trigger down for it',()=>{
  const {a,d,e}=room(6);run(e,5);assert.equal(e.hear('bot',bot({tick:d.tick,gather:true})).woke,true);e.step();assert.equal(a.seen.at(-1)[5].gather,true)
  assert.equal(turnOf({x:0,y:0,gather:true}).gather,true);assert.ok(!('gather' in turnOf({x:0,y:0,gather:1})))
  const q=room(6),pad=(...on)=>[{connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:on.includes(i),value:+on.includes(i)}))}];q.e.pads(pad(0));q.e.step();q.e.pads(pad());run(q.e,40);assert.equal(q.a.seen.at(-1)[5]?.gather,undefined)
  q.e.pads(pad(6));q.e.step();assert.equal(q.a.seen.at(-1)[5].gather,true);q.e.pads(pad());q.e.step();assert.ok(!q.a.seen.at(-1)[5].gather)
})
