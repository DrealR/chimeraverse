// The table a fighter decides by. Everything in it can be read off the screen, and it is better than guessing.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,price,FULL} from './arena.mjs'
import {options,pick,score,KINDS,COLUMNS,past,first,reaching} from './choose.mjs'
const still=()=>.5,len=a=>Math.hypot(...a),sub=(a,b)=>a.map((x,i)=>x-b[i])
const me=o=>({i:0,x:[0,60,0],charge:2e7,plates:.9,armed:true,one:false,free:true,guards:true,grabs:true,empty:true,calls:true,...o}),them=o=>({i:1,x:[60,60,0],armed:true,needs:false,swings:false,guards:false,down:false,pulls:-1,...o})
const saber=(x,o)=>({n:0,x,kind:'saber',owner:0,...o}),lay=(m,t,things=[])=>options({me:me(m),them:them(t),things,prices:price,full:FULL}),chosen=(rows,k)=>pick(rows,KINDS[k],still).key
const put=(f,x)=>{f.x=[...x];f.v=[0,0,0];f.p=[0,0,0]}

test('every line has every column, and no number that is not a number',()=>{
  for(const far of [0,1e-9,5,60,400])for(const charge of [0,1e6,4e7])for(const armed of [true,false]){
    const rows=lay({charge,armed,plates:far?.5:0},{x:[far,60,0],armed:!armed,needs:armed,swings:true,guards:true,pulls:0},[saber([far/2,0,0]),{n:3,x:[1,1,1],kind:'hand',owner:0,side:1},{n:4,x:[1,1,1],kind:'hand',owner:1,side:0}])
    assert(rows.length>0);for(const r of rows){for(const c of COLUMNS)assert(Number.isFinite(r[c])&&r[c]>=0,`${r.key} ${c} ${r[c]}`);assert(r.chance<=1&&r.light<=charge/FULL+1e-9,'it never plans what it cannot pay for');assert.notEqual(r.thing,4,'nobody wants another one’s hand')}
    assert.equal(rows.some(r=>r.key==='beam'),far>16&&charge>=price.beam)
  }
})
test('tired, unarmed and with them close, nobody walks past them to the saber',()=>{
  for(const k of [0,1]){const rows=lay({armed:false,charge:1.5e6,plates:.45},{x:[7,60,0],swings:true},[saber([26,60,0])]);assert(!['fetch','call'].includes(chosen(rows,k)),chosen(rows,k))}
})
test('with a clear and short way to it, everybody goes for the saber or calls it',()=>{
  for(const k of [0,1])for(const charge of [1.5e6,2e7]){const rows=lay({armed:false,charge},{x:[80,60,0]},[saber([-14,60,3])]);assert(['fetch','call'].includes(chosen(rows,k)),chosen(rows,k))}
})
test('the bold one still tries where the careful one looks after itself',()=>{
  let bold=0,careful=0;for(let d=6;d<60;d+=3)for(let s=8;s<70;s+=4){const rows=lay({armed:false,charge:1e7,plates:.6},{x:[d,60,0],swings:true},[saber([s,55,9])]),go=k=>['fetch','call'].includes(chosen(rows,k));bold+=go(0);careful+=go(1)}
  assert(bold>careful,`${bold} ${careful}`)
})
test('who has a saber stands between, or takes the other one’s, when the other has none',()=>{
  const rows=lay({grabs:false,charge:1e7,free:false},{armed:false,needs:true,x:[50,60,0]},[saber([20,10,0],{n:1,owner:1})]);for(const k of [0,1])assert(['between','take','steal'].includes(chosen(rows,k)),chosen(rows,k))
})
test('the way past somebody counts for less than a clear way',()=>{
  assert(past([0,0,0],[40,0,0],[20,0,2])<.3);assert.equal(past([0,0,0],[40,0,0],[-5,0,0]),1);assert.equal(past([0,0,0],[40,0,0],[20,30,0]),1);assert(first(1,2)>.9&&first(2,1)<.1);assert(reaching(50)>reaching(5))
  assert(score({gives:1,chance:1,harm:0,light:0,time:0},KINDS[0])>score({gives:1,chance:.2,harm:1,light:.5,time:1},KINDS[0]))
})
test('nobody knows where a saber went that they did not see',()=>{
  const a=arena({seed:5,city:'sky',minds:[true,true],whole:true,might:true,grabs:true,dives:true,drops:true}),D=a.arms(),t=D.things[1],f=a.s.f[0];put(f,[-13,70,0]);put(a.s.f[1],[20,70,0]);D.part(t,[-1,0,0],0,'let',1);t.x=[-70,70,0];t.v=[0,0,0];t.age=5
  let known=false;for(let i=0;i<20;i++){put(f,[-13,70,0]);f.face=[1,0,0];t.x=[-70,70,0];a.step([null,null]);known||=a.knows(0).includes(1)}assert(!known,'it is behind them')
  for(let i=0;i<20&&!known;i++){put(f,[-13,70,0]);f.face=[-1,0,0];t.x=[-60,70,0];a.step([null,null]);known=a.knows(0).includes(1)}assert(known,'they turned and saw it')
})
test('why(i) tells what a machine chose last, and every line it laid beside it',()=>{
  const a=arena({seed:7,minds:[true,true],whole:true,might:true,grabs:true,dives:true,drops:true});assert.equal(a.why(9),null);assert.equal(arena({seed:7}).why(0),null)
  let most=0;for(let i=0;i<120*12;i++){a.step();most=Math.max(most,a.why(0)?.rows.length??0)}assert(most>5,'many things side by side');for(const i of [0,1]){const w=a.why(i);assert(w&&w.rows.length>0);assert(w.rows.some(r=>r.key===w.chose));assert.equal(w.kind,KINDS[i].name);for(const r of w.rows)assert(Number.isFinite(r.score));const top=Math.max(...w.rows.map(r=>r.score));assert(w.rows.find(r=>r.key===w.chose&&r.thing===w.thing).score>=top-.11,'the highest, but for the wobble')}
})
test('a machine without its saber gets one again by itself, and hands that are flown are left alone',()=>{
  for(const i of [0,1]){let got=0;for(const seed of [1,2,3]){const a=arena({seed,minds:[true,true],whole:true,might:true,grabs:true,dives:true,drops:true}),D=a.arms();for(let k=0;k<240;k++)a.step();if(D.things[i].by<0){got++;continue}D.part(D.things[i],[0,1,0],20,'hit',1-i);for(let k=0;k<120*12;k++){a.step();if(D.armed(a.s.f[i])){got++;break}}}assert(got>=2,`${i}: ${got} of 3`)}
  const a=arena({seed:5,minds:[true,true],whole:true,might:true,grabs:true,dives:true,drops:true}),D=a.arms();D.part(D.things[0],[0,1,0],20,'hit',1);for(let k=0;k<60;k++){a.step([{move:[0,0,0]},null]);assert.equal(a.s.f[0].arms.calls,-1);assert(!a.s.f[0].act)}
})
test('whoever decides by the table wins more rounds than whoever picks blindly, from either side',()=>{
  const won=[0,0] // the table, the blind pick. Each fight is fought twice, so that neither body has it easier.
  for(const side of [0,1])for(let seed=1;seed<4;seed++){const a=arena({seed,minds:[true,true],whole:true,might:true,grabs:true,dives:true,drops:{wits:[side===0,side===1]}});for(let i=0;i<60*120;i++)a.step();won[0]+=a.s.wins[side];won[1]+=a.s.wins[1-side]}
  assert(won[0]>won[1],`${won}`)
})
