// The clear picture on a small stand-in for the page: what is on the glass, what Options and Every move have, and one button.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeClear} from './bare.page.mjs'
import {stand} from './arrive.mjs'
class El extends EventTarget{
  constructor(tag,id='',text='',attrs={}){super();const set=new Set;Object.assign(this,{tagName:tag.toUpperCase(),nodeName:tag.toUpperCase(),id,kids:[],up:null,attrs:{...attrs},disabled:false,hidden:false,display:'block'});if(text)this.textContent=text
    this.classList={add:c=>set.add(c),remove:c=>set.delete(c),contains:c=>set.has(c),toggle:(c,on=!set.has(c))=>{on?set.add(c):set.delete(c);return on},get all(){return [...set]}};Object.defineProperty(this,'className',{set:v=>{set.clear();for(const c of v.split(' '))set.add(c)},get:()=>[...set].join(' ')})}
  get childNodes(){return this.kids}get textContent(){return this.kids.map(k=>k.textContent).join('')}set textContent(t){this.kids=[{nodeName:'#text',textContent:String(t)}]}
  append(...k){for(const e of k){const n=typeof e==='string'?{nodeName:'#text',textContent:e}:e;n.up=this;this.kids.push(n)}}before(e){const u=this.up,i=u.kids.indexOf(this);e.up=u;u.kids.splice(i,0,e)}remove(){if(this.up)this.up.kids=this.up.kids.filter(k=>k!==this);this.up=null}
  setAttribute(k,v){this.attrs[k]=String(v)}getAttribute(k){return this.attrs[k]??null}hasAttribute(k){return k in this.attrs}
  all(){return this.kids.flatMap(k=>k.all?[k,...k.all()]:[])}
  fits(q){return q[0]==='#'?this.id===q.slice(1):q[0]==='.'?this.classList.contains(q.slice(1)):this.tagName===q.toUpperCase()}
  querySelectorAll(q){const p=q.split(' ');return this.all().filter(e=>{if(!e.fits(p.at(-1)))return false;let u=e.up;for(let i=p.length-2;i>=0;i--){while(u&&!u.fits(p[i]))u=u.up;if(!u)return false;u=u.up}return true})}querySelector(q){return this.querySelectorAll(q)[0]??null}
  focus(){doc.activeElement=this}click(){this.clicks=(this.clicks??0)+1;this.onclick?.()}
}
let doc,win,clock=0
function page({search='?enter',coarse=false,store=new Map}={}){
  const body=new El('body'),root=new El('html'),make=(up,tag,id,text,attrs)=>{const e=new El(tag,id,text,attrs);up.append(e);return e},stage=make(body,'main','stage'),free=make(stage,'section','free'),row=make(free,'div');row.className='row'
  const street=['Fight','All powers','Full duel'].map(t=>{const b=make(row,'button','',t);b.append(new El('small','','a key'));return b}),util=make(stage,'div','util'),acts=make(stage,'div','acts'),reins=make(stage,'div');reins.className='reins-row'
  for(const [id,t,a] of [['placesgo','Places'],['talkto','Chat',{'aria-expanded':'false'}],['tune','Music',{'aria-expanded':'false'}],['odd','Something new',{'aria-pressed':'true'}]])make(util,'button',id,t,a??{})
  for(const [t,k] of [['Beam','1'],['Guard','F']])make(acts,'button','',t).append(new El('small','',k));for(const [t,a] of [['Lock on',{'aria-pressed':'false'}],['Look',{'aria-expanded':'false'}]])make(reins,'button','',t,a)
  const menu=make(stage,'section','padmenu'),sheet=make(stage,'section','padsheet'),foot=make(sheet,'div');foot.className='padfoot';make(foot,'button','','Back');make(stage,'div','caption');for(const t of ['Go on','Places'])make(menu,'button','',t);body.classList.add('roam')
  doc={body,documentElement:root,activeElement:null,pointerLockElement:null,createElement:t=>new El(t),getElementById:id=>body.all().find(e=>e.id===id)??null,querySelectorAll:q=>body.querySelectorAll(q)}
  const frames=[],w=new EventTarget(),me={x:[0,0,0],v:[0,0,0],onFoot:true,hold:null,act:null,down:0},one={device:'keys',second:false,look:[0,0]},room={page:null,asked:[],calling:'',players:[1],player:()=>one,close(){room.page=null},open(n){room.page=n}},sent=[]
  win=Object.assign(w,{location:{search},innerWidth:1440,performance:{now:()=>clock},matchMedia:()=>({matches:coarse}),requestAnimationFrame:f=>frames.push(f),getComputedStyle:e=>({display:e.display})})
  win.chimera={me:0,padroom:room,door:{inside:true},shout:{talking:false},send:t=>sent.push(t),arena:{s:{f:[me],climb:{mood:'calm',wings:[false],atoms:[0],mode:['ground']}}}}
  const c=makeClear({doc,win,store:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}}),turn=(s=.05)=>{for(let k=0;k<Math.max(1,Math.round(s*20));k++){clock+=50;for(const f of frames.splice(0))f(clock)}}
  const press=(type,code,target=body)=>{const e=new Event(type);Object.assign(e,{code,key:code,repeat:false});Object.defineProperty(e,'target',{value:target});w.dispatchEvent(e)}
  turn(.1);return {c,turn,press,me,one,room,sent,street,store,body,on:k=>body.classList.contains(k),law:win.chimera.arena.s.climb,line:()=>{const l=doc.getElementById('clearline');return l?.classList.contains('on')?l.textContent:''}}
}
test('with keys the glass is clear, G shows the powers while it is down, and a fight shows the bars',()=>{
  const p=page();assert.ok(p.on('clear'));assert.ok(!p.on('clear-powers'));p.press('keydown','KeyG');p.turn();assert.ok(p.on('clear-powers'));p.press('keyup','KeyG');p.turn();assert.ok(!p.on('clear-powers'))
  p.law.mood='fight';p.turn();assert.ok(p.on('clear-bars'));p.law.mood='calm';p.turn();assert.ok(!p.on('clear-bars'))
})
test('a G in the words you write shows nothing, and L2 does',()=>{const p=page();p.press('keydown','KeyG',new El('input'));p.turn();assert.ok(!p.on('clear-powers'));p.one.device='play';p.one.second=true;p.turn();assert.ok(p.on('clear-powers'));p.room.page='menu';p.turn();assert.ok(!p.on('clear-powers'),'not over Options')})
test('fingers keep theirs. A controller in their hands clears it, and so does a key',()=>{const p=page({coarse:true});assert.ok(!p.on('clear'));p.one.device='play';p.turn();assert.ok(p.on('clear'));p.one.device='touch';p.turn();assert.ok(!p.on('clear'));p.press('keydown','KeyW');p.turn();assert.ok(p.on('clear'))})
test('a tournament and the check of a controller keep the page they had',()=>{for(const search of ['?family=side','?crowd=10&each','?pad=check','?you=reemy&rival=wizard&duel']){const p=page({search});assert.ok(!p.on('clear'),search);assert.deepEqual(p.c.rest(()=>{},[]),[])}})
test('Options has what people in the street do, and every button that left the picture, once',()=>{
  const p=page(),shut=()=>p.room.close();assert.deepEqual(p.c.fights(shut).map(r=>r[1]),['Fight','All powers','Full duel']);p.room.page='menu';p.c.fights(shut)[2][3]();assert.equal(p.street[2].clicks,1);assert.equal(p.room.page,null,'the fight has to run to hear it')
  p.law.mood='fight';assert.equal(p.c.fights(shut)[0][1],'Stop fighting');const rest=p.c.rest(shut,['on','places','chat']);assert.deepEqual(rest.map(r=>r.slice(0,3)),[['eye-0','Lock on',''],['eye-1','How looking feels',''],['showme','Show me the buttons','Off'],['off-tune','Music',''],['off-odd','Something new','On']]);rest[3][3]();assert.equal(doc.activeElement.id,'tune','so that you see the panel it opens')
  p.room.page='menu';rest[0][3]();assert.equal(doc.body.querySelectorAll('.reins-row button')[0].clicks,1);assert.equal(p.room.page,null)
  p.one.device='play';assert.deepEqual(p.c.rest(shut,[]).map(r=>r[1]).filter(t=>/Lock|look/.test(t)),['Lock on'],'with a controller too')
})
test('Show me the buttons brings everything back, stays, and the help begins again',()=>{
  const store=new Map,p=page({store});p.me.v=[4,0,0];p.turn();p.me.v=[0,0,0];assert.deepEqual(p.c.help.done,['walk']);const flip=q=>q.c.rest(()=>{},[]).find(r=>r[0]==='showme')[3]();flip(p);p.turn();assert.ok(!p.on('clear'));assert.equal(p.c.hint('thing'),undefined);assert.ok(!p.c.help.done.includes('walk'),'walking is explained again')
  const again=page({store});assert.ok(!again.on('clear'));flip(again);again.turn();assert.ok(again.on('clear'))
})
test('the one line comes, and goes for good once you did it',()=>{const store=new Map,p=page({store});p.turn(3);assert.equal(p.line(),'W A S D to walk');p.me.v=[4,0,0];p.turn(.2);p.me.v=[0,0,0];assert.equal(p.line(),'');assert.equal(page({store}).c.help.done[0],'walk')})
test('no line on the way in, while a page is open or while somebody speaks',()=>{const p=page();p.room.page='menu';p.turn(4);assert.equal(p.line(),'');p.room.page=null;win.chimera.shout.talking=true;p.turn(4);assert.equal(p.line(),'');win.chimera.shout.talking=false;win.chimera.door.inside=false;p.turn(4);assert.equal(p.line(),'')})
test('Every move has your powers and the camera, once, and its buttons do what the page did',()=>{
  const p=page();p.room.page='sheet';p.turn(.3);const more=doc.body.querySelectorAll('.clearmore');assert.equal(more.length,1);const t=more[0].textContent;for(const k of ['1Beam','FGuard','Lock on','How looking feels'])assert.ok(t.includes(k),k+' in '+t)
  const b=more[0].querySelectorAll('button')[0];b.click();assert.equal(p.room.page,null);assert.equal(doc.body.querySelectorAll('.reins-row button')[0].clicks,1)
})
test('one button: a move opens Options, the light walks, and the next press takes the lit line',()=>{
  const p=page();win.chimera.send('one: fight');assert.equal(p.street[0].clicks,1);win.chimera.send('strike');assert.deepEqual(p.sent,['strike']);win.chimera.send('one: options');assert.equal(p.room.page,'menu');p.turn();assert.equal(doc.activeElement.textContent,'Go on');p.turn(1.3);assert.equal(doc.activeElement.textContent,'Places')
  const places=doc.activeElement;win.chimera.send('strike');assert.equal(places.clicks,1);assert.deepEqual(p.sent,['strike'],'the press went to Options and not into the fight');p.room.page=null;p.turn();win.chimera.send('beam');assert.deepEqual(p.sent,['strike','beam'])
})
test('a fault gives everything back',()=>{const p=page();assert.ok(p.on('clear'));const warn=console.warn;console.warn=()=>{};delete win.chimera.arena.s.f[0];p.turn();console.warn=warn;assert.ok(!p.on('clear'));assert.equal(p.c.hint('thing'),undefined)})
test('on the quay your camera turns only as far as it must to have room at its back, and looks where the view is open',()=>{
  const spot=[0,4,0],none=()=>false,level=()=>-.16;assert.equal(stand({spot,yaw:1,solid:none,tilt:level}),1)
  const steep=a=>Math.abs(Math.atan2(Math.sin(a-1),Math.cos(a-1)))<.5?-.85:-.16,a=stand({spot,yaw:1,solid:none,tilt:steep});assert.ok(steep(a)>-.2,`${a}`);assert.ok(Math.abs(a-1)<.75,`${a}`)
  const post=p=>p[0]>3&&p[0]<5&&Math.abs(p[2])<1.6,b=stand({spot,yaw:Math.PI/2,solid:post,tilt:level});assert.ok(Math.abs(b-Math.PI/2)>.3,`not with its nose at a wall: ${b}`)
})
test('while you only watch, the one at the controls is not you: nothing counts as done, and nobody explains anything',()=>{
  const p=page();win.chimera.arena.s.minds=[true];p.me.v=[4,0,0];p.turn(5);assert.deepEqual(p.c.help.done,[]);assert.equal(p.line(),'');win.chimera.arena.s.minds=[false];p.turn(.2);assert.deepEqual(p.c.help.done,['walk'],'and now it is')
})
