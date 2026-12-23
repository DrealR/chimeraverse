import {slope,sweep} from './clay.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {grow,SLOTS,MATS} from './body.mjs'
import {anatomy,clothing,joints,shells,head,boots} from './sculpt.mjs'
import {onto} from './body.mjs'
import {plates} from '../figure.mjs'
const KINDS=['aster','oro'],UNIT=1/8192
const point=(m,v)=>[m.pos[v*4]*UNIT,m.pos[v*4+1]*UNIT,m.pos[v*4+2]*UNIT]
const bodies=Object.fromEntries(KINDS.map(k=>[k,[0,1,2].map(l=>grow(k,l))]))
const pieces=(b,name)=>b.parts.filter(p=>p.name===name)
const tris=function*(b,p){for(let k=p.from;k<p.from+p.count;k+=3)yield [b.index[k],b.index[k+1],b.index[k+2]]}

test('every joint of the rig lies inside flesh, and the fist closes round the hilt',()=>{
  for(const kind of KINDS){const d=anatomy(kind),J=joints(kind);for(const [name,p] of Object.entries(J))if(name!=='back')assert.ok(d(...p)<-.02,`${kind} ${name} ${d(...p).toFixed(3)}`)
    const b=bodies[kind][0],g=[J.wristB[0],J.wristB[1]-.17,J.wristB[2]],round=new Set();for(const p of pieces(b,'handB'))for(const t of tris(b,p))for(const v of t){const q=point(b,v),a=q[0]-g[0],c=q[1]-g[1];if(Math.abs(q[2])<.08&&Math.hypot(a,c)<.13)round.add(Math.floor((Math.atan2(c,a)/Math.PI/2+.5)*7.999))}
    assert.equal(round.size,8,`${kind}: skin on every side of the hilt`)}
})

test('the skin is whole: no hole and no loose edge in the closed parts',()=>{
  for(const kind of KINDS)for(const b of bodies[kind])for(const name of ['body','head','handA','handB']){const ps=pieces(b,name);assert.ok(ps.length,`${kind} ${name}`);const seen=new Map();
    for(const p of ps)for(const [a,c,d] of tris(b,p))for(const [u,v] of [[a,c],[c,d],[d,a]]){const k=u*2**24+v;seen.set(k,(seen.get(k)??0)+1)}
    let open=0;for(const [k,n] of seen){const u=Math.floor(k/2**24),v=k%2**24;if((seen.get(v*2**24+u)??0)!==n)open++}assert.equal(open,0,`${kind} level ${b.level} ${name}: ${open} open edges`)}
})

// Corners less edges plus faces is 2 for a skin with nothing bored through it, and falls by 2 for every tunnel. A tunnel leaves no loose edge, so the test above cannot see one.
// Where two sheets touch along one edge, its four faces are paired round the edge, neighbour with neighbour. That can be done two ways, both true of a touch with no width, so for each touch the kinder one counts.
const bored=(b,name)=>{const T=pieces(b,name).flatMap(p=>[...tris(b,p)]),forest=n=>{const up=Int32Array.from({length:n},(_,i)=>i),root=a=>{while(up[a]!==a)a=up[a]=up[up[a]];return a};return {root,join:(a,c)=>{up[root(a)]=root(c)},count:()=>new Set([...up.keys()].map(root)).size}},E=new Map()
  T.forEach((t,i)=>t.forEach((u,j)=>{const v=t[(j+1)%3],k=Math.min(u,v)*2**24+Math.max(u,v);E.has(k)?E.get(k).push(i):E.set(k,[i])}))
  const touch=[...E].filter(([,on])=>on.length>2).map(([k])=>k);assert.ok(touch.length<11,`${touch.length} places where the skin touches itself`)
  const count=ways=>{const fans=forest(T.length*3),skins=forest(T.length);let edges=0;for(const [k,on] of E){const u=Math.floor(k/2**24),v=k%2**24;edges+=on.length/2;let l=on
      if(on.length>2){const P=point(b,u),d=point(b,v).map((x,a)=>x-P[a]),n=Math.hypot(...d),z=d.map(x=>x/n),out=i=>{const w=T[i].find(x=>x!==u&&x!==v),q=point(b,w).map((x,a)=>x-P[a]),h=q[0]*z[0]+q[1]*z[1]+q[2]*z[2];return q.map((x,a)=>x-h*z[a])},x=out(on[0]),y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]],turn=i=>{const q=out(i);return (Math.atan2(q[0]*y[0]+q[1]*y[1]+q[2]*y[2],q[0]*x[0]+q[1]*x[1]+q[2]*x[2])+Math.PI*2)%(Math.PI*2)};l=[...on].sort((p,q)=>turn(p)-turn(q));if(ways>>touch.indexOf(k)&1)l.push(l.shift())}
      for(let m=0;m<l.length;m+=2){const [p,q]=[l[m],l[m+1]];skins.join(p,q);for(const w of [u,v])fans.join(p*3+T[p].indexOf(w),q*3+T[q].indexOf(w))}}
    const size={};T.forEach((_,i)=>{const r=skins.root(i);size[r]=(size[r]??0)+1});const n=Object.values(size).sort((a,c)=>c-a);return {loose:n.slice(1),tunnels:n.length-(fans.count()-edges+T.length)/2}}
  return Array.from({length:2**touch.length},(_,w)=>count(w)).sort((a,c)=>a.tunnels+a.loose.length-c.tunnels-c.loose.length)[0]}
test('nobody can be seen through: no tunnel runs through a trunk, every limb arrives, and no foot comes through its boot',()=>{
  for(const kind of KINDS)for(const b of bodies[kind]){const {loose,tunnels}=bored(b,'body'),shod=boots(kind),J=joints(kind),[,ankle]=J.ankleB,[wx,wrist]=J.wristB,who=`${kind} level ${b.level}`;assert.equal(tunnels,0,`${who}: ${tunnels} tunnels`)
    assert.equal(loose.length,0,`${who}: ${loose.length} pieces float free`)
    const seen=new Set(pieces(b,'body').flatMap(p=>[...tris(b,p)].flat())),Q=[...seen].map(v=>point(b,v));for(const s of [-1,1]){const leg=Math.min(...Q.filter(q=>q[0]*s>.03).map(q=>q[1])),arm=Math.min(...Q.filter(q=>q[0]*s>wx-.15).map(q=>q[1]));assert.ok(leg<ankle+.12,`${who}: a leg ends at ${leg.toFixed(2)}, its ankle is at ${ankle.toFixed(2)}`);assert.ok(arm<wrist+.06,`${who}: an arm ends at ${arm.toFixed(2)}, its wrist is at ${wrist.toFixed(2)}`)}
    let out=-1,at='';for(const q of Q)if(q[1]<ankle+.05){const d=shod(...q);if(d>out){out=d;at=q.map(x=>x.toFixed(2)).join()}}assert.ok(out<0,`${who}: a foot stands ${out.toFixed(3)} m out of its boot at ${at}`)}
})

test('flesh under cloth under armour: at rest no layer comes through the one above it',()=>{
  for(const kind of KINDS){const under=anatomy(kind),cloth=clothing(kind),b=bodies[kind][0];let least=9,low=9,n=0,m=0
    for(const p of pieces(b,'body'))for(const t of tris(b,p))for(const v of t){const q=point(b,v);if(b.pos[v*4+3]>200){least=Math.min(least,under(...q));n++}}
    for(const p of b.parts.filter((p,i,l)=>p.shell&&(p.name!=='plate head'||l.findIndex(q=>q.name===p.name)===i)))for(const t of tris(b,p))for(const v of t){low=Math.min(low,cloth(...point(b,v)));m++}
    assert.ok(n>1000&&m>1000);assert.ok(least>.004,`${kind}: cloth ${least} m above the skin`);assert.ok(low>.002,`${kind}: armour ${low} m above the cloth`)}
})

test('all seventeen plates are there, each on one bone, so a plate can crack, leave and come back',()=>{
  for(const kind of KINDS)for(const b of bodies[kind]){const has=new Set();for(let v=0;v<b.count;v++){const p=b.tag[v*4+1];if(p===255)continue;has.add(p);assert.equal(b.weight[v*4],255);assert.equal(b.bone[v*4],SLOTS.plates+p)}assert.equal(has.size,plates.length,`${kind} level ${b.level}`)}
})

test('weights add to one whole and only touch bones that exist',()=>{
  for(const kind of KINDS)for(const b of bodies[kind])for(let v=0;v<b.count;v++){let s=0;for(let k=0;k<4;k++){s+=b.weight[v*4+k];if(b.weight[v*4+k])assert.ok(b.bone[v*4+k]<b.bones,`${b.bone[v*4+k]}`)}assert.equal(s,255)}
})

test('no block at any size: next to nothing on a body faces squarely along an axis',()=>{
  for(const kind of KINDS)for(const b of bodies[kind]){let flat=0,all=0;for(const p of b.parts)for(const t of tris(b,p)){const [a,c,d]=t.map(v=>point(b,v)),u=c.map((x,k)=>x-a[k]),w=d.map((x,k)=>x-a[k]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],s=Math.hypot(...n);if(!(s>0))continue;all+=s;if(Math.max(...n.map(Math.abs))/s>.99985)flat+=s}
    assert.ok(flat/all<.03,`${kind} level ${b.level}: ${(flat/all*100).toFixed(1)}%`)}
})

test('three levels, each a quarter or less of the one before, inside their ceilings',()=>{
  for(const kind of KINDS){const n=bodies[kind].map(b=>b.index.length/3);assert.ok(n[0]<=130000&&n[1]<=32000&&n[2]<=7000,`${kind} ${n}`);assert.ok(n[1]<n[0]*.34&&n[2]<n[1]*.34,`${kind} ${n}`)}
})

test('grown twice, the same body to the byte',()=>{for(const kind of KINDS){const a=bodies[kind][1],b=grow(kind,1,{fresh:true});assert.deepEqual(Buffer.from(a.pos.buffer),Buffer.from(b.pos.buffer));assert.deepEqual(Buffer.from(a.index.buffer),Buffer.from(b.index.buffer))}})

// how far a point is from a triangle (Ericson, Real-Time Collision Detection, 2005)
const from=(p,a,b,c)=>{const s=(u,v)=>u.map((x,k)=>x-v[k]),o=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2],ab=s(b,a),ac=s(c,a),ap=s(p,a),d1=o(ab,ap),d2=o(ac,ap),at=(v,w)=>Math.hypot(...a.map((x,k)=>x+ab[k]*v+ac[k]*w-p[k]));if(d1<=0&&d2<=0)return at(0,0);const bp=s(p,b),d3=o(ab,bp),d4=o(ac,bp);if(d3>=0&&d4<=d3)return at(1,0);const vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0)return at(d1/(d1-d3),0);const cp=s(p,c),d5=o(ab,cp),d6=o(ac,cp);if(d6>=0&&d5<=d6)return at(0,1);const vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0)return at(0,d2/(d2-d6));const va=d3*d6-d5*d4;if(va<=0&&d4-d3>=0&&d5-d6>=0){const w=(d4-d3)/(d4-d3+d5-d6);return at(1-w,w)}const n=1/(va+vb+vc);return at(vb*n,vc*n)}
const cutParts=(b,name)=>[b.parts.find(p=>p.name==='plate '+name)] // the plate itself comes before what is forged onto it

test('armour has no holes: wherever a plate is cut to be, there is metal',()=>{
  for(const kind of KINDS)for(const [l,room] of [[0,.010],[1,.022]]){const b=bodies[kind][l];for(const [name,s] of Object.entries(shells(kind))){const T=[];for(const p of cutParts(b,name))for(const t of tris(b,p))T.push(t.map(v=>point(b,v)))
    const S=name.endsWith('A')?-1:1,box=s.box;let asked=0,bare=0,where='';for(let n=1;n<4000&&asked<60;n++){const h=q=>{const v=n*q%1;return v},p=[box[0]+(box[3]-box[0])*h(.754877666),box[1]+(box[4]-box[1])*h(.569840291),box[2]+(box[5]-box[2])*h(.438579021)];p[0]*=S;const q=onto(s.top,p);if(Math.abs(s.top(...q))>.002||s.edge(...q)<.012||clothing(kind)(...q)<.0065||q[0]*S<box[0]||q[0]*S>box[3]||q[1]<box[1]||q[1]>box[4]||q[2]<box[2]||q[2]>box[5])continue;asked++;let near=9;for(const t of T){near=Math.min(near,from(q,...t));if(near<room)break}if(near>=room){bare++;where=q.map(x=>x.toFixed(3))+' is '+near.toFixed(3)+' m off, '+s.edge(...q).toFixed(3)+' from the outline'}}
    assert.ok(asked>=30,`${kind} ${name}: only ${asked} points to ask at`);assert.equal(bare,0,`${kind} level ${l} ${name}: bare at ${bare} of ${asked} points, ${where}`)}}
})

test('a plate has a rim all the way round and no torn edge inside it',()=>{
  for(const kind of KINDS)for(const l of [0,1,2]){const b=bodies[kind][l];for(const name of Object.keys(shells(kind))){const seen=new Set(),E=[],twice=[];for(const p of cutParts(b,name))for(const [a,c,d] of tris(b,p))for(const [u,v] of [[a,c],[c,d],[d,a]]){const k=u*2**24+v;if(seen.has(k))twice.push([u,v].map(w=>point(b,w).map(x=>x.toFixed(3))+' e'+(b.pos[w*4+3]*UNIT).toFixed(4)));seen.add(k);E.push([u,v])}
    assert.equal(twice.length,0,`${kind} level ${l} ${name}: ${twice.length} edges used twice the same way, ${twice.slice(0,3).join(' | ')}`);let torn=0;for(const [u,v] of E)if(!seen.has(v*2**24+u)&&Math.max(b.pos[u*4+3],b.pos[v*4+3])*UNIT>.0035)torn++;assert.equal(torn,0,`${kind} level ${l} ${name}: ${torn} torn edges`)}}
})

test('a plate sits on its own limb and on no other',()=>{
  const with_={chest:[.95,'body'],pelvis:[.62,'body']};for(const kind of KINDS){const b=bodies[kind][0],J=joints(kind),far=J.shoulderB[0];for(const name of ['hips','belly'])for(const p of cutParts(b,name))for(const t of tris(b,p))for(const v of t){const q=point(b,v);assert.ok(Math.abs(q[0])<far-(kind==='oro'?.19:.13),`${kind} ${name} reaches the arm at ${q.map(x=>x.toFixed(2))}`)}
    for(const name of ['thighA','thighB','shinA','shinB'])for(const p of cutParts(b,name))for(const t of tris(b,p))for(const v of t){const q=point(b,v);assert.ok(Math.abs(q[0])<far-(kind==='oro'?.19:.13)&&Math.sign(q[0])===(name.endsWith('A')?-1:1),`${kind} ${name} ${q.map(x=>x.toFixed(2))}`)}}
})

test('a horn grows out of the head: its cut root is never seen',()=>{
  const kind='aster',J=joints(kind),H=head(kind),b=bodies[kind][0],horns=b.parts.filter(p=>p.name==='plate head').slice(1).filter(p=>p.count>3000);assert.equal(horns.length,2);for(const p of horns){let v=1e9;for(let k=p.from;k<p.from+p.count;k++)v=Math.min(v,b.index[k]);for(let k=0;k<12;k++){const q=point(b,v+k);assert.ok(H(q[0]-J.head[0],q[1]-J.head[1],q[2]-J.head[2])<-.004,`root ${q.map(x=>x.toFixed(3))}`)}}
})
test('a plate is smooth metal: it bridges a neckline and a hem, and never drops down a step in the cloth',()=>{
  for(const kind of ['aster','oro'])for(const [name,s] of Object.entries(shells(kind))){const b=s.box;let worst=0,where='',seen=0
    for(let n=1;n<30000&&seen<1500;n++){const h=q=>n*q%1,p=[b[0]+(b[3]-b[0])*h(.754877666),b[1]+(b[4]-b[1])*h(.569840291),b[2]+(b[5]-b[2])*h(.438579021)],d=s.top(...p);if(Math.abs(d)>.03||s.edge(...p)<.01)continue;seen++
      for(let j=0;j<3;j++){const q=[...p];q[j]+=.002;const v=Math.abs(s.top(...q)-d)/.002;if(v>worst){worst=v;where=p.map(x=>x.toFixed(3)).join()}}}
    assert.ok(worst<3,`${kind} ${name}: rises ${worst.toFixed(1)} m in a metre at ${where}`)}
})

test('overlapping bands are clean steps: the metal follows its law along every lip, close up',()=>{
  for(const kind of KINDS)for(const name of ['shoulderB','belly']){const b=bodies[kind][0],s=shells(kind)[name],box=s.box,T=[];for(const p of cutParts(b,name))for(const t of tris(b,p))T.push(t.map(v=>point(b,v)))
    assert.ok(s.lips?.length>=2,`${kind} ${name} names its lips`);let asked=0,worst=0,where='';for(let n=1;n<6000&&asked<90;n++){const h=q=>n*q%1,p=[box[0]+(box[3]-box[0])*h(.754877666),s.lips[n%s.lips.length]+(h(.569840291)-.5)*.03,box[2]+(box[5]-box[2])*h(.438579021)],q=onto(s.top,p);if(Math.abs(s.top(...q))>.001||s.edge(...q)<.04||clothing(kind)(...q)<.0075)continue;asked++;let near=9;for(const t of T)near=Math.min(near,from(q,...t));if(near>worst){worst=near;where=q.map(x=>x.toFixed(3))+''}}
    assert.ok(asked>=40,`${kind} ${name}: ${asked} points`);assert.ok(worst<.0045,`${kind} ${name}: ${(worst*1000).toFixed(1)} mm off its law at ${where}`)}
})

test('every ray grows out of its ring: no part of a root is cut off in the air',()=>{
  const b=bodies.oro[0],c=joints('oro').chest[1]+.74,R=.70;let seen=0
  for(const p of b.parts.filter(p=>p.name==='plate wingB')){const first=[...new Set(b.index.subarray(p.from,p.from+p.count))].sort((a,b)=>a-b).slice(0,11).map(v=>point(b,v)),all=[...new Set(b.index.subarray(p.from,p.from+p.count))].map(v=>point(b,v)),far=q=>Math.hypot(q[0],q[1]-c),tip=Math.max(...all.map(far));if(tip<R+.2)continue;seen++;assert.ok(Math.max(...first.map(far))<R+.046,`a root stands ${(Math.max(...first.map(far))-R).toFixed(3)} m out from the middle of a ring .052 m thick`)}
  assert.equal(seen,8)
})

test('a shoulder plate clears the arm inside it, so no lip is pushed out of line',()=>{
  for(const kind of KINDS){const s=shells(kind).shoulderB,air=clothing(kind);let bad=0,all=0;for(let n=1;n<9000;n++){const f=q=>n*q%1,p=[.754877666,.569840291,.438579021].map((r,j)=>s.box[j]+(s.box[j+3]-s.box[j])*f(r)),q=onto(s.top,p);if(Math.abs(s.top(...q))>.002||s.edge(...q)<0)continue;all++;if(air(...q)<.0065)bad++}
    assert.ok(all>3000);assert.ok(bad<=1,`${kind}: the arm comes through at ${bad} of ${all} points`)}
})

test('what is forged has true facings: a point of metal faces the way its own skin does',()=>{
  for(const kind of KINDS){const b=bodies[kind][0],h=joints(kind).head;for(const p of b.parts.filter(p=>p.name==='plate head'||p.name.startsWith('plate wing'))){let off=0,all=0;for(const t of tris(b,p)){const [a,c,d]=t.map(v=>point(b,v)),u=c.map((x,k)=>x-a[k]),w=d.map((x,k)=>x-a[k]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n);if(!(l>1e-9))continue;const m=[0,0,0];for(const v of t)for(let k=0;k<3;k++){const q=b.nor[v]>>>(10*k)&1023;m[k]+=(q>511?q-1024:q)/511}const z=Math.hypot(...m)||1;all+=l;if(n.reduce((s,x,k)=>s+x*m[k],0)/l/z<.70)off+=l}
      assert.ok(off/all<.06,`${kind} ${p.name} from ${p.from}: ${(off/all*100).toFixed(1)}% of it faces the wrong way`)}}
})

test('no crumbs: every piece of a plate is big enough to be a piece of armour',()=>{
  for(const kind of KINDS)for(const l of [0,1]){const b=bodies[kind][l];for(const name of Object.keys(shells(kind)))for(const p of cutParts(b,name)){const up=new Map(),find=v=>{while(up.get(v)!==v)v=up.get(v);return v};for(const t of tris(b,p)){for(const v of t)if(!up.has(v))up.set(v,v);for(const v of t)up.set(find(v),find(t[0]))}
    const size=new Map();for(const t of tris(b,p)){const [a,c,d]=t.map(v=>point(b,v)),u=c.map((x,k)=>x-a[k]),w=d.map((x,k)=>x-a[k]),r=find(t[0]);size.set(r,(size.get(r)??0)+Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])/2)}
    const all=[...size.values()].sort((a,b)=>b-a);assert.ok(all.at(-1)>all[0]*.06,`${kind} level ${l} ${name}: ${all.length} pieces, the smallest ${(all.at(-1)*1e4).toFixed(1)} of ${(all[0]*1e4).toFixed(0)} square cm`)}}
})

test('a lip is one clean line: between its foot and its crest every corner sits at the same height',()=>{
  for(const kind of KINDS)for(const [name,s] of Object.entries(shells(kind)).filter(([,s])=>s.lips)){const b=bodies[kind][0],[p]=cutParts(b,name),seen=new Set([...tris(b,p)].flat());let n=0,off=0
    for(const v of seen){const q=point(b,v);if(s.edge(...q)<.035)continue;for(const [lo,hi] of s.ramps)if(q[1]>lo+.004&&q[1]<hi-.004){n++;if(Math.abs(q[1]-(lo+hi)/2)>.002)off++}}
    assert.ok(n>8&&off<n*.04,`${kind} ${name}: ${off} of ${n} corners sit off the middle line`)}
})

test('a band keeps one shade up to its lip: the corners of a lip face the way their own band does',()=>{
  const face=(b,v)=>[0,10,20].map(k=>{const q=b.nor[v]>>>k&1023;return (q>511?q-1024:q)/511})
  for(const kind of KINDS)for(const [name,s] of Object.entries(shells(kind)).filter(([,s])=>s.lips)){const b=bodies[kind][0],[p]=cutParts(b,name),seen=new Set([...tris(b,p)].flat());let n=0,off=0,g=[0,0,0]
    for(const v of seen){const q=point(b,v);if(s.edge(...q)<.035)continue;for(const [lo,hi] of s.ramps)for(const [y,to] of [[lo,-.012],[hi,.012]])if(Math.abs(q[1]-y)<.003){n++;slope(s.top,q[0],q[1]+to,q[2],.004,g);const l=Math.hypot(...g),m=face(b,v);if(m.reduce((a,x,k)=>a+x*g[k]/l,0)<.97)off++}}
    assert.ok(n>20&&off<n*.04,`${kind} ${name}: ${off} of ${n} lip corners lean into the step`)}
})
test('a body that is not one of the two is refused, whatever it is called',()=>{
  for(const kind of ['toString','constructor','__proto__','Aster','',undefined])assert.throws(()=>grow(kind,0),RangeError,String(kind))
})
test('every corner of a body faces somewhere, the tip of the blade too',()=>{
  for(const kind of KINDS)for(const b of bodies[kind])for(let v=0;v<b.count;v++){const n=[0,10,20].map(k=>(b.nor[v]>>>k&1023)<<22>>22),l=Math.hypot(...n)/511;if(!(l>.98&&l<1.02))assert.fail(`${kind} level ${b.level}, corner ${v} at ${point(b,v).map(x=>x.toFixed(3))}: ${n}`)}
})

test('every corner knows which way it faces, at every level, and so does the very tip of anything drawn along a line',()=>{
  const ten=v=>{v&=1023;return (v>511?v-1024:v)/511},far=(x,y,z)=>Math.abs(Math.hypot(x,y,z)-1)
  for(const kind of ['aster','oro'])for(const l of [0,1,2]){const b=grow(kind,l),bad={};for(const p of b.parts)for(const v of new Set(b.index.subarray(p.from,p.from+p.count))){const n=b.nor[v];if(far(ten(n),ten(n>>10),ten(n>>20))>.01)bad[p.name]=(bad[p.name]??0)+1;if(far(b.tan[v*4]/127,b.tan[v*4+1]/127,b.tan[v*4+2]/127)>.03)bad[p.name+' grain']=(bad[p.name+' grain']??0)+1}assert.deepEqual(bad,{},`${kind} ${l}`)}
  const line=t=>[0,0,t],dir=(g,v)=>[...g.nor.slice(v*3,v*3+3)].map(x=>+x.toFixed(6)+0)
  const flat=sweep({steps:4,sides:8,up:[0,1,0],at:line,rim:(t,u)=>[.1*Math.cos(u*2*Math.PI),.1*(1-t)*Math.sin(u*2*Math.PI)]}),point=sweep({steps:4,sides:8,up:[0,1,0],at:line,rim:(t,u)=>[.1*Math.min(t,1-t)*0,0]})
  const tip=4*9;for(const v of [tip,tip+8]){const [x,y,z]=dir(flat,v),at=[flat.pos[v*3],flat.pos[v*3+1]];assert.ok(x*at[0]+y*at[1]>0,'the end of a flat edge looks away from the middle');assert.ok(far(x,y,z)<1e-6)}
  assert.deepEqual(dir(point,tip),[0,0,1],'a true point looks along the path');assert.deepEqual(dir(point,0),[0,0,-1],'and the other end looks back')
})
test('a name that only looks like a fighter is refused like any other wrong name',()=>{
  for(const k of ['toString','constructor','__proto__','hasOwnProperty','nobody','',null,undefined,{}])assert.throws(()=>grow(k,0),RangeError,String(k?.toString?.()??k))
})
test('no body carries metal for a blade: the saber is a handle until somebody turns it on',()=>{
  for(const kind of KINDS)for(const b of bodies[kind]){const held=b.parts.filter(p=>p.name==='blade');assert.ok(held.length>0,`${kind}: no handle`);for(const p of held)for(const v of b.index.subarray(p.from,p.from+p.count)){assert.ok(MATS[b.tag[v*4]]);assert.notEqual(MATS[b.tag[v*4]],'blade');assert.ok(b.pos[v*4+2]*UNIT<.40,`${kind} level ${b.level}: something ${(b.pos[v*4+2]*UNIT).toFixed(2)} m out in front of the fist`)}}
})
