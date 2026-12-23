import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dice} from './build.mjs'
import {sine,cosine,wrap,order,knots,strain,holds,turnNotes,friendPull,slip,arrives,chorus,laws,says,PULL} from './sides.mjs'
const near=(a,b,e,why='')=>assert.ok(Math.abs(a-b)<=e,`${why} ${a} and ${b}`)
const run=(note,ties,hand=null,hours=400,seed=1,lead=null)=>{
  const r=dice(seed),phase=note.map(()=>(r()-.5)*6.2),went=note.map(()=>0);let at=0
  for(let h=0;h<hours;h++){if(lead!==null)at=wrap(at+lead);if(h===hours-48)went.fill(0);turnNotes({note,phase,went,ties,hand,lead:at},1)}
  return {phase,went}
}
// Two friends hold when neither drifts away from the other over two days.
const held=(went,ties)=>ties.every(([a,b])=>Math.abs(went[a]-went[b])<.6)

test('the sine is made of plain sums, so every machine gets the same last digit',()=>{
  for(let x=-40;x<40;x+=.0137){near(sine(x),Math.sin(x),2e-9);near(cosine(x),Math.cos(x),2e-9)}
  for(const file of ['./sides.mjs']){
    let text=readFileSync(new URL('./sides.mjs',import.meta.url),'utf8')
    text=text.replace(/\/\/.*$/gm,'')
    assert.doesNotMatch(text,/Math\.(sin|cos|tan|exp|log|pow|hypot|atan2|random|cbrt|sinh|tanh|acos|asin)|\*\*|Date|performance/,file+' uses something that may differ between machines')
  }
})
test('notes together give one, notes spread evenly give nothing',()=>{
  near(order([1,1,1,1]).r,1,1e-8);near(order([0,Math.PI/2,Math.PI,-Math.PI/2]).r,0,1e-8);assert.equal(order([]).r,0)
})
test('two notes hold exactly when the pull between them beats the gap between them',()=>{
  // Adler: a pair with gap d and pull k meets when d < 2k.
  for(const w of [.1,.4,1])for(const q of [.8,.95,1.05,1.3]){
    const gap=2*PULL*w*q,ties=[[0,1,w]],note=[gap/2,-gap/2]
    near(strain(note,ties).worst,q,1e-6);assert.equal(holds(note,ties),q<1)
    assert.equal(held(run(note,ties,null,2000).went,ties),q<1,`w ${w} q ${q}`)
  }
})
test('in a line of friends the bond that snaps first is the one the law points at',()=>{
  const note=[.1,.1,.1,-.1,-.1,-.1],ties=[[0,1,.5],[1,2,.5],[2,3,.5],[3,4,.5],[4,5,.5]]
  const s=strain(note,ties);assert.deepEqual(s.at,[2,3]);near(s.worst,.3/(PULL*.5),1e-6)
})
test('friends never move the middle: every pull has an equal pull back',()=>{
  const r=dice(4),n=30,note=Array.from({length:n},()=>(r()-.5)*.2),mean=note.reduce((a,b)=>a+b)/n,ties=[]
  for(let i=1;i<n;i++)ties.push([i,Math.floor(r()*i),r()])
  const phase=note.map(()=>r()),went=note.map(()=>0);for(let h=0;h<500;h++)turnNotes({note,phase,went,ties,hand:null,lead:0},1)
  near(went.reduce((a,b)=>a+b)/n,mean*500,1e-9)
})
test('his hand moves them and nothing moves him',()=>{
  const note=[.1,-.1,.05],hand=[.8,.8,.8],{phase,went}=run(note,[],hand,600,3,.2)
  for(const w of went)near(w,.2*48,.2);assert.ok(order(phase).r>.95)
  const loose=run(note,[],[.05,.05,.05],600,3,.4);assert.ok(loose.went.some(w=>Math.abs(w-.4*48)>3),'a small hand on a far note slips')
})
test('take the hand away and his side comes apart, take one friend away and theirs does not',()=>{
  const r=dice(8),n=40,note=Array.from({length:n},()=>(r()-.5)*.24),phase=note.map(()=>0),went=note.map(()=>0)
  for(let h=0;h<200;h++)turnNotes({note,phase,went,ties:[],hand:note.map(()=>1),lead:0},1)
  const before=order(phase).r;for(let h=0;h<200;h++)turnNotes({note,phase,went,ties:[],hand:null,lead:0},1)
  assert.ok(before>.98);assert.ok(order(phase).r<.4,`${order(phase).r}`)
  const ties=[];for(let i=0;i<n;i++)for(const k of [1,2,5])ties.push([i,(i+k)%n,.6])
  const ring=ties.filter(([a,b])=>a!==7&&b!==7),rest=note.map((v,i)=>i===7?0:v)
  assert.ok(holds(rest,ring));const out=run(rest,ring,null,800,2);assert.ok(held(out.went,ring))
})
test('knots finds who is tied to whom',()=>{
  const k=knots(6,[[0,1,.5],[1,2,.5],[4,5,.5]]);assert.deepEqual(k,[[0,1,2],[4,5]])
})
test('you belong to whoever pulls you harder, and help in tune arrives whole',()=>{
  near(friendPull([.5,.5]),PULL,1e-12);assert.equal(slip(.4,.3),true);assert.equal(slip(.2,.3),false)
  assert.equal(arrives(1000,0),1000);assert.equal(arrives(1000,Math.PI),0);assert.ok(arrives(1000,1)<1000)
  assert.ok(Number.isSafeInteger(arrives(1234567,.7)))
})
test('many who give at once: what is out of tune goes back to the atom, never lost',()=>{
  const c=chorus([{give:1e6,phase:.1},{give:1e6,phase:.1}]);assert.equal(c.sent,2e6);assert.equal(c.back,0)
  const d=chorus([{give:1e6,phase:0},{give:1e6,phase:Math.PI}]);assert.equal(d.sent,0);assert.equal(d.back,2e6)
  assert.throws(()=>chorus([{give:NaN,phase:0}]),RangeError);assert.throws(()=>chorus([{give:-1,phase:0}]),RangeError)
})
test('the law calls it right on hundreds of webs it was never shown',()=>{
  let right=0,all=0,close=0
  for(let seed=1;seed<=160;seed++){
    const r=dice(seed*977),n=6+Math.floor(r()*18),spread=.05+r()*.5,note=Array.from({length:n},()=>(r()-.5)*2*spread),ties=[],seen=new Set()
    for(let i=1;i<n;i++){const j=Math.floor(r()*i);ties.push([j,i,.2+.8*r()]);seen.add(j*99+i)}
    for(let e=Math.floor(r()*n);e>0;e--){const a=Math.floor(r()*n),b=Math.floor(r()*n),i=Math.min(a,b),j=Math.max(a,b);if(i!==j&&!seen.has(i*99+j)){seen.add(i*99+j);ties.push([i,j,.2+.8*r()])}}
    const w=strain(note,ties).worst;if(Math.abs(w-1)<.1){close++;continue}
    all++;if((w<1)===held(run(note,ties,null,1200,seed).went,ties))right++
  }
  assert.ok(right/all>.95,`${right} of ${all}, ${close} too close to call`)
})
test('every law has a plain sentence',()=>{assert.deepEqual(Object.keys(laws).sort(),Object.keys(says).sort());for(const s of Object.values(says))assert.ok(s.length>12&&!s.includes('—'))})
test('bad numbers are refused',()=>{
  for(const bad of [NaN,Infinity,'1',undefined])assert.throws(()=>sine(bad),RangeError)
  assert.throws(()=>knots(3,[[0,9,.5]]),RangeError);assert.throws(()=>strain([1,NaN],[[0,1,.5]]),RangeError)
})
test('numbers too big to mean anything are refused, not answered',()=>{
  const no=(f,why)=>assert.throws(f,RangeError,why);for(const x of [1e18,-1e18,1e300]){no(()=>sine(x),`sine ${x}`);no(()=>cosine(x),`cosine ${x}`);no(()=>arrives(1e6,x),`arrives ${x}`)}near(sine(1e8),Math.sin(1e8),1e-7)
  no(()=>strain([1e200,-1e200],[[0,1,1]]),'strain');no(()=>holds([1e200,-1e200],[[0,1,1]]),'holds');for(const j of [NaN,2.5,-1,'3'])no(()=>arrives(j,0),`arrives ${j}`)
})
test('a step of the beat is refused whole or done whole',()=>{
  const fresh=()=>({note:[.1,.2,.3],phase:[0,1,2],went:[0,0,0],ties:[[0,1,.5],[1,2,.5]],hand:[0,.2,0],lead:0})
  for(const [k,v] of [['note',[.1,NaN,.3]],['note',[.1,.2]],['phase',[0,Infinity,2]],['phase',[0,1]],['went',[0,0]],['went',[0,0,NaN]],['ties',[[0,1,.5],[1,9,.5]]],['ties',[[0,1,2]]],['ties',[[0,1,NaN]]],['hand',[0,NaN,0]],['hand',[0]],['lead',NaN]]){
    const o={...fresh(),[k]:v},before=structuredClone(o);assert.throws(()=>turnNotes(o,2),RangeError,`${k} ${JSON.stringify(v)}`);assert.deepEqual(o,before,k)}
  const o=fresh();turnNotes(o,2);assert.notDeepEqual(o.phase,[0,1,2])
})
test('many hours in one call are the same as many calls of one hour',()=>{
  const make=()=>({note:[.1,-.1,.03],phase:[0,1,2],went:[0,0,0],ties:[[0,1,.9],[1,2,.7]],hand:[0,0,1.2],lead:.5}),a=make(),b=make()
  turnNotes(a,72);for(let h=0;h<72;h++)turnNotes(b,1);a.went.forEach((v,i)=>assert.ok(Math.abs(v-b.went[i])<1e-9,`${v} or ${b.went[i]}`))
  for(const bad of [NaN,Infinity,-1,'1',1e9])assert.throws(()=>turnNotes(make(),bad),RangeError)
})
// One small test for one law each. Each of them caught a bug that was planted on purpose.
test('the law of two friends says what the web says',()=>{
  for(const q of [.6,.95,1.05]){const gap=2*PULL*q;assert.equal(laws.pair(gap,1),q<1);assert.equal(holds([gap/2,-gap/2],[[0,1,1]]),q<1)}
})
test('a quarter turn out of tune, half of a gift arrives',()=>{assert.equal(arrives(1000,Math.PI/2),500);assert.equal(arrives(1000,Math.PI),0);assert.equal(arrives(1000,0),1000)})
test('two who give a quarter turn apart send half',()=>{const c=chorus([{give:1e6,phase:0},{give:1e6,phase:Math.PI/2}]);near(c.sent,1e6,2);assert.equal(c.sent+c.back,c.paid)})
test('a tie to the one just past the last is refused',()=>{assert.throws(()=>knots(3,[[0,3,.5]]),RangeError)})
test('a web that is pulled apart is never said to hold because the numbers ran out',()=>{
  near(strain([0,1e-160],[[0,1,1e-160]]).worst,strain([0,1],[[0,1,1]]).worst,1e-9);assert.equal(holds([0,1e-160],[[0,1,1e-160]]),false)
  near(strain([0,1e-170],[[0,1,1]]).worst/1e-170,strain([0,1],[[0,1,1]]).worst,1e-9)
  for(const w of [5e-324,1e-310]){assert.equal(holds([0,1],[[0,1,w]]),false);for(const ties of [[[0,1,w],[1,2,w]],[[0,1,1],[1,2,w]],[[0,1,w],[1,2,1]]]){const s=strain([0,1,2],ties);assert.ok(s.worst>1,JSON.stringify([ties,s]));assert.ok(s.at,'it says which');assert.equal(ties.find(t=>t[0]===s.at[0])[2],w,'the weak one goes first')}}
  for(const v of [.1,.3,7,1e9])for(const n of [2,3,5,7]){const s=strain(Array(n).fill(v),Array.from({length:n-1},(_,i)=>[i,i+1,.5]));assert.ok(s.worst<1e-6,`${n} notes at ${v} agree, not ${s.worst}`)}
})
test('the cosine takes every angle the sine takes',()=>{
  for(const x of [1e9,-1e9,1e9-1,1e9-3]){assert.doesNotThrow(()=>sine(x));near(cosine(x),Math.cos(x),1e-6)}
  assert.throws(()=>cosine(1e9+1),RangeError)
})
test('a beat too fast to count is refused before anyone has moved',()=>{
  for(const [k,v] of [['note',[1e308,0]],['note',[1e12,0]],['hand',[1e300,0]]]){const o={note:[.1,.2],phase:[0,1],went:[0,0],ties:[[0,1,.5]],hand:[0,.2],lead:0,[k]:v},before=structuredClone(o);assert.throws(()=>turnNotes(o,2),RangeError,k);assert.deepEqual(o,before,k)}
})
