// The wave through a body, tested on its own: no page, no fight, only numbers. Stances and frames are a few taken from the game.
import test from 'node:test'
import assert from 'node:assert/strict'
const it=await import('./flow.mjs').catch(()=>({}))
const {sin,cos,PI,hypot,abs,max,min,atan2,acos}=Math,DT=1/120,DEG=180/PI
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]]
const spin=(q,v)=>{const x=q[1]*v[2]-q[2]*v[1]+q[3]*v[0],y=q[2]*v[0]-q[0]*v[2]+q[3]*v[1],z=q[0]*v[1]-q[1]*v[0]+q[3]*v[2];return [v[0]+2*(q[1]*z-q[2]*y),v[1]+2*(q[2]*x-q[0]*z),v[2]+2*(q[0]*y-q[1]*x)]}
const whirl=(x,y,z)=>{const a=hypot(x,y,z);if(a<1e-9)return [0,0,0,1];const s=sin(a/2)/a;return [x*s,y*s,z*s,cos(a/2)]},back=q=>[-q[0],-q[1],-q[2],q[3]]
const N=['pelvis','chest','head','shoulderA','elbowA','wristA','shoulderB','elbowB','wristB','hipA','kneeA','ankleA','hipB','kneeB','ankleB','back'],UP=[-1,0,1,1,3,4,1,6,7,0,9,10,0,12,13,1],I=n=>N.indexOf(n)*7
const frame=o=>{const d={root:-.26,back:[0,.5,-.3],...o};return {pelvis:[0,d.root,0],chest:[0,d.waist,0],head:[0,d.neck,.02],shoulderA:[-d.span,d.high,0],elbowA:[0,-d.arm,0],wristA:[0,-d.fore,0],shoulderB:[d.span,d.high,0],elbowB:[0,-d.arm,0],wristB:[0,-d.fore,0],hipA:[-d.hips,-d.drop,0],kneeA:[0,-d.thigh,0],ankleA:[0,-d.shin,0],hipB:[d.hips,-d.drop,0],kneeB:[0,-d.thigh,0],ankleB:[0,-d.shin,0],back:d.back}}
const sister={root:-.8528,waist:.174,neck:.812,span:.4437,high:.3756,arm:.6074,fore:.531,hips:.2378,drop:.1131,thigh:.6289,shin:.5619}
const FRAMES={slim:frame({waist:.22,neck:1.10,span:.74,high:.84,arm:.68,fore:.66,hips:.27,drop:.18,thigh:.88,shin:.90}),heavy:frame({waist:.20,neck:1.12,span:.98,high:.78,arm:.72,fore:.76,hips:.36,drop:.16,thigh:.74,shin:.80}),chai:frame(sister),mei:frame(sister),ra:frame(sister),long:frame({root:-.8051,waist:.174,neck:.812,span:.4437,high:.3756,arm:.6399,fore:.5595,hips:.2378,drop:.1131,thigh:.6541,shin:.5844})}
const hover={twist:.3,chest:[.05,0,0],armA:[-.38,0,-.42],foldA:1.05,handA:[-.1,0,0],armB:[.22,0,.52],foldB:.80,handB:[.25,0,0],legA:[-.62,0,-.10],bendA:1.10,footA:[.55,0,0],legB:[.20,0,.13],bendB:.34,footB:[.80,0,0]}
const fly={twist:.1,chest:[-.12,0,0],armA:[.72,0,-.40],foldA:.22,armB:[.80,0,.40],foldB:.18,handB:[1.2,0,0],legA:[.10,0,-.05],bendA:.16,footA:[1.05,0,0],legB:[-.22,0,.07],bendB:.62,footB:[1.05,0,0]}
const straight={chest:[0,0,0],armA:[0,0,-.1],foldA:0,armB:[0,0,.1],foldB:0,legA:[0,0,-.04],bendA:0,footA:[.3,0,0],legB:[0,0,.04],bendB:0,footB:[.3,0,0]}
// The sixteen bones of a stance, as the game lays them out: place from the middle of the body, and turn.
function stand(who,s,q=[0,0,0,1]){
  const F=FRAMES[who],P=[],Q=[],t=s.twist??0,j=n=>whirl(...(s[n]??[0,0,0]));P[0]=spin(q,F.pelvis);Q[0]=qmul(q,whirl(0,-t*.56,0))
  const o=spin(q,F.chest);P[1]=P[0].map((v,k)=>v+o[k]);Q[1]=qmul(qmul(q,whirl(0,t*.44,0)),j('chest'))
  const hang=(b,turn)=>{const u=UP[b],o=spin(Q[u],F[N[b]]);P[b]=P[u].map((v,k)=>v+o[k]);Q[b]=qmul(Q[u],turn)}
  hang(2,j('neck'));for(const [i,n] of [[3,'A'],[6,'B']]){hang(i,j('arm'+n));hang(i+1,whirl(-(s['fold'+n]??0),0,0));hang(i+2,j('hand'+n))}for(const [i,n] of [[9,'A'],[12,'B']]){hang(i,j('leg'+n));hang(i+1,whirl(s['bend'+n]??0,0,0));hang(i+2,j('foot'+n))}hang(15,[0,0,0,1])
  const b=new Float64Array(16*7);for(let i=0;i<16;i++){b.set(P[i],i*7);b.set(Q[i],i*7+3)}return b
}
// How upright the game lays a body at a speed: thrust holds the weight and pushes the air aside.
const lean=v=>min(1.15,atan2(v*v*.0023,16.7)),ease=(a,b,x)=>{const k=max(0,min(1,(x-a)/(b-a)));return k*k*(3-2*k)}
const mixed=k=>{const o={};for(const n in hover){const a=hover[n],b=fly[n]??(Array.isArray(a)?[0,0,0]:0);o[n]=Array.isArray(a)?a.map((v,i)=>v+(b[i]-v)*k):a+(b-a)*k}return o}
const at=(who,v)=>({q:whirl(lean(v),0,0),bone:stand(who,mixed(ease(45,175,v)),whirl(lean(v),0,0))})
const place=(b,n)=>[...b.subarray(I(n),I(n)+3)],turn=(b,n)=>[...b.subarray(I(n)+3,I(n)+7)],sub=(a,b)=>a.map((v,k)=>v-b[k]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const apart=(p,q)=>{const d=abs(p[0]*q[0]+p[1]*q[1]+p[2]*q[2]+p[3]*q[3]);return 2*acos(min(1,d))}
const hinge=(b,up,n)=>{const r=qmul(back(turn(b,up)),turn(b,n));return 2*atan2(r[0],r[3])}
// Fly for a while and look at every picture.
function run(who,{v=()=>[0,0,0],seconds=6,settle=4,f={},step=()=>{},seed=1,calm=false,pose=null,every=2}={}){
  const F=it.makeFlow(FRAMES[who],{seed,name:who,calm}),out=[];let k=0
  for(let t=-settle;t<seconds-1e-9;t+=DT,k++){const V=v(max(0,t),t),base=pose??at(who,hypot(...V)),g={v:V,face:[0,0,1],...f};step(g,t);F.step(g,{tick:k,dt:DT});if(t>=-1e-9&&k%every===0)out.push({t,v:V,base:base.bone,q:base.q,bone:F.lay(base.bone,base.q).bone.slice(),flow:{...F.look,toes:[...F.look.toes]}})}
  return {out,F}
}
const ahead=s=>()=>[0,0,s]
// Strength and lateness of one swinging number at a known beat.
const swing=(xs,ts,f)=>{let a=0,b=0,m=0;for(const x of xs)m+=x/xs.length;xs.forEach((x,i)=>{a+=(x-m)*cos(2*PI*f*ts[i]);b+=(x-m)*sin(2*PI*f*ts[i])});return {size:2*hypot(a,b)/xs.length,late:atan2(b,a)}}
const unroll=a=>{const o=[a[0]];for(let i=1;i<a.length;i++){let d=a[i]-o[i-1];while(d<-.35)d+=2*PI;while(d>2*PI-.35)d-=2*PI;o.push(o[i-1]+d)}return o}
// How far each part is tipped about the line through both shoulders.
const tipped=(o,n)=>{const r=qmul(turn(o.bone,n),back(turn(o.base,n)));return 2*atan2(r[0],r[3])}
const steady=(who,s,o={})=>{const F=it.makeFlow(FRAMES[who],{seed:1,name:who}),f=F.beatAt(s,o.f?.sea?.wet??0),{out}=run(who,{v:ahead(s),seconds:max(4,3/f),settle:6,...o});return {f:beatOf(out),out}}
// The beat that is truly there: turns of the wave between the first picture and the last.
const beatOf=out=>{let n=0;for(let i=1;i<out.length;i++){let d=out[i].flow.beat-out[i-1].flow.beat;if(d<-.5)d+=1;n+=d}return n/(out.at(-1).t-out[0].t)}
const inPhase=(out,get)=>{let a=0,b=0,m=0;const x=out.map(get);for(const v of x)m+=v/x.length;x.forEach((v,i)=>{const p=2*PI*out[i].flow.beat;a+=(v-m)*cos(p);b+=(v-m)*sin(p)});return {size:2*hypot(a,b)/x.length,late:atan2(b,a)}}

test('it is there',()=>{for(const n of ['makeFlow','shares','felt','STROUHAL'])assert.ok(it[n],n)})

test('one wave goes down the body: each part is a little later than the one before it, and swings a little further',()=>{
  for(const who of ['slim','chai','long','heavy'])for(const s of [60,120,280]){
    const {out}=steady(who,s),parts=['chest','pelvis','hipB','kneeB','ankleB'].map(n=>inPhase(out,o=>tipped(o,n))),late=unroll(parts.map(p=>p.late))
    for(let i=1;i<parts.length;i++){assert.ok(late[i]>late[i-1]+.05,`${who} at ${s}: part ${i} is ${(late[i]-late[i-1]).toFixed(2)} rad later`);assert.ok(parts[i].size>parts[i-1].size*1.03,`${who} at ${s}: ${parts.map(p=>(p.size*DEG).toFixed(1)).join(' ')} degrees`)}
    const toes=out.map(o=>o.flow.toes[1]);assert.ok(max(...toes)-min(...toes)>.02,'the toes move too')
  }
})
test('the same down an arm: shoulder, elbow, wrist, fingers',()=>{
  for(const who of ['chai','long'])for(const s of [0,60,280]){
    const {out}=steady(who,s),parts=['shoulderA','elbowA','wristA'].map(n=>inPhase(out,o=>{const r=qmul(back(turn(o.base,n)),turn(o.bone,n));return 2*atan2(r[0],r[3])})),late=unroll(parts.map(p=>p.late))
    for(let i=1;i<3;i++){assert.ok(late[i]>late[i-1]+.05,`${who} at ${s}: ${late.map(x=>x.toFixed(2))}`);assert.ok(parts[i].size>parts[i-1].size,`${who} at ${s}: ${parts.map(p=>(p.size*DEG).toFixed(1)).join(' ')} degrees`)}
    const f=out.map(o=>o.flow.fingers);assert.ok(max(...f)-min(...f)>.08,'fingers open and close')
  }
})
// The one relation swimmers and fish keep: beat x how far the foot travels / how fast it goes, 0.2 to 0.4.
// The widest its path gets, seen from the middle of the body.
const travel=out=>{const y=out.filter((_,i)=>i%3===0).map(o=>place(o.bone,'ankleB'));let m=0;for(let i=0;i<y.length;i++)for(let j=0;j<i;j++)m=max(m,hypot(...sub(y[i],y[j])));return m}
test('beat, travel of the foot and felt speed keep the relation of swimmers from 5 to 300 m/s',()=>{
  const seen=[];for(const who of ['slim','heavy','chai','mei','ra','long'])for(const s of [5,8,12,20,35,58,90,150,220,300]){const {f,out}=steady(who,s),A=travel(out),St=f*A/it.felt(FRAMES[who],s);seen.push([who,s,f.toFixed(2),A.toFixed(2),St.toFixed(3)].join(' '));if(!(St>=.2&&St<=.4))seen.push('  ^ out')}
  if(process.env.SAY)console.log(seen.join('\n'));assert.ok(!seen.some(x=>/out/.test(x)),seen.join('\n'))
})
test('the beat is calm: under one and a half a second up to a cruise, under three at the top, and never faster for a heavier body',()=>{
  const b=(who,s)=>it.makeFlow(FRAMES[who],{seed:1,name:'same'}).beatAt(s)
  for(const who in FRAMES){for(const s of [0,2,5,20,58])assert.ok(b(who,s)>.3&&b(who,s)<1.5,`${who} ${s} ${b(who,s)}`);assert.ok(b(who,300)>b(who,58)&&b(who,300)<3,`${who} ${b(who,300)}`)}
  for(const s of [0,20,58,300])assert.ok(b('heavy',s)<b('slim',s)&&b('slim',s)<b('chai',s),`${s}: ${['heavy','slim','chai'].map(w=>b(w,s).toFixed(2))}`)
})
const jumps=out=>{let most=0,where='';for(let i=1;i<out.length;i++)for(let b=0;b<16;b++){const p=[out[i-1],out[i]].map(o=>{const n=N[b],u=UP[b],q=turn(o.bone,n),w=turn(o.base,n);return [u<0?q:qmul(back(turn(o.bone,N[u])),q),u<0?w:qmul(back(turn(o.base,N[u])),w)]}),d=max(0,apart(p[0][0],p[1][0])-apart(p[0][1],p[1][1]))*DEG;if(d>most){most=d;where=N[b]+' at '+out[i].t.toFixed(2)+' s, '+hypot(...out[i].v).toFixed(0)+' m/s'}}return {most,where}}
test('while speed changes smoothly no joint jumps more than two degrees between two pictures',()=>{
  const ways={still:()=>[0,0,0],'up to 300':t=>[0,0,min(300,t*t*(t<6?3:0)+(t<6?0:108+40*(t-6)))],'back down':t=>[0,0,300*(1-ease(0,8,t))],turning:t=>[70*sin(t*.8),12*sin(t*.5),70*cos(t*.8)],wavering:t=>[0,0,25+22*sin(t*1.3)]}
  for(const who of ['slim','heavy','chai','mei','ra','long'])for(const n in ways){const {out}=run(who,{v:ways[n],seconds:n==='up to 300'?11:9}),j=jumps(out);if(process.env.SAY)console.log(who,n,j.most.toFixed(2),j.where);assert.ok(j.most<=2,`${who}, ${n}: ${j.most.toFixed(2)} degrees, ${j.where}`)}
})
test('no joint is ever quite still, and nothing shakes',()=>{
  for(const who of ['slim','chai'])for(const s of [0,6,30,60,300]){const {out}=run(who,{v:ahead(s),seconds:5})
    for(let b=0;b<16;b++){let still=0,turns=0,way=0;for(let i=1;i<out.length;i++){const d=apart(turn(out[i-1].bone,N[b]),turn(out[i].bone,N[b]))+hypot(...sub(place(out[i-1].bone,N[b]),place(out[i].bone,N[b])));if(d<2e-5)still++}
      for(let i=1;i<out.length;i++){const d=Math.sign(place(out[i].bone,N[b])[2]-place(out[i-1].bone,N[b])[2]);if(d&&d!==way){way=d;turns++}}
      assert.ok(still<out.length*.05,`${who} at ${s}: ${N[b]} stood for ${still} of ${out.length}`);assert.ok(turns<5*8,`${who} at ${s}: ${N[b]} turned back ${turns} times in 5 s`)}}
})
const strike={act:{kind:'strike',shape:'tap',live:true,tip:60,left:1}}
const same=(a,b,names,tol=0)=>{for(const n of names)for(let k=0;k<7;k++)if(!(abs(a[I(n)+k]-b[I(n)+k])<=tol))return n;return null}
test('a strike, a grab and a blow of the hand keep their pose: trunk, arms and blade to the last bit, legs move at most a fifth',()=>{
  const free=run('slim',{v:ahead(60)}).out,size=o=>max(...['kneeA','ankleA','kneeB','ankleB'].map(n=>{const x=o.map(p=>tipped(p,n));return max(...x)-min(...x)}))
  for(const f of [strike,{act:{kind:'grab',shape:'grab',live:true,tip:0,left:1}},{fist:{move:'jab',phase:'live'}},{fist:{move:null,reel:.3,reelFor:.4}}]){const {out}=run('slim',{v:ahead(60),f})
    for(const o of out)assert.equal(same(o.bone,o.base,['pelvis','chest','head','back','shoulderA','elbowA','wristA','shoulderB','elbowB','wristB','hipA','hipB'].slice(0,10)),null)
    assert.ok(size(out)<=.21*size(free),`legs ${size(out)} of ${size(free)}`)}
  // From free flight into a strike: a twelfth of a second later the pose is the strike's own.
  const {out}=run('slim',{v:ahead(60),seconds:1,every:1,step:(g,t)=>{if(t>=.5&&t<.8)Object.assign(g,strike)}})
  for(const o of out)if(o.t>=.5+1/12&&o.t<.8)assert.equal(same(o.bone,o.base,['chest','wristA','wristB','head']),null,`at ${o.t}`)
})
test('guarding, casting, holding and being held leave the arms at a fifth or less',()=>{
  const reach=o=>{const x=o.map(p=>hypot(...sub(place(p.bone,'wristB'),place(p.base,'wristB'))));return max(...x)},whole=reach(run('slim',{v:ahead(60)}).out)
  for(const f of [{guard:.2},{draw:{age:.2}},{seam:{}},{gather:true},{hold:{to:1}},{heldBy:[1]}]){const r=reach(run('slim',{v:ahead(60),f}).out);assert.ok(r<=.2*whole,`${Object.keys(f)} ${r} of ${whole}`)}
})
test('the light of a blade starts in the hand and is as long as ever',()=>{
  const F=it.makeFlow(FRAMES.slim,{seed:1,name:'slim'}),{q,bone}=at('slim',60);for(let k=0;k<400;k++){F.step({v:[0,0,60],face:[0,0,1]},{tick:k,dt:DT});const o=F.lay(bone,q),h=place(o.bone,'wristB').map((v,i)=>v+spin(turn(o.bone,'wristB'),[0,-.17,0])[i]);assert.ok(hypot(...sub(h,o.hand))<1e-9);assert.ok(abs(hypot(...sub(o.tip,o.hand))-3.4)<1e-9)}
})
test('elbows and knees never bend the wrong way, whatever they do and however straight they were',()=>{
  for(const who of ['slim','chai','heavy'])for(const pose of [null,{q:[0,0,0,1],bone:stand(who,straight)}])for(const v of [()=>[0,0,0],ahead(20),ahead(60),ahead(300),t=>[200*sin(t*3),0,200*cos(t*3)],t=>[0,0,t%2<1?250:0]]){const {out}=run(who,{v,pose,seconds:4})
    for(const o of out){for(const s of 'AB'){assert.ok(hinge(o.bone,'hip'+s,'knee'+s)>=-1e-9,`${who} knee ${hinge(o.bone,'hip'+s,'knee'+s)}`);assert.ok(-hinge(o.bone,'shoulder'+s,'elbow'+s)>=-1e-9,'elbow');assert.ok(hinge(o.bone,'hip'+s,'knee'+s)<2.6&&-hinge(o.bone,'shoulder'+s,'elbow'+s)<2.7)
      const r=qmul(back(turn(o.bone,'hip'+s)),turn(o.bone,'knee'+s));assert.ok(hypot(r[1],r[2])<1e-9,'a knee is a hinge')}}}
})
test('bones keep their length, and turns stay turns',()=>{
  for(const s of [0,30,300]){const {out}=run('long',{v:ahead(s),seconds:3});for(const o of out)for(let b=1;b<16;b++){if(b===3||b===6)continue;const l=x=>hypot(...sub(place(x,N[b]),place(x,N[UP[b]])));assert.ok(abs(l(o.bone)-l(o.base))<1e-6,N[b]);assert.ok(abs(hypot(...turn(o.bone,N[b]))-1)<1e-6)}
    for(const o of out)for(const n of ['shoulderA','shoulderB'])assert.ok(abs(hypot(...sub(place(o.bone,n),place(o.bone,'chest')))-hypot(...sub(place(o.base,n),place(o.base,'chest'))))<.05,'a shoulder slides five centimetres at most')}
})
test('no foot goes lower than a foot that stands on the floor, or than the pose had it',()=>{
  for(const who of ['slim','chai','heavy','long'])for(const v of [()=>[0,0,0],ahead(5),ahead(40),ahead(120),t=>[0,0,t%3<1.5?120:0]]){const {out}=run(who,{v,seconds:5});for(const o of out){const low=b=>min(place(b,'ankleA')[1],place(b,'ankleB')[1]);assert.ok(low(o.bone)>=min(-2.04,low(o.base))-1e-9,`${who} ${low(o.bone)}`);for(let b=0;b<16;b++)assert.ok(o.bone[b*7+1]>-2.3)}}
})
test('on the ground only breath, weight and hanging arms: the feet do not move at all, and a walk is left as it is',()=>{
  const pose={q:[0,0,0,1],bone:stand('chai',{...straight,bendA:.2,bendB:.2,legA:[-.1,0,-.1],legB:[-.1,0,.1]})},{out}=run('chai',{pose,f:{onFoot:true},seconds:8})
  for(const o of out)assert.equal(same(o.bone,o.base,['ankleA','ankleB']),null);const sway=out.map(o=>place(o.bone,'pelvis')[0]);assert.ok(max(...sway)-min(...sway)>.012&&max(...sway)-min(...sway)<.09,'the weight goes from foot to foot')
  const chest=out.map(o=>tipped(o,'chest'));assert.ok(max(...chest)-min(...chest)>.02,'it breathes');for(const o of out)for(const s of 'AB'){const l=(a,b)=>hypot(...sub(place(o.bone,a+s),place(o.bone,b+s)))-hypot(...sub(place(o.base,a+s),place(o.base,b+s)));assert.ok(abs(l('hip','knee'))<1e-6&&abs(l('knee','ankle'))<2e-3)}
  const walk=run('chai',{pose,v:ahead(15),f:{onFoot:true},seconds:3}).out;for(const o of walk)assert.equal(same(o.bone,o.base,['pelvis','hipA','kneeA','ankleA','hipB','kneeB','ankleB']),null);assert.ok(max(...walk.map(o=>abs(tipped(o,'shoulderA'))))<.06)
})
test('under water the wave is slower and larger, and keeps the relation',()=>{
  for(const s of [12,40]){const dry=steady('long',s),wet=steady('long',s,{f:{sea:{wet:1}}});assert.ok(wet.f<dry.f*.85,`${wet.f} ${dry.f}`);assert.ok(travel(wet.out)>travel(dry.out)*1.05);const St=wet.f*travel(wet.out)/it.felt(FRAMES.long,s);assert.ok(St>=.2&&St<=.4,`${St}`)}
})
test('levels: upright and treading, then lying along the way, then nearly a straight line',()=>{
  const tilt=o=>{const c=place(o.bone,'head'),p=place(o.bone,'pelvis'),d=sub(c,p);return atan2(d[2],d[1])*DEG},mean=a=>a.reduce((x,y)=>x+y,0)/a.length,knee=o=>(hinge(o.bone,'hipA','kneeA')+hinge(o.bone,'hipB','kneeB'))/2,S=s=>run('long',{v:ahead(s),seconds:6}).out
  const [a,b,c,d]=[0,25,90,300].map(S);assert.ok(abs(mean(a.map(tilt)))<12,'upright');assert.ok(mean(b.map(tilt))>28,`slow flight lies ${mean(b.map(tilt))}`);assert.ok(mean(c.map(tilt))>50,`${mean(c.map(tilt))}`)
  const one=(o,k)=>{const x=o.map(p=>hinge(p.bone,'hipA','kneeA')-hinge(p.bone,'hipB','kneeB')+(hinge(p.base,'hipB','kneeB')-hinge(p.base,'hipA','kneeA')));return max(...x)-min(...x)};assert.ok(one(a)>.35,`treading, the legs take turns: ${one(a)}`);assert.ok(one(d)<one(a)*.6,`${one(d)}`)
  assert.ok(mean(d.map(knee))<mean(b.map(knee))&&mean(d.map(knee))<.45,`straight at the top: ${mean(d.map(knee))}`);assert.ok(travel(d)<travel(c)*.75,'and a finer ripple')
})
test('in a turn the chest leads and the legs swing out late; when it stops the legs come forward and the arms open',()=>{
  const turnIn=t=>t<1?[0,0,60]:t<2?[60*sin((t-1)*PI/2),0,60*cos((t-1)*PI/2)]:[60,0,0],still=at('long',60),{out}=run('long',{v:turnIn,seconds:3.5,pose:still}),straight_=run('long',{v:ahead(60),seconds:3.5,pose:still}).out
  const side=(o,p,n,m)=>dot(sub(sub(place(o.bone,n),place(o.bone,m)),sub(place(p.bone,n),place(p.bone,m))),[1,0,0]),chest=out.map((o,i)=>side(o,straight_[i],'head','chest')),legs=out.map((o,i)=>side(o,straight_[i],'ankleB','hipB')),when=(x,s)=>{const m=max(...x.map(v=>v*s));return out[x.findIndex(v=>v*s>m*.5)].t}
  if(process.env.SAY)console.log('turn: chest',max(...chest).toFixed(2),'at',when(chest,1),'legs',min(...legs).toFixed(2),max(...legs).toFixed(2),'at',when(legs,-1));assert.ok(max(...chest)>.05,'the chest goes into the turn');assert.ok(min(...legs)<-.12,`the legs swing out: ${min(...legs)}`);assert.ok(when(legs,-1)>when(chest,1)+.08,`chest ${when(chest,1)} s, legs ${when(legs,-1)} s`)
  const stop=t=>[0,0,t<1?60:max(0,60-60*(t-1)/.5)],s=run('long',{v:stop,seconds:2.2,pose:{q:[0,0,0,1],bone:stand('long',hover)}}).out,go=run('long',{v:ahead(60),seconds:2.2,pose:{q:[0,0,0,1],bone:stand('long',hover)}}).out,fwd=s.map((o,i)=>(place(o.bone,'ankleB')[2]-place(o.bone,'hipB')[2])-(place(go[i].bone,'ankleB')[2]-place(go[i].bone,'hipB')[2]));if(process.env.SAY)console.log('stop: legs forward',max(...fwd).toFixed(2));assert.ok(max(...fwd)>.25,`${max(...fwd)}`)
  const wide=o=>place(o.bone,'wristB')[0]-place(o.bone,'wristA')[0];assert.ok(max(...s.filter(o=>o.t>1.2&&o.t<1.7).map(wide))>max(...go.map(wide))+.08,'open')
})
// The way a turning body is rolled about its own way: positive is toward the side it turns to.
const rolled=(o,n)=>{const h=hypot(o.v[0],o.v[2]),side=[o.v[2]/h,0,-o.v[0]/h],x=spin(turn(o.bone,n),[1,0,0]);return -Math.asin(max(-1,min(1,x[1])))*Math.sign(dot(x,side))}
// A body that looks along its way, as in open flight.
const along=(who,v)=>{const s=hypot(...v),q=qmul(whirl(0,atan2(v[0],v[2]),0),whirl(lean(s),0,0));return {q,bone:stand(who,mixed(ease(45,175,s)),q)}}
const bend=(s,rate,from=1,to=3)=>t=>{const a=rate*max(0,min(to,t)-from);return [s*sin(a),0,s*cos(a)]}
const openly=(who,way,seconds)=>{const F=it.makeFlow(FRAMES[who],{seed:1,name:who}),out=[];let k=0;for(let t=-4;t<seconds-1e-9;t+=DT,k++){const v=way(max(0,t)),h=hypot(v[0],v[2]),base=along(who,v);F.step({v,face:h>1?[v[0]/h,0,v[2]/h]:[0,0,1]},{tick:k,dt:DT});if(t>=-1e-9&&k%2===0)out.push({t,v,base:base.bone,q:base.q,bone:F.lay(base.bone,base.q).bone.slice()})}return out}
test('it banks into a turn: further the harder it turns, the chest before the hips, level again afterwards, and the eyes stay nearer to level',()=>{
  const most=[];for(const [s,rate] of [[46,.6],[46,1.6],[200,1.6]])for(const way of [1,-1]){// The stance itself is twisted a little, so what counts is how much further it is rolled than the same body flying straight on.
    const out=openly('chai',bend(s,rate*way),5),ahead_=openly('chai',bend(s,0),5),flat=Object.fromEntries(['chest','pelvis','head'].map(n=>[n,ahead_.reduce((m,o)=>m+rolled(o,n),0)/ahead_.length])),mid=out.filter(o=>o.t>2&&o.t<3),mean=n=>mid.reduce((m,o)=>m+(rolled(o,n)-flat[n])*way,0)/mid.length*DEG,c=mean('chest'),h=mean('pelvis'),e=mean('head')
    if(process.env.SAY)console.log('bank at',s,'m/s,',(rate*DEG).toFixed(0),'degrees a second: chest',c.toFixed(0),'hips',h.toFixed(0),'head',e.toFixed(0))
    if(way>0)most.push(c);assert.ok(c>14&&c<66,`${s} m/s: ${c}`);assert.ok(abs(h-c)<14,`hips ${h}, chest ${c}`);assert.ok(e<c*.72,`head ${e}, chest ${c}`)
    const first=n=>{const k=out.findIndex(o=>o.t>1&&(rolled(o,n)-flat[n])*way*DEG>c*.6);return out[k].t};assert.ok(first('pelvis')>first('chest')+.04,`chest ${first('chest')}, hips ${first('pelvis')}`)
    const end=out.filter(o=>o.t>4.4);assert.ok(end.every(o=>abs(rolled(o,'chest')-flat.chest)*DEG<10),'level again: '+max(...end.map(o=>abs(rolled(o,'chest')-flat.chest)*DEG)).toFixed(1))}
  assert.ok(most[0]+8<most[1]&&most[1]<most[2],most.join(' '));assert.ok(most[1]>38,`${most[1]}`)
})
test('speeding up the chest goes first, then the hips, then the legs',()=>{
  for(const top of [46,200]){const go=t=>[0,0,min(top,max(0,t-1)*135)],// eight starts of the wave, so that only the lean is left
    outs=[1,2,3,4,5,6,7,8].map(seed=>run('chai',{v:go,seconds:3.5,seed,pose:{q:[0,0,0,1],bone:stand('chai',straight)}}).out),out=outs[0],tip=n=>out.map((_,i)=>outs.reduce((m,o)=>m+tipped(o[i],n),0)/8),half=n=>{const a=tip(n),end=a.slice(-45).reduce((x,y)=>x+y,0)/45;return out[a.findIndex((x,i)=>out[i].t>1&&x>end*.5)].t},t=['chest','pelvis','hipB'].map(half)
    if(process.env.SAY)console.log('speeding up to',top,': half way chest, hips, legs',t.map(x=>x.toFixed(2)).join(' '));assert.ok(t[1]>t[0]+.03&&t[2]>t[1]+.03,t.join(' '))}
})
test('a turn may be written with either sign: every bone lands in the same place',()=>{
  const F=it.makeFlow(FRAMES.chai,{seed:1,name:'chai'}),v=[0,0,46];for(let k=0;k<600;k++)F.step({v,face:[0,0,1]},{tick:k,dt:DT});const p=along('chai',v),A=[...F.lay(p.bone,p.q).bone]
  for(let b=0;b<16;b++){const other=p.bone.slice();for(let k=3;k<7;k++)other[b*7+k]*=-1;const B=F.lay(other,p.q).bone;for(let i=0;i<16;i++)assert.ok(hypot(...sub([...B.subarray(i*7,i*7+3)],A.slice(i*7,i*7+3)))<1e-9,`${N[b]} the other way round moves ${N[i]}`)}
})
test('the hardest things a hand can ask for: right about, right angles, from full speed to nothing. The wave never turns a bone more than five degrees a picture beyond what the pose does',()=>{
  const to=(a,b,g)=>t=>{const d=sub(b,a),l=hypot(...d),k=min(1,max(0,t-1)*g/l);return a.map((x,i)=>x+d[i]*k)},worst=[]
  for(const [name,way] of [['right about',to([46,0,0],[-46,0,0],135)],['right angle',to([0,0,46],[46,0,0],135)],['fast right about',to([0,0,200],[0,0,-200],400)],['fast right angle',to([0,0,300],[300,0,0],400)],['nothing',to([0,0,200],[0,0,0],260)],['up and over',to([0,46,0],[0,-46,20],135)]])for(const who of ['chai','slim']){
    // The pose keeps looking where it looked: the fight turns a face late.
    const face=way(0),h=hypot(face[0],face[2]),f=h>1?[face[0]/h,0,face[2]/h]:[0,0,1],F=it.makeFlow(FRAMES[who],{seed:1,name:who}),yaw=whirl(0,atan2(f[0],f[2]),0),bone=stand(who,mixed(.3),yaw);let was=null,m=[0]
    for(let k=-480;k<480;k++){F.step({v:way(max(0,k*DT)),face:f},{tick:k+480,dt:DT});if(k&1)continue;const now=F.lay(bone,yaw).bone.slice();if(was)for(const n of N){const d=apart(turn(now,n),turn(was,n))*DEG;if(d>m[0])m=[d,n,k*DT]}was=now}
    worst.push(`${name} ${who} ${m[0].toFixed(1)} ${m[1]} at ${m[2]?.toFixed(2)}`);assert.ok(process.env.SAY||m[0]<5,worst.at(-1))}
  if(process.env.SAY)console.log(worst.join('\n'));assert.ok(worst.every(w=>+w.match(/ (\d+\.\d) /)[1]<5),worst.join('; '))
})
test('landing, taking off, and a lean that crosses over from one side to the other: no snap in any of them',()=>{
  const step=(who,seconds,f)=>{const F=it.makeFlow(FRAMES[who],{seed:1,name:who});let was=null,m=[0];for(let k=0;k<seconds*120;k++){const g=f(k*DT);F.step(g,{tick:k,dt:DT});if(k&1)continue;const now=F.lay(g.bone,g.q).bone.slice();if(was&&k>240)for(const n of N){const d=apart(turn(now,n),turn(was,n))*DEG;if(d>m[0])m=[d,n,(k*DT).toFixed(2)]}was=now}return m}
  const q0=[0,0,0,1],up_=stand('chai',straight),flat=[0,0,1]
  // a second on a roof, a second in the air, several times, still and on the way
  for(const v of [[0,0,0],[0,0,20]]){const m=step('chai',8,t=>({v:t%2<1?[0,0,0]:v,face:flat,onFoot:t%2<1,bone:up_,q:q0}));if(process.env.SAY)console.log('landing and taking off at',v[2],...m);assert.ok(m[0]<(v[2]?5:4),m.join(' '))} // at 20 m/s the ground takes the speed away in a single step
  // the pose leans one way and stays, while the way of the flight turns right about
  const q=whirl(.55,0,0),leans=stand('chai',straight,q),m=step('chai',6,t=>({v:[0,0,46*max(-1,min(1,(3-t)/.34))],face:flat,bone:leans,q}));if(process.env.SAY)console.log('crossing over',...m);assert.ok(m[0]<4,m.join(' '))
})
test('a dash takes the way of the flight round in a single step: the bank follows, and turns no bone by a jerk',()=>{
  for(const who of ['chai','slim']){const F=it.makeFlow(FRAMES[who],{seed:1,name:who}),bone=stand(who,mixed(.2));let was=null,m=[0],k=0
    // a tight bend, and then all at once somewhere else, as when two are on each other
    for(let t=0;t<8;t+=DT,k++){const n=Math.floor(t),a=1.8*(t-n),way=n%2?[106,0,95]:[46*sin(a),0,46*cos(a)];F.step({v:way,face:[way[0]/hypot(...way),0,way[2]/hypot(...way)]},{tick:k,dt:DT});if(k&1)continue;const now=F.lay(bone,[0,0,0,1]).bone.slice();if(was&&t>1)for(const b of N){const d=apart(turn(now,b),turn(was,b))*DEG;if(d>m[0])m=[d,b,t.toFixed(2)]}was=now}
    if(process.env.SAY)console.log('a dash out of a bend',who,...m);assert.ok(m[0]<7,m.join(' '))} // chosen: 35 with the line of the roll taken straight from the way of the flight
})
test('a hit breaks the wave, and it comes back over half a second',()=>{
  const {out}=run('chai',{v:ahead(60),seconds:3,step:(g,t)=>{if(t>=1&&t<1.6)g.down=.5}}),size=(a,b)=>{let m=0;for(const o of out)if(o.t>=a&&o.t<b)m=max(m,abs(tipped(o,'ankleB')-0));return m}
  for(const o of out)if(o.t>1.12&&o.t<1.6)assert.equal(same(o.bone,o.base,N),null,'the blow has the body to itself');assert.ok(size(1.6,1.75)<size(2.4,3)*.6);assert.ok(size(2.4,3)>.1)
})
test('no two bodies move alike: not two of the same frame, and not for long',()=>{
  const who=['chai','mei','ra'],all=who.map((w,i)=>run(w,{v:ahead(30),seconds:20,seed:i+1}).out),beats=all.map(beatOf);for(let i=0;i<3;i++)for(let j=0;j<i;j++){assert.ok(abs(beats[i]-beats[j])>.01,`${beats}`);let near=0;all[i].forEach((o,k)=>{let d=0;for(const n of ['ankleB','wristA','head'])d+=hypot(...sub(place(o.bone,n),place(all[j][k].bone,n)));if(d<.03)near++});assert.ok(near<all[i].length*.05,`${near} pictures alike`)}
  const a=run('long',{v:ahead(30),seed:0}).out,b=run('long',{v:ahead(30),seed:1}).out;assert.ok(a.some((o,k)=>hypot(...sub(place(o.bone,'ankleB'),place(b[k].bone,'ankleB')))>.1),'two of one kind')
  const c=run('long',{v:ahead(30),seed:1}).out;assert.deepEqual(c.map(o=>[...o.bone]),b.map(o=>[...o.bone]),'and the same body is always the same')
})
test('eyes that want calm get a third of it',()=>{
  for(const s of [0,60]){const a=run('long',{v:ahead(s)}).out,b=run('long',{v:ahead(s),calm:true}).out;for(const n of ['ankleB','wristA','chest']){const z=o=>{const x=o.map(p=>tipped(p,n));return max(...x)-min(...x)};assert.ok(z(b)<z(a)*.42&&z(b)>z(a)*.2,`${n} at ${s}: ${z(b)/z(a)}`)}}
})
test('when time goes back every bone is where it was, and going on from there gives the same again',()=>{
  const F=it.makeFlow(FRAMES.chai,{seed:3,name:'chai'}),pose=at('chai',40),f=k=>({v:[30*sin(k/90),5*sin(k/50),60*cos(k/200)],face:[0,0,1],guard:k%700>600?.1:-1,down:k%900>860?.4:0}),seen=[]
  for(let k=0;k<3600;k++){F.step(f(k),{tick:k,dt:DT});seen.push([...F.lay(pose.bone,pose.q).bone])}
  F.step(f(1200),{tick:1200,dt:DT});assert.deepEqual([...F.lay(pose.bone,pose.q).bone],seen[1200]);for(let k=1201;k<1500;k++){F.step(f(k),{tick:k,dt:DT});assert.deepEqual([...F.lay(pose.bone,pose.q).bone],seen[k],`step ${k}`)}
})
test('a different way taken from there is a new way, and another fight that counts its own steps breaks nothing',()=>{
  const F=it.makeFlow(FRAMES.chai,{seed:3,name:'chai'}),pose=at('chai',40),A={},B_={},free={v:[0,0,40],face:[0,0,1]};for(let k=0;k<900;k++)F.step({...free,...(k>610&&k<700?strike:{})},{tick:k,dt:DT,of:A})
  for(let k=600;k<660;k++)F.step(free,{tick:k,dt:DT,of:A});assert.equal(same(F.lay(pose.bone,pose.q).bone,pose.bone,['wristA']),'wristA','this time there was no strike')
  const was=[...F.lay(pose.bone,pose.q).bone];F.step(free,{tick:40,dt:DT,of:B_});const now=F.lay(pose.bone,pose.q).bone;for(let b=0;b<16;b++)for(let k=0;k<7;k++)assert.ok(abs(now[b*7+k]-was[b*7+k])<.03,N[b])
})
test('nonsense does no harm',()=>{
  const F=it.makeFlow(FRAMES.slim,{seed:1,name:'x'}),{q,bone}=at('slim',60);for(const f of [{},{v:[NaN,0,0]},{v:null},{v:[1e9,0,0]},{v:[0,0,0],down:NaN,act:null,fist:null,sea:null},{v:[0,0,0],face:null}])for(let k=0;k<30;k++){F.step(f,{tick:k,dt:k%7?DT:0});assert.ok(F.lay(bone,q).bone.every(Number.isFinite))}
  const S=it.makeFlow(FRAMES.slim,{seed:1,name:'x'});for(let k=0;k<90;k++)S.step({v:[0,0,0],face:[0,0,1]},{tick:0,dt:DT});const o=S.lay(bone,q).bone;assert.ok(o.every(Number.isFinite)&&!same(o,bone,['wristA'],1e-3)===false,'the first step asked for again and again, as a stage does that shows people standing')
})
test('it costs next to nothing: two bodies, two steps of the law and one picture in under a tenth of a millisecond',()=>{
  const F=[0,1].map(i=>it.makeFlow(FRAMES.slim,{seed:i,name:'c'+i})),{q,bone}=at('slim',60),f={v:[10,0,60],face:[0,0,1]};let k=0;const go=n=>{for(let j=0;j<n;j++){for(const x of F){x.step(f,{tick:k,dt:DT});x.lay(bone,q);x.step(f,{tick:k+1,dt:DT});x.lay(bone,q)}k+=2}};go(3000);const best=[];for(let r=0;r<9;r++){const t=performance.now();go(400);best.push((performance.now()-t)/400)}best.sort((a,b)=>a-b);if(process.env.SAY)console.log('ms a picture for two',best.map(x=>x.toFixed(4)).join(' '));assert.ok(best[4]<.1,`${best[4]} ms`)
})
// ------------------------------------------------------------- who is tired
const FULL=4e7,span=(o,get)=>{const x=o.map(get);return max(...x)-min(...x)},heave=o=>span(o,p=>tipped(p,'chest')),lift=o=>span(o,p=>place(p.bone,'shoulderA')[1]-place(p.base,'shoulderA')[1])
const breaths=o=>{const x=o.map(p=>tipped(p,'chest')),m=x.reduce((a,b)=>a+b)/x.length;let n=0,side=0;for(const v of x){const s=v-m>.15*(max(...x)-m)?1:v-m<-.15*(m-min(...x))?-1:0;if(s&&s!==side){side=s;n++}}return n/2}
test('you can see who is tired: with little light left the chest goes deeper and quicker, and the shoulders lift',()=>{
  for(const who of ['slim','heavy','chai']){const fresh=run(who,{f:{charge:FULL},seconds:12}).out,worn=run(who,{f:{charge:FULL*.01},seconds:12}).out
    assert.ok(heave(worn)>2.5*heave(fresh),`${who}: chest ${heave(worn)} against ${heave(fresh)}`);assert.ok(lift(worn)>lift(fresh)+.1,`${who}: shoulders ${lift(worn)} m, fresh ${lift(fresh)}`)
    const q=breaths(worn)/breaths(fresh);assert.ok(q>1.3&&q<2.6,`${who}: ${q} times as quick`)}
})
test('three hard blows leave somebody breathing hard, and it goes away by itself',()=>{
  const step=(g,t)=>{if(t>=0&&t<3&&t%1<.35)g.act=strike.act},{out}=run('slim',{f:{charge:FULL},seconds:34,step}),part=(a,b)=>heave(out.filter(p=>p.t>a&&p.t<b));assert.ok(part(4,8)>1.7*part(26,34),`${part(4,8)} after the blows, ${part(26,34)} later`)
})
test('tired or not, nothing jerks, feet on the ground stay put, and a blow keeps its own pose',()=>{
  for(const charge of [FULL,0]){const {out}=run('slim',{seconds:8,step:(g,t)=>{g.charge=t>4?FULL-charge:charge}});for(let i=1;i<out.length;i++)for(const n of N)assert.ok(apart(turn(out[i-1].bone,n),turn(out[i].bone,n))*DEG<2,`${n} at ${out[i].t}`)}
  const {out}=run('slim',{f:{charge:0,onFoot:true},seconds:6,settle:6});for(const n of ['ankleA','ankleB'])assert.ok(span(out,p=>place(p.bone,n)[0])<.004&&span(out,p=>place(p.bone,n)[1])<.004,n)
  const hit=run('slim',{f:{charge:0,...strike},seconds:1}).out;for(const p of hit)assert.equal(same(p.bone,p.base,['chest','shoulderA','elbowA','wristA']),null)
})
test('in a match of thirty half of them carry a fifth of their light or less: that is not tired yet, or everybody would be',()=>{const a=run('slim',{f:{charge:FULL*.2}}).out,b=run('slim',{f:{charge:FULL}}).out;assert.ok(abs(heave(a)-heave(b))<1e-9);assert.equal(a.at(-1).flow.worn,0);assert.ok(run('slim',{f:{charge:0}}).out.at(-1).flow.worn>.9)})
test('nobody without a light of their own is thought to be tired',()=>{for(const charge of [undefined,NaN,null])assert.ok(abs(heave(run('slim',{f:{charge}}).out)-heave(run('slim',{f:{charge:FULL}}).out))<1e-9)})
