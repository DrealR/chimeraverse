// alive@1, part A: one moment, five people. Invented moments, a fake page and a fake pen. The real page is in alive.door.test.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {LINES} from './voices.mjs'
import {EACH,HOUR,OLD,QUIET,ROW,SHOW,SILENCE,WAIT,begin,lasts,note,pick,remember,rowsOf} from './law.mjs'
import {eyeOf,makeVoice,open} from './show.mjs'
import {makeFeat} from '../feat-line/show.mjs'
import {FLOOR} from '../feat-line/law.mjs'
import {lineup} from '../books/company.mjs'
import {hits} from '../feat-line/place.mjs'

const WET=LINES.filter(l=>l.on.event==='splash') // the one moment, five people
const DT=1/120,yes=()=>true,no=()=>false
const splash=(by,extra)=>({type:'splash',by,...extra}),fling=(by,to)=>({type:'fling',by,to})
// Plays a list of [t, events] through the desk at 10 looks a second and keeps what it said.
function say(list,{end=60,memory=remember(),can=yes,seen=yes,hold=no,shut=no,gone=no,desk=begin(),table=LINES}={}){
  const out=[],rows=list.map(([t,...e])=>[Math.round(t*10),e])
  for(let k=0;k<=end*10;k++){const t=k/10,was=desk.card
    desk=note(desk,t,rows.filter(r=>r[0]===k).flatMap(r=>r[1]),table)
    desk=pick(desk,{t,memory,can,seen,gone,hold:hold(t),shut:shut(t)},table);memory.clock+=.1
    if(desk.card&&desk.card.key!==was?.key){out.push(desk.card);memory.lines[desk.card.id]=memory.seats[desk.card.by]=memory.clock}}
  return {out,ids:out.map(c=>c.id),desk,memory}
}

test('the words: ours, short, once each, for somebody who sits there, on something that happens',()=>{
  const source=['../../sea.mjs','../../arena.mjs','./staff.mjs'].map(n=>new URL(n,import.meta.url)).filter(u=>existsSync(u)).map(u=>readFileSync(u,'utf8')).join('\n')
  assert.equal(WET.length,5)
  assert.equal(new Set(LINES.map(l=>l.say)).size,LINES.length);assert.equal(new Set(LINES.map(l=>l.id)).size,LINES.length)
  for(const l of LINES){
    assert.ok(l.say.split(' ').length<=9,l.say);assert.doesNotMatch(l.say,/[-–—"]/,l.say)
    assert.notEqual(l.seat,15)
    for(const e of [l.on.event,...(l.on.after?.events??[])])assert.ok(source.includes(`say('${e}'`),e+' is an event of the match')
    const book=lineup.find(p=>p.i===l.seat);if(book)assert.equal(book.name,l.name)
  }
  assert.ok(LINES.some(l=>lineup.some(p=>p.i===l.seat)),'and at least one of them is a visitor from a book')
})

test('two rows of about the same length, broken at the end of a sentence where there is one',()=>{
  const rows=Object.fromEntries(LINES.map(l=>[l.seat,rowsOf(l.say)]))
  assert.deepEqual(rows[26],['At last.','A sensible street.']);assert.deepEqual(rows[18],['Wet wings.','Nobody look.'])
  assert.deepEqual(rows[29],['Nobody invited','me in here.']);assert.deepEqual(rows[25],['Hello, ocean.','Just visiting.'])
  assert.deepEqual(rows[27],['Splendid! So I','met Little John.'],'the sentence would make a row of 21')
  for(const [a,b] of Object.values(rows))assert.ok(Math.max(a.length,b.length)<=ROW+(/[.!?]$/.test(a)?2:0),a+' | '+b)
  assert.equal(ROW,16);assert.equal(Object.values(rows).filter(r=>Math.max(...r.map(x=>x.length))<=ROW).length,LINES.length-1,'only one of them needs the two letters more')
  assert.deepEqual([...rowsOf('Splash')],['Splash',''])
})

test('true: each line when it happened to them, and not a word at the near miss',()=>{
  const near={ // the same moment with one thing wrong
    'nemo-splash':[[[10,splash(25,{to:26})]],[[10,{type:'surface',by:26}]],[[10,fling(3,26)]]],
    'count-splash':[[[10,splash(28)]],[[10,{type:'skip',by:29}]]],
    'surge-splash':[[[10,splash(17)]],[[10,fling(1,18)]]],
    'achilles-splash':[[[10,splash(25)]],[[5,fling(3,25)],[10,splash(25)]],[[9,fling(25,3)],[10,splash(25)]],[[9,fling(3,27)],[10,splash(25)]],[[10,splash(25)],[11,fling(3,25)]]],
    'robin-splash':[[[10,splash(27)]],[[5,fling(3,27)],[10,splash(27)]],[[9,fling(27,3)],[10,splash(27)]]]
  }
  for(const l of WET){
    const hit=l.on.after?[[8,fling(3,l.seat)],[10,splash(l.seat)]]:[[10,splash(l.seat)]],r=say(hit)
    assert.deepEqual(r.ids,[l.id]);const c=r.out[0]
    assert.ok(c.t-10>=WAIT-1e-9&&c.t-10<WAIT+.11,'the first word .35 s after it: '+c.t);assert.equal(c.until,c.t+lasts(l.say));assert.equal(c.by,l.seat);assert.equal(c.say,l.say)
    for(const miss of near[l.id])assert.deepEqual(say(miss).ids,[],l.id+' '+JSON.stringify(miss))
  }
})

test('one mouth: one line at a time, twelve seconds of silence, one for each seat in a round, nothing saved up',()=>{
  assert.deepEqual(say([[10,splash(26)],[11,splash(29)]]).ids,['nemo-splash'],'the second one is over before the silence is')
  assert.deepEqual(say([[10,splash(26)],[22,splash(29)]]).ids,['nemo-splash'],'still silent')
  const two=say([[10,splash(26)],[26,splash(29)]]);assert.deepEqual(two.ids,['nemo-splash','count-splash']);assert.ok(two.out[1].t-two.out[0].until>=SILENCE)
  assert.deepEqual(say([[10,splash(26)],[40,splash(26)]]).ids,['nemo-splash']);assert.equal(EACH,1)
  // Nobody could see it, then somebody can: within two seconds it is still true, later it is not.
  for(const [at,n] of [[11.5,1],[12.5,0]]){let now=0;assert.equal(say([[10,splash(26)]],{seen:()=>now>=at,hold:t=>{now=t;return false}}).ids.length,n)}
  assert.equal(OLD,2)
})

test('never at the start, at the end, or while the glass belongs to something else; and it leaves with its speaker',()=>{
  assert.deepEqual(say([[3,splash(26)]]).ids,[]);assert.deepEqual(say([[5.5,splash(26)]]).out.map(c=>c.t>=QUIET),[true])
  assert.deepEqual(say([[10,splash(26)]],{hold:yes}).ids,[]);assert.deepEqual(say([[10,splash(26)]],{shut:yes}).ids,[])
  assert.deepEqual(say([[10,splash(26)]],{can:no}).ids,[]);assert.deepEqual(say([[10,splash(26)]],{seen:no}).ids,[])
  assert.equal(say([[10,splash(26)]],{end:11.5,hold:t=>t>11}).desk.card?.id,'nemo-splash','the last blow close by: what stands may finish')
  assert.equal(say([[10,splash(26)]],{end:11.5,shut:t=>t>11}).desk.card,null,'the bell: it is gone at once')
  let now=0;const left=say([[10,splash(26)]],{end:11.2,hold:t=>{now=t;return false},gone:()=>now>11}).desk.card
  assert.ok(left&&left.until<11.4,'out or caught: it goes softly and early')
})

test('two at the same moment: who was silent longest, then the shorter line',()=>{
  assert.deepEqual(say([[10,splash(26),splash(29),splash(18)]]).ids,['surge-splash'])
  const m=remember();m.clock=9e3;m.seats[18]=8e3;m.seats[29]=6e3;m.seats[26]=7e3
  assert.deepEqual(say([[10,splash(26),splash(29),splash(18)]],{memory:m}).ids,['count-splash'])
  assert.deepEqual(say([[10,splash(26),splash(29)]],{can:i=>i!==29}).ids,['nemo-splash'],'and whoever cannot speak does not take the turn')
})

test('twenty busy rounds: one at a time, silence between, no line twice in an hour, four a minute at most',()=>{
  const memory=remember();let dice=7,at=0;const roll=()=>(dice=dice*16807%2147483647)/2147483647,all=[]
  for(let round=0;round<20;round++){
    const list=[];for(let k=0;k<60;k++){const t=roll()*180,seat=[18,25,26,27,29][roll()*5|0];if(roll()<.5)list.push([Math.max(0,t-1),fling(3,seat)]);list.push([t,splash(seat)])}
    const r=say(list,{end:180,memory,hold:t=>t>170});for(const c of r.out)all.push({...c,at:at+c.t,round});at+=180.1
  }
  assert.ok(all.length>=5,all.length+' lines')
  for(let i=0;i<all.length;i++){const c=all[i];assert.ok(c.t>=QUIET&&c.t<=170,'start '+c.t)
    for(const o of all.slice(i+1)){assert.ok(o.at-c.at>=SHOW+(o.round===c.round?SILENCE:0)-1e-6);if(o.id===c.id)assert.ok(o.at-c.at>=HOUR-1,`${c.id} again after ${o.at-c.at} s`)}}
  assert.equal(new Set(all.map(c=>c.id)).size,5,'and each of the five was heard');assert.ok(all.length/(at/60)<=4)
})

// A lens that looks from `eye` towards -z.
const lensAt=eye=>p=>{const w=eye[2]-p[2];return {x:(p[0]-eye[0])/w*1.6,y:(p[1]-eye[1])/w*2.8,w}}
test('where the lens stands is read back from how it draws, and stone between hides whoever speaks',()=>{
  const eye=[12,40,30],p=[3,20,-10],got=eyeOf(lensAt(eye),p);got.forEach((v,k)=>assert.ok(Math.abs(v-eye[k])<1e-6,got.join(' ')))
  assert.equal(eyeOf(q=>({x:q[0],y:q[1],w:1}),p),null,'a lens without depth cannot be told')
  assert.equal(open(()=>false,eye,p),true);assert.equal(open((x,y,z)=>z>9&&z<11,eye,p),false);assert.equal(open((x,y,z)=>z<-10,eye,p),true)
})

// ---- the glue, on a fake page
const body=(i,x)=>({i,x:[...x],v:[0,0,0],out:false,within:-1,down:0,knock:null,flung:null,hold:null,heldBy:[],seam:null,jumped:null,size:1,side:Math.floor(i/3)})
function match(){
  const names={18:'Surge Drake',25:'Achilles',26:'Captain Nemo',27:'Robin Hood',29:'The Count'}
  const g={many:30,flight:null,result:null,tape:[],seat:-1,people:Array.from({length:30},(_,i)=>({name:names[i]??'Pilot '+i})),s:{tick:0,time:0,f:Array.from({length:30},(_,i)=>body(i,[(i-26)*30,50,0])),beams:[],events:[],grid:null}}
  g.step=(...e)=>{g.s.tick++;g.s.time=g.s.tick*DT;g.s.events=e};return g
}
const look=g=>({project:p=>({x:p[0]/60,y:(p[1]-50)/-34,w:1}),at:i=>g.s.f[i].x,w:1280,h:720})
function page(){
  const mk=tag=>({tag,children:[],style:{},textContent:'',dataset:{},append(...c){this.children.push(...c)},remove(){this.removed=true},setAttribute(k,v){this[k]=v},getBoundingClientRect:()=>({left:0,top:0,right:0,bottom:0,width:0,height:0})})
  const stage={...mk('div'),clientWidth:1280,clientHeight:720,getBoundingClientRect:()=>({left:0,top:0,right:1280,bottom:720,width:1280,height:720})}
  return {stage,doc:{createElement:mk,head:mk('head'),querySelectorAll:()=>[],getElementById:()=>stage}}
}
const inkPen=()=>{const calls=[];return {calls,font:'',save(){},restore(){},strokeText(){},measureText:s=>({width:s.length*18}),fillText(s,x,y){calls.push({s,x,y,font:this.font,colour:this.fillStyle,alpha:this.globalAlpha})}}}
// Plays `secs` from second 8 with a page and one picture of the stream; `at` steps carry events. voice: with or without the desk.
function run({voice=true,events={},secs=8,touch=()=>{},page:onPage=true,air=true,from=8}={}){
  const {doc,stage}=page(),g=match(),desk=voice?makeVoice({doc,stage}):null,feat=makeFeat(voice?{doc,stage,voice:desk}:{doc,stage}),L=look(g),pen=inkPen(),film=[]
  g.s.tick=from/DT
  for(let k=0;k<secs/DT;k++){
    touch(g,k*DT);g.step(...(events[k]??[]));feat.hear(g)
    if(k%2)continue
    if(onPage)feat.draw({project:L.project},L.at,{eye:[0,0,0]},DT*2,[],()=>false)
    pen.calls.length=0;if(air)feat.paint(pen,{...L,blocks:[],id:'kick',t:g.s.time,quiet:!!g.quiet})
    const el=stage.children.find(c=>c.id==='feat-line')
    film.push({t:g.s.time,page:el&&+(el.style.opacity??0)>0?el.children.map(c=>c.textContent).join(' '):null,left:el?.style.left,cls:el?.className??'',o:+(el?.style.opacity??0),air:pen.calls.map(c=>({...c})),heard:stage.children.find(c=>c.id==='voice-said')?.textContent??''})
  }
  assert.equal(desk?.fault??null,null,'nothing went wrong unseen')
  return {film,g,feat,desk,stage,doc}
}
const NEMO='At last. A sensible street.'

test('he falls in, and the page and the stream show his line with his name, low in the middle, for as long as it takes to read',()=>{
  const {film,stage,feat}=run({events:{120:[splash(26)]}}),on=film.filter(f=>f.page),air=film.filter(f=>f.air.length)
  assert.ok(on.length&&air.length);assert.ok(on.every(f=>f.page===NEMO&&f.cls==='voice'));assert.ok(air.every(f=>f.air.map(c=>c.s).join(' ')==='Captain Nemo '+NEMO))
  assert.ok(Math.abs(on[0].t-(9+WAIT))<.05,'first word at '+on[0].t);const long=on.at(-1).t-on[0].t;assert.ok(long>lasts(NEMO)-.1&&long<=lasts(NEMO)+.02,long+' s')
  assert.ok(Math.abs(on[0].t-air[0].t)<.05)
  const c=air[60].air;assert.deepEqual(c.slice(1).map(x=>x.colour),['#fff2cb','#fff2cb'],'one voice, one colour');assert.ok(c.slice(1).every(x=>x.font.includes('36px')&&/780/.test(x.font)),c[1].font)
  assert.ok(/22px/.test(c[0].font),'the name is small: '+c[0].font);assert.ok(c[0].x<c[1].x&&c[1].y>500&&c[2].y<620,'in front, low')
  assert.equal(on[40].heard,'Captain Nemo: '+NEMO,'whoever listens hears whose it is');assert.equal(film.at(-1).heard,'')
  assert.equal(stage.children.filter(c=>c.id==='feat-line').length,1);assert.ok(feat.speaks('kick')&&!feat.speaks('x'))
  // it comes and goes softly
  for(let i=1;i<film.length;i++)assert.ok(Math.abs(film[i].o-film[i-1].o)<.13,`a jump of ${film[i].o-film[i-1].o}`)
})

test('without the desk nothing of this is there, and a flight card looks as it did',()=>{
  const off=run({voice:false,events:{120:[splash(26)]}});assert.ok(off.film.every(f=>!f.page&&!f.air.length));assert.equal(off.stage.children.length,0);assert.equal(off.feat.speaks('kick'),false)
  const a=fly(false),b=fly(true);assert.deepEqual(b,a);assert.ok(a.some(r=>/m\/s/.test(r[0]??'')&&r[3].length),'and at least one flight card was up')
})

// He flies faster than anybody so far, and the lens goes with him. splashAt: the step at which he also touches the water.
function fly(voice,splashAt=-1){
  const {doc,stage}=page(),g=match(),feat=makeFeat(voice?{doc,stage,voice:makeVoice({doc,stage})}:{doc,stage}),L={...look(g),project:p=>({x:(p[0]-g.s.f[26].x[0])/60,y:(p[1]-50)/-34,w:1})},pen=inkPen(),out=[]
  g.s.tick=960
  for(let k=0;k<900;k++){
    if(k>6&&k<=6+240)g.s.f[26].x=[g.s.f[26].x[0]+FLOOR*2*DT,50,0]
    g.step(...(k===splashAt?[splash(26)]:[]));feat.hear(g);feat.draw({project:L.project},L.at,{eye:[0,0,0]},DT,[],()=>false);pen.calls.length=0;feat.paint(pen,{...L,blocks:[],id:'kick',t:g.s.time})
    const el=stage.children.find(c=>c.id==='feat-line');out.push([el?.children.map(c=>c.textContent).join('|'),{...el?.style},el?.className??'',pen.calls.map(c=>({...c}))])
  }
  return out
}
test('two lines of the same kind never share a glass: no flight card while a voice stands and is silent after, no voice under a flight card',()=>{
  const shown=rows=>[...new Set(rows.filter(r=>+(r[1].opacity??0)>0).map(r=>r[0]))],a=fly(false),up=a.findIndex(r=>+(r[1].opacity??0)>0)
  assert.ok(up>100,'the flight card comes at step '+up);assert.ok(shown(a).every(s=>/m\/s/.test(s)))
  assert.deepEqual(shown(fly(true,up-90)),['At last.|A sensible street.'],'he spoke half a second earlier')
  assert.deepEqual(shown(fly(true,up)),shown(a),'the card was there first')
})

test('who may not speak is silent: out, caught, on the ground, inside, played by somebody, somebody else in the seat, nobody in the picture',()=>{
  const ev={120:[splash(26)]},said=o=>run({events:ev,...o}).film.some(f=>f.page||f.air.length)
  assert.ok(said({}))
  assert.ok(!said({touch:g=>{g.s.f[26].out=true}}));assert.ok(!said({touch:g=>{g.s.f[26].heldBy=[3]}}));assert.ok(!said({touch:g=>{g.s.f[26].down=1}}));assert.ok(!said({touch:g=>{g.s.f[26].within=3}}))
  assert.ok(!said({touch:g=>{if(!g.tape.length)g.tape.push([1,26,{move:[0,0,0]}],[2,26,null])}}),'a person had this seat a moment ago')
  assert.ok(!said({touch:g=>{g.people[26].name='Reemy'}}));assert.ok(!said({touch:g=>{g.people[26].own=true}}))
  assert.ok(!said({touch:g=>{g.s.f[26].x[0]=900}}),'not in the picture')
})

test('the glass belongs to something else: bell, result, the way to the next world, the last pair, a spell on that camera',()=>{
  const ev={120:[splash(26)]},said=o=>run({events:ev,...o}).film.some(f=>f.page||f.air.length)
  for(const set of [g=>{g.bell=true},g=>{g.result={}},g=>{g.flight={}},g=>{for(const f of g.s.f)f.out=![24,26,27].includes(f.i)}])assert.ok(!said({touch:set}))
  assert.ok(said({touch:g=>{for(const f of g.s.f)f.out=![24,25,26,27,28].includes(f.i)}}),'two against three is not the last blow')
  const quiet=run({events:ev,touch:g=>{g.quiet=true}});assert.ok(quiet.film.every(f=>!f.air.length&&!f.page),'the stream shows a spell: the page behind it does not talk either')
  assert.ok(run({events:ev,air:false}).film.some(f=>f.page),'a page of its own does')
})

test('it reads the match and writes nothing: every write is refused and the line still comes; and it never throws',()=>{
  const g=match(),{doc,stage}=page(),desk=makeVoice({doc,stage}),mute=o=>new Proxy(o,{set(){throw Error('write')},defineProperty(){throw Error('write')},deleteProperty(){throw Error('write')},get(t,k){const v=t[k];return v&&typeof v==='object'?mute(v):v}})
  g.s.tick=960;let n=0;for(let k=0;k<240;k++){g.step(...(k===60?[splash(26)]:[]));desk.glass('page',{...look(g),t:g.s.time});desk.hear(mute(g));if(desk.card('page',g.s.time))n++}
  assert.equal(desk.fault,null);assert.ok(n>60,n+' steps with a line')
  for(const bad of [null,{},{many:30},{many:30,s:{}},{many:30,s:{f:[null],time:9,events:[null,{}]}},{many:30,s:{f:[],time:NaN}}])assert.doesNotThrow(()=>desk.hear(bad))
})


// ---- one place, as films do it. The page's clock runs 37 s ahead of the match's in each of these.
const CARDS=k=>[[24,22,500,152],[924,0,1280,275],[24,520,480,700],[492,630,938,696],[990,655,1254,690]].map(([l,t,r,b])=>({left:l*k,top:t*k,right:r*k,bottom:b*k}))
// cut: the step from which the lens looks far away from him. walk: steps at which another body stands on him.
function film({cut=Infinity,w=1280,h=720,events={120:[splash(26)]},touch=()=>{},secs=8}={}){
  const real=performance.now.bind(performance);let g,step=0
  performance.now=()=>((g?.s.time??0)+37)*1000
  try{
    const {doc,stage}=page(),desk=makeVoice({doc,stage}),feat=makeFeat({doc,stage,voice:desk}),pen=inkPen(),out=[];g=match();g.s.tick=8/DT
    const project=p=>({x:(p[0]+(step>=cut?5000:0))/60,y:(p[1]-50)/-34,w:1}),L={project,at:i=>g.s.f[i].x,w,h}
    for(step=0;step<secs/DT;step++){
      touch(g,step);g.step(...(events[step]??[]));feat.hear(g);if(step%2)continue
      pen.calls.length=0;feat.paint(pen,{...L,blocks:CARDS(w/1280),id:'kick'})
      out.push({step,t:g.s.time,words:pen.calls.map(c=>c.s).join(' '),calls:pen.calls.map(c=>({...c}))})
    }
    assert.equal(desk.fault,null);return out
  }finally{performance.now=real}
}
const runs=f=>f.reduce((all,x,i)=>{if(!x.words)return all;if(f[i-1]?.words===x.words)all.at(-1).push(x);else all.push([x]);return all},[])
const whole=(f,say=NEMO)=>{const r=runs(f);assert.equal(r.length,1,'shown '+r.length+' times');const long=r[0].at(-1).t-r[0][0].t;assert.ok(long>lasts(say)-.06&&long<=lasts(say),'stood '+long.toFixed(2)+' s of '+lasts(say));return r[0]}
test('how long a line stands: .8 s and .06 for each sign, 1.8 at least, 4 at most',()=>{
  assert.equal(lasts('No.'),1.8);assert.ok(Math.abs(lasts('Nobody invited me in here.')-2.36)<1e-9);assert.equal(lasts('x'.repeat(90)),4)
})
test('it stays up without a gap through a camera cut, and does not move',()=>{
  const r=whole(film({cut:200}));assert.equal(new Set(r.map(x=>x.calls[1].x+' '+x.calls[1].y)).size,1,'one place')
})
test('never twice: somebody stands on him and leaves, he splashes again, and it was shown once',()=>{
  whole(film({secs:40,events:{120:[splash(26)],2000:[splash(26)]},touch:(g,k)=>{g.s.f[24].x=k>220&&k<260?[...g.s.f[26].x]:[-60,50,0]}}))
})
test('one at a time: somebody else splashes while it stands; one line, its full length, and the second is dropped',()=>{
  const f=film({events:{120:[splash(26)],200:[splash(29)]},touch:g=>{g.s.f[29].x=[0,50,0]},secs:24});whole(f)
})
test('inside the picture and clear of the cards, at 1280 x 720 and at 1920 x 1080',()=>{
  for(const [w,h] of [[1280,720],[1920,1080]]){
    const k=w/1280,r=whole(film({w,h})),c=r[40].calls
    for(const d of c){const px=+d.font.match(/(\d+(\.\d+)?)px/)[1],box={left:d.x,top:d.y,right:d.x+d.s.length*18,bottom:d.y+px}
      assert.ok(box.left>=0&&box.right<=w&&box.bottom<=h*.87&&box.top>=h*.65,w+': '+JSON.stringify(box))
      for(const b of CARDS(k))assert.ok(!hits(box,null,b),w+': '+d.s+' over a card')}
  }
})
test('nobody in the picture: no line; a small speaker in the picture: a line',()=>{
  assert.equal(runs(film({cut:0})).length,0);whole(film({touch:g=>{g.s.f[26].size=.1}}))
})

// ---- only a face is kept free. ON is where a head would sit under the words.
const ON=[5.6,70.3,0],facing=till=>film({touch:g=>{g.s.f[24].x=g.s.time<till?[...ON]:[-60,50,0]}})
test('a face where the words would stand: the line waits for it to leave, then stands its whole length',()=>{
  const r=whole(facing(9.9));assert.ok(r[0].t>=9.9&&r[0].t<10,'first word at '+r[0].t)
})
test('a face that stays there for more than a second: the line is dropped',()=>{
  assert.equal(runs(facing(30)).length,0)
})
