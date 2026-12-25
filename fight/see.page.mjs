// The row that teaches, and the view that sees. It reads the fight and the controllers and draws beside them.
//
// Rule: it only shows. Nothing here writes to the fight, and the fight never asks whether it is on: same presses, same fight, bit for bit.
// Rule: the pictures of buttons and the names of moves come from padmap.mjs. No button is written here as the button of a move.
// Rule: whoever is looked at, it is with their own layout and their own three powers (padroom.mjs, player).
// Rule: words go to the page as text. The only markup ever set is the button picture padview draws.
import {MOVES,move,buttonsOf,label,brand,plain,AT} from './padmap.mjs'
import {glyph} from './padview.mjs'
import {makePad} from './pad.mjs'
import {row,moment,movesAt,wordFor,used,failed,passed,fresh,lockOf,lockWords,nextLine,MODES,URGENT} from './see.learn.mjs'
import {press,observe} from './see.watch.mjs'
import {arrivals} from './arrival.mjs'
import {note,moment as toKeep,faultAt} from './see.keep.mjs'
const {min,max,hypot,round}=Math,doc=()=>globalThis.document // asked for each time: the page may not be there yet when this file is read
const real=()=>!!doc()?.body?.append,$=id=>doc().getElementById(id)
const read=(k,d)=>{try{return localStorage.getItem(k)??d}catch{return d}},write=(k,v)=>{try{localStorage.setItem(k,v)}catch{/* a private window keeps nothing, and the game goes on */}}
const MODE='chimera.hints',SEE='chimera.see',LAYERS='chimera.see.layers',LEARNT='chimera.learnt'
const STEADY=.35,LASTED=1.5,LIT=1.4,SHOWN=4 // s a moment holds before the row follows it; s it has to last to count as gone by; s a button stays lit; presses listed
const NOT_WORTH=['wish','before','after']
const CSS=`
/* While the see-through chat is open it stands where the column of buttons is. They wait until it closes; the pause page has them all. */
body.glass:not(.alone) #util>:not(:first-child){visibility:hidden}
body.seerow .reins-row{display:none}
body.seerow #padbar,body.seerow #padbars,body.seerow .padbar,body.seerow #hints2{display:none!important}
.seebar{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:6px 10px;grid-column:1/-1;min-height:30px;pointer-events:none;color:var(--ink,#f7efe6);font:15px/26px system-ui,sans-serif;text-shadow:0 1px 4px #000d,0 0 10px #000a}
.outside .seebar{display:none}.seebar>div{display:grid;justify-items:center;border-radius:12px;padding:3px 10px 3px 6px;transition:background .18s,color .18s}
.seebar>div>span{display:inline-flex;align-items:center;gap:7px}.seebar .pk{text-shadow:none}
.seebar>div.lit{background:#ffd9a0;color:#1b1417;text-shadow:none}.seebar>div.lit .pk{background:#1b1417;color:#f7efe6}
.seebar>div.now{background:#1b1417d9;box-shadow:inset 0 0 0 2px #ffd9a0}
.seebar>div.no{background:#1b1417d9;box-shadow:inset 0 0 0 1.5px #ff9a7a}.seebar small{font-size:12.5px;line-height:16px;color:#ffb59a;max-width:26ch;text-align:center}
.seebar>p{flex-basis:100%;margin:0;text-align:center;font-size:13px;line-height:18px;opacity:.82}
.seehands{position:absolute;z-index:4;pointer-events:none;display:none;width:max-content;max-width:min(250px,44%);padding:0 9px 0 0;border-right:1px solid #ffe2b0cc;text-align:right;color:#fff3df;font:12.5px/18px ui-monospace,Menlo,monospace;text-shadow:0 1px 3px #000,0 0 8px #000}
.seehands i{position:absolute;left:100%;top:50%;height:1px;background:#ffe2b0aa;font-style:normal}.seehands div{white-space:nowrap}.seehands div.no{color:#ffb59a;white-space:normal}.seehands .pk{min-width:18px;height:18px;font-size:10px}
#seemachine{position:fixed;z-index:6;right:8px;bottom:84px;width:194px;display:none;color:#fff3df;font:11.5px/16px ui-monospace,Menlo,monospace;text-shadow:0 1px 3px #000,0 0 8px #000;overflow-wrap:anywhere;pointer-events:none}
#seemachine div{margin:0 0 5px}#seemachine b{display:block;font-weight:400;opacity:.6}#seemachine button{pointer-events:auto;border:1px solid #ffe2b0cc;border-radius:14px;background:#120d18b8;color:inherit;font:inherit;padding:7px 11px;cursor:pointer}
body.seeall #sky,body.seeall #sky2{filter:saturate(.4) brightness(.93)}
.outside .seehands,.outside #seemachine{display:none!important}
@media(max-width:620px){#seemachine{width:132px;bottom:auto;top:96px;font-size:10px;line-height:13px}.seehands{font-size:10.5px;line-height:15px}.seebar{font-size:13px;gap:4px 6px}}`
export function makeSee(game){
  let mode=MODES.includes(read(MODE,''))?read(MODE,''):'learning',see=read(SEE,'0')==='1'
  const layers={hands:true,machine:true};try{Object.assign(layers,JSON.parse(read(LAYERS,'{}')))}catch{/* nothing kept */}
  const players=new Map(),mem={};let styled=false,ring=[],sampled=-9,machine=null,asked=-9,about={},cards=[],fault='',kept='',keptAt=-9,clock=0,cost=0,work=0,gap=16.7,was=0
  try{const k=JSON.parse(read(LEARNT,'{}'));for(const n of [1,2])mem[n]=fresh(k[n],Date.now())}catch{mem[1]={};mem[2]={}}
  const save=()=>write(LEARNT,JSON.stringify(mem))
  const el=(tag,o={})=>Object.assign(doc().createElement(tag),o)
  function style(){if(styled||!doc()?.head?.append)return;styled=true;doc().head.append(el('style',{textContent:CSS}))}
  const person=n=>{let p=players.get(n);if(!p)players.set(n,p={n,body:-1,pad:-1,kind:'play',mem:{},reader:null,waiting:[],at:new Map(),said:{words:'',t:-9},events:[],asked:null,down:[],axes:[0,0,0,0],facts:null,moment:'none',since:0,next:'none',nextAt:0,did:new Set(),active:-99,lit:new Map(),log:[],sentAt:-9,bar:null,hands:null,drawn:'',listed:'',screen:null});return p}
  // ---- who holds a controller, and which body is theirs
  function who(){
    const out=[{n:1,body:game.me(),pad:game.own()}],two=game.two()
    if(two?.on&&two.body>=0){const seat=game.desk.seats()[two.body]?.seat,pad=[0,1,2,3].find(k=>game.desk.seatOf('pad '+k)!==null&&game.desk.seatOf('pad '+k)===seat);out.push({n:2,body:two.body,pad:pad??-1})}
    return out
  }
  function hands(p,all,dt){
    const g=all[p.pad];p.down=[];p.axes=[0,0,0,0];if(!g?.connected)return []
    p.kind=brand(g.id);const got=plain(g,p.mem);p.down=got.b.flatMap((v,i)=>v?[i]:[]);p.axes=got.axes
    if(p.down.length)p.active=game.time()
    const theirs=p.n===2?game.room()?.player?.(p.n):game.input()
    if(theirs){const a=theirs.asked,seen=a===p.asked;p.asked=a;return seen?[]:a??[]} // a list of presses is taken once, however many steps the picture takes
    if(p.n===1)return []
    p.reader??=makePad();return p.reader.read(all.map((q,i)=>i===p.pad?q:null),true,dt).asked??[]
  }
  // ---- how you stand
  const rivalOf=(s,f)=>{const t=s.f[f.target];return t&&t.side!==f.side?t:s.f.find(o=>o.side!==f.side&&!o.out)??f}
  function facts(p,s){
    const f=s.f[p.body],o=rivalOf(s,f),far=hypot(...o.x.map((v,i)=>v-f.x[i]))
    const three=game.room()?.player?.(p.n)?.powers??[],place=id=>three.includes(id)?three.indexOf(id):three.length // the three powers they have there now come first, as their buttons stand
    const second=MOVES.filter(m=>{if(!m||m.soon||NOT_WORTH.includes(m.id)&&!three.includes(m.id))return false;const b=buttonsOf(m.id);return b.length===2&&p.down.includes(b[0])}).map(m=>m.id).sort((a,b)=>place(a)-place(b))
    const c=s.climb,climb=c&&game.needs?{atoms:c.atoms[p.body]??0,wings:!!c.wings[p.body],needs:game.needs,fighting:c.mood==='fight'}:null
    return {out:game.trip()||!!f.out,down:f.down>0?f.down:0,held:(f.heldBy??[]).some(i=>s.f[i]?.hold?.to===f.i&&s.f[i].side!==f.side),
      holding:f.hold?.to>=0?'body':f.hold?.piece?'thing':null,seam:!!f.seam,drawing:!!f.draw,sent:game.time()-p.sentAt<.9&&!o.out,
      threat:o!==f&&(o.act?.kind==='strike'&&far<24||!!o.draw),second:second.length>1?second:[],loose:!!game.arms()?.wants?.(f),charge:f.charge,low:game.price('beam'),far,reach:18,climb,...arrivals(s,f)}
  }
  const known=q=>id=>!!move(id)&&!lockOf(q.climb,id)
  const snap=(f,s)=>({beams:(s?.beams??[]).filter(b=>b.by===f.i).length,x:[...f.x],v:[...f.v],charge:f.charge,down:f.down,guard:f.guard,act:f.act,draw:f.draw,hold:f.hold,step:f.step,onFoot:f.onFoot})
  // A moment that lasted and went by without a move you have learnt counts against that move, but only while your hands are on it.
  function follow(p,q){
    const t=game.time(),at=moment(q)
    if(at!==p.next){p.next=at;p.nextAt=t}
    if(at===p.moment){p.facts=q;return}
    if(!URGENT.includes(at)&&t-p.nextAt<STEADY&&p.moment!=='none'&&at!=='none'&&at!=='second')return
    if(p.facts&&t-p.since>=LASTED&&t-p.active<10){const left=movesAt(p.facts).filter(id=>!p.did.has(id));const next=passed(mem[p.n],left);if(next!==mem[p.n]){mem[p.n]=next;save()}}
    p.moment=at;p.since=t;p.facts=q;p.did=new Set()
  }
  function judge(p,s,q,ids){
    const f=s.f[p.body],t=game.time(),words=t-p.said.t<1?p.said.words:''
    for(const id of ids){if(!move(id))continue;p.waiting=press(p.waiting,{move:id,t,buttons:buttonsOf(id),f:snap(f,s),words});p.at.set(id,movesAt(q));p.active=t;p.lit.set(id,{t,why:''})}
    const got=observe(p.waiting,{t,f:snap(f,s),events:p.events,words,locked:id=>lockWords(q.climb,id)});p.waiting=got.waiting;p.events=[]
    for(const d of got.done){
      const fits=p.at.get(d.move)?.includes(d.move)
      if(d.came&&fits){mem[p.n]=used(mem[p.n],d.move,Date.now());p.did.add(d.move);save()}
      else if(!d.came&&!['round','locked','down'].includes(d.code)){mem[p.n]=failed(mem[p.n],d.move,Date.now());save()}
      p.lit.set(d.move,{t,why:d.why});p.log=[...p.log,{...d,at:t}].slice(-SHOWN)
      ring=note(ring,{t,kind:'press',p:p.n,move:d.move,buttons:d.buttons,stick:p.axes,ms:d.ms,came:d.came,code:d.code})
    }
  }
  function sample(s){
    const t=game.time();if(t-sampled<.5&&t>=sampled)return;sampled=t
    ring=note(ring,{t,kind:'state',tick:s.tick,round:s.round,phase:s.phase,f:s.f.map(f=>({x:f.x,v:f.v,charge:f.charge,down:f.down,guard:f.guard,hold:f.hold?.to,act:f.act?.kind}))})
  }
  // ---- the row
  const pics=(buttons,kind)=>buttons.map(b=>glyph(b,kind)).join('')
  const keysFor=(id,p)=>{const b=buttonsOf(id);return b.length===2&&p.down.includes(b[0])?b.slice(1):b}
  const locked=p=>{try{return !!(game.room?.()?.player?.(p.n)?.locked??(p.n===1&&game.room?.()?.locked))}catch{return false}}
  const name=(p,id)=>id==='lock'?locked(p)?'Let go':'Lock on':wordFor(p.moment,id,move(id)?.name??id)
  function chips(p){
    const q=p.facts;if(!q||mode==='off')return {list:[],line:''}
    const now=URGENT.includes(p.moment),t=game.time(),lit=id=>{const l=p.lit.get(id);return l&&t-l.t<LIT&&!(now&&l.why&&l.t<p.since)?l:null} // what an older press missed is no news now
    const ids=row(mem[p.n],mode,{...q,out:q.out},known(q))
    const more=[...p.lit.keys()].filter(id=>lit(id)&&!ids.includes(id)).slice(-2)
    const list=[...ids,...more].map(id=>{const l=lit(id);return {id,keys:keysFor(id,p),word:name(p,id),lit:!!l&&!l.why,why:l?.why??'',now:now&&ids.includes(id)}})
    return {list,line:nextLine(q.climb)}
  }
  function bar(p){
    const home=p.n===2?$('low2'):$('low');if(!home)return
    if(!p.bar){style();p.bar=el('div',{className:'seebar'});p.bar.setAttribute('aria-hidden','true')}
    if(p.bar.parentNode!==home){home.append(p.bar);p.drawn=''}
    const {list,line}=chips(p),sig=JSON.stringify([list,line,p.kind]);if(sig===p.drawn)return;p.drawn=sig
    const made=list.map(c=>{const d=el('div',{className:c.why?'no':c.lit?'lit':c.now?'now':''}),top=el('span'),pic=el('span',{innerHTML:pics(c.keys,p.kind)}),word=el('span',{textContent:c.word});d.dataset.move=c.id;top.append(pic,word);d.append(top);if(c.why)d.append(el('small',{textContent:c.why}));return d})
    if(line)made.push(el('p',{textContent:line}))
    p.bar.replaceChildren(...made)
  }
  // ---- layer 1: the hands, beside the body they belong to
  function beside(p){
    const home=p.n===2?$('stage2'):$('stage'),want=see&&layers.hands
    if(!want||!home){if(p.hands)p.hands.style.display='none';return}
    if(!p.hands){style();p.hands=el('div',{className:'seehands'});p.hands.setAttribute('aria-hidden','true')}
    if(p.hands.parentNode!==home){home.append(p.hands);p.listed=''}
    const W=home.clientWidth,H=home.clientHeight,at=p.n===1?game.head(p.body):p.screen,x=max(min(250,W*.44)+6,min(W-60,(at?.x??W*.35)-46)) /* its whole width stays on the glass */,y=max(90,min(H-170,(at?.y??H*.45)+H*.09)),e=p.hands.style
    e.display='block';e.transform=`translate(${round(x)}px,${round(y)}px) translate(-100%,-50%)`
    const t=game.time(),log=p.log.filter(d=>t-d.at<6),sig=JSON.stringify([p.down,log.map(d=>[d.move,d.at]),p.kind,round(x/8),!!at]);if(sig===p.listed)return;p.listed=sig
    const line=el('i');line.style.width=`${round(max(0,min(60,(at?.x??x)-x-12)))}px`
    const held=el('div',{innerHTML:p.down.length?pics(p.down,p.kind):'–'})
    p.hands.replaceChildren(line,held,...log.slice().reverse().map(d=>el('div',{className:d.came?'':'no',textContent:d.came?`${move(d.move).name} · ${d.ms} ms`:`${move(d.move).name} · no: ${d.why}`})))
  }
  // ---- layer 5: the machine, in one narrow column
  const here=globalThis.location?.pathname?.match(/^\/b\/([^/]+)\//)?.[1]??''
  async function ask(){
    try{about=await (await fetch('/__live',{cache:'no-store'})).json();cards=(await (await fetch('/__cards',{cache:'no-store'})).json()).cards.slice(-3).reverse()}catch{/* only what the page knows itself */}
  }
  const thrown=new Map()
  function column(s){
    const want=see&&layers.machine&&game.inside()
    if(!want){if(machine)machine.box.style.display='none';return}
    if(!machine){
      if(!real())return;style()
      const box=el('div',{id:'seemachine'}),lines=el('section'),button=el('button',{type:'button',textContent:'Keep this moment',onclick:keep});box.append(lines,button);doc().body.append(box);machine={box,lines,button,at:-9,sig:''}
    }
    machine.box.style.display='block'
    for(const c of s.cards?.casts??[])if(c.card?.id){const set=thrown.get(c.card.id)??new Set();set.add(c.n);thrown.set(c.card.id,set)}
    if(clock-machine.at<.5)return;machine.at=clock
    if(clock-asked>2&&here&&globalThis.fetch){asked=clock;ask()}
    const card=c=>`${c.id}: ${s.cards?thrown.has(c.id)?`thrown ${thrown.get(c.id).size}`:'ready, not thrown':'not in this version'}`
    const parts=[['frames',`${round(1000/max(1,gap))} a second · ${gap.toFixed(1)} ms each`],['our work a frame',`${work.toFixed(1)} ms · this view ${cost.toFixed(2)} ms`],['version',here||'this copy'],['note',about.note??'–'],['newest power cards',cards.length?cards.map(card).join(' · '):'none'],['last fault',fault||'none'],['kept',clock-keptAt<8?kept:'–']]
    const sig=JSON.stringify(parts);if(sig===machine.sig)return;machine.sig=sig
    machine.lines.replaceChildren(...parts.map(([head,text])=>{const d=el('div'),b=el('b',{textContent:head});d.append(b,el('span',{textContent:text}));return d}))
  }
  async function keep(){
    const m=toKeep(ring,{t:game.time(),build:here,here:game.here(),players:players.size,fault});keptAt=clock;kept='keeping…'
    try{const r=await fetch('/__keep',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({build:here,kind:'fault',moment:m})});kept=r.ok?`yes, ${m.items.length} lines`:'no: this copy keeps nothing'}catch{kept='no: this copy keeps nothing'}
    keptAt=clock;return m
  }
  if(real()&&globalThis.addEventListener){
    const broke=e=>{fault=faultAt(e?.error?.stack||e?.reason?.stack||e?.message||'')};addEventListener('error',broke);addEventListener('unhandledrejection',broke)
  }
  function body(){return doc()?.body?.classList??null}
  const flip={
    hints(){mode=MODES[(MODES.indexOf(mode)+1)%MODES.length];write(MODE,mode);for(const p of players.values())p.drawn=''},
    see(){see=!see;write(SEE,see?'1':'0');if(see)style();body()?.toggle('seeall',see)},
    layer(k){layers[k]=!layers[k];write(LAYERS,JSON.stringify(layers))}
  }
  if(real())style()
  if(see&&real())body()?.toggle('seeall',true)
  return {
    // After each step of the page, before the next press is read.
    tick(dt){
      const t0=globalThis.performance?.now?.()??0;clock+=dt
      const room=game.room(),on=!!room?.using&&!room.checking&&game.inside()
      body()?.toggle('seerow',on)
      if(!on){for(const p of players.values()){p.bar?.remove();p.drawn='';if(p.hands)p.hands.style.display='none';p.events=[];p.waiting=[]}if(game.inside()&&see)column(game.law());else if(machine)machine.box.style.display='none';return}
      const s=game.law();let all=[];try{all=[...(navigator.getGamepads?.()??[])]}catch{/* a page inside another page may not be allowed to ask */}
      const now=who();for(const [n,p] of players)if(!now.some(w=>w.n===n)){p.bar?.remove();p.hands?.remove();players.delete(n)}
      for(const w of now){
        const joining=!players.has(w.n),p=person(w.n);p.body=w.body;p.pad=w.pad;if(!s.f[p.body])continue
        const pressed=hands(p,all,dt),ids=joining?[]:pressed /* the press that picks the controller up is not a move */,mine=p.n===2||game.mine()
        if(!mine){p.bar?.remove();p.drawn='';if(p.hands)p.hands.style.display='none';p.events=[];continue}
        const look=()=>{const q=facts(p,s);follow(p,q);judge(p,s,q,ids);bar(p);beside(p)},theirs=room.player?.(p.n);if(theirs?.as)theirs.as(look);else look()
      }
      sample(s);column(s)
      cost+=((globalThis.performance?.now?.()??0)-t0-cost)*.05
    },
    // Once a picture: how long our work took, and how far apart the pictures are.
    timed(t0){const now=globalThis.performance?.now?.()??0;if(was)gap+=(min(250,now-was)-gap)*.05;was=now;work+=(now-t0-work)*.05},
    // What the law says happened: only what somebody with a controller did.
    hear(events){for(const e of events)for(const p of players.values()){if(e.by!==p.body)continue;if(p.events.length<32)p.events.push(e);if(e.type==='launch'||e.type==='hit'&&e.shape==='up')p.sentAt=game.time()}},
    // What the game has just said on the screen, so a dead press can say why.
    said(words){const p=players.get(1);if(p)p.said={words:String(words).slice(0,160),t:game.time()}},
    // Where the second player's body is in their own picture.
    second(project){const p=players.get(2);if(!p||!see)return;const f=game.law().f[p.body],home=$('stage2');if(!f||!home)return;const q=project([f.x[0],f.x[1]+1.5,f.x[2]]);p.screen=q.w<.5?null:{x:(.5+.5*q.x)*home.clientWidth,y:(.5-.5*q.y)*home.clientHeight}},
    // Rows for the Options menu (padroom.mjs shows a word where `on` gives one).
    options(){
      const row=(id,name,on,f)=>({id,name,on,flip:f}),list=[row('hints','Hints',()=>mode[0].toUpperCase()+mode.slice(1),flip.hints),row('see','See everything',()=>see,flip.see)]
      if(see)list.push(row('seehands','See: hands',()=>layers.hands,()=>flip.layer('hands')),row('seemachine','See: the machine',()=>layers.machine,()=>flip.layer('machine')),row('seekeep','Keep this moment',()=>clock-keptAt<8?kept:'Ten seconds',keep))
      return list
    },
    keep,get mode(){return mode},get see(){return see},get layers(){return {...layers}},get learnt(){return mem},get ring(){return ring},get players(){return [...players.values()].map(p=>({n:p.n,body:p.body,moment:p.moment,chips:chips(p),log:p.log}))}
  }
}
