import test from 'node:test'
import assert from 'node:assert/strict'
import {makePose,BONES,LINKS,rest,leanOf,coil,LEAN,wayOf,BLADE} from './pose.mjs'
import {arena,REACH,MASS} from './arena.mjs'

const {hypot,abs,min,max,sin,cos,PI}=Math
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(...a)
const DT=1/60
const body=(more={})=>({i:0,x:[0,70,0],v:[0,0,0],mass:MASS,face:[0,0,1],charge:8e6,guard:-1,down:0,act:null,wait:0,step:null,...more})
const turn=(q,v)=>{const c=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],t=c(q,v),w=c(q,[t[0]+q[3]*v[0],t[1]+q[3]*v[1],t[2]+q[3]*v[2]]);return [v[0]+2*w[0],v[1]+2*w[1],v[2]+2*w[2]]}
const at=(p,name)=>{const j=BONES.indexOf(name)*7;return [p.bone[j],p.bone[j+1],p.bone[j+2]]}
const facing=(p,name)=>{const j=BONES.indexOf(name)*7;return [p.bone[j+3],p.bone[j+4],p.bone[j+5],p.bone[j+6]]}
const run=(p,f,n,more={})=>{for(let k=0;k<n;k++)p.step(f,{dt:DT,...more});return p}
const settle=(f,kind='aster')=>run(makePose(kind),f,120)
const print=p=>{let h=2166136261;const v=new DataView(new ArrayBuffer(8));for(const x of [...p.bone,...p.hand,...p.tip]){v.setFloat64(0,x);h=Math.imul(h^v.getInt32(0),16777619)>>>0;h=Math.imul(h^v.getInt32(4),16777619)>>>0}return h}

test('a body is one chain of bones and every bone knows its parent',()=>{
  assert.equal(new Set(BONES).size,BONES.length)
  for(const b of BONES)assert.ok(b in LINKS,b)
  for(const b of BONES){let k=b,n=0;while(LINKS[k]!==null){k=LINKS[k];assert.ok(++n<9,b)}assert.equal(k,'pelvis')}
})

test('the same fight gives the same poses, bit for bit',()=>{
  const once=()=>{const a=arena({seed:5,minds:[true,true]}),p=[makePose('aster'),makePose('oro')],seen=[];for(let k=0;k<1200;k++){a.step();if(k%2)a.s.f.forEach((f,i)=>{p[i].step(f,{dt:a.s.pace/60,foe:a.s.f[1-i]});seen.push(print(p[i]))})}return seen}
  assert.deepEqual(once(),once())
})

test('bones never stretch, whatever the fight does to them',()=>{
  const a=arena({seed:21,minds:[true,true]}),kinds=['aster','oro'],p=kinds.map(k=>makePose(k)),joints=[['shoulderA','elbowA'],['elbowA','wristA'],['shoulderB','elbowB'],['elbowB','wristB'],['hipA','kneeA'],['kneeA','ankleA'],['hipB','kneeB'],['kneeB','ankleB']]
  let frames=0
  for(let k=0;k<4800;k++){a.step();if(k%2)continue
    a.s.f.forEach((f,i)=>{p[i].step(f,{dt:a.s.pace/60,foe:a.s.f[1-i]});for(const [u,v] of joints){const l=len(sub(at(p[i],u),at(p[i],v)));assert.ok(abs(l-rest(kinds[i])[v].length)<1e-6,`${u} to ${v}: ${l}`)}frames++})}
  assert.ok(frames>4000)
})

test('knees and elbows only fold the way they fold',()=>{
  const a=arena({seed:9,minds:[true,true]}),p=[makePose('aster'),makePose('oro')]
  for(let k=0;k<6000;k++){a.step();if(k%2)continue
    a.s.f.forEach((f,i)=>{p[i].step(f,{dt:a.s.pace/60,foe:a.s.f[1-i]});for(const j of ['kneeA','kneeB'])assert.ok(p[i].fold(j)>=-1e-9&&p[i].fold(j)<=2.5,`${j} ${p[i].fold(j)}`);for(const j of ['elbowA','elbowB'])assert.ok(p[i].fold(j)>=-1e-9&&p[i].fold(j)<=2.6,`${j} ${p[i].fold(j)}`)})}
})

test('a body leans along its own thrust: upright at rest, further with speed, never past the cap',()=>{
  assert.equal(leanOf([0,0,0],[0,0,0]).angle,0)
  const a=leanOf([0,0,58],[0,0,0]).angle,b=leanOf([0,0,150],[0,0,0]).angle;assert.ok(a>.3&&a<.6,`cruise ${a}`);assert.ok(b>a&&b<=LEAN+1e-12)
  assert.ok(leanOf([0,0,1100],[0,0,900]).angle<=LEAN+1e-12)
  const up=turn(facing(settle(body({v:[0,0,150]})),'pelvis'),[0,1,0]);assert.ok(up[2]>.5,'head goes first')
  const still=turn(facing(settle(body()),'pelvis'),[0,1,0]);assert.ok(still[1]>.97)
})

test('braking rears the body back before the speed is gone',()=>{
  const p=settle(body({v:[0,0,90]})),f=body({v:[0,0,90]}),before=turn(facing(p,'pelvis'),[0,1,0])[2];let least=9
  for(let k=0;k<24;k++){f.v=[0,0,max(0,90-300*DT*(k+1))];p.step(f,{dt:DT});least=min(least,turn(facing(p,'pelvis'),[0,1,0])[2])}
  assert.ok(before>.3);assert.ok(least<-.05,`lean at its furthest back ${least}`)
})

test('in the air there is nothing to push on: what the chest turns one way the hips turn the other',()=>{
  for(const t of [-1.1,-.4,0,.7,1.3]){const c=coil(t);assert.ok(abs(c.chest-c.hips-t)<1e-12,'the twist between them is the muscle');assert.ok(abs(c.chest*c.above+c.hips*c.below)<1e-9,'no turning made from nothing')}
})

test('anticipation: the hand first goes against the way the cut will travel',()=>{
  for(const shape of ['up','down','right','left','tap','circle','triangle','zed','square']){
    const f=body(),p=settle(f),h0=[...p.hand],way=wayOf(shape,1);f.act={kind:'strike',shape,tip:140,left:1,age:0,ready:.2,live:false,until:0};run(p,f,12)
    const went=dot(sub(p.hand,h0),way);assert.ok(went<-.35,`${shape}: the hand went ${went.toFixed(2)} m along its cut`)
    assert.ok(p.drive>.5,`${shape}: the core is driven`)
  }
})

test('anticipation: a swing is not wound with the blade already pointing at the foe; a thrust is',()=>{
  for(const kind of ['aster','oro'])for(const shape of ['up','down','right','left','circle','tap']){const f=body({act:{kind:'strike',shape,tip:140,left:1,age:0,ready:.1,live:false,until:1}}),p=run(makePose(kind),f,14,{foe:body({i:1,x:[0,70,40]})}),ahead=(p.tip[2]-p.hand[2])/3.4
    assert.ok(shape==='tap'?ahead>.8:ahead<.1,`${kind} ${shape}: ${ahead.toFixed(2)} of the blade points at the foe`)}
})
test('contact: by the time the two bodies meet the blade is out in front and reaches',()=>{
  for(const shape of ['up','down','right','left','tap']){
    const f=body({v:[0,0,200]}),p=makePose('aster'),foe=body({i:1,x:[0,70,90],face:[0,0,-1]});run(p,f,30,{foe})
    f.act={kind:'strike',shape,tip:140,left:1,age:0,ready:.1,live:true,until:1};let gap=90
    while(gap>REACH){foe.x=[0,70,gap];p.step(f,{dt:1/120,foe});gap-=200/120}
    assert.ok(dot(p.tip,[0,0,1])>REACH*.6,`${shape}: the tip is ${p.tip[2].toFixed(2)} m out`)
  }
})

test('the blade is still sweeping when it meets; it does not arrive early and wait',()=>{
  for(const kind of ['aster','oro'])for(const near of [200,330,500])for(const shape of ['down','up','left','right']){const f=body({v:[0,0,near]}),p=makePose(kind),foe=body({i:1,x:[0,70,120],face:[0,0,-1]});run(p,f,30,{foe});f.act={kind:'strike',shape,tip:140,left:1,age:0,ready:.1,live:false,until:1};run(p,f,8,{foe});f.act.live=true;let gap=120,old=null;const fast=[]
    while(gap>REACH){foe.x=[0,70,gap];p.step(f,{dt:1/120,foe});if(old)fast.push(len(sub(p.tip,old))*120);old=[...p.tip];gap-=near/120}
    const last=fast.slice(-4).reduce((a,b)=>a+b)/4,top=max(...fast);assert.ok(last>45&&last>top*.35,`${kind} ${shape} closing at ${near}: ${last.toFixed(0)} m/s at the blow, ${top.toFixed(0)} at its best`)}
})
test('follow-through: after the blow lands the blade keeps going, then comes home',()=>{
  const f=body({v:[0,0,200]}),p=makePose('aster'),foe=body({i:1,x:[0,70,90],face:[0,0,-1]});run(p,f,30,{foe});const home=settle(body()).hand.slice()
  f.act={kind:'strike',shape:'right',tip:140,left:1,age:0,ready:.1,live:true,until:1};let gap=90;while(gap>REACH){foe.x=[0,70,gap];p.step(f,{dt:1/120,foe});gap-=200/120}
  const met=p.hand[0];f.act=null;f.wait=.14;f.v=[0,0,40];let far=met;for(let k=0;k<18;k++){p.step(f,{dt:DT});far=max(far,p.hand[0])}
  assert.ok(far>met+.3,`it met at ${met.toFixed(2)} and ran on to ${far.toFixed(2)}`)
  f.wait=0;f.v=[0,0,0];run(p,f,120);assert.ok(len(sub(p.hand,home))<.15,'home again')
})

test('a miss carries the body round further than a hit does',()=>{
  const swing=wait=>{const f=body(),p=settle(f);f.act={kind:'strike',shape:'right',tip:200,left:1,age:0,ready:.1,live:true,until:1};run(p,f,20);f.act=null;f.wait=wait;let most=0;const s=turn(facing(p,'chest'),[0,0,1]);for(let k=0;k<24;k++){p.step(f,{dt:DT});most=max(most,1-dot(s,turn(facing(p,'chest'),[0,0,1])))}return most}
  assert.ok(swing(.42)>swing(.14)*1.3)
})

test('being hit: the trunk is thrown, the head and limbs are left behind',()=>{
  const f=body(),p=settle(f),ahead=()=>dot(sub(at(p,'head'),at(p,'pelvis')),[0,0,1]),was=ahead();f.v=[0,0,-120];f.down=.62;p.step(f,{dt:DT});p.step(f,{dt:DT});p.step(f,{dt:DT})
  assert.ok(p.spin>1,'a push off the centre turns the body')
  const knees=dot(sub(at(p,'ankleA'),at(p,'pelvis')),[0,0,1]);assert.ok(knees>.2,`the feet trail toward where it came from: ${knees}`);assert.ok(ahead()>was-.6)
})

test('the moment of the blow shows: in a twentieth of a second the arms are flung wide and the trunk is bent',()=>{
  for(const kind of ['aster','oro'])for(const way of [[0,0,-1],[-.8,.2,-.5],[0,-.9,-.4]]){const f=body(),p=settle(f,kind),wide=()=>len(sub(at(p,'wristA'),at(p,'wristB'))),was=wide(),bend=()=>dot(turn(facing(p,'chest'),[0,1,0]),turn(facing(p,'pelvis'),[0,1,0])),b=bend();f.v=way.map(v=>v*110);f.down=.62;for(let k=0;k<4;k++)p.step(f,{dt:DT});assert.ok(wide()>was+.45,`${kind} ${way}: hands ${was.toFixed(2)} to ${wide().toFixed(2)} m apart`);assert.ok(bend()<b-.04,`${kind} ${way}: bent ${b.toFixed(3)} to ${bend().toFixed(3)}`)}
})
test('the blow goes through: a twelfth of a second after it lands the hand is well past where it met',()=>{
  for(const shape of ['right','left','down','up']){const f=body({v:[0,0,200]}),p=makePose('aster'),foe=body({i:1,x:[0,70,90],face:[0,0,-1]});run(p,f,30,{foe});f.act={kind:'strike',shape,tip:140,left:1,age:0,ready:.1,live:true,until:1};let gap=90;while(gap>REACH){foe.x=[0,70,gap];p.step(f,{dt:1/120,foe});gap-=200/120}
    const own=()=>{const j=p.q;return turn([-j[0],-j[1],-j[2],j[3]],[...p.hand])},met=own();f.act=null;f.wait=.14;f.v=[0,0,120];for(let k=0;k<5;k++)p.step(f,{dt:DT,foe});const d=sub(own(),met),w=wayOf(shape);const on=d[0]*w[0]+d[1]*w[1];assert.ok(on>.25&&hypot(...d)>1,`${shape}: ${on.toFixed(2)} m on, ${hypot(...d).toFixed(2)} m along its arc`)}
})
test('a collision is not thrust: the one who strikes does not rear back from their own blow',()=>{
  const f=body({v:[0,0,200]}),p=makePose('aster'),foe=body({i:1,x:[0,70,4],face:[0,0,-1]});f.act={kind:'strike',shape:'down',tip:140,left:1,age:0,ready:.1,live:true,until:1};run(p,f,30,{foe});f.act=null;f.wait=.14;f.v=[0,0,90];let least=9;for(let k=0;k<12;k++){p.step(f,{dt:DT,foe});least=min(least,turn(facing(p,'pelvis'),[0,1,0])[2])}assert.ok(least>0,`leans ${least.toFixed(2)}`)
})
test('a cut with a part of a stroke left is still a cut',()=>{
  for(const shape of ['zed','triangle','circle'])for(const left of [1.5,2.01,.3,3.9]){const p=makePose('aster');for(const live of [false,true])run(p,body({act:{kind:'strike',shape,tip:140,left,age:0,ready:.1,live,until:1}}),3);assert.equal(wayOf(shape,left).length,3)}
})
test('a blow that is dropped before it goes has nothing to follow through',()=>{
  for(const kind of ['aster','oro'])for(const shape of ['down','up','left','right','tap']){const f=body({v:[0,0,60]}),foe=body({x:[0,70,40]}),p=settle(f,kind);f.act={kind:'strike',shape,tip:140,left:1,age:0,ready:.1,live:false,until:0};run(p,f,6,{foe});f.act=null;for(let k=0;k<40;k++){p.step(f,{dt:DT,foe});assert.equal(p.cutting,false,`${kind} ${shape}, picture ${k}`)}}
})
test('a grab is an open hand going out to the other one; the blade cuts nothing',()=>{
  for(const kind of ['aster','oro']){const f=body({v:[0,0,20]}),foe=body({x:[.3,70.2,2.2],v:[0,0,20]}),p=settle(f,kind);f.act={kind:'grab',shape:'grab',tip:0,left:1,age:0,ready:.08,live:false,until:0,at:1};const cut=[];const go=n=>{for(let k=0;k<n;k++){p.step(f,{dt:DT,foe});cut.push(p.cutting)}}
    go(5);f.act.live=true;go(24);const to=sub(foe.x,f.x),g=[...p.grip];assert.ok(dot(g,to)/len(to)>1.15,`${kind}: the free hand is ${(dot(g,to)/len(to)).toFixed(2)} m out`);assert.ok(dot(g,to)/len(g)/len(to)>.9,`${kind}: it points ${(dot(g,to)/len(g)/len(to)).toFixed(2)} at the other one`);assert.ok(dot(p.tip,to)/len(to)<2,`${kind}: the point of the blade stays ${(dot(p.tip,to)/len(to)).toFixed(1)} m out, not thrust`)
    f.act=null;go(40);assert.ok(cut.every(c=>!c),`${kind}: a hand is not a cut`)}
})
test('a cut is aimed at the middle of the other one: in real fights the blade passes through the trunk, not the feet',()=>{
  const seg=(a,b,c,d)=>{let m=9e9;for(let i=0;i<=10;i++)for(let k=0;k<=6;k++)m=min(m,hypot(...[0,1,2].map(j=>a[j]+(b[j]-a[j])*i/10-c[j]-(d[j]-c[j])*k/6)));return m},hits=[]
  for(const seed of [1,2,3,4]){const a=arena({seed,minds:[true,true]}),P=[makePose('aster'),makePose('oro')],open=[];for(let t=0;t<7200;t++){a.step();const dt=a.s.pace/120;P.forEach((p,i)=>p.step(a.s.f[i],{dt,foe:a.s.f[1-i]}));for(const e of a.s.events)if(e.type==='hit')open.push({i:e.by,n:0,trunk:9})
    for(const o of [...open]){const me=P[o.i],foe=P[1-o.i],D=sub(a.s.f[1-o.i].x,a.s.f[o.i].x),w=n=>at(foe,n).map((v,k)=>v+D[k]),near=(...l)=>min(...l.slice(1).map((n,k)=>seg(me.hand,me.tip,w(l[k]),w(n))));o.trunk=min(o.trunk,near('pelvis','chest','head'));if(++o.n>=6){hits.push(o);open.splice(open.indexOf(o),1)}}}}
  const mid=hits.map(o=>o.trunk).sort((a,b)=>a-b)[hits.length>>1],met=hits.filter(o=>o.trunk<.6).length;assert.ok(hits.length>60);assert.ok(mid<.40,`half of the ${hits.length} blows pass more than ${mid.toFixed(2)} m from the trunk`);assert.ok(met>hits.length*.6,`only ${met} of ${hits.length} go through the trunk`)
})
test('a body that has gone limp trails uneven legs: one knee well bent, the other less, and the toes hang',()=>{
  for(const kind of ['aster','oro'])for(const v of [[0,0,-70],[20,-40,-30],[0,-60,0]]){const p=settle(body(),kind);run(p,body({v,down:.62,wait:0}),20);assert.ok(p.fold('kneeA')>1,`${kind}: ${p.fold('kneeA').toFixed(2)}`);assert.ok(p.fold('kneeA')-p.fold('kneeB')>.45,`${kind}: ${p.fold('kneeB').toFixed(2)}`)
    for(const s of ['A','B']){const toe=turn(facing(p,'ankle'+s),[0,0,1]),shin=sub(at(p,'ankle'+s),at(p,'knee'+s));assert.ok(dot(toe,shin)/len(shin)>.45,`${kind}: the foot hangs from the shin, ${(dot(toe,shin)/len(shin)).toFixed(2)}`)}}
})
test('damage shows from afar: a hurt body carries its head low and holds an arm across itself; a whole one does not change',()=>{
  for(const kind of ['aster','oro']){const go=hurt=>{const p=makePose(kind);run(p,body(),120,hurt===undefined?{}:{hurt});return p},whole=go(),same=go(0),bad=go(1),half=go(.5);assert.equal(print(whole),print(same));assert.ok(at(whole,'head')[1]-at(bad,'head')[1]>.15,`${kind}: ${(at(whole,'head')[1]-at(bad,'head')[1]).toFixed(2)} m`);assert.ok(at(half,'head')[1]<at(whole,'head')[1]&&at(half,'head')[1]>at(bad,'head')[1])
    const chest=at(bad,'chest');assert.ok(bad.grip[2]>chest[2]&&abs(bad.grip[0]-chest[0])<.45,`${kind}: the free hand is at ${bad.grip.map(v=>v.toFixed(2))}`)}
})
test('a body knows by itself what it has lost, so whoever draws it draws the same stoop',()=>{
  for(const kind of ['aster','oro']){const go=lose=>{const f=body({armour:{cells:new Uint8Array(364).fill(48)}}),p=makePose(kind);run(p,f,60);const c=f.armour.cells;let n=0;for(let i=0;i<c.length;i++)if(c[i]&&n++%5<lose)c[i]=0;run(p,f,120);return at(p,'head')[1]},whole=go(0);assert.ok(whole-go(2)>.10,`${kind}: ${(whole-go(2)).toFixed(2)} m lower with two in five gone`)
    for(const armour of [null,7,{cells:null},{cells:new Float64Array(1e5)},{get cells(){throw 1}}]){const f={...body(),armour},p=makePose(kind);run(p,f,5);assert.ok(p.bone.every(Number.isFinite))}}
})
test('someone being mended holds still, opens up and looks at the one who helps',()=>{
  for(const kind of ['aster','oro']){const f=body(),p=settle(f,kind),friend={x:[2,70.4,1.2],v:[0,0,0]};run(p,f,60,{foe:friend,tended:1});const c=at(p,'chest');for(const w of ['wristA','wristB']){const o=sub(at(p,w),c),out=abs(dot(o,turn(facing(p,'pelvis'),[1,0,0]))),front=dot(o,turn(facing(p,'pelvis'),[0,0,1]));assert.ok(out>.9&&front<.6,`${kind} ${w}: ${out.toFixed(2)} to the side, ${front.toFixed(2)} in front`)}
    const look=turn(facing(p,'head'),[0,0,1]),to=sub(friend.x,f.x);assert.ok(dot(look,to)/len(to)>.9);const h=[...p.hand];let most=0;for(let k=0;k<60;k++){p.step(f,{dt:DT,foe:friend,tended:1});most=max(most,len(sub(p.hand,h)))}assert.ok(most<.08,`${most}`)}
  const f=body(),p=settle(f);for(const b of [NaN,Infinity,'x',{},-4])p.step(f,{dt:DT,tended:b});for(const v of p.bone)assert.ok(Number.isFinite(v))
})

test('a harder blow turns the body faster, up to what it can bear, and it rights itself after',()=>{
  const spun=v=>{const f=body(),p=settle(f);f.v=[0,0,-v];f.down=.62;p.step(f,{dt:DT});return p.spin}
  assert.ok(spun(40)<spun(90));assert.ok(spun(900)<=16)
  const f=body(),p=settle(f);f.v=[0,0,-120];f.down=.62;for(let k=0;k<38;k++){f.down=max(0,f.down-DT);p.step(f,{dt:DT})}
  f.v=[0,0,0];run(p,f,45);assert.ok(turn(facing(p,'pelvis'),[0,1,0])[1]>.9,'upright within three quarters of a second')
})

test('a guard brings both hands in front of the chest and makes the body small',()=>{
  for(const kind of ['aster','oro']){const f=body(),p=settle(f,kind),open=len(sub(at(p,'wristA'),at(p,'wristB')));f.guard=0;run(p,f,14);const c=at(p,'chest')
    for(const w of ['wristA','wristB']){const o=sub(at(p,w),c);assert.ok(o[2]>.35,`${kind} ${w} ${o}`)}assert.ok(len(sub(at(p,'wristA'),at(p,'wristB')))<open)}
})

test('a hand sent to a place arrives there; one sent too far points at it and does not grow',()=>{
  for(const kind of ['aster','oro'])for(const to of [[-.9,.6,.9],[-1.2,-.2,.5],[-.3,1.2,.8],[-1.4,1,-.1]]){
    const f=body(),p=settle(f,kind),aim=to.map((v,k)=>v+f.x[k]);run(p,f,90,{reach:{a:aim}});assert.ok(len(sub(p.grip,to))<.02,`${kind} ${to}: off by ${len(sub(p.grip,to))}`)}
  const f=body(),p=settle(f);run(p,f,90,{reach:{a:[-30,80,40]}});const s=at(p,'shoulderA'),w=at(p,'wristA'),d=sub([-30,10,40],s);assert.ok(dot(sub(w,s),d)/len(sub(w,s))/len(d)>.98)
})

test('a reach turns the shoulder into it: what is held at arm’s length ahead is in the hand, whichever hand',()=>{
  for(const kind of ['aster','oro'])for(const side of ['a','b'])for(const at of [[0,.2,1.2],[.3,-.1,1.15],[-.3,.5,1.05]]){const f=body(),p=settle(f,kind),goal=at.map((v,k)=>v+f.x[k]);run(p,f,45,{foe:body({i:1,x:[0,70,3]}),reach:{[side]:goal}})
    const g=side==='a'?p.grip:p.hand,off=len(sub(g,at));assert.ok(off<.08,`${kind} ${side} ${at}: ${off.toFixed(2)} m short`)}
})
test('sixty pictures a second and a hundred and twenty show the same body',()=>{
  const film=(dt,n)=>{const f=body(),p=makePose('aster');let t=0;for(let k=0;k<n;k++){t+=dt;const s=t%2;f.v=[60*sin(t),10*cos(t*2),80*cos(t*.7)];f.down=s>1.5?.6-(s-1.5):0;f.act=s>.5&&s<.9?{kind:'strike',shape:'down',tip:120,left:1,age:s-.5,ready:.17,live:s>.67,until:1}:null;p.step(f,{dt})}return p}
  const a=film(1/60,264),b=film(1/120,528);assert.ok(len(sub(a.hand,b.hand))<.16,`hands ${len(sub(a.hand,b.hand))}`);assert.ok(len(sub(at(a,'ankleB'),at(b,'ankleB')))<.16)
})

test('a field that throws when it is read is a field that is not there',()=>{
  for(const key of ['x','v','face','down','guard','act','wait','charge','step','i','charging']){const f=body(),p=settle(body());Object.defineProperty(f,key,{get(){throw new Error('no')}});p.step(f,{dt:DT});for(const v of p.bone)assert.ok(Number.isFinite(v))}
})
test('nonsense in, a whole body out',()=>{
  const bad=[NaN,Infinity,-Infinity,1e300,'x',null,undefined,{},[]],p=makePose('aster'),fine=()=>{for(const v of p.bone)assert.ok(Number.isFinite(v)&&abs(v)<20);for(const v of [...p.hand,...p.tip,...p.grip,p.drive,p.spin])assert.ok(Number.isFinite(v)&&abs(v)<1e3)}
  for(const b of bad)for(const key of ['x','v','face','down','guard','act','wait','charge','step'])for(const wrap of [v=>v,v=>[v,v,v],v=>({shape:v,tip:v,live:v,age:v,ready:v})]){p.step(body({[key]:wrap(b)}),{dt:DT});fine()}
  for(const b of bad)for(const key of ['dt','foe','reach','glowing','time']){p.step(body(),{dt:DT,[key]:b});fine();p.step(body(),{dt:DT,[key]:{a:b,b:[b,b,b],x:b,v:[b,b,b]}});fine()}
  p.step(null,null);p.step();fine();for(const k of ['__proto__','constructor',null,7,'nobody'])assert.ok(makePose(k).bone.length===BONES.length*7)
  run(p,body(),120);fine();assert.ok(turn(facing(p,'pelvis'),[0,1,0])[1]>.9,'and it recovers')
})

test('everything it can be asked to do stays inside the reach of a body',()=>{
  const a=arena({seed:3,minds:[true,true]}),p=[makePose('aster'),makePose('oro')];let far=0
  for(let k=0;k<4800;k++){a.step();if(k%2)continue;a.s.f.forEach((f,i)=>{p[i].step(f,{dt:a.s.pace/60,foe:a.s.f[1-i]});for(let j=0;j<BONES.length;j++)far=max(far,hypot(p[i].bone[j*7],p[i].bone[j*7+1],p[i].bone[j*7+2]))})}
  assert.ok(far<3.2,`${far}`)
})
test('the blade can be in the other hand: the same cut the other way round, and nothing changes for whoever does not ask',()=>{
  const f=o=>({x:[0,50,0],v:[0,0,0],face:[0,0,1],act:null,guard:-1,down:0,wait:0,charge:2e7,...o}),foe={x:[0,50,9],v:[0,0,0]},a=makePose('aster'),b=makePose('aster'),plain=makePose('aster')
  for(let i=0;i<90;i++){const act=i<40?null:{kind:'strike',shape:'right',live:i>70,left:1,tip:120,age:(i-40)/120},q=f({act});a.step(q,{dt:1/120,foe});plain.step(q,{dt:1/120,foe,left:false});b.step(q,{dt:1/120,foe,left:true});assert.deepEqual([...a.bone],[...plain.bone])
    if(i===30){assert(a.hand[0]*b.hand[0]<0,'on the other side of the body');assert(Math.abs(a.hand[1]-b.hand[1])<.35)}
    for(const p of [a,b])assert(Math.abs(Math.hypot(...p.tip.map((v,k)=>v-p.hand[k]))-BLADE)<1e-6,'and as long as ever')
    assert.deepEqual([...b.hand],[...b.grip])}
})
test('a beam that is held is pushed for as long as it is held: the open hand stays out, the trunk leans in with the push, and it first comes in to the chest',()=>{
  for(const kind of ['aster','oro']){const foe={x:[0,0,40],v:[0,0,0]},f={v:[0,0,0],x:[0,0,0],face:[0,0,1],guard:-1,charge:2e7},look=(brace,secs)=>{const p=makePose(kind);for(let i=0;i<secs*120;i++)p.step(f,{dt:1/120,foe,brace});return {out:p.grip[2],head:p.bone[2*7+2],q:p}}
    const idle=look(0,2),drawn=look(.15,2),held=look(1,3),hard=look(2,3);assert.ok(held.out>idle.out+.2,`${kind}: the hand is out, ${held.out} ${idle.out}`);assert.ok(drawn.out<held.out-.6,`${kind}: and was in before, ${drawn.out}`);assert.ok(Math.abs(look(1,1).out-held.out)<.12,`${kind}: and stays, but for the breath`);assert.ok(hard.out>held.out&&hard.q.grip[1]>.4,`${kind}: at the height of the chest`);assert.ok(hard.head>held.head+.1,`${kind}: leaning in, ${hard.head} ${held.head}`);assert.ok(drawn.head<held.head,`${kind}: leaning back first`)
    for(const bad of [NaN,-1,Infinity,'2'])assert.ok([...look(bad,.2).q.bone].every(Number.isFinite))}
})
test('something heavy over the head: both hands up under it, the knees go further the heavier it is, and only a heavy one shakes',()=>{
  const run=load=>{const p=makePose('aster'),f={x:[0,50,0],v:[0,0,0],face:[0,0,1],guard:-1,act:null,down:0,wait:0,charge:2e7},tops=[];for(let n=0;n<180;n++){p.step(f,{dt:1/120,foe:{x:[0,50,40],v:[0,0,0]},load,reach:{a:[-.8,52.3,0],b:[.8,52.3,0]}});if(n>120)tops.push(p.fold('kneeA'))}const mean=tops.reduce((a,b)=>a+b)/tops.length;return {hand:p.hand[1],grip:p.grip[1],knee:mean,shake:Math.max(...tops)-Math.min(...tops)}}
  const light=run(.12),heavy=run(1),none=run(0);assert.ok(heavy.hand>1.4&&heavy.grip>1.4,JSON.stringify(heavy));assert.ok(light.hand>1.4&&light.grip>1.4);assert.ok(heavy.knee>light.knee+.6,JSON.stringify([light,heavy]));assert.ok(heavy.shake>.02&&light.shake<.01,JSON.stringify([light.shake,heavy.shake]));assert.ok(none.knee<light.knee+.6)
})
