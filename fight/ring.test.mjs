import test from 'node:test'
import assert from 'node:assert/strict'
import {ring,shows,worth,readable,stand,inside,INSIDE} from './ring.mjs'
import {lens,hold2,opening} from './voyage.mjs'
import {CELL} from './city.mjs'
const h=[0,30,0],r=[6,31,2],sun=[.6,.5,.62],scene=(o={})=>({h,r,sun,aspect:.46,solid:p=>p[1]<0,...o}),both=q=>q.who.every(w=>w.open===1)
test('it finds the one side from which both of them can be seen',()=>{
  // Walls all round them, with one gap.
  for(const gap of [0,1.6,3,-1.9]){const walls=p=>{const x=p[0]-3,z=p[2]-1,d=Math.hypot(x,z),a=Math.abs(Math.atan2(Math.sin(Math.atan2(x,z)-gap),Math.cos(Math.atan2(x,z)-gap)));return p[1]<0||d>7&&d<9&&a>.7},q=scene({solid:walls}),shot=ring(q),seen=shows(shot,q);assert.ok(seen.free&&both(seen),JSON.stringify({gap,seen}))}
})
test('loose blocks count as much as walls do: it goes to where none of them is in the way',()=>{
  const first=ring(scene()),{eye}=lens(first),loose=[h,r].flatMap(p=>{const l=Math.hypot(...eye.map((v,k)=>v-p[k]));return [-2,-1,0,1,2].flatMap(a=>[-2,-1,0,1,2].map(b=>[...p.map((v,k)=>v+(eye[k]-v)*1.8/l+[a*Math.cos(first.yaw),b,a*Math.sin(first.yaw)][k]),2]))}),q=scene({loose}) // right in front of them: those nearer the glass are not drawn at all
  assert.ok(!both(shows(first,q)),'the test puts them in the way');const second=ring(q);assert.ok(both(shows(second,q)));assert.ok(worth(shows(second,q))>worth(shows(first,q))+.5)
})
test('with two sides alike it stands where the walls are in the sun',()=>{
  // A street: one long wall to each side, and the sun shines on the one at +x only.
  const street=p=>p[1]<0||Math.abs(p[0])>40&&Math.abs(p[0])<60,q=scene({solid:street,h:[0,30,-3],r:[0,30,3],sun:[-.8,.5,.33],aspect:1.78}),best=shows(ring(q),q),yaws=[Math.PI/2,-Math.PI/2].map(y=>({...ring(q),yaw:y}));assert.ok(both(best));assert.ok(best.lit>=Math.max(...yaws.map(s=>shows(s,q).lit))-.15)
  const f=lens(ring(q)).f;assert.ok(f[0]>-.3,'it does not look at the dark side: '+f.map(v=>v.toFixed(2)))
})
test('it knows where the blow is about to throw them, and stands where that is still a near picture',()=>{
  const soon=[[-14,42,-1],[18,20,5]],near=q=>{const s=ring(q);return hold2(...soon,s.yaw,s.tilt,...(({tx,ty})=>[tx,ty])(opening(0,q.aspect)),90).back}
  for(const aspect of [.46,1.78]){const q=scene({aspect}),shot=ring({...q,soon});assert.ok(both(shows(shot,q)),'both of them still stand in the open');assert.ok(shows(shot,q).beside>.8,'beside each other');assert.ok(near({...q,soon})<15,aspect+': '+near({...q,soon})+' instead of '+near(q));assert.ok(near({...q,soon})<=near(q))}
})
test('the place laid by hand is for one moment of one fight, and is a lens like any other',()=>{
  const {tick,most,tall,broad}=INSIDE.spark;assert.deepEqual(inside('spark',tick,.7),tall);assert.deepEqual(inside('spark',tick+most,1.3),broad)
  for(const q of [inside('spark',tick-1,1),inside('spark',tick+most+1,1),inside('bell',tick,1)])assert.equal(q,null)
  const s=stand(h,r,...tall,.7),{tx,ty}=opening(0,.7),at=hold2(h,r,...tall,tx,ty),{eye}=lens(s);assert.ok(Math.hypot(...eye.map((v,k)=>v-at.eye[k]))<1e-9);assert.equal(s.dist,at.back)
})
test('it never stands inside a block or under the ground, and gives the same place for the same moment',()=>{
  const q=scene({solid:p=>p[1]<0||((Math.floor(p[0]/8)+Math.floor(p[2]/8))&3)===0&&p[1]<45&&Math.hypot(p[0]-3,p[2]-1)>8}),a=ring(q);assert.ok(shows(a,q).free);assert.ok(!q.solid(lens(a).eye));assert.deepEqual(ring(q),a);assert.ok(CELL===2)
})
test('the door opens on a picture you can read: both whole, beside each other, neither too small',()=>{
  const good={beside:1,who:[{open:1,tall:.3},{open:1,tall:.12}]};assert.ok(readable(good))
  for(const bad of [{...good,beside:.4},{...good,who:[good.who[0],{open:.8,tall:.3}]},{...good,who:[{open:1,tall:.11},good.who[1]]}])assert.ok(!readable(bad),JSON.stringify(bad))
})
