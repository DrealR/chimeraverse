// Everybody has a thing of their own, and one light is left on the field (keeper: Ra).
import test from 'node:test'
import assert from 'node:assert/strict'
import {KIT,TABLES,AIR,asked} from './kit.mjs'
import {holding,drawThing,meetings,lay,strike} from './games/books/own-things.mjs'
import {stamps} from './games/harbor/rush-plates.mjs'
import {legend} from './games/books/company.mjs'
import {bout,film,inHand,asWare,fromBehind,outline} from './kit.rig.mjs'
const LIGHT=KIT.findIndex(q=>q.light),seats=[...KIT.keys()]
const frame={x:0,y:0,z:0,xx:1,xy:0,xz:0,yx:0,yy:1,yz:0,zx:0,zy:0,zz:1}
const paper=()=>{const rows=[];return {rows,glow(a,b,w,kind=0,...c){rows.push({a,b,w,kind,c})},lamp(at,k){rows.push({lamp:k})},cube(){}}}
const bright=p=>p.rows.filter(q=>q.c&&Math.max(...q.c.slice(0,3))>1.5)

test('the table names the thirty who are really there, one light among them',()=>{
  const g=bout(7,1);assert.equal(KIT.length,30);assert.deepEqual(KIT.filter(q=>q.light).map(q=>q.who),['Kite'])
  for(const [i,row] of KIT.entries()){
    assert.equal(row.seat,i);assert.ok(row.reach>.5&&row.reach<=1,row.who)
    const p=g.people[i],said=[p.name,p.pilot,legend(p)?.name,legend(p)?.id].join(' ').toLowerCase()
    if(!['machine','your own','own row'].includes(row.who)&&i>2)assert.ok(row.who.toLowerCase().replace(/^the /,'').split(' ').some(w=>said.includes(w)),`${i}: ${row.who} is ${said}`)
    assert.equal(!!legend(p),i>21,`${i}: ${row.who} is ${i>21?'':'not '}a visitor with a figure of its own`)
    if(row.who==='machine')assert.equal(p.chassis?.kind!=='rush',true,`${i} is a machine`)
  }
})
test('every thing can be drawn, from moulds there are, and most of it lies ahead of the hand',()=>{
  for(const row of KIT){if(row.thing==='palm'||row.light)continue // the open hand has nothing in it, and of the one light only the handle is a thing
    const h=stamps();drawThing(h,row.thing,frame,{long:3.4*row.reach,live:true});let n=0,tip=0
    for(const b of h.bins.values())for(let k=0;k<b.n;k++){n++;tip=Math.max(tip,b.data[k*16+7]);for(let j=0;j<16;j++)assert.ok(Number.isFinite(b.data[k*16+j]),row.thing)}
    assert.ok(n>=1,row.thing+' is nothing');if(row.thing!=='stone'&&row.thing!=='arm'&&row.thing!=='shield')assert.ok(tip>.3,`${row.thing} ends at ${tip}`)}
})
// Pieces of a body as words, so that two pictures can be laid beside each other: the mould, and where it stands to a tenth of a millimetre.
const words=list=>list.map(q=>q.key+' '+q.m.map(v=>v.toFixed(4)).join(' ')).sort()
const less=(a,b)=>{const n=new Map();for(const w of b)n.set(w,(n.get(w)??0)+1);return a.filter(w=>{const k=n.get(w)??0;if(k)n.set(w,k-1);return !k})}
const doing=f=>f.act?.live?'blow':Math.hypot(...f.v)>7?'run':'rest'
test('held before the table, held the same way with it: the branch, the book and the iron staff stay in their hand, only the hilt of light goes',async t=>{
  const lens=[await film(),await film()],g=[bout(7,0),bout(7,1)],seen={};for(const i of [0,1])lens[i].begin(g[i])
  const three=[22,23,28],enough=()=>three.every(i=>seen[i]?.run>5&&seen[i].blow>1)
  for(let k=1;k<=120*30&&!(k>120*8&&enough());k++){
    for(const i of [0,1])lens[i].step(g[i]);if(k%10)continue
    const [a,b]=[0,1].map(i=>lens[i].shot(g[i],three[k/10%3],1/12))
    for(const seat of three){const f=g[0].s.f[seat];if(f.out||f.within>=0||f.arms?.holds[0]!==seat||!a.rush(seat)||!b.rush(seat))continue
      const now=doing(f),cut=b.rush(seat).rig.beams.some(q=>q.live),was=words(a.worn(seat)),is=words(b.worn(seat)),gone=less(was,is),come=less(is,was);(seen[seat]??={})[now]=(seen[seat][now]??0)+1
      assert.deepEqual(gone.map(w=>w.split(' ')[0]).sort(),seat===28?[]:['axle','cap','pearl'],`${KIT[seat].who}, ${now}, step ${k}: moved or lost`)
      assert.equal(come.length,seat===23&&cut?4:0,`${KIT[seat].who}, ${now}, step ${k}: something new, ${come[0]}`)}
  }
  t.diagnostic(JSON.stringify(seen));for(const seat of three)assert.ok(seen[seat]?.run>5&&seen[seat].blow>1,KIT[seat].who+' ran and struck')
})
test('what came instead of a blade can be seen from behind, and lies in the hand that goes ahead',async t=>{
  const lens=await film(),g=bout(7,1),of={},turned={},ONE=new Set([20,21,24,25,26,27,29]);lens.begin(g) // ONE: held in one hand. The others are in two, or in every hand
  const note=(seat,now,at)=>{const q=(of[seat]??={})[now]??={n:0,seen:0,ahead:0,first:0,fly:0};q.n++;q.seen+=at.seen;if(at.ahead!==undefined){q.fly++;q.ahead+=at.ahead;q.first+=at.first}}
  for(let k=1;k<=120*14;k++){
    lens.step(g);if(k%10)continue
    const who=k<120*7?0:1,p=lens.shot(g,who,1/12)
    for(const seat of [9,10,19,20,21,24,25,26,27,29]){const f=g.s.f[seat],a=p.rush(seat);if(!a?.ware||a.ware.seat!==seat||f.out)continue
      const r=a.rig,way=q=>(q.hand.x-q.base.x)*Math.sin(r.angle)+(q.hand.z-q.base.z)*Math.cos(r.angle)
      const flies=ONE.has(seat)&&a.glide?.armed>.3,lead=way(r.arms[0])-way(r.arms[1]),first=flies?+(lead>0):undefined
      const ahead=flies?+(lead>-.25*(r.scale??1)):undefined // the ruler: not more than .25 m behind. While they brake both hands are level, and the wave alone is worth .22 m
      if(ahead===0){const why=`${KIT[seat].who}: ${[f.act&&'in a '+f.act.kind,f.guard>=0&&'guards',f.arms.calls>=0&&'calls',f.hold&&'carries',f.down>0&&'is down',Math.abs(a.glide.bank)>.5&&'in a bend',a.glide.brake>.3&&'brakes'].filter(Boolean).join(', ')||'just flies'}`;turned[why]=(turned[why]??0)+1}
      note(seat,doing(f),{seen:fromBehind(inHand(a),outline(r)),ahead,first})}
    const f=g.s.f[who],w=p.things.find(q=>q.thing===KIT[who].thing&&!q.pair);if(!w||f.out)continue
    note(who,doing(f),{seen:fromBehind(asWare(w),{chest:[f.x[0],f.x[1]+.4,f.x[2]],yaw:Math.atan2(f.face[0],f.face[2]),size:f.bulk?.at??1,lines:[[[f.x[0],f.x[1]-1.9,f.x[2]],[f.x[0],f.x[1]+1.3,f.x[2]],.45]]})})
  }
  t.diagnostic('the other hand ahead: '+JSON.stringify(turned))
  const bad=[];for(const [seat,row] of Object.entries(of))for(const [now,q] of Object.entries(row)){
    const seen=q.seen/q.n,ahead=q.fly?q.ahead/q.fly:null;t.diagnostic(`${KIT[seat].who}, ${KIT[seat].thing}, ${now}: ${q.n} pictures, ${(seen*100).toFixed(0)} of 100 seen from behind${ahead===null?'':`, not behind in ${(ahead*100).toFixed(0)} of 100, strictly first in ${(q.first/q.fly*100).toFixed(0)} of 100 (${q.fly} flying)`}`)
    if(now!=='blow'&&q.n>5&&seen<.35)bad.push(`${KIT[seat].who} ${now}: hidden, ${seen.toFixed(2)}`);if(now!=='blow'&&q.fly>5&&(ahead<.9||q.first/q.fly<.75))bad.push(`${KIT[seat].who} ${now}: the other hand goes ahead, not behind in ${ahead.toFixed(2)}, strictly first in ${(q.first/q.fly).toFixed(2)}`)}
  assert.deepEqual(bad,[]);assert.ok(Object.keys(of).length>8,'most of them were seen')
})
// The blades that begin in the hands of Kite, as the picture has them: where, and how long.
const shines=p=>(p.rush(LIGHT)?.rig.beams??[]).flatMap(b=>p.blades.filter(q=>Math.hypot(q.from[0]-b.base.x,q.from[1]-b.base.y,q.from[2]-b.base.z)<.8)).map(q=>[...q.from,q.long].map(v=>v.toFixed(3)).join(' '))
test('one light on the field: whoever is looked at, with moulds and without, nobody but Kite has a blade of light',async tell=>{
  for(const solid of [true,false]){
    const lens=await film({solid}),before=solid?await film():null,g=bout(7,1),old=bout(7,0),t=g.a.arms().things.find(q=>q.kind==='saber'&&q.owner===LIGHT),bad=[];lens.begin(g);before?.begin(old);let shone=0,most=0,looks=0
    // Whose it is, the arena says: whoever has Kite's light in the hand, or the floor. Two who fight stand closer than an arm is long.
    for(let k=0;k<120*9;k++){lens.step(g);before?.step(old);if(k%60===30)for(const i of [k/6%30|0,LIGHT,...seats.slice(22)]){const p=lens.shot(g,i),all=p.blades;most=Math.max(most,all.length)
      const was=before?.shot(old,i);if(solid&&i===LIGHT){looks++;const now=shines(p);shone+=now.length>0;assert.deepEqual(now,shines(was),`step ${k}: the light of ${KIT[LIGHT].who} is not the one there is today`)}
      for(const q of all){const at=t.by<0?t.x:g.s.f[t.by].x,away=Math.hypot(...at.map((v,j)=>v-q.from[j]));if(away>(t.by<0?.4:4.6))bad.push(`step ${k}: a blade ${away.toFixed(1)} m from the light of ${KIT[LIGHT].who}, ${q.floor?'on the floor, of':'at'} ${KIT[q.seat].who} (${q.seat}), ${q.long.toFixed(1)} m long, ${q.wide.toFixed(3)} wide; the light is with ${t.by}`)}}}
    assert.deepEqual(bad.slice(0,4),[],solid?'with moulds':'as blocks');assert.ok(most===1,`${most} at once, one it must be`)
    if(solid){tell.diagnostic(`looked at from ${KIT[LIGHT].who}, the light is out of its handle in ${shone} of ${looks} pictures, today as well`);assert.ok(shone>0,'it was never seen')}
  }
})
test('knocked out of the hand a thing stays what it is: on the floor, cold, and on the way home',async()=>{
  const lens=await film(),g=bout(7,1),A=g.a.arms();lens.begin(g);for(let k=0;k<30;k++)lens.step(g)
  for(const seat of [22,23,24,29,8]){
    const t=A.things.find(q=>q.owner===seat&&q.kind==='saber');assert.equal(t.by,seat);assert.equal(holding(g,g.s.f[seat]).seat,seat)
    g.s.f[seat].down=.8;A.part(t,[0,1,0],30,'ground');let bars=0,seen=0,looked=0
    for(let k=0;k<240&&t.by<0;k++){lens.step(g);if(k%8)continue;const p=lens.shot(g,seat);if(t.by<0&&Math.hypot(...t.x.map((v,j)=>v-g.s.f[seat].x[j]))<220){looked++;assert.equal(holding(g,g.s.f[seat])?.seat,undefined,'an empty hand holds nothing');bars+=p.blades.filter(q=>q.seat===seat).length;seen+=p.things.some(q=>q.thing===KIT[seat].thing&&q.pair)}}
    if(seat===LIGHT)assert.ok(bars>0,'the one light still shines on the floor');else{assert.equal(bars,0,KIT[seat].who);assert.ok(looked>4&&seen===looked,`${KIT[seat].who} can be found again: in ${seen} of ${looked} pictures`)}
  }
  const cold={owner:22,x:[0,0,0],d:[1,0,0],lit:false},p=paper(),list=[];assert.equal(lay(p,list,g,cold,{hue:[1,1,1]}),true);assert.equal(list[0].ware.thing,'branch');assert.equal(p.rows.length,0)
  assert.equal(lay(p,list,g,{...cold,owner:LIGHT},{hue:[1,1,1]}),false);assert.equal(lay(p,list,bout(7,0),cold,{hue:[1,1,1]}),false)
})
test('called home it flies grip first and leaves stirred air behind it, and the arena never hears of that',()=>{
  const at=(calls,since,by=24)=>({gear:1,thing:i=>KIT[i],s:{time:10,f:seats.map(i=>({i,x:[0,0,0],arms:{calls:i===by?calls:-1,since}}))}}),t={n:24,owner:24,x:[20,0,0],d:[0,1,0],v:[-60,0,0],lit:true},was=structuredClone(t)
  const see=g=>{const p=paper(),list=[];assert.equal(lay(p,list,g,t,{hue:[1,1,1]}),true);const {from,to}=list[0].ware,l=Math.hypot(...to.map((v,j)=>v-from[j]));return {p,d:to.map((v,j)=>(v-from[j])/l)}}
  const free=see(at(-1,0));assert.ok(free.d[1]>.99,'nobody calls: it tumbles as the arena says');assert.equal(free.p.rows.length,0)
  for(const by of [24,9]){const home=see(at(24,9,by));assert.ok(home.d[0]>.99,'the grip is nearest to the hand that calls');assert.equal(home.p.rows.length,1);const {a,b}=home.p.rows[0];assert.ok(b[0]>a[0]+2&&a[0]>20,'the air behind it');assert.equal(bright(home.p).length,0,'dust, not light')}
  const half=see(at(24,9.875));assert.ok(half.d[0]>.3&&half.d[1]>.3,'it turns, it does not jump');assert.deepEqual(t,was)
})
test('a star where light crosses, a dull knock where wood meets iron',()=>{
  const one=(gear,a,b)=>{const g={gear,s:{f:seats.map(i=>({i}))},thing:i=>KIT[i]},pen=paper(),list=[[a,[0,0,0],[2,0,0]],[b,[1,-1,.05],[1,1,.05]]].map(([i,base,tip])=>({i,base,tip,hue:[1,.3,.2],size:1}));let chips=0
    for(let k=0;k<12;k++)chips=Math.max(chips,meetings(pen,g,list.map(q=>({...q})),1+k/60).length);return {star:bright(pen).length,chips,lamp:pen.rows.some(q=>q.lamp>1)}}
  const before=one(0,24,27),now=one(1,24,27),light=one(1,LIGHT,27);assert.ok(before.star>0&&before.lamp,'before the table there was a star')
  assert.deepEqual(one(1,22,27),{star:0,chips:0,lamp:false},'his branch is in the other hand: there is nothing to knock');assert.deepEqual(now,{star:0,chips:1,lamp:false});assert.ok(light.star>0&&light.lamp&&light.chips===0)
})
test('somebody far away strikes: dust, and light only for the one who has it',()=>{
  const g=bout(7,1),go=(g,i)=>{const p=paper();return [strike(p,g,g.s.f[i],[0,0,0],[3,0,0],[1,.3,.2]),bright(p).length,p.rows.some(q=>q.kind===9)]}
  assert.deepEqual(go(g,24),[true,0,false]);assert.deepEqual(go(g,11),[true,0,false]);assert.equal(go(g,LIGHT)[0],false);assert.equal(go(bout(7,0),24)[0],false)
  for(const gear of [1,0]){const q=bout(7,gear);for(const i of [12,LIGHT])q.s.f[i].arms.holds=[-1,-1];for(const i of [12,LIGHT])assert.deepEqual(go(q,i),[!!gear,0,false],'whoever has lost it strikes with an empty hand, and without light')}
})
test('the table is only seen: the fight is the same to the last digit, looked at or not',async()=>{
  const lens=await film(),a=bout(11,0),b=bout(11,1);lens.begin(b)
  for(let k=1;k<=120*12;k++){a.step();lens.step(b);if(k%120===0)lens.shot(b,k/120%30);if(k%240===0)assert.equal(b.a.print(),a.a.print(),'step '+k)}
  assert.deepEqual([a.gear,b.gear,a.thing(24),b.thing(24).who],[0,1,null,'Beowulf'])
})
test('nobody gets a table there is not',()=>{
  assert.throws(()=>bout(7,3),/gear/);assert.equal(bout(7,1,{many:10}).gear,0,'only the thirty have one')
  assert.ok(TABLES.includes(AIR));for(const [q,n] of [['?gear=1',1],['?gear=0',0],['?gear=9',AIR],['',AIR],['?gear=x',AIR]])assert.equal(asked(new URLSearchParams(q)),n,q)
})
