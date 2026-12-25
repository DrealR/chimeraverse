// Who is in this fight, read off the address of the page, and everything the page needs to hand each of them their own.
//   ?you=deji&rival=wizard      a duel between two you picked, over all the worlds
//   ?family                     Reemy, Chai, Mei and Ra, each for themselves
//   ?family=side                the family side by side against the Wizard
//   ?family=with                Reemy, Deji and the Wizard against the three sisters
//   ?crowd=4 (6, 8)             half against half, everybody there is
//   ?crowd=10&each              ten, each for themselves (any number from 3)
//   &you=deji                   you begin as Deji      &watch   nobody at the controls, you only look
// With none of these you are whoever the page itself names (data-you, in index.html): Reemy. A page that names nobody is the one it always was.
// Chai, Mei and Ra rest: for now they watch every fight (girls.mjs) and are in none, so an address that asks for one of them gets the others.
import * as set from './train.mjs'
import {hues} from './view.mjs'
import {LIGHTS,NAMES,OPEN} from './flesh/kin.mjs'
import {OWNS,THROW} from './own.mjs'
export {named,wants} from './train.mjs'
// The order on the page. `line` is what they say when you stand before them. note: the hum in hertz their bond has to bring together.
export const FOLK=Object.freeze({
  chai:{name:'Chai',note:110,says:'the one who stands in front',line:'I am going to stand in front of you now. Then I am going to hit back.'},
  mei:{name:'Mei',note:220,says:'air, and the long way round',line:'Take my step. I can fly the long way.'},
  ra:{name:'Ra',note:183.54,says:'light',line:'The first shot. I can spend it lighting the way home.'},
  reemy:{name:'Reemy',note:146.83,says:'the one who gives the light away',line:'Here, take mine. I will find more.'},
  deji:{name:'Deji',note:98,says:'as hard as whatever is in the hand',line:'Hand me a stone. Give me a second, I will be one.'},
  wizard:{name:'Wizard',shown:'The Wizard',note:155.56,says:'three strings, one for each of you',line:'You can let go whenever you like.'},
  aster:{name:'Aster',note:146.83,says:'the first of the two',line:'I will see it coming. I always do.'},
  oro:{name:'Oro',note:98,says:'the second of the two',line:'Hit me properly this time.'}
})
export const EVERY=Object.freeze(Object.keys(FOLK)),known=k=>typeof k==='string'&&Object.hasOwn(FOLK,k)
export const lightOf=k=>k==='aster'?hues[0]:k==='oro'?hues[1]:LIGHTS[k]
export const shownAs=k=>FOLK[k].shown??FOLK[k].name
export const listed=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' and '+l.at(-1)
// The colour a name wears on the page.
export const css=k=>{const c=Array.isArray(k)?k:lightOf(k),m=Math.max(...c);return `rgb(${c.map(v=>Math.round(255*Math.pow(.18+.82*v/m,.7))).join(' ')})`}
export const RESTING=Object.freeze(['chai','mei','ra']),PICK=Object.freeze(EVERY.filter(k=>!RESTING.includes(k)))
export const MOST=10,FEW=6 // bodies in one picture: the bones of ten fit in one table, and a phone is given six
// Eight people are drawn. A ninth and a tenth wear the bodies of the first two, under a name and a light of their own.
export const EXTRA=Object.freeze([{kind:'aster',name:'Aster’s twin',tint:[.62,.95,.55]},{kind:'oro',name:'Oro’s twin',tint:[.98,.62,.86]}])
const HALVES=[['reemy','chai','mei','ra'],['deji','wizard','aster','oro']]
export const WAYS=Object.freeze({
  each:Object.freeze({name:'Each for themselves',of:[['reemy'],['chai'],['mei'],['ra']],sides:null}),
  side:Object.freeze({name:'Side by side against the Wizard',of:[['reemy','chai','mei','ra','deji'],['wizard']],sides:['The family','The Wizard']}),
  with:Object.freeze({name:'With the Wizard against the sisters',of:[['reemy','deji','wizard'],['chai','mei','ra']],sides:['Reemy, Deji and the Wizard','The sisters']}),
  ten:Object.freeze({name:'Ten, each for themselves',of:[['reemy'],['chai'],['mei'],['ra'],['deji'],['wizard'],['aster'],['oro']],sides:null}),
  crowd:Object.freeze({name:'Everybody, four against four',of:HALVES,sides:['Reemy’s side','Deji’s side']})
})
// A crowd of n for one of these ways, with you in it.
function team(way,you,n,rest=[]){
  const W=rest.length&&way==='side'?{...WAYS.side,sides:['Reemy and Deji','The Wizard']}:WAYS[way];let of=W.of.map(l=>l.filter(k=>!rest.includes(k))).filter(l=>l.length);const has=()=>of.some(l=>l.includes(you)),size=()=>of.reduce((k,l)=>k+l.length,0)
  if(way==='crowd'){const half=Math.max(1,Math.floor(n/2)),side=known(you)&&HALVES[1].includes(you)?1:0;of=of.map((l,i)=>known(you)&&i===side&&l.indexOf(you)>=half?[...l.slice(0,half-1),you]:l.slice(0,half))}
  else if(known(you)&&!has()){if(way==='each')of.push([you]);else of[0].push(you)}
  while(size()>n){let k=0;for(const [i,l] of of.entries())if(l.length>of[k].length)k=i;if(of[k].length>1){const l=of[k],d=l.findLastIndex(q=>q!==you);l.splice(d,1)}else{const d=of.findLastIndex(l=>l[0]!==you);of.splice(d,1)}}
  const sides=W.sides??of.map(l=>FOLK[l[0]].name),names=of.map(l=>listed(l.map(shownAs)))
  return {way,sides,of,place:W.sides?`${names[0]} against ${names[1].replace(/^The /,'the ')}`.replace(/ and The /g,' and the ').replace(/, The /g,', the '):`${listed(names)}, each for themselves`.replace(/ and The /,' and the '),takes:sides.map((q,i)=>`${W.sides?q:names[i]} ${/ and |sisters/.test(q)?'take':'takes'} it`)}
}
const NUMBER=['','','','Three','Four','Five','Six','Seven','Eight','Nine','Ten']
// What the address asks for. Anything it does not know is left out, so a wrong word opens the fight there has always been.
export function read(search='',few=false,{rest=[],first=null}={}){
  const q=new URLSearchParams(search),up=k=>rest.includes(k)?null:k,you=up(q.get('you')),rival=up(q.get('rival')),all=8-rest.length,most=few?FEW:MOST,watch=q.has('watch')
  // ?watch=deji: two who are there for themselves (heads.mjs), and nobody at the controls until somebody wants to be. Those who rest elsewhere may be asked for here.
  if(known(q.get('watch'))){const a=q.get('watch'),w=q.get('rival'),b=known(w)&&w!==a?w:a==='mei'?'oro':'mei',n=Math.floor(+q.get('seed'));return {mode:'duel',list:[a,b].map((kind,i)=>({kind,side:i?'Two':'One'})),watch:true,me:0,heads:{you:a,rival:b,seed:n>0&&n<1e6?n:null,atoms:5}}}
  if(q.has('family')||q.has('crowd')){const way=rest.length?q.has('crowd')&&q.has('each')?'ten':'side':q.has('crowd')?q.has('each')?'ten':'crowd':Object.hasOwn(WAYS,q.get('family'))?q.get('family'):'each',many=+q.get('crowd')||(way==='ten'?MOST:8),n=way==='ten'?Math.min(most,all+EXTRA.length,Math.max(3,Math.floor(many))):Math.min(most,8,Math.max(2,Math.floor(many/2)*2)),t=team(way,you,way==='crowd'||way==='ten'?Math.min(n,all):most,rest),list=t.of.flatMap((names,side)=>names.map(kind=>({kind,side:t.sides[side]})));if(way==='ten'){for(const e of EXTRA.slice(0,Math.max(0,n-all)))list.push({...e,side:e.name});t.sides=list.map(f=>f.side);t.takes=list.map(f=>`${f.name??shownAs(f.kind)} takes it`);t.place=`${NUMBER[n]} fighters, each for themselves`}return {mode:'family',team:t,list,watch,me:Math.max(0,list.findIndex(f=>f.kind===you))}}
  if(known(you)||known(rival)){const a=known(you)?you:rival==='aster'?'oro':'aster',b=known(rival)&&rival!==a?rival:a==='oro'?'aster':'oro';return {mode:'duel',list:[a,b].map((kind,i)=>({kind,side:i?'Two':'One'})),watch,me:0}}
  if(known(first)&&!q.has('train'))return {mode:'duel',list:[first,first==='oro'?'aster':'oro'].map((kind,i)=>({kind,side:i?'Two':'One'})),watch:false,me:0,unasked:true}
  return {mode:'plain',list:null,watch:false,me:0}
}
// The address of a fight somebody picked, and of the page where they pick.
export const address=({you,rival,way,watch})=>'index.html?'+(way?`${way==='crowd'?'crowd=8':way==='ten'?'crowd=10&each':way==='each'?'family':`family=${way}`}${known(you)?`&you=${you}`:''}`:`you=${you}&rival=${rival}`)+(watch?'&watch':'')
// What the arena is opened with. `minds` is who thinks for each one. The sisters carry light in an open hand, so a fight with one of them has no blade to lose.
export function seating(now,minds){const names=now.list.map(f=>f.name??FOLK[f.kind].name);return {fighters:now.list.map((f,i)=>({name:names[i],side:f.side,note:FOLK[f.kind].note,mind:minds?minds[i]:true})),owns:now.list.map(f=>f.kind),...(now.list.some(f=>OPEN.includes(f.kind))?{drops:false}:null)}}

const small=()=>{try{return matchMedia('(pointer: coarse)').matches&&Math.min(screen.width,screen.height)<600}catch{return false}},now=read(globalThis.location?.search,small(),{rest:RESTING,first:globalThis.document?.documentElement?.dataset?.you}),names=(now.list??[]).map(f=>f.name??FOLK[f.kind].name)
export const mode=now.mode,grown=!!now.list,chosen=grown&&!now.unasked,kinds=now.list?.map(f=>f.kind)??null,first=now.me,watch=now.watch,heads=now.heads??null
export const cast=grown?now.list.map((f,i)=>({name:names[i],side:f.side,tint:f.tint??lightOf(f.kind),slot:Math.min(i,3),says:FOLK[f.kind].says,note:FOLK[f.kind].note})):set.cast
export const tints=grown?[0,1,2,3].map(i=>cast[i]?.tint??[1,1,1]):set.tints
export const seats=()=>grown?seating(now).fighters.map(f=>({name:f.name,side:f.side,note:f.note})):set.seats()
export const pair=minds=>mode==='duel'?seating(now,minds):null
export const order=Array.from({length:now.list?.length??0},(_,i)=>i?`guest-${i}`:'hero')
export const place=mode==='family'?now.team.place:grown?`${shownAs(kinds[0])} and ${shownAs(kinds[1]).replace(/^The /,'the ')}, over a city you can break`:null
export const takes=side=>mode==='family'?now.team.takes[now.team.sides.indexOf(side)]??null:null
// Yours, and the best of the others: with four sides there are more than two numbers to show.
export const tally=(wins,side)=>[wins[side]??0,Math.max(0,...Array.from(wins,(v,i)=>i===side?0:v??0))]
export const open=i=>!!kinds&&OPEN.includes(kinds[i])

// ---- the one button that is theirs
export const KEY='[',CHORD=[10,11] // both sticks pressed in together
// One pair of hands on a controller. When it is the press of this gift, the reader has decided (pad.mjs): both sticks, or L2 and the right one.
// Here it only has to begin while the game listens. True until it is let go.
export function makeChord(){let held=false,was=false;return (b,g,dt,open=true)=>{const down=g?.own===true;held=down&&(held||open&&!was);was=down;return held}}
// watching: nobody at the controls, on purpose. Then the same button is the way in, so a key, a finger and a controller all find it.
export function makeHands({hand,take=()=>{},on=()=>{},ready=()=>true,watching=()=>false,flip=()=>{},name=()=>'',document:doc=globalThis.document}={}){
  if(!grown)return {chord(){},paint(){},label(){},mode(){},say:()=>false}
  let held=false,shown='',padded=false,others=null,dt_=1/60;const mineBoth=makeChord(),b=doc.createElement('button'),row=doc.getElementById('acts'),word=doc.createTextNode('Yours'),small=doc.createElement('small'),style=doc.createElement('style')
  b.dataset.do='own';b.type='button';small.textContent=KEY;b.append(word,small)
  style.textContent=`#acts [data-do=own]{order:-1;min-width:112px}#acts [data-do=own].on{background:#453439}@media (any-pointer:coarse) and (min-width:620px) and (max-height:519px) and (orientation:landscape){body:is(.alone,.glass) #acts [data-do=own]{grid-area:1/3/2/4;justify-self:center;width:min(100%,170px)}}`
  doc.head.append(style);row?.prepend(b)
  // In a crowd there is one city and nowhere to fly out to: that button is the next body, and the next world is another fight.
  const util=doc.getElementById('util'),look_=doc.createElement('button'),leave=doc.querySelector('#acts [data-do=leave]'),again=doc.getElementById('nextworld');look_.type='button';look_.id='onlywatch';look_.onclick=()=>{on();flip()};util?.append(look_)
  if(mode==='family'){if(leave){leave.firstChild.data='Switch';leave.querySelector('small').textContent='Tab';leave.title='Be the next one'}if(again){again.textContent='Choose again';again.title='Who you are, and which fight'}}
  const ask=()=>{if(watching()){flip();return}hand.own=true;take()},press=e=>{e.preventDefault();on();ask()},lift=()=>{hand.own=false}
  b.addEventListener('pointerdown',press);for(const t of ['pointerup','pointercancel','pointerleave','blur'])b.addEventListener(t,lift)
  b.addEventListener('keydown',e=>{if((e.code==='Space'||e.code==='Enter')&&!e.repeat)press(e)});b.addEventListener('keyup',lift)
  const typing=e=>/^(INPUT|TEXTAREA)$/.test(e.target?.tagName??''),mine=e=>e.code==='BracketLeft'
  globalThis.addEventListener('keydown',e=>{if(!mine(e)||typing(e)||e.metaKey||e.altKey||e.ctrlKey||!ready())return;e.preventDefault();if(!e.repeat)press(e)});globalThis.addEventListener('keyup',e=>{if(mine(e))lift()});globalThis.addEventListener('blur',lift)
  return {
    // Both sticks in at once, before anybody else reads this press. `room` is what is around a controller, when that is in the game:
    // everybody else at this screen with one has the same move, with their own hands.
    chord(b,g,dt,room=null){
      if(room?.other&&!others){const theirs=new Map(),plain=room.other;others=room.other=function(q,g_,...more){if(!theirs.has(q))theirs.set(q,makeChord());const live=q.pads?.live;if(q.hand)q.hand.own=theirs.get(q)(live?.b,g_,dt_,!room.page);return plain.call(room,q,g_,...more)}}
      dt_=dt;const down=mineBoth(b,g,dt,ready()&&!room?.page);if(down&&!held){held=true;on();ask()}else if(!down&&held){held=false;hand.own=false}
    },
    label(id){padded=!!id;small.textContent=id?/xbox|xinput|045e/i.test(id)?'LS + RS':'L3 + R3':KEY},
    mode(){look_.textContent=watching()?`Play as ${name()}`:'Only watch';b.classList.toggle('in',watching())},
    paint(look){if(watching()){const t=`Play as ${name()}`;b.hidden=false;if(shown!==t){shown=t;word.data=t;b.title='Take over from here'}b.style.setProperty('--full','1');b.classList.add('ready');b.classList.remove('on');return}
      b.hidden=!look;if(!look)return;if(look.name!==shown){shown=look.name;word.data=look.name;b.title=(look.brother?THROW:OWNS[look.kind]).tells}
      b.style.setProperty('--full',look.share.toFixed(2));b.classList.toggle('ready',look.ready||look.stage===1||look.stage===2);b.classList.toggle('on',look.stage===1||look.stage===2)},
    // "Stand in", "take my step": said in the chat it is the same as the button.
    say(text,look){if(!look||typeof text!=='string'||text.trim().toLowerCase().replace(/[.!]+$/,'')!==look.name.toLowerCase()||watching())return false;on();hand.own=true;take();setTimeout(lift,120);return true},
    get padded(){return padded}
  }
}
// What a person is told about it. Theirs is said when it is meant for you, with the way out of it. Null is nothing to say.
const often=new Map()
export function tells(e,{me,mine,who}){
  if(e.type!=='own')return null
  const M=e.kind==='throw'?THROW:OWNS[e.kind],by=who[e.by]==='Wizard'?'The Wizard':who[e.by]
  if(mine&&e.by===me){
    if(e.part==='nobody')return [{deji:'There is no wall close enough to eat.',wizard:'Nobody is near enough for the strings.',mei:'Nobody is near enough for that.',throw:'Your friend is too far away.'}[e.kind]??'There is nobody to do that for.',2]
    if(e.part==='poor')return ['Not enough light for that yet.',1.6]
    if(e.part==='stopped')return [`${M.name}: stopped.`,1.4]
    if(e.part==='shows')return [M.name,1.1]
    return null}
  if(e.part==='shows'&&(e.to===me||e.kind==='ra')&&me!==e.by){const n=often.get(e.kind)??0;often.set(e.kind,n+1);return mine?[n<3?`${by}: ${M.name}. ${M.beat}`:`${by}: ${M.name}`,n<3?2.6:1.2]:null}
  if(e.part==='let go'&&e.to===me&&mine)return ['The strings let go.',1.6]
  return null
}
