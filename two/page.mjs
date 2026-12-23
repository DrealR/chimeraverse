// The page: two people sit down, choose, fight, and play again.
//
// Rule: whoever presses first on a hand (seats.mjs) sits in the first free chair. Nothing has to be read before the first blow:
//       the chairs, the choice and the start answer to the same buttons the fight does, and in the fight one word stands beside
//       each fighter, next to the button that does it, until they have done it a few times.
// Nothing is stored, nothing is sent.
import {makeSeats,known,labels} from './seats.mjs'
import {makeMatch,levels,modes} from './match.mjs'
import {makeScene} from './scene.mjs'
import {makeCoach} from './coach.mjs'
import {css} from './coats.mjs'
import {makeApart,clearOf} from './apart.mjs'
import {makeEars} from '../fight/hear.mjs'
import {worlds} from '../fight/voyage.mjs'
import {price} from '../fight/arena.mjs'
const $=id=>document.getElementById(id),{min,max,floor,ceil,hypot}=Math
export async function page(){
  const body=document.body,canvas=$('view'),seats=makeSeats(),chairs=[null,null],gone=[null,null],now=()=>performance.now()/1000,ears=makeEars(),coach=makeCoach()
  let state='menu',mode='beside',level='easy',row=2,scene=null,m=null,demo=false,wanted=false,round=0,sound=true,why='',seed=(Date.now()/1000|0)%99991,shownBig='',bigUntil=0,moved=0,slow=0,quick=0,fell=new Set,tellAt=[0,0]
  const free=p=>!chairs[p],computer=h=>h?.from==='pad:7',sitting=h=>chairs.indexOf(h),anybody=()=>chairs.some(Boolean)
  const put=(el,html)=>{if(el.innerHTML!==html){el.innerHTML=html}},cls=(el,c,on)=>{if(el.classList.contains(c)!==!!on)el.classList.toggle(c,!!on)}
  const cap=(l,a)=>`<kbd class="${l[a].length===1&&l!==labels.left&&l!==labels.right?'round':''}">${l[a].replace('<','&lt;')}</kbd>`
  const nameOf=h=>h.kind==='left'?'Left half of the keyboard':h.kind==='right'?'Right half of the keyboard':'Controller'

  // ---------------------------------------------------------------- chairs
  function sit(from){
    const h=seats.hand(from);let p=gone.indexOf(from);if(p<0)p=h.kind==='pad'?gone.findIndex((g,i)=>g&&free(i)):-1
    if(p<0||!free(p))p=from==='keys:right'&&free(1)&&(free(0)===false||true)&&!free(0)?1:[0,1].find(free)??-1
    if(p<0)return false;chairs[p]=h;gone[p]=null;h.open();if(m&&!demo){m.take(p);solo()}
    ears.near('tag',.5);drawMenu();return true
  }
  function stand(p){if(!chairs[p])return;chairs[p]=null;if(m&&!demo){m.leave(p);solo()}drawMenu()}
  const solo=()=>scene?.solo(chairs[0]&&chairs[1]?-1:m?.duel?-1:chairs[1]?1:0)
  function drawMenu(){
    for(const p of [0,1]){const h=chairs[p],s=$('seat'+p);cls(s,'in',h);s.querySelector('h2').textContent=h?'Ready':gone[p]?'Controller lost':'Press any button'
      s.querySelector('p').innerHTML=computer(h)?'The computer, until a second person presses a button':h?`${nameOf(h)} · fly with ${cap(h.labels,'move')}`:p?(chairs[0]?.kind==='right'?'on a controller, or on the left half of the keyboard':'on another controller, or on the right half of the keyboard'):'on a controller, or on either half of the keyboard'}
    for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-checked',b.dataset.mode===mode);for(const b of document.querySelectorAll('[data-level]'))b.setAttribute('aria-checked',b.dataset.level===level)
    cls($('modes'),'at',row===0);cls($('levels'),'at',row===1);cls(body,'versus',mode==='versus');cls(body,'alone',chairs.filter(Boolean).length<2)
    const h=chairs.find(Boolean);$('gosay').innerHTML=wanted&&!scene?.people?'The city is nearly built':h?cap(h.labels,'strike')+(chairs[1]&&chairs[0]?'':' &nbsp;or wait for the other player'):'Sit down first: press any button'
  }
  const pick=(what,step)=>{if(what===0){const i=modes.indexOf(mode);mode=modes[(i+step+modes.length)%modes.length]}else if(what===1){const all=Object.keys(levels),i=all.indexOf(level);level=all[max(0,min(all.length-1,i+step))]}drawMenu()}

  // ---------------------------------------------------------------- the fight
  function mend(){const {city}=scene,back=new Set;for(let i=0;i<city.cells.length;i++)if(city.cells[i]!==plan[i]){city.cells[i]=plan[i];back.add(i)}if(back.size)scene.view.mark(city,back)}
  let plan=null
  function begin(){
    if(!scene?.people){wanted=true;drawMenu();return}
    wanted=false;mend();m=makeMatch({mode,level,seed:++seed,city:scene.city});demo=false;for(const p of [0,1])if(chairs[p])m.take(p);scene.open(m);solo();coach.fresh();state='fight';round=0;body.classList.remove('menu');body.classList.add('playing');$('done').hidden=$('pause').hidden=true;last=null
    const rivals=$('rivals');rivals.innerHTML='';foes=m.duel?[]:m.s.f.filter(f=>f.side!==0).map(f=>{const e=document.createElement('div');e.className='foe';e.innerHTML='<div class="aim"><i></i><i></i></div><div class="hp"><i></i></div>';rivals.append(e);return {i:f.i,e,hp:e.querySelector('.hp i'),aim:[...e.querySelectorAll('.aim i')]}})
    for(const h of chairs)h?.open();document.activeElement?.blur?.()
  }
  let foes=[],last=null
  function show(){mend();m=makeMatch({mode:'beside',level:'fair',seed:++seed,city:scene.city});demo=true;scene.open(m);scene.solo(-1)} // while nobody has sat down, the machines play each other
  function menu(){state='menu';body.classList.add('menu');body.classList.remove('playing');$('done').hidden=$('pause').hidden=true;row=2;big('');if(scene?.people)show();drawMenu()}
  function pause(text=''){if(state!=='fight')return;state='pause';why=text;$('pause').hidden=false;$('pausesay').textContent=text;controls();seats.drop();ears.rest(true)}
  function resume(){if(state!=='pause')return;state='fight';$('pause').hidden=true;last=null;for(const h of chairs)h?.open();ears.rest(false)}
  function controls(){
    const ls=[0,1].map(p=>chairs[p]?.labels??(p?labels.right:labels.left)),rows=[['Fly','move'],['Strike','strike'],['Grab, then throw','grab'],['Beam','beam'],['Hurl the city','hurl'],['Guard','guard'],['Fly fast','boost'],['Up','up'],['Down','down'],['Blink','step'],['Gravity well','well']]
    put($('keys'),`<tr><th></th><th style="color:${css[0]}">One</th><th style="color:${css[1]}">Two</th></tr>`+rows.map(([w,a])=>`<tr><td>${w}</td>${ls.map(l=>`<td>${cap(l,a)}</td>`).join('')}</tr>`).join(''))
  }
  function big(t,s=1.4){shownBig=t;bigUntil=t?now()+s:0;const b=$('big');if(t)b.textContent=t;cls(b,'on',t)}

  // ---------------------------------------------------------------- buttons
  function heard(list){
    for(const e of list){
      const p=sitting(seats.hand(e.from))
      if(e.button==='gone'){if(p>=0&&computer(chairs[p])){stand(p);continue}if(p>=0){chairs[p]=null;gone[p]=e.from;if(m&&!demo&&state!=='menu'){m.leave(p);if(m.duel)pause('A controller was unplugged. Press any button on it to come back.');else solo()}drawMenu()}continue}
      moved=now();if(sound)ears.start()
      if(p<0){const c=chairs.findIndex(computer);if(c>=0&&e.from!=='pad:7')stand(c);if(sit(e.from)&&state==='pause'&&/unplugged/.test(why))resume();continue}
      const h=chairs[p];if(state==='fight'&&e.button!=='move')nod[p]=1
      if(state==='menu'){
        if(e.button==='strike'){h.open();begin()}
        else if(e.button==='hurl'&&h.kind==='pad'||e.button==='menu')stand(p)
        else if(e.button==='move'){const [x,y]=h.stick;if(Math.abs(y)>Math.abs(x)){row=max(0,min(2,row-(y>0?1:-1)));if(row===1&&mode==='versus'&&chairs[0]&&chairs[1])row=y>0?0:2;drawMenu()}else if(x)pick(row===2?1:row,x>0?1:-1)}
      }else if(state==='pause'){if(e.button==='menu'||e.button==='strike')resume();else if(e.button==='grab'){resume();menu()}}
      else if(m.phase==='over'){if(m.since>.7){if(e.button==='strike'){m.again();big('')}else if(e.button==='menu'||e.button==='grab')menu()}}
      else if(e.button==='menu')pause()
    }
  }
  addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey&&e.code!=='AltLeft'||!known(e.code))return
    const at=document.activeElement;if(at?.tagName==='BUTTON'&&(e.code==='Enter'||e.code==='Space'))return // the page's own buttons keep their keys
    e.preventDefault();if(state==='menu'&&e.code==='Enter'&&!chairs.includes(seats.hand('keys:right'))&&anybody()&&!e.repeat){if(sound)ears.start();begin();return}
    heard(seats.key(e.code,true,m&&!demo&&state==='fight'?m.now:now()))
  })
  addEventListener('keyup',e=>{if(known(e.code))seats.key(e.code,false,now())})
  addEventListener('blur',()=>{const typed=chairs.some(h=>h&&h.kind!=='pad');seats.drop();if(typed&&state==='fight'&&m.phase!=='over')pause('To go on, press F or L, or A on a controller.')})
  document.addEventListener('visibilitychange',()=>{if(document.hidden){seats.drop();if(state==='fight'&&m.phase!=='over')pause('To go on, press F or L, or A on a controller.');else ears.rest(true)}else if(state!=='pause')ears.rest(false)})
  addEventListener('pointerdown',()=>{moved=now();if(sound)ears.start()});addEventListener('pointermove',()=>{moved=now()})
  const click=(id,f)=>$(id).addEventListener('click',e=>{f(e);e.currentTarget.blur()})
  for(const b of document.querySelectorAll('[data-mode]'))b.addEventListener('click',()=>{mode=b.dataset.mode;b.blur();drawMenu()});for(const b of document.querySelectorAll('[data-level]'))b.addEventListener('click',()=>{level=b.dataset.level;b.blur();drawMenu()})
  click('go',()=>{if(!anybody())sit('keys:left');begin()});click('resume',resume);click('change',()=>{resume();menu()});click('again',()=>{m?.again();big('')});click('other',menu);click('stop',()=>pause())
  click('sound',()=>{sound=!sound;ears.mute(!sound);if(sound)ears.start();$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',sound)})
  click('full',()=>{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{})})

  // ---------------------------------------------------------------- what stands on the glass
  // nod: the mark over your head answers every press at once, also when your body is thrown and can do nothing.
  const spot=[0,0,0],nod=[0,0],marks=[$('tag0').firstElementChild,$('tag1').firstElementChild],tags=[$('tag0'),$('tag1')],says=[$('say0'),$('say1')],sides=[$('side0'),$('side1')]
  const place=(el,x,y)=>{el.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`}
  const marksApart=makeApart(38,46,0),wordsApart=makeApart(46,170,1),at=[[0,0],[0,0]],word_=[[0,0],[0,0]]
  function glass(){
    const W=canvas.clientWidth,H=canvas.clientHeight,s=m.s
    for(const p of [0,1]){const x=scene.shown(p),k=scene.size(p),g=scene.glass([x[0],x[1]+1.25*k,x[2]],spot);at[p]=[max(26,min(W-26,g[0]*W)),max(118,min(H-30,g[1]*H))];const q=scene.glass([x[0],x[1]-1.1*k,x[2]],spot);word_[p]=[max(130,min(W-130,q[0]*W)),min(H-92,q[1]*H)]}
    const marks_=marksApart(...at),words=says[0].classList.contains('on')&&says[1].classList.contains('on')?wordsApart(...word_):word_
    for(const p of [0,1]){
      const f=s.f[p];place(tags[p],...marks_[p]);nod[p]*=.8;marks[p].style.transform=nod[p]>.03?`scale(${(1+.38*nod[p]).toFixed(3)})`:''
      const word=state==='fight'&&m.phase==='fight'&&chairs[p]&&!computer(chairs[p])?coach.word(m,p,chairs[p]):null;place(says[p],...clearOf(words[p],marks_[1-p]));if(word)put(says[p],`<span>${word.keys.map(k=>cap(chairs[p].labels,k)).join('')} ${word.text}</span>`);cls(says[p],'on',word)
      const [a,l]=sides[p].querySelectorAll('.bar'),share=f.out?0:min(1,m.share(p));a.firstChild.style.transform=`scaleX(${share.toFixed(3)})`;cls(a,'low',share<.35&&!f.out);l.firstChild.style.transform=`scaleX(${min(1,f.charge/4e7).toFixed(3)})`
      $('name'+p).textContent=chairs[p]?(computer(chairs[p])?'Computer':p?'Player two':'Player one'):m.duel?'Our fighter':'Our friend'
      put($('note'+p),f.out&&!m.duel?(m.lift(p)>0?'Getting up':chairs[p]?'Your friend can pick you up':'Down'):!chairs[p]?(gone[p]?'Controller lost. Press any button.':'Press any button to play'):m.refused(p)<.9?'Not enough light yet':'')
    }
    for(const q of foes){const f=s.f[q.i];cls(q.e,'off',f.out);if(f.out){q.e.style.visibility='hidden';continue}const x=scene.shown(q.i),g=scene.glass([x[0],x[1]+1.25*scene.size(q.i),x[2]],spot),on=g[2]>1&&g[0]>.01&&g[0]<.99&&g[1]>.02&&g[1]<.98;q.e.style.visibility=on?'visible':'hidden';if(on){let y=g[1]*H;for(const t of marks_){const dx=Math.abs(t[0]-g[0]*W),dy=y-t[1];if(dx<44&&dy>-44&&dy<56)y-=(dy+44)*min(1,(44-dx)/16,(56-dy)/12)}place(q.e,g[0]*W,y);q.hp.style.transform=`scaleX(${min(1,m.share(q.i)).toFixed(3)})`;for(const p of [0,1])cls(q.aim[p],'on',!s.f[p].out&&m.aim(p)===q.i)}}
    $('clock').textContent=`${floor(m.time/60)}:${String(floor(m.time%60)).padStart(2,'0')}`;$('tally').children[0].textContent=m.tally[0];$('tally').children[2].textContent=m.tally[1]
  }
  function told(){ // the great words
    if(m.rounds!==round){round=m.rounds;fell.clear();$('done').hidden=true}
    if(m.phase==='count'){$('done').hidden=true;if(shownBig!=='Ready')big('Ready',9)}
    else if(m.phase==='fight'){if(shownBig==='Ready')big('Fight',.8);for(const f of m.s.f)if(f.out&&!fell.has(f.i)){fell.add(f.i);if(f.i<2&&!m.duel)big(f.i?'Two is down':'One is down',1.2);else if(!m.duel)big('One less',.9)}else if(!f.out)fell.delete(f.i)}
    else if(m.phase==='over'&&$('done').hidden&&m.since>.8&&!m.want){
      const w=m.won,h=chairs.find(Boolean);$('donehead').textContent=m.duel?(w===0?'Player one wins':w===1?(computer(chairs[1])?'The computer wins':chairs[1]?'Player two wins':'Our fighter wins'):'Nobody wins'):w===0?'You win':'Our fighters win';$('donesay').textContent=`${m.tally[0]} to ${m.tally[1]}`
      $('againsay').innerHTML=h?cap(h.labels,'strike'):'';$('othersay').innerHTML=h?cap(h.labels,'grab'):'';$('done').hidden=false
    }
    if(bigUntil&&now()>bigUntil)big('')
  }
  // ---------------------------------------------------------------- every picture
  const log=[];let pictures=0
  function frame(ms){
    requestAnimationFrame(frame);const dt=last===null?16.7:min(250,ms-last);last=ms
    let pads=[];try{pads=navigator.getGamepads?.()??[]}catch{}
    heard(seats.poll(pads,m&&!demo&&state==='fight'?m.now:now()))
    if(!scene||!m)return
    const still=state==='pause';scene.draw(dt,demo?[]:chairs,{still});pictures++;if(!canvas.classList.contains('seen')&&(scene.smooth||pictures>240))canvas.classList.add('seen')
    if(!demo){glass();told()}
    else if(m.phase==='over'&&m.since>2.5)m.again()
    const A=m.s.f[0],B=m.s.f[m.duel?1:m.aim(0)]??m.s.f[1];if(sound&&!still)ears.hum({fight:{...m.s,f:[A,B]},world:worlds[0].key,height:A.x[1],speed:hypot(...A.v),scale:worlds[0].air,pace:m.s.pace,dt:dt/1000,keep:demo?.35:1,music:null,seam:null})
    // If pictures come late for a second and a half, the picture gets lighter. It gets richer again once, when there is room.
    if(!still&&pictures>90&&scene.smooth){if(dt>22)slow+=dt;else slow=max(0,slow-dt*.8);if(dt<18)quick+=dt;else quick=max(0,quick-dt*4);if(slow>1500){scene.ease(scene.level+1);slow=0;quick=-20000}else if(quick>15000&&scene.level>0&&raised<1){raised++;scene.ease(scene.level-1);quick=0}}
    cls(body,'still-hands',now()-moved>2.5&&state==='fight')
  }
  let raised=0
  drawMenu();requestAnimationFrame(frame)
  globalThis.CHIMERA_TWO={get match(){return m},get scene(){return scene},get state(){return state},get chairs(){return chairs.map(h=>h?.from??null)},get demo(){return demo},get pictures(){return pictures},seats,ears,skip(seconds){for(let n=Math.round(seconds*20);n>0;n--){heard(seats.poll(navigator.getGamepads(),m.now));if(state!=='fight')return;scene.skip(.05,chairs);told()}}}
  try{
    scene=await makeScene(canvas,{});scene.hear(ears);plan=scene.city.cells.slice();if(m===null&&!wanted){await scene.folk;if(!m)show()}else await scene.folk;if(wanted)begin();drawMenu()
  }catch(e){console.error(e);$('gosay').textContent=/WebGL/.test(e.message)?'This browser cannot draw the city. Try Chrome on a laptop.':'The city could not be built. Load the page again.';$('go').disabled=true}
}
