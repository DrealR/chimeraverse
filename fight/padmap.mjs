// The one map from buttons to moves. The reader, the hints, the picture of the controller and the check all read this page,
// so none of them can say something else than what the button does.
//
// To move a job to another button, change LAYOUT and nothing else. Every hint, the check and the page of every move follow by themselves.
//
// Rule: which row of the layout a button reads comes from pad-rattle, a checked table of every button and everything else that can be going on.
// Rule: there is one second table, and L2 opens it. R2 is only the hand. No button does two things at once: under L2 it does what stands there, and nothing else.
// Rule: R3 is the lock and nothing else, whatever is held or going on, and L2 + R3 is the one gift of whoever you play. Nothing else ever goes there.
// Rule: a press acts at once. How you stand says which move it is, and still down when the short wait is over (pad.mjs HOLD) it grows into its held move.
// Rule: a move's id is its name for everybody else (quick, heavy, jump, boost, dodge, rise, drop, grab, beam, guard, lock, zoom). No other file reads a button.
// Rule: a controller is read by place. However the browser lists it, it leaves here in one order, with its triggers as triggers.
import {job as row_,becomes as grows} from './pad-rattle/laws.mjs'
// A tap with L2 down is your blade, and kept down the same press is the long hand. Every other press grows by the table.
export const becomes=(m,how)=>m===N.home?how&OVER?N.reach:m:grows(m,how)
export const AT=Object.freeze({cross:0,circle:1,square:2,triangle:3,l1:4,r1:5,l2:6,r2:7,create:8,options:9,l3:10,r3:11,up:12,down:13,left:14,right:15,ps:16,touch:17})
export const COUNT=18,PAGE=2,CHAT=4,BLOCK=8,FILL=16,OVER=1,LEANS=2,AIR=4,HIT=8,RUSH=16,SENT=32,NEAR=64,BUSY=128
// ---- THE LAYOUT. alone: what a button does by itself. block: while the button of `guard` is held. load: while the button of `charge` fills you.
// What a button has no row for it does alone, so Circle is the dodge under L2 too.
export const LAYOUT=Object.freeze({
  alone:Object.freeze({cross:'jump',circle:'dodge',square:'quick',triangle:'heavy',l1:'guard',l2:'charge',r1:'beam',r2:'grab',l3:'boost',r3:'lock',up:'give',down:'ask',left:'tag',right:'join',create:'sheet',options:'menu',touch:'chat'}),
  block:Object.freeze({cross:'step',l2:'bear',down:'glass'}),
  load:Object.freeze({r3:'own',square:'hurl',triangle:'well',cross:'step',r1:'windup',r2:'home',up:'blade',down:'view',right:'powerSetNext',left:'powerSetPrevious'})
})
// Your powers come in threes, on the buttons where the first three stand above. Power cards (another block) go before these, card by card.
export const SETS=Object.freeze([['hurl','well','step'],['mend','bear','step'],['slow','hold','again'],['small','big','myself']].map(l=>Object.freeze(l)))
export const KEY=Object.freeze(Object.keys(AT))
const THUMB=Object.freeze({0:'pick',1:'back',2:'rub',3:'space',12:'north',13:'south',14:'west',15:'east'})
// Every move, under the number `becomes` knows it by. Where it lives is asked of the layout: `button` and `with` (this button is down first) are
// null for a move that has no place in it, and then no page and no hint shows it. `force` is 1 for a power that comes out of L2.
// hold: it lasts as long as you hold it. from: the same button as this other move, when you stand as `when` says or keep it down.
// soon: this move is not in this build yet.
const row=(id,name,does,more={})=>Object.freeze({id,name,does,hold:false,from:null,when:'',soon:false,...more,
  get button(){return placeOf(id)?.button??null},get force(){return placeOf(id)?.row==='load'?1:0},get with(){const r=placeOf(id)?.row;return OPENS[r]?buttonOf(OPENS[r]):null}})
export const MOVES=Object.freeze([null,
  row('jump','Jump','At once'),
  row('dodge','Dodge','The way you lean'),
  row('quick','Quick attack','Tap, tap, tap'),
  row('heavy','Heavy attack','Stick up lifts them, down slams them, sideways sends them far'),
  row('force','More moves','Not on a button in this layout',{hold:true}), // the old wheel. Its number stays taken, because pad-rattle counts
  row('grab','Grab','The press takes hold. Keep it down to swing them, let go to throw them where you lean',{hold:true}),
  row('guard','Block','Hold. At the last moment it is a parry. On your back it blasts them away',{hold:true}),
  row('beam','Blast','At any distance. Hold and it keeps pouring until you let go or run out',{hold:true}),
  row('sheet','Back five seconds','Hold: runs backwards'), // the time room takes this button in a fight. Every move, on one page, is under Pause
  row('menu','Pause','Sound, camera, worlds, leave'),
  row('boost','Boost','The way the left stick points, until you let the stick go'),
  row('lock','Lock on','Click. Also while you run or boost'),
  row('give','Give light','To the friend beside you',{hold:true}),
  row('ask','Call for light','Hold it, over your head',{hold:true}),
  row('tag','Trade places','With a friend',{hold:true}),
  row('join','Become one','With a friend who is close',{hold:true}),
  row('chat','Chat','Talk, or make a wish'),
  row('step','Step behind them','In one flash'),
  row('blade','Blade','Let it go. Again to call it home',{hold:true}),
  row('hurl','Throw the city','Lifts loose pieces and sends them'),
  row('well','Gravity well','Hold it, look where you want it, let go. Longer is heavier',{hold:true}),
  row('pull','Pull','Bring them to you',{hold:true,soon:true}),
  row('push','Push','Send them away',{hold:true,soon:true}),
  row('bear','Let it out','Block first, then hold this too, and strike harder',{hold:true}),
  row('view','Next camera','Closer or farther'),
  row('world','Next world','Fly there'),
  row('wish','Make a wish','Say what you want in the game'),
  row('mend','Mend','Put a broken building back',{hold:true}),
  row('before','Other fighter','The one before'),
  row('after','Other fighter','The next one'),
  ...['pick','back','north','south','west','east','rub','space'].map((id,i)=>row(id,['Pick','Back','Up','Down','Left','Right','Rub out','Space'][i],'')),
  row('charge','Charge','Hold. Light comes to you at once, twice as fast when you stand still',{hold:true}),
  row('run','Run','On the ground, until you let the stick go',{from:'boost',when:'On the ground'}),
  row('rise','Rise','For as long as you hold it',{hold:true,from:'jump',when:'Hold'}),
  row('drop','Dive','In the air. The longer you hold it, the steeper. Let go and you level out. Tap it with the stick let go and you fall all the way',{hold:true,from:'dodge',when:'In the air, hold'}),
  row('wind','Harder attack','Hold, then let go: it hits harder and breaks a guard. It gathers no light',{hold:true,from:'heavy',when:'Hold, let go'}),
  row('out','Break out','While they hit you or hold you: up, and away from them',{hold:true,from:'dodge',when:'Being hit or held'}),
  row('chase','Chase them up','Just after you sent them up',{from:'boost',when:'Just after a launch'}),
  row('windup','Big beam','Fill up first, then hold this too. The longer you hold, the more light goes in',{hold:true}),
  row('reach','Long hand','Pulls them to you from far away. Let go and it pushes them off. With nobody there it fetches your blade',{hold:true,from:'home',when:'Hold'}),
  row('power1','First power','Hold it and your light pours in, let go and it flies',{hold:true}),
  row('power2','Second power','Hold it and your light pours in, let go and it flies',{hold:true}),
  row('power3','Third power','Hold it and your light pours in, let go and it flies',{hold:true}),
  row('home','Your blade','Tap. It flies to your hand while you move. Tap again to let it go'),
  row('powerSetNext','Next three powers','The names change on the screen'),
  row('powerSetPrevious','The three before','The names change on the screen'),
  row('own','Your own gift','What only you can do. Everybody has one'),
  row('slow','Slow','Slows foes and shots where you look, not you. What they lose loads a blow'),
  row('hold','Hold it','Stops what you look at. Hold to keep a thing stopped; tap again to let go'),
  row('again','Again','Tap: back three seconds. Hold: your echo steps out, up to ten seconds late'),
  row('glass','Looking glass','Twice as close, and who that is. Again: closer. Then it goes away'),
  row('small','Smaller','Hold: packed tight. Quick, hard blows and a short reach',{hold:true}),
  row('big','Bigger','Hold: spread wide. Long, sweeping blows and heavy steps',{hold:true}),
  row('myself','Back to yourself','Your own size again. It costs nothing')
])
export const N=Object.freeze(Object.fromEntries(MOVES.flatMap((m,i)=>m?[[m.id,i]]:[])))
export const move=id=>MOVES[N[id]]
// Which move a button is. Off the map it is nothing.
export function job(button,going){const r=row_(button,going),k=KEY[button],id=r===0?null:r===5?THUMB[button]:(r===3&&worn.block[k])||(r===6&&worn.load[k])||worn.alone[k];return id?N[id]:0}

// ---- whose layout. `worn` is the one in use while this person is read, hinted or asked: everybody at this screen can have their own.
let worn=LAYOUT
export const wearing=()=>worn
export const wear=l=>{const was=worn;worn=l??LAYOUT;return was}
const ROWS=Object.freeze(['alone','load','block']),OPENS=Object.freeze({block:'guard',load:'charge'}) // which button has to be down first for a row
const placeOf=id=>{for(const row of ROWS)for(const k in worn[row])if(worn[row][k]===id)return {row,button:AT[k]};const from=MOVES[N[id]]?.from;return from?placeOf(from):THUMBS[id]===undefined?null:{row:'alone',button:THUMBS[id]}}
const THUMBS=Object.freeze(Object.fromEntries(Object.entries(THUMB).map(([b,id])=>[id,+b])))
export const buttonOf=id=>placeOf(id)?.button??-1
// A layout somebody asks for, on top of ours: {alone:{r1:'charge'},load:{square:'well'}}. A job that moves trades places with the one that was there,
// so nothing is ever lost. Only rows, buttons and jobs that exist count. The way out stays (Create, Options), and the block and the charge
// stay alone on their buttons, because the other rows hang on them. What such a row had on the button that now opens it goes where that one was. What cannot be used is left out; with nothing left it is ours.
const STAY=Object.freeze(['create','options','ps']),ROOT=Object.freeze(Object.values(OPENS))
export function layoutOf(asked){
  const to=Object.fromEntries(ROWS.map(r=>[r,{...LAYOUT[r]}])),own=(o,k)=>o!==null&&typeof o==='object'&&Object.hasOwn(o,k);let moved=0
  for(const row of ROWS)if(own(asked,row))for(const k of KEY){
    if(!own(asked[row],k)||STAY.includes(k))continue;const id=asked[row][k],was=to[row][k];if(typeof id!=='string'||id===was||!own(N,id))continue
    const from=ROWS.map(r=>[r,KEY.find(q=>to[r][q]===id&&!STAY.includes(q))]).filter(q=>q[1]).sort((a,b)=>(b[0]===row)-(a[0]===row))[0]
    if(!from||from[0]!==row&&(ROOT.includes(id)||ROOT.includes(was)))continue
    to[row][k]=id;if(was)to[from[0]][from[1]]=was;else delete to[from[0]][from[1]];moved++
  }
  for(const row in OPENS){const at=KEY.find(k=>to.alone[k]===OPENS[row]),was=KEY.find(k=>LAYOUT.alone[k]===OPENS[row]);if(to[row][at]){const id=to[row][at];delete to[row][at];to[row][was===at||to[row][was]?KEY.find(k=>k!==at&&!to[row][k]&&!STAY.includes(k)&&!ROOT.includes(to.alone[k])):was]=id}}
  return moved?Object.freeze(Object.fromEntries(ROWS.map(r=>[r,Object.freeze(to[r])]))):LAYOUT
}
// A layout with these three powers where the first three of SETS stand in it. Whoever moved a power to another button finds the others there too.
export function holding(layout,three){
  if(three.every((id,i)=>id===SETS[0][i]))return layout
  const to=Object.fromEntries(ROWS.map(r=>[r,{...layout[r]}]));let n=0
  for(const k of KEY)for(const row of ['load','alone']){const i=SETS[0].indexOf(layout[row][k]);if(i>=0&&three[i]){to[row][k]=three[i];n++}}
  return n?Object.freeze(Object.fromEntries(ROWS.map(r=>[r,Object.freeze(to[r])]))):layout
}
// What each button is called on the controller somebody holds. One the browser cannot name is read as a PlayStation one.
const PLAY=['✕','○','□','△','L1','R1','L2','R2','Create','Options','L3','R3','↑','↓','←','→','PS','Touchpad'],BOX=['A','B','X','Y','LB','RB','LT','RT','View','Menu','LS','RS','↑','↓','←','→','Xbox','Share']
export const brand=id=>/xbox|xinput|\b045e\b/i.test(id??'')?'box':'play'
export const label=(button,kind='play')=>(kind==='box'?BOX:PLAY)[button]
// The buttons of a move by number, in the order you press them: [6,2] is L2 and then the square.
export const buttonsOf=id=>{const p=move(id)&&placeOf(id);return p?[...(OPENS[p.row]?[buttonOf(OPENS[p.row])]:[]),p.button]:[]}
export const keysOf=(id,kind='play')=>buttonsOf(id).map(b=>label(b,kind))
export const say=(id,kind='play')=>keysOf(id,kind).join(' + ')

// ---- one order for every controller
const num=v=>Number.isFinite(v)?Math.max(-1,Math.min(1,v)):0,size=v=>Number.isInteger(v?.length)?Math.max(0,Math.min(64,v.length)):0
// Where a PlayStation controller's buttons stand when a browser lists it as the cable does (Firefox and older ones), and where Linux puts them.
//        standard place of listed button 0, 1, 2 ...
const WIRE=[2,0,1,3,4,5,6,7,8,9,10,11,16,17],LINUX=[0,1,3,2,4,5,6,7,8,9,16,10,11],LINUX_BOX=[0,1,2,3,4,5,8,9,16,10,11]
const hats=[[12],[12,15],[15],[15,13],[13],[13,14],[14],[14,12]]
const sony=id=>/\b0?54c\b|dualshock|dualsense|playstation|^wireless controller/i.test(id??'')
// Which of the lists it is. `ends` are the axes that rested at the very end when it was first seen: those are triggers.
export function orderOf(g,ends=[]){
  if(g.mapping!=='')return 'standard' // "standard", or a browser too old to say
  const n=size(g.buttons),a=size(g.axes),at=ends.join()
  if(sony(g.id))return n===13&&a>=6||at==='2,5'?'linux':'wire'
  if(brand(g.id)==='box')return a>=6?'linux-box':'odd'
  return at==='3,4'?'wire-sticks':at==='2,5'?'linux-sticks':'odd'
}
export const endsOf=g=>g?.mapping===''?Array.from({length:size(g.axes)},(_,i)=>i).filter(i=>i>1&&g.axes[i]===-1):[]
// g as the browser gives it, in one order: eighteen buttons with how far each is down, and four axes. `mem` belongs to this controller:
// a trigger that has not spoken yet reads 0, which would be half way down, so it counts only once it has been seen at rest.
export function plain(g,mem={}){
  mem.ends??=endsOf(g);mem.seen??={};const order=orderOf(g,mem.ends),b=Array(COUNT).fill(false),v=Array(COUNT).fill(0),axis=i=>num(g.axes?.[i])
  const put=(to,from)=>{if(to===undefined)return;const q=g.buttons?.[from],down=!!q?.pressed,far=Number.isFinite(q?.value)?Math.max(0,Math.min(1,q.value)):down?1:0;b[to]||=down||to>5&&to<8&&far>.3;v[to]=Math.max(v[to],far,down&&far===0?1:0)}
  const pull=(to,i)=>{const w=axis(i);if(w<-.5)mem.seen[i]=true;if(!mem.seen[i])return;const far=(w+1)/2;v[to]=Math.max(v[to],far);if(far>.3)b[to]=true}
  const n=Math.min(size(g.buttons),32),list=t=>{for(let i=0;i<n;i++)put(t[i],i)}
  let axes=[0,1,2,3]
  if(order==='standard')for(let i=0;i<Math.min(n,COUNT);i++)put(i,i)
  else if(order==='wire'||order==='wire-sticks'){order==='wire'?list(WIRE):list(PLAY.map((_,i)=>i));axes=[0,1,2,5];pull(6,3);pull(7,4);const h=g.axes?.[9];if(size(g.axes)>9&&Number.isFinite(h)&&h>=-1.01&&h<=1.01)for(const to of hats[Math.round((num(h)+1)*3.5)]){b[to]=true;v[to]=1}}
  else if(order==='linux'||order==='linux-box'||order==='linux-sticks'){list(order==='linux'?LINUX:order==='linux-box'?LINUX_BOX:PLAY.map((_,i)=>i));axes=[0,1,3,4];pull(6,2);pull(7,5);if(size(g.axes)>7)for(const [i,less,more] of [[6,14,15],[7,12,13]]){const w=axis(i),to=w<-.5?less:w>.5?more:-1;if(to>=0){b[to]=true;v[to]=1}}}
  else{list(PLAY.map((_,i)=>i));axes=Array.from({length:size(g.axes)},(_,i)=>i).filter(i=>!mem.ends.includes(i));mem.ends.slice(0,2).forEach((i,k)=>pull(6+k,i))}
  return {b,v,axes:[0,1,2,3].map(k=>axis(axes[k])),order}
}
// What a browser cannot promise about a list it did not name, in plain words. Nothing to say about the ones we know.
export const doubt=order=>/sticks$|^odd$/.test(order)?'This browser does not know your controller, so some buttons may be in other places. Chrome knows it.':''
