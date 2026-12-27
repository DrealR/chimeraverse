import test from 'node:test'
import assert from 'node:assert/strict'
import {AT,COUNT,MOVES,N,job,becomes,move,label,buttonsOf,keysOf,say,plain,orderOf,brand,doubt,PAGE,CHAT,BLOCK,FILL,OVER,LEANS,AIR,HIT,RUSH,SENT,NEAR,BUSY,LAYOUT,SETS,holding,layoutOf,wear} from './padmap.mjs'
import {cases} from './pad-rattle/cases.mjs'
import {job as row} from './pad-rattle/laws.mjs'
test('the checked tables and the ones written down by hand agree on every pair of bytes, and refuse anything else',()=>{
  for(let a=0;a<256;a++)for(let b=0;b<256;b++){assert.equal(row(a,b),cases.job(a,b),a+' '+b);assert.equal(becomes(a,b),a===N.home?b&OVER?N.reach:a:cases.becomes(a,b),'becomes '+a+' '+b)}
  for(const bad of [[-1,0],[256,0],[1.5,0],['0',0],[0]])assert.throws(()=>row(...bad),RangeError)
})
// Without a button in our layout, and why that loses nothing: the old wheel; pull and push are one press now, the long hand; a power card takes a
// button of its own when somebody carries one; mend and the wish are in the second set of three, the three over time in the third, how large you are in the fourth; the next world and the other fighter are on the pause page.
const NOWHERE=['force','pull','push','power1','power2','power3','mend','wish','slow','hold','again','small','big','myself','world','before','after']
test('every move says the button that does it, every place in the layout is a move, and no two moves share one',()=>{
  const at=id=>{const l=buttonsOf(id);return job(l.at(-1),l.length<2?0:l[0]===AT.l2?FILL:BLOCK)},placed=Object.values(LAYOUT).flatMap(r=>Object.values(r));for(const id of placed)assert.ok(N[id],id)
  for(const m of MOVES.slice(1))if(m.does&&!m.from){if(!buttonsOf(m.id).length){assert.ok(NOWHERE.includes(m.id),m.id+' has no button');continue}assert.equal(at(m.id),N[m.id],m.id);assert.ok(placed.includes(m.id),m.id)}
  for(const row of Object.values(LAYOUT))assert.equal(new Set(Object.values(row)).size,Object.values(row).length);for(const id of ['pick','back','north','south','west','east','rub','space'])assert.equal(job(move(id).button,PAGE),N[id],id)
})
test('a layout of somebody else: what exists trades places, everything else is left out, and nothing is ever lost',()=>{
  const all=l=>Object.values(l).flatMap(r=>Object.values(r)).sort(),ours=all(LAYOUT)
  for(const bad of [null,undefined,7,'x',[],{},{alone:null},{alone:7},{alone:{r1:'nothing',r9:'beam',l2:3,options:'jump',create:'beam',ps:'jump'}},{load:{cross:'guard'}},{wheel:{cross:'beam'}},{alone:{l1:'step'}},{other:{r1:'beam'}},JSON.parse('{"__proto__":{"alone":{"r1":"charge"}},"alone":{"constructor":"beam","__proto__":"jump"}}')])assert.equal(layoutOf(bad),LAYOUT,JSON.stringify(bad))
  let seed=7;const next=n=>(seed=(seed*1103515245+12345)%2147483648)%n,ids=Object.keys(N),keys=Object.keys(AT),rows=['alone','load','block','wheel']
  for(let i=0;i<3000;i++){const l=layoutOf({[rows[next(4)]]:{[keys[next(18)]]:ids[next(ids.length)]},[rows[next(3)]]:{[keys[next(18)]]:ids[next(ids.length)],[keys[next(18)]]:ids[next(ids.length)]}});assert.deepEqual(all(l),ours);assert.equal(l.alone.options,'menu');assert.equal(l.alone.create,'sheet');assert.ok(Object.values(l.alone).includes('guard')&&Object.values(l.alone).includes('charge'));const was=wear(l);try{for(const id of ours){const b=buttonsOf(id);assert.ok(b.length&&b[0]!==b[1],id)}}finally{wear(was)}}
  const l=layoutOf({alone:{r1:'charge'}});assert.equal(l.alone.r1,'charge');assert.equal(l.alone.l2,'beam');assert.equal(say('charge'),'L2');const was=wear(l);try{assert.equal(say('charge'),'R1');assert.equal(job(AT.r1,0),N.charge);assert.equal(say('bear'),'L1 + L2');assert.equal(say('windup'),'R1 + L2','what hangs on the charge goes along')}finally{wear(was)}assert.equal(say('charge'),'L2')
})
test('one button is one move at a time, and which one depends only on how you stand',()=>{
  const is=(id,how)=>MOVES[becomes(N[id],how)].id
  assert.equal(is('jump',0),'jump');assert.equal(is('jump',AIR|LEANS),'jump','a jump never waits to see');for(const how of [OVER,OVER|LEANS,OVER|AIR,OVER|LEANS|AIR|RUSH|SENT])assert.equal(is('jump',how),'rise');for(const how of [LEANS|RUSH|AIR,LEANS|SENT|AIR])assert.equal(is('jump',how),'jump','X is a jump and a rise, nothing else')
  assert.equal(is('dodge',LEANS|AIR),'dodge');assert.equal(is('dodge',AIR),'drop');assert.equal(is('dodge',0),'dodge');assert.equal(is('dodge',HIT|LEANS|AIR),'out','a beating comes first');assert.equal(is('heavy',0),'heavy');assert.equal(is('heavy',OVER),'wind')
  assert.equal(is('boost',LEANS|AIR),'boost');assert.equal(is('boost',LEANS),'boost','on the ground too it starts with the burst');assert.equal(is('boost',LEANS|OVER),'run');assert.equal(is('boost',LEANS|OVER|AIR),'boost');assert.equal(is('boost',LEANS|RUSH|AIR),'step');assert.equal(is('boost',LEANS|SENT|RUSH|AIR),'chase')
  assert.equal(is('run',LEANS|AIR),'boost','off the edge a run is a boost');assert.equal(is('run',LEANS),'run');assert.equal(is('chase',LEANS|SENT|AIR),'chase');assert.equal(is('chase',LEANS|AIR),'boost')
  for(const id of ['boost','run','chase'])for(let how=0;how<64;how++)if(!(how&LEANS))assert.equal(becomes(N[id],how),0,id+' with the stick in the middle is nothing')
  for(const m of MOVES.slice(1))if(!['jump','dodge','heavy','boost','run','chase','home'].includes(m.id))for(let how=0;how<64;how++)assert.equal(is(m.id,how),m.id)
  // It was a wheel when nobody was near, and that was two things on one button (R2 is only the hand).
  for(let how=0;how<256;how++)assert.equal(is('grab',how),'grab','near or far, tapped or held')
  for(const m of MOVES.slice(40,46)){assert.ok(m.from&&m.when,m.id);assert.equal(m.button,move(m.from).button,m.id+' lives where '+m.from+' does')}
})
test('the layout is the one on the page everybody works from',()=>{
  const want={quick:'□',heavy:'△',jump:'✕',boost:'L3',rise:'✕',chase:'L3',dodge:'○',drop:'○',out:'○',guard:'L1',charge:'L2',beam:'R1',grab:'R2',force:'',run:'L3',lock:'R3',pull:'',push:'',hurl:'L2 + □',well:'L2 + △',step:'L2 + ✕',reach:'L2 + R2',home:'L2 + R2',windup:'L2 + R1',blade:'L2 + ↑',view:'L2 + ↓',powerSetNext:'L2 + →',powerSetPrevious:'L2 + ←',bear:'L1 + L2',give:'↑',ask:'↓',tag:'←',join:'→',mend:'',world:''}
  for(const [id,keys] of Object.entries(want))assert.equal(say(id),keys,id);assert.deepEqual(buttonsOf('bear'),[AT.l1,AT.l2]);assert.deepEqual(keysOf('hurl'),['L2','□']);assert.equal(MOVES[job(AT.cross,BLOCK)].id,'step','and with the block held as well');assert.equal(say('nothing'),'')
})
test('L2 takes your three powers and lets go of nothing else: every button does one thing with it held, and Circle is still the way out',()=>{
  const with_=b=>MOVES[job(b,FILL)]?.id;assert.deepEqual([AT.square,AT.triangle,AT.cross,AT.r1,AT.r2,AT.up,AT.down,AT.right,AT.left].map(with_),['hurl','well','step','windup','home','blade','view','powerSetNext','powerSetPrevious'])
  assert.equal(with_(AT.circle),'dodge');assert.equal(with_(AT.touch),'chat');assert.equal(with_(AT.options),'menu');for(let b=0;b<COUNT;b++)if(b!==AT.ps)assert.ok(with_(b),'button '+b)
  for(const b of [AT.up,AT.down,AT.left,AT.right])assert.equal(MOVES[job(b,0)].id,{12:'give',13:'ask',14:'tag',15:'join'}[b],'the D-pad alone stays what it was')
  assert.equal(MOVES[job(AT.square,0)].id,'quick','and with R2 held the square is the square')
})
test('the next three powers stand where the first three stood, wherever that is, and a card takes its own place',()=>{
  assert.equal(holding(LAYOUT,SETS[0]),LAYOUT);const second=holding(LAYOUT,SETS[1]);assert.deepEqual([second.load.square,second.load.triangle,second.load.cross],SETS[1]);assert.equal(second.load.r1,'windup');assert.deepEqual(second.alone,LAYOUT.alone);assert.equal(second.block.cross,'step','behind the block it stays')
  const fourth=holding(LAYOUT,SETS[3]);assert.equal(SETS.length,4);assert.deepEqual([fourth.load.square,fourth.load.triangle,fourth.load.cross],['small','big','myself']);{const was=wear(fourth);try{assert.deepEqual(['small','big','myself'].map(id=>say(id)),['L2 + □','L2 + △','L2 + ✕'])}finally{wear(was)}}
  for(const id of ['small','big','myself'])assert.ok(move(id).does.length<=60,id)
  const moved=layoutOf({load:{square:'windup'}}),l=holding(moved,SETS[1]);assert.equal(moved.load.r1,'hurl');assert.equal(l.load.r1,SETS[1][0]);assert.equal(l.load.square,'windup')
  const card=holding(LAYOUT,['hurl','power2','step']);assert.equal(card.load.triangle,'power2');assert.equal(card.load.square,'hurl');const was=wear(card);try{assert.equal(say('power2'),'L2 + △');assert.equal(say('well'),'')}finally{wear(was)}
})
test('a page over the fight lets no move through, and the chat takes only the thumbs',()=>{
  for(let b=0;b<COUNT;b++)for(const f of [0,BLOCK,FILL]){
    const p=job(b,PAGE|f);assert.ok(p===0||p>30||p===N.sheet||p===N.menu,'a move got through a page: '+b)
    const c=job(b,CHAT|f),thumb=b<4||b>11&&b<16;assert.equal(c>30&&c<39,thumb,'chat, button '+b);if(!thumb)assert.equal(c,job(b,f))
  }
})

// ---- both ways a controller can be joined, and every browser's order
const PS='DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'
const button=(on,v)=>({pressed:on,value:v??(on?1:0)})
const chrome=(down=[],axes=[0,0,0,0],id=PS)=>({connected:true,id,mapping:'standard',axes,buttons:Array.from({length:18},(_,i)=>button(down.includes(i)))})
// The order the controller itself uses, by cable or by air, when a browser passes it on untouched.
const wired=(listed=[],axes={},id='54c-ce6-DualSense Wireless Controller')=>{const a=[0,0,0,-1,-1,0,0,0,0,9/7];for(const [i,v] of Object.entries(axes))a[i]=v;return {connected:true,id,mapping:'',axes:a,buttons:Array.from({length:15},(_,i)=>button(listed.includes(i)))}}
const linux=(listed=[],axes={},id='Sony Interactive Entertainment DualSense Wireless Controller (Vendor: 054c Product: 0ce6)')=>{const a=[0,0,-1,0,0,-1,0,0];for(const [i,v] of Object.entries(axes))a[i]=v;return {connected:true,id,mapping:'',axes:a,buttons:Array.from({length:13},(_,i)=>button(listed.includes(i)))}}
const only=(p,i,why)=>assert.deepEqual(p.b.flatMap((v,k)=>v?[k]:[]),[i],why)
test('Chrome, by cable and by air: every button is read at its own place',()=>{
  for(const id of [PS,'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'])for(let i=0;i<COUNT;i++){const mem={},p=plain(chrome([i],[0,0,0,0],id),mem);assert.equal(p.order,'standard');only(p,i,id+' '+i);assert.equal(p.v[i],1)}
})
test('passed on untouched: every button, both triggers, both sticks and the arrows land in the same places',()=>{
  const mem={};plain(wired(),mem)
  const want=[AT.square,AT.cross,AT.circle,AT.triangle,AT.l1,AT.r1,AT.l2,AT.r2,AT.create,AT.options,AT.l3,AT.r3,AT.ps,AT.touch];want.forEach((to,i)=>only(plain(wired([i]),mem),to,'listed button '+i))
  only(plain(wired([],{3:1}),mem),AT.l2);only(plain(wired([],{4:1}),mem),AT.r2);assert.deepEqual(plain(wired([],{0:.5,1:-.25,2:1,5:-1}),mem).axes,[.5,-.25,1,-1])
  const hat=[[12],[12,15],[15],[13,15],[13],[13,14],[14],[12,14]];hat.forEach((to,k)=>assert.deepEqual(plain(wired([],{9:-1+k*2/7}),mem).b.flatMap((v,i)=>v?[i]:[]),to,'arrow '+k));assert.ok(!plain(wired(),mem).b.includes(true),'at rest')
})
test('Linux order: every button, both triggers, both sticks and the arrows land in the same places',()=>{
  const mem={};plain(linux(),mem)
  const want=[AT.cross,AT.circle,AT.triangle,AT.square,AT.l1,AT.r1,AT.l2,AT.r2,AT.create,AT.options,AT.ps,AT.l3,AT.r3];want.forEach((to,i)=>only(plain(linux([i]),mem),to,'listed button '+i))
  only(plain(linux([],{2:1}),mem),AT.l2);only(plain(linux([],{5:1}),mem),AT.r2);assert.deepEqual(plain(linux([],{0:.5,1:-.25,3:1,4:-1}),mem).axes,[.5,-.25,1,-1])
  for(const [a,v,to] of [[6,-1,AT.left],[6,1,AT.right],[7,-1,AT.up],[7,1,AT.down]])only(plain(linux([],{[a]:v}),mem),to)
})
test('a trigger that has not spoken yet is not half pulled',()=>{
  const mem={},before=wired([],{3:0,4:0});assert.ok(!plain(before,mem).b.includes(true),'before its first word');plain(wired(),mem);only(plain(wired([],{4:0}),mem),AT.r2,'half pulled, once it has been seen at rest')
})
test('one nobody knows still flies, and we say what we cannot promise',()=>{
  const g={connected:true,id:'Some Stick',mapping:'',axes:[0,1],buttons:[button(true),button(false)]},p=plain(g,{});assert.equal(p.order,'odd');only(p,0);assert.deepEqual(p.axes,[0,1,0,0]);assert.ok(doubt(p.order));assert.equal(doubt('standard'),'');assert.equal(doubt('wire'),'')
  for(const [rest,right] of [[[0,0,0,-1,-1,0],[2,5]],[[0,0,-1,0,0,-1],[3,4]]]){const mem={},q={connected:true,mapping:'',axes:rest,buttons:Array.from({length:18},()=>button(false))};plain(q,mem);const a=[...rest];a[right[0]]=.8;a[right[1]]=-.4;assert.deepEqual(plain({...q,axes:a},mem).axes,[0,0,.8,-.4]);const [L,R]=rest.map((v,i)=>v===-1?i:-1).filter(i=>i>=0),pull=i=>{const b=[...rest];b[i]=1;return plain({...q,axes:b},mem)};only(pull(L),AT.l2);only(pull(R),AT.r2)}
})
test('nonsense does nothing and stops nothing',()=>{
  for(const g of [{},{mapping:''},{mapping:'',id:5,axes:'x',buttons:7},{axes:[NaN,Infinity,'1',null],buttons:[null,undefined,{pressed:'no',value:NaN}]},{buttons:{length:1e9},axes:{length:-1}}])for(const id of [undefined,PS]){const p=plain({id,...g},{});assert.equal(p.b.length,COUNT);assert.ok(p.axes.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));assert.ok(p.v.every(v=>v>=0&&v<=1))}
})
test('names on the screen are the ones on the controller in your hands',()=>{
  assert.equal(brand('Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 02fd)'),'box');assert.equal(brand(PS),'play');assert.equal(brand(undefined),'play');assert.equal(say('beam','box'),'RB');assert.equal(say('hurl','box'),'LT + X')
  for(const k of ['play','box'])for(let i=0;i<COUNT;i++)assert.ok(label(i,k))
})
test('the kept places say so',()=>{assert.deepEqual(MOVES.filter(m=>m?.soon).map(m=>m.id),['pull','push']);assert.equal(orderOf({mapping:undefined}),'standard')})
