import {createBeaconWorld,feedBeaconLine} from '../extras/beacon.mjs'
import {field} from '../extras/local.mjs'
import {controller} from '../extras/coach.mjs'
import {read as readLine} from './words.mjs'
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
  let scene=null,rounds=null,clock=0,last=null,pictures=0,sound=false,typed=0,slow=0,plan=null;
  const syncCrisp=()=>{const b=$('crisp');if(!b||!scene)return;b.hidden=false;b.setAttribute('aria-pressed',String(scene.crisp))};
  const syncRain=()=>{const b=$('rain');if(!b||!scene)return;b.hidden=false;const off=Boolean(scene.rainCalm);b.disabled=off;b.setAttribute('aria-pressed',String(!off&&scene.rain>0));b.textContent=off?'Storm rain (off)':'Storm rain';b.title=off?'Storm rain (off: reduced motion)':'Toggle storm rain'};
  let beaconWorld=null,beaconCaller=null,beaconCallerTagged=false,beaconCallerSide=null;
  const BEACON_KEY='chimera_beacon_seed',BEACON_DRAFT_KEY='chimera_beacon_draft';
  const beaconCalm=()=>Boolean(scene?.rainCalm||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches));
  const beaconPlaceholder=()=>director.side==null?'Pick a side or type 1 or 2':beaconWorld?'Type a point or move (e.g. grounded pacing)':'Try run stop flying';
  const clearHeard=()=>{for(const p of [0,1]){heard[p].clear();sides[p].querySelector('.rise')?.replaceChildren();put(sides[p].querySelector('.word'),'')}};
  const floatNote=(side,label)=>{if(side!==0&&side!==1)return;const m=heard[side];m.set(label,(m.get(label)??0)+1);if(m.size>12)m.delete(m.keys().next().value)};
  const paintBeacon=()=>{
    const hud=$('beacon-hud'),meta=$('beacon-meta'),btn=$('beacon-btn');
    if(btn&&scene)btn.hidden=false;
    if(!hud||!meta)return;
    if(!beaconWorld){document.body.classList.remove('beacon-on');hud.hidden=true;return}
    document.body.classList.add('beacon-on');
    hud.hidden=false;
    put(meta,`Beacon · Tempo ${beaconWorld.tempo.toFixed(1)}x · Push ${beaconWorld.sideScore[0]}–${beaconWorld.sideScore[1]} · ${beaconWorld.callerDisplay}`);
    if(rounds){
      put($('line').firstChild,'Beacon · '+beaconWorld.post);
      beaconWorld.sides.forEach((nm,p)=>{put(sides[p].querySelector('h2 span'),nm);put($('pick').children[p].querySelector('em'),nm)});
    }
  };
  const activateBeacon=(opts={})=>{
    const tagged=Boolean(opts.callerTagged);
    const cn=tagged?(opts.callerName??null):null;
    const res=createBeaconWorld({
      postText:opts.postText,
      sides:opts.sides,
      callerName:cn,
      callerTagged:tagged,
      calm:beaconCalm(),
    });
    if(!res.ok)return res;
    beaconWorld=res.world;
    beaconCaller=cn;
    beaconCallerTagged=tagged;
    beaconCallerSide=director.side;
    clearHeard();
    try{sessionStorage.setItem(BEACON_KEY,JSON.stringify({postText:opts.postText,sides:beaconWorld.sides,callerName:cn,callerTagged:tagged}))}catch{}
    paintBeacon();
    $('text').placeholder=beaconPlaceholder();
    put($('how').firstElementChild,'Beacon active (free local). Pick a side, then type a point or move.');
    return res;
  };
  const clearBeacon=()=>{
    beaconWorld=null;beaconCaller=null;beaconCallerTagged=false;beaconCallerSide=null;
    try{sessionStorage.removeItem(BEACON_KEY)}catch{}
    clearHeard();
    paintBeacon();
    $('text').placeholder=beaconPlaceholder();
    if(rounds){
      const q=rounds.question;
      put($('line').firstChild,'Demo · '+q.ask);
      q.sides.forEach((s,p)=>{put(sides[p].querySelector('h2 span'),s.name);put($('pick').children[p].querySelector('em'),s.name)});
    }
    put($('how').firstElementChild,'Back to demo questions. Pick a side, then try “run stop flying”.');
    $('beacon-btn')?.focus();
  };const seed=Number(ask.get('seed'))||Date.now()/1000|0
  const cls=(el,c,on)=>{if(el.classList.contains(c)!==!!on)el.classList.toggle(c,!!on)},put=(el,t)=>{if(el.textContent!==t)el.textContent=t}
  // Each accepted word rises over its side once, so whoever typed it sees that it was heard. Many at once share one line.
  const heard=[new Map,new Map],lit=[-9,-9];let flown=0
  function rise(now){if(now-flown<.3)return;for(const p of [0,1]){const [word,n]=heard[p].entries().next().value??[];if(!word)continue;heard[p].delete(word);flown=now;const e=document.createElement('span');e.textContent=n>1?`${word} × ${n}`:word;e.addEventListener('animationend',()=>e.remove());const box=sides[p].querySelector('.rise');while(box.children.length>5)box.firstChild.remove();box.append(e)}}
  function say(from,text){const got=rounds?.say({from,text,at:clock});if(got){const w=got.move??'joined',m=heard[got.side];m.set(w,(m.get(w)??0)+1);if(m.size>12)m.delete(m.keys().next().value)}return got??null}
  function mend(){const {city}=scene,back=new Set;for(let i=0;i<city.cells.length;i++)if(city.cells[i]!==plan[i]){city.cells[i]=plan[i];back.add(i)}if(back.size)scene.view.mark(city,back)}
  function newMatch(n){mend();const m=makeMatch({mode:'versus',level:'fair',seed:seed%9973+n*31,city:scene.city}),step=m.step;m.step=(hands,yaw)=>{clock+=STEP;rounds.step(clock);director.tick(m,rounds,clock);step(hands,yaw)};return m}
  const entry=field($('text'))
    const director=controller(readLine,line=>{put($('how').firstElementChild,line)},{onRoundReset:()=>{
      entry.round();window.dispatchEvent(new Event('settle-round'))
      for(const p of [0,1]){
        heard[p].clear();lit[p]=-Infinity
        sides[p].querySelector('.rise').replaceChildren()
        put(sides[p].querySelector('.word'),'')
      }
    }})
    const PURE_SEAT_RE=/^(?:[12]|(?:play\s+)?side\s*[12]|release\s+seat|watch\s+only|leave)$/i
    const submitSynced=rawText=>{
      const old=director.side,answer=director.submit(rawText,rounds,clock)
      if(old!==director.side){
        entry.round()
        $('text').placeholder=beaconPlaceholder()
        window.dispatchEvent(new Event('settle-seat'))
      }
      return answer
    }
    const control=text=>{
      const raw=String(text??'').trim()
      if(beaconWorld&&raw&&!PURE_SEAT_RE.test(raw)){
        const m=/^([12])\s+(.+)$/.exec(raw)
        if(!m&&director.side==null){
          put($('how').firstElementChild,'Pick a side first: click Play side 1/2 or type 1 or 2.')
          return false
        }
        const side=m?Number(m[1])-1:director.side
        const body=m?m[2]:raw
        if(beaconCallerTagged&&beaconCallerSide==null)beaconCallerSide=side
        const isCaller=beaconCallerTagged&&side===beaconCallerSide
        const fed=feedBeaconLine(beaconWorld,{text:body,side,authorName:isCaller?beaconCaller:null,authorJoined:isCaller})
        if(fed.entry.blocked){
          put($('how').firstElementChild,'Blocked on device ('+fed.entry.reasons.join(', ')+').')
          return false
        }
        beaconWorld=fed.world
        paintBeacon()
        if(fed.entry.flagged){
          put($('how').firstElementChild,'Flagged as trick card · 0 push (never obeyed).')
          return false
        }
        if(fed.entry.lightOnly){
          floatNote(side,'Light only · +1')
          put($('how').firstElementChild,`Light only (+1) · Tempo ${beaconWorld.tempo.toFixed(1)}x · On-topic points hit harder.`)
          return true
        }
        floatNote(side,`+${fed.entry.weight} push · ${beaconWorld.tempo.toFixed(1)}x`)
        const answer=submitSynced(raw)
        if(answer)return true
        if(fed.entry.weight>=4){
          const autoMove=`${side+1} ${fed.entry.weight>=16?'beam':'strike'}`
          submitSynced(autoMove)
          put($('how').firstElementChild,`Side ${side+1} · +${fed.entry.weight} push · Tempo ${beaconWorld.tempo.toFixed(1)}x`)
          return true
        }
        return true
      }
      return submitSynced(text)
    }
    const picks=[$('seat0'),$('seat1')]
    for(const [i,button] of picks.entries()){
      button.onclick=()=>{
        if(director.side!==i&&control(String(i+1))){
          $('here').open=false
          if(matchMedia('(pointer:fine)').matches){
            const el=window.parent===window?$('text'):window.frameElement?.ownerDocument?.getElementById('text')
            el?.focus({preventScroll:true})
          }
        }
      }
    }
    $('release-seat').onclick=()=>{control('release seat');$('here').open=false}
    const show=()=>{scene.open(rounds.match);scene.solo(-1);const q=rounds.question;put($('line').firstChild,beaconWorld?'Beacon · '+beaconWorld.post:'Demo · '+q.ask);(beaconWorld?beaconWorld.sides.map(name=>({name})):q.sides).forEach((s,p)=>{put(sides[p].querySelector('h2 span'),s.name);put($('pick').children[p].querySelector('em'),s.name)});paintBeacon()}
  function glass(){
    const here=director.presence(rounds,{roundIndex:rounds.count})
    $('release-seat').disabled=director.side==null
    for(const [i,button] of picks.entries()){
      const yours=director.side===i
      const label=yours?'Playing '+(i+1):director.side==null?'Play side '+(i+1):'Switch to '+(i+1)
      put(button,label)
      button.disabled=rounds.match.phase==='over'
      if(button.getAttribute('aria-pressed')!==String(yours))button.setAttribute('aria-pressed',String(yours))
    }
    put($('local-play'),'Practice · '+(here.counts.localControlledSeats?'You + 1 computer':'2 computers'))
    put($('where'),'Round '+here.roundIndex+' · '+(beaconWorld?'Beacon world (free local)':'Demo question')+' · '+here.counts.localControlledSeats+' local '+(here.counts.localControlledSeats===1?'seat':'seats')+' in use')
    const m=rounds.match,b=rounds.crowd.board(clock),W=canvas.clientWidth,H=canvas.clientHeight,card=rounds.card(clock),el=$('card')
    if(card){put(el.children[0],card.kind==='ask'?(beaconWorld?'Beacon · '+beaconWorld.post:'Demo · '+card.head):(card.kind==='end'&&beaconWorld&&(card.side===0||card.side===1)?beaconWorld.sides[card.side]+' wins':card.head));put(el.children[1],card.line??'')}cls(el,'on',card);cls(el,'end',card?card.kind==='end':el.classList.contains('end'));for(const p of [0,1])cls(el,'s'+p,card?card.side===p:el.classList.contains('s'+p));cls($('line'),'on',!card)
    for(const p of [0,1]){
      const f=m.s.f[p],s=sides[p],[a,l]=s.querySelectorAll('.bar i'),x=scene.shown(p),g=scene.glass([x[0],x[1]+1.3*scene.size(p),x[2]]),n=b.playing[p],w=s.querySelector('.word')
      a.style.transform=`scaleX(${rounds.left(p).toFixed(3)})`;l.style.transform=`scaleX(${min(1,f.charge/4e7).toFixed(3)})`
      if(b.word[p]){put(w,b.word[p]);lit[p]=clock}cls(w,'on',b.word[p]||clock-lit[p]<1.2);put(s.querySelector('.who'),here.seats[p].label)
      if(g){const on=g[2]>1&&card?.kind!=='end';tags[p].style.visibility=on?'visible':'hidden';tags[p].style.transform=`translate3d(${max(24,min(W-24,g[0]*W)).toFixed(1)}px,${max(70,min(H-20,g[1]*H)).toFixed(1)}px,0)`}
    }
    put($('how').firstElementChild,director.line(clock)||(director.side==null?'Pick a side, then try “run stop flying”.':'You control side '+(director.side+1)+' · Try “run”, “beam” or “release seat”.'));rise(clock)
  }
  function frame(ms){
    requestAnimationFrame(frame);if(!rounds)return;const dt=last===null?16.7:min(250,ms-last);last=ms
    if(rounds.turn(clock))show()
    scene.draw(dt,rounds.crowd.hands);pictures++;if(!canvas.classList.contains('seen')&&(scene.smooth||pictures>240))canvas.classList.add('seen');glass()
    const s=rounds.match.s,A=s.f[0];if(sound)ears.hum({fight:s,world:worlds[0].key,height:A.x[1],speed:hypot(...A.v),scale:worlds[0].air,pace:s.pace,dt:dt/1000,keep:1,music:null,seam:null})
    if(pictures>90&&scene.smooth){slow=dt>22?slow+dt:max(0,slow-dt*.8);if(slow>1500){scene.ease(scene.level+1);slow=0}} // pictures come late: a lighter picture
  }
  $('how').firstElementChild.setAttribute('role','status')
    $('how').firstElementChild.setAttribute('aria-live','polite')
    if(ask.has('type')){const f=$('say');f.hidden=$('sound').hidden=false;f.addEventListener('submit',e=>{e.preventDefault();const t=$('text');const ok=control(t.value);entry.sent(ok);if(ok)typed++})}
  $('crisp')?.addEventListener('click',e=>{if(!scene)return;scene.setCrisp(!scene.crisp);syncCrisp();if(e.detail)e.currentTarget.blur()})
  $('rain')?.addEventListener('click',e=>{if(!scene)return;scene.setRain(!(scene.rain>0));syncRain();if(e.detail)e.currentTarget.blur()})
  const bDlg=$('beacon-dialog'),bBtn=$('beacon-btn'),bForm=$('beacon-form'),bErr=$('beacon-err'),bTag=$('beacon-tag-on'),bCallerWrap=$('beacon-caller-wrap'),bPost=$('beacon-post');
  const clearBeaconErr=()=>{if(bErr){bErr.hidden=true;bErr.textContent=''}bPost?.removeAttribute('aria-invalid')};
  const openBeaconDialog=(draft='')=>{
    if(!bDlg)return;
    clearBeaconErr();
    if(draft&&bPost)bPost.value=String(draft).slice(0,280);
    bDlg.showModal();
  };
  bBtn?.addEventListener('click',()=>openBeaconDialog());
  $('beacon-close')?.addEventListener('click',()=>bDlg?.close('cancel'));
  $('beacon-clear')?.addEventListener('click',()=>clearBeacon());
  bPost?.addEventListener('input',clearBeaconErr);
  bTag?.addEventListener('change',()=>{if(bCallerWrap)bCallerWrap.hidden=!bTag.checked});
  for(const chip of document.querySelectorAll('.b-chip')){
    chip.addEventListener('click',()=>{
      if(bPost)bPost.value=chip.dataset.bpost||'';
      if($('beacon-s0'))$('beacon-s0').value=chip.dataset.bs0||'';
      if($('beacon-s1'))$('beacon-s1').value=chip.dataset.bs1||'';
      clearBeaconErr();
      bPost?.focus();
    });
  }
  bForm?.addEventListener('submit',e=>{
    e.preventDefault();
    const postText=bPost?.value?.trim()||'';
    const s0=$('beacon-s0')?.value?.trim()||'Side A';
    const s1=$('beacon-s1')?.value?.trim()||'Side B';
    const callerTagged=Boolean(bTag?.checked);
    const callerName=callerTagged?($('beacon-caller')?.value?.trim()||null):null;
    const r=activateBeacon({postText,sides:[s0,s1],callerName,callerTagged});
    if(!r.ok){
      if(bErr){bErr.hidden=false;bErr.textContent=r.blocked?'Blocked on device ('+r.reasons.join(', ')+'). Remove private details or links.':'Please enter a topic or post.'}
      bPost?.setAttribute('aria-invalid','true');
      bPost?.focus();
      return;
    }
    clearBeaconErr();
    bDlg?.close('submit');
  });
  bDlg?.addEventListener('close',()=>{if(document.activeElement===document.body)$('text')?.focus()});
  if(bDlg&&typeof HTMLDialogElement==='function'&&!('closedBy' in HTMLDialogElement.prototype)){
    const outside=e=>{const r=bDlg.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom};
    let downOut=false;
    bDlg.addEventListener('pointerdown',e=>{downOut=outside(e)});
    bDlg.addEventListener('pointerup',e=>{if(downOut&&outside(e))bDlg.close('backdrop')});
  }
  $('sound').addEventListener('click',()=>{sound=!sound;ears.mute(!sound);if(sound)ears.start();put($('sound'),sound?'Sound on':'Sound off');$('sound').setAttribute('aria-pressed',sound)})
  if(ask.get('sound')==='1'){sound=true;ears.start()}
  requestAnimationFrame(frame)
  globalThis.CHIMERA_CROWD={say,control,get crisp(){return scene?.crisp??true},setCrisp(v){scene?.setCrisp(v);syncCrisp()},get rain(){return scene?.rain??0},setRain(v){scene?.setRain(v);syncRain()},get beacon(){return beaconWorld?structuredClone(beaconWorld):null},lightBeacon:activateBeacon,clearBeacon,get status(){return director.status},presence:()=>director.presence(rounds,{roundIndex:rounds?.count,buildUrl:new URL('./',document.baseURI).href}),get match(){return rounds?.match},get scene(){return scene},get rounds(){return rounds},get clock(){return clock},get pictures(){return pictures},board:()=>rounds?.crowd.board(clock),card:()=>rounds?.card(clock),
    skip(seconds){for(let n=Math.round(seconds*20);n>0;n--){if(rounds.turn(clock))show();scene.skip(.05,rounds.crowd.hands)}}}
  try{
    scene=await makeScene(canvas,{near:Number(ask.get('near'))||BACK,rainToggle:true});scene.onRainChange?.(syncRain);syncCrisp();syncRain();scene.hear(ears);plan=scene.city.cells.slice();await scene.folk
    rounds=makeRounds({questions,newMatch,seed});show();paintBeacon();
    try{
      const saved=sessionStorage.getItem(BEACON_KEY);
      if(saved){
        const parsed=JSON.parse(saved);
        if(!parsed||typeof parsed.postText!=='string'||!activateBeacon(parsed).ok){
          sessionStorage.removeItem(BEACON_KEY);
        }
      }
    }catch{try{sessionStorage.removeItem(BEACON_KEY)}catch{}}
    try{
      const draft=sessionStorage.getItem(BEACON_DRAFT_KEY);
      if(draft){sessionStorage.removeItem(BEACON_DRAFT_KEY);openBeaconDialog(draft)}
    }catch{}

  }catch(e){console.error(e);put($('how').firstElementChild,/WebGL/.test(e.message)?'This browser cannot draw the city. Try Chrome on a laptop.':'The city could not be built. Load the page again.')}
}
