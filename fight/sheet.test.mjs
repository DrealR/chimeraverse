import test from 'node:test'
import assert from 'node:assert/strict'
import {way,thin,flower,dusk,DARK,FOLD,REACH} from './sheet.mjs'
import {bloom,rim} from '../laws/bloom/bloom.mjs'
import {makeSteam,makeTrail,veil,LIVES,WIND,MOST,HEELS} from './steam.mjs'
import {arena} from './arena.mjs'
const hold=(x={})=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null,...x})
function clash({push,steps,draw}){const a=arena({seed:5,minds:[false,false],whole:true}),s=a.s;s.f[0].x=[-25,70,0];s.f[1].x=[25,70,0];for(const f of s.f)f.charge=4e7;for(let i=0;i<steps;i++){const p=push(i);a.step([0,1].map(k=>hold({power:i===0?'beam':null,...p[k]})));draw(a,i)}return a}
const near=(a,b,e,m)=>assert.ok(Math.abs(a-b)<=e,`${m??''} ${a} ${b}`)
test('the sheet leaves at the angle the law gives, and it is as bright as the law’s rim',()=>{
  for(const [a,b] of [[1,1],[3,1],[1,4],[9,1]]){const f=bloom(a,b),wide=2,p=way({lean:f.lean,wide,open:60},30),q=way({lean:f.lean,wide,open:60},40);near(Math.atan2(q[1]-p[1],q[0]-p[0]),f.turn,.02,'angle')
    const far=40;near(thin({lean:f.lean,wide,open:60},far),rim(f,far+wide/Math.sin(f.turn),wide)/rim(f,0,wide),.06,'bright')}
})
test('it folds shut at the far end, and somebody inside it is inside it',()=>{
  const s={lean:.67,wide:2,open:36,fold:1},end=way(s,36);near(end[1],0,1e-6,'shut');let most=0;for(let i=0;i<=36;i++)most=Math.max(most,way(s,i)[1]);assert.ok(most>3&&most<16,`${most}`);assert.ok(end[0]>26&&end[0]<37,`${end[0]}`)
  for(const bad of [{lean:1,fold:1},{lean:-1,fold:1},{lean:0,fold:0,open:0}])for(const v of [...way(bad,0),...way(bad,20)])assert.ok(Number.isFinite(v))
})
test('a real clash is a flower from its own record: flat when even, over the loser when not, shut when it is over',()=>{
  let flat=1,seen=0,shut=0,none=0;const a=clash({push:i=>[{lean:i>150?1.6:1},{lean:i>150?.25:1}],steps:1500,draw(a,i){for(const q of a.look()){const f=flower(q,{body:id=>a.s.f[id].x});if(!f){if(q.gone)none++;continue}
    for(const v of [...f.at,...f.axis,f.lean,f.open,f.fold,f.light])assert.ok(Number.isFinite(v));assert.ok(f.open<=8+REACH*1.3&&f.light<2)
    if(!q.gone){seen++;if(i>90&&i<150)flat=Math.min(flat,Math.abs(f.lean));near(f.law.power,q.lines.reduce((n,l)=>n+l.power,0),1,'all of it leaves');if(i>400)assert.ok(f.loser===1&&f.lean>0,`${f.loser} ${f.lean}`)}else{shut=Math.max(shut,f.fold);assert.ok(q.gone<=FOLD)}}}})
  assert.ok(seen>100&&flat<.1,`${seen} ${flat}`);assert.ok(a.s.seams.length||none||shut)
  const over={gone:.1,lines:[],over:{how:'burst',at:[0,50,0],side:1,shares:[{id:0,side:0,energy:1e5,push:[-1,0,0]},{id:1,side:1,energy:9e6,push:[1,0,0]}]}}
  const f=flower(over,{after:.3,body:()=>[25,50,0]});assert.equal(f.loser,1);assert.ok(f.axis[0]>.99&&f.fold>.9&&f.open>25);assert.equal(flower(over,{after:FOLD+.01}),null,'then nothing, for a beat');assert.equal(flower({...over,over:{...over.over,how:'away'}},{after:.1}),null);assert.equal(flower({gone:0,lines:[],at:[0,0,0]}),null)
})
test('steam: thick at the hands, thinner far out and later, it drifts with the wind, and none of it is lost on the way',()=>{
  const s=makeSteam();s.follow('a',{from:[0,40,0],way:[1,0,0],head:200,joules:2e5,wide:2});assert.ok(s.puffs.length>30);const first=s.puffs[0],last=s.puffs.at(-1);assert.ok(first.holds>2*last.holds)
  const holds=s.puffs.reduce((n,p)=>n+p.holds,0);for(let i=0;i<60;i++)s.step(1/60);const v=veil(s.puffs[0]);near(s.puffs.reduce((n,p)=>n+p.holds,0),holds,1);assert.ok(v>.02&&v<=.8)
  const x=s.puffs[0].x[0];for(let i=0;i<120;i++)s.step(1/60);assert.ok(veil(s.puffs[0])<v,'thinner');near((s.puffs[0].x[0]-x)/2,WIND[0],1.5,'with the wind')
  for(let i=0;i<60*LIVES;i++)s.step(1/60);assert.equal(s.puffs.length,0)
})
test('steam takes a hostile hand: no numbers, no time, a beam a mile long, a line with one point',()=>{
  const s=makeSteam({most:40});s.follow('a',{from:[NaN,0,0],way:[1,0,0],head:20,joules:1e5});s.follow('b',{from:[0,0,0],way:[0,1,0],head:1e9,joules:1e5});s.follow('c',{from:[0,0,0],way:[0,1,0],head:NaN,joules:NaN})
  s.boil('d',{points:[[0,0,0]],watts:1e7},.1);s.boil('d',{points:[[0,0,0],[0,0,0]],watts:1e7},9);s.boil('e',{points:[[0,0,0],[9,0,0]],watts:NaN},.1);s.step(NaN);s.step(0);s.step(.01)
  assert.ok(s.puffs.length<=40);for(const p of s.puffs)for(const v of [...p.x,...p.v,p.size,veil(p)])assert.ok(Number.isFinite(v));s.forget(new Set);s.clear();assert.equal(s.puffs.length,0)
})
test('a fight leaves steam where its light went, lit while the light is there, and it never changes the fight',()=>{
  const tint=()=>[1,.5,.2],run=trail=>{let most=0,lit=0;const a=clash({push:()=>[{lean:1.6},{lean:.25}],steps:700,draw(a,i){if(!trail||i%2)return;trail.step(a.s,a.look(),1/60,{tint});most=Math.max(most,trail.steam.puffs.length);if(trail.steam.puffs.length)lit=Math.max(lit,...trail.steam.puffs.map(p=>trail.shine(p.x)[0]));if(i%20===0)assert.ok(trail.steam.puffs.every(p=>[...p.x,p.size,...trail.shine(p.x)].every(Number.isFinite)))}});return {print:a.print(),most,lit}}
  const trail=makeTrail(),one=run(trail),none=run(null);assert.equal(one.print,none.print,'the same fight to the last digit');assert.ok(one.most>40&&one.most<=MOST,`${one.most}`);assert.ok(one.lit>.2,`${one.lit}`)
  assert.ok(trail.shine([0,70,0])[0]<.05,'dark again when the light is gone');trail.clear();assert.equal(trail.steam.puffs.length,0)
})
test('the world goes a little darker for the light, by no more than a third, and not for nothing',()=>{
  assert.equal(dusk([{},{draw:null}],[]),0);assert.equal(dusk([],[{gone:.1}]),0);const g=[0,.1,.35,9].map(age=>dusk([{draw:{age}}],[]));assert.ok(g[0]===0&&g[1]<g[2]&&g[2]===g[3]);assert.equal(dusk([],[{gone:0,age:5}]),DARK);assert.ok(dusk([],[],true)>DARK&&dusk([],[],true)<.36)
})
test('when one of them runs empty the flower stands as the law still says, and it does not jump',()=>{
  const line=(id,x,power)=>({id,side:id,points:[[x,0,0],[0,0,0]],width:1,power,heat:0,cue:0}),who=[{id:0,side:0},{id:1,side:1}],body=id=>[id?40:-40,0,0],q={at:[0,0,0],share:[.7,.3],who,age:9},both=flower({...q,lines:[line(0,-40,1.4e7),line(1,40,6e6)]},{body}),left=flower({...q,lines:[line(1,40,6e6)]},{body})
  near(both.lean*both.axis[0],left.lean*left.axis[0],1e-9,'the same lean');near(left.law.power,6e6,1,'and only the light there is');assert.equal(left.loser,both.loser);assert.equal(flower({...q,lines:[line(1,40,6e6)]}),null,'nobody knows where they are');assert.equal(flower({...q,share:[0,1],lines:[line(1,40,6e6)]},{body}),null);assert.equal(flower({...q,who:undefined,share:undefined,lines:[line(1,40,6e6)]},{body}),null)
})
test('it opens no further than they stand apart',()=>{const line=(id,x)=>({id,side:id,points:[[x,0,0],[0,0,0]],width:1,power:2.8e7,heat:0,cue:0}),at=g=>flower({at:[0,0,0],lines:[line(0,-g/2),line(1,g/2)],age:9});let was=0;for(const g of [8,16,30,64,200]){const f=at(g);assert.ok(f.open<=6.6+.62*g&&f.open>=was,`${g}: ${f.open}`);was=f.open}assert.ok(at(200).open<=9+46*1.3)})
test('whoever is driven back leaves a track at the heels: thin up high, dust when something is close under them, none when they stand',()=>{
  const grid={cell:1,X:200,Y:200,Z:200,inside:()=>true,get:(i,j)=>j<50?6:0},laid=(y,go,x={})=>{const t=makeTrail(),f=[{x:[-30,y,0],v:[0,0,0]},{x:[30,y,0],v:[go,0,0]}],line=(id,at)=>({id,side:id,points:[[at,y,0],[0,y,0]],width:1,power:0,heat:0,cue:0})
    for(let i=0;i<30;i++)t.step({f,beams:[],grid,...x},[{at:[0,y,0],lines:[line(1,30)]}],1/60,{tint:()=>[1,1,1]});return t.steam.puffs}
  const high=laid(120,18),low=laid(52,18);assert.ok(high.length>=4&&high.length<=8,`${high.length}`);assert.equal(low.length,high.length);assert.ok(low[0].holds>3*high[0].holds&&low.every(p=>p.x[1]>=50));assert.ok(high.every(p=>p.x[0]>25))
  assert.equal(laid(52,0).length,0);assert.equal(laid(52,-18).length,0,'nor when they push on');assert.equal(laid(50+HEELS+1,18)[0].holds,high[0].holds);assert.equal(laid(52,18,{aloft:true})[0].holds,high[0].holds);assert.equal(laid(52,NaN).length,0)
})
