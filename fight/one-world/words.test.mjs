// What a window may say to another one, and everything it may not.   node words.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {hands,lasting,lost,merge,pack,unpack,word,heard,thin,FIELDS,STROKE} from './words.mjs'
const ID='abcdef0123',W='w0123456789',base={w:W,id:ID}
test('hands come out as only what the law knows, small and within bounds',()=>{
  const h=hands({move:[1e99,-.123456789,-0],boost:1,guard:true,power:'beam',act:'<b>x</b>',target:1,jobs:['quick','quick; drop','run'],on:['boost'],auto:false,evil:'x',__proto__:{a:1},stroke:[[0,0,0],[1,0,.12]],lean:9,grab:false,call:true})
  assert.deepEqual(h,{move:[1e6,-4045/32768,0],guard:true,call:true,grab:false,auto:false,lean:2,target:1,power:'beam',stroke:[[0,0,0],[1,0,3932/32768]],jobs:['quick','run'],on:['boost']})
  assert.ok(Object.is(h.move[2],0),'no minus nothing');assert.equal('evil' in h,false);assert.equal(h.boost,undefined)
  assert.deepEqual(hands(h),h,'cleaning twice changes nothing')
})
test('nonsense is no hands at all, and never throws',()=>{
  for(const x of [null,undefined,0,1,'x',[],()=>1,NaN,true])assert.equal(hands(x),null)
  for(const x of [{move:'abc'},{move:[1,2]},{move:[NaN,0,0]},{stroke:[[0,0]]},{stroke:[[0,0,1],[0,0,0]]},{stroke:Array.from({length:STROKE+1},(_,i)=>[i,0,i])},{jobs:'run'},{target:-1},{target:1.5},{target:1e9},{mate:'0'},{power:{}},{aim:{}},{lean:Infinity},{throw:[0,0]},{full:'yes'}])assert.deepEqual(hands(x),{},JSON.stringify(x))
})
test('a long drawing is thinned, both ends stay, time still runs forward',()=>{
  const p=Array.from({length:500},(_,i)=>[i/500,Math.sin(i/50),i/400]),q=thin(p);assert.equal(q.length,STROKE);assert.deepEqual(q[0],p[0]);assert.deepEqual(q.at(-1),p.at(-1));assert.ok(hands({stroke:q}).stroke.every((v,i,a)=>!i||v[2]>=a[i-1][2]));assert.equal(hands({stroke:q}).stroke.length,STROKE)
})
test('what is held lasts, what is done once is done once, and nothing done is dropped when two are laid together',()=>{
  const a=hands({move:[0,1,0],boost:true,stroke:[[0,0,0],[1,0,.1]],power:'beam',jobs:['quick'],on:['run'],act:'give',auto:true}),l=lasting(a)
  assert.deepEqual(l,{move:[0,1,0],boost:true,auto:true,jobs:[],on:['run']});assert.equal(lasting(null),null)
  const m=merge(a,hands({move:[1,0,0],jobs:['jump'],on:[],power:'well'}));assert.deepEqual(m.move,[1,0,0]);assert.equal(m.power,'well');assert.deepEqual(m.stroke,a.stroke);assert.equal(m.act,'give');assert.deepEqual(m.jobs,['quick','jump']);assert.equal(m.boost,undefined);assert.deepEqual(merge(null,a),a);assert.deepEqual(merge(a,null),a)
})
test('a row of steps packs small and comes back the same',()=>{
  const h=hands({move:[0,1,0]}),g=hands({move:[0,1,0],power:'beam'}),list=[{hands:[h,null],words:[]},{hands:[h,null],words:[['came',ID,1]]},{hands:[g,h],words:[]},{hands:[g,h],words:[]}]
  assert.deepEqual(unpack(pack(list),2),list);assert.deepEqual(pack(list)[3],[0,0]);assert.ok(JSON.stringify(pack(list)).length<JSON.stringify(list).length/1.5)
  assert.equal(unpack([[0,0]],2),null,'the first one has to say it in full');assert.equal(unpack([[h]],2),null);assert.equal(unpack([[h,null,[['came',ID,7]]]],2),null);assert.equal(unpack('x',2),null);assert.equal(unpack([[{move:[1,1,1],x:1},null]],2)[0].hands[0].x,undefined)
})
test('only known words, with known things in them',()=>{
  for(const w of [['came',ID,-1],['came',ID,1],['went',ID],['out',0,-1],['out',1,3]])assert.deepEqual(word(w,2),w)
  for(const w of [null,'came',['came'],['came','<img>',0],['came',ID,2],['came',ID,.5],['out',-1,0],['out',0,99],['eval','1'],['constructor',ID],['went',{}],[['came'],ID,0],['came',ID,0,'more']])assert.equal(word(w,2),null,JSON.stringify(w))
})
test('messages: every kind is read back as only its own fields',()=>{
  const good=[{k:'hello',...base},{k:'here',...base,r:1,n:5,b:0,birth:'b1-2:x',line:[[ID,0]]},{k:'ask',...base,birth:'b1',want:true},{k:'no',...base,to:ID,why:'other'},{k:'steps',...base,r:1,b:0,at:4,list:[[{move:[0,1,0]},null]],a:[[ID,4]],c:[4,'mark',77]},{k:'press',...base,q:3,list:[[[[0,{boost:true}]],[]]]},{k:'gap',...base,from:3,to:9},{k:'bye',...base,n:4},{k:'pass',...base,to:ID,n:4},{k:'claim',...base,r:2,n:4},{k:'alive',...base,n:4,hidden:true}]
  for(const m of good){const got=heard({...m,extra:'x',script:'<b>'},2);assert.ok(got,m.k);assert.equal(got.extra,undefined);assert.equal(got.script,undefined);assert.equal(got.k,m.k)}
  assert.deepEqual(heard(good[4],2).list,[{hands:[{move:[0,1,0]},null],words:[]}])
})
test('broken and hostile messages are dropped, and nothing throws',()=>{
  const deep={};let d=deep;for(let i=0;i<2000;i++)d=d.x={}
  const bad=[null,undefined,1,'steps',[],{},{k:'steps'},{k:'__proto__',...base},{k:'constructor',...base},{k:'toString',...base},{k:['hello'],...base},{k:'hello',w:W,id:'<script>'},{k:'hello',w:W,id:ID+'x'.repeat(99)},{k:'hello',w:{},id:ID},{k:'steps',...base,r:1,b:0,at:-1,list:[[null,null]]},{k:'steps',...base,r:NaN,b:0,at:1,list:[[null,null]]},{k:'steps',...base,r:1,b:0,at:1,list:Array.from({length:5000},()=>[null,null])},{k:'steps',...base,r:1,b:0,at:1e300,list:[[null,null]]},{k:'steps',...base,r:1,b:0,at:1,list:[[null,null]],c:[1,'whole','x']},{k:'steps',...base,r:1,b:0,at:1,list:deep},{k:'press',...base,q:1,list:Array.from({length:99},()=>[[],[]])},{k:'press',...base,q:1,list:[[[[0,0,0]],[]]]},{k:'press',...base,q:1,list:[[[[9,{}]],[]]]},{k:'press',...base,q:1,list:[[[[0,{}],[0,{}],[1,{}]],[]]]},{k:'press',...base,q:1,list:[[[],[['came',ID,0]]]]},{k:'gap',...base,from:9,to:3},{k:'gap',...base,from:0,to:1e9},{k:'claim',...base,r:1e18,n:1},{k:'here',...base,r:1,n:5,b:0,birth:'x y <b>',line:[]},{k:'here',...base,r:1,n:5,b:0,birth:'x',line:Array(99).fill([ID,0])}]
  bad.forEach((m,i)=>assert.equal(heard(m,2),null,i+' '+String(m?.k)))
  const trap=new Proxy({},{get(){throw new Error('boo')}});assert.equal(heard(trap,2),null)
})
test('ten thousand scrambled messages never throw',()=>{
  let x=1;const r=n=>{x=Math.imul(x^x>>>15,2246822519)+1|0;return (x>>>0)%n},junk=[null,undefined,0,-1,1e308,NaN,'x','__proto__',[],{},[[]],true,()=>1,new Uint8Array(3),ID,{move:[1]},'steps']
  for(let i=0;i<1e4;i++){const m={k:['hello','here','ask','no','steps','press','gap','bye','pass','claim','alive','copy'][r(12)],...base};for(const f of ['r','n','b','at','list','a','c','q','from','to','line','birth','want','why','hidden','rows','sum'])if(r(3))m[f]=junk[r(junk.length)];const h=heard(m,2);if(h)assert.equal(h.w,W)}
})
test('every press the law reads is in the list (this one needs the game beside it)',async t=>{
  let law,feet;try{const {readFileSync}=await import('node:fs');law=readFileSync(new URL('../arena.mjs',import.meta.url),'utf8');feet=readFileSync(new URL('../climb.mjs',import.meta.url),'utf8')}catch{return t.skip('not laid')}
  const body=law.slice(law.indexOf('function clean(x'),law.indexOf('export function arena(')),ask=feet.slice(feet.indexOf('export const asked=x=>'));const names=new Set([...body.matchAll(/\bx\.([a-z]+)/g),...ask.slice(0,ask.indexOf('\n}')).matchAll(/\bx\.([a-z]+)/g)].map(m=>m[1]))
  assert.ok(names.size>=25,[...names].join());for(const n of names)assert.ok(FIELDS.includes(n),`the law reads "${n}": give it a line in words.mjs, or it is lost between two windows`)
})
test('a press nobody wrote into the list is noticed',()=>{assert.deepEqual(lost({move:[0,1,0],boost:false,act:null,stroke:[[0,0,0],[1,0,.1]],lean:.75,gift:true}),['gift']);assert.deepEqual(lost({power:'be am'}),['power']);assert.deepEqual(lost({fresh:false,grab:false,pull:false,guard:false}),[]);assert.deepEqual(lost(null),[])})
