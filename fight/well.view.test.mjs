// The dark well round someone who gathers: the world bends and goes dark in it, the one who holds it stays clear in front.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fakeGL} from './fakepage.mjs'
import {makeView} from './view.mjs'
import {worlds} from './voyage.mjs'
import {city} from './city.mjs'
import {arena} from './arena.mjs'
import {drawCharge} from './stage.mjs'
import {quadVS,lastFS} from './light.mjs'
const hold=(x={})=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null,...x})
test('the one who gathers is named as standing in the well they hold',()=>{
  const a=arena({seed:5,minds:[false,false],whole:true}),s=a.s;s.f[0].x=[-60,12,0];s.f[1].x=[40,70,0];const got=[],pen={glow(){},cube(){},shell(){},lamp(){},ring(){},bend:(...v)=>got.push(v)}
  for(let i=0;i<420;i++){a.step([hold({gather:true}),hold()]);if(i%30===0)drawCharge(pen,a.feel(),{at:id=>s.f[id].x,door:()=>1,tint:()=>[1,1,1],time:i/120})}
  assert.ok(got.length,'no well to look at');for(const v of got)assert.equal(v[3],true)
})
test('the light someone gathers is laid behind them, so they stand before it and not under it',()=>{
  const a=arena({seed:5,minds:[false,false],whole:true}),s=a.s;s.f[0].x=[-60,12,0];s.f[1].x=[40,70,0];for(let i=0;i<420;i++)a.step([hold({gather:true}),hold()])
  const big=[],x=s.f[0].x,eye=[x[0]+2,x[1]+1,x[2]+7],pen={glow:(p,q,w,...v)=>{if(w>.5&&p.every((v,k)=>v===q[k]))big.push(p)},cube(){},shell(){},lamp(){},ring(){},bend(){}};drawCharge(pen,a.feel(),{at:id=>s.f[id].x,door:()=>1,tint:()=>[1,1,1],eye})
  const far=p=>Math.hypot(...p.map((v,k)=>v-eye[k])),mine=big.filter(p=>Math.hypot(...p.map((v,k)=>v-x[k]))<3);assert.ok(mine.length>=2,'glows '+mine.length);for(const p of mine)assert.ok(far(p)-far(x)>.8,`${far(p)} and the body at ${far(x)}`)
})
test('the last pass is told how far off the holder stands, and that a thrown well hides nobody who is clear before it',()=>{
  const {gl}=fakeGL(),got={};for(const k of ['uniform4fv','uniform1fv']){const was=gl[k];gl[k]=(l,v)=>{was(l,v);got[l]=Array.from(v)}}
  const canvas={clientWidth:640,clientHeight:360,width:640,height:360,getContext:()=>gl},view=makeView(canvas,{}),w=worlds[0],grid=city(w.seed,w.city),eye=[4,60+w.top[1],40]
  view.work(grid,1e9);view.begin();view.draw({eye,f:[0,0,-1],r:[1,0,0],fov:1,time:20,city:0,grid,base:w.top,lamps:[],blur:0,cut:true,wells:[{at:[4,60,10],size:3,a:1,own:true},{at:[6,60,0],size:4,a:1}]})
  const u=got.uWell??got['uWell[0]'];assert.ok(Math.abs(u[3]-(30+3.4))<1e-2,'holder at '+u[3]);assert.ok(Math.abs(u[7]+36)<1e-2,'a thrown well, forty metres off and four across, begins at thirty-six: '+u[7])
  const m=got.uHold??got['uHold[0]'],one=1/Math.tan(.5)/30;assert.ok(m&&Math.abs(m[0]-one)<1e-3&&m[1]===0,`a metre where the holder stands is ${one} of half the picture, and the pass is told ${m}`)
})
// One known picture on a real card: bands of light, and a grey body in the middle of it, ten metres off.
const N=.2,S=96,body=(x,y)=>Math.abs(x-S/2)<6&&Math.abs(y-S/2)<16
// comb: the same body with hair, pleats and scales on its outline. blade: the same body with a long thin thing held out from it.
const comb=(x,y)=>body(x,y)||(y>>1)%2===0&&Math.abs(x-S/2)<8&&Math.abs(y-S/2)<16||(x>>1)%2===0&&Math.abs(x-S/2)<6&&Math.abs(y-S/2)<18,blade=(x,y)=>body(x,y)||x>=S/2&&x<S/2+30&&Math.abs(y-S/2-3)<2
const paint=async(p,wells,far=10,bands=true,body_=body)=>p.evaluate(({vs,fs,N,S,wells,px,deep})=>{
  const c=document.createElement('canvas');c.width=c.height=S;const gl=c.getContext('webgl2',{preserveDrawingBuffer:true}),g=gl.createProgram();gl.getExtension('EXT_color_buffer_float')
  for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(g,h)}gl.linkProgram(g);gl.useProgram(g)
  const tex=(i,name,inner,w,format,type,data)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,inner,w,w,0,format,type,data);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.uniform1i(gl.getUniformLocation(g,name),i)}
  tex(0,'uTex',gl.RGBA8,S,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(px));tex(1,'uDepth',gl.R32F,S,gl.RED,gl.FLOAT,new Float32Array(deep));tex(2,'uBloom',gl.RGBA8,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));tex(3,'uNoise',gl.RGBA8,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,128,255]))
  const u=n=>gl.getUniformLocation(g,n);gl.uniformMatrix4fv(u('uWas'),false,[1,0,0,0,0,1,0,0,0,0,-1,-1,0,0,-N,0]);gl.uniform3f(u('uF'),0,0,-1);gl.uniform3f(u('uR'),1,0,0);gl.uniform3f(u('uU'),0,1,0);gl.uniform3f(u('uGo'),0,0,-1);gl.uniform3f(u('uSun'),0,1,0);gl.uniform3f(u('uAir'),1e6,1e3,1)
  gl.uniform2f(u('uRes'),S,S);gl.uniform2f(u('uScale'),1,1);gl.uniform1f(u('uN'),N);gl.uniform1f(u('uDim'),1);gl.uniform1f(u('uExpo'),1);gl.uniform4fv(u('uWell'),wells.flatMap(w=>w.v).concat(Array(8).fill(0)).slice(0,8));gl.uniform1fv(u('uWellR'),wells.map(w=>w.R).concat([0,0]).slice(0,2));gl.uniform1fv(u('uHold'),wells.map(w=>w.v[3]?w.R*.66:0).concat([0,0]).slice(0,2)) // the body is two metres tall, so a metre is half of that
  gl.viewport(0,0,S,S);gl.bindVertexArray(gl.createVertexArray());gl.drawArrays(gl.TRIANGLE_STRIP,0,4);const out=new Uint8Array(S*S*4);gl.readPixels(0,0,S,S,gl.RGBA,gl.UNSIGNED_BYTE,out);return Array.from(out)
},{vs:quadVS,fs:lastFS,N,S,wells,px:Array.from({length:S*S},(_,i)=>{const x=i%S,y=i/S|0;return body_(x,y)?[90,90,90,0]:bands==='rings'?[40+(Math.hypot(x-S/2,y-S/2)*37|0)%180,60+x,40+(x*29+y*53)%190,255]:bands?[40+((x>>2)%2)*150,60+x,120,255]:[40+x*2,40+y*2,235-x*2,255]}).flat(),deep:Array.from({length:S*S},(_,i)=>1-N/(body_(i%S,i/S|0)?far:400))})
const at=(o,x,y)=>o.slice((y*S+x)*4,(y*S+x)*4+3),lum=c=>(c[0]+c[1]+c[2])/3,off=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])))
test('on a real card the holder is as clear as with no well, and the world round them bends and goes dark',async t=>{
  let browser=null;try{browser=await createRequire(import.meta.url)('playwright').chromium.launch({args:['--mute-audio','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})}catch{}if(!browser)return t.skip('no browser here')
  try{
    const p=await browser.newPage(),R=.5,none=await paint(p,[]),own=await paint(p,[{v:[0,0,1,10.5],R}]),thrown=await paint(p,[{v:[0,0,1,-8],R}]),behind=await paint(p,[{v:[0,0,1,10.5],R}],60)
    const inside=[];for(let y=0;y<S;y++)for(let x=0;x<S;x++)if(Math.abs(x-S/2)<5&&Math.abs(y-S/2)<15)inside.push([x,y])
    const worst=o=>Math.max(...inside.map(([x,y])=>off(at(o,x,y),at(none,x,y))));assert.ok(worst(own)<=3,'the holder is changed by '+worst(own))
    const mean=(o,on)=>{let s=0,n=0;for(let y=0;y<S;y++)for(let x=0;x<S;x++)if(on(x,y)){s+=lum(at(o,x,y));n++}return s/n},r=(x,y)=>Math.hypot(x-S/2+.5,y-S/2+.5)/(S/2)
    const hole=(x,y)=>r(x,y)<R*.55&&!(Math.abs(x-S/2)<9&&Math.abs(y-S/2)<19);assert.ok(mean(own,hole)<.45*mean(none,hole),`the well is still dark: ${mean(own,hole)} of ${mean(none,hole)}`)
    let moved=0,n=0;for(let y=0;y<S;y++)for(let x=0;x<S;x++)if(r(x,y)>R*1.7&&r(x,y)<R*2){n++;if(off(at(own,x,y),at(none,x,y))>40)moved++}assert.ok(moved>n*.15,`the world still bends: ${moved} of ${n}`)
    // Nobody else is let off: a well that was thrown hides who is in it, and so does this one hide who is far behind it.
    assert.ok(worst(thrown)>60,'thrown '+worst(thrown));const clear=await paint(p,[{v:[0,0,1,-12],R}]);assert.ok(worst(clear)<=3,'one who stands clear before a thrown well is changed by '+worst(clear))
    for(const two of [[{v:[0,0,1,-12],R:.7},{v:[0,0,1,10.5],R:.3}],[{v:[0,0,1,10.5],R:.3},{v:[0,0,1,-12],R:.7}]]){const w=worst(await paint(p,two));assert.ok(w<=3,'one who holds a well inside another one is a black cut-out: '+w)}
    assert.ok(worst(behind)>60,'behind '+worst(behind))
    // No second body: what the light bends round the holder is the world, never a smear of them.
    let smear=0;for(let y=0;y<S;y++)for(let x=0;x<S;x++){const c=at(own,x,y);if(r(x,y)>R*.9&&!body(x,y)&&Math.max(...c)-Math.min(...c)<12&&lum(c)>40)smear++}assert.ok(smear<12,'a smear of the holder: '+smear)
    // And no torn paper either: over an even sky the edge of where they would have been cannot be found, but for the one thin ring where the far side turns over.
    const even=await paint(p,[{v:[0,0,0,10.5],R}],10,false);let torn=0;for(let y=1;y<S;y++)for(let x=1;x<S;x++){const q=r(x,y);if(q<R*.76||q>R*2||Math.abs(q-R*.94)<R*.18||[[x,y],[x-1,y],[x,y-1]].some(v=>body(...v)))continue;if(Math.max(off(at(even,x,y),at(even,x-1,y)),off(at(even,x,y),at(even,x,y-1)))>14)torn++}assert.ok(torn<8,'torn at '+torn)
    // Nor one point of the world drawn out into a line: where the bent light has to come round them, what stands beside them is still a picture, with things in it.
    const rows=await paint(p,[{v:[0,0,0,10.5],R}],10,'rings'),runs=[];for(let k=0;k<180;k++){const a=k*Math.PI/90;let run=0,most=0,was=null;for(let q=R*.8;q<R*1.7;q+=1/S){const x=Math.round(S/2-.5+Math.cos(a)*q*S/2),y=Math.round(S/2-.5+Math.sin(a)*q*S/2);if(body(x,y)){was=null;continue}const c=at(rows,x,y);run=was&&off(c,was)<=2?run+1:0;most=Math.max(most,run);was=c}runs.push(most)}
    const drawn=runs.filter(v=>v>8).length;assert.ok(drawn<4,`${drawn} of 180 ways out are one point drawn out into a line, the longest ${Math.max(...runs)} dots`)
  }finally{await browser.close()}
})
const card=async(t,f)=>{let browser=null;try{browser=await createRequire(import.meta.url)('playwright').chromium.launch({args:['--mute-audio','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})}catch{}if(!browser)return t.skip('no browser here');try{await f(await browser.newPage())}finally{await browser.close()}}
const far_=(x,y)=>Math.hypot(x-S/2+.5,y-S/2+.5)/(S/2),R=.5
test('on a real card hair and pleats on the holder’s outline do not tear the world round them',t=>card(t,async p=>{
  const plain=await paint(p,[{v:[0,0,0,10.5],R}],10,true),hairy=await paint(p,[{v:[0,0,0,10.5],R}],10,true,comb);let other=0,n=0
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const q=far_(x,y);if(q<R*.72||q>R*2||comb(x,y)||comb(x-1,y)||comb(x+1,y)||comb(x,y-1)||comb(x,y+1))continue;n++;if(off(at(plain,x,y),at(hairy,x,y))>40)other++}
  assert.ok(other<n*.02,`a few teeth on the outline change ${other} of ${n} places round them`)
}))
test('on a real card a blade held out is seen once, and the light that comes round it has no hard edge',t=>card(t,async p=>{
  const even=await paint(p,[{v:[0,0,0,10.5],R}],10,false,blade);let torn=0,again=0
  for(let y=2;y<S-1;y++)for(let x=2;x<S-1;x++){const q=far_(x,y);if(q<R*.76||q>R*2)continue;let by=false;for(let a=-2;a<2;a++)for(let b=-2;b<2;b++)by||=blade(x+a,y+b);if(by)continue
    const c=at(even,x,y);if(Math.max(...c)-Math.min(...c)<12&&lum(c)>40&&off(c,[40+x*2,40+y*2,235-x*2])>40)again++
    if(Math.max(off(c,at(even,x-1,y)),off(c,at(even,x,y-1)))>22)torn++}
  assert.ok(again<6,'a second blade: '+again);assert.ok(torn<8,'a hard edge at '+torn)
}))
