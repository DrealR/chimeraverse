// Going back on the real page, with a stand-in for the browser. It runs in a laid-out game: node --test fight/timeroom.page.test.mjs
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
import {numbers,apart} from './past.rig.mjs'
const page=openPage({});await import('./play.mjs')
const C=globalThis.chimera,T=globalThis.chimeraTime,s=()=>C.arena.s,say=()=>page.get('caption').textContent,nap=ms=>new Promise(r=>setTimeout(r,ms))
const one=(n=1)=>{for(let i=0;i<n;i++)C.one(1/60)},live=seconds=>C.run(seconds) // `live` runs the fight without its pictures, which is most of the time a picture takes here
const others=()=>{const no=new Set;C.cities.forEach((a,k)=>{if(k!==C.here){no.add(a);no.add(a.s);no.add(C.paths.worlds[k])}});no.add(C.paths.worlds[C.cities.length]);return no}
const all=()=>numbers([C.paths],{skip:others()}).filter(([way])=>!/\.dirty/.test(way)) // `dirty` is only what the picture has yet to hear of
const landed=()=>{let n=0;while(T.busy){C.one(1/60);if(n++>3000)assert.fail('it never lands')}},sits=()=>C.desk.seats().filter(q=>q.held).map(q=>C.desk.holderOf(q.seat))
const mk=i=>({connected:true,id:'DualSense Wireless Controller',index:i,mapping:'standard',timestamp:0,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,touched:false,value:0}))}),pads=[mk(0),mk(1)]
const press=(i,k)=>{pads[i].buttons[k]={pressed:true,touched:true,value:1};C.pad()},lift=(i,k)=>{pads[i].buttons[k]={pressed:false,touched:false,value:0};C.pad()},tap=(i,k)=>{press(i,k);lift(i,k)},hold=async(i,k)=>{press(i,k);await nap(320);C.pad()}
C.open()

test('the page keeps the fight from the moment you come in, and says so when there is nothing yet',()=>{navigator.getGamepads=()=>pads;tap(0,2);one(2);tap(0,8);assert.match(say(),/nothing to go back to/);assert.equal(T.busy,false)})
test('Create on a controller: tapped, and held with the stick. Nobody else hears of it',async()=>{
  live(6);one();const t=s().tick,n=T.trips,view=page.get('broad').textContent;tap(0,8);landed();assert.equal(T.trips,n+1);assert.ok(s().tick<=t-480);assert.equal(page.get('broad').textContent,view);assert.ok(!C.padroom?.page);assert.deepEqual(sits(),[])
  live(3);await hold(0,8);assert.equal(T.held,true);const u=s().tick;one(20);pads[0].axes[2]=-1;for(let i=0;i<10;i++){C.pad();one()}pads[0].axes[2]=0;C.pad();landed();assert.ok(s().tick<u-60,'it slid');lift(0,8);assert.equal(T.still,false);assert.equal(T.drift,0);one(5)
})
test('two people, two controllers, one screen: a tap of either one takes both back at once, nobody is asked, and nobody loses the seat',async()=>{
  tap(1,2);for(let i=0;i<40&&!sits().length;i++)one();assert.deepEqual(sits(),['pad 1']);live(6);await nap(1600);const n=T.trips;tap(0,8);assert.doesNotMatch(say(),/tap the same button/);assert.equal(T.busy,true);landed();assert.match(say(),/Five seconds back/);assert.equal(T.trips,n+1);assert.deepEqual(sits(),['pad 1'],'still there')
  live(6);await nap(1600);tap(1,8);landed();assert.equal(T.trips,n+2);await hold(1,8);assert.equal(T.still,true);lift(1,8);assert.equal(T.still,false);const seat=C.desk.seats().find(q=>q.held).i;assert.equal(s().minds[seat],false);assert.equal(s().minds[C.me],false);assert.equal(T.drift,0);live(1)
})
test('Backspace: five seconds back, and back twice to one moment is twice the same fight',()=>{
  live(4);C.strike(null,'beam');live(4);one(2);const t=s().tick;page.down('Backspace');assert.equal(T.busy,false,'held it means something else');page.up('Backspace');landed();assert.ok(Math.abs(s().tick-(t-600))<=1,`${s().tick} for ${t-600}`);assert.equal(T.drift,0);assert.match(say(),/Five seconds back/);assert.ok(T.clock.pace<.3)
  const a=all(),at=T.past.newest;live(2);T.past.to(at);assert.deepEqual(apart(a,all()),[]);assert.equal(T.drift,0);T.past.cut();T.touched();one(30);assert.ok(s().tick>at)
})
test('held, it stands still with its bar. One moment, a slide, slower, and on again',async()=>{
  live(5);page.down('Backspace');await nap(320);assert.equal(T.held,true);C.pad();const from=s().tick;for(let i=0;i<20;i++){one();C.pad()}landed();assert.ok(s().tick<from-20,'it runs back under the finger');page.down('ArrowRight');page.up('Backspace');landed();assert.equal(T.still,true);T.to(0);landed();assert.equal(page.get('backbar').hidden,false);one(20);const t=s().tick;one(20);assert.equal(s().tick,t,'it stands')
  page.down('ArrowLeft');landed();assert.equal(s().tick,t-4);page.click(page.get('momenton'));landed();assert.equal(s().tick,t);T.to(3);landed();assert.equal(s().tick,t-360);assert.match(page.get('backsays').textContent,/3\.00 s back/);assert.equal(T.drift,0)
  page.click(page.get('backspeed'));assert.equal(T.slow,.6);page.click(page.get('playon'));assert.equal(T.still,false);assert.equal(page.get('backbar').hidden,true);one(60);assert.equal(T.clock.pace,.6);assert.ok(s().tick>t-360&&s().tick<t-360+120);T.gear(1)
})
test('Create and Options together are still what they were',()=>{const n=T.trips;press(0,8);press(0,9);lift(0,9);lift(0,8);assert.equal(T.trips,n);assert.equal(T.still,false);C.padroom?.close?.()})
test('who asks for their path to be forgotten cannot be taken back to it',()=>{live(3);assert.ok(T.seconds>2);C.paths.forget();assert.equal(T.past.copies,0)})
test('called back while it climbs away, and after a landing the past begins anew',()=>{
  navigator.getGamepads=()=>[];live(6);T.agreed=()=>true;const here=C.here;C.leave();one(3);assert.ok(C.trip&&!C.trip.v,'it climbs');T.back();landed();assert.equal(C.trip,null);assert.equal(!!s().lift,false);live(1);assert.equal(C.here,here)
})
// Only where those blocks are fitted too. Real work was done for these, so the fight goes back and they do not.
test('a new power that came in during the seconds that are gone is in the hand again right after',{skip:!globalThis.chimeraCards},()=>{
  live(6);globalThis.chimeraCards([{id:'one',name:'River',matter:'water',shape:'stream',slot:'square'}]);one(3);const has=()=>s().cards.list.some(c=>c.id==='one');assert.ok(has());live(2);one();T.stop();T.to(5);landed();assert.equal(has(),false,'it was not there yet');T.go();one(9);assert.ok(has());assert.equal(T.drift,0)
  live(1);C.strike(null,'hurl');live(5);const n=T.trips;T.back();landed();assert.equal(T.trips,n+1);assert.equal(T.drift,0,'used and lived again, it is the same')
})
test('a wish that came in during the seconds that are gone is there again right after, as far along as the real work is',{skip:!globalThis.chimeraMake},()=>{
  const make=globalThis.chimeraMake,it=()=>Object.values(s().made.w.nodes).find(n=>n.kind==='outline'&&n.wish?.ask==='w1');live(7);assert.equal(make({ask:'w1',what:'wish',name:'Frost blade',words:'cold and long'}),true);live(1);make({ask:'w1',what:'share',share:.5});live(1);one();const far=it()?.wish.made;assert.ok(far>0)
  T.stop();T.to(5);landed();assert.equal(it(),undefined,'nobody had wished yet');T.go();one(20);assert.equal(it()?.wish.made,far);assert.equal(T.drift,0)
})
