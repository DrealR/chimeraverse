// A small web with everything in it that a fight has: hidden memory, rules, circles, long lists.   node whole.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeWhole,counts,bare} from './whole.mjs'
const hid=new WeakMap,keep=(it,read,write)=>{const was=hid.get(it);if(was)was.push({read,write});else hid.set(it,[{read,write}]);return it},told=it=>hid.get(it)?.map(h=>h.read())??null
const W=makeWhole({told,hidden:it=>hid.get(it)})
const die=n=>{let x=n;return keep(()=>x=x*48271%2147483647,()=>({set:[x],held:[]}),v=>{[x]=v})},RULE=Object.freeze({name:'cut',deep:Object.freeze([1,2])})
function world(seed=7){
  const roll=die(seed),a={x:[0,0,0],hp:5,rule:RULE,foe:null,trail:[],name:'a'},b={x:[1,0,0],hp:5,rule:RULE,foe:a,trail:[],name:'b'};a.foe=b;const s={tick:0,f:[a,b],cells:new Uint8Array(300).fill(3),odd:new Map([['k',{n:1}],[a,2]]),some:new Set([1,b]),bolts:[],gaps:[]},wits=new Map;let think=die(3),count=0
  const step=keep(()=>{s.tick++;count++;const r=roll();s.f[r%2].x[r%3]+=r/2147483647;s.cells[r%300]=r%9;s.f[r%2].trail.push(Object.freeze([r%7,r%5]));if(s.f[r%2].trail.length>5)s.f[r%2].trail.shift();if(r%50===0)think=die(r);s.odd.set('n'+r%4,{n:think()});if(r%3===0)s.odd.delete('n'+r%4);if(r%5===0)s.some.add(r%11);if(r%7===0)a.extra={r,list:[r,{r}]};if(r%11===0)delete a.extra;s.gaps[3]=r;s.bolts=r%6===0?[{grow:die(r)}]:[]},()=>({set:[think,count],held:[roll,s,wits]}),v=>{[think,count]=v})
  const roots=[step,s];return {s,step,roots,wits,B:W.births(roots)}
}
const go=(w,n)=>{for(let i=0;i<n;i++)w.step();return w},calm=w=>{let p,i=0;while(!(p=W.pack(w.roots,w.B))&&i++<50)w.step();return structuredClone(p)}
test('a copy from a world that has run a while makes another one the same, and it stays the same',()=>{
  for(const n of [0,3,77,500]){const a=go(world(),n),p=calm(a),b=go(world(),n*3+1);assert.notEqual(W.sum(a.roots),W.sum(b.roots));const f0=b.s.f[0],cells=b.s.cells;W.put(W.check(p,b.roots,b.B));assert.equal(W.sum(a.roots),W.sum(b.roots));assert.equal(b.s.f[0],f0,'our own body, not a new one');assert.equal(b.s.cells,cells);assert.equal(b.s.f[0].foe,b.s.f[1]);go(a,300);go(b,300);assert.equal(W.sum(a.roots),W.sum(b.roots));assert.ok(Object.isFrozen(b.s.f[0].trail[0]))}
})
test('one number notices the smallest difference: a digit, minus nothing, an order, who holds whom, what nobody can see',()=>{
  const a=go(world(),50),n=W.sum(a.roots),same=()=>W.sum(a.roots)===n;assert.ok(same());a.s.f[0].x[1]+=1e-15*Math.max(1,Math.abs(a.s.f[0].x[1]));assert.ok(!same())
  for(const f of [w=>{w.s.f[0].hp=-0},w=>{w.s.cells[299]^=1},w=>{w.s.f.reverse()},w=>{w.s.f[0].foe=w.s.f[0]},w=>{hid.get(w.step)[0].write([told(w.step)[0].set[0],9])}]){const p=go(world(),50),q=go(world(),50);p.s.f[0].hp=q.s.f[0].hp=0;assert.equal(W.sum(p.roots),W.sum(q.roots));f(q);assert.notEqual(W.sum(p.roots),W.sum(q.roots))}
})
test('while something with a rule of its own is half done there is no copy',()=>{const a=go(world(),20);a.s.bolts=[{grow:die(1)}];assert.equal(W.pack(a.roots,a.B),null);a.s.bolts=[];assert.ok(W.pack(a.roots,a.B))})
test('a rule that was made later is found by its place, when one like it stood there at the beginning',()=>{
  const seat=w=>{w.s.seat=die(5);w.B=W.births(w.roots);return w},a=seat(world()),b=seat(world());a.s.seat=die(77);a.s.seat();b.s.seat=die(3);const p=structuredClone(W.pack(a.roots,a.B));W.put(W.check(p,b.roots,b.B));assert.equal(W.sum(a.roots),W.sum(b.roots));assert.equal(a.s.seat(),b.s.seat())
  const c=seat(world());c.s.seat=()=>4;assert.throws(()=>W.check(p,c.roots,c.B),/Something else/);c.s.seat=null;assert.throws(()=>W.check(p,c.roots,c.B),/Something else/);a.s.other=die(1);assert.equal(W.pack(a.roots,a.B),null,'nothing like it stood there')
})
// Every way we could think of to send something that is not a world.
const spoil={
  'no rows':p=>({}),'null':()=>null,'a word':()=>'x','rows of nothing':p=>({rows:[null]}),'too many rows':p=>({rows:Array(60001).fill({d:'thing',k:[],v:[]})}),
  'an unknown name':p=>{p.rows[1].w='#1/pno';return p},'another kind':p=>{p.rows.find(q=>q.d==='list').d='thing';return p},'a rule':p=>{p.rows.push({d:'rule'});return p},'remembers more':p=>{p.rows[0].t[0].s.push(1);return p},'holds another':p=>{p.rows[0].t[0].h.reverse();return p},
  'points outside':p=>{p.rows[1].v[0]={r:1e6};return p},'points at a name':p=>{p.rows[1].v[0]={r:'x'};return p},'a thing where data belongs':p=>{p.rows[1].v[0]={r:1,x:2};return p},'a rule as a value':p=>{p.rows[1].v[0]=()=>1;return p},
  'the root of everything':p=>{const q=p.rows.find(q=>q.k&&q.d==='thing');q.k[0]='__proto__';return p},'a maker':p=>{const q=p.rows.find(q=>q.k&&q.d==='thing');q.k[0]='constructor';return p},'a name that is no word':p=>{p.rows.find(q=>q.k&&q.d==='thing').k[0]={};return p},'the same name twice':p=>{const q=p.rows.find(q=>q.k&&q.d==='thing');q.k[1]=q.k[0];return p},
  'a long list of another length':p=>{p.rows.find(q=>q.a).a=new Uint8Array(301);return p},'a long list of another kind':p=>{p.rows.find(q=>q.a).a=new Float64Array(300);return p},'no long list':p=>{p.rows.find(q=>q.a).a={length:300,byteLength:-1e9};return p},
  'a word where a number stands':p=>{const q=p.rows.find(q=>q.k?.includes('hp'));q.v[q.k.indexOf('hp')]='5';return p},'a number beyond everything':p=>{const q=p.rows.find(q=>q.k?.includes('hp'));q.v[q.k.indexOf('hp')]=1e300;return p},'a very long word':p=>{const q=p.rows.find(q=>q.k?.includes('name'));q.v[q.k.indexOf('name')]='x'.repeat(1e4);return p},
  'half a pair':p=>{p.rows.find(q=>q.m?.length).m.pop();return p},'names without things':p=>{p.rows[1].v.pop();return p},'a list with a name in it':p=>{const q=p.rows.find(q=>q.n!==undefined);q.k[0]='length';return p},'an endless list':p=>{const q=p.rows.find(q=>q.n!==undefined);q.n=4e9;return p},'another rule of the game':p=>{p.rows.find(q=>q.c!==undefined).c^=1;return p},'writes what never changes':p=>{const q=p.rows.find(q=>q.c!==undefined);delete q.c;q.k=['name'];q.v=['x'];return p},'stands nowhere':p=>{p.rows.push({d:'rule',p:[999999,'p','x'],y:1});return p}
}
test('a hostile copy is refused before anything is written, whatever is wrong with it',()=>{
  const a=go(world(),60),good=calm(a),b=go(world(),40),was=W.sum(b.roots);for(const [name,f] of Object.entries(spoil)){let p=structuredClone(good);p=f(p);assert.throws(()=>W.check(p,b.roots,b.B),undefined,name);assert.equal(W.sum(b.roots),was,name)}
  assert.equal({}.polluted,undefined);W.put(W.check(good,b.roots,b.B));assert.equal(W.sum(b.roots),W.sum(a.roots))
})
test('the longest text a rule brings along goes over, and a longer one than any does not',()=>{const a=go(world(),20),b=go(world(),5);a.s.f[0].name='x'.repeat(711);W.put(W.check(calm(a),b.roots,b.B));assert.equal(b.s.f[0].name.length,711);assert.equal(W.sum(a.roots),W.sum(b.roots));a.s.f[0].name='x'.repeat(2001);assert.throws(()=>W.check(calm(a),b.roots,b.B),/too long/)})
test('a very long list is read one page at a time, and every page has its turn',()=>{const a={big:new Uint8Array(200000)},b={big:new Uint8Array(200000)};b.big[150000]=1;assert.notEqual(W.sum([a]),W.sum([b]));let n=0;for(let t=0;t<13;t++)if(W.sum([a],t)!==W.sum([b],t))n++;assert.equal(n,1)})
test('another rule in the same place is another game, even if it remembers as much',()=>{
  const two=()=>{let n=1;return keep(()=>n+2,()=>({set:[n],held:[]}),v=>{[n]=v})},three=()=>{let n=1;return keep(()=>n+3,()=>({set:[n],held:[]}),v=>{[n]=v})}
  assert.notEqual(W.make(two(),told(two())),W.make(three(),told(three())));assert.equal(W.make(two(),told(two())),W.make(two(),told(two())))
  const of=(...r)=>W.made(W.births(r));assert.equal(of({a:two(),l:new Uint8Array(4)}),of({a:two(),l:new Uint8Array(4)}));assert.notEqual(of({a:two()}),of({a:three()}));assert.notEqual(of({l:new Uint8Array(4)}),of({l:new Uint8Array(5)}));assert.notEqual(of({a:{}}),of({a:{},b:{}}))
})
test('what is only written down for the picture is no difference, is not in a copy, and is left alone by one',()=>{
  const world=(n,...l)=>{const s={dirty:new Set(l),n,deep:{m:1}};return {roots:[s],s}},a=world(4,7,8),b=world(5,9),B=W.births(a.roots),C=W.births(b.roots)
  assert.equal(W.sum(world(4,1).roots),W.sum(world(4).roots));assert.notEqual(W.sum(a.roots),W.sum(b.roots));assert.equal(W.made(B),W.made(W.births(world(4).roots)))
  const c=structuredClone(W.pack(a.roots,B));assert.ok(!JSON.stringify(c).includes('dirty'));W.put(W.check(c,b.roots,C));assert.equal(b.s.n,4);assert.deepEqual([...b.s.dirty],[9]);assert.equal(W.sum(a.roots),W.sum(b.roots))
  c.rows[0].k.push('dirty');c.rows[0].v.push(3);assert.throws(()=>W.check(c,b.roots,C),/Not a name/)
})
test('a remark is not a rule: two copies that differ only in what is said beside the rules are the same game',()=>{
  const one=()=>{let n=1;return keep(()=>n+2 /* the old story */,()=>({set:[n],held:[]}),v=>{[n]=v})},two=()=>{let n=1;return keep(()=>n+2 /* another one, and longer */,()=>({set:[n],held:[]}),v=>{[n]=v})}
  assert.notEqual(String(one().step??one),String(two().step??two));assert.equal(W.make(one(),told(one())),W.make(two(),told(two())))
  assert.equal(bare("a=1 // no\nb=2"),bare('a=1 // yes\nb=2'));for(const [x,y] of [["a='x//1'","a='x//2'"],['a=`//${1}`','a=`//${2}`'],['a="/*1*/"','a="/*2*/"'],["a='\\'//1'","a='\\'//2'"],['a=1 // x\nb=2','a=1 // x\nb=3']])assert.notEqual(bare(x),bare(y),x)
})
test('a browser that works out one sine in a slightly other way is noticed',()=>{
  assert.equal(counts(),counts());const other=Object.fromEntries(Object.getOwnPropertyNames(Math).map(k=>[k,Math[k]]));assert.equal(counts(other),counts());let k=0
  other.sin=x=>{const v=Math.sin(x);return ++k===200?v*(1+2**-52):v};assert.notEqual(counts(other),counts());const t=performance.now();counts();assert.ok(performance.now()-t<50)
})
