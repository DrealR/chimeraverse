// The controller check as people see it: one panel at the side, the fight beside it. What is asked and what counts is in padcheck.mjs.
import {makeCheck,result,browserOf,nameOf,PARTS} from './padcheck.mjs'
import {AT,brand,doubt,label,buttonsOf} from './padmap.mjs'
import {drawing,light,glyph} from './padview.mjs'
import {makeWalk} from './padwalk.mjs'
import {makePlay,COMBOS} from './padplay.mjs'
import {makePlayShow,makePartner} from './padplay.page.mjs'
const SILENT=['menu','sheet','chat','give','ask'] // in practice the arrows are the speed, and a page is not a move
const doc=globalThis.document,HOLD=.9 // s: how long a button is held to skip or to stop, so nobody does it by accident
const CSS=`
#padcheck{position:absolute;z-index:6;left:18px;top:18px;bottom:18px;width:min(392px,calc(100% - 36px));overflow:auto;border-radius:20px;background:#1b1417ed;box-shadow:inset 0 0 0 1px #f7efe626,0 14px 40px #0008;padding:20px 22px;display:flex;flex-direction:column;gap:12px}
#padcheck h2{margin:0;font:400 24px/1.12 var(--place)}#padcheck p{margin:0;color:var(--soft);line-height:1.4}#padcheck .ask{font:400 27px/1.15 var(--place);min-height:2.3em;color:var(--ink)}#padcheck .ask.did{color:var(--aster)}#padcheck .help{min-height:2.8em}
#padcheck .dots{display:flex;flex-wrap:wrap;gap:5px}#padcheck .dots i{width:11px;height:11px;border-radius:50%;background:#f7efe626}#padcheck .dots .now{box-shadow:0 0 0 2px var(--ink)}#padcheck .dots .did{background:var(--aster)}#padcheck .dots .seen{background:var(--oro)}#padcheck .dots .skipped{background:#f7efe666}
#padcheck .row{display:flex;gap:9px;flex-wrap:wrap}#padcheck .row button{border:0;border-radius:13px;min-height:46px;padding:0 18px;background:var(--field)}#padcheck .row button.main{background:var(--ink);color:var(--ground);font-weight:600}
#padcheck pre{margin:0;white-space:pre-wrap;font:14px/1.45 system-ui,sans-serif;background:#0b0d1280;border-radius:12px;padding:12px 14px;user-select:text;-webkit-user-select:text}#padcheck .foot{margin-top:auto;font-size:14px;display:flex;gap:8px 16px;flex-wrap:wrap}#padcheck .foot span{display:inline-flex;gap:7px;align-items:center}
#padcheck[hidden]{display:none}.checking :is(#util,#low,#caption,#mark,#stray){visibility:hidden}.checking #chat,.checking .padpage{z-index:7}
@media(max-width:759px){#padcheck{left:0;right:0;bottom:0;top:auto;width:auto;max-height:62dvh;border-radius:20px 20px 0 0;padding:14px 16px;gap:8px}#padcheck .draw{max-width:230px;margin:auto}#padcheck .ask{font-size:22px}}
`
export function makeCheckPage({game,pads,buzz,clock,soon,open,close,page}){
  const el=(tag,o={},...kids)=>{const e=Object.assign(doc.createElement(tag),o);e.append(...kids);return e},box=el('section',{id:'padcheck'}),walk=makeWalk(()=>box)
  doc.head.append(el('style',{textContent:CSS}));doc.body.classList.add('checking');box.setAttribute('aria-label','Controller check');box.setAttribute('aria-live','polite');doc.getElementById('stage').append(box)
  let part='wait',seen=new Set(),kind='play',id='',listed=0,order='standard',run=null,link='',felt='',held={},set=-1,drawn='',shut=0,first=null,wasAt=0
  let play=null,show=null,mate=null,gives=false,lawAt=NaN,news=null
  const pic=el('div'),title=el('h2'),ask=el('p',{className:'ask'}),help=el('p',{className:'help'}),dots=el('div',{className:'dots'}),row=el('div',{className:'row'}),foot=el('p',{className:'foot'}),text=el('pre',{hidden:true,tabIndex:0});box.append(title,pic,ask,help,dots,text,row,foot)
  const say=(t,a,h='',f='')=>{const all=t+a+h+f;if(all===drawn)return;drawn=all;title.textContent=t;ask.textContent=a;help.textContent=h;foot.innerHTML=f},buttons=(...list)=>{row.replaceChildren(...list.map(([name,act,main])=>el('button',{type:'button',textContent:name,className:main?'main':'',onclick:act})));if(list.length&&part!=='wait')walk.to(row.firstChild)}
  const hold=(b,dt,live)=>{held[b]=live?.b[b]?(held[b]??0)+dt:0;if(held[b]>=HOLD){held[b]=-99;return true}return false}
  let press=-1,rest=false // press: Options went down in here and is not yet a tap or a hold. rest: you paused, so the fight waits
  // A tap is a press that began in here and was let go before it became a hold. The press that closes a page never opens it again.
  const tapped=(g,live)=>{if(g.pressed?.includes(9))press=9;if(press<0||live?.b[press]&&held[press]>=0)return -1;const b=held[press]<0?-1:press;press=-1;return b}
  const skips=(word,tap=false)=>`<span>${glyph(9,kind)} ${tap?'pause · ':''}hold: ${word}</span><span>${glyph(8,kind)} hold: stop here</span>`
  // A partner who does nothing at all, as whole and as full of light as when the check began.
  function place(how,fights=false){
    const s=game.law(),f=s.f[game.me()],o=game.rival();first??=s.f.map(b=>[...b.armour.cells]);s.minds[o.i]=fights
    if(how!=='as it is')game.arms()?.settle?.()
    for(const b of [f,o]){b.charge=4e7;b.down=0;b.sore=0;if(how!=='as it is'){b.v=[0,0,0];b.p=[0,0,0];b.chips.length=0;first[b.i].forEach((v,i)=>{b.armour.cells[i]=v})}}
    if(how==='as it is')return
    const d={far:42,spent:42,near:8,close:5}[how];f.x=[-d/2,96,0];o.x=[d/2,96,0];f.face=[1,0,0];o.face=[-1,0,0];if(how==='spent')f.charge=1.2e7;game.placed()
  }
  const shot=s=>{const f=s.f[game.me()],o=game.rival(),b=q=>({size:q.bulk?.at??1,x:[...q.x],v:[...q.v],guard:q.guard,bear:q.bear,hold:!!q.hold,mending:!!q.mending});return {f:b(f),o:b(o),yaw:game.yaw(),camera:game.camera(),page:page(),trip:game.trip(),cruise:60}}
  // ---- free practice: it is what opens first. The list of moves is one press away, under Options.
  const leave=()=>{show?.remove();show=null;box.hidden=false}
  function free(){leave();run=null;part='free';box.hidden=true;gives=true;news=null;lawAt=game.law().time;play=makePlay({cards:()=>game.cards?.()??{}});show=makePlayShow({root:doc.getElementById('stage'),marks:id=>buttonsOf(id)});mate=makePartner({settle:()=>game.arms()?.settle?.(),placed:()=>game.placed()})}
  function steps(){leave();part='parts';press=-1}
  // What you did goes to whoever keeps such things, if anybody does. It is a handful of counts and nothing about you.
  function end(){const k=play.kept;leave();part='kept';try{globalThis.chimeraKeep?.(k)}catch{}
    pic.hidden=true;say('That was practice',k.found.length?`You found ${k.found.length} of ${COMBOS.length} combos`:'No combo yet',`Longest chain: ${k.longest}. Hits: ${k.hits}.${k.found.length?' Found: '+play.found.map(q=>q.name).join(', ')+'.':''}`);ask.className='ask'
    buttons(['Practise again',()=>{pic.hidden=false;free()},true],['One move after the other',()=>{pic.hidden=false;buttons();steps()}],['Fight',()=>game.go('')])}
  function freely(g,dt,live){
    box.hidden=true;if(tapped(g,live)>=0){rest=true;open('menu',{at:'button'});return}
    play.tick(dt);play.pressed(g.asked.filter(id=>!SILENT.includes(id)))
    const s=game.law(),f=s.f[game.me()],stage=doc.getElementById('stage');mate.tick(s,f,game.rival(),play.quiet,dt)
    show.paint(play,{at:game.glass?.(f.x)??null,live,kind,speed:clock.goal,news,dt,wide:stage.clientWidth||1280,tall:stage.clientHeight||720});news=null
  }
  function ends(){part='link';pic.hidden=true;say('Nearly done','How is it connected?','A browser cannot see this, so it asks you.');buttons(['Cable',()=>feel('cable'),true],['Bluetooth',()=>feel('Bluetooth')],['I do not know',()=>feel('not known')])}
  function feel(v){link=v;part='feel';if(!buzz.on){felt=buzz.calm?'off, because this computer asks for less motion':'off, because you turned it off';done();return}const had=buzz.knock(pads.gp?.());if(!had){felt='this browser cannot shake it';done();return}
    say('Nearly done','Did it shake just now?','It does this for a blow, harder for a harder one, and hums while light gathers in you.');buttons(['Yes',()=>{felt='felt';done()},true],['No',()=>{felt='not felt';done()}],['Again',()=>buzz.knock(pads.gp?.())])}
  function done(){
    part='done';const marks=run?.marks??[],t=result({marks,soon,buttons:seen.size,id,listed,order,browser:browserOf(navigator.userAgent,navigator.userAgentData?.brands),link,felt,delays:run?.delays??[],fps:game.fps(),speed:clock.goal});text.textContent=t;text.hidden=false;const n=marks.filter(q=>q.mark==='did').length
    say(`${n} of ${marks.length} moves worked`,'','',`<span>Nothing about you is in it. It stays here unless you copy it.</span>`);ask.hidden=true;help.hidden=true
    buttons(['Copy the result',async e=>{let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch{const r=doc.createRange();r.selectNodeContents(text);const q=getSelection();q.removeAllRanges();q.addRange(r)}e.target.textContent=ok?'Copied':'Marked: now copy it';},true],['Fight',()=>game.go('')],['Check again',()=>game.go('?pad=check')])
  }
  let dotsKey=''
  function paintDots(){const m=run.marks,k=run.index+':'+m.map(q=>q.mark??'').join(',');if(k===dotsKey)return;dotsKey=k;dots.innerHTML=m.map((q,i)=>`<i class="${q.mark??''}${i===run.index?' now':''}" title="${q.does}"></i>`).join('')}
  pic.innerHTML=drawing(kind);say('Controller check','Press any button on your controller.','A browser only finds a controller after a press. Asleep? Hold its middle button until the light comes on.')
  return {
    get part(){return part},get run(){return run},get result(){return text.textContent},
    // The panel's own buttons are walked with the controller at the end. Until then every press belongs to the check.
    get paused(){return rest},
    get play(){return play},get shown(){return show?.text??''},gives(){const v=gives;gives=false;return v},
    // What the pause page offers more while you are in here.
    get rows(){return part==='free'?[['steps','One move after the other','',steps],['end','End practice','',end]]:part==='parts'||part==='moves'?[['free','Free practice','',free]]:[]},
    get walking(){return part==='kept'||part==='link'||part==='feel'||part==='done'},
    tick(g,all,dt){rest=false
      const live=pads.live;game.stay()
      if(!live){if(part==='free')box.hidden=false;if(part!=='wait'&&part!=='done'&&part!=='kept')say('Your controller is gone','Wake it or plug it in, then press any button on it.','It goes on where it was.');light(pic,null,seen);return}
      if(live.id!==id&&g.any){id=live.id;listed=all[live.index]?.buttons?.length??0;order=live.order;const k=brand(id);if(k!==kind){kind=k;pic.innerHTML=drawing(k)}run&&(run.kind=k)}
      light(pic,live,seen);if(!g.any&&part==='wait')return
      if(part==='wait'){game.take();buttons();free()}
      if(part==='free'){freely(g,dt,live);return}
      if(part==='parts'){
        live.b.forEach((v,i)=>{if(v&&PARTS.includes(i))seen.add(i)});if(Math.hypot(live.axes[0],live.axes[1])>.8)seen.add('left');if(Math.hypot(live.axes[2],live.axes[3])>.8)seen.add('right')
        const miss=PARTS.filter(p=>!seen.has(p)),word=p=>p==='left'?'left stick':p==='right'?'right stick':p===AT.l3?'click the left stick':p===AT.r3?'click the right stick':label(p,kind)
        say(`Found: ${nameOf(id)}`,miss.length?'Press everything once':'Everything works',miss.length?(miss.length<7?`Still to press: ${miss.map(word).join(', ')}.`:'Each part lights up while you press it.')+(doubt(order)?' '+doubt(order):''):'Now the moves, one at a time.',skips('go on'))
        const on=hold(9,dt,live);if(hold(8,dt,live)){run=makeCheck({soon,kind});run.stop();ends();return}
        if(on||!miss.length&&!g.any){part='moves';game.talk(false);run=makeCheck({soon,kind});set=-1}
        return
      }
      if(part!=='moves'){for(const n of g.nav)n==='pick'?walk.press():n!=='back'&&walk.go(n);return}
      // A page the check asks for itself leaves the fight running, so the check can see it. One you open yourself stops the fight.
      const tap=()=>{const b=tapped(g,live);if(b<0||run.over)return false;rest=true;open('menu',{at:'button'});return true}
      if(hold(8,dt,live)){close();game.talk(false);run.stop()}else if(hold(9,dt,live)&&!run.ticked)run.skip()
      if(run.step?.id!=='menu'&&run.step?.id!=='sheet'){if(tap())return}else press=-1
      if(run.over){close();if(game.talking())game.talk(false);ends();return}
      const q=run.step;if(set!==run.index&&game.law().phase==='fight'&&!(game.trip()&&q.set!=='as it is')){set=run.index;place(q.set,!!q.fights);wasAt=game.time();return} // the next one waits until the fight has seen where you stand now
      if(set===run.index&&game.time()-wasAt>.12){
        const at=(()=>{const t=all[live.index]?.timestamp,n=performance.now();return t>0&&t<=n&&n-t<100?t:n})(),ids=[...g.asked];if(Math.hypot(g.x,g.y)>.5)ids.push('stick');if(Math.hypot(g.look[0],g.look[1])>.2)ids.push('eyes');if(ids.length)run.pressed(ids,at)
        if(q.page&&!run.ticked&&q.press==='menu'&&g.menu)open('menu',{at:'button'})
      }
      if(run.tick(dt,dt*clock.pace)){close();if(game.talking())game.talk(false)}
      const s=run.step;if(s){ask.className='ask'+(run.ticked?' did':'');say(`Move ${run.index+1} of ${run.count}`,run.ticked?`${s.does}. ✓`:run.words,run.ticked?'':run.help||s.does,`<span>${glyph(12,kind)}${buttonsOf(s.press).join()==='13'?'':glyph(13,kind)} speed: ${Math.round(clock.goal*100)}%</span>`+skips('skip this one',true));paintDots()}
    },
    // A parry is told by the one whose blow came back.
    saw(s,ms){if(part==='free'){const n=play.saw(s.events,game.me(),Math.max(0,s.time-lawAt)||0);lawAt=s.time;if(n)news=n;return}
      if(run&&!run.over)run.saw(shot(s),s.events.flatMap(e=>e.by===game.me()?[e.type]:e.type==='spring'?['parry']:[]),ms)}
  }
}
