import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {listen,answer,tell,row,lawRow} from './talk.mjs'
import {laws,says} from './clash.mjs'
import {arena} from './arena.mjs'
const go=(t,to,here=0)=>assert.deepEqual(listen(t,here),{kind:'go',to},t)

test('a place is understood however people type it',()=>{
  for(const t of ['Lantern Reach','go to lantern reach','yo take us to Lantern Reach!!','take me to the lanterns 🔥','fly to LANTERN'])go(t,1)
  for(const t of ['bell deep','can we go to Bell Deep?','Bell'])go(t,2)
  go('take us home',0,2);go('leave orbit',1);go('go to space',2,1);go('show me the super atom',1)
  assert.equal(listen('spark city',0).kind,'here')
})
test('no means no, with or without hidden letters',()=>{
  for(const t of ["don't go to lantern","do\u200bn't go to Bell Deep",'dont leave orbit','never mind the planet','stop'])assert.equal(listen(t).kind,'stay',t)
})
test('moves still work, and a question about a move is a question',()=>{
  assert.equal(listen('slam down').act.stroke.length>1,true);assert.equal(listen('guard').act.guard,.45);assert.equal(listen('beam').act.power,'beam')
  assert.deepEqual(listen('how does the beam work'),{kind:'law',name:'beam'});assert.deepEqual(listen('what is gravity here?'),{kind:'law',name:'pull'});assert.equal(listen('why').kind,'last')
})
test('ask what decides a blow and the Rattle rule itself is shown',()=>{
  for(const t of ['what decides a blow?','show me the rattle rule','why did they clash'])assert.deepEqual(listen(t),{kind:'law',name:'blow'},t)
  const x=row({name:'blow',in:[5,1],out:3,code:lawRow('blow').code,says:says.blow});assert.equal(x.call,'blow(5, 1)');assert.equal(x.out,'3, spring')
})
test('nonsense, blanks, very long lines and markup are safe',()=>{
  for(const t of ['','   ','🔥🔥🔥','asdf qwer','x'.repeat(9000),'<img src=x onerror=alert(1)>',null,undefined,{},42]){const m=listen(t);assert.equal(typeof answer(m),'string');assert.ok(answer(m).length<220)}
})
test('every answer is a full sentence, for every kind',()=>{
  for(const t of ['bell','home','stop','watch','let me play','where are we what world','why','what is push','help','up cut','guard','step','chase','zzz'])assert.match(answer(listen(t),{here:0}),/[.?!)]$/,t)
  for(const name of Object.keys(laws)){assert.equal(answer({kind:'law',name}),says[name]);assert.match(lawRow(name).code,name==='blow'?/^pub fn blow/:/=>/)}
})
test('a real fight tells itself, and each line shows laws that really ran',()=>{
  const a=arena({seed:4,minds:[true,true]});let told=0,shown=0
  for(let i=0;i<120*20;i++){a.step([null,null]);for(const e of a.s.events){const rows=a.s.glass.rows.filter(r=>r.tick===a.s.tick),t=tell(e,{rows});if(!t)continue;told++;assert.ok(!/undefined|NaN|null/.test(t.say),t.say)
    for(const r of rows){const x=row(r);shown++;assert.ok(!/undefined|NaN/.test(x.call+x.out+x.code),x.call);assert.equal(x.says,says[r.name])}}}
  assert.ok(told>8,'told '+told);assert.ok(shown>10,'shown '+shown)
})
test('a question is answered, never obeyed',()=>{
  for(const [t,m] of [['why did my guard not spring?',{kind:'law',name:'spring'}],['what is the super atom?',{kind:'heart'}],['what does the space bar do?',{kind:'how',what:'rise'}],['how do I guard?',{kind:'how',what:'guard'}],['how do I strike?',{kind:'how',what:'strike'}],['Nice! how do i go to Bell Deep',{kind:'how',what:'place'}],['hey what is Lantern Reach?',{kind:'world',to:1}],['how can I throw stuff',{kind:'how',what:'hurl'}]]){assert.deepEqual(listen(t,0),m,t);assert.match(answer(m,{here:0}),/[.?!)]$/)}
})
test('"not" cancels the order beside it and nothing else',()=>{
  for(const t of ['not bad, take me to Bell Deep','not bad take me to Bell Deep',"don't go to Lantern, go to Bell Deep",'Take me to Bell Deep, not Lantern'])go(t,2)
  assert.equal(listen("I'm not sure").kind,'none');assert.equal(listen('do not guard').kind,'stay');assert.equal(listen('stop playing').kind,'watch')
})
test('asking politely is still asking for it',()=>{go('can we go to Bell Deep?',2);go('how about Lantern Reach?',1);go('could you take me to the lanterns please?',1);assert.equal(listen('can you guard?').kind,'move')})
test('the questions people ask first get a real answer',()=>{
  for(const [t,k] of [['who are you?','who'],['are you an AI?','who'],["who's winning?",'score'],['did I win?','score'],['which world is this?','where'],['does it have sound','how'],['can I fight you','play'],['how about a beam','move']])assert.equal(listen(t).kind,k,t)
  assert.equal(answer({kind:'score'},{wins:[2,1]}),'Rounds won: Aster 2, Oro 1.');assert.match(answer({kind:'who'}),/rules, not a model/)
})

test('held light has its own words, and they are told apart from a strike',()=>{
  for(const [t,f] of [['push harder!',a=>a.lean>1],['ease off',a=>a.lean<1&&a.lean>0],['send it up',a=>a.tilt[1]===1],['let go',a=>a.lean===false]]){const m=listen(t);assert.equal(m.kind,'move',t);assert.ok(f(m.act),t);assert.match(answer(m),/[.?!)]$/)}
  assert.deepEqual(listen('how do I win a beam clash?').kind,'how');assert.equal(answer({kind:'how',what:'lean'}).length<220,true);assert.ok(listen('push him').act?.lean===undefined)
})
test('a held light tells its story, start to end, by the right names',()=>{
  const who=['Aster','Oro','Chai'];for(const t of ['open','join','overheat','warning','together','reached','burst','away','fade']){const x=tell({type:'seam-'+t,by:2,to:1},{who});assert.ok(x.say.length>10&&!/undefined|null/.test(x.say),t);assert.match(x.say,/\.$/)}
  assert.match(tell({type:'seam-reached',by:2,to:1},{who}).say,/Chai.*Oro/);assert.equal(tell({type:'seam-cool',by:0}),null)
})
test('your path has words of its own, and "not" in front of them does nothing to it',()=>{
  const says={show:['my path','show my path','am I awake?','what has the world learned about me?','what is my law','my awakening'],write:['write my law','I want to write a law','make my law'],back:['take back my law','take my law back'],forget:['forget my path','please forget my path','Forget me.']}
  for(const [what,lines] of Object.entries(says))for(const l of lines)assert.deepEqual(listen(l),{kind:'path',what},l)
  for(const l of ['do not forget my path','dont write my law','never forget me'])assert.equal(listen(l).kind,'stay',l)
  for(const l of ['why','what law was that','explain the push law','show me the code','get out of my path'])assert.notEqual(listen(l).kind,'path',l)
})
test('looking around has an answer, and no answer names a key that now does something else',()=>{
  for(const t of ['how do I look around?','how do I move the camera?','how do I zoom in?','how can I turn the camera'])assert.deepEqual(listen(t),{kind:'how',what:'look'},t)
  assert.match(answer({kind:'how',what:'look'}),/drag slowly .*pinch/i);for(const what of ['rise','fall','guard'])assert.ok(!/\b(E|Q)\b|right (mouse )?button/i.test(answer({kind:'how',what})),answer({kind:'how',what}))
})
test('asked about Bear it says what Bear does and how, in the words of the button and the key',()=>{
  for(const q of ['how do I bear','how do I use Bear?','what does bear do','what does the Bear button do?','how do I bear down','how do I break a guard','how can I break his guard?']){const m=listen(q);assert.deepEqual(m,{kind:'how',what:'bear'},q);assert.match(answer(m),/Hold Z, or the Bear button/)}
  assert.equal(listen('how do I guard').what,'guard');assert.equal(listen('how do I go down').what,'fall')
})
test('stay is about the world, and it says for how long',()=>{
  for(const t of ['stay','stay here','please stay','let us stay','I want to stay','keep us here','stay in this world','stay in Spark City',"don't go",'do not leave','stop travelling','never leave this world']){const m=listen(t);assert.equal(m.kind,'stay',t);assert.equal(m.here,true,t);assert.match(answer(m,{here:0}),/Spark City until you say go/,t)}
  for(const t of ['do not guard','stop']){const m=listen(t);assert.equal(m.kind,'stay',t);assert.ok(!m.here,t);assert.equal(answer(m,{here:0}),'Staying put.')}
  assert.deepEqual(listen("don't stay here"),{kind:'go',to:1});assert.deepEqual(listen('stay in Lantern Reach'),{kind:'go',to:1},'to stay there you have to go there')
  for(const t of ['stay close to her','stay on target','stay awake'])assert.notEqual(listen(t).kind,'stay',t)
  assert.match(answer({kind:'how',what:'place'}),/by itself/)
})
test('the word it asks for is a word it knows',()=>{for(const t of ['go','Go!',"let's go",'go on','move on','ok go'])assert.deepEqual(listen(t,1),{kind:'go',to:2},t);for(const t of ['go up','go get him','go faster'])assert.notEqual(listen(t).kind,'go',t)})
test('between worlds a new round mends armour, and nobody speaks of a city',()=>{
  assert.match(tell({type:'mend'}).say,/city/i);const up=tell({type:'mend'},{aloft:true}).say;assert.doesNotMatch(up,/city|block/i);assert.match(up,/armour/i)
})
test('asked what a button does, it says what that button does, and the laws keep their own answers',()=>{
  for(const [n,what] of [['Rise','rise'],['Fall','fall'],['Gather','gather'],['Call','ask'],['Mend','mend'],['Guard','guard'],['Hurl','hurl'],['Step','step'],['Fly out','place'],['Give','give'],['Tag','tag'],['Join','join']])
    for(const q of [`what does ${n} do`,`what does the ${n} button do?`,`what is ${n} for?`])assert.deepEqual(listen(q),{kind:'how',what},q)
  assert.deepEqual(listen('what does the beam do?'),{kind:'law',name:'beam'});assert.deepEqual(listen('what does the well do?'),{kind:'law',name:'pull'}) // these two are laws first
  for(const q of ['what do you do?','what does the wizard do?','what is this for?'])assert.notEqual(listen(q).kind,'how',q)
})
test('how to fly is not how to fly out, and a phone hears about its thumb before any key',()=>{
  assert.deepEqual(listen('how do I fly?'),{kind:'how',what:'move'});for(const q of ['how do I fly out','how can I fly away?','how do I leave'])assert.deepEqual(listen(q),{kind:'how',what:'place'},q)
  assert.match(answer({kind:'how',what:'move'},{touch:true}).split(/[.;]/)[0],/thumb/);assert.match(answer({kind:'how',what:'move'}),/W A S D/);assert.match(answer({kind:'how',what:'place'}),/Fly out button/)
})
test('nobody who plays is told about blocks: what breaks is walls, stones and pieces, and guarding may still be called blocking',()=>{
  const text=readFileSync(new URL('./talk.mjs',import.meta.url),'utf8'),told=[...text.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map(m=>m[1]).filter(t=>/ /.test(t)&&/blocks?\b/i.test(t));assert.deepEqual(told,[])
})
test('every button under a thumb has an answer by its name, a phone hears of its thumb first, and flying out is not steering',()=>{
  const names=[...readFileSync(new URL('./index.html',import.meta.url),'utf8').matchAll(/<button data-do="\w+"[^>]*>([^<]+)/g)].map(m=>m[1]),help=answer({kind:'help'}),lost=answer({kind:'none'});assert.ok(names.length>=14)
  for(const n of names)for(const ask of [`what does ${n} do`,`how do I ${n}`]){const r=answer(listen(ask),{touch:true});assert.ok(r&&r!==help&&r!==lost,ask+': '+r)}
  for(const t of ['how do I fly','what are the controls','let me play'])assert.match(answer(listen(t),{touch:true}),/^([^.]*yours\. )?Your left thumb flies/,t);assert.match(answer(listen('how do I fly')),/^W A S D/)
  assert.deepEqual(listen('how do I fly out'),{kind:'how',what:'place'});assert.deepEqual(listen('what does gravity do'),{kind:'law',name:'pull'})
})
test('a button typed by its name does what the button does, and a phone is never told of a key',()=>{
  const page=readFileSync(new URL('./index.html',import.meta.url),'utf8'),names=[...page.matchAll(/<button (?:data-do|id)="\w+"[^>]*>([^<]+)/g)].map(m=>m[1]).filter(n=>!['Skip','Send'].includes(n));assert.ok(names.length>=18,names.join())
  for(const n of [...names,'Show chat','Sound on'])for(const t of [n,n.toLowerCase(),n+' please'])assert.ok(!['none','help'].includes(listen(t).kind),t)
  assert.deepEqual(listen('Hide chat'),{kind:'chat',show:false});assert.deepEqual(listen('Fly out'),{kind:'go',to:1});assert.ok(listen('bear').act.bear);assert.equal(listen('fall').act.move[1],-1);assert.equal(listen('call').act.act,'ask')
  for(const t of ['bear with me','call me later','constructor','toString'])assert.equal(listen(t).kind,'none',t)
  for(const n of ['Chalk view','Hide chat','Chat','Camera: shoulder','Beside me','✕'])assert.equal(listen(`what does ${n} do`).kind,'how',n)
  for(const n of names){const r=answer(listen(`what does ${n} do`),{touch:true});assert.doesNotMatch(r,/\b(Space|Shift|Press|press|key|mouse|controller|arrow|Hold [A-Z]\b)/,n+': '+r)}
})
