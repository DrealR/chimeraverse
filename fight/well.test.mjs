// The well in a real fight.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {PRICE,WELL,softOf,weightOf} from './well.law.mjs'
const laid=existsSync(new URL('./arena.mjs',import.meta.url)),skip=laid?false:'laid out in fight/ only'
if(laid)await import('./first.mjs').catch(()=>{})
const {arena}=laid?await import('./arena.mjs'):{},{copy,back}=laid?await import('./kept.mjs'):{}
const len=a=>Math.hypot(...a),sub=(a,b)=>a.map((v,k)=>v-b[k]),unit=a=>a.map(v=>v/len(a)),calm={move:[0,0,0]}
const open_={seed:7,minds:[null,null],whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,force:true,things:true,seas:true,wakes:true,pours:true}
const ring=(more={},at=[[0,160,-40],[0,160,30]])=>{const a=arena({...open_,...more});for(const i of [0,1]){const f=a.s.f[i];f.x=[...at[i]];f.p=[0,0,0];f.v=[0,0,0];f.charge=4e7}return a}
const go=(a,n,u=()=>calm,o=()=>calm,each)=>{const said=[];for(let i=0;i<n;i++){a.step([u(i),o(i)]);said.push(...a.s.events);each?.(i)}return said}
const press=(from,to,gaze,more={})=>i=>i<from||i>=to?calm:{move:[0,0,0],placing:true,...(i===from?{power:'well'}:null),...(gaze?{gaze}:null),...more}

test('a tap still opens one at once toward the one you fight, for its old price',{skip},()=>{
  const a=ring();a.step([{...calm,power:'well'},calm]);const [w]=a.s.wells;assert.equal(a.s.wells.length,1);assert.equal(w.m,1);assert.ok(Math.abs(a.s.f[0].charge-(4e7-PRICE))<2e5);assert.ok(len(sub(w.at,a.s.f[1].x))<6,'it hangs at them')
})
test('held, it hangs where you look, costs nothing yet, and opens where it was when you let go',{skip},()=>{
  const a=ring(),gaze=unit([.6,.1,.2]);let at=null;go(a,120,press(0,999,gaze));const q=a.s.f[0].star;assert.ok(q);assert.equal(a.s.wells.length,0);assert.ok(a.s.f[0].charge>=4e7-1e4)
  const d=unit(sub(q.at,a.s.f[0].x));assert.ok(d.every((v,k)=>Math.abs(v-gaze[k])<.02),'on the line you look along');at=[...q.at];const J=q.J
  const said=go(a,1,()=>calm);assert.equal(a.s.wells.length,1);assert.ok(len(sub(a.s.wells[0].at,at))<1);assert.ok(Math.abs(a.s.wells[0].J-J)<1);assert.ok(weightOf(J)>1.9);assert.ok(Math.abs(4e7-a.s.f[0].charge-J)<2e5,'paid what it weighs');assert.equal(said.filter(e=>e.type==='well').length,1)
})
test('the stick sends it out and brings it back, and you keep your place meanwhile',{skip},()=>{
  const a=ring(),g=[1,0,0];go(a,30,press(0,999,g));const r0=a.s.f[0].star.far,x0=[...a.s.f[0].x];go(a,60,i=>({move:[1,0,0],placing:true,gaze:g}));const r1=a.s.f[0].star.far;assert.ok(r1>r0+12,`${r0} to ${r1}`);assert.ok(Math.abs(a.s.f[0].x[0]-x0[0])<6)
  go(a,90,()=>({move:[-1,0,0],placing:true,gaze:g}));assert.ok(a.s.f[0].star.far<r1-15);go(a,60,()=>({move:[0,0,1],placing:true,gaze:g}));assert.ok(a.s.f[0].x[2]>x0[2]+3,'across your look you still fly')
})
test('look at the one you fight and it hangs right at them, however they move',{skip},()=>{
  const a=ring();let worst=0;go(a,150,i=>{const d=unit(sub(a.s.f[1].x,a.s.f[0].x));return {move:[0,0,0],placing:true,gaze:d,...(i?null:{power:'well'})}},()=>({move:[.4,0,.9]}),i=>{if(i>60)worst=Math.max(worst,len(sub(a.s.f[0].star.at,a.s.f[1].x)))});assert.ok(worst<16,'farthest from them '+worst)
})
test('it is never put inside a wall or under the ground',{skip},()=>{
  const a=ring({},[[0,60,0],[0,150,30]]);for(let k=0;k<40;k++){const t=k*.7,g=unit([Math.cos(t),-.5+.02*k,Math.sin(t)]);go(a,12,i=>({move:[0,0,0],placing:true,gaze:g,...(k||i?null:{power:'well'})}));const q=a.s.f[0].star;if(!q)break;const c=a.s.grid,id=c.get(Math.floor(q.at[0]/2+c.X/2),Math.floor(q.at[1]/2),Math.floor(q.at[2]/2+c.Z/2));assert.ok(!id,'in a wall at '+q.at);assert.ok(q.at[1]>=3)}
})
test('whoever strikes you down ends it, and nothing was paid',{skip},()=>{const a=ring();go(a,40,press(0,999,[1,0,0]));const was=a.s.f[0].charge;a.s.f[0].down=.5;const said=go(a,3,()=>({move:[0,0,0],placing:true,gaze:[1,0,0]}));assert.equal(a.s.f[0].star,null);assert.equal(a.s.wells.length,0);assert.ok(a.s.f[0].charge>=was-1e4);assert.ok(said.some(e=>e.type==='well-lost'))})
test('one press is one well, even if you never let go',{skip},()=>{const a=ring();const said=go(a,Math.ceil(120*(WELL.holds+4)),press(0,1e9,[1,0,0]));assert.equal(said.filter(e=>e.type==='well').length,1)})
test('with too little light nothing hangs there, and it says so',{skip},()=>{const a=ring();a.s.f[0].charge=5e6;const said=go(a,4,press(0,99,[1,0,0]));assert.equal(a.s.f[0].star,null);assert.ok(said.some(e=>/no/.test(e.type)),said.map(e=>e.type).join())})
test('the other one falls in a curve, faster into a heavy one, and the one far away hardly notices',{skip},()=>{
  const near=(hold,x)=>{const a=ring({},[[0,160,-40],[x,160,30]]);go(a,hold,press(0,hold-1,unit([0,0,1])));a.s.f[1].p=[0,0,0];a.s.f[1].x=[x,160,30];const from=[...a.s.f[1].x];let most=0;go(a,120,()=>calm,()=>calm,()=>{most=Math.max(most,len(sub(a.s.f[1].x,from)))});return most}; // with no hands on it a body holds itself in the air with 240 m/s², so a light one takes them slowly
  const light=near(3,26),heavy=near(260,26),far=near(3,150);assert.ok(light>6,'light '+light);assert.ok(heavy>light*1.3,`heavy ${heavy} against ${light}`);assert.ok(far<light*.35,'far '+far)
})
test('a car stands up and goes in whole',{skip},()=>{
  const a=ring({},[[0,160,-60],[0,170,60]]),car=a.s.things.find(t=>t.kind==='car')??a.s.things[0],c=a.cell?.(...(i=>[i%a.s.grid.X,Math.floor(i/(a.s.grid.X*a.s.grid.Z)),Math.floor(i/a.s.grid.X)%a.s.grid.Z])(car.cells[0].i));const f=a.s.f[0];f.x=[c[0],34,c[2]];f.p=[0,0,0]
  const was=car.cells.length;go(a,150,press(0,149,[0,-1,0],{}));const seen=[];go(a,50,()=>calm,()=>calm,()=>{for(const q of a.s.slabs)if(q.kind===car.kind)seen.push([q.blocks.length,q.at[1]])});assert.ok(seen.length,'nothing stood up');assert.equal(seen[0][0],was);assert.ok(Math.max(...seen.map(v=>v[1]))>6,'it rose to '+Math.max(...seen.map(v=>v[1])))
})
test('no block of the city is ever lost to it',{skip},()=>{const a=ring({seed:3},[[0,40,0],[0,150,60]]),n=a.blocks();let least=1e9;const said=go(a,120*9,press(0,300,unit([.3,-.2,1])),()=>calm,()=>{least=Math.min(least,a.s.loose.n)});assert.equal(a.blocks(),n);assert.ok(said.some(e=>e.type==='collapse'))})
test('beside it your own clock runs slower',{skip},()=>{
  const age=m=>{const a=ring();if(m)a.s.wells.push({by:0,at:[0,160,33],born:a.s.time-1,life:9,m,J:m*PRICE,axis:[0,1,0]});const f=a.s.f[1];f.act={kind:'strike',shape:'down',tip:0,left:1,age:0,ready:9,live:false,until:9};a.step([calm,calm]);return f.act?.age??0};assert.ok(age(3)<age(0)*.85,`${age(3)} against ${age(0)}`)
})
test('a machine shows you the ring before it opens',{skip},()=>{
  // They seldom want one, so it is asked of them. What they do with it is their own.
  let held=0,opened=0,least=9,most=0;for(const seed of [1,2,3,4]){const a=ring({seed,minds:[true,null]},[[0,160,-40],[10,160,30]]);a.s.f[0].asked=true
    for(let i=0;i<240;i++){const was=a.s.f[0].star?.age??0;a.step([null,calm]);for(const e of a.s.events)if(e.by===0){if(e.type==='well'){opened++;least=Math.min(least,was);most=Math.max(most,was)}else if(e.type==='well-held')held++}}}
  assert.ok(held>=4,'held '+held);assert.ok(opened>=4,'wells opened: '+opened);assert.ok(least>.45,'shortest warning '+least);assert.ok(most<2,'longest '+most)
})
test('the same hands make the same fight, and a copy put back goes on the same way',{skip},()=>{
  // pour.mjs does not tell a copy its dice yet, so the copy here has no long beam in it.
  const u=i=>i<200?press(5,190,unit([.2,.1,1]),{move:[.3,0,.4]})(i):calm,run=()=>{const a=ring({minds:[null,true]});go(a,420,u,()=>null);return a.print()};assert.equal(run(),run())
  const a=ring({minds:[null,true],pours:false});go(a,100,u,()=>null);const c=copy([a]);const on=()=>{for(let i=100;i<420;i++)a.step([u(i),null]);return a.print()},one=on();back(c);assert.equal(on(),one)
})
test('a plain arena has no such thing: an old well there is as it was',{skip},()=>{const a=arena({seed:5,minds:[null,null]});a.s.f[0].charge=4e7;a.step([{...calm,power:'well',placing:true,gaze:[1,0,0]},calm]);assert.equal(a.s.wells.length,1);assert.equal(a.s.wells[0].m,undefined);assert.equal(a.s.f[0].star,undefined)})
