// The real page in the open world: the presses somebody really makes, on keys and on a controller.   node fight/planet/press.page.test.mjs
import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
let n=0
async function visit(run){
  const page=openPage({search:'?open'});let list=[];Object.defineProperty(globalThis,'navigator',{value:{getGamepads:()=>list},configurable:true,writable:true});await import('../play.mjs?all='+n++);const C=globalThis.chimera,log=[],said=[],s=()=>C.arena.s
  const pad=o=>({connected:true,mapping:'standard',id:'DualSense Wireless Controller',index:0,axes:o.axes??[0,0,0,0],buttons:Array.from({length:18},(_,i)=>({pressed:!!o.down?.includes(i),value:o.down?.includes(i)?1:0}))})
  const p={page,C,s,log,said,pad:o=>{list=o?[pad(o)]:[]},has:t=>log.find(e=>e.type===t),
    frames(k,f){for(let i=0;i<k;i++){if(f?.(i)===false)return i;C.pad();const t=s().tick;C.one(1/60);if(s().tick!==t)for(const e of s().events)log.push({...e,t:s().time});const w=page.get('caption')?.textContent;if(w&&w!==said.at(-1))said.push(w)}return k},
    tap(k){page.down(k);p.frames(2);page.up(k);p.frames(2)}}
  try{return await run(p)}finally{page.close()}
}
const up=p=>{p.C.ears.start();p.tap('KeyW');p.frames(20);p.tap('Slash');p.frames(6);assert.ok(p.s().climb.atoms[0]>=5,'all powers are there: '+p.s().climb.atoms);p.page.down('Space');p.frames(150);p.page.up('Space');p.frames(40);p.s().f[0].charge=4e7}
test('keys: hold G and 1 until it says so, let go, and it leaves',()=>visit(p=>{
  up(p);const f=()=>p.s().f[0];p.page.down('KeyG');p.page.down('Digit1');p.frames(600,()=>f().last?.phase!=='all');assert.ok(p.said.some(w=>/Everything of yours/.test(w)),p.said.join(' | ')||'nothing said');assert.equal(f().last?.phase,'all')
  p.page.up('Digit1');p.page.up('KeyG');p.frames(240,()=>!p.s().endless.length);assert.ok(p.s().endless.length,'it left');console.log('keys, no aiming, it flies along',p.s().endless[0].dir.map(v=>v.toFixed(2)).join());p.s().broken[0]={age:20,mend:null,given:0,k:0,by:0,hole:[0,1,0],out:[0,-1,0],took:null,wings:null};p.frames(330);f().charge=4e7;p.page.down('KeyV');p.frames(400,()=>p.s().broken[0]?.mend==null);p.page.up('KeyV');assert.equal(p.s().broken[0]?.how,'light','V gives light to it '+JSON.stringify(p.s().broken[0]))
}))
test('controller: hold L2 and R1, right stick down, let go',()=>visit(p=>{
  p.pad({down:[0]});p.frames(3);p.pad({});p.frames(3);up(p);const f=()=>p.s().f[0];let n=0;p.frames(700,()=>{n++;p.pad({down:[6,5],axes:[0,0,0,n<70?1:0]});return !(f().last?.phase==='all'&&f().last.age>1)});assert.equal(f().last?.phase,'all',p.said.join(' | '))
  p.pad({});p.frames(240,()=>!p.s().endless.length);assert.ok(p.s().endless.length,'it left');const d=p.s().endless[0].dir;console.log('controller, stick down, it flies along',d.map(v=>v.toFixed(2)).join());assert.ok(d[1]<-.1,'down '+d)
  p.frames(300,()=>!p.C.arena.s.broken[0]);assert.ok(p.s().broken[0],'the planet has its hole');p.frames(60*14,()=>!(p.s().broken[0]?.age>13));assert.ok(p.said.some(w=>/It broke/.test(w)),p.said.join(' | '))
  f().charge=4e7;let k=0;p.frames(60*8,()=>{k++;p.pad({down:[12]});if(k===200)f().charge=4e7;return p.s().broken[0]&&p.s().broken[0].mend==null});p.pad({});const q=p.s().broken[0];assert.ok(q?.mend!=null&&q.how==='light',JSON.stringify(q))
}))
