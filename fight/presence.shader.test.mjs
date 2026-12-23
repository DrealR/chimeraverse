// How it looks. The floor, the light and the dust, first as rules, then the shader against the same rules. The last test needs a browser with WebGL2 (Playwright); it says so and passes over if there is none.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {presence,LOOSE,ground,dip,slope,turned,haze,lens,glsl,shows,bearing} from './presence.mjs'
import {dice} from './build.mjs'
import {feel,WEIGHT} from './aura.mjs'
import {materials} from './law.mjs'
const near=(a,b,e=1e-6,why='')=>assert.ok(Math.abs(a-b)<=e*Math.max(1e-9,Math.abs(a),Math.abs(b)),`${why} ${a} and ${b}`)
const col={at:[2,1,-3],foot:9,tall:40,thick:.05},side=(q,y,z)=>-Math.log(haze(q,[-200,y,z],[1,0,0],400))
test('the slope of the floor is the slope of the hollow',()=>{const q=ground({load:2e4,high:2,mat:materials.stone.id});for(const r of [0,.3,1,4,20])assert.ok(Math.abs(slope(q,r)-(dip(q,r+1e-5)-dip(q,Math.abs(r-1e-5)))/2e-5)<1e-6);assert.ok(slope(q,2)<0)})
test('dust takes light and never gives any: a ray that misses keeps all of it, and it is the same both ways',()=>{
  assert.equal(haze(col,[-200,90,0],[1,0,0],400),1);assert.equal(haze({...col,thick:0},[-200,10,0],[1,0,0],400),1);assert.equal(haze({...col,foot:0,tall:0},[-200,10,0],[1,0,0],400),1);const mid=haze(col,[-200,20,-3],[1,0,0],400);assert.ok(mid>.2&&mid<.7,String(mid));near(mid,haze(col,[200,20,-3],[-1,0,0],400),1e-9)
  assert.ok(haze({...col,thick:.1},[-200,20,-3],[1,0,0],400)<mid);assert.equal(haze(col,[-200,20,-3],[1,0,0],50),1,'it is further than you look');const r=dice(5);for(let i=0;i<4000;i++){const a=r()*7,b=r()*2-1,c=Math.sqrt(1-b*b),t=haze(col,[r()*60-30,r()*60,r()*60-30],[Math.cos(a)*c,b,Math.sin(a)*c],r()*200);assert.ok(t>0&&t<=1)}
})
test('there is as much dust in the picture as there is in the air',()=>{let n=0;for(let y=1.25;y<41;y+=.5)for(let z=-33;z<27;z+=.5)n+=side(col,y,z)*.25;near(n,col.thick*Math.PI*col.foot**2*col.tall,.03)})
test('what goes up comes down: dust hangs in the air for a while after you stop',()=>{
  const k=presence(),b={id:0,x:[0,2.2,0],v:[0,0,0],mass:400,charge:4e7,bear:true},w={floor:{y:0,mat:materials.stone.id}},go=n=>{let f;for(let i=0;i<n*120;i++)f=k.step([b],1/120,w);return f.bodies[0].dust};const up=d=>d.thick*d.foot*d.foot*d.tall;const one=up(go(.5)),full=up(go(8));assert.ok(full>one&&one>0,'it gathers');b.bear=false;const soon=up(go(.5)),late=go(12);assert.ok(soon>full*.6,'it hangs: '+soon/full);assert.ok(up(late)<full*.35,'it falls: '+up(late)/full);assert.deepEqual(late.at,[0,0,0])
})
test('no dust from nowhere, and nobody is hidden by their own power: a floor has only so much loose on it',()=>{
  const out=[];for(const [charge,o] of [[2e6,{bear:true}],[1e7,{bear:true}],[4e7,{bear:true}],[4e7,{door:1}],[4e7,{door:1,bear:true}]]){const k=presence(),b={id:0,x:[0,2.2,0],v:[0,0,0],mass:400,charge,...o};let d;for(let i=0;i<1200;i++){d=k.step([b],1/120,{floor:{y:0,mat:materials.stone.id}}).bodies[0].dust;b.charge=charge;assert.ok(d.thick*d.tall/(1.5/(2700*5e-5))<=LOOSE*1.001,'kg a square metre')}
    out.push({...d,seen:haze(d,[-200,2.2,0],[1,0,0],200),through:haze(d,[-200,d.tall/3,0],[1,0,0],400)})}
  for(let i=1;i<4;i++)assert.ok(out[i].tall>out[i-1].tall*1.2&&out[i].foot>out[i-1].foot*1.2,'more is taller and wider');assert.ok(out[0].through>out[1].through+.1);for(const d of out)assert.ok(d.seen>.35,'you can still see who it is: '+d.seen)
})
test('the shader and the rules give one answer',async t=>{
  let browser=null;try{browser=await createRequire(import.meta.url)('playwright').chromium.launch({args:['--mute-audio']})}catch{}if(!browser)return t.skip('no browser here')
  try{
    const r=dice(691),W=64,H=60,N=W*H/5,data=new Float32Array(W*H*4),want=[[],[],[]]
    for(let i=0;i<N;i++){const c=10**(5+r()*2.7),f=feel({x:[r()*20-10,1.5+r()*20,r()*20-10],charge:shows(c,r()<.5?0:r(),r()<.5?0:bearing(c)),mass:400},{g:WEIGHT,air:820,floor:{y:0,mat:6}}),pool=ground({load:7e3*(1+9*r()),high:1.5+r()*9,mat:r()<.8?6:0}),q={at:[f.x[0],0,f.x[2]],foot:3+r()*12,tall:3+r()*90,thick:r()*.12},a=r()*7,b=r()*2-1,s=Math.sqrt(1-b*b),way=[Math.cos(a)*s,b,Math.sin(a)*s],from=[r()*50-25,r()*40,r()*50-25],far=r()*150,L=lens(f)
      const row=[L[0],L[1],L[2],L[3], L[4],q.foot,q.tall,q.thick, ...from,far, ...way,0, ...q.at,0],p=i*20;data.set(row,p);data[p+15]=pool.volume;data[p+19]=pool.wide
      const F=Array.from(data.subarray(p,p+20)),one={...f},o_=turned([one],F.slice(8,11),F.slice(12,15)),R=Math.hypot(F[8]-F[16],F[10]-F[18]);want[0].push(o_);want[1].push([dip(pool,R),R>1e-6?slope(pool,R)*(F[8]-F[16])/R:0,R>1e-6?slope(pool,R)*(F[10]-F[18])/R:0]);want[2].push([haze({...q},F.slice(8,11),F.slice(12,15),far),0,0])}
    const page=await browser.newPage(),got=await page.evaluate(({glsl,W,H,data})=>{const gl=document.createElement('canvas').getContext('webgl2');if(!gl.getExtension('EXT_color_buffer_float'))return {error:'no float pictures'}
      const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,'#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}'],[gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;uniform highp sampler2D A;uniform int what;out vec4 o;${glsl}
vec4 rd(int i){return texelFetch(A,ivec2(i%${W},i/${W}),0);}
void main(){int n=(int(gl_FragCoord.x)+int(gl_FragCoord.y)*${W})*5;if(n>=${W*H}){o=vec4(0);return;}vec4 a=rd(n),b=rd(n+1),c=rd(n+2),d=rd(n+3),e=rd(n+4);
o=vec4(what==0?presence_turn(a,b.x,c.xyz,d.xyz):what==1?presence_dip(vec2(d.w,e.w),c.xz-e.xz):vec3(presence_dust(vec4(e.xyz,b.y),vec2(b.z,b.w),c.xyz,d.xyz,c.w),0,0),1);}`]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))return {error:gl.getShaderInfoLog(h)};gl.attachShader(p,h)}
      gl.linkProgram(p);const tex=(u,d)=>{gl.activeTexture(gl.TEXTURE0+u);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,W,H,0,gl.RGBA,gl.FLOAT,d);for(const n of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,n,gl.NEAREST);return t};tex(0,new Float32Array(data));const t=tex(1,null),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.useProgram(p);gl.uniform1i(gl.getUniformLocation(p,'A'),0);gl.viewport(0,0,W,H)
      const outs=[0,1,2].map(k=>{gl.uniform1i(gl.getUniformLocation(p,'what'),k);gl.drawArrays(gl.TRIANGLES,0,3);const out=new Float32Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.FLOAT,out);return Array.from(out)});return {error:gl.getError()||null,outs}},{glsl,W,H,data:Array.from(data)})
    assert.equal(got.error,null);const worst=[0,0,0];want.forEach((l,k)=>l.forEach((w,i)=>w.forEach((v,j)=>{worst[k]=Math.max(worst[k],Math.abs(v-got.outs[k][i*4+j]))})));console.log(`# ${N} rays: light is off by ${worst[0].toExponential(1)}, floor by ${worst[1].toExponential(1)}, dust by ${worst[2].toExponential(1)}`)
    assert.ok(worst[0]<2e-5&&worst[1]<2e-5&&worst[2]<2e-4,String(worst))
  }finally{await browser.close()}
})
