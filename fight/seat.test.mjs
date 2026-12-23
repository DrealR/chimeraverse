import test from 'node:test'
import assert from 'node:assert/strict'
import {readLine,native,makeDesk,follow,named,strokes,HOLD,DELAY,LATE,LONG,IDLE,WAKE,BURST} from './seat.mjs'
import {arena,powers,still} from './arena.mjs'
import {read} from './stroke.mjs'
import {dice} from './build.mjs'
const good={seat:'hero',tick:1200,move:[0,1,0],boost:true,guard:false,stroke:'down',power:'beam'}
const line=(o={})=>JSON.stringify({...good,...o})
const no=(text,why,word)=>{const a=readLine(text);assert.equal(a.ok,false,text);assert.equal(a.no,why,text+' → '+a.no);if(word!==undefined)assert.equal(a.word,word);return a}
// A stand-in crowd: many bodies behind the same call, so guests can be tried before the real one lands.
// It keeps only what the desk leans on: tick, phase, f[i], events, minds, step(inputs).
export function crowd(n){
  const f=Array.from({length:n},(_,i)=>({i,x:[i*20,70,0],v:[0,0,0],guard:-1,down:0,charge:4e7})),s={tick:0,phase:'fight',f,events:[],minds:f.map(()=>true)},seen=[]
  return {s,seen,step(inputs){s.events=[];s.tick++;seen.push(inputs)
    f.forEach((b,i)=>{const u=inputs?.[i]??(s.minds[i]?{move:[1,0,0]}:still);if(b.down>0){b.down--;return}
      b.v=u.move.map(v=>v*58);b.x=b.x.map((v,k)=>v+b.v[k]/120);b.guard=u.guard?0:-1
      if(u.power&&b.charge>=14e6){b.charge-=14e6;s.events.push({type:u.power,by:i,tick:s.tick})}
      if(b.busy>0)b.busy--;else if(u.stroke)s.events.push({type:'swing',by:i,tick:s.tick});s.events.push({type:'break',by:i,tick:s.tick})});return s}}
}
const run=(d,n,each)=>{for(let i=0;i<n;i++){each?.(i);d.step()}}
const at=(d,o={})=>JSON.stringify({seat:'guest',tick:d.tick,...o})

// ---------------------------------------------------------------- one line
test('the agreed line reads, and what is missing means nothing',()=>{
  assert.deepEqual(readLine(line()),{ok:true,turn:good})
  assert.deepEqual(readLine('{"seat":"chai","tick":0}'),{ok:true,turn:{seat:'chai',tick:0,move:[0,0,0],boost:false,guard:false,stroke:null,power:null}})
  assert.equal(readLine(line({stroke:null,power:null})).ok,true);assert.equal(readLine(line()+'\n').ok,true,'a pipe leaves its line end on')
})
test('every seat, stroke and power in the agreement is known, and each stroke word draws its own shape',()=>{
  for(const seat of ['hero','wizard','chai','mei','ra','guest','guest-1','guest-40'])assert.equal(readLine(line({seat})).ok,true,seat)
  for(const stroke of ['up','down','left','right','tap','circle','triangle','zed']){assert.equal(readLine(line({stroke})).ok,true);assert.equal(read(native({...good,stroke}).stroke).shape,stroke)}
  assert.equal(strokes.length,8);for(const power of powers)assert.equal(readLine(line({power})).ok,true)
})
test('a direction is shortened to length one, a small push stays small',()=>{
  assert.deepEqual(readLine(line({move:[3,0,4]})).turn.move,[.6,0,.8]);assert.deepEqual(readLine(line({move:[.25,0,0]})).turn.move,[.25,0,0])
  assert.ok(Object.is(readLine('{"seat":"hero","tick":1,"move":[-0,0,-0]}').turn.move[0],0))
})
test('anything unknown is refused and the answer names the word',()=>{
  no(line({power:'nuke'}),'power','nuke');no(line({stroke:'square'}),'stroke','square');no(line({seat:'king'}),'seat','king');no(line({speed:9}),'key','speed')
  no(line({seat:'guest-0'}),'seat');no(line({seat:'guest-007'}),'seat');no(line({seat:'guest-99999'}),'seat');no(line({seat:'Hero'}),'seat')
})
test('hostile words are never echoed back',()=>{
  for(const power of ['<script>','__proto__','x'.repeat(60),'@someone',
    'http://a.b'])assert.equal(no(line({power}),'power').word,'?')
  assert.equal(no('{"__proto__":{"seat":"hero"},"tick":1}','key').word,'?');assert.equal({}.seat,undefined)
})
test('wrong kinds are refused, not bent into shape',()=>{
  for(const tick of ['1200',-1,1.5,null,1e300,true,[1200]])no(line({tick}),'tick');no('{"seat":"hero"}','tick');no('{"tick":4}','seat')
  for(const move of [[0,1],[0,1,0,0],['0',1,0],[null,0,0],{0:1,1:0,2:0,length:3},'up',null,[1e9,0,0],[[1],0,0]])no(line({move}),'move')
  no('{"seat":"hero","tick":1,"move":[1e999,0,0]}','move');for(const k of ['boost','guard'])for(const v of [1,'true',null,[]])no(line({[k]:v}),k)
  for(const v of [0,false,'',['beam'],{}])no(line({power:v}),'power')
})
test('what is not one plain line is refused before anything reads it',()=>{
  for(const x of [undefined,null,7,{},[],good])no(x,'text');no('','json');no('hello','json');no('[]','json');no('null','json');no('{"seat":"hero"','json');no(line()+line(),'json');no(line().replace('}',',}'),'json')
  no(line()+'\n'+line(),'text');no(line().replace('hero','he\u200bro'),'text');no(line().replace('hero','hеro'),'text');no('{"seat":"\\u0068ero","tick":1}','text')
  no(line().padEnd(LONG+1),'long');assert.equal(readLine(line().padEnd(LONG)).ok,true);no('['.repeat(5e6),'long')
})
test('the same key twice is refused, so no two readers can disagree about whose line it is',()=>{
  no('{"seat":"guest","tick":1,"seat":"hero"}','twice');no('{"seat":"guest","tick":1,"tick" :2}','twice');no('{"seat":"guest","tick":1,"power":"beam","power":"beam"}','twice')
})
test('nothing thrown at the reader makes it throw or pass a bad turn',()=>{
  const r=dice(77),bits=['{','}','[',']',',',':','"','seat','tick','move','hero','guest','1','-','.','e','9','null','true','\\','__proto__',' ','\n','\u202e','power','beam']
  for(let n=0;n<40000;n++){let t=n%2?line():'';if(n%2)for(let k=0;k<3;k++){const p=Math.floor(r()*t.length);t=t.slice(0,p)+bits[Math.floor(r()*bits.length)]+t.slice(p+Math.floor(r()*4))}else for(let k=r()*30;k>0;k--)t+=bits[Math.floor(r()*bits.length)]
    const a=readLine(t);if(a.ok){const {turn}=a;assert.ok(Number.isSafeInteger(turn.tick)&&turn.move.every(Number.isFinite)&&Math.hypot(...turn.move)<=1+1e-9&&(turn.stroke===null||strokes.includes(turn.stroke))&&(turn.power===null||powers.includes(turn.power)),t)}else assert.ok(a.no&&a.say&&/^([a-z0-9-]{1,12}|\?)$/.test(a.word??'?'),t)}
})

// ---------------------------------------------------------------- the desk
const desk=(n=8,o)=>{const a=crowd(n);return {a,d:makeDesk(a,o)}}
const said=(a,why)=>{assert.equal(a?.ok,false);assert.equal(a.no,why);assert.ok(a.say);return a}
test('hero, wizard, chai, mei and ra have their own bodies, and everyone after them is a guest',()=>{
  const {d}=desk(8);assert.deepEqual(d.seats().map(s=>s.seat),['hero','wizard','chai','mei','ra','guest-1','guest-2','guest-3']);assert.deepEqual(d.seats()[0],{seat:'hero',i:0,held:false})
  assert.deepEqual(makeDesk(crowd(4),{order:['hero','guest-1']}).seats().map(s=>s.seat),['hero','guest-1','guest-2','guest-3'],'no two bodies share a name')
  assert.throws(()=>makeDesk(crowd(2),{order:['hero','hero']}));assert.throws(()=>makeDesk(crowd(2),{order:['king']}))
})
test('the host seats people; a seat is held by one, and one holds one seat',()=>{
  const {d}=desk(7);assert.deepEqual(d.sit('ann','hero'),{ok:true,seat:'hero',i:0,tick:0});said(d.sit('bob','hero'),'taken');said(d.sit('ann','ra'),'seat');assert.equal(d.sit('ann','hero').ok,true,'asking again for your own seat is fine')
  assert.equal(d.sit('bob').seat,'guest-1');assert.equal(d.sit('cy','guest').seat,'guest-2');said(d.sit('di'),'full');said(d.sit('di','king'),'seat');for(const who of ['',null,7,{},'x'.repeat(200)])said(d.sit(who),'who')
  assert.equal(d.leave('bob'),true);assert.equal(d.leave('bob'),false);assert.equal(d.sit('di').seat,'guest-1');said(makeDesk(crowd(2)).sit('ann','chai'),'absent')
  assert.ok(!JSON.stringify(d.seats()).includes('ann'),'the list of seats never says who')
})
test('a newcomer is never put into a body that is lying down while another stands',()=>{
  const {a,d}=desk(8);a.s.f[5].down=90;assert.equal(d.sit('ann').seat,'guest-2')
})
test('the body rises by itself until its owner speaks, then it is all theirs',()=>{
  const {a,d}=desk(6);d.sit('ann');run(d,5);assert.deepEqual(a.seen.at(-1)[5].move,[0,1,0]);assert.ok(a.s.f[5].x[1]>72)
  assert.equal(d.hear('ann',at(d,{move:[1,0,0]})).ok,true);d.step();assert.deepEqual(a.seen.at(-1)[5].move,[1,0,0]);run(d,HOLD);assert.deepEqual(a.seen.at(-1)[5],still)
  d.sit('hal','hero');run(d,WAKE+1);assert.deepEqual(a.seen.at(-2)[0].move,[0,1,0]);assert.deepEqual(a.seen.at(-1)[0],still)
})
test('a line speaks for its sender only, whatever seat it claims',()=>{
  const {a,d}=desk(8);d.sit('ann','hero');d.sit('bob');d.step()
  for(const seat of ['hero','wizard','guest-2','guest-900'])said(d.hear('bob',at(d,{seat,move:[1,0,0]})),'seat')
  assert.equal(d.hear('bob',at(d,{seat:'guest-1'})).ok,true);d.step();assert.equal(d.hear('bob',at(d)).ok,true,'guest means my own seat');said(d.hear('ann',at(d)),'seat');said(d.hear('nobody',at(d)),'none');said(d.hear('nobody',at(d,{seat:'hero'})),'none')
  assert.deepEqual(a.seen.at(-1)[0].move,[0,1,0],'the hero never felt it')
})
test('one accepted move a turn: the turn is the arena\'s tick, and a line is used once',()=>{
  const {d}=desk(7);d.sit('ann');run(d,300);const now=d.tick
  assert.deepEqual(d.hear('ann',at(d)),{ok:true,seat:'guest-1',tick:now});said(d.hear('ann',at(d)),'again');said(d.hear('ann',at(d,{tick:now-1})),'again')
  said(d.hear('ann',at(d,{tick:now+1})),'early');said(d.hear('ann',at(d,{tick:now-LATE-1})),'late');d.step();said(d.hear('ann',at(d,{tick:now})),'again')
  assert.equal(d.hear('ann',at(d)).ok,true);run(d,3);assert.equal(d.hear('ann',at(d,{tick:d.tick-2})).ok,true,'a slow wire is fine while its lines keep their order')
  said(d.hear('ann',at(d,{tick:d.tick-1})),'turn');d.sit('bob');assert.equal(d.hear('bob',at(d)).ok,true,'each seat has its own turn')
})
test('lines sent before a seat was given cannot be played into it',()=>{
  const {d}=desk(7);run(d,50);const old=at(d,{power:'beam'});d.step();d.sit('ann');said(d.hear('ann',old),'again');d.step();said(d.hear('ann',old),'again')
})
test('every answer carries the tick, so a sender who fell behind can catch up from the refusal itself',()=>{
  const {d}=desk(7);run(d,40);for(const t of ['junk','{"seat":"hero","tick":1}','x'.repeat(999)])assert.equal(d.hear('ann',t).tick,40)
})
test('a move is held for its turn length and not one step more',()=>{
  const {a,d}=desk(6);d.sit('ann');run(d,60);d.hear('ann',at(d,{move:[0,0,1],boost:true,guard:true}));run(d,HOLD);assert.equal(a.seen.at(-1)[5].guard,true);assert.equal(a.seen.at(-1)[5].boost,true);d.step();assert.deepEqual(a.seen.at(-1)[5],still)
})
test('a strike or a power is offered until the fight takes it, and taken once',()=>{
  const {a,d}=desk(6);d.sit('ann');run(d,60);const f=a.s.f[5];f.charge=0;d.hear('ann',at(d,{power:'beam',stroke:'up'}));let beams=0,swings=0
  const count=()=>{for(const e of a.s.events)if(e.by===5){beams+=e.type==='beam';swings+=e.type==='swing'}}
  for(let i=0;i<10;i++){d.step();count()}assert.equal(beams,0);assert.equal(swings,1);f.charge=4e7;for(let i=0;i<80;i++){d.step();count()}assert.equal(beams,1);assert.equal(swings,1)
  const you=JSON.parse(d.look('ann')).you;assert.deepEqual([you.did.stroke.word,you.did.power.word],['up','beam'],'one never hides the other')
  f.charge=0;d.hear('ann',at(d,{power:'well'}));d.step();d.hear('ann',at(d,{move:[1,0,0]}));run(d,HOLD+2);f.charge=4e7;run(d,60,count);assert.ok(!a.s.events.some(e=>e.type==='well'),'an offer that was not taken in time is gone');assert.equal(JSON.parse(d.look('ann')).you.missed.power.word,'well')
})
test('a strike or a power that a newer one pushes aside is reported as missed',()=>{
  const {a,d}=desk(6),me=()=>JSON.parse(d.look('ann')).you;d.sit('ann');run(d,60);a.s.f[5].busy=30;a.s.f[5].charge=0;d.hear('ann',at(d,{stroke:'up',power:'beam'}));d.step();assert.deepEqual(me().missed,{stroke:null,power:null})
  const t=d.tick;d.hear('ann',at(d,{stroke:'down',power:'well'}));assert.deepEqual(me().missed,{stroke:{word:'up',tick:t},power:{word:'beam',tick:t}});d.step();d.hear('ann',at(d,{move:[1,0,0]}));assert.deepEqual(me().missed.stroke,{word:'up',tick:t},'a line with no strike in it leaves the waiting one alone')
  run(d,30);assert.equal(me().did.stroke.word,'down')
})
test('a power counts as taken the moment the body begins it, in both kinds of world, and is never called missed after that',()=>{
  for(const whole of [false,true])for(const p of powers){
    const a=arena({seed:3,minds:[true,true],whole}),d=makeDesk(a,{order:['hero','guest-1']}),me=()=>JSON.parse(d.look('ann')).you;d.sit('ann');run(d,40);a.s.f[1].charge=4e7;d.hear('ann',at(d,{power:p}));d.step();const t=d.tick
    assert.deepEqual(me().did.power,{word:p,tick:t},`${p} ${whole}`);run(d,HOLD+30);assert.equal(me().missed.power,null,`${p} ${whole}`)
  }
})
test('hands that join a light already burning have taken the beam, and a beam asked for while they are on it has not',()=>{
  const {a,d}=desk(6),me=()=>JSON.parse(d.look('ann')).you,f=a.s.f[5],real=a.step;f.charge=0;d.sit('ann');run(d,30);assert.equal(me().seam,false)
  a.step=u=>{const out=real(u);if(u[5].power==='beam')f.seam={};return out};d.hear('ann',at(d,{power:'beam'}));d.step();const t=d.tick;assert.deepEqual(me().did.power,{word:'beam',tick:t});assert.equal(me().seam,true)
  run(d,3);d.hear('ann',at(d,{power:'beam'}));run(d,HOLD+2);assert.equal(me().did.power.tick,t);assert.equal(me().missed.power.word,'beam')
  f.seam=null;d.hear('ann',at(d,{power:'well'}));a.step=u=>{const out=real(u);f.seam={};a.s.events.push({type:'draw',by:5});return out};d.step();assert.equal(me().seam,true);assert.equal(me().did.power.word,'beam','only a beam puts hands on the light')
})
test('two people whose beams meet are told their hands are on the light, and a strike takes them off it',()=>{
  const a=arena({seed:3,minds:[true,true],whole:true}),d=makeDesk(a,{order:['guest-1','guest-2']}),me=w=>JSON.parse(d.look(w)).you;d.sit('ann');d.sit('bob');run(d,40);for(const f of a.s.f)f.charge=4e7
  for(const w of ['ann','bob'])d.hear(w,at(d,{power:'beam'}));let k=0;while(!me('ann').seam&&k++<120)d.step();assert.ok(me('ann').seam&&me('bob').seam);assert.ok(!JSON.stringify(JSON.parse(d.look('ann')).bodies).includes('seam'))
  assert.equal(me('ann').ready,true);d.hear('ann',at(d,{stroke:'up'}));d.step();assert.equal(me('ann').seam,false);assert.equal(me('ann').did.stroke.word,'up')
})
test('ten state lines a second are enough to hear of every strike and power that started',()=>{
  const n=6,a=arena({seed:1,fighters:Array.from({length:n},(_,i)=>({side:i%2?'east':'west'}))}),d=makeDesk(a,{order:Array.from({length:n},(_,i)=>'guest-'+(i+1))}),told=new Set(),was=new Set();d.sit('ann')
  for(let t=0;t<120*20;t++){if(t%12===0){const {did,can}=JSON.parse(d.look('ann')).you;for(const q of Object.values(did))if(q)told.add(q.word+q.tick);d.hear('ann',at(d,{move:[0,.2,1],boost:true,...(t%48===0?{stroke:strokes[t/48%strokes.length],...(can.includes('step')?{power:'step'}:{})}:{})}))}
    d.step();if(t<120*20-12)for(const e of a.s.events)if(e.by===0){if(e.type==='swing')was.add(e.shape+d.tick);if(e.type==='step')was.add('step'+d.tick)}}
  assert.ok(was.size>10&&[...was].some(w=>w.startsWith('step')));assert.deepEqual([...was].filter(w=>!told.has(w)),[])
})
test('a body knows when somebody has hold of it, because it cannot strike or guard until it is free',()=>{
  const {a,d}=desk(6);d.sit('ann');run(d,30);const me=()=>JSON.parse(d.look('ann'));assert.equal(me().you.held,false);a.s.f[5].heldBy=[2];d.step();assert.equal(me().you.held,true);assert.ok(!JSON.stringify(me().bodies).includes('held'));a.s.f[5].heldBy=[];d.step();assert.equal(me().you.held,false)
})
test('ready means a strike sent now starts on the very next step, and not ready means wait',()=>{
  let yes=0,no=0,edge=0;for(const seed of [1,2,3]){const n=6,a=arena({seed,fighters:Array.from({length:n},(_,i)=>({side:i%2?'east':'west'}))}),d=makeDesk(a,{order:Array.from({length:n},(_,i)=>'guest-'+(i+1))});d.sit('ann')
    for(let t=0;t<120*30;t++){const ask=t%(HOLD*2)===0,{ready}=JSON.parse(d.look('ann')).you;assert.equal(typeof ready,'boolean');d.hear('ann',at(d,{move:[0,.2,1],boost:true,...(ask?{stroke:'tap'}:{})}));d.step()
      const swung=a.s.events.some(e=>e.type==='swing'&&e.by===0);if(ask&&ready){yes++;assert.ok(swung,`seed ${seed} tick ${d.tick}`)}else if(ask){no++;edge+=swung}}}
  assert.ok(yes>15&&no>60,`${yes} ready, ${no} not`);assert.ok(edge<=no*.05,`${edge} of ${no} started although not ready: only the ones that came free on that very step`)
})
test('each thing that stops a strike says so by itself',()=>{
  const {a,d}=desk(6);d.sit('ann');run(d,30);const f=a.s.f[5],ready=()=>JSON.parse(d.look('ann')).you.ready;assert.equal(ready(),true)
  for(const [k,busy,idle] of [['out',true,false],['act',{},null],['step',{},null],['heldBy',[2],[]],['down',.1,0],['wait',.1,0]]){f[k]=busy;assert.equal(ready(),false,k);f[k]=idle;assert.equal(ready(),true,k)}a.s.phase='slow';assert.equal(ready(),false)
})
test('a world that starts over at tick 0 keeps everyone in their seat, still, and hears them at once',()=>{
  const {a,d}=desk(6);d.sit('ann');run(d,490);d.hear('ann',at(d,{stroke:'up',power:'step'}));run(d,3);d.hear('ann',at(d,{stroke:'tap'}));run(d,HOLD+5);a.s.phase='mend'
  const you=()=>JSON.parse(d.look('ann')).you;assert.ok(you().did.stroke&&you().did.power);const old=at(d,{move:[1,0,0],boost:true,guard:true})
  assert.equal(d.hear('ann',old).ok,true);d.step();let mute;for(let k=0;k<99;k++)mute=d.hear('noisy','{')??mute;assert.equal(mute.no,'flood')
  const was=d.tick,seat=d.seatOf('ann');assert.equal(d.back,0);a.s.tick=0;assert.equal(d.back,was);assert.equal(d.seatOf('ann'),seat)
  assert.deepEqual([you().did,you().missed],Array(2).fill({stroke:null,power:null}));assert.equal(d.used('ann'),-1);assert.equal(d.used('noisy'),-1)
  a.seen.length=0;run(d,60);assert.ok(a.seen.every(u=>JSON.stringify(u[5])===JSON.stringify(still)),'nothing from the old world plays on')
  assert.equal(d.hear('ann',at(d,{move:[0,1,0]})).ok,true,'heard at once');assert.ok(d.hear('noisy','{'),'an old silence does not outlive its world')
})
test('a strike still waiting, a first rise and a quiet minute are all measured again from the new start',()=>{
  const {a,d}=desk(8);a.step=u=>{a.s.events=[];a.s.tick++;a.seen.push(u)} // a fight that takes no strike
  d.sit('ann');run(d,900);d.hear('ann',at(d,{stroke:'up'}));d.step();d.sit('new');run(d,WAKE/2);a.s.tick=0;a.seen.length=0;run(d,WAKE)
  const rises=a.seen.filter(u=>u[6].move[1]>0).length;assert.ok(rises>=WAKE/2-2&&rises<=WAKE/2+1,rises+' ticks of rising left');assert.ok(a.seen.every(u=>!u[5].stroke))
  assert.equal(JSON.parse(d.look('ann')).you.missed.stroke,null);run(d,IDLE-WAKE*1.5-5);assert.ok(d.seatOf('ann'));run(d,8);assert.equal(d.seatOf('ann'),null)
})
test('going back only a few ticks shows nobody the lost future, plays no old strike and lets a leaver back in',()=>{
  const {a,d}=desk(8);a.step=u=>{a.s.events=[];a.s.tick++;a.seen.push(u)}
  d.sit('bob');run(d,99);assert.equal(d.hear('bob',at(d,{move:[1,0,0]})).ok,true);d.leave('bob');assert.equal(d.used('bob'),99);d.sit('ann');run(d,3);d.hear('ann',at(d,{stroke:'up',power:'beam'}));run(d,2)
  a.s.tick-=9;const l=JSON.parse(d.look('ann'));assert.deepEqual([l.tick,l.seen,l.phase,l.bodies],[95,null,null,[]]);assert.equal(d.used('bob'),-1)
  assert.equal(d.hear('ann',at(d,{move:[0,0,1]})).ok,true);d.step();const u=a.seen.at(-1)[5];assert.deepEqual([u.move,u.stroke,u.power],[[0,0,1],null,null])
})
test('a body handed over at the last moment gets its full minute again',()=>{
  const {d}=desk(6);d.sit('laptop');run(d,IDLE-1);assert.equal(d.hand('laptop','phone').ok,true);run(d,IDLE-1);assert.ok(d.seatOf('phone'));run(d,3);assert.equal(d.seatOf('phone'),null)
})
test('no word that every object knows by itself is a stroke or a power',()=>{
  for(const w of ['toString','constructor','__proto__','valueOf','hasOwnProperty']){assert.equal(native({move:[0,0,0],boost:false,guard:false,stroke:w,power:null}).stroke,null,w);assert.ok(!native({move:[0,0,0],boost:false,guard:false,stroke:null,power:w}).power,w)
    for(const k of ['stroke','power'])assert.equal(readLine(`{"seat":"guest","tick":1,"${k}":"${w}"}`).ok,false,w)}
})
test('a line that names no seat, or a wrong one, is told what a seat is, and a flood how long to wait',()=>{
  for(const t of ['{"tick":1}','{"seat":"king","tick":1}'])assert.match(readLine(t).say,/^seat is "guest" or the name of your own body$/);const {d}=desk(7);d.sit('ann');let a;for(let i=0;i<=BURST;i++)a=d.hear('ann','{');assert.match(a.say,/half a second/);run(d,60);assert.equal(d.hear('ann',at(d)).ok,true)
})
test('the host\'s own hands and minds still reach every body nobody holds',()=>{
  const {a,d}=desk(7),u={...still,move:[0,0,1]};d.sit('ann');d.step([u,null]);assert.equal(a.seen[0][0],u);assert.equal(a.seen[0][1],null);assert.deepEqual(a.seen[0][5].move,[0,1,0]);assert.equal(a.seen[0][6],null)
  d.leave('ann');d.step([u]);assert.equal(a.seen[1][5],null,'given back to its own mind');d.step();assert.equal(a.seen[2][0],null);d.step('junk')
})
test('someone who types can leave the body\'s own mind on between lines',()=>{
  const {a,d}=desk(6);d.sit('ann','guest',{mind:true});run(d,WAKE);assert.ok(a.seen.at(-1)[5]);d.step();assert.equal(a.seen.at(-1)[5],null);d.hear('ann',at(d,{guard:true}));d.step();assert.equal(a.seen.at(-1)[5].guard,true)
})
test('a seat can be moved to another device, and the first device is out at once',()=>{
  const {d}=desk(6);d.sit('laptop','hero');run(d,5);assert.deepEqual(d.hand('laptop','phone'),{ok:true,seat:'hero',i:0,tick:5});said(d.hear('laptop',at(d,{seat:'hero'})),'none');assert.equal(d.hear('phone',at(d,{seat:'hero'})).ok,true)
  d.sit('bob');said(d.hand('phone','bob'),'taken');said(d.hand('nobody','x'),'none');said(d.hand('phone',''),'who')
})
test('a guest who goes quiet gives the body back; a line keeps it, noise does not; a named seat waits for the host',()=>{
  const {d}=desk(7);d.sit('hal','hero');d.sit('ann');d.sit('bob');run(d,IDLE-10);assert.equal(d.hear('ann',at(d)).ok,true);d.hear('bob','noise');run(d,20)
  assert.deepEqual(d.seats().filter(s=>s.held).map(s=>s.seat),['hero','guest-1']);said(d.hear('bob',at(d)),'none')
})
test('a body that is gone from the arena takes its seat with it',()=>{const {a,d}=desk(7);d.sit('ann');d.sit('bob');a.s.f.pop();d.step();said(d.hear('bob',at(d)),'none');assert.equal(d.hear('ann',at(d)).ok,true)})
test('an offer is gone on the very step its turn ends, and only your own strike answers it',()=>{
  const {a,d}=desk(7);d.sit('ann');d.sit('bob');run(d,60);const f=a.s.f[5];f.charge=0;d.hear('ann',at(d,{power:'beam'}));run(d,HOLD-1);d.hear('ann',at(d,{move:[1,0,0]}));d.step();f.charge=4e7;d.step();assert.ok(!a.s.events.some(e=>e.type==='beam'));assert.equal(a.seen.at(-1)[5].power,null)
  f.busy=9;d.hear('ann',at(d,{stroke:'up'}));d.hear('bob',at(d,{stroke:'down'}));d.step();assert.ok(a.s.events.some(e=>e.type==='swing'&&e.by===6));assert.equal(JSON.parse(d.look('ann')).you.did.stroke,null,'bob struck, ann did not');run(d,10);assert.equal(JSON.parse(d.look('ann')).you.did.stroke.word,'up')
})
test('someone woken high up comes down, not out of the world',()=>{const {a,d}=desk(6);a.s.f[5].x[1]=190;d.sit('ann');d.step();assert.deepEqual(a.seen.at(-1)[5].move,[0,-1,0])})
test('a seat that moved to another device is let go by that device, not the first one',()=>{
  const {a,d}=desk(6);d.sit('laptop');d.hand('laptop','phone');assert.equal(d.leave('laptop'),false);a.s.f.pop();d.step();assert.equal(d.seatOf('phone'),null);assert.equal(d.leave('phone'),false)
})
test('a typed seat carried to a phone is flown by the phone, not by the body\'s own mind',()=>{const {a,d}=desk(6);d.sit('chat','guest',{mind:true});run(d,WAKE+1);assert.equal(a.seen.at(-1)[5],null);d.hand('chat','phone');d.step();assert.deepEqual(a.seen.at(-1)[5],still)})
test('someone in a named seat who asks for a guest is told no, not given their own seat twice',()=>{const {d}=desk(7);d.sit('ann','hero');said(d.sit('ann','guest'),'seat');assert.equal(d.sit('bob').ok&&d.sit('bob','guest').seat,'guest-1')})

// ------------------------------------------------------------- what is seen
test('guards, speeds, the phase and a fall are told as they are',()=>{
  const {a,d}=desk(6);d.sit('ann');run(d,10);for(let i=0;i<40;i++){d.hear('ann',at(d,{move:[0,0,1],guard:true}));d.step()}a.s.phase='slow';let l=JSON.parse(d.look('ann'));assert.deepEqual([l.bodies[5].velocity,l.bodies[5].guard,l.bodies[0].guard,l.phase],[[0,0,58],true,false,'fight']);assert.deepEqual([l.you.guard,l.you.down,l.you.velocity],[true,false,[0,0,58]])
  a.s.f[5].down=5;run(d,DELAY+1);l=JSON.parse(d.look('ann'));assert.equal(l.phase,'slow');a.s.f[5].down=5;d.step();assert.equal(JSON.parse(d.look('ann')).you.down,true)
})
test('everyone else is seen a fifth of a second late, and never sooner',()=>{
  const {a,d}=desk(6),track=[];d.sit('ann');for(let i=0;i<100;i++){d.step();track[a.s.tick]=a.s.f.map(f=>[...f.x])}
  const l=JSON.parse(d.look('ann'));assert.equal(l.tick,100);assert.equal(l.seen,100-DELAY);assert.equal(l.bodies.length,6);l.bodies.forEach((b,i)=>b.position.forEach((v,k)=>assert.ok(Math.abs(v-track[100-DELAY][i][k])<.051)))
  assert.deepEqual(Object.keys(l.bodies[0]),['seat','position','velocity','guard']);assert.equal(l.bodies[5].seat,'guest-1');l.you.position.forEach((v,k)=>assert.ok(Math.abs(v-track[100][5][k])<.051,'your own body is now'))
})
test('before there is anything old enough to show, nothing is shown',()=>{const {d}=desk(6);d.sit('ann');let l=JSON.parse(d.look('ann'));assert.deepEqual([l.seen,l.bodies],[null,[]]);run(d,DELAY-1);assert.deepEqual(JSON.parse(d.look('ann')).bodies,[]);run(d,2);assert.equal(JSON.parse(d.look('ann')).seen,1)})
test('someone with no seat may watch, late like everyone',()=>{const {d}=desk(6);run(d,30);const l=JSON.parse(d.look('stranger'));assert.equal(l.you,null);assert.equal(l.tick,30);assert.equal(l.seen,6);assert.equal(l.bodies.length,6)})
test('a state line says what you can afford and keeps other people\'s charge to them',()=>{const {a,d}=desk(6);d.sit('ann');run(d,30);a.s.f[5].charge=12e6;const l=JSON.parse(d.look('ann'));assert.deepEqual(l.you.can,['well','hurl','step']);assert.equal(l.you.charge,.3);assert.ok(!JSON.stringify(l.bodies).includes('charge'))})
test('an arena stepped by someone else, or started again, never leaks a fresher view',()=>{
  const {a,d}=desk(6);d.sit('ann');run(d,60);for(let i=0;i<10;i++)a.step([]);let l=JSON.parse(d.look('ann'));assert.ok(l.seen<=l.tick-DELAY);d.step();d.look('ann');a.s.tick-=1;d.step();l=JSON.parse(d.look('ann'));assert.equal(l.seen,null,'the last fight is not shown as this one');assert.deepEqual(l.bodies,[])
})

// -------------------------------------------------------------------- floods
test('a flood is told once, then met with silence, and a patient sender is heard again',()=>{
  const {d}=desk(7);d.sit('ann');run(d,100);const out=Array.from({length:5000},()=>d.hear('ann','{"seat":'));assert.equal(out.slice(0,BURST).every(a=>a.no==='json'),true);said(out[BURST],'flood');assert.ok(out.slice(BURST+1).every(a=>a===null))
  d.step();assert.equal(d.hear('ann',at(d)),null);run(d,BURST);assert.equal(d.hear('ann',at(d)).ok,true)
})
test('one line every tick is never a flood',()=>{const {d}=desk(6);d.sit('ann');for(let i=0;i<1000;i++){assert.equal(d.hear('ann',at(d,{move:[1,0,0]})).ok,true);d.step()}})
test('a crowd of strangers cannot use up the hearing of those who sit',()=>{
  const {d}=desk(7);d.sit('ann');run(d,10);let heard=0;for(let i=0;i<20000;i++)if(d.hear('bot'+i,at(d,{seat:'hero'})))heard++;assert.ok(heard<=64,heard+' strangers answered in one tick');assert.equal(d.hear('ann',at(d)).ok,true);d.step();assert.ok(d.hear('late one','{}'))
  for(let k=0;k<100;k++){for(let i=0;i<64;i++)d.hear(`t${k}-${i}`,'{}');d.step()}assert.ok(d.known<=4096,'the desk remembers a bounded number of senders')
})
test('the same lines at the same ticks give the same fight and the same answers',()=>{
  const play=()=>{const {a,d}=desk(9),r=dice(5),out=[];for(let i=0;i<900;i++){const who='abcd'[Math.floor(r()*4)];if(r()<.02)out.push(d.sit(who));if(r()<.005)out.push(d.leave(who));if(r()<.5)out.push(d.hear(who,at(d,{tick:d.tick-Math.floor(r()*3),move:[r(),r(),r()],stroke:r()<.2?strokes[Math.floor(r()*8)]:null,power:r()<.1?'beam':null})));if(r()<.1)out.push(d.look(who));d.step()}return JSON.stringify([out,a.seen])}
  assert.equal(play(),play())
})

// ------------------------------------------------------------- the real arena
test('in the arena as it stands: a line moves a real body, a beam really leaves, and nobody else is touched',()=>{
  const a=arena({seed:3,minds:[false,true]}),d=makeDesk(a);d.sit('ann','hero');run(d,WAKE+10);const x=a.s.f[0].x[0];assert.equal(d.hear('ann',at(d,{seat:'hero',move:[-1,0,0],boost:true})).ok,true);run(d,HOLD);assert.ok(x-a.s.f[0].x[0]>10,'it flew')
  a.s.f[0].charge=2e7;d.hear('ann',at(d,{seat:'hero',power:'beam'}));let beams=0;run(d,HOLD);beams=JSON.parse(d.look('ann')).you.did.power;assert.equal(beams.word,'beam')
})
test('today\'s two bodies can be the hero and a guest, or two guests\' bots',()=>{
  const a=arena({seed:3,minds:[false,true]}),d=makeDesk(a,{order:['guest-1','guest-2']});assert.equal(d.sit('ann').seat,'guest-1');assert.equal(d.sit('bob').seat,'guest-2');said(d.sit('cy'),'full');run(d,20);assert.ok(a.s.f.every(f=>f.x[1]>71))
})
test('a desk with nobody at it changes nothing: the same fight, bit for bit',()=>{
  const a=arena({seed:5,minds:[true,true]}),b=arena({seed:5,minds:[true,true]}),d=makeDesk(b);for(let i=0;i<500;i++){a.step([null,null]);d.step([null,null])}assert.equal(a.print(),b.print())
})

// ------------------------------------------------------- the real crowd
const town=(n,o={},seed=5)=>{const a=arena({seed,fighters:Array.from({length:n},(_,i)=>({side:i%2?'east':'west',mind:false,...o}))});return {a,d:makeDesk(a)}}
test('nobody is put into a body that is out until the city mends, and one that is up is always given first',()=>{
  const {a,d}=town(8);run(d,3);a.s.f[5].out=true;a.s.f[6].down=1;assert.equal(d.sit('ann').seat,'guest-3','the one on its feet');assert.equal(d.sit('bob').seat,'guest-2','then the one getting up')
  said(d.sit('cy'),'full');a.s.f[5].out=false;assert.equal(d.sit('cy').seat,'guest-1');a.s.f[2].out=true;assert.ok(d.sit('dee','chai').ok,'the host may still seat its own')
})
test('in a crowd a state line says whose side each body is on and who is out',()=>{
  const {a,d}=town(8);d.sit('ann');a.s.f[1].out=true;run(d,DELAY+2);const l=JSON.parse(d.look('ann'));assert.deepEqual(l.bodies.map(b=>b.side),[0,1,0,1,0,1,0,1]);assert.deepEqual(l.bodies.map(b=>b.out),[false,true,false,false,false,false,false,false]);assert.equal(l.you.side,1);assert.equal(l.you.out,false)
  a.s.f[2].out=true;d.step();assert.equal(JSON.parse(d.look('ann')).bodies[2].out,false,'late, like the rest')
})
test('forty people fight at once in the real arena, each only in their own body',()=>{
  const {a,d}=town(40,{x:undefined});const who=i=>'p'+i;for(let i=0;i<40;i++)assert.ok(i<5?d.sit(who(i),named[i]).ok:d.sit(who(i)).ok);said(d.sit('late'),'full')
  const mine=Array.from({length:40},(_,i)=>JSON.parse(d.look(who(i))).you.seat);assert.equal(new Set(mine).size,40);d.step();for(let i=0;i<40;i++)assert.ok(d.hear(who(i),JSON.stringify({seat:mine[i],tick:d.tick,move:[0,i%2?1:-1,0],stroke:i%5?null:'down'})).ok)
  run(d,12);const s=new Map(d.seats().map(x=>[x.seat,x.i]));let right=0;for(let i=0;i<40;i++){const f=a.s.f[s.get(mine[i])];if(Math.sign(f.v[1])===(i%2?1:-1))right++}assert.ok(right>=36,right+' of 40 went where they were told')
})
test('a body with its hands on a light, or gathering one, is given after the calm ones',()=>{const {a,d}=town(8);a.s.f[5].seam={};a.s.f[6].draw={at:0,age:0};assert.deepEqual(['a','b','c'].map(w=>d.sit(w).seat),['guest-3','guest-1','guest-2'])})
test('a calm body is given before one that is mid-strike or in someone\'s grip',()=>{const {a,d}=town(9);a.s.f[5].act={at:0,age:0,ready:9};a.s.f[6].heldBy=[1];a.s.f[7].down=1;assert.deepEqual(['a','b','c','d'].map(w=>d.sit(w).seat),['guest-4','guest-1','guest-2','guest-3'])})
test('a guest keeps the seat and one count of turns when the fight moves to another world',()=>{
  const make=seed=>arena({seed,minds:[false,true]}),worlds=[make(1),make(2)];let here=0;for(let i=0;i<500;i++)worlds[0].step([null,null]);for(let i=0;i<9;i++)worlds[1].step([null,null])
  const d=makeDesk(follow(()=>worlds[here]),{order:['hero','guest-1']});d.sit('bob');run(d,40);assert.ok(d.hear('bob',JSON.stringify({seat:'guest',tick:d.tick,move:[0,1,0]})).ok);d.step();const t=d.tick,far=worlds[0].s.tick;assert.equal(t,41)
  here=1;d.step();assert.equal(d.tick,t+1);assert.equal(worlds[0].s.tick,far);assert.ok(d.hear('bob',JSON.stringify({seat:'guest',tick:d.tick,move:[0,1,0]})).ok);const y=worlds[1].s.f[1].x[1];run(d,30);assert.ok(worlds[1].s.f[1].x[1]>y+5);assert.equal(JSON.parse(d.look('bob')).you.position[1],Math.round(worlds[1].s.f[1].x[1]*10)/10)
  d.hear('bob',JSON.stringify({seat:'guest',tick:d.tick,stroke:'down'}));let swung=0;for(let i=0;i<60;i++){d.step();swung+=worlds[1].s.events.filter(e=>e.type==='swing'&&e.by===1).length}assert.equal(swung,1);assert.equal(JSON.parse(d.look('bob')).you.did.stroke.word,'down')
})
test('a tick once used stays used: leaving, coming back or changing hands never lets a line play again',()=>{
  const {d}=desk(8),say=(who,tick)=>d.hear(who,JSON.stringify({seat:'guest',tick,power:'beam'}));run(d,50);assert.equal(d.used('ann'),-1)
  d.sit('ann');assert.equal(say('ann',45).no,'again','nothing from before the body was yours');run(d,1);assert.ok(say('ann',50).ok);d.leave('ann');assert.equal(d.used('ann'),51,'the whole step it was taken in is used');d.sit('ann');assert.equal(say('ann',51).no,'again');run(d,1);assert.ok(say('ann',52).ok)
  d.hand('ann','phone');assert.equal(d.used('ann'),52);assert.equal(say('phone',52).no,'again');d.sit('ann');assert.equal(say('ann',52).no,'again')
  run(d,1);assert.ok(say('phone',53).ok);d.leave('phone');d.sit('bob');assert.ok(d.hand('bob','phone').ok);assert.equal(say('phone',53).no,'again','nor on another body')
})
test('changing hands starts the quiet minute again',()=>{const {d}=desk(8);d.sit('ann');run(d,IDLE-1);d.hand('ann','phone');run(d,IDLE-1);assert.equal(d.seatOf('phone'),'guest-1');run(d,2);assert.equal(d.seatOf('phone'),null)})
test('the desk can say who sits where, to its host only',()=>{const {d}=desk(8);d.sit('ann','mei');assert.equal(d.holderOf('mei'),'ann');assert.equal(d.holderOf('ra'),null);assert.ok(!d.look('ann').includes('ann'))})

test('when the arena starts again, everyone sitting there starts again too, and nobody is locked out or left moving',()=>{
  const {a,d}=desk(8);d.sit('ann');d.sit('bob');run(d,500);assert.equal(d.hear('ann',at(d,{move:[1,0,0],boost:true,stroke:'up',power:'beam'})).ok,true);for(let i=0;i<=BURST;i++)d.hear('bob','noise');assert.equal(d.hear('bob',at(d)),null,'bob is muted for now')
  a.s.tick=0;d.step();const said=a.seen.at(-1)[5];assert.deepEqual([said.boost,said.stroke,said.power],[false,null,null],'the last fight\'s move is over')
  assert.equal(d.hear('ann',at(d,{move:[0,0,1]})).ok,true,'ann can speak');assert.equal(d.hear('ann',at(d)).ok,false,'and only once a tick');run(d,BURST);assert.equal(d.hear('bob',at(d)).ok,true,'bob is heard again');assert.equal(d.sit('cy').ok,true)
})
// ---------------------------------------------------------------- gathering light
test('gather is a plain yes or no: left out it means no and the turn is the one it always was, and anything else is refused in a sentence',()=>{
  const old=readLine(line()).turn;assert.ok(!('gather' in old));assert.deepEqual(readLine(line({gather:false})).turn,old);assert.deepEqual(readLine(line({gather:true})).turn,{...old,gather:true});assert.deepEqual(native(readLine(line({gather:true})).turn),{...native(old),gather:true})
  for(const v of [1,0,'true','yes',null,[],{},'']){const a=no(line({gather:v}),'gather');assert.equal(a.say,'gather is true or false')}
  no('{"seat":"hero","tick":1,"gather":true,"gather":false}','twice');assert.match(no(line({hoard:true}),'key').say,/gather/)
})
// Two real arenas, one fight. In one a person at the screen holds the key; in the other a guest says so on the line.
const duel=()=>{const a=arena({seed:5,minds:[false,false],whole:true});for(let i=0;i<1200&&a.s.phase!=='fight';i++)a.step([still,still]);a.s.f[0].x=[0,70,0];a.s.f[1].x=[120,70,0];for(const f of a.s.f){f.charge=2e6;f.v=[0,0,0]}return a}
test('a guest that gathers stands and gains the same light as a person holding G, to the last bit, and loses it again the moment a line leaves it out',()=>{
  const p=duel(),g=duel(),d=makeDesk(g,{order:['hero','guest-1']});assert.equal(p.s.phase,'fight');d.sit('ann');for(let i=0;i<WAKE;i++){p.step([still,{...still,move:[0,1,0]}]);d.step([still])}assert.deepEqual(g.s.f[1].x,p.s.f[1].x)
  const had=g.s.f[1].charge;for(let i=0;i<240;i++){if(i%HOLD===0)assert.equal(d.hear('ann',at(d,{gather:true})).ok,true);p.step([still,{...still,gather:true}]);d.step([still]);assert.equal(g.s.f[1].charge,p.s.f[1].charge)}
  assert.ok(g.s.f[1].gather&&g.s.f[1].charge-had>8e6,'gained '+(g.s.f[1].charge-had));assert.deepEqual(g.s.f[1].x,p.s.f[1].x);assert.equal(g.s.f[0].charge,p.s.f[0].charge)
  d.hear('ann',at(d));d.step([still]);assert.equal(g.s.f[1].gather,false)
})
test('an old line plays the same fight it always did: saying no is the same as not saying it, and the arena is never told of it',()=>{
  const a=duel(),b=duel(),go=(g,o)=>{const d=makeDesk(g,{order:['hero','guest-1']});d.sit('ann');for(let i=0;i<360;i++){if(i>=WAKE&&i%20===0)d.hear('ann',at(d,{boost:true,stroke:i%40?null:'left',...o,move:[-1,0,(i%3)/9]}));d.step([still])}};go(a,{});go(b,{gather:false})
  assert.deepEqual(a.s.f.map(f=>[f.x,f.v,f.p,f.charge]),b.s.f.map(f=>[f.x,f.v,f.p,f.charge]));const {a:c,d}=desk(6);d.sit('ann');run(d,50);d.hear('ann',at(d,{move:[0,0,1],guard:true}));d.step();assert.deepEqual(Object.keys(c.seen.at(-1)[5]).sort(),['boost','guard','move','power','stroke'])
})
test('the body the screen is flying is nobody else\'s to wake in, and it is free again once the screen moves on',()=>{
  const a=arena({seed:5,fighters:Array.from({length:7},(_,i)=>({side:i%2?'east':'west',mind:false}))});let flown=5;const d=makeDesk(a,{busy:i=>i===flown})
  assert.deepEqual(['a','b'].map(w=>{const r=d.sit(w);return r.ok?r.i:r.no}),[6,'full']);flown=0;assert.equal(d.sit('b').i,5)
})
test('a turn handed over directly is held to the same words as a typed line',()=>{
  for(const w of ['toString','constructor','__proto__','sideways']){const u=native({move:[0,0,0],boost:false,guard:false,stroke:w,power:w});assert.deepEqual([u.stroke,u.power],[null,null],w)}
  const {a,d}=desk(6);d.sit('ann');assert.equal(d.take('ann',{seat:'guest',tick:0,move:[1,0,0],boost:false,guard:false,stroke:'toString',power:'constructor'}).ok,true);d.step();assert.deepEqual(a.seen[0][5],{move:[1,0,0],boost:false,guard:false,stroke:null,power:null})
  run(d,HOLD);const l=JSON.parse(d.look('ann'));assert.deepEqual([l.you.did,l.you.missed],[{stroke:null,power:null},{stroke:null,power:null}],'there was nothing to miss')
})
