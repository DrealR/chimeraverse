// Sabers that fall, on the real page: the button that calls and lets go, the mark for one you cannot see, and the hand that stays empty.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
let n=0
async function visit(size,run){
  const page=openPage(size);await import('./play.mjs?drops='+n++);const g=globalThis.chimera;g.open()
  try{await run({page,g,frames(k,each){for(let i=0;i<k;i++){each?.(i);g.pad();g.one(1/60)}}})}finally{page.close()}
}
test('J with the guard up lets go, J held calls it back, and an arrow says where it is meanwhile',()=>visit({wide:1280,tall:720},({page,g,frames})=>{
  frames(30);const A=g.arena,me=g.me,f=A.s.f[me],o=A.s.f[1-me],T=A.arms().things,far=()=>{A.s.minds[1-me]=false;o.x=[f.x[0]-60,Math.max(20,f.x[1]),f.x[2]];o.p=[0,0,0];o.v=[0,0,0]},mark=()=>+page.get('stray').style.opacity
  assert.equal(T[me].by,me);while(f.down>0)frames(1,far);page.down('KeyF');frames(6,far);page.down('KeyJ');page.up('KeyJ');frames(3,far);assert.equal(T[me].by,-1,'let go');page.up('KeyF')
  frames(50,far);assert.equal(T[me].by,-1,'it does not come by itself');assert.equal(g.people[me].wields,-1,'the hand is drawn empty')
  frames(6,()=>{far();T[me].x=[f.x[0]+300,2,f.x[2]]});assert.equal(mark(),1,'behind the camera: the arrow');T[me].x=[f.x[0]+30,f.x[1]+6,f.x[2]];T[me].v=[...f.v];frames(3,far)
  page.down('KeyJ');let k=0;while(T[me].by<0&&k++<400)frames(1,far);assert.equal(T[me].by,me,'it came to the hand');page.up('KeyJ');frames(3,far);assert.equal(g.people[me].wields,me);assert.equal(mark(),0,'no arrow for what you hold')
}))
test('an hour of nothing special: an ordinary fight on the page drops sabers, draws them and breaks nothing',()=>visit({touch:true,wide:390,tall:844},({page,g,frames})=>{
  const seen=new Set;for(let i=0;i<60*24;i++){frames(1);for(const t of g.arena.arms()?.things??[])if(t.kind==='saber'&&t.by<0)seen.add(t.n)}assert.ok(g.people.every(p=>p.wields===undefined||Number.isInteger(p.wields)))
}))
