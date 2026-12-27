// The right stick clicked is the lock and nothing else. L2 and the right stick is the one gift of whoever you play. Nothing else in the fight is changed by it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {AT,COUNT,N,MOVES,LAYOUT,job,buttonsOf,say,BLOCK,FILL} from './padmap.mjs'
import {makePad} from './pad.mjs'
import {makeChord} from './folk.mjs'
import {hints} from './padhints.mjs'
import {table} from './padview.mjs'
import {presses,notYet} from './giftcard.mjs'
import {makeLockPress} from './lockpress.mjs'
import {OWNS} from './own.mjs'
import {arena} from './arena.mjs'
import {BESIDE} from './more.mjs'
const {l1,l2,l3,r1,r2,r3,cross,circle,square,triangle}=AT,DT=1/60,AHEAD=[0,-1,0,0],MID=[0,0,0,0]
const pad=(down=[],axes=MID)=>({connected:true,index:0,timestamp:0,mapping:'standard',id:'DualSense Wireless Controller',axes,buttons:Array.from({length:COUNT},(_,i)=>({pressed:down.includes(i),value:+down.includes(i)}))})
// One pair of hands over n pictures. down(k): the buttons in picture k.
function hands(n,down,{axes=MID,gift=true}={}){const p=makePad(),l=[];p.gift=gift;p.read([pad()],true,DT);for(let k=0;k<n;k++)l.push(p.read([pad(down(k),axes)],true,DT));return l}
const count=(l,f)=>l.reduce((n,g,i)=>n+(f(g)&&!(i&&f(l[i-1]))),0)
test('the right stick locks in the very picture it is clicked in, whatever else is held, runs or boosts',()=>{
  for(const gift of [true,false])for(const held of [[],[l3],[l1],[r1],[r2],[cross],[circle],[square],[triangle],[l3,cross],[l1,l3]])for(const axes of [MID,AHEAD])for(const len of [1,5,30]){
    const l=hands(60,k=>[...(k<50?held:[]),...(k>=10&&k<10+len?[r3]:[])],{axes,gift}),why=`${held} held, ${axes}, ${len} pictures, gift ${gift}`
    assert.deepEqual(l.flatMap((g,k)=>g.lock?[k]:[]),[10],why);assert.equal(l.some(g=>g.own),false,why)
  }
})
test('while a run or a boost goes on by itself a lock is a lock, and the run goes on',()=>{
  const l=hands(90,k=>k<5?[l3]:k>=40&&k<46?[r3]:[],{axes:AHEAD});assert.equal(count(l,g=>g.lock),1);assert.equal(l.some(g=>g.own),false);assert.ok(l.slice(1).every(g=>g.boost),'it never stops for it')
})
test('both sticks clicked in, in either order and however close: a run and a lock, never the gift, and nothing waits',()=>{
  for(let gap=0;gap<=20;gap++)for(const [a,b] of [[l3,r3],[r3,l3]]){const l=hands(80,k=>[...(k>=5&&k<30?[a]:[]),...(k>=5+gap&&k<35+gap?[b]:[])],{axes:AHEAD}),at=i=>i===a?5:5+gap
    assert.equal(l.some(g=>g.own),false,`${a} first, ${gap}`);assert.deepEqual(l.flatMap((g,k)=>g.lock?[k]:[]),[at(r3)]);assert.equal(l.findIndex(g=>g.boost),at(l3),'the run begins in its own picture');assert.equal(l.at(-1).boost,true)}
})
test('L2 and the right stick is the gift for as long as it is held, never the lock, also when it cannot be done now',()=>{
  for(const gift of [true,false])for(const also of [[],[l3]]){const l=hands(60,k=>[...(k<50?[l2]:[]),...(k<50?also:[]),...(k>=10&&k<30?[r3]:[])],{gift});assert.deepEqual(l.flatMap((g,k)=>g.own?[k]:[]),Array.from({length:20},(_,k)=>k+10));assert.equal(l.some(g=>g.lock),false)}
  assert.deepEqual(buttonsOf('own'),[l2,r3]);assert.equal(MOVES[job(r3,FILL)].id,'own')
})
test('nothing else stands on the right stick, in any table, and the looking glass has a place of its own',()=>{
  for(let g=0;g<256;g++){const m=MOVES[job(r3,g&~6)];if(m)assert.ok(['lock','own'].includes(m.id),m.id)}assert.equal(MOVES[job(r3,BLOCK)].id,'lock');assert.equal(LAYOUT.block.r3,undefined)
  assert.equal(say('glass'),'L1 + ↓');const l=hands(40,k=>[l1,...(k>=10&&k<16?[AT.down]:[])]);assert.equal(count(l,g=>g.glass),1);assert.equal(l.some(g=>g.act==='ask'),false,'and it calls nobody')
})
test('every page and every hint names the press that works',()=>{
  const q={fresh:20,charge:4e7,low:1e7,gift:{ready:true,name:'Two more of you'},far:90,reach:9};assert.deepEqual(hints(q).find(h=>h.word==='Two more of you').keys,[l2,r3]);assert.deepEqual(presses('pad').two,['L2','R3']);assert.deepEqual(presses('pad',true).two,['LT','RS'])
  for(const s of ['left','right'])assert.doesNotMatch(table(s),/both sticks/i);assert.match(table('right'),/your own gift/)
  for(const f of ['pad','padmap','padhints','padview','padroom','giftcard','folk','twosticks','play'])assert.doesNotMatch(readFileSync(new URL(`./${f}.mjs`,import.meta.url),'utf8'),/L3 \+ R3|LS \+ RS|Both at once|[Bb]oth sticks (?:clicked|in,|in at)/,f)
})
// ---- in the fight
const still={move:[0,0,0],boost:false,stroke:null,guard:false,power:null},press={...still,own:true}
const open=(kinds=['reemy','aster'])=>{const a=arena({seed:7,whole:true,pours:true,might:true,minds:[false,false],owns:kinds});for(const [i,f] of a.s.f.entries()){f.x=[i*50,60,0];f.v=[0,0,0];f.p=[0,0,0];f.charge=4e7}a.forget();return a}
const run=(a,n,u)=>{const E=[];for(let i=0;i<n;i++){a.step([typeof u==='function'?u(i):u??still,still]);E.push(...a.s.events)}return E}
const parts=E=>E.filter(e=>e.type==='more').map(e=>e.part),out=a=>a.s.twins[0].two.every(t=>t.stage===BESIDE)
test('the same press begins the gift of every Chimera there is',()=>{
  for(const kind of ['chai','mei','aster','reemy','oro','deji','wizard']){const a=open([kind,'aster']);a.s.f[1].x=[7,60,0];run(a,5);const E=run(a,30,press);assert.ok(E.some(e=>(e.type==='own'||e.type==='more')&&e.by===0),kind);if(OWNS[kind])assert.ok(a.own(0).name)}
})
test('a run with a lock in it leaves the two where they are: the thumbs of a real evening',()=>{
  const a=open(),chord=makeChord(),p=makePad();p.gift=true;p.read([pad()],true,DT);run(a,2);run(a,1,press);run(a,90);assert.ok(out(a));const E=[]
  for(let k=0;k<240;k++){const g=p.read([pad([...(k%60>=4&&k%60<10?[l3]:[]),...(k%60>=6&&k%60<14?[r3]:[])],AHEAD)],true,DT),own=chord([],g,DT);E.push(...run(a,2,{...still,own}))}
  assert.deepEqual(parts(E).filter(p=>['home','in','trade','split'].includes(p)),[]);assert.ok(out(a))
})
test('held it still trades places',()=>{
  const a=open();run(a,2);run(a,1,press);run(a,90);assert.ok(parts(run(a,50,press)).includes('trade'))
})
test('a click of the run beside it never lets go of anybody, in whichever order, and never locks by itself',()=>{
  const go=(clicks,was=true,n=80)=>{let on=was,said=0;const p=makePad(),press=makeLockPress();p.read([pad()],true,DT);for(let k=0;k<n;k++){const g=p.read([pad(clicks(k),AHEAD)],true,DT);press(g,k*DT,{on:()=>on,asks:()=>{on=!on},says:()=>said++})}return {on,said}}
  for(const gap of [0,1,4,12,17]){const a=go(k=>[...(k>=10&&k<16?[l3]:[]),...(k>=10+gap&&k<16+gap?[r3]:[])]),b=go(k=>[...(k>=10&&k<16?[r3]:[]),...(k>=10+gap&&k<16+gap?[l3]:[])]);assert.equal(a.on,true,`run first, ${gap}`);assert.equal(a.said,1);assert.equal(b.on,true,`lock first, ${gap}`)}
  for(const was of [true,false])assert.equal(go(k=>k%20<5?[l3]:[],was).on,was,'the run alone')
  assert.equal(go(k=>k<5?[r3]:[],false).on,true);assert.equal(go(k=>k<5?[l3,r3]:[],false).on,true,'both at once take hold');assert.equal(go(k=>k<5?[r3]:[]).on,false,'alone it lets go');assert.equal(go(k=>k<30?[l3]:k>=40&&k<45?[r3]:[]).on,false,'and long after the run as well')
})
test('held, it stays asked for the whole time, and the left stick says who or where to',()=>{
  const p=makePad(),chord=makeChord();p.read([pad()],true,DT);const own=[],move=[];let locks=0
  for(let k=0;k<100;k++){const g=p.read([pad(k<90?[...(k>=5?[l2]:[]),...(k>=15&&k<75?[r3]:[])]:[],k>=15&&k<75?[1,0,0,0]:MID)],true,DT);own.push(chord([],g,DT));locks+=+g.lock;if(k>=15&&k<75)move.push(g.x)}
  assert.deepEqual(own.map((v,k)=>v===(k>=15&&k<75)).filter(v=>!v),[],'a whole second, and not a moment longer');assert.equal(locks,0,'and nobody is locked or let go');assert.ok(move.slice(6).every(x=>x>.9),'leaned right all the while')
})
test('while the gift is held no light is gathered, and with L2 still down it goes on afterwards',()=>{
  const p=makePad();p.read([pad()],true,DT);const row=(n,down)=>Array.from({length:n},()=>p.read([pad(down)],true,DT).gather)
  assert.ok(row(30,[l2]).slice(-10).every(Boolean),'filling');assert.ok(row(60,[l2,r3]).every(v=>!v),'not for one picture of the hold');const on=row(30,[l2]);assert.ok(on.slice(1).every(Boolean),'and on it goes');assert.ok(row(5,[]).every(v=>!v))
})
test('a gift that has to wait says so, and it is never a lock',()=>{
  assert.match(notYet({stage:3}),/^Not yet/);assert.match(notYet({stage:2,out:false}),/^Not yet/);assert.match(notYet({stage:0,ready:true},{down:true}),/^Not yet/);assert.match(notYet({stage:0,ready:true},{held:true}),/^Not yet/);assert.equal(notYet({stage:0,ready:true}),null);assert.equal(notYet({stage:2,out:true}),null);assert.equal(notYet(null),null)
})
