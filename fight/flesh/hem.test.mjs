import test from 'node:test'
import assert from 'node:assert/strict'
import {joints,hem,body,anatomy} from './sculpt.mjs'
import {grow,SLOTS} from './body.mjs'
const KINDS=['aster','oro'],{hypot,abs,min,acos}=Math
const pull=(f,p,e=.002)=>[0,1,2].map(k=>{const a=[...p],b=[...p];a[k]+=e;b[k]-=e;return (f(...a)-f(...b))/(2*e)})
const over=(g,n)=>{const s=g[0]*n[0]+g[1]*n[1]+g[2]*n[2];return g.map((v,k)=>v-s*n[k])}
// Every place on the right half of the skin where cloth ends, with the way the cloth lies from it.
const line=kind=>{const J=joints(kind),B=body(kind),H=hem(kind),out=[]
  for(let x=.01;x<J.shoulderB[0]+.2;x+=.02)for(let y=J.elbowB[1]+.02;y<J.head[1]-.05;y+=.02)for(let z=-.45;z<.5;z+=.02){if(abs(B(x,y,z))>.02||abs(H(x,y,z))>.03)continue
    let p=[x,y,z];for(let i=0;i<6;i++){const n=pull(B,p),l=hypot(...n)||1,m=n.map(v=>v/l),d=B(...p),t=over(pull(H,p),m),q=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],w=H(...p),s=min(1,.02/(abs(w)/hypot(...t)+1e-9));p=p.map((v,k)=>v-m[k]*d-(q>.01?t[k]*w/q*s:0))}
    if(abs(B(...p))>.002||abs(H(...p))>.002||hypot(p[0]-x,p[1]-y,p[2]-z)>.05)continue
    const n=pull(B,p),l=hypot(...n),t=over(pull(H,p),n.map(v=>v/l)),c=hypot(...t);if(c>.01)out.push({p,n:n.map(v=>v/l),t:t.map(v=>v/c),c})}
  return out}
const lines=Object.fromEntries(KINDS.map(k=>[k,line(k)]))

test('a hem turns its corners round, as cut cloth does',()=>{
  for(const kind of KINDS){const L=lines[kind];let worst=0,at=null;for(const a of L)for(const b of L){if(hypot(a.p[0]-b.p[0],a.p[1]-b.p[1],a.p[2]-b.p[2])>.02||a.n[0]*b.n[0]+a.n[1]*b.n[1]+a.n[2]*b.n[2]<.9)continue
      const turn=acos(min(1,a.t[0]*b.t[0]+a.t[1]*b.t[1]+a.t[2]*b.t[2]));if(turn>worst){worst=turn;at=a.p}}
    assert.ok(L.length>200,`${kind} ${L.length}`);assert.ok(worst<.75,`${kind}: turns ${worst.toFixed(2)} in two centimetres at ${at.map(v=>v.toFixed(2))}`)}
})

test('an armhole crosses the flesh; it never skims along it',()=>{
  for(const kind of KINDS){const s=joints(kind).shoulderB,L=lines[kind].filter(q=>q.p[0]>s[0]-.3&&q.p[1]<s[1]),skim=L.filter(q=>q.c<.4).length/L.length
    assert.ok(L.length>60,`${kind} ${L.length}`);assert.ok(skim<.05,`${kind}: ${(skim*100).toFixed(0)} of a hundred places skim`)}
})

test('the gold cord is as wide as it is, wherever the hem runs',()=>{
  for(const kind of KINDS){const b=grow(kind,1),B=body(kind),H=hem(kind),U=1/8192;let far=0,all=0;for(const q of b.parts.filter(p=>p.name==='body'))for(let k=q.from;k<q.from+q.count;k++){const v=b.index[k],e=b.pos[v*4+3]*U;if(e<.004||e>.03)continue
      const p=[0,1,2].map(i=>b.pos[v*4+i]*U),n=pull(B,p),l=hypot(...n),c=hypot(...over(pull(H,p),n.map(w=>w/l)));if(c<.25)continue;all++;const real=H(...p)/c;if(abs(real-e)>.006)far++}
    assert.ok(all>200,`${kind} ${all}`);assert.ok(far/all<.08,`${kind}: ${far} of ${all} corners mistake how far the hem is`)}
})

test('below the armpit no scrap of skin or cloth belongs partly to the arm and partly to the ribs, so none is pulled into a web',()=>{
  for(const kind of KINDS)for(const level of [0,1,2]){const b=grow(kind,level),{shoulderB:[,s],wristB:[,w]}=joints(kind),U=1/8192,arm=[SLOTS.shoulderB,SLOTS.elbowB,SLOTS.wristB];let all=0,worst=0,at=null
    const own=v=>{let q=0;for(let i=0;i<4;i++)if(arm.includes(b.bone[v*4+i]))q+=b.weight[v*4+i]/255;return q}
    for(const q of b.parts.filter(p=>p.name==='body'))for(let k=q.from;k<q.from+q.count;k+=3){const t=[0,1,2].map(i=>b.index[k+i]);if(t.some(v=>{const x=b.pos[v*4]*U,y=b.pos[v*4+1]*U;return x<.02||y>s-[.42,.42,.70][level]||y<w}))continue // far away the net's cells are wider than the gap, so there the pit closes lower
      all++;const o=t.map(own),split=Math.max(...o)-min(...o);if(split>worst){worst=split;at=[0,1,2].map(i=>(b.pos[t[0]*4+i]*U).toFixed(2))}}
    assert.ok(all>60,`${kind} ${level} ${all}`);assert.ok(worst<.3,`${kind} level ${level}: a triangle split ${worst.toFixed(2)} between the two at ${at}`)}
})
