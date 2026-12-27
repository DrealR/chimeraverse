// Every move by its name. The screen, the shout and the announcer all read this one list, so none of them can call a move something else.
//
// To change a name, change it here. Nothing else has to be touched.
//   id     what the code calls it
//   name   one to three words, and something you would want to shout
//   does   half a sentence for the practice room
//   by     which button leads to it, by the button's own name in padmap.mjs. The first is the usual one, the others can lead to it too
//   big    1 small, 2 middle, 3 big. Only the big ones are shouted
//
// Rule: a name belongs to what came out, never to what was pressed. The square close to somebody can end in a grab, and then it says the grab.
// Rule: a move from another block or a power card is one more row, and no code: list.add({id,name,does,by,big}), or list.card(card).
const row=(id,name,does,by,big=1)=>Object.freeze({id,name,does,by:Object.freeze([].concat(by)),big})
export const MOVES=Object.freeze([
  // with your hands
  row('jab','Quick Spark','A fast straight hit. Keep tapping',['quick','heavy']),
  row('cross','Second Spark','The next one, a little harder',['quick','heavy']),
  row('kick','Door Kicker','Ends the chain and knocks them back',['quick','heavy'],2),
  row('launch','Rooftop Express','Sends them straight up. Go after them',['heavy','quick'],3),
  row('knee','High Knee','Keeps them in the air',['quick','heavy']),
  row('hook','Cloud Hook','Turns them round in the air',['quick','heavy']),
  row('slam','Meet The Street','Drives them into the ground',['heavy','quick'],3),
  row('send','Mile Maker','Sends them far across the city',['heavy','quick'],3),
  row('spike','Star Dropper','Knocks them down out of the sky',['heavy','quick'],3),
  row('wind','Wound Tight','Let go and it hits harder, right through a guard',['heavy'],2),
  // with whatever is in your hand
  row('tap','Straight Light','One quick hit',['quick','heavy']),
  row('side','Long Sweep','One wide hit from the side',['quick','heavy']),
  row('up','Rising Arc','Takes them up with it',['heavy','quick']),
  row('down','Falling Arc','Comes down on them from above',['heavy','quick'],2),
  row('triangle','Three Winds','Three hits in one go',['heavy','quick'],2),
  row('zed','Double Turn','Two hits, one each way',['heavy','quick'],2),
  row('circle','Full Moon','One hit, all the way round',['heavy','quick'],2),
  row('square','Four Corners','One hard, flat hit',['heavy','quick'],2),
  // with light
  row('beam','Daybreak','One long line of light. Hold it and it grows',['beam'],3),
  row('well','Heavy Heart','Pulls everything in around it',['well'],3),
  row('hurl','City Rain','Lifts loose pieces of the city and throws them',['hurl'],3),
  row('step','Behind You','One flash, and you stand behind them',['step','boost'],3),
  row('pull','Long Arm','Brings them to you',['pull'],2),
  row('push','Make Room','Sends them away from you',['push'],3),
  row('bear','Let It Out','Presses down everybody near you',['bear'],3),
  row('charge','Deep Breath','Stand still and fill up with light',['charge'],2),
  // holding, throwing, falling
  row('got','Got You','You have hold of them. Press again to throw',['grab','quick'],2),
  row('leg','Round We Go','By the leg. Swing them, then let go',['grab','quick'],3),
  row('lift','Heavy Lifting','A piece of the city in your hands',['grab','hurl'],2),
  row('throw','Off You Go','Throws whoever you hold',['grab','quick'],3),
  row('deliver','Special Delivery','Throws what you carry at them',['grab','quick','hurl'],3),
  row('dive','Comet Dive','Down out of the sky, with them in front',['drop','grab'],3),
  // keeping yourself whole
  row('guard','Block','Hits land much softer while you hold it',['guard']),
  row('echo','Echo','A guard at the last moment sends it back to them',['guard'],2),
  row('dodge','Side Wind','One quick step the way you lean',['dodge']),
  row('loose','Shake Loose','Up and away from whoever is hitting you',['out','dodge'],2),
  row('blast','Fresh Air','On your back, and everybody near you flies',['guard'],3),
  row('after','After You','Straight up behind the one you sent off',['chase','boost','jump','rise'],2),
  row('takeoff','Lift Off','From running to flying',['boost','jump','run','rise'],2),
  // the blade
  row('away','Fly Free','Lets go of your blade',['blade']),
  row('home','Come Home','Calls the blade back to your hand',['grab','blade'],2),
  // together
  row('give','Shared Light','Gives light to the friend beside you',['give']),
  row('ask','Lend Me Light','Asks everybody for a little light',['ask'],2),
  row('everyone','All Our Light','Throws the light your friends gave you',['ask','beam'],3),
  row('swap','Your Turn','You trade places with a friend',['tag'],2),
  row('both','Both Together','Two of you hit at the same moment',['beam','quick','heavy'],3),
  row('one','Two As One','You and a friend become one',['join'],3),
  row('mend','Good As New','Puts a broken building back',['mend'],2),
  // the same matter, packed tight or spread wide
  row('small','Pocket Storm','Packed tight: quick and hard to hit',['small'],2),
  row('big','Street Wide','Spread wide: long arms and heavy steps',['big'],2)
])

// ---- one more row, from another block or a card
// Somebody else wrote these words, so they are cut to what fits: letters, digits and a few signs, three words, no line breaks.
const words=(text,most,long)=>String(text??'').normalize('NFKC').replace(/[^\p{L}\p{N}\p{M} '’,.!?-]+/gu,' ').trim().split(/\s+/).slice(0,most).join(' ').slice(0,long).trim()
const PLAIN=/^[a-z0-9/-]{1,48}$/
export function checked(q){
  if(!q||!PLAIN.test(q.id??''))throw new TypeError('A move needs an id of small letters')
  const name=words(q.name,3,26);if(!name)throw new TypeError(`${q.id} needs a name`)
  const by=[].concat(q.by??[]).filter(b=>typeof b==='string'&&PLAIN.test(b)).slice(0,4)
  return row(q.id,name,words(q.does,14,72),by,[1,2,3].includes(q.big)?q.big:2)
}
const OF={water:'water',ice:'ice',fire:'fire',lightning:'lightning',stone:'stone',wind:'wind',light:'light',shadow:'shadow',metal:'metal'},A={stream:'A stream',wave:'A wave',ball:'A ball',wall:'A wall',ring:'A ring',blade:'A blade',rope:'A rope',cage:'A cage',rain:'Rain',burst:'A burst',shell:'A shell',thing:'A thing'}
export const fromCard=c=>checked({id:'card/'+c?.id,name:c?.name,does:A[c?.shape]&&OF[c?.matter]?`${A[c.shape]} of ${OF[c.matter]}`:'',by:c?.by??'wish',big:c?.big??3})
export function makeList(rows=MOVES){
  let all=new Map(rows.map(m=>[m.id,m]))
  const list={get:id=>all.get(id)??null,has:id=>all.has(id),get all(){return [...all.values()]},
    add(...more){const next=new Map(all);for(const q of more.flat()){const m=checked(q);next.set(m.id,m)}all=next;return list},
    card(...cards){const next=new Map(all);for(const c of cards.flat()){const m=fromCard(c);next.set(m.id,m)}all=next;return list}}
  return list
}

// ---- which move came out
const SHAPE={tap:'tap',left:'side',right:'side',up:'up',down:'down',triangle:'triangle',zed:'zed',circle:'circle',square:'square'}
const SAME={beam:'beam',well:'well',step:'step',dive:'dive',leg:'leg','will-pull':'pull','will-push':'push','will-bear':'bear',gather:'charge',guard:'guard',dodge:'dodge',breakout:'loose',launch:'takeoff',blast:'blast',call:'home',give:'give',ask:'ask',release:'everyone',tag:'swap',pair:'both',join:'one'}
// One thing that happened, as {id, who}, or null when it is nobody's move. `beside` is everything else that happened in the same moment.
export function came(e,s,beside=[],list=null){
  const who=e?.by;if(!Number.isInteger(who)||who<0)return null
  const it=(id,by=who)=>({id,who:by})
  if(typeof e.card==='string')return it('card/'+e.card)
  if(e.type==='move')return typeof e.id==='string'&&(!list||list.has(e.id))?it(e.id):null // any other block: say('move',at,{by,id})
  switch(e.type){
    case'swing':return SHAPE[e.shape]?it(SHAPE[e.shape]):null
    case'fist':return typeof e.fist==='string'?it(e.fist):null
    case'wind':return it('wind')
    case'hurl':return beside.some(o=>o?.type==='bare'&&o.by===who)?null:it('hurl') // nothing near to lift, so nothing came out
    case'grab':if(!(e.to>=0))return it('lift');return s?.f?.[e.to]?.side===s?.f?.[who]?.side||beside.some(o=>o?.type==='leg'&&o.by===who)?null:it('got')
    case'fling':return it(e.to>=0?'throw':'deliver')
    case'rush':return e.tip===undefined?it('after'):null // the other kind of rush is only the run-up of a swing
    case'spring':{const to=e.to>=0?e.to:s?.f?.length===2?1-who:-1;return to>=0?it('echo',to):null} // the one who swung is named, and the one who guarded did it
    case'saber-out':return e.why==='let'?it('away',e.to):null
    case'mend':return it('mend')
    case'size':return e.to==='small'||e.to==='big'?it(e.to):null
    default:return SAME[e.type]?it(SAME[e.type]):null
  }
}
// A move that is held says so again and again while it lasts. It came out once.
const AGAIN={bear:1.6,pull:1.2,push:1.2,mend:2.5,guard:.5,charge:.8,both:.5}
export function makeEar(list){
  let last={},sprung={}
  return {
    // What came out in this moment, each at most once. t: seconds.
    hear(events,s,t){const out=[],let_=[]
      // A heavy blow that was held back only turns into its own move when you let go, and nobody says so. It is seen on the body.
      for(const f of s?.f??[]){const on=!!f?.fist?.sprung&&!!f.fist.move;if(on&&!sprung[f.i])let_.push({type:'fist',by:f.i,fist:f.fist.move});if(f&&on!==!!sprung[f.i])sprung={...sprung,[f.i]:on}}
      for(const e of [...events??[],...let_]){const c=came(e,s,events??[],list),m=c&&list.get(c.id);if(!m||!(c.who>=0))continue
        const key=c.who+c.id,was=last[key];last={...last,[key]:t};if(was!==undefined&&t>=was&&t-was<(AGAIN[c.id]??.05))continue
        out.push({who:c.who,move:m,at:t,to:e.to>=0&&e.to!==c.who?e.to:-1})}
      return out},
    clear(){last={};sprung={}}
  }
}
// ---- what is being held right now, and how far it has grown, 0 to 1
const part=(v,most)=>Math.max(0,Math.min(1,Number.isFinite(v)?v/most:0))
export function growing(f){
  if(!f)return null
  if(f.bank)return {id:'beam',k:.35+.65*part(f.bank.extra,1.9e7)}
  if(f.draw)return {id:'beam',k:.35*part(f.draw.age,.6)}
  if(f.fist?.phase==='wind')return {id:'wind',k:part(f.fist.wind,.9)}
  if(f.downed?.part===4)return {id:'blast',k:part(f.downed.t,1)}
  if(f.gather)return {id:'charge',k:part(f.charge,f.cap??4e7)}
  return null
}
