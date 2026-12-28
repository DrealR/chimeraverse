// Fast air: two streaks on the way a body really flew. Never a cone that points at somebody.
import test from 'node:test'
import assert from 'node:assert/strict'
const {trail}=await import(process.env.COPY?`file://${process.env.COPY}/games/sparks.mjs`:'./sparks.mjs')
const path=(v,turn=0,n=40)=>{const at=[],x=[0,50,0];let a=0;for(let i=0;i<n;i++){a+=turn;x[0]+=Math.cos(a)*v/60;x[2]+=Math.sin(a)*v/60;at.push([...x])}return {f:{x:[...x],v:[Math.cos(a)*v,0,Math.sin(a)*v],mass:400,trail:at},at}}
const draw=(f,o={})=>{const g=[];trail({glow:(a,b,w,kind,r,gr,l)=>g.push({a:[...a],b:[...b],w,kind,sum:r+gr+l})},f,[.4,.8,.7],{d:30,...o});return g}
const near=(p,at)=>Math.min(...at.map(q=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])))
const air=(g,at)=>g.filter(s=>near(s.a,at)>.5&&near(s.b,at)>.5)
test('no rays meet in a point ahead of a fast body',()=>{const {f}=path(420),g=draw(f);assert.equal(g.filter(s=>s.kind===7).length,0)
  const ahead=g.filter(s=>[s.a,s.b].some(p=>(p[0]-f.x[0])*f.v[0]+(p[2]-f.x[2])*f.v[2]>420*1));assert.equal(ahead.length,0,'something is drawn ahead of the body')})
test('both streaks stay beside the way really flown, also through a turn',()=>{const {f,at}=path(420,.05),g=air(draw(f),at);assert.ok(g.length>=8,`${g.length} pieces`);for(const s of g)for(const p of [s.a,s.b])assert.ok(near(p,at)<1.2)})
test('a hard turn is what lights the air up',()=>{const s=path(420),t=path(420,.05),sum=g=>g.reduce((a,x)=>a+x.sum*x.w,0),still=sum(air(draw(s.f),s.at)),turn=sum(air(draw(t.f),t.at));assert.ok(turn>3*still,`${turn} against ${still}`);assert.ok(still>0)})
test('it grows with speed and never pops in',()=>{let was=null,top=0,jump=0;for(let v=180;v<=420;v+=2){const p=path(v,.05),s=air(draw(p.f),p.at).reduce((a,x)=>a+x.sum*x.w,0);if(was!==null)jump=Math.max(jump,Math.abs(s-was));was=s;top=Math.max(top,s)}assert.ok(top>0);assert.ok(jump<.05*top,`one step jumps ${(100*jump/top).toFixed(1)} %`)})
test('calm keeps the air clear and it stays cheap',()=>{const {f,at}=path(420,.05);assert.equal(air(draw(f,{calm:true}),at).length,0);assert.ok(air(draw(f),at).length<=18)})
test('a knock breaks the air off instead of folding it',()=>{const {f,at}=path(420),n=at.length,p=at[n-9];for(let i=n-8;i<n;i++)at[i]=[p[0]-(i-n+9)*7,p[1],p[2]];f.v=[-420,0,0];f.x=[...at[n-1]];const g=air(draw(f),at);for(const s of g)assert.ok(Math.hypot(s.a[0]-s.b[0],s.a[1]-s.b[1],s.a[2]-s.b[2])<16);assert.ok(g.every(s=>near(s.a,at)<1.2&&near(s.b,at)<1.2))})
