// What each of the two sees, with a stand-in for the door and for the world they share.   node one-world/together.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeTogether,built} from './together.mjs'
import {link,newKey} from './door.mjs'
const nap=ms=>new Promise(r=>setTimeout(r,ms)),until=async f=>{for(let i=0;i<200;i++){if(f())return true;await nap(5)}return false},L=link({at:'192.168.1.5',port:8490,key:newKey()})
class Thing{constructor(t){this.tag=t;this.list=[];this.hidden=false;this.textContent='';this.value='';this.on={}}append(...l){this.list.push(...l)}replaceChildren(...l){this.list=l}setAttribute(k,v){this[k]=v}addEventListener(k,f){this.on[k]=f}}
function side(hash=''){
  const bar=new Thing('bar'),log=[],doors=[],place={href:'http://127.0.0.1:8080/b/2001-02-03-03-35-36z/fight/',hash,clear(){this.hash='';log.push('clear')}}
  const ours={birth:'w.1~x',on:false,ready:true,line:1,peer:{line:()=>Array(ours_.line).fill([])},through(f){if(ours.on)return false;log.push(f?'through':'near');return true},share(sure){log.push('share');if(ours.ready)ours.on=sure===true},join(){log.push('join');if(ours.ready){ours.on=true;ours_.line=2}},leave(){log.push('leave');ours.on=false}},ours_=ours
  const make=o=>{const d={o,open:true,alone:true,other:()=>!d.alone,way:()=>({}),close(){d.open=false}};doors.push(d);return d}
  const t=makeTogether({ours,doc:{createElement:q=>new Thing(q),body:new Thing('body')},bar,place,make,every:(f,ms)=>setInterval(f,ms/60)});return {t,ours,log,doors,place,bar,seen:()=>[t.sheet,...t.sheet.list,...t.sheet.list.flatMap(q=>q.list)].map(q=>q.textContent).join(' ')}
}
test('the link of the host: out of the address bar, never on the screen, and nothing is called before Go in',async()=>{
  const a=side('#'+L.split('#')[1]);assert.equal(a.t.at,'asked');assert.equal(a.place.hash,'');assert.equal(a.doors.length,0);assert.ok(!/192|\.\d/.test(a.seen()));await a.t.press('Go in');assert.equal(a.doors.length,1);assert.deepEqual([a.doors[0].o.at,a.doors[0].o.port,a.doors[0].o.game,a.doors[0].o.birth],['192.168.1.5',8490,'2001-02-03-03-35-36z','w.1~x']);a.t.close()
  const b=side();assert.equal(b.t.at,'shut');assert.ok(b.t.sheet.hidden);b.t.button.on.click();assert.equal(b.t.field.type,'password');b.t.field.value='https://example.com/#nothing';b.t.press('Go in');assert.match(b.t.said,/not a link of ours/);assert.equal(b.doors.length,0);b.t.field.value=L;b.t.press('Go in');assert.equal(b.t.field.value,'');assert.ok(await until(()=>b.doors.length===1));b.t.close();assert.equal(b.doors[0].open,false)
  assert.equal(side('#together=8.8.8.8:8490.'+newKey()).t.at,'start');assert.equal(makeTogether({ours:{birth:''}}),null)
})
test('first and second, one world, one leaves and comes back, and out again',async()=>{
  const a=side(),b=side();for(const q of [a,b]){q.t.button.on.click();q.t.field.value=L;q.t.press('Go in');await until(()=>q.doors.length)}const [d]=a.doors,[e]=b.doors
  a.ours.ready=false;d.o.say('seat',{first:true});e.o.say('seat',{first:false});b.ours.ready=false;assert.ok(await until(()=>a.t.at==='first'&&b.t.at==='second'));assert.match(a.t.said,/Step into the game/);a.ours.ready=true;assert.ok(await until(()=>a.ours.on));await nap(20);assert.match(a.t.said,/Your world is open/)
  d.alone=e.alone=false;b.ours.ready=true;assert.ok(await until(()=>b.t.at==='on'));a.ours.line=2;assert.ok(await until(()=>a.t.at==='on'));assert.ok(a.t.sheet.hidden&&b.t.sheet.hidden,'nothing in the way while you play')
  d.o.say('slow');await nap(1);assert.match(a.t.said,/holding its breath/);assert.equal(a.t.sheet.hidden,false);d.o.say('back');await nap(1);assert.ok(a.t.sheet.hidden)
  b.t.press('Leave');assert.equal(b.ours.on,false);assert.equal(e.open,false);assert.equal(b.t.at,'shut');d.alone=true;d.o.say('left');a.ours.line=1;await nap(20);assert.equal(a.t.at,'first');assert.match(a.t.said,/They have left/);assert.ok(a.ours.on);d.alone=false;a.ours.line=2;assert.ok(await until(()=>a.t.at==='on'))
  a.ours.on=false;assert.ok(await until(()=>a.t.at==='shut'));assert.equal(d.open,false,'whoever steps out of the world shuts the door behind them')
})
test('the one who was first goes before the second is in: the second has the world',async()=>{const b=side('#'+L.split('#')[1]);await b.t.press('Go in');const e=b.doors[0];b.ours.ready=false;e.o.say('seat',{first:false});await until(()=>b.t.at==='second');e.o.say('left');assert.ok(await until(()=>b.t.at==='first'));b.ours.ready=true;assert.ok(await until(()=>b.log.includes('share')&&b.ours.on));b.t.close()})
test('what went wrong is one plain sentence, and nothing late is heard',async()=>{
  for(const [what,m,like] of [['gone',{why:'nobody'},/Nobody answers/],['gone',{why:'closed'},/host has shut/],['gone',{why:'lost'},/did not come back/],['sorry',{why:'other',text:'Their game is newer.'},/newer/]]){const a=side('#'+L.split('#')[1]);await a.t.press('Go in');a.doors[0].o.say(what,m);await nap(1);assert.equal(a.t.at,'start');assert.match(a.t.said,like);assert.equal(a.doors[0].open,false);a.doors[0].o.say('seat',{first:true});await nap(1);assert.equal(a.t.at,'start');a.t.close()}
})
test('which build this is: from the address, or from the small file beside the game',async()=>{
  assert.equal(await built('http://127.0.0.1:8080/b/2001-02-03-03-35-36z/fight/'),'2001-02-03-03-35-36z');let asked='';const get=t=>async u=>{asked=String(u);return {ok:true,text:async()=>t}};assert.equal(await built('http://127.0.0.1:8080/fight/#x',get('2001-02-03-03-32-22z\nwhat is new\n')),'2001-02-03-03-32-22z');assert.equal(asked,'http://127.0.0.1:8080/VERSION.txt');assert.equal(await built('http://127.0.0.1:8080/fight/',get('<html>')),'');assert.equal(await built('http://127.0.0.1:8080/fight/',async()=>{throw new Error('no')}),'')
})
