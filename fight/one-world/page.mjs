// Several windows, one world: the page's part. Two buttons, what they say, and which body your hands are on.
//
//   const ours=makeOurs();  ours.begin(roots)  once, before the first step.   ours.meet({…})  once the page stands.
//   each step of your own clock:  ours.tick(ask)            as long as there is one to live:  while(ours.due())…ours.live()…
//
// Rule: nothing happens until somebody presses "Share this world" in one window and "Join" in another. Until then there is no channel,
// `on` is false, and the page goes the very way it always went. While it is on, a window tells what it presses and lives what is sealed
// (law.mjs). Whatever else may change the fight goes the same way, as a word, or it waits until the sharing is over.
import {makePeer,WHOLE} from './law.mjs'
import {lost} from './words.mjs'
import {nearby} from './carrier.mjs'
import {TABLES} from './tables.mjs'
import {makeWhole,counts} from './whole.mjs'
import {makeFlyOut} from '../flyout.mjs'
import {told,writers,copy,back} from '../kept.mjs'
export const FULL='Both places are taken, you can watch'
export const LOOKS=2500,FIRST=350    // ms Join looks for a shared world, and ms Share looks whether there is one already
export const WAITS=90000             // ms until a window that waits for the copy gives up
export const MENDS=4,WITHIN=30000    // so many new copies within so many ms, and the two windows do not run the same game
const FAR=1e6                        // m. Nobody is further away than this
const STYLE='#ours{display:flex;gap:6px}#util #ours button[hidden]{display:none}@media(max-width:759px),(max-height:699px){#ours{display:none}}'

// off: the second half of a page two people split into two towns. The first half speaks for the window.
export function makeOurs({carrier=nearby,now=()=>performance.now(),off=false}={}){
  const W=makeWhole({told,hidden:writers})
  let roots=null,B=null,towns='',birth='',game=null,room=null                      // what the world is made of, its names, and the page
  let peer=null,way=null,home=null,looking=null,pressed=-1/0              // who we are in the shared world, the channel, and our own world while we are in another
  let bar=null,line=[],mine=[],standing=false,sealed=null,meant=null,wishes=[],down=false,lived=0,mends=[],asker=-1,outs=null,buttons=null,said=''
  const inIt=()=>peer!==null&&(peer.state()==='in'||peer.state()==='keeper'),law=()=>game.law()
  const say=(text,seconds=4)=>{said=text;game.say(text,seconds)},nameOf=b=>game.who[b]??'somebody'
  const bits=new Float64Array(1),two=new Uint32Array(bits.buffer)
  // The quick look, every second: where everybody is and how they are.
  function glance(s){let n=2166136261;const put=v=>{bits[0]=v;n=Math.imul(n^two[0],16777619);n=Math.imul(n^two[1],16777619)}
    put(s.tick);put(s.time);put(game.here());put(s.lift?1:0);for(const f of s.f){for(let k=0;k<3;k++){put(f.x[k]);put(f.v[k])}put(f.charge??0);put(f.down??0);put(f.act?1:0);put(f.hold?1:0)}for(const m of s.minds)put(m?1:0);return n>>>0}
  const sound=()=>law().f.every(f=>[...f.x,...f.v].every(v=>Number.isFinite(v)&&Math.abs(v)<FAR))
  const world={
    copy(){if(game.trip())return null;const p=W.pack(roots,B);return p&&{world:{here:game.here(),rows:p.rows},sum:W.sum(roots)}},
    // Somebody else's world. All of it is looked at first (whole.mjs), and if anything about it is not as it was said to be, ours is as it was.
    put(w,sum){
      let plan;try{if(!w||!Number.isInteger(w.here)||!game.cities[w.here]||!home&&game.trip())return false;plan=W.check(w,roots,B)}catch(e){console.warn('That copy stays outside:',e.message);return false}
      const was=copy(roots),here=game.here(),cells=walls()
      try{W.put(plan);if(W.sum(roots)!==sum)throw new Error('it is not the world it says');stand(w.here,cells);if(!sound())throw new Error('nobody could stand there')}
      catch(e){console.warn('That copy stays outside:',e.message);const now_=walls();back(was);stand(here,now_);return false}
      home??={was,here};return true
    },
    sum:kind=>kind==='mark'?glance(law()):W.sum(roots,peer.n()/WHOLE),
    nudge(){game.advance(game.STEP)}
  }
  // The world is another one now. The picture, the light and the lens hear of it. cells: the walls as they were, so only what is different is drawn again.
  const walls=()=>game.cities.map(a=>a.s.grid.cells.slice())
  function stand(k,cells){
    standing=true;try{game.stand(k);const s=law(),keep=[...s.minds]
      game.cities.forEach((a,i)=>{if(i===k)return;const g=a.s.grid,d=new Set;g.cells.forEach((v,j)=>{if(v!==cells[i][j])d.add(j)});if(d.size){game.rays.mark(g,d);game.view().mark(g,d)}})
      room?.land({held:false,facts:null,wins:s.wins??[0,0],undone:0,cells:cells[k],events:[]});s.minds.splice(0,s.minds.length,...keep);game.fresh()}finally{standing=false}
  }
  // Who flies whom. A body nobody sits in flies by itself, as it does when you are alone.
  const flies=b=>line.some(q=>q[1]===b),minds=(own=flies)=>{const m=law().minds;for(let b=0;b<m.length;b++)m[b]=own(b)?false:game.wit(b)}
  function seat(){const l=peer.seats();if(l.length===mine.length&&l.every((b,i)=>b===mine[i]))return;const first=!mine.length;mine=l;game.sit(l[0]??-1,true)
    if(l.length&&first&&peer.state()==='in')say(`You are in. You fly ${nameOf(l[0])}`,5);paint()}
  // Words are sealed like presses. Everybody hears them before the same step.
  function hear(words){
    for(const w of words){
      if(w[0]==='came'||w[0]==='went'){outs=makeFlyOut({clock:()=>law().time});minds();const me=peer.me===w[1]
        if(w[0]==='went'&&!me){const b=lastSeat.get(w[1]);say(b>=0?`They left. ${nameOf(b)} flies on alone${mine.length?'':'. Press Play to take the place'}`:'Somebody who watched has left',4)}
        else if(w[0]==='came'&&!me)say(w[2]>=0?`Somebody came in. They fly ${nameOf(w[2])}`:'Somebody came to watch',4)
        else if(w[0]==='came'&&w[2]<0){game.sit(-1,true);say(FULL,6)}}
      else if(w[0]==='out'){asker=w[1];const k=w[2]>=0&&w[2]<game.cities.length?w[2]:undefined;game.flyOut(k,w[1],true);asker=-1}
    }
    lastSeat=new Map(line);paint()
  }
  let lastSeat=new Map;const unknown=new Set
  function open(){
    if(way)return true;way=carrier();if(!way){say('This browser cannot share a world between windows');return false}
    const id=way.id??Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>(v%36).toString(36)).join('');birth||=`${game.mode}.${W.made(B)}.${towns}~${counts()}`
    peer=makePeer({id,birth,bodies:2,send:m=>way?.send(m),world,say:told_,...(way.silent?{silent:way.silent}:null)});peer.me=id;way.on(m=>{try{peer?.hear(m,now())}catch(e){fell(e)}});return true
  }
  function shut(){clearInterval(looking);looking=null;way?.close();way=null;peer=null;line=[];mine=[];sealed=null;wishes=[];mends=[];outs=null;lastSeat=new Map}
  function told_(what,why){
    if(what==='in'){clearInterval(looking);looking=null;line=peer.line();mine=[];game.sit(-1,false);minds();game.busy(true);paint()}
    else if(what==='no'||what==='lost'||what==='bad copy'){const was=home;end();say(what==='no'?why==='full'?'That world is full':'That window runs another version of the game. Reload both windows and try again':what==='lost'?'The other window does not answer any more'+(was?'. You are back in your own world':''):'Their world did not arrive whole. Try again')}
    else if(what==='apart'){const t=now();mends=[...mends.filter(m=>t-m<WITHIN),t];if(mends.length>MENDS){end();say('The two windows do not run the same game. Reload both and try again',6)}}
  }
  // Out of it. In your own window the world simply goes on. Whoever came from somewhere else goes back to where they were.
  function end(){
    const was=home,on=inIt();if(peer&&on)peer.leave(now());shut();home=null
    if(was){const cells=walls();back(was.was);stand(was.here,cells);game.sit(0,true)}else if(on){const own=game.seats();minds(b=>own.includes(b));game.sit(0,true)}
    if(on||was){game.busy(false);game.path()}paint()
  }
  function fell(e){console.warn('The shared world stopped here:',e);if(!home&&peer?.state()==='keeper')throw e;end();say('The shared world stopped here. You are back in your own')}
  const ready=()=>{if(!B||!game||game.trip()&&!inIt()){if(game&&B)say('First land, then try again');return false}if(!game.inside())return false;if(game.alone()){say('Two of you are in two towns here. Come together first, then try again');return false}if(game.still()&&game.stopped()){say('First let the time go on');return false}return true}
  // sure: nobody else can have a world here yet, so there is no need to look.
  function share(certain){
    if(inIt()){end();say('This world is yours alone again');return}if(looking||!ready()||!open())return
    const sure=certain===true||now()-pressed<10000;pressed=now();peer.look(now())
    looking=setTimeout(()=>{looking=null;if(!peer)return
      if(!sure&&peer.offers().some(o=>o.same)){shut();paint();say('Another window shares its world already. Press Join to go in, or Share once more to open a second one',6);return}
      game.busy(true);line=game.seats().map(b=>[peer.me,b]);peer.share(line.map(q=>q[1]),now());line=peer.line();mine=[...peer.seats()];lastSeat=new Map(line);outs=makeFlyOut({clock:()=>law().time});minds();game.path();paint();say(certain===true?'This world is open':'This world is open. Press Join in a second window of this browser',6)},sure?0:FIRST)
  }
  function join(quietly=false){
    if(inIt()){if(!mine.length)peer.sit(now());return}if(looking){end();say('Not now, then');return}if(!ready())return;if(game.seats().length>1){say('Two of you play in this window. Press Share this world here, and Join in the other one',6);return}if(!open())return
    const from=now();let asked=0,told=false;if(quietly!==true)say('Looking for a shared world…',3)
    looking=setInterval(()=>{const t=now();if(!peer)return
      if(asked){if(t-asked>3000&&!told){told=true;say('They are busy with something big. You come in as soon as it is over',5)}if(t-asked>WAITS){end();say('That took too long. Try again');return}peer.tick(t,[]);return}
      if(game.trip())return
      peer.look(t);const l=peer.offers(),o=l.find(q=>q.same);if(o&&t-from>120){asked=peer.join(o.w,t)?t:0;return}
      if(t-from>LOOKS){const other=l.length>0;shut();paint();if(other||quietly!==true)say(other?'That window runs another version of the game. Reload both windows and try again':'Nobody shares a world here yet. Press Share this world in the other window first',6)}
    },40)
  }
  function paint(){if(!buttons)return;const on=inIt(),free=on&&!mine.length&&peer.line().filter(q=>q[1]>=0).length<2,put=(b,text,hidden)=>{if(b.textContent!==text)b.textContent=text;b.hidden=hidden}
    put(buttons[0],on?home?'Leave their world':'Stop sharing':'Share this world',false);put(buttons[1],free?'Play':'Join',on&&!free);buttons[0].setAttribute('aria-pressed',String(on))}

  const ours={
    get row(){return bar},off,get on(){return inIt()},get holds(){return standing||inIt()}, // holds: who flies whom, and whose path it is, is not for this page to say
    get guest(){return home!==null},get outs(){return outs},get peer(){return peer},get asker(){return asker},get said(){return said},get unknown(){return [...unknown]},get birth(){return birth||(B?birth=`${game.mode}.${W.made(B)}.${towns}~${counts()}`:'')},
    // Before the first step: what everything in the world is called. It only looks.
    begin(r){if(off)return;roots=[...r,...TABLES];B=W.births(roots);towns=W.sum(r.map(q=>q?.s?.grid?.cells).filter(Boolean)).toString(36)}, // every brick of every town: whoever built another town has another world
    // What the page lends us, once it stands.
    meet(g){
      game=g;if(!B)return;const util=game.get('util'),row=document.createElement('div'),style=document.createElement('style');style.textContent=STYLE;row.id='ours'
      buttons=[['Share this world','Then press Join in a second window of this browser',share],['Join','Go into the world another window of this browser shares',join]].map(([text,title,f])=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.title=title;b.addEventListener('click',()=>{game.wake();f()});row.append(b);return b})
      document.body.append(style);util?.append(row);bar=row;paint()
      document.addEventListener('visibilitychange',()=>{if(inIt())peer.hide(document.hidden,now())});addEventListener('pagehide',()=>{if(peer)end()})
    },
    // The time room keeps your own past. A shared world has no way back, so it rests. Its way of standing somewhere else in time is ours too.
    sees(o){room=o;return {...o,counts:()=>!inIt()&&o.counts(),busy:()=>inIt()||o.busy()}},
    // One step of this window's clock: what is pressed here. `ask` goes the whole way a press always goes, and ends in `hear`.
    tick(ask){meant=null;if(!game.still())ask();const u=meant??[null,null];if(down&&mine.length){u[mine[0]]={...u[mine[0]],move:[0,-1,0]}}down=false;peer.tick(now(),u,wishes.splice(0))},
    hear(u){meant=u;for(const b of mine)for(const k of lost(u[b]))if(!unknown.has(k)){unknown.add(k);console.warn('The other windows never hear of this press. Write it into one-world/words.mjs:',k)}},
    // Is there a step to live? Words come first, and everybody hears them here.
    due(){
      sealed=peer?.take()??null;if(!sealed){if(!lived)game.keep();lived=0;peer?.flush(now());return false}
      lived++;line=sealed.line;if(sealed.words.length)hear(sealed.words);seat();return true
    },
    live(){try{game.live(sealed.hands);peer.lived()}catch(e){fell(e)}},
    minds,flies:b=>inIt()&&flies(b)&&!mine.includes(b),
    // Flying out takes the whole world along, so it is a word for everybody.
    out(by,to){if(mine.includes(by))wishes.push(['out',by,Number.isInteger(to)?to:-1])},
    wants:by=>mine.includes(by)?'You want to fly out. It goes when the other one presses Fly out too':`${nameOf(by)} wants to fly out. Press Fly out too, or stay`,
    stay(){down=true},
    news:list=>inIt()?list.map(n=>({...n,yours:mine.includes(n.i)})):list,
    options:()=>!B?[]:inIt()?[{id:'share',name:home?'In their world':'Share this world',on:()=>true,flip:share},...(mine.length?[]:[{id:'join',name:'Play here',on:()=>false,flip:()=>join()}])]:[{id:'share',name:'Share this world',on:()=>false,flip:share},{id:'join',name:'Join a shared world',on:()=>!!looking,flip:()=>join()}],
    // Another way than between the windows of this browser, or that one again. Not while somebody is in, or looking (together.mjs).
    through(f=nearby){if(inIt()||looking)return false;carrier=f;pressed=-1/0;return true},
    share,join,leave:end,sum:turn=>W.sum(roots,turn),pack:()=>W.pack(roots,B),why:W.why,get whole(){return B&&{W,roots,B}}
  }
  return ours
}
