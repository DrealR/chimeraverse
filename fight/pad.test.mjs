import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {makePad,stick,padNames} from './pad.mjs'
const g=(axes=[0,0,0,0],...down)=>({connected:true,axes,buttons:Array.from({length:18},(_,i)=>({pressed:down.includes(i)}))})
test('any button on the controller holds the pin, and letting go lets go',()=>{
  const p=makePad();assert.equal(p.read([g()],false).hold,null);assert.equal(p.read([g([0,0,0,0],3)],false).hold,true);assert.equal(p.read([g([0,0,0,0],3)],false).hold,null);assert.equal(p.read([g()],false).hold,false)
})
test('the press that opened the door is not a move inside it',()=>{
  const p=makePad();p.read([g([0,0,0,0],0)],false);const a=p.read([g([0,0,0,0],0)],true);assert.equal(a.active,false);assert.equal(a.boost,false);p.read([g()],true);assert.equal(p.read([g([0,0,0,0],0)],true).boost,true)
})
test('a thumb that never leaves the button that opened the door still flies with the other hand',()=>{
  const p=makePad();p.read([g([0,0,0,0],0)],false);p.read([g([0,0,0,0],0)],true)
  const a=p.read([g([0,-1,0,0],0)],true);assert.equal(a.y,1,'the stick flies');assert.equal(a.active,true);assert.equal(a.boost,false,'the old press is still only the old press')
  const b=p.read([g([0,-1,0,0],0,1)],true);assert.equal(b.guard,true,'a new button counts');assert.equal(b.boost,false)
  p.read([g([0,-1,0,0],1)],true);assert.equal(p.read([g([0,-1,0,0],0,1)],true).boost,true,'lifted and pressed again, it is a move')
})
test('a controller speaks for itself: no key or finger has to go first',()=>{
  const p=makePad();for(const [axes,down] of [[[0,-1,0,0],[]],[[0,0,0,0],[7]],[[0,0,0,0],[1]],[[0,0,1,0],[]],[[0,0,0,0],[3]]]){p.read([g()],true);assert.equal(p.read([null,g(axes,...down)],true).active,true)}
  assert.equal(p.read([g([.1,-.1,.05,0])],true).active,false,'a tired stick is not a hand')
})
test('one flick is one strike, one press is one power',()=>{
  const p=makePad();assert.ok(p.read([g([0,0,1,0])],true).stroke);assert.equal(p.read([g([0,0,1,0])],true).stroke,null);p.read([g()],true);assert.ok(p.read([g([0,0,0,-1])],true).stroke)
  assert.equal(p.read([g([0,0,0,0],3)],true).power,'beam');assert.equal(p.read([g([0,0,0,0],3)],true).power,null)
})
test('no controller, a broken one or an unplugged one is quiet',()=>{const p=makePad();for(const x of [undefined,[],[null],[{connected:false}],[{connected:true,axes:[],buttons:[]}]])assert.equal(p.read(x,true).active,false)})
test('the game reads the controller every frame, before it asks whose turn it is',()=>{
  const s=readFileSync(new URL('./play.mjs',import.meta.url),'utf8'),hands=s.slice(s.indexOf('function hands('),s.indexOf('return out',s.indexOf('function hands(')))
  assert.match(s,/readPad\(\)/);assert.ok(!hands.includes('getGamepads'));assert.ok(!/ControlLeft/.test(s),'Ctrl and W together close the tab on Windows')
  const h=readFileSync(new URL('./index.html',import.meta.url),'utf8');for(const d of ['rise','fall'])assert.match(h,new RegExp(`data-do="${d}"`))
})
// The odd controllers a first night brings.
const odd=(axes,...down)=>({...g(axes,...down),mapping:''})
test('unplugged in the middle of a flick, the first flick after plugging in still lands',()=>{
  const p=makePad();assert.ok(p.read([g([0,0,1,0])],true).stroke);p.read([],true);assert.ok(p.read([g([0,0,1,0])],true).stroke)
  p.read([null],true);p.read([g()],true);assert.ok(p.read([g([0,0,0,1])],true).stroke)
})
test('two powers pressed together both happen, one after the other',()=>{
  for(const both of [[2,3],[3,5],[4,5],[2,3,4,5]]){const p=makePad(),got=[];p.read([g()],true);for(let i=0;i<20;i++){const o=p.read([g([0,0,0,0],...(i<6?both:[]))],true);if(o.power){got.push(o.power);assert.ok(o.active)}}
    assert.deepEqual(got.sort(),both.map(i=>({2:'hurl',3:'beam',4:'step',5:'well'})[i]).sort())}
})
test('a second power waits long enough for a step of the law to take the first, even at 360 pictures a second',()=>{
  const p=makePad(),at=[];p.read([g()],true);for(let i=0;i<20;i++)if(p.read([g([0,0,0,0],2,3)],true).power)at.push(i)
  assert.equal(at.length,2);assert.ok((at[1]-at[0])/360>=1/120)
})
test('powers left waiting do not go off in the next place or on the next controller',()=>{
  const p=makePad();p.read([g()],true);p.read([g([0,0,0,0],2,3)],true);p.read([],true);for(let i=0;i<9;i++)assert.equal(p.read([g()],true).power,null)
})
test('no stick asks for more than all the way',()=>{
  const o=makePad().read([g([5,-9,10,0])],true);assert.ok(Math.abs(Math.hypot(o.x,o.y)-1)<1e-9,'a corner is as far as an edge, never farther');assert.ok(o.stroke.flat().every(v=>Math.abs(v)<=1))
  for(const v of [NaN,Infinity,-Infinity,'1',null])for(const n of Object.values(makePad().read([g([v,v,v,v])],true)))assert.ok(typeof n!=='number'||Math.abs(n)<=1)
})
test('a device in the first seat that never moves does not hide the controller in your hands',()=>{
  const dead=g(),stuck=g([0,0,-1,1],4)
  for(const first of [dead,stuck]){const p=makePad();p.read([first,g()],true);p.read([first,g([0,-1,0,0])],true);assert.equal(p.read([first,g([0,-1,0,0])],true).y,1,'the stick you push flies');assert.equal(p.read([first,g([0,0,0,0],3)],true).power,'beam')}
  const d=makePad();d.read([dead,g()],false);assert.equal(d.read([dead,g([0,0,0,0],0)],false).hold,true,'and it can hold the pin')
})
test('a worn stick that hovers halfway never takes the game from the controller in your hands',()=>{
  const p=makePad();p.read([g(),g()],true);p.read([g(),g([0,-1,0,0])],true);let lost=0
  for(let i=0;i<60;i++)if(p.read([g([i%2?.49:.52,0,0,0]),g([0,-1,0,0])],true).y!==1)lost++
  assert.equal(lost,0);p.read([g([0,1,0,0]),g()],true);assert.equal(p.read([g([0,1,0,0]),g()],true).y,-1,'a full push does take it')
})
test('two controllers in two pairs of hands never fire a held button twice',()=>{
  const p=makePad();let beams=0;p.read([g(),g()],true);for(let i=0;i<40;i++)if(p.read([g([0,0,0,0],3),g([i%2?1:0,0,0,0])],true).power==='beam')beams++
  assert.equal(beams,1)
})
test('a controller the browser cannot name: triggers that rest at the end are not a flick',()=>{
  // DualShock in Firefox: left x y, right x, L2, R2, right y. Xbox in Firefox on Linux: left x y, LT, right x y, RT.
  for(const [rest,right] of [[[0,0,0,-1,-1,0],2],[[0,0,-1,0,0,-1],3]]){
    const p=makePad();for(let i=0;i<5;i++){const o=p.read([odd(rest)],true);assert.equal(o.stroke,null);assert.equal(o.active,false,'nobody is touching it')}
    const push=[...rest];push[right]=1;const o=p.read([odd(push)],true);assert.ok(o.stroke,'the right stick still strikes');assert.ok(o.stroke[1][0]>.9&&Math.abs(o.stroke[1][1])<.1)
    const [L,R]=rest.map((v,i)=>v===-1?i:-1).filter(i=>i>=0),pull=i=>{const a=[...rest];a[i]=1;return p.read([odd(a)],true).rise};assert.equal(pull(R),1);assert.equal(pull(L),-1)
  }
})

const near=(a,b,e=.02,why)=>assert.ok(Math.abs(a-b)<=e,`${why??''} ${a} is not ${b}`)
test('a stick is round: a small push is a small move, a slant stays a slant, and nothing jumps',()=>{
  const p=makePad();assert.deepEqual(stick(.1,.09),[0,0]);const just=stick(.16,0)[0];assert.ok(just>0&&just<.03,'it starts from nothing')
  const [x,y]=stick(.9,.1);near(y/x,1/9,.001,'slant');assert.equal(stick(1,0)[0],1);near(Math.hypot(...stick(1,1)),1,1e-9)
  const a=p.read([g([.12,-.7,0,0])],true);assert.ok(a.x>0,'a lean of a few degrees is still a lean');near(a.x/a.y,.12/.7,.001)
})
const v=(axes,values)=>({connected:true,mapping:'standard',axes,buttons:Array.from({length:18},(_,i)=>({pressed:(values[i]??0)>.5,value:values[i]??0}))})
test('glide: however fast you look, you never strike',()=>{
  const p=makePad({glide:true});p.read([g()],true);for(let i=0;i<40;i++){const o=p.read([g([0,0,i%2?1:-1,0])],true);assert.equal(o.stroke,null);assert.ok(Math.abs(o.look[0])>1)}
})
test('glide: the right trigger strikes once a pull, where you point',()=>{
  const p=makePad({glide:true});p.read([g()],true);assert.equal(p.read([v([0,0,0,0],{7:.4})],true).stroke,'next');assert.equal(p.read([v([0,0,0,0],{7:1})],true).stroke,null);p.read([g()],true)
  assert.deepEqual(p.read([v([0,0,-1,0],{7:1})],true).stroke[1].map(x=>+x.toFixed(2)),[-1,0,.11])
})
test('glide: half a push aims, a whole one turns, and holding it turns faster',()=>{
  const p=makePad({glide:true});p.read([g()],true);const half=p.read([g([0,0,.55,0])],true).look[0],whole=p.read([g([0,0,1,0])],true).look[0];assert.ok(half<whole*.35,`${half} ${whole}`)
  let last=0;for(let i=0;i<60;i++)last=p.read([g([0,0,1,0])],true).look[0];near(last/whole,1.5,.01);assert.ok(p.read([g()],true).look[0]===0)
})
test('glide: one click runs until you let the stick go',()=>{
  const p=makePad({glide:true});p.read([g()],true);assert.equal(p.read([g([0,-1,0,0],10)],true).boost,true);assert.equal(p.read([g([0,-1,0,0])],true).boost,true)
  assert.equal(p.read([g()],true).boost,false);assert.equal(p.read([g([0,-1,0,0])],true).boost,false)
})
test('glide: every job has a button, and charge is one you hold',()=>{
  const p=makePad({glide:true}),one=(...b)=>{p.read([g()],true);p.read([g()],true);p.read([g()],true);return p.read([g([0,0,0,0],...b)],true)}
  assert.equal(one(4).gather,true);assert.equal(one(6).guard,true);assert.equal(one(0).rise,1);assert.equal(one(1).rise,-1)
  for(const [b,k] of [[5,'beam'],[11,'step'],[2,'hurl'],[3,'well']])assert.equal(one(b).power,k);assert.equal(one(9).leave,true);assert.equal(one(5).lean,true)
})
test('glide: the small button on the left changes the camera, once a press, and only the right one leaves',()=>{
  const p=makePad({glide:true}),one=(...b)=>p.read([g([0,0,0,0],...b)],true);p.read([g()],true);const a=one(8);assert.equal(a.view,true);assert.equal(!!a.leave,false);assert.ok(!one(8).view,'held');one();assert.equal(one(8).view,true);one();const c=one(9);assert.equal(c.leave,true);assert.ok(!c.view)})
test('glide: the touchpad opens and closes the chat, once a press',()=>{
  const p=makePad({glide:true});p.read([g()],true);assert.equal(p.read([g([0,0,0,0],17)],true).chat,true);assert.ok(!p.read([g([0,0,0,0],17)],true).chat);assert.ok(!p.read([g()],true).chat)})
test('every job on the screen is named as it is on the controller in your hands',()=>{
  assert.equal(padNames('DualSense Wireless Controller').beam,'R1');assert.equal(padNames('Xbox Wireless Controller').beam,'RB')
  for(const id of ['DualSense Wireless Controller','Xbox Wireless Controller'])for(const k of ['gather','guard','beam','well','hurl','step','rise','fall','leave','ask','give'])assert.ok(padNames(id)[k],id+' '+k)})
test('the hurling button says how long it is held, and with the guard up holding it lets go while a tap still hurls',()=>{
  for(const glide of [true,false]){const p=makePad({glide}),b=2;if(!glide)continue;p.read([g()],true);const one=p.read([g([0,0,0,0],b)],true);assert.equal(one.take,true);assert.equal(one.power,'hurl');assert.equal(p.read([g([0,0,0,0],b)],true).take,true);assert.equal(p.read([g()],true).take,false)}
  const p=makePad({glide:true}),step=(...d)=>p.read([g([0,0,0,0],...d)],true,1/60);p.read([g()],true);step(6)
  const seen=[];for(let i=0;i<30;i++)seen.push(step(6,2));assert.equal(seen.filter(o=>o.let).length,1,'once');assert.ok(seen.findIndex(o=>o.let)>14);assert.ok(seen.every(o=>!o.take&&(!o.power||o.let)),'it neither hurls nor calls meanwhile');for(let i=0;i<5;i++)assert.equal(step(6).power,null)
  step(6,2);step(6,2);const after=[step(6),step(6),step(6)];assert.ok(after.some(o=>o.power==='hurl'),'a tap hurls')
})
