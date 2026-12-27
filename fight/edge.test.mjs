// A blade grows with whoever swings it, and the light in it is paid.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,wear} from './arena.mjs'
import {worlds} from './voyage.mjs'
import {putSize} from './size.mjs'
import {aimed} from './pad.mjs'
import {EDGE,edge} from './grown.mjs'
const still={move:[0,0,0],jobs:[],on:[],stroke:null,power:null},plates=o=>o.armour.cells.reduce((n,c)=>n+(c>0),0),len=v=>Math.hypot(...v)
const A=arena({seed:worlds[0].seed,climb:{home:0,worlds},sizes:true,minds:[false,false],pours:true,whole:true,might:true,grabs:true,drops:true,force:true});{let n=0;while(A.s.phase!=='fight'&&n++<900)A.step([still,still]);A.s.climb.atoms.fill(9)}
const swing=aimed(1,0,true)
function strikes(k,{light=4e7,stroke=swing,power=null,far=(2.6-.875)*k+.875,guard=false,bare=false,n=1}={}){
  const R={paid:0,push:0,plates:0,hits:0,charge:0};for(let i=0;i<n;i++){
    const [f,o]=A.s.f;A.s.phase='fight';f.target=1;o.target=0;A.s.beams=[];for(const q of [f,o]){q.down=0;q.act=q.hold=q.step=q.draw=q.pour=q.wind=q.going=null;q.load=0;q.guard=-1;q.charge=light;q.sore=0;q.chips=[];q.braced=0;q.combo=0;q.armour=wear();q.pause=0;q.wait=0;q.guardWait=0;q.wantGuard=false;q.brought=null}
    o.arms.lost[0]=o.arms.lost[1]=!guard // his arms are not in the way: only the blade itself counts here
    A.s.climb.blade[0]=!bare;A.s.climb.blade[1]=false;f.arms.holds=[bare?-1:0,-1];o.arms.holds=[-1,-1] // your blade is in your hand
    putSize(f,k);for(const [q,x] of [[f,0],[o,far]]){q.x=[x-60,520,0];q.v=[0,0,0];q.p=[0,0,0];q.face=[q===f?1:-1,0,0];q.trail=[]}
    const p0=plates(o),b0=A.s.total.paid;let first=0,got=false,tip=0;for(let j=0;j<(power?200:90);j++){const c=f.charge;A.step([j===1?{...still,stroke:power?null:stroke,power}:still,guard?{...still,guard:true}:still]);const w=A.s.events.find(e=>e.type==='swing'&&e.by===0);if(w){first+=c-f.charge;R.tip=w.tip}if(!got&&A.s.events.some(e=>['hit','burn','soak','spring'].includes(e.type))){got=true;R.hits++;R.push+=len(o.v)}}
    R.paid+=power?light-f.charge:first;R.plates+=p0-plates(o)}
  for(const key of ['paid','push','plates'])R[key]/=n;return R
}
test('at your own size, and smaller, a blade is what it was: it costs no light',()=>{for(const k of [.3,.6,1]){assert.equal(edge({bulk:{at:k},charge:4e7},130),0);assert.ok(strikes(k).paid<100)}assert.ok(strikes(1).hits===1)})
test('a large blade holds light, as much more as it is larger, and it is paid when you swing',()=>{
  for(const k of [2,4]){const q=strikes(k),J=(k-1)*EDGE.light*(q.tip/EDGE.tip)**2;assert.equal(q.hits,1);assert.ok(J>1e6&&Math.abs(q.paid-J)<J*.02,`${k}: ${q.paid} for ${q.tip} m/s`)}
  assert.ok(strikes(4,{far:40}).paid>EDGE.light*2,'also when it meets nobody');const f={bulk:{at:4},charge:4e7};assert.ok(Math.abs(edge(f,65)/edge(f,130)-.25)<1e-9,'half as fast holds a quarter')
})
test('that light breaks and pushes, and no joule of it does more than a joule of a blast',()=>{
  const n=24,one=strikes(1,{n}),blast=strikes(1,{power:'beam',far:25,n:4}),bites=blast.plates/blast.paid,sends=blast.push/blast.paid
  for(const k of [2,4]){const q=strikes(k,{n}),J=q.paid;assert.ok(q.plates>one.plates*k*.6,`${k}: ${q.plates}, own ${one.plates}`);assert.ok((q.plates-one.plates)/J<=bites*1.15,`${k}: ${(q.plates-one.plates)/J*1e6} plates for a million, a blast ${bites*1e6}`)
    const wide=A.s.f[0].bulk.sweep;assert.ok((q.push-one.push*wide)/J<=sends*1.15,`${k}: push ${q.push} own ${one.push} wide ${wide}`);assert.ok(q.push>one.push)}
})
test('it never takes more than a quarter of what you have',()=>{const q=strikes(4,{light:4e6});assert.equal(q.hits,1);assert.ok(Math.abs(q.paid-1e6)<2e4,q.paid);assert.equal(edge({bulk:{at:4},charge:0},130),0)})
test('a guard stops most of it',()=>{const open=strikes(4,{n:6}),shut=strikes(4,{n:6,guard:true});assert.ok(shut.plates<open.plates*.6,`${shut.plates} ${open.plates}`)})
test('bare hands hold no light: they stay as they are',()=>{assert.ok(strikes(4,{bare:true}).paid<100)})
