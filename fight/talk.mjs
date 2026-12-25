// The chat inside the fight. Words become moves, places or answers, and blows
// become sentences with the law that decided them underneath, like tool calls.
// It is rules, not a model, and it says so.
import {speak} from './speak.mjs'
import {laws,says,wording} from './clash.mjs'
import {ends} from './blow.mjs'
import {worlds} from './voyage.mjs'
import {onward} from '../posts/world.mjs'
export const names=Object.freeze(['Aster','Oro'])
const units={weight:'times heavier',speed:'m/s',clock:'of a second per second',windup:'s',brace:'times steadier',spring:'given back',push:'kg·m/s',hold:'s',boom:'J on each m²',heard:'s',seen:'s',cone:'°',beam:'kg·m/s',pull:'m/s²',tint:'times bluer',breach:'of the speed kept'}
const plain=x=>{const a=Math.abs(x);return !Number.isFinite(x)?'–':a>=1000?Math.round(x).toLocaleString('en-US'):a>=100?x.toFixed(0):a>=1?String(+x.toFixed(1)):String(+x.toFixed(3))}
export const row=r=>({name:r.name,call:r.name+'('+r.in.map(plain).join(', ')+')',out:r.name==='blow'?`${r.out}, ${ends[r.out]}`:plain(r.name==='cone'?r.out*180/Math.PI:r.out),unit:units[r.name]??'',code:r.code.replace(/_glass_|laws\./g,''),says:r.says})
const words=s=>' '+s.normalize('NFKC').toLowerCase().replace(/[\u200b-\u200f\u2060\ufeff]/g,'').replace(/[’']/g,'').replace(/[^\p{L}\p{N} ]+/gu,' ').replace(/\s+/g,' ').trim()+' '
const any=(s,...w)=>w.some(x=>s.includes(' '+x+' '))
const about={blow:['blow','rattle','clash','soak','decide','decides','decided'],weight:['weight','heavy','heavier','mass'],speed:['speed','light','fast'],clock:['clock','time'],windup:['windup','wind up','tell'],spring:['spring','parry','perfect guard'],brace:['brace'],push:['push','impulse','knockback'],hold:['hold','freeze','hit stop','pause'],boom:['boom','shock','shockwave','explosion'],cone:['cone','sonic'],beam:['beam','laser'],pull:['well','gravity','black hole','pull'],tint:['blue','red','color','colour','doppler'],breach:['breach','smash','wall','walls']}
const filler='(?: (?:hey|hi|yo|so|ok|okay|and|but|wait|um|chimera|aster|mo))*'
const asking=new RegExp(`^${filler} (?:why|how(?! about)|what(?! about)|whats|where|wheres|who|whos|which|when|does|did|is|are|explain|tell me)\\b`)
const nots=['dont','do not','never','stop','cancel','not'],bare=/^ no (?:more )?[^ ]+ $/,atom=['super atom','the heart']
const where=s=>any(s,'spark','spark city','home')?0:any(s,'lantern','lantern reach','lanterns')?1:any(s,'bell','bell deep','bells')?2:-1
const lawIn=s=>Object.entries(about).find(([,list])=>any(s,...list))?.[0]
// Which control a "how do I" is about. Checked in order, the plainest word first.
const controls=[['chat',['hide chat','hide the chat','show chat','show the chat','close the chat','open the chat']],['chalk',['chalk','chalk view']],['place',['fly out','fly away']],['bear',['bear','bear down','break a guard','break his guard','break the guard','harden']],['look',['look','look around','look round','camera','zoom','zoom in','zoom out','see around']],['ask',['lend me your light','ask for energy','call on everyone','call','raise my hands']],['give',['give','share','give energy','give my energy','help her','help a friend']],['tag',['tag','tag team','swap','trade places','switch places']],['join',['merge','fuse','combine','join','become one','split']],['mend',['mend','repair','fix','rebuild','pick up']],['pact',['pact','strings']],['lean',['lean','clash','beam clash','beam struggle','seam','push harder','overheat','burning','hands','escape','break free','get out','stuck','let go']],['gather',['charge','charge up','recharge','gather','power up','fill up','energy']],['guard',['guard','block','parry','shield']],['strike',['strike','hit','attack','punch','slash','cut','kick','slam']],['beam',['beam','laser']],['well',['well','black hole']],['hurl',['hurl','throw','grab']],['step',['step','teleport']],['fall',['fall','down','dive','lower','land']],['rise',['rise','up','climb','space bar','spacebar']],['boost',['boost','faster','sprint','shift']],['place',['world','go','get','travel','leave','lantern','bell','spark','super atom']],['move',['move','fly','steer','play','control','controls']]]
function question(s){
  if(any(s,'who am i','which one am i','am i aster','what are you','who are you','are you an ai','are you a bot','are you ai','are you real','are you human','whats your name','what is your name'))return {kind:'who'}
  if(any(s,'how')&&any(s,'win','beat'))return {kind:'how',what:'win'}
  if(any(s,'controls','controller','buttons','keys','keyboard'))return {kind:'how',what:'all'}
  if(/ (where|wheres) (is )?(he|him|oro|the enemy|the other|my opponent)\b/.test(s))return {kind:'how',what:'foe'}
  if(any(s,'winning','win','won','score','ahead'))return {kind:'score'}
  if(any(s,'sound','music','audio','hear'))return {kind:'how',what:'sound'}
  if(any(s,'which world','what world','what place','which place'))return {kind:'where'}
  if(/ (how|where) (do|can|could|would|should|does|to)\b/.test(s)&&/ (i|you|we|to) /.test(s)||any(s,'button','key','press','bar','spacebar')){const c=controls.find(([,w])=>any(s,...w));if(c)return {kind:'how',what:c[0]}}
  if(any(s,...atom))return {kind:'heart'}
  const which=/ what(?:s| does| do| is) (?:the |a |my )?(.+?) (?:button |key out| view| chat| on| off| this page)?(?:do|for) $/.exec(s)?.[1],named=which&&!lawIn(s)&&controls.find(([,w])=>w.includes(which));if(named)return {kind:'how',what:named[0]} // a button by its name
  if(any(s,'where','wheres'))return {kind:'where'}
  const p=where(s);if(p>=0)return {kind:'world',to:p}
  const name=lawIn(s);if(name)return {kind:'law',name}
  if(any(s,'why','law','code','rule','happened'))return {kind:'last'}
  return any(s,'do','can','this','you','play')?{kind:'help'}:{kind:'none'}
}
const trips=['go','going','leave','leaving','travel','travelling','traveling','fly away','orbit','another world','between worlds'] // told not to do one of these, it stays in this world
const going=['stay','go','take','fly','travel','leave','visit','show','head','bring','land','get','see','want','wanna','try','next','lets','please'] // a place in passing is not a ticket
const staying=s=>/^ (please )?(stay|remain)( please| for now| a while)? $/.test(s)||any(s,'stay here','stay put','stay in','stay at','keep us here','want to stay','lets stay','let us stay','remain here')
// A button's own name, typed by itself, does what the button does.
const named_={fall:{move:[0,-1,0],boost:false,seconds:1},bear:{bear:true,seconds:2.4},call:{act:'ask',seconds:4.5},give:{act:'give',seconds:2.4},join:{act:'join',seconds:.2}}
const button=(s,here)=>{const n=s.trim().replace(/^please | please$| now$/g,'');return n==='fly out'?{kind:'go',to:onward(worlds,here)}:/^(hide|close) (the )?chat$/.test(n)?{kind:'chat',show:false}:/^(show|open) (the )?chat$/.test(n)?{kind:'chat',show:true}:Object.hasOwn(named_,n)?{kind:'move',act:{...named_[n]}}:null}
function order(s,raw,here){
  const own=button(s,here);if(own)return own
  const two=friendly(s);if(two)return {kind:'move',act:two}
  if(any(s,...drawing))return {kind:'move',act:{gather:true,seconds:3}}
  const place=where(s);if(staying(s)&&(place<0||place===here))return {kind:'stay',here:true}
  if(place>=0&&(any(s,...going)||s.trim().split(' ').length<4))return place===here?{kind:'here',to:place}:{kind:'go',to:place}
  if(/^ (ok |now |please )?(go|lets go|go on|go now|move on|on we go)( now| please)? $/.test(s))return {kind:'go',to:onward(worlds,here)}
  if(any(s,'orbit','to space','take off','leave','launch','another world','next world','next planet','another planet',...atom))return {kind:'go',to:onward(worlds,here)}
  if(!any(s,'watch this','watch me','watch out','watch it')&&any(s,'watch','autopilot','auto','you play','let them fight'))return {kind:'watch'}
  if(/^ (play|start|fight|begin) $/.test(s)||any(s,'want to play','let me control','give me control','let me play','my turn','i play','take over','can i fight','i want to fight','can i join','let me fight'))return {kind:'play'}
  if(any(s,'controls','controller','buttons','keys','keyboard','cant move','cannot move','wont move'))return {kind:'how',what:'all'}
  if(any(s,'mute','unmute','music','volume')||any(s,'sound')&&(any(s,'turn')||s.trim().split(' ').length<4))return {kind:'how',what:'sound'}
  if(any(s,'chalk','drawing','sketch','blueprint'))return {kind:'chalk'}
  if(any(s,'why','how','what','whats','explain','show','code','law','rule')){const name=lawIn(s);if(name)return {kind:'law',name};if(any(s,'why','law','code','rule','happened'))return {kind:'last'}}
  if(any(s,'help','commands','controls','hello','hi','hey','yo'))return {kind:'help'}
  const hold=leanIn(s);if(hold)return {kind:'move',act:hold}
  const act=speak(raw.slice(0,200));return act?{kind:'move',act}:{kind:'none'}
}
// Words about your own path: what the world has learned of you, the one law you may write, and how to be forgotten.
const own=[['forget',['forget my path','forget me','forget my life','forget my law']],['back',['take back my law','take my law back']],['write',['write my law','write a law','make my law','make a law']],['show',['my path','my awakening','am i awake','the world learned','learned about me','my law']]]
const pathIn=s=>any(s,'out of my path','in my path')?null:own.find(([,w])=>any(s,...w))?.[0]
function part(raw,here){ // one clause at a time, so "not" reaches only the order beside it
  const s=words(raw).replace(/ not (too |so )?bad /,' ').replace(/ (how|what) about /,' ').replace(/ (dont|never) (stop|give up) /,' ');if(s.trim()==='')return {kind:'none'}
  const path=pathIn(s);if(path)return any(s,...nots)&&path!=='show'?{kind:'stay'}:{kind:'path',what:path}
  if(asking.test(s))return question(s)
  if(!any(s,...nots)&&!bare.test(s))return order(s,raw,here)
  if(any(s,'stop')&&any(s,'playing','controlling')||any(s,'watch'))return {kind:'watch'}
  if(any(s,'stay','remain')&&staying(s.replace(/ (dont|do not|never|stop) /,' ')))return {kind:'go',to:onward(worlds,here)}
  if(any(s,'dont','do not','never','stop','cancel'))return any(s,...trips)?{kind:'stay',here:true}:{kind:'stay'}
  return order(s.replace(/ (not|no) /g,' '),raw,here).kind==='none'?{kind:'none'}:{kind:'stay'}
}
// What did this line mean? One answer, and "nothing" is one of the answers.
import {panelWord} from './panel-word.mjs'
export function listen(text,here=0){
  if(typeof text==='string'&&text.length<=400){const command=panelWord(text);if(command)return command}
  if(typeof text!=='string')return {kind:'none'}
  const all=text.slice(0,400),s=words(all);if(s.trim()==='')return {kind:'none'}
  const clauses=all.split(/[,.;:!?\n]+/).filter(c=>words(c).trim())
  if(clauses.length<2||!clauses.some(c=>asking.test(words(c))||any(words(c),...nots)))return part(all,here)
  const heard=clauses.map(c=>part(c,here)),weak=['stay','help','none']
  return heard.find(m=>!weak.includes(m.kind))??weak.map(k=>heard.find(m=>m.kind===k)).find(Boolean)
}
const how={toggle:'It opens or closes this chat.',shut:'It closes the chat. Tap Chat to bring it back.',dock:'It moves the chat back beside you.',camera:'It moves the camera from your shoulder to the runner, then wide and back to your shoulder.',ask:'Hold R, or the Call button, with nothing else in your hands. Every window near you lends a light. Let go and you throw it. If you are struck down first, it goes back to them.',give:'Hold V, or the Give button, near a friend. The closer you two are in tune, the less is lost on the way.',tag:'Press B, or the Tag button. Your friend has to say yes, then you trade places in one blink.',join:'Fly close to a friend and press N, or the Join button. If they say yes you are one body. Press it again to come apart.',mend:'Hold X, or the Mend button, near broken walls or a friend with armour missing. You carry the pieces home and pay for the work.',pact:'Type "make a pact" near the Wizard. He lends a lot at once, and then he helps steer. Friends who are in tune with you can shake him off.',gather:'Hold G, the Gather button, or down on the arrow pad of a controller. Stand still and the Super Atom lends you light. Everyone can see you do it.',bear:'Hold Z, or the Bear button. Some of your light goes outside your skin: dust climbs, sound sinks, and whoever you fight is drawn in. It costs light. A blow thrown while you hold it is harder, and can go through a guard.',lean:'Fire when they do and the beams hold. Keep 1 down to push hard, best as the ring closes. Let go to cool your hands. To get free, strike, guard, or say let go. When you both rise, it goes away into the sky.',all:'W A S D flies, Space rises, C falls. Drag or press the arrows to strike, F guards, 1 to 4 are powers. Look round with a right drag, Q and E, or the wheel. On a phone, your left thumb flies. On the right, flick to strike and drag slowly to look. Pinch to come closer, and tap twice to face them.',look:'On a phone, drag slowly on the right to look, pinch to come closer, and tap twice to face the one you are fighting. With a mouse, drag with the right button, turn the wheel, or hold Q or E. Let go and the view comes home in a few seconds.',win:'Cut his armour away. The wide bar under each name is what is left of it.',foe:'Look for the name Oro in the sky. It says how far off he is.',sound:'Press M, or the Sound button at the top right.',guard:'Hold F, the Guard button, or B on a controller. Raise it just before the blow lands and the blow springs back.',strike:'Flick quickly across the sky, press an arrow key, or flick the right stick.',beam:'Press 1, tap Beam, or press Y on a controller.',well:'Press 2, tap Well, or press the right bumper.',hurl:'Press 3, tap Hurl, or press X on a controller.',step:'Press 4, tap Step, or press the left bumper.',rise:'Hold Space, the Rise button, or the right trigger.',fall:'Hold C, the Fall button, or the left trigger.',boost:'Hold Shift, push the touch stick to its edge, or hold A on a controller.',chat:'It puts this chat away so the fight has the whole picture. The same button brings it back.',chalk:'It shows this world as its rules draw it: only edges. The same button brings the light back.',place:'Say a name, like "Lantern Reach". Or use the Fly out button, or O on a keyboard. Left alone, the fight also moves on by itself. Say stay to keep it here.',move:'W A S D, a thumb on the left of the screen, or the left stick.'}
// Words for what takes two. "Lend me your light" asks for it. "Give them my energy" hands it over.
const together=[
  [{act:'ask',seconds:4.5},['give me energy','give me your light','give me light','lend me energy','lend me your light','lend me some light','lend me a hand','everyone help','help me everyone','call for help','call on everyone','raise my hands','raise your hands','hands up','i need your energy','send me your energy','send me energy']],
  [{act:'shake',seconds:.2},['shake him off','shake it off','shake off','break the pact','break free','cut the strings']],[{act:'repay',seconds:.2},['pay him back','repay him','repay it','repay']],[{act:'pact',seconds:.2},['make a pact','take the pact','accept the pact','take his deal','accept his deal','pact']],
  [{power:'beam',seconds:.1},['fire together','fire as one','shoot together','beam together','together now']],
  [{act:'part',seconds:.2},['split up','split apart','come apart','unmerge','unfuse','separate','part ways','two again']],
  [{act:'join',seconds:.2},['merge','fuse','become one','join together','join up','join bodies','join hands','combine','two in one','absorb']],
  [{act:'tag',seconds:.2},['tag','tag team','tag in','tag me','tag out','swap','swap places','switch places','trade places','switch with']],
  [{act:'mend',seconds:4},['mend','mend it','repair','repair it','fix it','fix the city','fix the wall','fix the tower','fix her armour','fix his armour','fix her armor','fix his armor','fix my armour','fix my armor','rebuild','rebuild it','put it back','put them back','grab the pieces','pick up the pieces','carry the pieces']],
  [{act:'give',seconds:2.4},['give energy','give light','give my energy','give my light','give them my energy','give her my energy','give him my energy','give them my light','give her my light','give him my light','give them energy','give her energy','give him energy','give them light','give her light','give him light','take my energy','take my light','share energy','share my energy','share light','share my light','share','help her','help them','power her up','power them up','feed them','feed her']]]
const friendly=s=>{const x=together.find(([,w])=>any(s,...w));return x?{...x[0]}:/ give \p{L}+ (my |some |your )?(energy|light) /u.test(s)&&!/ give me /.test(s)?{act:'give',seconds:2.4}:null}
// Words for a held light. They only mean something while one is open, and the page says so.
const leaning=[[{lean:1.7,seconds:1.4},['push harder','push it','push back','lean in','lean on it','lean','harder','more power','everything you have','give it everything']],[{lean:.4,seconds:1.6},['ease off','ease up','cool off','cool down','cool your hands','softer','gently']],[{lean:.9,tilt:[0,1,0],seconds:2.4},['tip it up','send it up','lead it away','into the sky','to the sky','together','bend it up','send it away']],[{lean:false,seconds:.2},['let go','let it go','let go of it','release','drop it','break free']]]
const drawing=['charge up','power up','fill up','recharge','gather','gather light','gather energy','draw it in','draw light','draw the light','breathe in','get ready']
const leanIn=s=>{const x=leaning.find(([,w])=>any(s,...w));return x?{...x[0]}:null}
const did={beam:'Beam away. It pushes you back too.',well:'A gravity well opens between you.',hurl:'The nearest loose pieces come to your hand, then go.',step:'Stepping past them at 86% of light.'}
const doing={ask:'Hands up. Every light that comes was lent, so throw it well.',give:'Holding out your light to the friend nearest you.',tag:'Hand out for a tag. They have to take it.',join:'Reaching for a friend. If they say yes, you are one.',part:'Letting go. Two again.',mend:'Carrying the pieces home.',pact:'You offer him your hand. Watch what he does with it.',repay:'Paying back what you borrowed.',shake:'Pulling at the strings. It takes friends.'}
const thumbs={all:'Your left thumb flies. On the right, flick to strike and drag slowly to look. Pinch to come closer, and tap twice to face them. The buttons are your guard and your powers.',move:'Your left thumb flies, anywhere on the left of the picture. Rise and Fall take you up and down.',
  ask:'Hold Call with nothing else in your hands. Every window near you lends a light. Let go and you throw it. If you are struck down first, it goes back to them.',give:'Hold Give near a friend. The closer you two are in tune, the less is lost on the way.',tag:'Tap Tag. Your friend has to say yes, then you trade places in one blink.',join:'Fly close to a friend and tap Join. If they say yes you are one body. Tap it again to come apart.',mend:'Hold Mend near broken walls or a friend with armour missing. You carry the pieces home and pay for the work.',bear:'Hold Bear. Your light weighs on whoever is near, so the weaker one gets up later. A blow thrown while you bear is a hard one. It costs light for as long as you hold.',gather:'Hold Gather and stand still. The Super Atom lends you light. Everyone can see you do it.',lean:'Fire when they do and the beams hold. Keep Beam down to push hard, best as the ring closes. Let go to cool your hands. Steer up to lead it away.',look:'Drag slowly on the right to look, pinch to come closer, and tap twice to face the one you are fighting. Let go and the view comes home in a few seconds.',sound:'Tap the Sound button at the top right.',guard:'Hold Guard. Raise it just before the blow lands and the blow springs back.',strike:'Flick quickly on the right side of the picture. The way you flick is the way you cut.',beam:'Tap Beam when its bar is full. It throws a line of light, and it pushes you back too.',well:'Tap Well when its bar is full. It opens a deep place between you that pulls everything in.',hurl:'Tap Hurl when its bar is full. The nearest loose pieces come to your hand, then go.',step:'Tap Step when its bar is full. You pass them at 86% of light.',rise:'Hold Rise, or push up with your left thumb while you look up.',fall:'Hold Fall.',boost:'Push your left thumb out to the edge of its ring.',place:'Say a name, like "Lantern Reach". Or tap Fly out. Left alone, the fight also moves on by itself. Say stay to keep it here.'} // what a phone is told, in place of the keys
export function answer(m,{here=0,last=null,wins=[0,0],who=names,touch=false}={}){
  switch(m.kind){
    case 'go':return `Leaving ${worlds[here].name} for ${worlds[m.to].name}. Up through the cloud, past the Super Atom, and down the other side.`
    case 'here':return `You're standing on ${worlds[m.to].name} already. Try "${worlds[onward(worlds,m.to)].name}".`
    case 'stay':return m.here?`Staying in ${worlds[here].name} until you say go.`:'Staying put.'
    case 'chat':return m.show?'Here it is.':'Putting the chat away. The Show chat button at the top right brings it back.'
    case 'watch':return `${who[0]} is on its own again. Touch any control to take over.`
    case 'play':return `${who[0]} is yours. ${touch?'Your left thumb flies, and a flick on the right strikes.':'Drag to strike, W A S D to fly.'}`
    case 'chalk':return 'This is the world as its rules draw it: only edges. Ask again to bring the light back.'
    case 'where':return `${worlds[here].name}, a world ${worlds[here].R/1000} km in radius. You can see it curve from a rooftop.`
    case 'who':return `I'm the chat inside this fight. I run on plain rules, not a model, and what you type stays on this page. You fly ${who[0]}${who[0]===names[0]?', the one in teal and gold':''}.`
    case 'score':return `Rounds won: ${who.length>2?'your side':who[0]} ${wins[0]}, ${who.length>2?'the others':who[1]} ${wins[1]}.`
    case 'how':return touch&&thumbs[m.what]||how[m.what]
    case 'heart':return 'The Super Atom is the light in the middle of these three worlds. Say "take me to the Super Atom" and we fly past it.'
    case 'world':return `${worlds[m.to].name} is a world ${worlds[m.to].R/1000} km in radius. ${m.to===here?'You are on it.':`Say "go to ${worlds[m.to].name}" and we leave.`}`
    case 'law':return says[m.name]
    case 'last':return last?says[last.name]:'Nothing has landed yet. Ask again after the first blow.'
    case 'help':return 'Tell me a move ("slam down", "guard", "beam"), a place ("Lantern Reach") or a question ("why did that push so hard?").'
    case 'move':return doing[m.act.act]??(m.act.bear?'Bearing down. Whoever is weaker near you gets up later.':m.act.gather?'Standing still and drawing light in. Everyone can see it.':m.act.lean===false?'Letting go of it.':m.act.tilt?'Tipping it up. If they do the same, it leaves together.':m.act.lean>1?'Pushing hard. Watch your hands.':m.act.lean?'Easing off. Your hands cool.':m.act.power?did[m.act.power]:m.act.guard?'Guard up. The first tenth of a second springs the blow back.':m.act.stroke?'Winding up. They can see it coming, so time it.':m.act.move?.[2]>0?'Closing in.':'Moving.')
    default:return 'I follow moves, places and questions about the laws. Try "up cut", "Bell Deep" or "why".'
  }
}
export const lawRow=name=>({name,call:name,out:'',unit:'',code:wording(name).replace(/laws\./g,''),says:says[name]})
const cut={up:'an up-cut',down:'a slam',left:'a cut from the right',right:'a cut from the left',tap:'a jab',square:'a square cut',circle:'a spinning cut',triangle:'a three-cut combo',zed:'a double cut'},blocks=n=>n===1?'1 piece':`${n.toLocaleString('en-US')} pieces`
const kinds=['','glass','cedar','paper','bronze','steel','stone','ice']
// A blow, told in one line. Returns null for things that need no words.
export function tell(e,{rows=[],who=names,aloft=false}={}){
  const a=who[e.by]??'',b=who[e.to]??who[1-e.by]??'',age=rows.findLast?.(r=>r.name==='spring')?.in[0]
  switch(e.type){
    case 'hit':return {say:`${a} lands ${cut[e.shape]??'a cut'}, closing at ${plain(e.closing)} m/s.${e.chips?` ${blocks(e.chips)} of ${b}'s armour come${e.chips===1?'s':''} off.`:''}`,laws:['blow','windup','push','hold'],weight:3}
    case 'spring':return {say:`${b} springs it back.${age>=0?` That guard was ${plain(age)} s old.`:''}`,laws:['blow','spring','push'],weight:4}
    case 'soak':if(e.braced)return {say:`${b} is braced from the last one and stays standing.`,laws:['push'],weight:2};return {say:`${b} soaks it.${age>=0?` That guard was ${plain(age)} s old, too early to spring.`:''}`,laws:['blow','spring','brace'],weight:2}
    case 'sunder':return {say:`${a} packs light over the fist and goes straight through ${b}'s guard. It was the harder of the two.`,laws:[],weight:5}
    case 'clash':return {say:'Both blades meet. Each gets the same push.',laws:['blow','push','hold'],weight:4}
    case 'burn':return {say:`${a}'s beam gets through. Light is slow here, so it shoves.`,laws:['beam'],weight:e.chips>34?9:4}
    case 'mirror':return {say:`${a} turns the beam around.`,laws:['blow','beam'],weight:5}
    case 'topple':return {say:`${blocks(e.blocks)} of ${kinds[e.mat]??'stone'} go over, ${plain(e.tall)} m tall.`,laws:[],weight:4}
    case 'collapse':return {say:`${a}'s well lets go of everything it held.`,laws:['boom'],weight:e.chips>34?9:4}
    case 'sonic':return {say:`${a} breaks the sound barrier.`,laws:['cone'],weight:1}
    case 'win':return {say:`${a} takes the round.`,laws:[],weight:9}
    case 'mend':return {say:aloft?'Every plate remembers where it belongs. Their armour closes again.':'Every piece remembers where it belongs. The city puts itself back.',laws:[],weight:9}
    case 'gather':return {say:`${a} opens up, and the Super Atom answers.`,laws:[],weight:2}
    case 'brink':return {say:`${a} is full. Everything holds its breath.`,laws:[],weight:4}
    // What friends do. Every line says who gave and who got.
    case 'bond':return {say:`${a} and ${b} have a bond now. It grows with what they do for each other.`,laws:[],weight:5}
    case 'give':return {say:`${a} gives ${b} light. It is a gift, so it slows ${a} down and not the friend.`,laws:[],weight:3}
    case 'ask':return {say:`${a} raises both hands and asks for light.`,laws:[],weight:5}
    case 'gift':return e.count>40?{say:`${plain(e.count)} lights so far, ${plain(e.energy/1e6)} million joules. ${e.r>.9?'They keep one beat now.':'They are finding the beat.'}`,laws:[],weight:2}:null
    case 'release':return {say:`${a} throws what ${plain(e.count)} lights gave. Every joule was lent.`,laws:['beam'],weight:8}
    case 'scatter':return {say:`The light goes back to everyone who lent it to ${a}.`,laws:[],weight:6}
    case 'alone':return {say:e.act==='shake'?`${a} pulls at the strings, and they hold. That takes friends who are in tune.`:`${a} holds out a hand and nobody is there to take it.`,laws:[],weight:4}
    case 'wish':return e.to===undefined?null:{say:`${a} holds out a hand to ${b} to ${({tag:'trade places',join:'become one',pact:'make a pact'})[e.act]??'help'}.`,laws:[],weight:3}
    case 'tag':return {say:`${a} and ${b} trade places in one blink. Each keeps their own speed.`,laws:[],weight:5}
    case 'pair':return {say:e.kind==='beam'?`${who[e.by]??a} and ${who[e.with]??'a friend'} fire as one. ${plain(Math.pow((e.r??0),2)*100)}% of it holds together.`:`${who[e.by]??a} and ${who[e.with]??'a friend'} land it on the same beat.`,laws:e.kind==='beam'?['beam']:['push'],weight:6}
    case 'join':return {say:`${a} and ${who[e.with]??'a friend'} are one body: both masses, both lights.`,laws:['weight'],weight:7}
    case 'part':return {say:`${a} and ${who[e.with]??'a friend'} are two again.`,laws:[],weight:5}
    case 'set':return {say:e.to!==undefined&&e.to!==e.by?`${a} puts a piece of ${b}'s armour back.`:`${a} sets a block back where it belongs.`,laws:[],weight:2}
    case 'pick':return e.from===e.by?null:{say:`${a} picks up light that ${who[e.from]??'someone'} dropped.`,laws:[],weight:2}
    case 'pact':return {say:`${a} lends ${b} ${plain(e.energy/1e6)} million joules at once, and keeps a hand on it.`,laws:[],weight:7}
    case 'unbound':return {say:e.act==='shake'?`${a}'s friends pull with them and the strings snap.`:`${a} pays it back. Nobody else is steering now.`,laws:[],weight:7}
    // Light that two people hold between them.
    case 'seam-open':return {say:'Both beams meet, and neither passes. Lean on it, or steer it up and away together.',laws:['beam'],weight:5}
    case 'seam-join':return {say:`${a} leans in too. A held light has room for a friend.`,laws:[],weight:5}
    case 'seam-overheat':return {say:`${a}'s hands are burning. Ease off and they cool.`,laws:[],weight:4}
    case 'seam-warning':return {say:'The light is straining. Give way, win it, or lead it somewhere safe.',laws:[],weight:4}
    case 'seam-together':return {say:'They stopped fighting over it. Look up.',laws:[],weight:7}
    case 'seam-reached':return {say:`${a} leans the light all the way back to ${b}.`,laws:['beam'],weight:6}
    case 'seam-burst':return {say:'Neither would give way, so the light did. It lands on both of them.',laws:['boom'],weight:7}
    case 'seam-away':return {say:'They sent it into the sky together. Nobody is hurt, and it all goes home to the Super Atom.',laws:[],weight:8}
    case 'seam-fade':return {say:'The light runs out and lets them both go.',laws:[],weight:4}
    default:return null
  }
}
