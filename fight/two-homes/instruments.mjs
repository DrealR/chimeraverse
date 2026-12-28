import {makeChart} from './chart.mjs'
import {ports} from './atlas.mjs'
import {canReturn,pending,homeSide,canKindle,cold} from './accord.mjs'
import {minutes,point} from './square.mjs'
import {OFFERS,decide} from '../wishes/law.mjs'
import {report} from './forum.mjs'
import {forecast} from './watch.mjs'
import {progress,DAY} from './sky.mjs'
// The glass reads the same state as the city. Each button is held like a key.
// A short click is visible to one step even when it lands between two frames.
import {makeCrew} from './crew.mjs'
import {giftMeter,trigger} from './lessons.mjs'
import {course,actions,heading,mj,quickActions,loaded} from './helm.mjs'
import {glass} from './glass.mjs'
import {SOLO_LAUNCH_MIN} from './law.mjs'
const {round,floor,max,min,sin,cos,hypot}=Math
const say=(el,t)=>{if(el.textContent!==t)el.textContent=t}
const show=(el,on)=>{if(el.hidden===!!on)el.hidden=!on}
const attr=(el,k,v)=>{if(el.getAttribute?.(k)!==String(v))el.setAttribute(k,String(v))}
const press=(e,on)=>attr(e,'aria-pressed',!!on)
const timer=t=>floor(t/60)+':'+String(floor(t%60)).padStart(2,'0')
export function makeHelm({command,doc=globalThis.document,touch=false,sound=()=>{}}){
  const add=(p,type,cls,txt='')=>{
    const n=doc.createElement(type)
    if(cls)n.className=cls
    if(txt)n.textContent=txt
    p.append(n)
    return n
  }
  const root=add(doc.body,'section');root.id='keel';root.hidden=true
  attr(root,'aria-label','Two Homes')
  add(doc.head??doc.body,'style',null,glass)
  const held=new Map(),taps=new Set(),keys=new Map()
  let pad=false,plan='fly',noticeTime=0,receipt=false,task=null,previous=''
  const button=(p,t,act,cls='')=>{
    const b=add(p,'button',cls,t)
    b.type='button'
    b.onclick=e=>{e.stopPropagation();if(act){sound();act();b.blur?.()}}
    return b
  }
  const drawKey=(b,id,override)=>{
    if(!id||held.has(b))return
    const [name,keyboard,stick,code]=actions[id]
    const title=override||name
    const short=pad?stick:keyboard,stamp=id+short+title
    if(keys.get(b)?.stamp===stamp)return
    keys.set(b,{code,stamp})
    b.textContent=''
    add(b,'kbd','',short)
    add(b,'span','',title)
    attr(b,'aria-label',title+' · '+short)
    if(!pad)attr(b,'aria-keyshortcuts',keyboard)
    else b.removeAttribute?.('aria-keyshortcuts')
  }
  function pulse(b){
    const code=keys.get(b)?.code
    if(!code)return
    taps.add(code)
    if(code==='KeyO')command('launch')
    if(code==='KeyZ'||code==='Digit2')command('cargo',code==='KeyZ'?'take':'throw')
  }
  const control=(p,id,cls='')=>{
    const b=button(p,'',null,cls)
    drawKey(b,id)
    const down=e=>{
      if(e.repeat||e.button>0||held.has(b))return
      e.preventDefault();e.stopPropagation()
      if(e.pointerId!==undefined)b.setPointerCapture?.(e.pointerId)
      sound();pulse(b)
      held.set(b,{key:keys.get(b).code,pointer:e.pointerId})
      attr(b,'data-held','yes')
    }
    const up=e=>{
      if(!held.has(b)||e.pointerId!==undefined&&held.get(b).pointer!==e.pointerId)return
      held.delete(b);attr(b,'data-held','no')
    }
    b.onpointerdown=down;b.onpointerup=up;b.onpointercancel=up;b.onlostpointercapture=up
    b.onkeydown=e=>{if(e.code==='Space'||e.code==='Enter')down(e)}
    b.onkeyup=e=>{if(e.code==='Space'||e.code==='Enter')up(e)}
    b.onblur=up
    b.onclick=e=>{e.stopPropagation();if(e.detail===0&&!held.has(b))pulse(b)}
    return b
  }
  function clear(){
    for(const b of held.keys())attr(b,'data-held','no')
    held.clear();taps.clear()
  }
  globalThis.addEventListener?.('blur',clear)
  doc.addEventListener?.('visibilitychange',()=>{if(doc.hidden)clear()})
  for(const ev of ['pointerdown','pointermove','pointerup','mousedown','wheel','touchstart'])root.addEventListener?.(ev,e=>e.stopPropagation())
  const base=add(root,'div','destination'),seal=add(base,'div','planet')
  const name=add(base,'span','kicker'),world=add(base,'div','title'),stats=add(base,'div','dim')
  const middle=add(root,'div','center'),left=add(middle,'b'),time=add(middle,'time'),right=add(middle,'b')
  const memory=add(base,'div','dim')
  const nav=add(root,'div','nav')
  const help=button(nav,'Controls',()=>tools(over.hidden))
  const crew=makeCrew({nav,root,add,button,say,attr,press,show,open(){chart.toggle(false);tools(false);clear()},command})
  const chart=makeChart({base,root,add,button,show,say,attr,press,command,
    open(){tools(false);crew.toggle(false);clear()},close:clear,hail:()=>taps.add('KeyJ')})
  const watch=button(nav,'Watch',()=>command('watch'))
  const leave=button(nav,'City',()=>command('leave'))
  const notice=add(root,'div','notice')
  attr(notice,'role','status')
  const prompt=add(root,'div','helm')
  const line=add(prompt,'div','who'),mission=add(line,'div','title small'),level=add(line,'span','signal')
  const meter=add(prompt,'div','measure'),bar=add(meter,'i'),notch=add(meter,'b')
  attr(meter,'role','meter')
  const tip=add(prompt,'div','tip')
  const spell=add(prompt,'div','signature')
  const welcome=add(prompt,'div','playing')
  const accept=button(welcome,'Join',()=>command('welcome','join'),'main')
  const waitHome=button(welcome,'Stay',()=>command('welcome','stay'))
  const comeHome=button(welcome,'Rejoin home',()=>command('welcome','return'),'main')
  const relight=button(welcome,'Relight',()=>command('welcome','kindle'),'main')
  const controls=add(prompt,'div','playing')
  const primary=control(controls,'gather','main'),second=control(controls,'rise'),third=control(controls,'guard')
  const paths=add(prompt,'div','routes')
  const route=[['fly','Fly solo'],['ship','Ship'],['cradle','Cradle'],['rescue','Rescue']].map(([id,t])=>[id,button(paths,t,()=>setPlan(id))])
  function setPlan(id,send=true){
    plan=id
    for(const [k,b] of route)press(b,k===id)
    noticeTime=0
    if(send)command('route',id)
  }
  const rail=add(root,'div','watchgroup')
  const label=add(add(rail,'div','look'),'span')
  button(rail,'‹ Prev',()=>command('prev'))
  const wide=button(rail,'Both worlds',()=>command('both'))
  button(rail,'Next ›',()=>command('next'))
  const take=button(rail,'Play',()=>command('play'),'main')
  const results=add(root,'div','outcome')
  attr(results,'role','region');attr(results,'aria-label','After the clash')
  const dusk=add(results,'span','kicker'),won=add(results,'div','title'),lineage=add(results,'div','tip')
  const go=add(results,'div','rail'),more=button(go,'Next day',()=>command('nextDay'),'main'),finish=button(go,'Back to city',()=>command('leave'))
  const flags=ports.map(()=>add(root,'div','flag'))
  const deck=add(root,'div','touchbar')
  const shortcuts=['rise','fall','boost','strike'].map(k=>[control(deck,k),k])
  const over=add(root,'div','over')
  const head=add(over,'div','who')
  add(head,'span','kicker','Controls')
  button(head,'Close',()=>tools(false))
  const moves=add(over,'div','tip')
  const panel=add(over,'div','guide')
  const all=Object.keys(actions).map(k=>[control(panel,k),k])
  const status=add(over,'div','dim')
  over.hidden=notice.hidden=results.hidden=true
  function tools(on){
    if(on){crew.toggle(false);chart.toggle(false)}
    clear();show(over,on);press(help,on)
    if(!on){help.blur?.();if(held.size)clear()}
  }
  function message(t,seconds=3,personal=false){
    if(!t||receipt&&noticeTime>0&&!personal)return
    receipt=personal
    say(notice,t);noticeTime=seconds
    show(notice,true)
  }
  const put=(i,project,t,warm=false)=>{
    const flag=flags[i]
    show(flag,!!project)
    if(!project)return
    const {x,y,edge,angle}=project
    say(flag,t)
    attr(flag,'data-edge',edge);attr(flag,'data-warm',warm?'yes':'no')
    flag.style.left=min(86,max(14,x))+'%';flag.style.top=y+'%'
    if(edge&&flag.style?.setProperty){
      flag.style.setProperty('--tail',angle+'rad')
      flag.style.setProperty('--tail-x',cos(angle)*54+'px')
      flag.style.setProperty('--tail-y',sin(angle)*23+'px')
    }
  }
  function paint(dt,{s,c,aspect,inHand,mode,walking=false,available=true,boarding,home=-1,back='City',day=0,saving}){
    const me=s.fighters[s.seat],watching=!me,overNow=!!s.result
    const active=s.fighters[c.followId]
    const who=me??active
    const side=who?.side??c.guard??c.square??home
    const here=who?.zone==='space'?null:s.planets[who?.planet??c.planetIndex]
    const places=s.planets,living=s.stats?.day
    chart.paint(s)
    for(let i=2;i<flags.length;i++)if(!c.overview||i>=places.length)show(flags[i],false)
    if(pad!==!!inHand){pad=!!inHand;for(const [b,k] of all.concat(shortcuts))drawKey(b,k)}
    if((watching?'watch':'pilot')!==previous){
      noticeTime=receipt?0:noticeTime;receipt=false
      previous=watching?'watch':'pilot'
      clear();tools(false)
    }
    const town=minutes(s,side),vote=town&&!town.closed&&town.cards.length
    crew.paint(s,c.followId,home,vote,c.square??c.guard)
    if(noticeTime>0)noticeTime-=dt
    show(notice,noticeTime>0&&!overNow)
    show(base,true);attr(seal,'data-side',side)
    say(name,who?(watching?'Following  ·  ':'You  ·  ')+who.name:'Two Homes'+(day>0?'  ·  Day '+day:''))
    show(memory,saving!==undefined)
    if(saving!==undefined)say(memory,'Day '+day+(living?'  ·  '+living.phase:'')+'   ·   '+(saving||'On this device'))
    say(world,here?here.name:who?'In transit':'The crossing')
    const flow=who?.state==='aboard'?s.ships[who.shipId]:who
    const speed=who?round(hypot(...who.v)*3.6):0
    const coat=who?round(max(0,(who.armour-.34)/.66*100)):0
    const born=side>=0?places[side]:null
    const hp=born?.heartAlive?round(born.heartHp*100):0
    const where=who?.state==='aboard'?'Aboard':who?.state==='down'?'Fallen':who?.state==='carried'?'Carried':!here&&who?floor(100*progress(flow))+'% across':speed+' km/h'
    say(stats,who?where+'   ·   Coat '+coat+'%   ·   '+(here&&here.index!==side?'Crew heart ':'Heart ')+hp+'%':here?'Heart '+round(here.heartHp*100)+'%':(living?'30 pilots  ·  ':'10 per world  ·  ')+Math.round(s.arch.totalM/1000)+' km')
    const alive=[0,0]
    for(const f of s.fighters)if(f.state==='up'||f.state==='aboard')alive[f.side]++
    say(left,'✦ '+alive[0]);say(time,timer(living?s.time%DAY:s.time));say(right,alive[1]+' ✦')
    attr(middle,'aria-label',s.sides[0].name+' '+alive[0]+', '+s.sides[1].name+' '+alive[1])
    show(nav,!overNow)
    show(watch,!watching);show(help,!watching);say(leave,back)
    show(rail,watching&&!overNow&&!crew.up);show(prompt,!watching&&!overNow)
    show(results,overNow);show(deck,!watching&&!overNow&&touch&&over.hidden)
    if(overNow){
      show(over,false);show(flags[0],false);show(flags[1],false)
      say(dusk,'Two Homes  /  '+timer(s.result.time))
      say(won,s.result.winner<0?'A draw at dusk':s.sides[s.result.winner].name+' holds')
      say(lineage,s.result.summary)
      say(more,day?'Next day':'Play again')
      say(finish,'Back to '+back.toLowerCase())
      return
    }
    if(watching){
      const front=forecast(s,side)
      const call=front&&!front.g.done?places[side].name+'  ·  '+front.g.by.length+' raising  ·  '+(front.enough?'Ready for '+round(front.g.emberJ/1e6)+' MJ':Math.ceil((front.g.emberJ-front.stats.catchJ)/1e5)/10+' MJ short')+'  ·  '+Math.ceil(front.seconds)+' s':null
      say(label,(c.square!==undefined||c.invitation?c.subject:null)||call||(c.guard!==undefined?c.subject:null)||(living&&(c.overview||s.time-living.since<6)?living.dispatch:c.subject))
      say(wide,mode==='overview'?'Follow the action':places.length>=5?'All worlds':living?'Three worlds':'Both worlds')
      const offer=boarding&&pending(s,boarding.i)
      say(take,boarding?(offer&&!offer.yes?'Answer as ':'Play as ')+boarding.name:'Join crew')
      show(take,available)
      if(c.square!==undefined&&town){
        const {votes}=decide(town)
        for(let j=0;j<3;j++){
          const w=town.cards[j],fit=w&&(!town.closed||town.choice===w.kind)
          if(!fit||crew.up){put(j,null,'');continue}
          const pos=point(s,side,w.kind);pos[1]+=w.kind==='beacon'?6.8:5.2
          const spot=heading(pos,c,aspect)
          const label=aspect<.88&&!town.closed?['Well','Lantern','Wall'][['well','beacon','wall'].indexOf(w.kind)]+' · '+votes[j]:OFFERS[w.kind].name+'  ·  '+votes[j]
          put(j,spot&&!spot.edge?spot:null,label,w.kind==='well')
        }
        return
      }
      for(let i=0;i<places.length;i++){
        const p=places[i],pt=c.overview?heading(p.at,c,aspect):null
        if(pt)pt.y+=places.length>3?(i===2?-3:i>=3?12:i===0?8:10):15
        put(i,pt,i===2&&p.owner>=0?p.name+'  ·  '+places[p.owner].name:p.name,i===1||i===2&&p.owner===1)
      }
      return
    }
    const q=course(s,me,plan)
    if(walking&&q.label==='Yard')q.tip='Going to the yard. Move or press Stop to take over.'
    task=q.act
    say(mission,q.title)
    const skill=me.hero&&me.state==='up'&&me.zone==='planet'&&!me.launching&&trigger(me.hero)
    const canUse=!!skill&&(!(skill==='strike'||skill==='beam')||!loaded(s,me))
    show(spell,canUse)
    if(canUse){
      const act=actions[skill]
      say(spell,(touch?act[0]:act[pad?2:1])+'   /   '+giftMeter(s,me))
      if(spell.style)spell.style.color=me.hero.tint
    }
    const need=SOLO_LAUNCH_MIN
    const pct=me.charge/me.cap
    say(level,mj(me.charge).toFixed(1)+' MJ')
    const progressing=q.progress!==undefined&&me.zone==='space'
    const ratio=progressing?q.progress:pct
    if(bar.style)bar.style.transform='scaleX('+max(0,min(1,ratio))+')'
    if(notch.style)notch.style.left=100*need/me.cap+'%'
    show(notch,!progressing)
    attr(meter,'aria-label',progressing?'Crossing':'Light')
    attr(meter,'aria-valuemin',0);attr(meter,'aria-valuemax',100);attr(meter,'aria-valuenow',min(100,round(100*ratio)))
    const moveHelp=pad?'Left stick moves.':touch?'Drag left to move.':'WASD moves.'
    const gatherKey=pad?'L2':touch?'Gather':'G'
    const gatherHelp=q.liftHint?'Hold '+gatherKey+' to reach '+(need/1e6)+' MJ · '+q.liftHint:
      moveHelp+' Hold '+gatherKey+' to fill up.'
    say(tip,vote&&me.state==='up'&&me.zone==='planet'&&me.planet===side&&!me.carry.stoneKg&&!me.carry.metalKg?'Open Crew to vote  ·  '+report(s,side):q.bracing?q.tip+'  ·  '+(q.topUp?'Gather to lend more':pad?'Lean with the stick':touch?'Drag to lean':'U + A or D to lean'):q.act==='gather'&&!q.night&&me.charge<need?gatherHelp:q.tip)
    const call=pending(s,me.i),ask=call&&!call.yes,backHome=canReturn(s,me)
    const dark=cold(s,me),canLight=dark&&canKindle(s,me)
    show(welcome,!!ask||backHome||canLight)
    show(relight,canLight)
    show(accept,!!ask);show(waitHome,!!ask);show(comeHome,backHome)
    if(ask){
      const world=s.planets[call.host].name
      say(mission,'A light from '+world)
      say(tip,'Fly with their crew or wait for yours. You’ll stay in '+Math.max(0,Math.ceil(14-s.time+call.at))+' s.')
      say(accept,(pad?'↑ · ':touch?'':'Y · ')+'Join '+world)
      say(waitHome,(pad?'↓ · ':touch?'':'N · ')+'Stay')
    }else if(call){
      say(mission,'Riding to '+s.planets[call.host].name)
      say(tip,'You’ll join their crew when the heart brings you back.')
    }else if(dark){
       say(mission,here.name+' has gone dark')
       say(tip,canLight?'Spend 8 MJ to wake the heart. You keep your crew.':'Hold '+(pad?'L2':touch?'Gather':'G')+' for 16 MJ. Keep 8, give 8.')
       say(relight,(pad?'↓ · ':touch?'':'L · ')+'Relight for 8 MJ')
    }else if(backHome){
       say(mission,'Home on '+here.name)
       say(tip,'Rejoin your birth crew or stay with '+places[side].name+'.')
       say(comeHome,(pad?'↑ · ':touch?'':'Y · ')+'Rejoin '+here.name)
     }
    show(controls,!ask)
    if(call||backHome||dark)show(spell,false)
    const acts=quickActions(s,me,q)
    for(const [i,btn] of [primary,second,third].entries()){
      const id=acts[i]
      if(!held.has(btn))show(btn,!!id)
      if(id)drawKey(btn,id,id==='venture'&&q.pack?(walking?'Stop':q.pack):id==='raise'&&q.bracing?'Brace':id==='launch'?q.launch:id==='fetch'?(q.hail?'Call lantern':me.carryingBody>=0?'Release':q.label==='Yard'?(walking?'Stop':q.d<=11?'Deliver':'To yard'):q.title.startsWith('Mine')?'Mine':'Carry'):null)
    }
    show(paths,me.zone==='planet'&&me.state==='up'&&!me.launching&&me.planet===s.sides[me.side].homePlanet&&places[me.planet].heartAlive)
    put(0,!dark&&!backHome&&heading(q.at,c,aspect),q.label+'  ·  '+round(q.d)+' m')
    put(1,null,'')
    if(!over.hidden){
      say(moves,pad?'Left stick moves. Right stick looks. Hold → to watch.':touch?'Drag on the left to move. Drag on the right to look. Hold a button to use it.':'WASD moves. Q and E turn. Drag to look. Press , to watch.')
      say(status,'Born on '+s.sides[homeSide(me.i)].name+'  ·  '+(homeSide(me.i)!==side?'Serving '+s.sides[side].name+'  ·  ':'')+s.sides[side].roster[me.slot].job+' crew. A solo crossing costs light. A ship seats six. Bring fallen friends to a heart or a cradle, then give light.')
    }
  }
  return {
    paint,message,clear,
    get task(){return task},
    get plan(){return plan},
    get expanded(){return !over.hidden||crew.up||chart.up},
    get chartOpen(){return chart.up},
    chart(){chart.toggle()},
    toggle(){if(chart.up)chart.toggle(false);else if(crew.up)crew.toggle(false);else tools(over.hidden)},
    on(on,next='fly'){
      root.hidden=!on
      previous='';clear();tools(false);crew.toggle(false);chart.toggle(false)
      if(on)setPlan(next,false)
    },
    pressed(code){
      if(taps.has(code))return true
      for(const h of held.values())if(h.key===code)return true
      return false
    },
    consume(){taps.clear()}
  }
}
