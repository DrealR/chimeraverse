import {test} from 'node:test'
import assert from 'node:assert/strict'
import {calmed,placed,CALMED,AROUND,LARGE,BODY,CALM,RUSH,LONG,LET,TINT,SPOT,FAR,RIM,rush,part,tinted,step,slid,rimmed,longFS,passFS,makePassing} from './passing.mjs'
import {quadVS,longFS as LONG_,passFS as PASS_} from './light.mjs'

// A wall of lit windows and dark gaps, `each` metres from one window to the next, going by at `speed` metres a second.
const watch=({speed,each=2,far=20,hz=60,seconds=2,lit=.6,dark=.05,blast=()=>0})=>{const out=[];let s=null;const fast=rush(speed,far,1,2*SPOT);for(let i=0;i<seconds*hz;i++){const t=i/hz,now=((speed*t/each)%1<.5?lit:dark)+blast(t);s=step(s,Math.min(1,now),fast,1/hz);out.push(s.shown)}return out}
// Flashes a second as WCAG counts them: there and back by a tenth of full light, the darker side under .8.
const flashes=(v,hz)=>{let turns=0,dir=0,low=v[0],high=v[0];for(const x of v){low=Math.min(low,x);high=Math.max(high,x);if(dir<=0&&x-low>=.1&&low<.8){turns++;dir=1;high=x}else if(dir>=0&&high-x>=.1&&x<.8){turns++;dir=-1;low=x}if(dir>0)low=x<low?x:low;if(dir>0&&x>=high){high=x;low=x}if(dir<0&&x<=low){low=x;high=x}}return turns/2/(v.length/hz)}

test('a street that rushes past stops flickering, on a slow screen and on a fast one',()=>{
  // The hardest wall there is, white stone and black glass, from ten metres a second. At eight a wall as walls are, pale with dark windows.
  for(const hz of [30,60])for(const [speed,lit,dark] of [[8,.4,.12],[10,.6,.05],[12,.6,.05],[16,.6,.05],[24,.6,.05]]){const v=watch({speed,hz,lit,dark}).slice(hz/2|0),raw=[];for(let i=0;i<v.length;i++)raw.push((speed*i/hz/2)%1<.5?lit:dark)
    if(speed/2<hz/2)assert.ok(flashes(raw,hz)>3,`${speed} m/s at ${hz} would flash`)
    assert.ok(flashes(v,hz)<=3,`${speed} m/s at ${hz}: ${flashes(v,hz)} a second`)}
})
test('a wall that goes by slowly is drawn as it is',()=>{
  const speed=CALM*2*.98,v=watch({speed});v.forEach((x,i)=>assert.ok(Math.abs(x-((speed*i/60/2)%1<.5?.6:.05))<1e-9))
})
test('it is all there from the first moment it is fast, and it lets go in little more than half a second',()=>{
  let s=step(null,.3,0,1/60);s=step(s,.9,1,1/60);assert.equal(part(s.a),1);assert.ok(s.shown<.4)
  let n=0;while(Math.abs(s.shown-.9)>.01&&n<200){s=step(s,.9,0,1/60);n++}assert.ok(n/60<.6,`${n/60} s`)
  assert.equal(rush(RUSH*2,1,1,2*SPOT),1);assert.equal(rush(CALM*2,1,1,2*SPOT),0)
})
test('what is far away or seen from the side has to be bigger to be seen, so it may go by faster',()=>{
  assert.equal(rush(20,2,1,2*SPOT),1);assert.equal(rush(20,600,1,2*SPOT),0);assert.ok(rush(20,120,.2,2*SPOT)<rush(20,120,1,2*SPOT))
})
test('detail stays, but never far enough from the long look to count as a flash',()=>{
  for(let a=0;a<=1.001;a+=.1)for(let b=0;b<=1.001;b+=.1)assert.ok(Math.abs(tinted(a,b)-b)<=TINT)
  assert.ok(2*TINT<.1);assert.ok(tinted(.31,.3)-.3>.009,'a small difference is all there')
})
test('standing still in front of a wall the picture is sharp again, even while the fight holds its breath',()=>{
  let s=null;for(let i=0;i<30;i++)s=step(s,i%8<4?.6:.05,1,1/60);for(let i=0;i<30;i++)s=step(s,.6,0,1/60);assert.ok(Math.abs(s.shown-.6)<.01,String(s.shown))
})
test('how far a wall slid: by its own flat side, the turn of the lens too',()=>{
  // The lens comes 1 m closer to a wall 10 m ahead: straight ahead nothing goes by, a metre and a half to the side a little.
  assert.ok(slid([0,0,-10],2,[0,0,-1],[0,0,-1])<1e-9)
  const side=slid([5,0,-10],2,[0,0,-1],[.5,0,-1]);assert.ok(Math.abs(side-.5)<1e-9,String(side))
  // A wall 4 m to the right, flying along it 1 m: a metre goes by.
  assert.ok(Math.abs(slid([4,0,-10],0,[0,0,-1],[4,0,-10])-1)<1e-9)
  // The lens only turns: the wall goes by all the same.
  assert.ok(slid([0,0,-10],2,[0,0,0],[.1,0,-1])>.99)
  assert.equal(slid([0,0,-10],2,[0,0,0],[0,0,1]),0,'that spot looked the other way')
})
test('the outline of a person never sinks into what is behind them, wherever it is light or dark',()=>{
  for(let z=0;z<=1.001;z+=.02)for(let a=0;a<=1.001;a+=.02){const y=rimmed(a,z);assert.ok(y>=-1e-9&&y<=1+1e-9,`${a} on ${z}: ${y}`)
    const d=(a-z)*(z<.69?1:-1);if((z<=.6||z>=.78)&&(d>=-.6*RIM||d<=-RIM))assert.ok(Math.abs(y-z)>=RIM-1e-9,`${a} on ${z} is ${y}`)
    if(Math.abs(d)>=RIM)assert.equal(y,a,'who stands out already is left alone')}
  // Dark on dark, as Aster is between flying stones, and pale in front of the sky.
  assert.ok(rimmed(.18,.2)>.46&&rimmed(.85,.9)<.68)
})
test('the edge goes over from light to dark without a jump, and is thin on somebody close by',()=>{
  for(const a of [0,.2,.4,.6,.7,.8,1]){let was=rimmed(a,0);for(let z=.001;z<=1;z+=.001){const y=rimmed(a,z);assert.ok(Math.abs(y-was)<.02,`${a} at ${z}`);was=y}}
  assert.ok(rimmed(.2,.2,2)-.2<RIM*.36&&rimmed(.2,.2,2)>.2);assert.equal(rimmed(.2,.2,30),rimmed(.2,.2,9))
})
test('beside somebody small the splinters lose half of what they are, and far from them nothing changes',()=>{
  const close=[.05,.95].map(v=>calmed(v,.5,0,.1));assert.ok(Math.abs((close[1]-close[0])-.9*(1-CALMED))<1e-9);assert.equal(calmed(.05,.5,AROUND[1],.1),.05);assert.equal(calmed(.05,.5,0,LARGE[1]),.05)
  let was=calmed(0,1,0,.1);for(let d=0;d<2;d+=.01){const v=calmed(0,1,d,.1);assert.ok(v<=was+1e-12&&was-v<.02);was=v}
})
test('where they stand on the glass and how large: straight ahead is the middle, and nobody behind the lens',()=>{
  const cam={f:[0,0,-1],r:[.8,0,0],u:[0,.5,0]},[x,y,one,much]=placed([4,-2.5,-10],cam);assert.ok(Math.abs(x-.5)<1e-9&&Math.abs(y+.5)<1e-9);assert.ok(Math.abs(1/one-BODY/5)<1e-9);assert.ok(much>0&&much<=CALMED)
  assert.equal(placed([0,0,-60],cam)[3],CALMED);assert.equal(placed([0,0,-6],cam)[3],0,'somebody who fills the picture stands in it as it is');assert.deepEqual(placed([0,0,5],cam),[0,0,0,0])
})
test('the shaders say the same numbers, keep out of people and never write what is no number',()=>{
  const long=longFS(''),pass=passFS('')
  for(const v of [CALM,RUSH])assert.ok(long.includes(String(v)));assert.ok(long.includes(String(LONG))&&long.includes(String(LET))&&long.includes(FAR+'.'))
  assert.ok(pass.includes(String(+(TINT*TINT).toFixed(8)))&&pass.includes(`max(0.,${RIM}-d)*smoothstep(-${RIM},`));assert.ok(/max\(fast\*open,old\.a\*/.test(long)&&/\*clamp\(c\.a,0\.,1\.\)/.test(pass))
  for(const s of [long,pass]){assert.ok(/x>0\.\?min\(x,1e4\):0\./.test(s));assert.ok(!/\b(long|short|half|input|output|sample|filter|active|common)\b\s*[=,;(.]/.test(s.replace(/\/\/.*/g,'')))
    let n=0;for(const c of s.replace(/\/\/.*/g,''))n+=c==='('?1:c===')'?-1:0;assert.equal(n,0)}
  assert.ok(LONG_.startsWith('#version 300 es')&&PASS_.startsWith('#version 300 es')&&quadVS.includes('out vec2 vN'));assert.ok(LONG_.indexOf('float daylightTone')<LONG_.indexOf('vec3 onFilm'))
})
test('one long look for both pictures: a cut or a new size starts it again, a change of picture does not',()=>{
  const gl=new Proxy({},{get:(o,k)=>k in o?o[k]:/^[A-Z0-9_]+$/.test(String(k))?String(k):()=>{}}),said=[];let made=0
  const it=makePassing(gl,{long:'long',pass:'pass',tex:(w,h)=>{made++;return `${w}x${h}#${made}`},frameOf:t=>'f'+t,use:(p,b)=>said.push([p,b]),quad(){}})
  const at=(time,more={})=>{said.length=0;it.draw({pic:'pic',depth:'deep',into:'sheet',w:200,h:101,near:.1,eye:[time*10,0,0],f:[0,0,-1],r:[1,0,0],u:[0,.5,0],time,gain:1,...more});return said[0][1]}
  let u=at(0);assert.equal(u.uFresh,1);assert.equal(u.uDt,0);assert.deepEqual([made,said[1][1].uLong],[4,'100x50#3']);const seen=said[1][1].uLong
  u=at(.1,{pic:'other'});assert.equal(u.uFresh,0);assert.ok(Math.abs(u.uDt-.1)<1e-9&&Math.abs(u.uMove[0]-1)<1e-9);assert.equal(u.uOld,seen);assert.equal(u.uFirst,'100x50#4');assert.notEqual(said[1][1].uLong,seen);assert.ok(Math.abs(u.uCell-1/48)<1e-9)
  assert.equal(at(.2,{cut:true}).uFresh,1);assert.equal(at(.3).uFresh,0);assert.equal(at(.4,{w:300}).uFresh,1);assert.equal(made,8)
  assert.deepEqual([...said[1][1].uWho],[0,0,0,0,0,0,0,0]);at(.5,{w:300,folk:[[0,0,-20]]});assert.ok(said[1][1].uWho[3]>.5&&said[1][1].uWho[7]===0)
})
