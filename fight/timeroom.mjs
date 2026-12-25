// Slower, stopped, back and forward in the fight you are in, and playing on from any moment of it.
//
//   const room=makeTimeRoom(game);  room.step(hands);  room.back();  room.stop();  if(room.work())…the picture waits…;  law(room.flow(time,dt))
//
// Rule: it is the same fight, set back. The last copy before that moment is put back and the steps after it are lived again with the
// very same hands (past.mjs), without a picture and without a sound. Each step is held against what it was the first time.
// Rule: what was on the way out goes with the time it came from. Whoever has a picture or a sound clears it in `game.land`.
// Rule: only the fight goes back. A word from outside (a new power, a wish being made) was real work, so it comes in again right after.
// Rule: time belongs to everybody in the fight. With another person in it each of them says yes once, with the same button, and that
// holds as long as the same people sit there. `room.agreed` answers it, so whoever builds a better asking puts it there.
// No page in here. `game` says how the page does its part, and what time it is.
import {makePast,RATE,LONG} from './past.mjs'
import {makeOneClock} from './onetime.mjs'
import {may,reach} from './back-rattle/laws.mjs'
export const AGAIN=1500,WORK=9,SLIDES=22 // ms: another tap this soon goes five more, and how long one picture may spend on living the steps again
export const HOLD=280,YESTIME=8000,MOMENT=4,SPEEDS=Object.freeze([.25,.45,.6,1]) // ms down that is no tap any more, ms the others have to answer, steps in one moment (a thirtieth of a second), and how fast it can go
const YES=4,THEY=2,NONE=3,SAYS=['','Not between two worlds','You both have to say yes first','There is nothing to go back to yet']
const FIVES=['','Five','Ten','Fifteen','Twenty','Twenty-five','Thirty','Thirty-five','Forty','Forty-five','Fifty','Fifty-five','Sixty'],END='As far back as it goes'
const RING=8192,EACH=12,SMOKE=40*RATE // steps: how many marks are held, how often the page's own facts are written down, and how long smoke stands
const box=new Float64Array(1),bits=new Uint32Array(box.buffer),minds=new WeakMap();let named=1
const nameOf=m=>{if(m===null||typeof m!=='object'&&typeof m!=='function')return m===false?-1:m===true?-2:-3;if(!minds.has(m))minds.set(m,named++);return minds.get(m)}
// A fight in one number: who is where, how fast, with how much light, and whose mind flies them. The very bits count.
export function mark(s){
  let n=2166136261;const put=v=>{box[0]=v;n=Math.imul(n^bits[0],16777619);n=Math.imul(n^bits[1],16777619)}
  put(s.tick);put(s.time);put(s.round??0);put(s.lift?1:0);put(s.beams?.length??0);put(s.wells?.length??0);put(s.slabs?.length??0);put(s.loose?.n??0)
  for(const f of s.f){for(let k=0;k<3;k++){put(f.x[k]);put(f.v[k])}put(f.charge??0);put(f.down??0);put(+f.guard||0);put(f.within??-1);put(f.hold?1:0);put(f.act?1:0)}
  for(const m of s.minds??[])put(nameOf(m))
  return n>>>0
}
// How fast the right stick goes through time, in seconds of the fight for each second you hold it. A little is slow, all the way is a dash.
export const slideOf=x=>{const a=Math.abs(x);if(!(a>.16))return 0;const k=Math.min(1,(a-.16)/.84);return Math.sign(x)*(.4+k*k*14)}
// Held, the minute runs backwards by itself: at first as fast as it went, then faster, so that all of it is under one finger. s: how long it has run.
export const runOf=s=>Math.min(8,1+Math.max(0,s-.5)*1.2)
export function makeTimeRoom(game){
  const clock=makeOneClock(),marks=new Uint32Array(RING),winds=new Float64Array(RING),law=()=>game.law(),now=()=>law().tick,parts=new Map()
  let facts=[],seen=[],won=[],wins=[0,0],after=0,told=false,goal=null,cells=null,chain=null,before=null,drift=0,spent=0,trips=0,grips=[],queue=[],still=null,nudge=0,at=0,slow=1,ask=null,given=''
  const live_=(hands,news)=>{for(const w of news??[])parts.get(w.name)?.hear?.(w.value);const out=game.rules(hands);for(const [n,p] of parts)p.step?.((news??[]).filter(w=>w.name===n).map(w=>w.value));return out}
  const past=makePast({now,roots:()=>[...game.roots(),...[...parts.values()].flatMap(p=>p.held?.()??[])],skip:game.skip,step(u,news){const then=law().time;live_(u,news);if(marks[now()%RING]!==mark(law()))drift++;game.rest(then)}})
  const late=(list,t)=>{while(list.length&&list.at(-1).t>t)list.pop()},old=(list,t)=>{let n=0;while(n<list.length&&list[n].t<t)n++;if(n>64)list.splice(0,n)}
  const begin=()=>{facts=[];seen=[];won=[];wins=[...game.wins()];chain=before=null;told=false}
  const forget=()=>{const was=goal!==null||still;past.forget();begin();goal=null;if(still)release();if(was)game.waits(false)}
  // Everybody else who sits in this fight: [{seat,w}]. w is their number at this screen, or -1 for somebody who is not here.
  const key=()=>game.others().map(q=>q.seat).join(' ')
  const kept=()=>Math.floor(past.length/RATE),why=()=>may((game.inside()?1:0)|(game.between()?2:0)|(game.others().length?4:0)|(room.agreed()?8:0)|(game.busy()?16:0),Math.min(255,kept()))
  // May it? With somebody else here, the first press asks and theirs, soon after, says yes.
  function free(w,what){
    const r=why();if(r===YES||r===NONE&&what!=='back')return true
    if(r!==THEY){if(SAYS[r])game.say(SAYS[r],1.8);return false}
    const all=game.others();if(all.some(q=>q.w<0)){game.say(SAYS[THEY],1.8);return false}
    if(ask&&game.clock()<ask.until&&ask.key===key()){ask.yes.add(w);if([0,...all.map(q=>q.w)].every(n=>ask.yes.has(n))){given=ask.key;const first=ask.what;ask=null;if(first==='back')room.back(w);else game.say('Yes. Now both can turn time back',2.4)}return false}
    ask={what,key:key(),yes:new Set([w]),until:game.clock()+YESTIME};game.say(`${w===0?all.length>1?'Everybody else':'Player '+(all[0].w+1):'Player 1'}, tap the same button to say yes`,YESTIME/1000);return false
  }
  // The picture, the sounds and the page's own facts for the moment the fight is in now.
  function show(undone,held){
    const t=now(),row=facts.findLast(q=>q.t<=t),score=[...wins];for(const q of won)if(q.t<=t)score[q.side]=(score[q.side]??0)+1
    game.land({held,facts:row?.v??null,wins:score,undone:undone/RATE,cells,events:seen.filter(q=>q.t<=t&&q.t>t-SMOKE).map(q=>({list:q.e,age:winds[t%RING]-winds[q.t%RING]}))});cells=null
  }
  // From here on it goes another way: what came after this moment did not happen.
  function cut(){
    const t=now(),gone=past.cut(),undone=gone.asked.length;if(!undone)return 0
    before={from:t,asked:before&&before.from>t&&before.from<=t+undone?[...gone.asked.slice(0,before.from-t),...before.asked]:gone.asked}
    queue=[...gone.words.flatMap(w=>w.news),...queue];late(facts,t);late(seen,t);late(won,t);after=0;told=false;trips++;past.touched();return undone
  }
  function land(){goal=null;if(still){show(0,true);if(Math.round(at)!==now())go(at);tell();return}const undone=cut();chain.until=game.clock()+AGAIN;clock.from(0);show(undone,false);game.waits(false)}
  const go=t=>{cells??=game.cells();const from=game.clock();if(still)clock.from(0);goal=past.seek(t);spent+=game.clock()-from}
  const behind=()=>Math.max(0,past.newest-(goal??now()))/RATE,tell=()=>game.still?.({on:!!still,held:still?.held??false,behind:past.copies?behind():0,length:past.length/RATE,speed:slow})
  const release=()=>{still=null;nudge=0;clock.speed(1,'stop');tell()}
  const room={
    // One step of the fight, instead of the rules alone. What is asked for is written down first.
    step(hands){
      if(goal!==null){past.live(goal);land()}
      const news=queue;queue=[]
      if(!game.counts()){if(past.copies)forget();return live_(hands,news)}
      if(past.copies&&now()<past.newest)cut()
      const s=law(),t=s.tick;if(!past.copies||t!==past.newest)begin();else if(after!==mark(s))past.touched() // something reached in between two steps
      if(told||t%EACH===0){facts.push({t,v:game.facts()});old(facts,t-LONG-RATE*4)}
      winds[t%RING]=game.wind();past.note(hands,news);const from=game.clock(),out=live_(hands,news),n=law();past.spent(game.clock()-from);after=marks[n.tick%RING]=mark(n);winds[n.tick%RING]=game.wind();if(still)at=n.tick
      told=n.events.length>0;if(told){seen.push({t:n.tick,e:[...n.events]});old(seen,t-LONG-SMOKE);for(const e of n.events)if(e.type==='win'){const side=e.side??n.f[e.by]?.side;if(side>=0)won.push({t:n.tick,side})}}
      return out
    },
    // ---- five seconds back. Again within a breath: five more. w: who asks, 0 for the first player. Returns whether it goes.
    back(w=0){
      if(still)return room.go()
      if(goal===null&&!free(w,'back'))return false
      if(goal===null){if(!chain||game.clock()>chain.until)chain={from:now(),taps:0,kept:kept(),until:0};drift=0;spent=0}
      chain.taps=Math.min(13,chain.taps+1);const n=reach(Math.min(255,chain.kept),chain.taps);go(chain.from-n*RATE)
      game.say(n===chain.taps*5?`${FIVES[chain.taps]} seconds back`:END,1.8);game.waits(true,chain.taps);return true
    },
    // ---- stopped. held: only as long as a button is down. Then one moment, or a slide, or play on from wherever it stands.
    stop(w=0,held=false){if(still){still.held&&=held;tell();return true}if(goal!==null||!free(w,'stop'))return false;still={held,runs:held,ran:0,end:false};at=now();clock.speed(0,'stop');tell();return true},
    go(){if(!still)return false;const way=goal!==null;if(way){past.live(goal);goal=null}const undone=past.copies?cut():0;chain=null;release();if(undone||way){clock.from(0);show(undone,false)}else game.fresh?.();return true},
    moment(n){if(!still||!past.copies)return false;still.runs=false;const t=goal??now(),to=t+n*MOMENT;if(to>past.newest&&t>=past.newest){if(goal!==null)return false;nudge+=MOMENT}else go(Math.max(past.oldest,Math.min(past.newest,to)));at=goal??now();tell();return true},
    // Once a picture while the button is held. It runs back until somebody takes the stick or an arrow: from then on they steer.
    run(x,dt){
      if(!still||!past.copies)return;if(slideOf(x))still.runs=false;if(!still.runs)return room.slide(x,dt)
      const c=game.clock(),d=Math.max(dt,Math.min(.4,c-(still.seen??c)));still.seen=c // by the clock and not by the picture, or a busy computer turns the minute back in slow motion
      still.ran+=d;at=Math.max(past.oldest,at-runOf(still.ran)*d*RATE);if(at<=past.oldest&&!still.end){still.end=true;game.say(END,1.8)}if(goal===null&&Math.round(at)!==now())go(at)
    },
    // x: how far the stick leans. To a moment by its own name: `to`, in seconds behind the newest one.
    slide(x,dt){const v=slideOf(x);if(!still||!past.copies)return;if(!v){if(goal===null)at=now();return}at=Math.max(past.oldest,Math.min(past.newest,at+v*dt*RATE));if(goal===null&&Math.round(at)!==now())go(at)},
    to(seconds){if(!still||!past.copies)return;at=Math.max(past.oldest,Math.min(past.newest,past.newest-seconds*RATE));if(goal===null&&Math.round(at)!==now())go(at)},
    // How fast the fight goes on: one gear faster or slower. It stays until somebody asks for another.
    gear(way,w=0){if(way<0&&!free(w,'stop'))return false;const i=SPEEDS.indexOf(slow);slow=SPEEDS[Math.max(0,Math.min(SPEEDS.length-1,i+way))];clock.speed(slow,'slow');game.say(slow===1?'Full speed':`${Math.round(slow*100)}% speed`,1.4);tell();return true},
    // Called once a picture. True while the steps are still being lived again: the picture waits, a few hundredths of a second.
    work(most=still?SLIDES:WORK){
      if(goal===null)return false;const from=game.clock();let done=false;do done=past.live(goal,8);while(!done&&game.clock()-from<most)
      spent+=game.clock()-from;if(!done)return true;land();return false
    },
    // ---- the controllers, before anything else reads them. A tap of Create goes back when it is let go, held down it stops the fight, and the rest of
    // the buttons then mean time. all: what the browser lists. who(i): 0 for the first player's, 1 and up for the others', -1 for one nobody plays with.
    // Gives back the same list with whatever was meant for time taken out.
    pads(all,who,dt=1/60){
      const t=game.clock();let lean=0
      const out=all.map((p,i)=>{
        const g=grips[i]??={down:null,at:0,was:[],next:0};if(!p?.connected){if(g.down==='hold'&&still?.held)room.go();g.down=null;return p}
        const b=[...p.buttons].map(q=>!!q?.pressed),on=b[8],new_=k=>b[k]&&!g.was[k],w=who(i),open=w>=0&&game.inside()&&!game.busy(),mine=open&&(g.down==='hold'||still&&!still.held&&g.down!=='no')
        if(!on){if(g.down==='hold'&&still?.held)room.go();else if(g.down==='tap'&&open)room.back(w);g.down=null}
        else if(g.down===null){g.down=open&&!b[9]?'tap':'no';g.at=t}
        else if(g.down!=='no'&&g.down!=='gone'&&(b[9]||!open)){if(g.down==='hold'&&still?.held)room.go();g.down='no'} // with Options it means something else
        else if(g.down==='tap'&&t-g.at>=HOLD&&!(still&&!still.held))g.down=room.stop(w,true)?'hold':'asked'
        if(mine&&still){
          for(const [k,n] of [[14,-1],[15,1]])if(new_(k)){room.moment(n);g.next=t+360}else if(b[k]&&t>g.next){room.moment(n);g.next=t+90}
          if(new_(12))room.gear(1,w);if(new_(13))room.gear(-1,w);if(g.down==='hold'&&new_(0))room.stop(w,false)
          if(g.down==='hold'&&new_(3)&&game.radio){room.go();g.down='gone';game.radio()} // the radio was behind this button before
          if(g.down==='hold')lean=+(p.axes?.[2]??0)||0
        }
        const mask=g.down==='gone'||g.down==='tap'||g.down==='hold'||g.down==='asked'||open&&still&&!still.held&&g.down!=='no';g.was=b;if(!mask)return p
        const hold=g.down!==null,keep=still?[4,9,11,17]:[...b.keys()].filter(k=>k!==8),ax=[...p.axes??[]];if(still)ax[0]=ax[1]=0;if(hold&&still)ax[2]=ax[3]=0
        return {connected:true,id:p.id,index:p.index,mapping:p.mapping,timestamp:p.timestamp,axes:ax,buttons:[...p.buttons].map((q,k)=>keep.includes(k)?q:{pressed:false,touched:false,value:0}),vibrationActuator:p.vibrationActuator,hapticActuators:p.hapticActuators}
      })
      if(still&&still.held)room.run(lean,dt)
      return out
    },
    // ---- the one clock. `speed(k,who)` is how anybody asks for another speed, 0 to 1. d: the law's time in this picture, dt: how long the picture took.
    speed:(k,who)=>clock.speed(k,who),flow(d,dt){const k=clock.tick(dt);if(nudge&&k===0){const n=nudge;nudge=0;return n/RATE+1e-7}return d*k},clock,
    // ---- words from outside. `join` says what a part does with its words: `hear` before the rules of a step, or `step` after them, with all of its words.
    // `held` is what it remembers, so that it goes back too. `word` is how one comes in. It is played in the next step, and never lost by going back.
    join(name,part){parts.set(name,part);past.touched()},word(name,value){const v=structuredClone(value),l=queue.at(-1);if(l?.name===name&&JSON.stringify(l.value)===JSON.stringify(v))return;queue.push({name,value:v})},
    // Something reached into the fight that was nobody's hands / this is another fight now, or one that must not be gone back into.
    touched:()=>past.touched(),forget,
    agreed:()=>given!==''&&given===key()||(all=>all.length>0&&all.every(q=>q.w>=0))(game.others()),allowed:()=>goal!==null||why()===YES,
    get past(){return past},get before(){return before},get busy(){return goal!==null},get still(){return !!still},get held(){return !!still?.held},get behind(){return behind()},get slow(){return slow},get drift(){return drift},get spent(){return spent},get trips(){return trips},get seconds(){return past.length/RATE}
  }
  return room
}
