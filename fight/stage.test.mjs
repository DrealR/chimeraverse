import test from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {arena} from './arena.mjs'
import {drawSeam,drawSteam,drawDraw,drawCharge,drawFriends,drawBeam,drawBlade,drawBends,heatColour} from './stage.mjs'
import {FOLD,HELD} from './sheet.mjs'
import {dids} from './awaken.mjs'
import {flows} from './awaken.bend.mjs'
// A pen that writes down what it was asked to lay, and refuses anything that is not a number.
export function recorder(){
  const n={glow:0,cube:0,shell:0,lamp:0,ring:0,bend:0,sheet:0},real=(what,v)=>{for(const x of v.flat())assert.ok(Number.isFinite(x),what+' got '+x)},all=[]
  const pen={n,all,glow(a,b,w,k,r,g,l,o=0){real('glow',[a,b,w,k,r,g,l,o]);assert.ok(w>0&&w<400,'wide '+w);assert.ok([0,1,2,3,4,7,9].includes(k)||k>7.5&&k<8.5||k>=10&&k<11,'kind '+k);assert.ok(r>=-1e-9&&g>=-1e-9&&l>=-1e-9,'dark light');assert.ok(max3(r,g,l)<60,'blinding '+[r,g,l]);n.glow++;all.push({a,b,w,k,c:[r,g,l]})},
    cube(...v){real('cube',v);n.cube++},shell(at,size,c,k,cone=0,axis=[0,1,0]){real('shell',[at,size,c,k,cone,axis]);assert.ok(size>0);n.shell++},sheet(q){real('sheet',[q.at,q.axis,q.lean,q.wide,q.open,q.fold,q.light,q.one,q.two]);assert.ok(Math.abs(q.lean)<=1&&q.wide>0&&q.open>0&&q.fold>=0&&q.fold<=1&&q.light>=0&&q.light<2);n.sheet++;all.push({sheet:q,k:-1})},lamp(at,p,c){real('lamp',[at,p,c]);assert.ok(p>=0);n.lamp++},ring(at,r,a){real('ring',[at,r,a]);n.ring++},bend(at,s,a){real('bend',[at,s,a]);n.bend++}}
  return pen
}
const max3=(a,b,c)=>Math.max(a,b,c),hues=[[.3,1.65,1.75],[2.2,.62,.22]],hold=(x={})=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null,...x})
export function clash({gap=50,push=()=>[{},{}],steps=700,draw=()=>{}}={}){
  const a=arena({seed:5,minds:[false,false],whole:true}),s=a.s;s.f[0].x=[-gap/2,70,0];s.f[1].x=[gap/2,70,0];for(const f of s.f)f.charge=4e7
  for(let i=0;i<steps;i++){const p=push(i,s);a.step([hold({power:i===0?'beam':null,...p[0]}),hold({power:i===0?'beam':null,...p[1]})]);draw(a,i)}return a
}
test('hot light has the right colour: red, then white, then blue',()=>{
  const red=heatColour(1200),white=heatColour(6500),blue=heatColour(20000);assert.ok(red[0]>3*red[2]);assert.ok(Math.min(...white)>.9);assert.ok(blue[2]>blue[0]);for(const k of [0,NaN,1e9])if(k===k)assert.ok(heatColour(k).every(v=>v>=0&&v<=1))
})
test('a whole clash draws, from the first light in the hands to the last glow, inside its budget',()=>{
  let most=0,seen=0,drew=0;clash({draw(a,i){const pen=recorder();for(const f of a.s.f)if(f.draw){drew++;drawDraw(pen,{at:f.x,face:f.face,age:f.draw.age,whole:.35,hue:hues[f.i],time:i/120})}
    for(const q of a.look()){seen++;drawSeam(pen,q,{tint:id=>hues[id],time:i/120})}most=Math.max(most,pen.n.glow);assert.ok(pen.n.shell<=1&&pen.n.lamp<=6)}})
  assert.ok(drew>20&&seen>200,`${drew} ${seen}`);assert.ok(most<260,'glows '+most)
})
test('the ring closes on the beat, and a clash led away together opens a way up',()=>{
  let widest=0,tightest=9,up=0;clash({push:i=>i>60?[{lean:.8,tilt:[0,1,0]},{lean:.8,tilt:[0,1,0]}]:[{},{}],draw(a,i){const pen=recorder();for(const q of a.look()){drawSeam(pen,q,{tint:id=>hues[id],time:i/120});for(const g of pen.all)if(g.k===3){widest=Math.max(widest,g.w);tightest=Math.min(tightest,g.w)}if(pen.all.some(g=>g.k===1&&g.b[1]-q.at[1]>200))up++}}})
  assert.ok(tightest<.5&&widest>2.5*tightest,`${tightest} ${widest}`);assert.ok(up>10,'pillar '+up)
})
test('a body that gathers is drawn: air, stones, bolts, rings, a bend in the light, all inside the budget',()=>{
  const a=arena({seed:5,minds:[false,false],whole:true}),s=a.s;s.f[0].x=[-60,12,0];s.f[1].x=[40,70,0];const n={glow:0,cube:0,bend:0,ring:0,lamp:0};let breath=0
  for(let i=0;i<560;i++){a.step([hold({gather:i<480}),hold()]);if(i%2)continue;const pen=recorder();drawCharge(pen,a.feel(),{at:k=>s.f[k].x,door:k=>s.f[k].door,tint:k=>hues[k],time:i/120});for(const k in n)n[k]=Math.max(n[k],pen.n[k]);if(s.f[0].brink>.9&&pen.all.some(g=>g.k===3))breath++}
  assert.ok(n.glow>80&&n.glow<900,'glows '+n.glow);assert.ok(n.cube>8&&n.cube<=96,'stones '+n.cube);assert.ok(n.bend>=1&&n.bend<=2);assert.ok(n.ring>=1);assert.ok(n.lamp<16,'lamps '+n.lamp);assert.ok(breath>0)
})
const team=()=>arena({seed:5,minds:[false,false,false],whole:true,fighters:[{name:'Chai',side:'Sisters',note:146.83,mind:false,x:[-60,12,0]},{name:'Mei',side:'Sisters',note:220,mind:false,x:[-48,12,6]},{name:'Wizard',side:'Wizard',note:155.56,mind:false,x:[60,80,0]}]})
const cast=[[1.35,.55,2.3],[.45,1.7,1.5],[2.3,.35,.3]]
const friends=(a,i,pen=recorder(),x={})=>{drawFriends(pen,a.together(),{at:k=>a.s.f[k].within>=0?null:a.s.f[k].x,tint:k=>cast[k]??[1,1,1],time:i/120,...x});return pen}
test('light handed over is a stream from the giver to the friend, and it is gone when the hand closes',()=>{
  const a=team();let seen=0,most=0;for(const f of a.s.f)f.charge=2e7;for(let i=0;i<240;i++){a.step([hold({act:i<200?'give':null,mate:1}),hold(),hold()]);const pen=friends(a,i);most=Math.max(most,pen.n.glow);if(i>20&&i<200){assert.ok(pen.n.glow>20,`${i} ${pen.n.glow}`);seen++}if(i>230)assert.ok(a.together().gives.length===0)}
  assert.ok(seen>150);assert.ok(most<420,'glows '+most)
})
test('everyone gives: sparks climb, one ball grows over one head, and it keeps its beat',()=>{
  const a=team();let small=0,big=0,most=0,lamps=0,sparks=0;for(let i=0;i<500;i++){a.step([hold({act:'ask'}),hold({act:i>200?'give':null,mate:0}),hold()]);const q=a.together(),pen=friends(a,i),c=q.calls[0];most=Math.max(most,pen.n.glow);lamps=Math.max(lamps,pen.n.lamp);if(c){sparks=Math.max(sparks,c.sparks.length);assert.ok(pen.n.shell>=1);const w=pen.all.find(g=>g.k===0&&g.a===g.b&&g.a.every((v,k)=>v===c.at[k]))?.w??0;if(i<80)small=Math.max(small,w);big=Math.max(big,w)}}
  assert.ok(big>small*1.3,`${small} ${big}`);assert.ok(sparks>8);assert.ok(most<700,'glows '+most);assert.ok(lamps<=6,'lamps '+lamps)
})
test('two in one body wear both colours, and a beam from two has two strands that lie closer in tune',()=>{
  const a=team();a.s.f[1].x=[-57,12,0];for(const f of a.s.f)f.charge=2e7;let one=0;for(let i=0;i<200;i++){a.step([hold({act:i<100?'join':null,mate:1}),hold({act:i<100?'join':null,mate:0}),hold()]);if(a.s.f[0].joined){const pen=friends(a,i);one++;assert.ok(pen.n.glow>=8)}}
  assert.ok(one>50,'joined '+one)
  const beam=(x,o={})=>{const pen=recorder();drawBeam(pen,{by:0,from:[0,50,0],dir:[1,0,0],head:120,energy:3e7,done:0,big:1,...x},{tint:k=>cast[k],time:1,...o});return pen}
  const wide=r=>{const l=beam({also:1,r}).all.filter(g=>g.k===8&&Math.hypot(...g.b.map((v,i)=>v-g.a[i]))>50);assert.equal(l.length,2,'one solid strand each');assert.notDeepEqual(l[0].c,l[1].c);return Math.hypot(...l[0].a.map((v,i)=>v-l[1].a[i]))};assert.ok(beam({}).n.glow<=16,"ten small pieces open it out of the palm");assert.equal(beam({also:1,r:.5}).all.filter(g=>g.k===4).length,0,'no loose string');assert.ok(wide(1)<wide(.2)*.6);assert.ok(beam({crowd:900,big:2.6}).n.glow>12);assert.equal(beam({done:1}).n.glow,0);const still=time=>beam({also:1,r:.5},{calm:true,time}).all.map(g=>g.a);assert.deepEqual(still(1),still(2),'calm: they do not wind round each other')
})
test('a bend is drawn from its own record: who, to whom and how hard. No record, no light',()=>{
  const at=i=>[[-20,40,0],[20,40,0],[0,40,25]][i]??null,base={me:0,to:1,push:5e5,joules:1e6,law:-1,age:.05},draw=(l,o={})=>{const p=recorder();drawBends(p,l,{at,tint:i=>hues[i]??[1,1,1],time:1,...o});return p},bright=p=>p.all.reduce((n,g)=>n+Math.max(...g.c)*g.w,0)
  assert.equal(draw([]).all.length,0);assert.equal(draw([{...base,did:'guard',age:3}]).all.length,0,'an old one is over');assert.equal(draw([{...base,did:'guard',me:9}]).all.length,0,'nobody there')
  for(const did of dids){const once=[...flows,'hurl'].includes(did),hard={push:once?5e4:['give','mend','step'].includes(did)?0:1200,joules:4e4},p=draw([{...base,did,...hard}]);assert.ok(p.n.glow>0,did);assert.ok(p.n.glow<90,did+' '+p.n.glow);assert.ok(bright(draw([{...base,did,push:hard.push/10,joules:4e3}]))<bright(p),did+': a smaller push is a smaller light')}
  const back=draw([{...base,did:'guard',age:.2}]).all.filter(g=>g.k===4);assert.ok(back.length&&back.every(g=>g.a[0]>-20&&g.a[0]<=21),'it runs from you to them')
  assert.ok(draw(dids.map(did=>({...base,did})),{calm:true}).n.glow<draw(dids.map(did=>({...base,did}))).n.glow,'calmer when asked')
  assert.notDeepEqual(draw([{...base,did:'guard',law:0}]).all[0].c,draw([{...base,did:'guard'}]).all[0].c,'a law is everybody’s light, not yours')
  // The flash of the blow itself covers the first .15 s. A push of the usual size (12,000 N·s) has to be plain after it.
  const usual=age=>bright(draw([{...base,did:'guard',push:1.2e4,joules:4e4,age}]));assert.ok(usual(.25)>.6*usual(.02),'still there when the flash has gone: '+(usual(.25)/usual(.02)).toFixed(2));assert.ok(usual(.5)<.5*usual(.25),'and then it goes');// Width and light both go with the root of the push, so a usual one is √(12/30)² = .4 of a hard one.
  assert.ok(usual(.02)>.3*bright(draw([{...base,did:'guard',push:9e4,joules:4e4}])),'a usual push is not a faint one')
})
test('a crack fades once and never lights up again, however late the picture is',()=>{
  const draw=age=>{const pen=recorder();let ring=0;drawCharge({...pen,ring:(at,r,a)=>{ring=Math.max(ring,a);pen.ring(at,r,a)}},{bodies:[],stones:[],bolts:[],cracks:[{at:[0,0,0],age,radius:10,mat:1}]},{at:()=>null,door:()=>0,tint:()=>[1,1,1]});return Math.max(ring,...pen.all.map(g=>Math.max(...g.c)))}
  let before=draw(0);assert.ok(before>1);for(let age=.05;age<1.6;age+=.05){const now=draw(age);assert.ok(now<=before&&now>0,age+': '+now);before=now}
  for(const age of [1.6,1.7,3.2,16,1e6,NaN,-1])assert.equal(draw(age),0,'at '+age)
})
test('a draw that takes no time is a full draw, not a missing number',()=>{
  const draw=(age,whole)=>{const pen=recorder();drawDraw(pen,{at:[0,0,0],face:[0,0,1],age,whole,hue:[1,1,1]});return pen.all.map(g=>g.c)}
  assert.deepEqual(draw(0,0),draw(1,1));assert.deepEqual(draw(.2,0),draw(1,1))
})
test('a heat that is not a number is the coldest glow, never a missing colour',()=>{
  for(const k of [NaN,undefined,-1])assert.deepEqual(heatColour(k),heatColour(0),String(k));assert.deepEqual(heatColour(Infinity),heatColour(30000))
})
test('a seam led together with no way out yet still draws',()=>{
  const seam={at:[0,0,0],lines:[],kelvin:3000,glow:1,width:1,breath:1,warning:0,together:true,warp:0,vent:0},glows=q=>{const pen=recorder();drawSeam(pen,q,{tint:()=>[1,1,1]});return pen.n.glow}
  assert.ok(glows(seam)>0);assert.ok(glows({...seam,way:[0,1,0]})>glows(seam))
})
test('a beam is a solid bar as thick as a body, and it ends by growing dim, never thin',()=>{
  const draw=o=>{const got=[];drawBeam({glow:(...g)=>got.push(g),lamp(){}},{by:0,from:[0,50,0],dir:[1,0,0],head:120,energy:3e7,done:0,big:1,...o},{tint:()=>[1,.5,.2],time:1});return got.filter(g=>g[3]>7.5&&g[3]<8.5).sort((a,b)=>Math.hypot(...b[1].map((v,i)=>v-b[0][i]))-Math.hypot(...a[1].map((v,i)=>v-a[0][i])))[0]}
  const whole=draw({}),half=draw({done:.2});assert.ok(whole[2]>=1.6,`${whole[2]} m from the middle to the edge`);assert.ok(draw({head:4})[2]<1,'no wider than the hands as it leaves them');assert.equal(whole[7],1);assert.ok(half[7]>0&&half[7]<1);assert.equal(half[2],whole[2])})
test('a blade of light is as thick as an arm, it swells when it is swung, and it stands before the steel',()=>{
  const draw=o=>{const got=[];drawBlade({glow:(...g)=>got.push(g)},[0,2,0],[0,2,3.4],{hue:[.4,1.6,1.8],eye:[20,2,0],...o});return got}
  const bar=g=>g.find(x=>x[3]===9),rest=bar(draw({})),swung=bar(draw({hot:1}));assert.ok(rest[2]*2>=.28,`${rest[2]*2} m`);assert.ok(swung[2]>rest[2]&&swung[5]>rest[5]);assert.ok(rest[0][0]>.05,'nearer the eye')
  assert.equal(draw({}).length,3);const none=[];drawBlade({glow:(...g)=>none.push(g)},[0,2,0],[0,2,0],{hue:[1,1,1],eye:[20,2,0]});assert.equal(none.length,0)})
test('two beams that meet are one clean bar each, thicker than a body, and what they carry leaves in a sheet over whoever is losing',()=>{
  const line=(id,x)=>({id,side:id,points:[[x,0,0],[x/2,0,0],[0,0,0]],width:1,power:1.4e7,heat:0,cue:0}),seam=(o={})=>({at:[0,0,0],lines:[line(0,-40),line(1,40)],kelvin:9000,glow:1,width:1.4,breath:1,warning:0,together:false,warp:0,vent:0,sparks:20,...o})
  const draw=(q,o={})=>{const pen=recorder();drawSeam(pen,q,{tint:id=>hues[id],time:1,...o});return pen.all},bars=l=>l.filter(g=>g.k===8&&g.a.join()!==g.b.join()),sheet=l=>l.filter(g=>g.sheet).map(g=>g.sheet)
  const now=draw(seam());assert.ok(bars(now).length>=4&&bars(now).every(g=>g.w>=2.7&&g.w===bars(now)[0].w),`${bars(now).map(g=>g.w)}`)
  for(const b of bars(now)){const h=hues[b.a[0]<0?0:1],k=b.c[0]/h[0];b.c.forEach((v,i)=>assert.ok(Math.abs(v/h[i]-k)<1e-9,'its own colour and nothing else'))}
  assert.equal(now.filter(g=>g.k===4).length,0,'no loose string');assert.equal(sheet(now).length,1);assert.ok(Math.abs(sheet(now)[0].lean)<1e-9,'even: flat')
  assert.ok(now.filter(g=>g.k===8&&g.a.join()==='0,0,0').every(g=>g.w<=1.1*bars(now)[0].w),'no ball where they meet')
  // a tired beam is thinner than a whole one, and the sheet leans over it, so who is winning can be seen
  const weak=seam();weak.lines[0].power=2e6;const l=draw(weak),w=bars(l);assert.ok(w[0].w<.75*w.at(-1).w&&w[0].w>=1.5,`${w.map(g=>g.w)}`);assert.ok(sheet(l)[0].lean<-.5&&sheet(l)[0].axis[0]>.99,'over the one on the left')
})
test('when it is over the sheet shuts round whoever lost, then there is one quiet beat, then what is left goes out',()=>{
  const q=(o={})=>({at:[0,50,0],lines:[],kelvin:9000,glow:1,width:1.4,warning:0,warp:0,vent:0,gone:.01,over:{how:'burst',at:[0,50,0],side:1,shares:[{id:0,side:0,energy:1e5,push:[-1,0,0]},{id:1,side:1,energy:9e6,push:[1,0,0]}],...o}}),sum=(after,o)=>{const pen=recorder();drawSeam(pen,q(o),{tint:id=>hues[id],time:1,after,body:()=>[25,50,0]});return {n:pen.n,s:pen.all.find(g=>g.sheet)?.sheet}}
  assert.ok(sum(.02).s.fold<.1&&sum(FOLD-.01).s.fold>.95);const beat=sum((FOLD+HELD)/2);assert.equal(beat.n.glow+beat.n.sheet,0,'the beat is empty');assert.ok(sum(HELD+.1).n.glow>0);assert.equal(sum(3).s,undefined)
  const even=sum(.1,{side:null});assert.ok(even.s.fold===0&&even.s.open>40,'nobody lost: it opens on');assert.equal(sum(.1,{how:'fade'}).n.sheet,0)
  const s=recorder();drawSteam(s,[{x:[0,0,0],size:3,holds:9e5,age:1,seed:.5},{x:[50,0,0],size:3,holds:9e5,age:1,seed:.1}],{eye:[0,0,-22]});assert.ok(s.all[0].a[0]===50&&s.all.length===2&&s.all.every(g=>g.k>=10&&g.k<11),'the furthest first');const c=recorder();drawSteam(c,[{x:[0,0,0],size:3,holds:9e5,age:1,seed:.5}],{eye:[0,0,-2.5]});assert.equal(c.n.glow,0,'none of it right before the lens')
})
test('where two push against each other there is a flower, and never a black hole in front of it',()=>{
  const line=(id,x)=>({id,side:id,points:[[x,0,0],[x/2,0,0],[0,0,0]],width:1,power:1.4e7,heat:0,cue:0}),pen=recorder();pen.sheet=()=>{pen.n.sheet=(pen.n.sheet??0)+1};drawSeam(pen,{at:[0,0,0],lines:[line(0,-40),line(1,40)],kelvin:9000,glow:1,width:3,breath:1,warning:0,together:false,warp:1,vent:0,sparks:20,age:2},{tint:()=>[1,1,1]})
  assert.equal(pen.n.sheet,1);assert.ok(!pen.n.bend,`${pen.n.bend}`)
  const alone=recorder();drawSeam(alone,{at:[0,0,0],lines:[line(1,40)],kelvin:9000,glow:1,width:3,breath:1,warning:0,together:false,warp:1,vent:0,sparks:20,age:2},{tint:()=>[1,1,1]});assert.equal(alone.n.bend,0,'nor when only one is left')
})
// Seen once with two beams that met: the light began behind her back. A beam begins at the palm that makes it.
const PALMS={0:[-38.6,50.5,.35],1:[38.6,50.5,-.35]},solid=g=>g.k>7.5&&g.k<8.5,ends=g=>[[g.a,g.w*(g.k<8?1-2*(8-g.k):1)],[g.b,g.w*(g.k>8?1-2*(g.k-8):1)]] // either end of a piece can be the narrow one
const behind=(g,palm,dir)=>Math.min(...ends(g).map(([e,w])=>e.reduce((s,v,i)=>s+(v-palm[i])*dir[i],0)-w))
const clashing=(o={})=>({at:[0,50,0],lines:[0,1].map(id=>{const x=id?40:-40;return {id,side:id,points:[[x,50,0],[x*.97,50,0],[x/2,50,0],[0,50,0]],width:1,power:1.4e7,heat:0,cue:.5}}),kelvin:9000,glow:1,width:1.4,breath:1,warning:0,together:false,warp:0,vent:0,sparks:20,...o})
test('two beams that meet each leave from a palm: nothing solid behind the hand, hand-wide there and whole a few steps out',()=>{
  const pen=recorder();drawSeam(pen,clashing(),{tint:id=>hues[id],time:1,palm:id=>PALMS[id]})
  for(const id of [0,1]){const palm=PALMS[id],dir=[id?-1:1,0,0],mine=pen.all.filter(g=>solid(g)&&(id?g.a[0]>1:g.a[0]<-1));assert.ok(mine.length>3)
    for(const g of mine)assert.ok(behind(g,palm,dir)>=-.06,`side ${id}: solid light ${(-behind(g,palm,dir)).toFixed(2)} m behind the palm`)
    const near=mine.flatMap(ends).map(([e,w])=>[Math.abs(e[0]-palm[0]),w]).sort((a,b)=>a[0]-b[0]);assert.ok(near[0][1]<=.5,`${near[0][1]} m wide in the hand`)
    assert.ok(near.filter(g=>g[0]>3).every(g=>g[1]>=2.7),'whole once it is out');for(let i=1;i<near.length;i++)assert.ok(near[i][1]>=near[i-1][1]-1e-9,'it only opens, it never pinches')
    const ring=pen.all.filter(g=>g.k===3&&Math.hypot(...g.a.map((v,i)=>v-palm[i]))<1);assert.equal(ring.length,1,'the ring closes on the palm')}
})
test('with no palm to be seen a clash still never starts behind the body',()=>{
  const pen=recorder();drawSeam(pen,clashing(),{tint:id=>hues[id],time:1});for(const g of pen.all.filter(g=>solid(g)&&g.a[0]<-1))assert.ok(behind(g,[-40,50,0],[1,0,0])>=0,`${-behind(g,[-40,50,0],[1,0,0])}`)
})
test('a thrown beam leaves from the palm too, and once it has left the hand it is a whole bar of light',()=>{
  const draw=(head,palm)=>{const pen=recorder();drawBeam(pen,{by:0,from:[2,50,0],dir:[1,0,0],head,energy:3e7,done:0,big:1},{tint:()=>[1,.5,.2],time:1,palm});return pen.all.filter(solid)}
  const palm=[1.3,50.4,.3],held=draw(60,()=>palm);for(const g of held)assert.ok(behind(g,palm,[1,0,0])>=-.06,`${-behind(g,palm,[1,0,0])}`)
  const [start,first]=held.flatMap(ends).sort((a,b)=>a[0][0]-b[0][0])[0];assert.ok(first<=.5&&Math.hypot(...start.map((v,i)=>v-palm[i]))<.8,`${first} m`);assert.ok(Math.max(...held.map(g=>g.w))>=1.6)
  assert.ok(draw(60).every(g=>behind(g,[0,50,0],[1,0,0])>=0),'no palm: still in front of the body');assert.ok(draw(400,()=>palm).every(g=>g.a[0]>200),'it has left')
})
test('the page has one place that knows where a palm is, and both the thrown beam and the clash ask it',()=>{ // seen once: it lived inside one drawing function, every test passed, and the page stopped at the first clash
  const page=readFileSync(new URL('./play.mjs',import.meta.url),'utf8');assert.match(page,/^function palm\(/m)
  assert.equal((page.match(/rays\.(beam|seam)\([^\n]*,palm\}\)/g)??[]).length,2)
})
test('the ring that says when to push closes on the palm, in that person\'s own colour, and never wraps the body',()=>{ // seen on the page: white, as tall as the fighter, round both of them
  for(const cue of [.05,.5,1]){const pen=recorder(),q=clashing();for(const l of q.lines)l.cue=cue;drawSeam(pen,q,{tint:i=>i?[2,.6,.3]:[.3,1.6,1.8]})
    const rings=pen.all.filter(g=>g.k===3&&Math.abs(g.a[0])>30);assert.equal(rings.length,2)
    for(const g of rings){assert.ok(g.w<=1.4,`${g.w} m wide`);const c=g.c.slice(0,3);assert.ok(Math.max(...c)>1.25*Math.min(...c),'it is white')}}
})
test('the place where two meet is a hard white heart: it grows with what feeds it, and no fighter is ever inside it',()=>{
  const line=(id,x,power)=>({id,side:id,points:[[x,0,0],[0,0,0]],width:1,power,heat:0,cue:0}),core=(gap,power,near=gap)=>{const pen=recorder();drawSeam(pen,{at:[0,0,0],lines:[line(0,-gap,power),line(1,near,power)],kelvin:9000,glow:.6,width:3,breath:1,warning:0,together:false,warp:1,vent:0,sparks:20,age:2},{tint:()=>[.3,1.65,1.75]});return pen.all.filter(g=>g.k===8&&g.a&&g.a.every(v=>Math.abs(v)<1e-9)&&g.b.every(v=>Math.abs(v)<1e-9)).at(-1)}
  const small=core(40,3e6),big=core(40,2.2e7);assert.ok(big.w>1.5*small.w,`${small.w} ${big.w}`);assert.ok(big.c[0]===big.c[1]&&big.c[0]>1.5,'white and hot')
  for(const near of [3,6,12])assert.ok(core(40,2.2e7,near).w<=near*.22+1e-9||near<3)
})
test('more power is more beam, never more glare: past a whole beam it gets thicker and stays as bright',()=>{ // seen in the picture: the winner's light painted most of the screen one colour
  const line=(id,x,power)=>({id,side:id,points:[[x,0,0],[0,0,0]],width:1,power,heat:0,cue:0}),far=power=>{const pen=recorder();drawSeam(pen,{at:[0,0,0],lines:[line(0,-40,power),line(1,40,1.4e7)],kelvin:9000,glow:1,width:3,breath:1,warning:0,together:false,warp:0,vent:0,sparks:0,age:2},{tint:()=>[.3,1.65,1.75]});return pen.all.filter(g=>g.k>=7.5&&g.k<=8&&g.a[0]<-8).sort((a,b)=>b.w-a.w)[0]}
  const whole=far(1.4e7),twice=far(3e7);assert.ok(twice.w>1.3*whole.w,`${whole.w} ${twice.w}`);assert.deepEqual(twice.c,whole.c);assert.ok(Math.max(...far(3e6).c)<Math.max(...whole.c),'a tired one is dim')
})
