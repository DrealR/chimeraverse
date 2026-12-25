// The springy hand in a real fight.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {GRIP} from './grip.law.mjs'
const laid=existsSync(new URL('./arena.mjs',import.meta.url)),skip=laid?false:'laid out in fight/ only'
if(laid)await import('./first.mjs').catch(()=>{})
const {arena}=laid?await import('./arena.mjs'):{},{copy,back}=laid?await import('./kept.mjs'):{}
const len=a=>Math.hypot(...a),sub=(a,b)=>a.map((v,k)=>v-b[k]),unit=a=>a.map(v=>v/len(a)),calm={move:[0,0,0]}
const open_={seed:7,minds:[null,null],whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,force:true,things:true,seas:true,wakes:true,pours:true}
// The tallest place in town, and somebody in the air before it who looks at it. The other one is far behind them.
function before(more={},off=55){const a=arena({...open_,...more}),g=a.s.grid;let top=[0,0,0];for(let z=8;z<g.Z-8;z+=2)for(let x=8;x<g.X-8;x+=2){let y=0;while(y<g.Y-1&&g.get(x,y+1,z))y++;if(y>top[1])top=[x,y,z]}
  const spot=(x,y,z)=>[(x+.5-g.X/2)*2,(y+.5)*2,(z+.5-g.Z/2)*2],hit=spot(top[0],Math.floor(top[1]*.6),top[2])
  let from=null;for(let k=0;k<24&&!from;k++){const t=k/24*6.283,p=[hit[0]+Math.cos(t)*off,hit[1],hit[2]+Math.sin(t)*off];let clear=true;for(let q=0;q<off-22;q+=2){const e=p.map((v,i)=>v+(hit[i]-v)*q/off);if(g.get(Math.floor(e[0]/2+g.X/2),Math.floor(e[1]/2),Math.floor(e[2]/2+g.Z/2)))clear=false}if(clear&&Math.abs(p[0])<130&&Math.abs(p[2])<130)from=p}
  const f=a.s.f[0],o=a.s.f[1],d=unit(sub(hit,from));f.x=[...from];o.x=from.map((v,i)=>v-d[i]*60);for(const q of [f,o]){q.p=[0,0,0];q.v=[0,0,0]}f.charge=4e7;return {a,f,o,d,hit}}
const turned=(d,a)=>{const c=Math.cos(a),s=Math.sin(a);return [d[0]*c-d[2]*s,d[1],d[0]*s+d[2]*c]}
const go=(a,n,u,each)=>{const said=[];for(let i=0;i<n;i++){a.step([u(i),calm]);said.push(...a.s.events);each?.(i)}return said}
const pull=gaze=>({move:[0,0,0],pull:true,gaze})
const heart=q=>{const o=[0,0,0];for(const b of q.blocks)for(let k=0;k<3;k++)o[k]+=b.o[k]/q.blocks.length;return o.map((v,k)=>v+q.at[k])}

test('look at a wall, pull and tug: a lump comes loose and hangs from your hand',{skip},()=>{
  const {a,f,d}=before(),n=a.blocks();const said=go(a,60,i=>pull(turned(d,i<24?0:.25)));const q=f.grip?.piece;assert.ok(q,'nothing in the hand '+JSON.stringify(f.grip?.state));assert.ok(q.blocks.length>=20&&q.blocks.length<900,'blocks '+q.blocks.length);assert.ok(said.some(e=>e.type==='tear'));assert.ok(f.charge<4e7);assert.equal(a.blocks(),n)
})
test('it follows the look within a tenth of a second, swings past, and comes to rest there',{skip},()=>{
  const {a,f,d}=before();go(a,220,i=>pull(turned(d,i<24?0:.25)));const q=f.grip.piece,to=turned(d,-.55),side=unit(turned(d,.25-Math.PI/2)),x0=[...q.at];const path=[],n=[];go(a,420,()=>pull(to),()=>{path.push(sub(q.at,x0).reduce((m,v,k)=>m+v*side[k],0));n.push(q.blocks.length)})
  assert.ok(path[11]>.35,'moved '+path[11]+' m in .1 s');const rest=path.at(-1),top=Math.max(...path);assert.ok(rest>8,'went '+rest);assert.ok(top>rest*1.06,`swung to ${top}, rests at ${rest}`);assert.ok(Math.abs(path.at(-1)-path.at(-40))<.6,'still swinging')
  let worst=0;for(let i=2;i<path.length;i++)if(n[i]===n[i-2])worst=Math.max(worst,Math.abs(path[i]-2*path[i-1]+path[i-2]));assert.ok(worst<.2,'a jump of '+worst)
})
test('let go in the middle of a swing and it flies as fast as it was, where you look',{skip},()=>{
  const {a,f,d}=before();go(a,220,i=>pull(turned(d,i<24?0:.25)));const q=f.grip.piece;let v=[0,0,0];go(a,14,()=>pull(turned(d,-1.1)),()=>{v=[...q.v]});assert.ok(len(v)>25,'speed '+len(v));const said=go(a,1,()=>calm);assert.equal(f.grip,null);const to=turned(d,-1.1);assert.ok(Math.abs(len(q.v)-len(v))<3,`${v} then ${q.v}`);assert.ok(q.v.reduce((m,x,k)=>m+x*to[k],0)>len(v)*.8,`${q.v} along ${to}`);assert.equal(q.hands.length,0);assert.ok(said.some(e=>e.type==='fling'&&e.by===0))
  const x=[...q.at];go(a,30,()=>calm);assert.ok(len(sub(q.at,x))>4)
})
test('hold on and the whole tower breaks off at the foot, and it is your light that pays',{skip},()=>{
  const {a,f,d,hit}=before(),n=a.blocks(),g=a.s.grid;const said=go(a,Math.ceil(120*GRIP.whole)+20,()=>pull(d));const q=f.grip?.piece;assert.ok(q,'no tower: '+said.map(e=>e.type).join());assert.ok(q.blocks.length>400,'only '+q.blocks.length);const ys=q.blocks.map(b=>b.o[1]);assert.ok(Math.max(...ys)-Math.min(...ys)>50,'tall '+(Math.max(...ys)-Math.min(...ys)));assert.ok(said.some(e=>e.type==='topple'));assert.ok(f.charge<4e7);assert.equal(a.blocks(),n)
  const x=Math.floor(hit[0]/2+g.X/2),z=Math.floor(hit[2]/2+g.Z/2);let left=0;for(let y=3;y<g.Y;y++)if(g.get(x,y,z))left++;assert.equal(left,0,'the place it stood on is empty')
})
test('a tower swings later than a lump, and still moves at once',{skip},()=>{
  const first=whole=>{const {a,f,d}=before();go(a,240,i=>pull(whole?d:turned(d,i<24?0:.2)));const q=f.grip.piece,x=heart(q),to=turned(d,whole?-.5:-.3);const end=f.x.map((v,k)=>v+to[k]*f.grip.far),half=Math.hypot(end[0]-x[0],end[2]-x[2])/2;let i=0,at=0,soon=0;go(a,300,()=>pull(to),()=>{i++;const m=sub(heart(q),x),l=Math.hypot(m[0],m[2]);if(i===12)soon=l;if(!at&&l>half)at=i});assert.ok(soon>.12,'after .1 s '+soon);return at};const lump=first(false),tower=first(true);assert.ok(lump>0&&tower>lump,`lump ${lump}, tower ${tower} steps for half the way`);assert.ok(tower<120)
})
test('look at the one you fight and it is the old pull on them',{skip},()=>{
  const {a,f,o}=before();const far=len(sub(o.x,f.x));go(a,60,()=>pull(unit(sub(o.x,f.x))));assert.ok(!f.grip?.piece);assert.ok(len(sub(o.x,f.x))<far-3,'they came '+(far-len(sub(o.x,f.x))))
})
test('with no light it does not come, and what you hold falls when your light is gone',{skip},()=>{
  const {a,f,d}=before();f.charge=1e3;go(a,60,i=>pull(turned(d,i<24?0:.25)));assert.ok(!f.grip?.piece)
  const b=before();go(b.a,120,i=>pull(turned(b.d,i<24?0:.25)));assert.ok(b.f.grip?.piece);b.f.charge=0;go(b.a,20,i=>pull(turned(b.d,i%2?1:-1)));assert.ok(!b.f.grip?.piece,'still held with nothing')
})
test('struck down, you lose it',{skip},()=>{const {a,f,d}=before();go(a,60,i=>pull(turned(d,i<24?0:.25)));assert.ok(f.grip.piece);f.down=.5;go(a,2,()=>pull(d));assert.ok(!f.grip?.piece);assert.ok(a.s.slabs.every(q=>!q.hands?.length))})
test('a push sends it off the way you look',{skip},()=>{const {a,f,d}=before();go(a,180,i=>pull(turned(d,i<24?0:.25)));const q=f.grip.piece,g=turned(d,.25);go(a,2,()=>({...pull(g),push:true}));assert.ok(!f.grip?.piece);assert.ok(q.v.reduce((m,v,k)=>m+v*g[k],0)>25,'speed '+q.v)})
test('a piece that falls past can be caught',{skip},()=>{const {a,f,d}=before();go(a,200,i=>pull(i<24?turned(d,.2):d));const q=f.grip.piece;go(a,3,()=>calm);assert.ok(!f.grip);go(a,6,()=>pull(unit(sub(heart(q),f.x))));assert.equal(f.grip?.piece,q,JSON.stringify([f.grip?.state,f.grip?.at,f.grip?.piece?.blocks.length,q.blocks.length,q.hands,sub(q.at,f.x)]))})
test('the same hands make the same fight, and a copy put back goes on the same way',{skip},()=>{
  const run=()=>{const {a,d}=before({minds:[null,true],pours:false});let o='';for(let i=0;i<220;i++){a.step([i<180?pull(turned(d,i<130?0:.4)):calm,null]);if(i%55===54)o+=a.print()+' '}return o};assert.equal(run(),run())
  const {a,d}=before({minds:[null,true],pours:false}),u=i=>i<200?pull(turned(d,i<130?0:.4)):calm;for(let i=0;i<150;i++)a.step([u(i),null]);const c=copy([a]),on=()=>{let o='';for(let i=150;i<270;i++){a.step([u(i),null]);if(i%30===29)o+=a.print()+' '}return o},one=on();back(c);assert.equal(on(),one)
})
test('beside a heavy well it hangs as still as anywhere, only its clock is slower',{skip},()=>{
  const run=well=>{const {a,f,d}=before({tempo:true});go(a,300,i=>pull(turned(d,i<24?0:.25)));const q=f.grip.piece;if(well)a.s.wells.push({at:q.at.map((v,k)=>v+[0,9,0][k]),by:1,born:a.s.time-.3,life:9,m:2,gone:0,E:0});const y0=heart(q)[1];let top=0;for(let i=0;i<60;i++){a.step([pull(turned(d,.25)),calm]);if(f.grip?.piece!==q)return 99;top=Math.max(top,Math.abs(heart(q)[1]-y0))}return top}
  assert.ok(run(false)<1.5,'without '+run(false));const w=run(true);assert.ok(w<14&&w>=0,'with '+w)
})
