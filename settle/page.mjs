// The page for a chat game: the fight, the question over it, and what each side is saying.
//
// Way in: CHIMERA_CROWD.say(from, text) for whoever reads the chat, or the text field with ?type. ?pretend=6 types made-up lines.
// Rule: only our own words stand on the glass. What people type, and who they are, is never shown, stored or sent.
import {makeRounds} from './round.mjs'
import {questions} from './questions.mjs'
import {makeMatch} from '../two/match.mjs'
import {makeScene} from '../two/scene.mjs'
import {makeEars} from '../fight/hear.mjs'
import {worlds} from '../fight/voyage.mjs'
const $=id=>document.getElementById(id),{min,max,hypot}=Math,STEP=1/120
export const BACK=95 // metres. The lens stands further back than with two at one table: it has to move less, so the city stays sharp, and a chat reads the fight by its numbers.
const HOW=['Type 1 or 2 to pick a side','Then type a move: strike, grab, beam, guard','More moves: dodge, spin, hurl, well, fast, up, down','Your side does the word most of you say']
export async function page(){
  const ask=new URLSearchParams(location.search),canvas=$('view'),ears=makeEars(),sides=[$('side0'),$('side1')],tags=[$('tag0'),$('tag1')]
  let scene=null,rounds=null,clock=0,last=null,pictures=0,sound=false,typed=0,slow=0,plan=null;const seed=Number(ask.get('seed'))||Date.now()/1000|0
  const cls=(el,c,on)=>{if(el.classList.contains(c)!==!!on)el.classList.toggle(c,!!on)},put=(el,t)=>{if(el.textContent!==t)el.textContent=t}
  // Each accepted word rises over its side once, so whoever typed it sees that it was heard. Many at once share one line.
  const heard=[new Map,new Map],lit=[-9,-9];let flown=0
  function rise(now){if(now-flown<.3)return;for(const p of [0,1]){const [word,n]=heard[p].entries().next().value??[];if(!word)continue;heard[p].delete(word);flown=now;const e=document.createElement('span');e.textContent=n>1?`${word} × ${n}`:word;e.addEventListener('animationend',()=>e.remove());const box=sides[p].querySelector('.rise');while(box.children.length>5)box.firstChild.remove();box.append(e)}}
  function say(from,text){const got=rounds?.say({from,text,at:clock});if(got){const w=got.move??'joined',m=heard[got.side];m.set(w,(m.get(w)??0)+1);if(m.size>12)m.delete(m.keys().next().value)}return got??null}
  function mend(){const {city}=scene,back=new Set;for(let i=0;i<city.cells.length;i++)if(city.cells[i]!==plan[i]){city.cells[i]=plan[i];back.add(i)}if(back.size)scene.view.mark(city,back)}
  function newMatch(n){mend();const m=makeMatch({mode:'versus',level:'fair',seed:seed%9973+n*31,city:scene.city}),step=m.step;m.step=(hands,yaw)=>{clock+=STEP;rounds.step(clock);step(hands,yaw)};return m}
  const show=()=>{scene.open(rounds.match);scene.solo(-1);const q=rounds.question;put($('line').firstChild,q.ask);q.sides.forEach((s,p)=>{put(sides[p].querySelector('h2 span'),s.name);put($('pick').children[p].querySelector('em'),s.name)})}
  function glass(){
    const m=rounds.match,b=rounds.crowd.board(clock),W=canvas.clientWidth,H=canvas.clientHeight,card=rounds.card(clock),el=$('card')
    if(card){put(el.children[0],card.head);put(el.children[1],card.line??'')}cls(el,'on',card);cls(el,'end',card?card.kind==='end':el.classList.contains('end'));for(const p of [0,1])cls(el,'s'+p,card?card.side===p:el.classList.contains('s'+p));cls($('line'),'on',!card)
    for(const p of [0,1]){
      const f=m.s.f[p],s=sides[p],[a,l]=s.querySelectorAll('.bar i'),x=scene.shown(p),g=scene.glass([x[0],x[1]+1.3*scene.size(p),x[2]]),n=b.playing[p],w=s.querySelector('.word')
      a.style.transform=`scaleX(${rounds.left(p).toFixed(3)})`;l.style.transform=`scaleX(${min(1,f.charge/4e7).toFixed(3)})`
      if(b.word[p]){put(w,b.word[p]);lit[p]=clock}cls(w,'on',b.word[p]||clock-lit[p]<1.2);put(s.querySelector('.who'),b.house[p]?(n?`${n} here. Type a move`:`Nobody yet. Type ${p+1} to play`):`${n} ${n===1?'person':'people'} playing`)
      if(g){const on=g[2]>1&&card?.kind!=='end';tags[p].style.visibility=on?'visible':'hidden';tags[p].style.transform=`translate3d(${max(24,min(W-24,g[0]*W)).toFixed(1)}px,${max(70,min(H-20,g[1]*H)).toFixed(1)}px,0)`}
    }
    put($('how').firstElementChild,HOW[(clock/7|0)%HOW.length]);rise(clock)
  }
  function frame(ms){
    requestAnimationFrame(frame);if(!rounds)return;const dt=last===null?16.7:min(250,ms-last);last=ms
    if(rounds.turn(clock))show()
    scene.draw(dt,rounds.crowd.hands);pictures++;if(!canvas.classList.contains('seen')&&(scene.smooth||pictures>240))canvas.classList.add('seen');glass()
    const s=rounds.match.s,A=s.f[0];if(sound)ears.hum({fight:s,world:worlds[0].key,height:A.x[1],speed:hypot(...A.v),scale:worlds[0].air,pace:s.pace,dt:dt/1000,keep:1,music:null,seam:null})
    if(pictures>90&&scene.smooth){slow=dt>22?slow+dt:max(0,slow-dt*.8);if(slow>1500){scene.ease(scene.level+1);slow=0}} // pictures come late: a lighter picture
  }
  if(ask.has('type')){const f=$('say');f.hidden=$('sound').hidden=false;f.addEventListener('submit',e=>{e.preventDefault();const t=$('text');say('here',t.value);t.value='';typed++})}
  $('sound').addEventListener('click',()=>{sound=!sound;ears.mute(!sound);if(sound)ears.start();put($('sound'),sound?'Sound on':'Sound off');$('sound').setAttribute('aria-pressed',sound)})
  if(ask.get('sound')==='1'){sound=true;ears.start()}
  requestAnimationFrame(frame)
  globalThis.CHIMERA_CROWD={say,get match(){return rounds?.match},get scene(){return scene},get rounds(){return rounds},get clock(){return clock},get pictures(){return pictures},board:()=>rounds?.crowd.board(clock),card:()=>rounds?.card(clock),
    skip(seconds){for(let n=Math.round(seconds*20);n>0;n--){if(rounds.turn(clock))show();scene.skip(.05,rounds.crowd.hands)}}}
  try{
    scene=await makeScene(canvas,{near:Number(ask.get('near'))||BACK});scene.hear(ears);plan=scene.city.cells.slice();await scene.folk
    rounds=makeRounds({questions,newMatch,seed});show()
    const n=min(40,Number(ask.get('pretend'))||0);if(n){const words=['strike','beam','grab','guard','dodge','spin','fast','hurl','up','well'],one=()=>{const p=Math.random()*n|0;say('pretend'+p,Math.random()<.15?String(1+p%2):words[Math.random()*words.length|0]);setTimeout(one,400+Math.random()*4200/n)};one()}
  }catch(e){console.error(e);put($('how').firstElementChild,/WebGL/.test(e.message)?'This browser cannot draw the city. Try Chrome on a laptop.':'The city could not be built. Load the page again.')}
}
