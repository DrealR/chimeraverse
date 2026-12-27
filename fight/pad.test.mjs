import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {makePad,stick,padNames,settle,rested,aimed,wound,HOLD,EARLY,WIND} from './pad.mjs'
import {AT,MOVES,say,buttonsOf,layoutOf,LAYOUT,AIR,HIT,RUSH,SENT} from './padmap.mjs'
const g=(axes=[0,0,0,0],...down)=>({connected:true,axes,buttons:Array.from({length:18},(_,i)=>({pressed:down.includes(i)}))})
const near=(a,b,e=.02,why)=>assert.ok(Math.abs(a-b)<=e,`${why??''} ${a} is not ${b}`)
// Press these for so long, a sixtieth at a time, and give back every picture. `was` is a controller that has already been met.
const hold=(p,s,axes=[0,0,0,0],...down)=>Array.from({length:Math.max(1,Math.round(s*60))},()=>p.read([g(axes,...down)],true)),met=()=>{const p=makePad();p.read([g()],true);return p},asks=l=>l.flatMap(o=>o.asked)
test('any button on the controller holds the pin, and letting go lets go',()=>{
  const p=makePad();assert.equal(p.read([g()],false).hold,null);assert.equal(p.read([g([0,0,0,0],3)],false).hold,true);assert.equal(p.read([g([0,0,0,0],3)],false).hold,null);assert.equal(p.read([g()],false).hold,false)
})
test('the press that opened the door is not a move inside it',()=>{
  const p=makePad();p.read([g([0,0,0,0],0)],false);const a=p.read([g([0,0,0,0],0)],true);assert.equal(a.active,false);assert.equal(a.rise,0);p.read([g()],true);assert.equal(p.read([g([0,0,0,0],0)],true).rise,1)
})
test('a thumb that never leaves the button that opened the door still flies with the other hand',()=>{
  const p=makePad();p.read([g([0,0,0,0],0)],false);p.read([g([0,0,0,0],0)],true)
  const a=p.read([g([0,-1,0,0],0)],true);assert.equal(a.y,1,'the stick flies');assert.equal(a.active,true);assert.equal(a.rise,0,'the old press is still only the old press')
  const b=p.read([g([0,-1,0,0],0,4)],true);assert.equal(b.guard,true,'a new button counts');assert.equal(b.rise,0)
  p.read([g([0,-1,0,0])],true);assert.equal(p.read([g([0,-1,0,0],0)],true).rise,1,'lifted and pressed again, it is a move')
})
test('a controller speaks for itself: no key or finger has to go first',()=>{
  for(const [axes,down] of [[[0,-1,0,0],[]],[[0,0,0,0],[6]],[[0,0,0,0],[1]],[[0,0,0,0],[5]]]){const p=makePad();p.read([g()],true);assert.equal(p.read([null,g(axes,...down)],true).active,true)}
  const p=makePad();p.read([g()],true);assert.equal(p.read([g([.1,-.1,.05,0])],true).active,false,'a tired stick is not a hand')
})
test('no controller, a broken one or an unplugged one is quiet',()=>{const p=makePad();for(const x of [undefined,[],[null],[{connected:false}],[{connected:true,axes:[],buttons:[]}]])assert.equal(p.read(x,true).active,false)})
const fight=existsSync(new URL('./play.mjs',import.meta.url)) // in its own folder there is no fight to read
test('the game reads the controller every frame, before it asks whose turn it is',{skip:!fight},()=>{
  const s=readFileSync(new URL('./play.mjs',import.meta.url),'utf8'),hands=/\nfunction hands\([\s\S]*?\n}/.exec(s)?.[0]??''
  assert.match(s,/readPad\(\)/);assert.ok(hands.length>99&&!hands.includes('getGamepads'));assert.ok(!/ControlLeft/.test(s),'Ctrl and W together close the tab on Windows')
  const h=readFileSync(new URL('./index.html',import.meta.url),'utf8');for(const d of ['rise','fall'])assert.match(h,new RegExp(`data-do="${d}"`))
})

// ---- one layout: each button, one at a time
const seen={glass:o=>o.glass===true&&!o.lock,jump:o=>o.jump&&o.rise===1,dodge:o=>!!o.dodge,quick:o=>o.stroke==='next',heavy:o=>Array.isArray(o.stroke),grab:o=>o.hand&&o.power==='hurl'&&!o.take,guard:o=>o.guard,beam:o=>o.lean&&o.power==='beam'&&!o.windup,windup:o=>o.windup&&o.power==='beam'&&!o.gather,charge:o=>o.gather&&!o.guard&&!o.power,sheet:o=>o.sheet,menu:o=>o.menu,boost:o=>o.boost&&!o.dodge,lock:o=>o.lock,
  own:o=>o.own,give:o=>o.act==='give',ask:o=>o.act==='ask',tag:o=>o.act==='tag',join:o=>o.act==='join',chat:o=>o.chat,step:o=>o.power==='step',blade:o=>o.blade&&o.drop&&o.take,hurl:o=>o.cast&&!o.power,well:o=>o.power==='well',bear:o=>o.bear&&!o.guard,view:o=>o.view,home:o=>o.asked.includes('home')&&o.gather&&!o.reach&&!o.power&&!o.hand,powerSetNext:o=>o.asked.includes('powerSetNext')&&!o.act,powerSetPrevious:o=>o.asked.includes('powerSetPrevious')&&!o.act}
test('every move in the table comes out of its own button, alone, in the very picture it was pressed in',()=>{
  const moves=MOVES.filter(m=>m?.does&&buttonsOf(m.id).length&&!m.from);assert.deepEqual(moves.map(m=>m.id).sort(),Object.keys(seen).sort())
  for(const m of moves){const axes=['boost','dodge'].includes(m.id)?[0,-1,0,0]:[0,0,0,0],l=buttonsOf(m.id),p=makePad();p.gift=m.id==='own';p.read([g(axes)],true);if(l.length>1)p.read([g(axes,l[0])],true)
    let o=p.read([g(axes,...buttonsOf(m.id))],true);if(m.id==='lock')for(let i=0;i<9&&!o.lock;i++)o=p.read([g(axes,...buttonsOf(m.id))],true) // it waits a moment for the other stick (bothsticks.test.mjs)
    assert.ok(seen[m.id](o),`${say(m.id)} is ${m.id}`);assert.deepEqual(o.asked,[m.id]);assert.ok(o.on.includes(m.id))
    for(const k in seen)if(k!==m.id&&!(k==='charge'&&l[0]===6&&l.length>1)&&!(k==='guard'&&m.id==='glass'))assert.ok(!seen[k](o),`${say(m.id)} is ${m.id} and not ${k}`)}
})
test('a jump is a jump at once, however long you hold it, and then it is a rise, leaning or not',()=>{
  const p=met(),first=p.read([g([0,-1,0,0],0)],true);assert.ok(first.jump);assert.equal(first.rise,1);assert.equal(first.boost,false)
  const go=hold(p,.3,[0,-1,0,0],0);assert.ok(go.every(o=>o.rise===1&&!o.boost&&o.y===1),'up, and still the way you lean');assert.deepEqual(asks(go),['rise']);assert.equal(p.read([g([0,-1,0,0])],true).rise,0,'and it ends when you lift it')
  const q=met(),up=hold(q,.6,[0,0,0,0],0);assert.ok(up.every(o=>o.rise===1),'a rise never stops on its way out of the jump');assert.deepEqual(asks(up),['jump','rise']);assert.equal(q.read([g()],true).rise,0)
  const t=met(),tap=[...hold(t,.05,[0,0,0,0],0),...hold(t,1)];assert.deepEqual(asks(tap),['jump']);assert.ok(tap.filter(o=>o.rise===1).length>=6,'the shortest tap is still a jump')
})
test('the round button: leaning it dodges, still in the air it drops, and in a beating it breaks out',()=>{
  const p=met();p.over(false,false,0);const d=hold(p,.3,[1,0,0,0],1);assert.deepEqual(d[0].dodge,[1,0]);assert.ok(d[0].boost&&d[0].x===1);assert.deepEqual(asks(d),['dodge'],'on the ground, held, it stays the one dodge');assert.ok(!d.at(-1).boost)
  const w=met();w.over(false,false,AIR);const e=hold(w,.3,[1,0,0,0],1);assert.deepEqual(asks(e),['dodge','drop'],'in the air, held, the dodge becomes the dive');assert.ok(e.at(-1).rise===-1&&e.at(-1).x===1);assert.deepEqual(asks(hold((w.read([g()],true),w),.1,[1,0,0,0],1)),['dodge'],'and short it stays a dodge')
  const q=met();q.over(false,false,AIR);const o=hold(q,.3,[0,0,0,0],1);assert.ok(o.every(x=>x.rise===-1),'down at once and for as long as you hold it');assert.deepEqual(asks(o),['drop']);assert.equal(q.read([g()],true).rise,0)
  const f=met();f.over(false,false,0);const back=f.read([g([0,0,0,0],1)],true);assert.deepEqual(back.dodge,[0,-1],'on the ground, and still: a step back');assert.equal(back.rise,0)
  const h=met();h.over(false,false,AIR|HIT);const b=h.read([g([1,0,0,0],1)],true);assert.ok(b.out);assert.equal(b.dodge,null);assert.deepEqual(b.asked,['out'])
})
test('fast at the one you locked on, a click of the left stick is a step behind them; just after a launch it goes after them',()=>{
  const p=met();p.over(false,false,AIR|RUSH);p.read([g([0,-1,0,0])],true);assert.equal(p.read([g([0,-1,0,0],10)],true).power,'step');assert.equal(p.read([g([0,-1,0,0])],true).boost,false)
  const q=met();q.over(false,false,AIR|SENT);const l=[...hold(q,.05,[0,-1,0,0],10),...hold(q,.3,[0,-1,0,0])];assert.ok(l.every(o=>o.chase),'one click is enough');assert.deepEqual(asks(l),['chase']);q.over(false,false,AIR);const on=q.read([g([0,-1,0,0])],true);assert.ok(on.boost&&!on.chase,'they are out of reach: it goes on as a boost');assert.equal(q.read([g()],true).boost,false)
})
test('the heavy blow goes where the stick is, and held it waits and goes off harder when you let go',()=>{
  const way=(x,y)=>{const o=met().read([g([x,y,0,0],3)],true).stroke[1];return [Math.sign(o[0]),Math.sign(Math.round(o[1]))]}
  assert.deepEqual([way(0,0),way(0,-1),way(0,1),way(-1,0),way(1,0)],[[0,1],[0,1],[0,-1],[-1,0],[1,0]]);assert.ok(wound(aimed(0,-1,true))&&!wound(aimed(0,-1)))
  const p=met(),l=hold(p,WIND+.1,[0,0,0,0],3);assert.equal(l.filter(o=>o.stroke).length,1,'the press struck');assert.ok(l.every(o=>!o.bear&&!o.gather&&!o.lean&&!o.guard),'held, it asks for no light and lets none out');assert.deepEqual(asks(l),['heavy','wind']);const off=p.read([g()],true);assert.ok(wound(off.stroke));assert.equal(p.read([g()],true).stroke,null)
  const q=met();hold(q,WIND-.1,[0,0,0,0],3);assert.equal(q.read([g()],true).stroke,null,'let go too early, it was only the first blow')
})
const pour=(l,k)=>l.filter(k).length,shots=o=>o.power==='beam'
test('only L2 gathers light: alone, from its first picture on, for as long as it is held, and no other button ever does',()=>{
  const p=met(),l=hold(p,1,[0,0,0,0],6);assert.ok(l.every(o=>o.gather&&!o.guard&&!o.lean&&!o.power));assert.deepEqual(asks(l),['charge']);assert.equal(p.read([g()],true).gather,false)
  for(let b=0;b<18;b++)if(b!==6){const q=met(),m=hold(q,1,[0,0,0,0],b);assert.ok(m.every(o=>!o.gather&&!o.windup),'button '+b)}
})
test('L2 and then R1 is the big beam, a job of its own: the filling stops, you may move, and letting go of R1 fills you again',()=>{
  const p=met();hold(p,.5,[0,0,0,0],6);const l=hold(p,1,[.9,0,0,0],6,5);assert.deepEqual(asks(l),['windup']);assert.equal(l.filter(shots).length,1);assert.ok(l.every(o=>o.windup&&!o.gather&&o.lean&&o.x>.5));assert.ok(l.at(-1).pour&&!l[0].pour);assert.deepEqual(l[0].by.windup,[6,5])
  const back=hold(p,.3,[0,0,0,0],6);assert.ok(back.every(o=>o.gather&&!o.windup&&!o.lean),'L2 is still down, so it fills')
  const q=met();hold(q,.3,[0,0,0,0],6);hold(q,.3,[0,0,0,0],6,5);const kept=hold(q,.3,[0,0,0,0],5);assert.ok(kept.every(o=>o.windup),'L2 may be let go first');assert.ok(!q.read([g()],true).windup)
  const r=met();hold(r,.3,[0,0,0,0],5);const beam=hold(r,.3,[0,0,0,0],5,6);assert.ok(beam.every(o=>!o.windup&&o.lean),'pouring first: R1 stays the beam it was')
  const both=met().read([g([0,0,0,0],6,5)],true);assert.ok(both.windup,'both in one picture is the big beam too')
  const lane=met();lane.owned(['windup']);const theirs=[...hold(lane,.2,[0,0,0,0],6),...hold(lane,.5,[0,0,0,0],6,5)];assert.ok(!theirs.some(shots)&&theirs.at(-1).windup&&theirs.at(-1).on.includes('windup'),'a part that takes the job gets it alone')
  const safe=met();hold(safe,.3,[0,0,0,0],6);assert.ok(hold(safe,.3,[0,0,0,0],4,6,5).every(o=>!o.windup&&o.guard),'with the block up it is the quick one')
})
test('a block ends a charge at once, and what L1 and L2 do together depends on which came first',()=>{
  const p=met();hold(p,.5,[0,0,0,0],6);const both=hold(p,.5,[0,0,0,0],4,6);assert.ok(both.every(o=>o.guard&&!o.gather&&!o.bear),'charging, then L1: a block and nothing else');const left=hold(p,.3,[0,0,0,0],6);assert.ok(left.every(o=>!o.gather&&!o.guard),'the charge waits for a new press');p.read([g()],true);assert.ok(p.read([g([0,0,0,0],6)],true).gather)
  const q=met();hold(q,.3,[0,0,0,0],4);const out=hold(q,.5,[0,0,0,0],4,6);assert.ok(out.every(o=>o.bear&&!o.guard&&!o.gather),'blocking, then L2: it lets it out');assert.ok(q.read([g([0,0,0,0],6)],true).bear,'and L1 may be let go')
  const r=met().read([g([0,0,0,0],4,6)],true);assert.ok(r.bear&&!r.guard&&!r.gather,'both in one picture')
})
test('what moves you leaves the light coming in, and only a way out ends it',()=>{
  for(const [axes,b] of [[[1,0,0,0],1],[[0,-1,0,0],10]]){const p=met();p.over(false,false,AIR);hold(p,.4,axes[0]||axes[1]?axes:[0,0,0,0],6);const l=hold(p,.05,axes,6,b);assert.ok(l.every(o=>o.gather),'button '+b);assert.ok(l[0].dodge||l[0].boost);const after=hold(p,.6,[0,0,0,0],6);assert.ok(after.at(-1).gather,'button '+b+' let go')}
  const p=met();hold(p,.5,[0,-1,0,0],10);assert.ok(p.read([g([0,-1,0,0],6)],true).gather,'and a charge asked for later goes before a boost that still runs')
})
test('R1 is one quick blast in the picture it is pressed in, and kept down it pours until you let go',()=>{
  const p=met(),tap=[...hold(p,.05,[0,0,0,0],5),...hold(p,.5)];assert.equal(pour(tap,shots),1);assert.ok(shots(tap[0]),'it waits for nothing');assert.equal(pour(tap,o=>o.pour),0)
  const l=hold(p,1,[0,0,0,0],5);assert.equal(pour(l,shots),1,'the room asks for the next ones, when the law can take them');assert.ok(l.every(o=>o.lean));assert.ok(Math.abs(l.findIndex(o=>o.pour)/60-HOLD)<=1/60+1e-9);assert.ok(l.at(-1).pour);assert.equal(p.read([g()],true).pour,false)
  const q=met(),m=[...hold(q,.5,[0,0,0,0],6),...hold(q,.3,[0,0,0,0],6,5)];assert.equal(pour(m,shots),1,'and out of a charge')
})
test('R2 is only the hand: near or far the press takes hold in the very picture it comes in, once, and nothing else opens on it',()=>{
  // This button used to be a wheel of moves when nobody was close, so a grab there had to wait for tap or hold. R2 is only the hand.
  for(const how of [0,AIR,AIR|HIT]){const p=met();p.over(false,false,how);const l=hold(p,1,[0,0,0,0],7);assert.equal(l[0].power,'hurl','no waiting');assert.deepEqual(asks(l),['grab']);assert.equal(pour(l,o=>o.power),1);assert.ok(l.every(o=>o.hand&&!o.wheel&&o.on.includes('grab')),'down is holding on');const off=p.read([g()],true);assert.ok(!off.hand&&!off.power,'letting go is no second press')}
  for(const [b,what] of [[2,o=>o.stroke==='next'],[3,o=>Array.isArray(o.stroke)],[0,o=>o.jump],[1,o=>o.rise===-1],[12,o=>o.act==='give'],[11,o=>o.lock]]){const p=met();hold(p,.3,[0,0,0,0],7);let o=p.read([g([0,0,0,0],7,b)],true);
    assert.ok(what(o)&&o.hand&&!o.cast&&!o.power,'button '+b+' is itself with the hand closed')}
})
test('under L2 stand your three powers, the long hand, the blade, the camera and the next three, and the light waits only for what drinks it',()=>{
  const with_=(b,s=.05)=>{const p=met();hold(p,.3,[0,0,0,0],6);return hold(p,s,[0,0,0,0],6,b)},one=b=>with_(b)[0]
  assert.ok(one(2).cast);assert.equal(one(3).power,'well');assert.equal(one(0).power,'step');assert.ok(one(1).rise===-1&&!one(1).blade,'Circle is still the way out: in the air and still that is down');{const p=met();hold(p,.3,[1,0,0,0],6);assert.deepEqual(p.read([g([1,0,0,0],6,1)],true).dodge,[1,0])};for(const b of [0,2,3])assert.ok(!one(b).jump&&!one(b).stroke,'and nothing of what the button does alone')
  const far=with_(7,.5),grown=far.slice(-6);assert.ok(grown.every(o=>o.reach&&!o.gather&&!o.hand&&!o.power));assert.deepEqual(asks(far),['home','reach']);assert.deepEqual(far.find(o=>o.asked.includes('reach')).by.reach,[6,7]) // a tap is your blade (bladecall.test.mjs)
  for(const [b,id,act] of [[12,'blade','give'],[13,'view','ask'],[15,'powerSetNext','join'],[14,'powerSetPrevious','tag']]){const l=with_(b,1);assert.deepEqual(asks(l),[id]);assert.ok(l.every(o=>o.act!==act),'the arrow alone is another job')}
  const p=met(),l=hold(p,.5,[0,0,0,0],6);assert.ok(l.every(o=>o.wheel&&o.gather),'the names show as soon as it is down');assert.equal(p.read([g()],true).wheel,false)
  const q=met();hold(q,.3,[0,0,0,0],4);assert.ok(hold(q,.3,[0,0,0,0],4,6).every(o=>!o.wheel),'blocking first, L2 lets it out instead')
  const s=met();hold(s,.3,[0,0,0,0],6);hold(s,.3,[0,0,0,0],6,7);assert.ok(s.read([g([0,0,0,0],7)],true).reach,'L2 may be let go first')
})
test('L1 and X are the flash step as well, and what is held under a block is still itself',()=>{
  const p=met();hold(p,.2,[0,0,0,0],4);const o=p.read([g([0,0,0,0],4,0)],true);assert.equal(o.power,'step');assert.deepEqual(o.by.step,[4,0]);assert.equal(o.jump,false);assert.equal(o.guard,true)
  const q=met();hold(q,.2,[0,0,0,0],4);assert.equal(q.read([g([0,0,0,0],4,2)],true).stroke,'next')
})
test('whichever two buttons are down, in either order, none of them does two things and a job never comes twice',()=>{
  const one=['jump','dodge','stroke','power','cast','act','lock','sheet','menu','chat','view','leave','wish','out','drop']
  for(let a=0;a<18;a++)for(let b=0;b<18;b++)if(a!==b&&a!==16&&b!==16)for(const how of [AIR,0]){const p=met();p.over(false,false,how);const l=[...hold(p,.05,[0,0,0,0],a),...hold(p,.05,[0,0,0,0],a,b)]
    const ids=asks(l);assert.equal(new Set(ids).size,ids.length,`${a} then ${b}: ${ids}`);assert.ok(ids.length<=(a===7&&b===6?3:2),`${a} then ${b}: ${ids}`) // R2 a breath before L2 is a hand first, and then both of them
    for(const o of l){assert.ok(!(o.gather&&(o.guard||o.bear)),`${a},${b}`);assert.ok(!(o.guard&&o.bear),`${a},${b}`);assert.ok(one.filter(k=>o[k]).length<=(o.asked.length||1)+(o.drop?1:0)+1,`${a},${b}: ${one.filter(k=>o[k])}`)}}
})
test('a layout of your own moves the job, its sign and its hints, and ours comes back with one word',()=>{
  const mine=layoutOf({alone:{r1:'charge'}});const p=met();p.layout=mine;assert.ok(p.read([g([0,0,0,0],5)],true).gather);p.read([g()],true);assert.equal(p.read([g([0,0,0,0],6)],true).power,'beam');p.read([g()],true);assert.equal(say('charge'),'L2','nobody else is changed')
  p.layout=null;assert.equal(p.layout,LAYOUT);assert.ok(p.read([g([0,0,0,0],6)],true).gather)
  const q=met();q.layout=layoutOf({alone:{r2:'guard',l1:'grab'}});q.over(false,false,AIR);hold(q,.3,[0,0,0,0],4);assert.equal(q.read([g([0,0,0,0],4)],true).hand,true,'the hand goes where you put it');q.read([g()],true);assert.ok(q.read([g([0,0,0,0],7)],true).guard)
})
test('with the camera button kept down the right stick zooms instead of tilting, and still turns',()=>{
  const p=met();hold(p,.1,[0,0,0,0],6);const z=p.read([g([0,0,0,-1],6,13)],true);assert.ok(z.zoom<-.9);assert.equal(z.look[1],0);const t=p.read([g([0,0,1,0],6,13)],true);assert.equal(t.zoom,0);assert.ok(t.look[0]>0);p.read([g()],true);assert.equal(p.read([g([0,0,0,-1])],true).zoom,0)
})
test('a stick thrown to one side asks for the next one over there, once; a slow turn never does',()=>{
  const p=met();assert.equal(p.read([g([0,0,1,0])],true).target,1);assert.ok(hold(p,.5,[0,0,1,0]).every(o=>o.target===0));p.read([g()],true);assert.equal(p.read([g([0,0,-1,0])],true).target,-1)
  const q=met();for(let i=0;i<=30;i++)assert.equal(q.read([g([0,0,i/30,0])],true).target,0)
})
test('a job somebody else does by name is only asked for, and its stand-in stays away',()=>{
  const p=met();p.owned(['jump','dodge']);const j=p.read([g([0,0,0,0],0)],true);assert.ok(j.jump);assert.equal(j.rise,0);p.read([g()],true);const d=p.read([g([1,0,0,0],1)],true);assert.deepEqual(d.dodge,[1,0]);assert.equal(d.boost,false)
})
test('L2 pressed in the same picture counts, and letting it go first changes nothing',()=>{
  const p=met(),a=p.read([g([0,0,0,0],6,12)],true);assert.equal(a.blade,true);assert.equal(a.act,null);assert.equal(a.power,null)
  const b=p.read([g([0,0,0,0],12)],true);assert.equal(b.blade,true,'still the same blade');assert.equal(b.act,null);p.read([g()],true);assert.equal(p.read([g([1,0,0,0],12)],true).act,'give')
})
test('let it out, then strike: the block may be let go and the light stays out',()=>{
  const p=met();p.read([g([0,0,0,0],4)],true);p.read([g([0,0,0,0],4,6)],true);const o=p.read([g([0,0,0,0],6,2)],true);assert.equal(o.bear,true);assert.equal(o.stroke,'next');assert.equal(o.guard,false)
})
test('a page over the fight: directions, pick and back, and no move at all',()=>{
  const p=makePad();p.read([g()],true);p.read([g([0,-1,0,0])],true);p.over(true);const nav=(axes,...d)=>p.read([g(axes,...d)],true).nav
  const o=p.read([g([0,-1,0,0],0,2)],true);assert.equal(o.active,false);assert.equal(o.stroke,null);assert.equal(o.y,0);assert.ok(o.nav.includes('pick')&&o.nav.includes('north'))
  nav([0,0,0,0]);assert.deepEqual(nav([0,0,0,0],13),['south']);assert.deepEqual(nav([0,0,0,0],13),[]);let more=0;for(let i=0;i<60;i++)more+=nav([0,0,0,0],13).length;assert.ok(more>4&&more<8,'kept down it goes on, '+more);nav([0,0,0,0]);assert.deepEqual(nav([0,0,0,0],1),['back'])
  p.over(false,false,AIR);const after=p.read([g([0,0,0,0],1)],true);assert.equal(after.rise,0,'the press that closed the page is not a dive');p.read([g()],true);assert.equal(p.read([g([0,0,0,0],1)],true).rise,-1)
})
test('with the chat open the thumbs talk and the fingers fight',()=>{
  const p=makePad();p.read([g()],true);p.over(false,true);const o=p.read([g([0,-1,0,0],0,5)],true);assert.deepEqual(o.nav,['pick']);assert.equal(o.rise,0);assert.equal(o.power,'beam');assert.equal(o.y,1);p.read([g()],true);assert.equal(p.read([g([0,0,0,0],17)],true).chat,true)
})
test('one press is one of it, however long it is held',()=>{
  const p=makePad(),n={};p.read([g()],true);for(let i=0;i<50;i++){const o=p.read([g([0,0,0,0],5,8,9,17)],true);for(const k of ['sheet','menu','chat'])n[k]=(n[k]??0)+(o[k]?1:0);n.beam=(n.beam??0)+(o.power==='beam'?1:0);assert.ok(o.lean)}
  assert.deepEqual(n,{sheet:1,menu:1,chat:1,beam:1})
})

// ---- the odd controllers a first night brings
test('two powers pressed together both happen, one after the other',()=>{
  for(const both of [[0,3],[0,2],[2,3],[0,2,3]]){const p=met(),got=[];for(let i=0;i<20;i++){const o=p.read([g([0,0,0,0],...(i<6?[6,...both]:[]))],true);if(o.power||o.cast){got.push(o.power??'cast');assert.ok(o.active)}}
    assert.deepEqual(got.sort(),both.map(i=>({0:'step',2:'cast',3:'well'})[i]).sort())}
})
test('a second power waits long enough for a step of the law to take the first, even at 360 pictures a second',()=>{
  const p=met(),at=[];for(let i=0;i<20;i++)if(p.read([g([0,0,0,0],6,0,3)],true,1/360).power)at.push(i)
  assert.equal(at.length,2);assert.ok((at[1]-at[0])/360>=1/120)
})
test('powers left waiting do not go off in the next place or on the next controller',()=>{
  const p=makePad();p.read([g()],true);p.read([g([0,0,0,0],6,0,3)],true);p.read([],true);for(let i=0;i<9;i++)assert.equal(p.read([g()],true).power,null)
})
test('unplugged with a button down, the same button works after plugging in',()=>{
  const p=makePad();p.read([g()],true);assert.equal(p.read([g([0,0,0,0],5)],true).power,'beam');p.read([null],true);assert.equal(p.live,null);p.read([g()],true);assert.equal(p.read([g([0,0,0,0],5)],true).power,'beam')
})
test('no stick asks for more than all the way',()=>{
  const p=makePad(),o=p.read([g([5,-9,10,0],3)],true);assert.ok(Math.abs(Math.hypot(o.x,o.y)-1)<1e-9,'a corner is as far as an edge, never farther');assert.ok(o.stroke.flat().every(v=>Math.abs(v)<=2))
  for(const v of [NaN,Infinity,-Infinity,'1',null])for(const n of Object.values(makePad().read([g([v,v,v,v])],true)))assert.ok(typeof n!=='number'||Math.abs(n)<=1)
})
test('a device in the first seat that never moves does not hide the controller in your hands',()=>{
  const dead=g(),stuck=g([0,0,-1,1],3)
  for(const first of [dead,stuck]){const p=makePad();p.read([first,g()],true);p.read([first,g([0,-1,0,0])],true);assert.equal(p.read([first,g([0,-1,0,0])],true).y,1,'the stick you push flies');assert.equal(p.read([first,g([0,0,0,0],5)],true).power,'beam')}
  const d=makePad();d.read([dead,g()],false);assert.equal(d.read([dead,g([0,0,0,0],0)],false).hold,true,'and it can hold the pin')
})
test('a worn stick that hovers halfway never takes the game from the controller in your hands',()=>{
  const p=makePad();p.read([g(),g()],true);p.read([g(),g([0,-1,0,0])],true);let lost=0
  for(let i=0;i<60;i++)if(p.read([g([i%2?.49:.52,0,0,0]),g([0,-1,0,0])],true).y!==1)lost++
  assert.equal(lost,0);p.read([g([0,1,0,0]),g()],true);assert.equal(p.read([g([0,1,0,0]),g()],true).y,-1,'a full push does take it')
})
test('two controllers in two pairs of hands never fire a held button twice',()=>{
  const p=makePad();let beams=0;p.read([g(),g()],true);for(let i=0;i<40;i++)if(p.read([g([0,0,0,0],5),g([i%2?1:0,0,0,0])],true).power==='beam')beams++
  assert.equal(beams,1)
})
test('a stick is round: a small push is a small move, a slant stays a slant, and nothing jumps',()=>{
  const p=makePad();assert.deepEqual(stick(.1,.09),[0,0]);const just=stick(.16,0)[0];assert.ok(just>0&&just<.03,'it starts from nothing')
  const [x,y]=stick(.9,.1);near(y/x,1/9,.001,'slant');assert.equal(stick(1,0)[0],1);near(Math.hypot(...stick(1,1)),1,1e-9)
  const a=p.read([g([.12,-.7,0,0])],true);assert.ok(a.x>0,'a lean of a few degrees is still a lean');near(a.x/a.y,.12/.7,.001)
})
test('a worn stick rests where it rests: after a second it neither flies nor turns, and all the way is still all the way',()=>{
  const p=makePad(),tired=[.22,-.18,-.2,.1];let o;for(let i=0;i<150;i++)o=p.read([g(tired)],true,1/60)
  assert.deepEqual([o.x,o.y,...o.look],[0,0,0,0]);assert.equal(o.active,false);assert.equal(p.read([g([1,0,0,0])],true).x>.97,true);assert.equal(p.read([g([-1,0,0,0])],true).x<-.97,true)
  const r=rested();for(let i=0;i<200;i++)settle(r,.5,0,1/60);assert.deepEqual(r.mid,[0,0],'half a push is somebody pushing');for(let i=0;i<200;i++)settle(r,.2+.02*Math.sin(i),0,1/60);assert.deepEqual(r.mid,[0,0],'a thumb is never that still')
  const q=makePad();q.read([g([.45,0,0,0])],true);assert.ok(q.centre());assert.equal(q.read([g([.45,0,0,0])],true).x,0,'asked for, it believes a stick that rests far out');q.read([g([1,0,0,0])],true);assert.equal(q.centre(),false,'but never one that is being pushed')
})
test('however fast you look, you never strike',()=>{
  const p=makePad();p.read([g()],true);for(let i=0;i<40;i++){const o=p.read([g([0,0,i%2?1:-1,0])],true);assert.equal(o.stroke,null);assert.ok(Math.abs(o.look[0])>1)}
})
test('looking to one side never bends a blow: the right stick is the view and nothing else',()=>{
  const p=met();assert.equal(p.read([g([0,0,-1,0],2)],true).stroke,'next');p.read([g()],true);assert.deepEqual(p.read([g([0,0,-1,0],3)],true).stroke,aimed(0,0))
})
test('half a push aims, a whole one turns, and holding it turns faster',()=>{
  const p=makePad();p.read([g()],true);const half=p.read([g([0,0,.55,0])],true).look[0],whole=p.read([g([0,0,1,0])],true).look[0];assert.ok(half<whole*.35,`${half} ${whole}`)
  let last=0;for(let i=0;i<60;i++)last=p.read([g([0,0,1,0])],true).look[0];near(last/whole,1.5,.01);assert.ok(p.read([g()],true).look[0]===0)
})
test('one click goes the way the stick points, at once, and lasts until the stick is back in the middle',()=>{
  const p=met(),click=p.read([g([0,-1,0,0],10)],true);assert.ok(click.boost);assert.deepEqual(click.asked,['boost']);const on=hold(p,1,[0,-1,0,0]);assert.ok(on.every(o=>o.boost&&o.on.includes('boost')),'the button is up, the stick is not');assert.deepEqual(asks(on),[])
  assert.equal(p.read([g()],true).boost,false);assert.equal(p.read([g([0,-1,0,0])],true).boost,false,'and it does not come back by itself')
  const q=met();for(const o of [...hold(q,.5,[0,0,0,0],10),...hold(q,.2,[0,-1,0,0],10)]){assert.ok(!o.boost);assert.deepEqual(o.asked,[])}
  const r=met();r.read([g([0,0,0,0],10)],true);assert.ok(r.read([g([0,-1,0,0],10)],true).boost,'a click one breath before the push still counts')
})
test('clicked again while it lasts it is a new boost, another way, so a wall can be kicked off',()=>{
  const p=met();hold(p,.05,[0,-1,0,0],10);hold(p,.4,[0,-1,0,0]);const again=p.read([g([1,0,0,0],10)],true);assert.deepEqual(again.asked,['boost']);assert.ok(again.boost&&again.x===1)
})
test('on the ground a boost turns into a run, off the edge it is a boost again, and there is never both',()=>{
  const p=met();p.over(false,false,0);const l=[...hold(p,.05,[0,-1,0,0],10),...hold(p,.5,[0,-1,0,0])];assert.deepEqual(asks(l),['boost','run']);assert.ok(l.every(o=>o.boost));assert.deepEqual(l[0].on,['boost']);assert.deepEqual(l.at(-1).on,['run']);assert.ok(Math.abs((l.findIndex(o=>o.on.includes('run')))/60-HOLD)<=1/60+1e-9)
  p.over(false,false,AIR);assert.deepEqual(p.read([g([0,-1,0,0])],true).on,['boost']);p.over(false,false,0);p.read([g([0,-1,0,0])],true);p.over(true);p.read([g([0,-1,0,0])],true);p.over(false,false,0);assert.equal(p.read([g([0,-1,0,0])],true).boost,false,'a page ends it')
})
test('every job on the screen is named as it is on the controller in your hands',()=>{
  assert.equal(padNames('DualSense Wireless Controller').beam,'R1');assert.equal(padNames('Xbox Wireless Controller').beam,'RB');assert.equal(padNames('').guard,'L1');assert.equal(padNames('').grab,'R2');assert.equal(padNames('').hurl,'L2 + R2','what the fight calls so brings a blade home');assert.equal(padNames('').gather,'L2');assert.equal(padNames('').city,'L2 + □')
  for(const id of ['DualSense Wireless Controller','Xbox Wireless Controller'])for(const k of ['gather','guard','beam','well','hurl','city','grab','bear','strike','step','rise','fall','ask','give','tag','join'])assert.ok(padNames(id)[k],id+' '+k)})
