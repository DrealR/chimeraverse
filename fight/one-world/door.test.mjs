// The door between two computers, tried inside this one (127.0.0.1): who gets in, what goes through, and what a stranger hears.   node one-world/door.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {openHost,houses,lines,DROPS} from './host.mjs'
import {link,readLink,atHome,newKey,makeSeal,when,differ,NONCE,CONTROL,TEXT,PIECE} from './door.mjs'
import {makeDoor} from './door.page.mjs'
import {makePeer} from './law.mjs'
import {toy} from './rig.mjs'
const nap=ms=>new Promise(r=>setTimeout(r,ms)),A='2001-02-03-03-32-22z',B='2001-02-03-03-35-36z',until=async(f,ms=3000)=>{for(let i=0;i<ms/10;i++){if(f())return true;await nap(10)}return false}
const doors=[]
const at=(h,who,more={})=>{const heard=[],d=makeDoor({at:h.at,port:h.port,key:h.key,who,birth:'wide.1.a~x',game:B,say:(k,v)=>heard.push([k,v]),...more});doors.push(d);return {d,heard,has:k=>{const q=heard.find(q=>q[0]===k);return q&&(q[1]??true)}}}
// A raw connection, to say what no page of ours would say.
async function raw(h,{key=h.key,origin,who='stranger1',birth='wide.1.a~x',game=B}={}){
  const w=new WebSocket(`ws://127.0.0.1:${h.port}/`,origin?{headers:{origin}}:undefined),got=[],o={w,got,closed:false,seal:null};w.binaryType='arraybuffer';w.onclose=w.onerror=()=>{o.closed=true}
  w.onmessage=async e=>{const b=new Uint8Array(e.data);if(!o.seal){const mine=crypto.getRandomValues(new Uint8Array(NONCE));o.seal=await makeSeal(key,b,mine,'page');const s=await o.seal.seal(CONTROL,JSON.stringify({k:'knock',v:1,who,birth,game})),all=new Uint8Array(NONCE+s.length);all.set(mine);all.set(s,NONCE);w.send(all);o.ready=true}else got.push(await o.seal.open(b).catch(()=>'closed to me'))}
  o.say=async(kind,body)=>{w.send(await o.seal.seal(kind,body))};await until(()=>o.closed||got.length);return o}
const word=m=>JSON.stringify(m),texts=o=>o.got.filter(m=>m.kind===TEXT).map(m=>JSON.parse(new TextDecoder().decode(m.body)))

test('a link leads into the house and nowhere else',()=>{
  const key=newKey();assert.equal(key.length,22);const l=link({at:'192.168.1.5',port:8490,key});assert.deepEqual(readLink(l),{at:'192.168.1.5',port:8490,key});assert.deepEqual(readLink('  '+l+'\n'),{at:'192.168.1.5',port:8490,key})
  for(const bad of ['8.8.8.8','172.32.0.1','127.0.0.2','0.0.0.0','192.168.1.256','192.168.01.5','169.254.1.1','example.com'])assert.equal(readLink(link({at:bad,port:8490,key})),null,bad)
  for(const bad of [link({at:'10.0.0.1',port:80,key}),link({at:'10.0.0.1',port:8490,key:key.slice(1)}),link({at:'10.0.0.1',port:8490,key:key+'a'}),'',null,{},'x'.repeat(900)+l])assert.equal(readLink(bad),null)
  assert.ok(atHome('10.1.2.3')&&atHome('172.16.0.9')&&atHome('127.0.0.1'))
  assert.deepEqual(houses({lo0:[{family:'IPv4',internal:true,address:'127.0.0.1'}],utun3:[{family:'IPv4',internal:false,address:'10.8.0.2'}],en0:[{family:'IPv6',internal:false,address:'fe80::1'},{family:'IPv4',internal:false,address:'192.168.1.5'}],en7:[{family:'IPv4',internal:false,address:'81.2.3.4'}]}),[{name:'en0',at:'192.168.1.5'},{name:'utun3',at:'10.8.0.2'}])
})
test('one door and one line, and it leads there',()=>{
  const key=newKey(),l=lines({game:'http://127.0.0.1:8080/',at:'192.168.1.5',port:8490,key});assert.deepEqual(l.map(q=>q.split('#')[0]),['http://127.0.0.1:8080/']);for(const q of l)assert.deepEqual(readLink(q),{at:'192.168.1.5',port:8490,key})
  assert.deepEqual(lines({game:'http://127.0.0.1:8080/fight/',at:'10.0.0.2',port:8490,key}).map(q=>q.split('#')[0]),['http://127.0.0.1:8080/fight/'])
})
test('two versions: the sentence says which one is newer, on both sides',()=>{
  const a={game:A,birth:'w.1~x'},b={game:B,birth:'w.2~x'};assert.match(differ(a,b),/^Their game is newer \(Feb 3, 03:35\)/);assert.match(differ(b,a),/^Your game is newer \(Feb 3, 03:35\)/);assert.match(differ({game:B,birth:'w.1~x'},{game:B,birth:'w.1~y'}),/same browser/);assert.match(differ({game:B,birth:'w.1~x'},b),/has been changed/);assert.match(differ({game:'',birth:'w.1~x'},b),/does not say/);assert.equal(when('<b>'),'')
})
test('nobody opens the house by accident',async()=>{await assert.rejects(openHost({at:'8.8.8.8',port:0}));await assert.rejects(openHost({at:'0.0.0.0',port:0}));const h=await openHost({port:0});assert.equal(h.at,'127.0.0.1');await h.close()})
test('two get in, a third does not, and whoever leaves makes room',async t=>{
  const h=await openHost({port:0});t.after(()=>{h.close();for(const d of doors.splice(0))d.close()});const a=at(h,'aaaaaaaa'),b=at(h,'bbbbbbbb');assert.ok(await until(()=>a.has('seat')));assert.equal(a.has('seat').first||b.has('seat')?.first,true);assert.ok(await until(()=>b.has('seat')));assert.equal(h.seats().length,2)
  const c=at(h,'cccccccc');assert.ok(await until(()=>c.has('sorry')));assert.equal(c.has('sorry').why,'full');assert.equal(h.seats().length,2)
  b.d.close();assert.ok(await until(()=>a.has('left')),'the other one hears it');const d=at(h,'dddddddd');assert.ok(await until(()=>d.has('seat')));assert.equal(d.has('seat').first,false);a.d.close();assert.ok(await until(()=>d.has('left')));d.d.close();await h.close()
})
test('another version stays outside, and both hear which one is newer',async t=>{
  const h=await openHost({port:0});t.after(()=>{h.close();for(const d of doors.splice(0))d.close()});const a=at(h,'aaaaaaaa');await until(()=>a.has('seat'));const b=at(h,'bbbbbbbb',{game:A});assert.ok(await until(()=>b.has('sorry')&&a.has('other')))
  assert.match(b.has('sorry').text,/^Their game is newer/);assert.match(a.has('other').text,/^Your game is newer/);assert.equal(h.seats().length,1);a.d.close();await h.close()
})
test('without the key nobody hears anything',async t=>{
  const h=await openHost({port:0});t.after(()=>{h.close();for(const d of doors.splice(0))d.close()});const a=at(h,'aaaaaaaa');await until(()=>a.has('seat'));const s=await raw(h,{key:newKey()});assert.ok(await until(()=>s.closed));assert.deepEqual(s.got,[]);assert.equal(h.wrong(),1);assert.equal(h.seats().length,1)
  const r=await fetch(`http://127.0.0.1:${h.port}/`).then(()=>'answered',()=>'nothing');assert.equal(r,'nothing')
  const wrongPage=await raw(h,{origin:'https://example.com'});assert.ok(wrongPage.closed);assert.equal(wrongPage.ready,undefined,'a page from somewhere else is not even greeted')
  const quiet=new WebSocket(`ws://127.0.0.1:${h.port}/`);let shut=false;quiet.onclose=()=>{shut=true};quiet.onerror=()=>{};assert.ok(await until(()=>shut,5000),'whoever only stands there is sent away')
  for(let i=0;i<45;i++){const x=await raw(h,{key:newKey()});assert.ok(x.closed)}const late=await raw(h);assert.ok(late.closed&&!late.got.length,'after so many wrong keys nobody new is heard');assert.equal(h.seats().length,1,'and whoever is in stays in');a.d.close();await h.close()
})
test('only presses go through, only as oneself, and only so many',async t=>{
  const h=await openHost({port:0});t.after(()=>{h.close();for(const d of doors.splice(0))d.close()});const s=await raw(h),o=await raw(h,{who:'thother1'}),w='wabcdefgh',ok={k:'press',q:1,list:[[[[1,{move:[0,0,1]}]],[]]],w,id:'stranger1'};await until(()=>o.got.length)
  await s.say(TEXT,word(ok));assert.ok(await until(()=>texts(o).length===1));assert.equal(texts(o)[0].k,'press')
  for(const bad of [word({...ok,id:'thother1'}),word({...ok,k:'run',code:'alert(1)'}),word({k:'copy',to:'thother1',w,id:'stranger1',r:1,b:0,n:0,sum:1,line:[],world:{rows:[]}}),'<script>','{','[]','"x"','null',word({...ok,q:-1}),word({...ok,list:Array(999).fill([[],[]])}),'x'.repeat(61000)])await s.say(TEXT,bad)
  for(const bad of [new Uint8Array(3),new Uint8Array(9),new Uint8Array(20),new Uint8Array(17000)])await s.say(PIECE,bad)
  const p=new Uint8Array(20),d=new DataView(p.buffer);p[0]=4;d.setUint32(1,1);d.setUint32(5,2);await s.say(PIECE,p);await nap(150);assert.equal(texts(o).length,1);assert.equal(o.got.filter(m=>m.kind===PIECE).length,0,'the middle of something nobody began');assert.equal(s.closed,false)
  for(let i=0;i<2000;i++)s.say(TEXT,word({...ok,q:i+2}));await nap(700);assert.ok(texts(o).length<1200&&texts(o).length>500,'got '+texts(o).length);assert.equal(s.closed,false)
  for(let i=0;i<DROPS+2500;i++)s.say(TEXT,word({...ok,q:i+9000}));assert.ok(await until(()=>s.closed,8000),'whoever never stops is shown out');assert.equal(h.seats().length,1);assert.equal(o.closed,false);o.w.close();await h.close()
})
test('bytes that are no message end that connection and nothing else',async t=>{
  const h=await openHost({port:0});t.after(()=>{h.close();for(const d of doors.splice(0))d.close()});const a=at(h,'aaaaaaaa');await until(()=>a.has('seat'))
  for(const bad of ['a text',new Uint8Array(4),new Uint8Array(40),new Uint8Array(70000)]){const s=await raw(h,{who:'stranger1'});assert.equal(s.closed,false);s.w.send(bad);assert.ok(await until(()=>s.closed),String(bad.length))}
  const s=await raw(h,{who:'stranger1'}),one=await s.seal.seal(TEXT,'{}');s.w.send(one);s.w.send(one);assert.ok(await until(()=>s.closed),'the same bytes twice');assert.equal(a.heard.some(q=>q[0]==='gone'),false);a.d.close();await h.close()
})
test('the Wi-Fi breaks: the seat waits, and what was said goes on',async t=>{
  const h=await openHost({port:0});t.after(()=>{h.close();for(const d of doors.splice(0))d.close()});const a=at(h,'aaaaaaaa'),b=at(h,'bbbbbbbb');await until(()=>a.has('seat')&&b.has('seat'));const w=b.d.way(),got=[];w.on(m=>got.push(m));b.d.cut();assert.ok(await until(()=>b.has('slow')));assert.ok(await until(()=>b.has('back')));assert.equal(h.seats().length,2);assert.equal(a.has('left'),undefined)
  a.d.way().send({k:'hello',w:'wabcdefgh',id:'aaaaaaaa'});assert.ok(await until(()=>got.length));assert.equal(got[0].k,'hello');await h.close();assert.ok(await until(()=>a.has('gone')&&b.has('gone')),'the host closes: both hear it')
})
test('two worlds through the door stay one world, with a copy for the second one',async t=>{
  const h=await openHost({port:0});t.after(()=>{h.close();for(const d of doors.splice(0))d.close()});const mk=who=>{const t=toy(),q=at(h,who),o={t,q};o.peer=null;o.open=()=>{const way=q.d.way();o.peer=makePeer({id:who,birth:'wide.1.a~x',bodies:2,send:m=>way.send(m),world:{copy:()=>t.copy(),put:(c,s)=>t.put(c,s),sum:()=>t.sum(),nudge(){}},silent:way.silent});way.on(m=>o.peer.hear(m,performance.now()))};return o},a=mk('aaaaaaaa'),b=mk('bbbbbbbb')
  await until(()=>a.q.has('seat')&&b.q.has('seat'));a.open();b.open();const sums=[new Map,new Map];let k=0
  const turn=()=>{[a,b].forEach((o,i)=>{for(let j=0;j<2;j++){o.peer.tick(performance.now(),[{move:[Math.sin(k+i),0,1]},{move:[1,0,Math.cos(k*2+i)]}]);for(let s;s=o.peer.take();){o.t.live(s);o.peer.lived();if(s.n%20===0)sums[i].set(s.n,o.t.sum())}}o.peer.flush(performance.now())});k++}
  a.peer.share([0],performance.now());for(let i=0;i<40;i++){turn();await nap(8)}for(let i=0;i<60&&!b.peer.offers().length;i++){b.peer.look(performance.now());turn();await nap(8)}assert.ok(b.peer.join(b.peer.offers()[0].w,performance.now()))
  for(let i=0;i<300;i++){turn();await nap(5)}assert.equal(b.peer.state(),'in');let same=0;for(const [n,v] of sums[1])if(sums[0].has(n)){assert.equal(sums[0].get(n),v,'step '+n);same++}assert.ok(same>10,'compared '+same);assert.deepEqual(b.peer.line().map(q=>q[1]).sort(),[0,1])
  a.peer.leave(performance.now());a.q.d.close();for(let i=0;i<60;i++){b.peer.tick(performance.now(),[{},{}]);for(let s;s=b.peer.take();){b.t.live(s);b.peer.lived()}b.peer.flush(performance.now());await nap(8)}assert.equal(b.peer.state(),'keeper','their world goes on');b.q.d.close();await h.close()
})
test('the Wi-Fi stays away longer than the seat waits: each goes on alone, and back it is one world again, whoever was away',async t=>{
  const h=await openHost({port:0,now:()=>performance.now()*8,every:100});t.after(()=>{h.close();for(const d of doors.splice(0))d.close()}) // a host whose seconds are eight times as short
  for(const away of [1,0]){
    const off=[false,false],who=['aaaaaaa'+away,'bbbbbbb'+away],l=who.map((w,i)=>{const t=toy(),q=at(h,w,{Socket:function(u){return new WebSocket(off[i]?'ws://127.0.0.1:1/':u)}}),o={t,q,sums:new Map};o.open=()=>{const way=q.d.way();o.peer=makePeer({id:w,birth:'wide.1.a~x',bodies:2,send:m=>way.send(m),world:{copy:()=>t.copy(),put:(c,s)=>t.put(c,s),sum:()=>t.sum(),nudge(){}},silent:way.silent});way.on(m=>o.peer.hear(m,performance.now()))};return o}),[a,b]=l;let k=0
    const turn=async n=>{for(;n--;){for(const o of l){for(let j=0;j<2;j++){o.peer.tick(performance.now(),[{move:[Math.sin(k),0,1]},{move:[1,0,Math.cos(k*2)]}]);for(let s;s=o.peer.take();){o.t.live(s);o.peer.lived();if(s.n%20===0)o.sums.set(s.n,o.t.sum())}}o.peer.flush(performance.now())}k++;await nap(5)}}
    assert.ok(await until(()=>a.q.has('seat')));assert.ok(await until(()=>b.q.has('seat')));a.open();b.open();a.peer.share([0],performance.now());await turn(40);for(let i=0;i<60&&!b.peer.offers().length;i++){b.peer.look(performance.now());await turn(1)}assert.ok(b.peer.join(b.peer.offers()[0].w,performance.now()));await turn(120);assert.equal(b.peer.state(),'in')
    off[away]=true;l[away].q.d.cut();await turn(300);assert.ok(l[1-away].q.has('left'),'the other one heard it');assert.equal(l[1-away].peer.state(),'keeper','and goes on');off[away]=false;assert.ok(await until(()=>l[away].q.has('back')),'back');await turn(300)
    assert.deepEqual(l.map(o=>o.peer.state()).sort(),['in','keeper'],'one keeper');for(const o of l)o.sums.clear();await turn(120);let same=0;for(const [n,v] of b.sums)if(a.sums.has(n)){assert.equal(a.sums.get(n),v,'step '+n);same++}assert.ok(same>5,'compared '+same);assert.deepEqual(l.map(o=>o.peer.line().length),[2,2]);for(const o of l){o.peer.leave(performance.now());o.q.d.close()}assert.ok(await until(()=>!h.seats().length))
  }
})
