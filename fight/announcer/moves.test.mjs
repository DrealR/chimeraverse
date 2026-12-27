// The names. Run: node --test moves.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {MOVES,makeList,checked,fromCard,came,makeEar,growing} from './moves.mjs'
const two={tick:1,phase:'fight',f:[{i:0,side:0,x:[0,0,0]},{i:1,side:1,x:[4,0,0]}]}
test('every move has a name of one to three words, half a sentence, a button and a size, and no two share a name',()=>{
  const names=new Set
  for(const m of MOVES){assert.match(m.id,/^[a-z]+$/);const n=m.name.split(' ').length;assert.ok(n>=1&&n<=3,m.name);assert.ok(m.name.length<=20,m.name);assert.ok(m.does.length>8&&m.does.length<=60,m.id+' '+m.does.length);assert.ok(!/[—–]/.test(m.name+m.does));assert.ok(m.by.length>=1);assert.ok([1,2,3].includes(m.big));assert.ok(!names.has(m.name),m.name);names.add(m.name)}
  assert.ok(MOVES.length>=42)})
test('nobody is called he or she anywhere',()=>{for(const m of MOVES)assert.doesNotMatch(m.name+' '+m.does,/\b(he|she|his|her|him|hers)\b/i)})
test('each thing the fight can say has the right name, and the right one did it',()=>{const L=makeList(),is=(e,id,who=e.by,more=[])=>{const c=came(e,two,[e,...more],L);assert.deepEqual(c,id&&{id,who},JSON.stringify(e));if(id)assert.ok(L.has(id),id)}
  for(const [shape,id] of [['tap','tap'],['left','side'],['right','side'],['up','up'],['down','down'],['triangle','triangle'],['zed','zed'],['circle','circle'],['square','square']])is({type:'swing',by:0,shape},id)
  for(const fist of ['jab','cross','kick','launch','knee','hook','slam','send','spike'])is({type:'fist',by:1,fist},fist)
  for(const [type,id] of [['beam','beam'],['well','well'],['step','step'],['will-pull','pull'],['will-push','push'],['will-bear','bear'],['gather','charge'],['guard','guard'],['dodge','dodge'],['breakout','loose'],['launch','takeoff'],['blast','blast'],['call','home'],['release','everyone'],['tag','swap'],['join','one'],['mend','mend'],['wind','wind']])is({type,by:0},id)
  is({type:'size',by:0,to:'small'},'small');is({type:'size',by:1,to:'big'},'big');is({type:'size',by:0,to:'own'},null)
  is({type:'grab',by:0,to:1},'got');is({type:'grab',by:0,to:-1},'lift');is({type:'fling',by:0,to:1},'throw');is({type:'fling',by:0,to:-1,kind:'bus'},'deliver')
  is({type:'spring',by:0},'echo',1) // the event names who swung
  is({type:'saber-out',by:1,to:0,why:'let'},'away',0)})
test('what did not come out is not named',()=>{const L=makeList(),none=(e,more=[],s=two)=>assert.equal(came(e,s,[e,...more],L),null,JSON.stringify(e))
  none({type:'rush',by:0,tip:9});none({type:'force-no',by:0,move:'push'});none({type:'saber-out',by:1,to:0,why:'hit'});none({type:'mend'});none({type:'hit',by:0});none({type:'beam'});none({type:'beam',by:-1});none({type:'swing',by:0,shape:'spiral'});none(null);none({})
  none({type:'hurl',by:0},[{type:'bare',by:0}]) // nothing near to lift
  assert.ok(came({type:'hurl',by:0},two,[{type:'bare',by:1}],L))
  none({type:'grab',by:0,to:1},[],{f:[{i:0,side:0},{i:1,side:0}]}) // a friend who is caught is not held
  none({type:'spring',by:0},[],{f:[{},{},{}]})}) // three of them, and it does not say who guarded
test('another block or a card adds a move with plain data and no code',()=>{
  const L=makeList();L.add({id:'cloud-ride',name:'Up We Go',does:'Rides the cloud',by:'jump',big:3});assert.equal(L.get('cloud-ride').name,'Up We Go');assert.deepEqual([...L.get('cloud-ride').by],['jump'])
  assert.deepEqual(came({type:'move',by:1,id:'cloud-ride'},two,[],L),{id:'cloud-ride',who:1});assert.equal(came({type:'move',by:1,id:'nobody-knows'},two,[],L),null)
  L.card({id:'tide-wall',name:'Tide Wall',matter:'water',shape:'wall'});const m=L.get('card/tide-wall');assert.equal(m.name,'Tide Wall');assert.equal(m.does,'A wall of water');assert.equal(m.big,3)
  assert.deepEqual(came({type:'anything',by:0,card:'tide-wall'},two,[],L),{id:'card/tide-wall',who:0});assert.equal(makeList().get('card/tide-wall'),null,'one list does not change another');assert.equal(MOVES.some(m=>m.id==='cloud-ride'),false)
  L.add({id:'jab',name:'New Name',does:'x',by:'quick'});assert.equal(L.get('jab').name,'New Name')})
test('a name somebody else wrote is cut to what fits, and nothing in it can be anything but words',()=>{
  assert.equal(checked({id:'x',name:'  <img src=x onerror=1>  Big   Loud Very Long Name ',does:'a\nb'}).name,'img src x');assert.equal(checked({id:'x',name:'a\u0000b\u202ec'}).name,'a b c');assert.ok(checked({id:'x',name:'w'.repeat(99)}).name.length<=26);assert.equal(checked({id:'x',name:'Ola Água'}).name,'Ola Água')
  for(const bad of [null,{},{id:'x'},{id:'X Y',name:'a'},{id:'x',name:'<<>>'},{id:'__proto__',name:'a'}])assert.throws(()=>checked(bad))
  assert.equal(fromCard({id:'a',name:'b'}).does,'')})
test('a move that is held says so again and again, and is named once',()=>{const L=makeList(),E=makeEar(L);let n=0;for(let i=0;i<120;i++)n+=E.hear([{type:'will-bear',by:0}],two,i/120).length;assert.equal(n,1);n=0;for(let i=0;i<6;i++)n+=E.hear([{type:'fist',by:0,fist:'jab'}],two,2+i*.2).length;assert.equal(n,6,'but six quick hits are six')
  const both=E.hear([{type:'beam',by:0},{type:'beam',by:1}],two,9);assert.deepEqual(both.map(q=>q.who),[0,1])})
test('a heavy blow that was held back is named when it is let go',()=>{const E=makeEar(makeList()),s=q=>({f:[{i:0,side:0,fist:q},{i:1,side:1}]});assert.equal(E.hear([],s({move:'launch',phase:'wind',wind:.4}),1).length,0);const out=E.hear([],s({move:'launch',phase:'act',sprung:true}),1.5);assert.equal(out[0].move.id,'launch');assert.equal(E.hear([],s({move:'launch',phase:'act',sprung:true}),1.6).length,0);E.hear([],s({move:null,sprung:true}),1.9);assert.equal(E.hear([],s({move:'send',sprung:true}),2.4)[0].move.id,'send')})
test('what is held grows, and never past full',()=>{
  assert.equal(growing({}),null);assert.equal(growing(null),null)
  const beam=[growing({draw:{age:0}}),growing({draw:{age:.3}}),growing({bank:{extra:0}}),growing({bank:{extra:9e6}}),growing({bank:{extra:9e9}})];beam.forEach((g,i)=>{assert.equal(g.id,'beam');if(i)assert.ok(g.k>=beam[i-1].k&&g.k<=1)});assert.equal(beam.at(-1).k,1)
  assert.deepEqual(growing({fist:{phase:'wind',wind:.45}}),{id:'wind',k:.5});assert.equal(growing({fist:{phase:'act',wind:.45}}),null);assert.equal(growing({gather:true,charge:2e7}).k,.5);assert.equal(growing({downed:{part:4,t:.4}}).id,'blast');assert.equal(growing({downed:{part:2,t:.4}}),null);assert.equal(growing({gather:true,charge:NaN}).k,0)})
