// The announcer's head: out of everything that happened, the one thing worth saying now, in words that fit it.
//
// It stands on the voice above the fight that was there before (fight/caller.mjs and crier.mjs): the same weights, the same three rules of
// how late, how soon again and how much bigger something has to be to talk over himself, and the same eye for backing off and filling up.
//
// Rule: he only says what happened. Every sentence comes from an event of the fight or from what the two bodies are doing, and carries its proof (`from`, `born`).
// Rule: one mouth. A fighter shouting their own move and the announcer never speak together, and what could not be said within LATE is never said.
// Rule: your own fighter comes first. Press for a big move, and its name is shouted at once, right through a small sentence of the announcer.
// Rule: never the same sentence twice in a row, and not again for a good while if there is another way to say it.
// Rule: many things at once, short sentences. When it goes quiet he takes his time, and sometimes he asks.
// Rule: the clock is the fight's own step and there are no dice. The same fight is told in the same sentences, on a slow computer and on a fast one.
// Mass: none. It reads the fight and never touches it.
import {WORDS,NUMBERS,AFTERS,parse,fill} from './words.mjs'
import {makeEar} from './moves.mjs'
const {max,min,hypot,imul,round}=Math
export const TICK=1/120          // s: one step of the fight
export const QUIET=3.4           // s without a word before he fills the silence himself
export const REST=w=>w>=5?.35:w>=3?1:2 // s of rest before something of this weight may follow. The small things leave room for the music
export const SAME=30,SOON=5      // s before the very same words may come back, and before the same kind of thing may
export const MOST=.45,LOOKS=20   // the share of the last twenty seconds he may have been talking. Above it only the big things are said, because the music and the hits are the game too
export const SHOUT=Object.freeze({weight:6,late:.2,again:14,mine:5,gap:1.4,under:6}) // a shout that comes after the move is silly. again: s before somebody shouts the same one, and until then he may say it, mine: the same for whoever is being played, gap: before they shout anything, under: they may cut into a sentence that weighs less than this
const RUSH=3,WITHIN=2.5          // so many things in so many seconds and he keeps it short
const FAR=150,NEAR=9,HIGH=230,STILL=24,HARD=.05,WALL=140,WATER=60,CLOSE=5,BIGFALL=60 // m, m, m, m/s, share of a whole body in one hit, m/s, m/s, m a miss may be off by, and blocks in a wall that falls
const AFTER=2.4                  // s: how long "right after" is true
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),good=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)
// How long a line takes to say. Measured on the voice of one computer: a quarter of a second, and 55 thousandths a letter.
export const seconds=(say,rate=1)=>.25+String(say).length*.055/rate
const LINES=new Map(WORDS.map(w=>[w.id,Object.freeze({...w,say:Object.freeze(w.say.map(parse))})]))
export const lineOf=id=>LINES.get(id)??null
const PLAINLY=new Set(['down','wall','thud','low','lost','free','loose']) // of course they were hit just before. That is no news
const mix=(...n)=>{let h=2166136261;for(const v of n){h=imul(h^v,16777619);h^=h>>>13;h=imul(h,1540483477)}return (h^h>>>15)>>>0}
const letters=t=>[...t].reduce((n,c)=>imul(n,31)+c.charCodeAt(0)|0,7)

// What an event of the fight is to him, or null. {id, who did it, to whom}. The old voice's own reading (`worth`) is asked last.
export function reads(e,s,{worth=()=>null,was=()=>null}={}){
  const duel=s?.f?.length===2,by=Number.isInteger(e?.by)?e.by:-1,other=e?.to>=0&&e.to!==by?e.to:duel&&by>=0?1-by:-1,at=(id,who=by,to=other)=>({id,who,to})
  switch(e?.type){
    case'ready':return duel?at('start',0,1):at('start',-1,-1)
    case'win':return at('end',by,-1)
    case'seam-open':return at('clash')
    case'grab':return e.to>=0?s?.f?.[e.to]?.side===s?.f?.[by]?.side?null:at('grab'):null
    case'tear':case'lift':return at('piece',by,-1)
    case'fling':return e.to>=0?at('throw'):null
    case'throw':return null // the pieces of a throw, one by one. The throw itself has a name
    case'dive':return at('dive')
    case'crash':{const v=s?.f?.[by]?.v,w=was(by);if(!(e.speed>=WALL)||!good(v)||!good(w))return null // the ground says crash too. Which way they were stopped tells a wall from a floor
      const d=sub(v,w).map(Math.abs);return d[1]>max(d[0],d[2])?w[1]<0?at('thud',by,-1):null:at('wall',by,-1)}
    case'slam':return e.to>=0&&e.to!==by&&e.blocks>8?at('smash',by,e.to):null // eight is the mark of a dive, which has its own line
    case'sunder':return at('open')
    case'spring':return other>=0?at('echo',other,by):null // it names who swung. Who guarded sent it back
    case'burn':return e.chips>0&&other>=0?at('burn'):null
    case'clash':return duel?at('cross',0,1):at('cross')
    case'saber-out':return e.why==='let'||!(e.to>=0)?null:at('lost',e.to,by===e.to?-1:by)
    case'saber-back':return at('caught',by,-1)
    case'tag':return at('tag');case'join':return at('fused',by,e.with>=0?e.with:other)
    case'knockout':case'floored':return e.to>=0?at('down',e.to,-1):null
    case'wake':return at('up',by,-1)
    case'blast':return e.hits?.length?at('blast',by,-1):null
    case'breakout':return at('loose');case'dodged':return at('dodged')
    case'slip':return e.to>=0&&['torn','stretched','tired'].includes(e.why)&&s?.f?.[e.to]?.side!==s?.f?.[by]?.side?at('free'):null
    case'splash':return by>=0&&e.speed>=WATER?at('water',by,-1):null
    case'topple':return e.blocks>=BIGFALL?at('fall',-1,-1):null
    case'miss':{const f=s?.f?.[by],o=s?.f?.[other];return f&&o&&good(f.x)&&good(o.x)&&len(sub(o.x,f.x))<=CLOSE?at('close'):null}
    default:{const id=worth(e,s);return id&&LINES.has(id)?at(id):null}
  }
}

// moves: the list of names. names(i): what somebody is called. game: worth, watch, still and left, from the voice that was there before.
export function makeTeller({moves,names=i=>`Number ${i+1}`,seed=1,game={},shouts=true,fills=true,own=()=>-1,full:whole=0}={}){
  const {worth,watch=null,still=()=>[],left=null,LOW=.2}=game,ear=makeEar(moves)
  let t=0,tick=null,count=0,mouth=null,until=0,free=-99,waiting=[],out=[],busy=[],said={},told={},lastSay='',spoken=[],vel=[],eyes=still(),pairKey='',P=[],full=[],low=new Set,idle=0,lastWord=0,wasFight=false,quietAt=0,big=null,shouted={},shoutBy={},fell=-99
  const person=()=>({hits:0,hitAt:-99,hurt:-99,move:null,moveAt:-99,before:'',after:{},was:1,down:false,wet:false}),of=i=>P[i]??=person()
  const clear=()=>{t=0;tick=null;mouth=null;until=0;free=-99;waiting=[];busy=[];eyes=still();pairKey='';P=[];low=new Set;idle=0;lastWord=0;wasFight=false;quietAt=0;big=null;shouted={};shoutBy={};fell=-99;said={};told={};spoken=[];vel=[];full=[];lastSay='';count=0;ear.clear()}
  const tell=(id,who=-1,to=-1,more={})=>{if(LINES.has(id))waiting.push({id,who,to,born:t,weight:LINES.get(id).weight,...more})}
  const share=(f,i)=>{if(left){const n=f?.armour?.cells?.length?f.armour.cells.reduce((k,c)=>k+(c>0),0):0;full[i]=whole||max(full[i]??0,n);return full[i]>0?left(f,full[i]):1}return 1}
  // Everything that is true of a thing at the moment it is said, as words for the sentences.
  function factsOf(q,s){
    const a=s.f[q.who],b=s.f[q.to],F={};if(a)F.A=names(q.who);if(b)F.B=names(q.to);if(s.f.length===2)F.duel=true;if(Number.isInteger(s.round))F.round=String(s.round)
    if(q.n)F.n=NUMBERS[q.n]??null;if(q.move)F.move=q.move.name
    if(a){const p=of(q.who),just=Object.entries(p.after).filter(([k,at])=>t-at<=AFTER&&at<q.born-.05&&k!==q.not).sort((x,y)=>y[1]-x[1])[0];if(just&&!(s.aloft&&/^(up|dry)$/.test(just[0])))F.after=AFTERS[just[0]] // no floor and no water between two worlds
      if(good(a.x)){if(a.sea?.wet>.5)F.where='in the water';else if(!s.aloft&&a.x[1]>HIGH)F.where='high above the city'}
      if(q.move&&q.again)F.again=true
      if(b&&good(a.x)&&good(b.x)){const l=len(sub(b.x,a.x));if(l<NEAR)F.near=true;if(l>FAR)F.far=true;if(of(q.to).hitAt>t-1.6&&of(q.to).hitAt<q.born-.05)F.answer=true}
      const foe=b??(s.f.length===2?s.f[1-q.who]:null);if(foe){const d=p.was-of(foe.i).was;if(d>.12)F.ahead=true;else if(d<-.12)F.behind=true;else if(Math.abs(d)<.05)F.even=true}}
    return F
  }
  // The words for it. The clock of the fight and how much he has said already pick among the sentences that are true.
  function word(q,s){
    const F=factsOf(q,s),hot=busy.filter(at=>t-at<=WITHIN).length>=RUSH,can=lineOf(q.id).say.filter(v=>v.needs.every(k=>F[k])).map(v=>({...v,text:fill(v.say,F)})).filter(v=>v.text!==lastSay)
    if(!can.length)return null
    const fresh=can.filter(v=>t-(told[v.text]??-99)>=SAME),a=fresh.length?fresh:can,b=hot?a.filter(v=>!v.long):a.filter(v=>v.long||v.needs.length>1),c=b.length&&(hot||mix(seed,s.tick,count,3)%3)?b:a // in a hurry only short ones, else two times out of three one that knows more
    const v=c[mix(seed,s.tick,count,letters(q.id))%c.length];return {text:v.text,facts:F,asks:v.asks}
  }
  function speak(line){
    mouth=line;until=t+line.secs;free=until;said={...said,[line.id]:t};told={...told,[line.say]:t};lastSay=line.say;lastWord=until;count++;spoken=[...spoken.filter(q=>q.to>t-LOOKS),{from:t,to:until}];out.push(Object.freeze({...line,n:count,at:t,tick}))
  }
  function choose(s){
    waiting=waiting.filter(q=>t-q.born<=(q.kind==='shout'?SHOUT.late:LATE)+1e-9&&(q.kind==='shout'||t-(said[q.id]??-99)>=(q.weight>=5?SOON:AGAIN)));if(!waiting.length)return
    const open=t>=until,much=spoken.reduce((n,q)=>n+max(0,min(t,q.to)-max(q.from,t-LOOKS)),0)/LOOKS>=MOST,may=q=>much&&q.weight<6?false:open?q.kind==='shout'||t>=free+REST(q.weight):q.weight>=(mouth?.weight??0)+OVER||q.kind==='shout'&&q.who===own()&&mouth?.kind==='call'&&mouth.weight<SHOUT.under
    for(const q of waiting.filter(may).sort((a,b)=>b.weight-a.weight||b.born-a.born)){
      const over=!open
      if(q.kind==='shout'){const say=q.move.name+'!';if(say===lastSay)continue;waiting=waiting.filter(o=>o!==q&&!(o.id==='use'&&o.who===q.who&&o.move===q.move));shouted[q.who+q.move.id]=t;shoutBy[q.who]=t;speak({kind:'shout',id:'shout',who:q.who,to:q.to,say,weight:q.weight,secs:seconds(say,1.05),born:q.born,from:q.move.id,over,facts:{move:q.move.name}});return}
      const w=word(q,s);if(!w)continue;waiting=[];speak({kind:'call',id:q.id,who:q.who,to:q.to,say:w.text,weight:q.weight,secs:seconds(w.text,1.12),born:q.born,from:q.from??q.id,over,facts:w.facts});return
    }
  }
  // Nothing has happened for a while: what does it look like?
  function fillIn(s){
    const [a,b]=s.f;if(s.f.length!==2||!good(a?.x)||!good(b?.x)||a.out||b.out||!good(a.v)||!good(b.v))return
    const far=len(sub(b.x,a.x)),slow=len(a.v)<STILL&&len(b.v)<STILL,idle_=!a.act&&!b.act,d=of(0).was-of(1).was,first=mix(seed,s.tick,count,11)%2,can=[]
    if(slow&&idle_&&idle>=1.2)can.push(['wait',first,1-first]);if(far>FAR)can.push(['apart',first,1-first]);if(Math.abs(d)>.15)can.push(['lead',d>0?0:1,d>0?1:0]);else if(Math.abs(d)<.05&&min(of(0).was,of(1).was)<.85)can.push(['even',-1,-1])
    if(big&&t-big.at<9&&t-big.at>2)can.push(['recap',big.who,big.to]);if(!s.aloft&&min(a.x[1],b.x[1])>HIGH)can.push(['sky',-1,-1])
    const open=can.filter(([id])=>t-(said[id]??-99)>=14);if(!open.length)return;const [id,who,to]=open[mix(seed,s.tick,count,5)%open.length];tell(id,who,to)
  }
  function hear(events,s){
    if(!s?.f?.length||!Number.isInteger(s.tick))return
    const gone=tick===null?1:s.tick-tick;tick=s.tick;t+=min(12,max(0,gone))*TICK // another world has another count. That is one breath and not a jump
    const list=events??[]
    // ---- names first: what came out, and whether it is shouted
    for(const c of ear.hear(list,s,t)){
      const p=of(c.who),to=c.to>=0?c.to:s.f.length===2?1-c.who:-1,again=p.before===c.move.id&&t-p.moveAt<10;p.before=c.move.id;p.move=c.move;p.moveAt=t
      if(c.move.big<3)continue;busy.push(t)
      if(shouts&&s.phase==='fight'&&t-(shouted[c.who+c.move.id]??-99)>=(c.who===own()?SHOUT.mine:SHOUT.again)&&t-(shoutBy[c.who]??-99)>=SHOUT.gap)waiting.push({kind:'shout',id:'shout',who:c.who,to,move:c.move,born:t,weight:SHOUT.weight})
      if(!['throw','dive','blast','one','both'].includes(c.move.id))tell('use',c.who,to,{move:c.move,again,from:c.move.id}) // these have a line of their own
    }
    // ---- what each event does to the two, and what he makes of it
    for(const e of list){
      const r=reads(e,s,{worth,was:i=>vel[i]});if(e?.type==='ready'||e?.type==='mend'&&!(e.by>=0)){P=P.map(()=>person());low=new Set;big=null;if(e.type==='mend')waiting=waiting.filter(q=>q.id==='end')}
      if(e?.type==='hit'||e?.type==='burn'||e?.type==='dive'){const o=e.to>=0&&e.to!==e.by?e.to:s.f.length===2&&e.by>=0?1-e.by:-1;if(o>=0&&e.by>=0){const p=of(e.by),q=of(o),part=(e.chips??0)/max(1,full[o]??1e9);q.after.hurt=t;q.hits=0
        p.hits=t-p.hitAt<2.6?p.hits+1:1;p.hitAt=t;q.hurt=t;const move=p.move&&t-p.moveAt<1.1&&e.type==='hit'?p.move:null
        if(part>=HARD){busy.push(t);big={who:e.by,to:o,at:t}}
        if([3,5,8,12].includes(p.hits))tell('chain',e.by,o,{n:p.hits,from:'hit'});else if(e.type==='hit'&&part>=HARD*.5)tell('hit',e.by,o,{move,from:'hit',weight:part>=HARD?4:3})}}
      if(e?.type==='saber-back')of(e.by).after.caught=t;if(e?.type==='surface'&&e.by>=0)of(e.by).after.dry=t;if(e?.type==='wake'&&e.by>=0)of(e.by).after.up=t;if((e?.type==='slip'||e?.type==='breakout')&&(e.type==='slip'?e.to:e.by)>=0)of(e.type==='slip'?e.to:e.by).after.held=t;if(e?.type==='dodged'&&e.by>=0)of(e.by).after.dodged=t
      if(e?.type==='rush'&&e.by>=0)for(const f of s.f)if(f.i!==e.by&&t-(of(f.i).backed??-99)<1.4&&!(e.to>=0&&e.to!==f.i)){tell('chase',e.by,f.i,{from:'rush'});of(f.i).backed=-99}
      if(r){if(r.weight>=4)busy.push(t);if(r.id==='fall'){if(t-fell<8)continue;fell=t}
        tell(r.id,r.who,r.to,{from:e.type,not:PLAINLY.has(r.id)?'hurt':undefined})}
    }
    // ---- what nobody announces: backing off, filling up, one more hit and it is over
    if(s.phase==='fight'){
      const pair=s.f.length===2?[0,1]:null
      if(pair&&watch&&pair.every(i=>good(s.f[i].x)&&good(s.f[i].v)&&!s.f[i].out)){
        const r=watch(eyes,pair.map(i=>{const f=s.f[i];return {x:f.x,v:f.v,charge:(f.charge||0)/4e7,gather:!!f.gather,thrown:!!(f.down>0||f.heldBy?.length||f.fist?.reel>0||t-of(i).hurt<.8)}}),TICK*max(0,min(12,gone)));eyes=r.m
        for(const q of r.seen){if(q.id==='back')of(q.who).backed=t;tell(q.id,q.who,1-q.who,{from:q.id})}
      }
      if(list.length||s.tick%12===0)s.f.forEach((f,i)=>{if(!f||f.out)return;const p=of(i),v=share(f,i),lost=p.was-v;if(v>p.was+.05)low=new Set([...low].filter(k=>k!==i));p.was=v
        if(lost>=.1){const foe=[...low].find(k=>k!==i&&s.f[k]&&s.f[k].side!==f.side);if(foe!==undefined&&!low.has(i))tell('turn',foe,i,{from:'bar'})}
        if(v>0&&v<=LOW&&!low.has(i)){low=new Set([...low,i]);tell('low',i,-1,{from:'bar',not:'hurt'})}})
      const moves_=s.f.some(f=>f.act||good(f.v)&&len(f.v)>STILL);idle=moves_?0:idle+TICK*max(0,min(12,gone))
      if(fills&&t-max(lastWord,quietAt)>=QUIET&&!waiting.length){quietAt=t-QUIET+.5;fillIn(s)}
    }
    vel=s.f.map(f=>good(f?.v)?[...f.v]:null);busy=busy.filter(at=>t-at<=WITHIN);choose(s)
  }
  return {hear,clear,
    // Something the page saw by itself (the light between two beams leans, the air burns), in the old voice's words.
    note(id,who=-1){who=Number.isInteger(who)?who:-1;if(LINES.has(id))tell(id,who,-1,{from:'page'})},
    // What was said since somebody last asked.
    news(){const q=out;out=[];return q},
    get now(){return t},get mouth(){return mouth&&t<until?mouth:null}}
}
export const LATE=.7,AGAIN=9,OVER=3 // the old voice's own three numbers (fight/caller.mjs). A test holds them side by side
