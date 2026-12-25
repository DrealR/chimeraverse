// The greatest hit, as brush and ink. One pass over the finished picture, and only while it is on: paper and black strokes, then the other way round, then colour runs back out from the hit as a ring.
//  Strokes go the way the blow went, lines run in to the point of the hit, and of all colour only the light of the two who fight stays.
//  Calm: one still drawing that comes and goes softly. It never turns round.
// Rule: when, from the law's one word and the clock of the page. Mass: the brush.
const {min,max,hypot}=Math
export const PAPER=.11,TURN=.21,WHOLE=.66,STILL=.62 // s: paper until, turned until, everything over at; the calm one's whole life
// What the picture is after `age` seconds: ink (0..1), turned (black paper), ring (how far colour has run, in half heights of the picture; below nought is not begun)
export function inkAt(age,calm=false){
  if(!(age>=0))return null
  if(calm)return age>=STILL?null:{ink:.86*min(1,age/.14)*min(1,(STILL-age)/.24),turned:0,ring:-1}
  if(age>=WHOLE)return null
  if(age<PAPER)return {ink:1,turned:0,ring:-1}
  if(age<TURN)return {ink:1,turned:1,ring:-1}
  const u=(age-TURN)/(WHOLE-TURN);return {ink:1,turned:1,ring:4.6*u*u*(1.6-.6*u)}
}
const head='#version 300 es\nprecision highp float;precision highp int;\n'
const VS=head+`out vec2 vU;void main(){vec2 g=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:0.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:0.);vU=g;gl_Position=vec4(g*2.-1.,0.,1.);}`
const FS=head+`in vec2 vU;out vec4 oC;uniform sampler2D uPic,uDeep,uBrush,uWho;uniform vec2 uRes;uniform vec4 uHit,uGo,uOne,uTwo;uniform vec3 uHow;
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
float far(vec2 p){return 1.-texture(uDeep,p).r;} // one over the distance, but for a number: straight along every flat thing
void main(){
 float asp=uRes.x/uRes.y;vec2 q=vec2((vU.x*2.-1.)*asp,vU.y*2.-1.),go=uGo.xy,over=vec2(-go.y,go.x),toUv=vec2(.5/asp,.5);vec3 real=texture(uPic,vU).rgb;
 vec2 hit=uHit.xy,d=q-hit;float r=length(d),turn=atan(d.y,d.x)/6.2831853+.5;
 // the brush: long grain that lies the way the blow went, another for each drawing
 vec2 lay=vec2(dot(q,go),dot(q,over));vec4 grain=texture(uBrush,lay*vec2(.10,.85)+uGo.zw),fine=texture(uBrush,lay*vec2(.35,3.1)+uGo.wz);
 // colour running back from the hit, with a torn edge
 float torn=uHow.z*(.86+.28*texture(uBrush,vec2(turn*3.,.37)+uGo.zw).r),edge=uHow.z<0.?1.:smoothstep(-.016,.016,r-torn);
 if(uHow.x*edge<.004){oC=vec4(real,1.);return;}
 vec2 p=vU+toUv*(go*(grain.r-.5)*.030+over*(grain.g-.5)*.014); // a hand does not draw a ruler's line
 // edges: where the distance or the light breaks
 vec2 e=toUv*over*.0068,g=toUv*go*.0050;float z=far(p),k=max(z,1e-5);
 float cut=abs(far(p+e)+far(p-e)-2.*z)/k+abs(far(p+g)+far(p-g)-2.*z)/k;
 float a=lum(texture(uPic,p+e).rgb),b=lum(texture(uPic,p-e).rgb),c=lum(texture(uPic,p+g).rgb),f=lum(texture(uPic,p-g).rgb),step_=abs(a-b)+abs(c-f);
 float line=max(smoothstep(.10,.34,cut*(.65+.7*grain.b)),smoothstep(.16,.40,step_*(.6+.8*grain.b)));
 // shade: what is darker than the picture round it, dragged along the stroke until the brush runs dry
 float tone=0.;for(int i=-2;i<=2;i++)tone+=lum(texture(uPic,p+toUv*go*float(i)*.020).rgb);tone*=.2;
 float all=lum(textureLod(uPic,vec2(.5),20.).rgb),near=lum(textureLod(uPic,vU,6.).rgb),mark=mix(all,near,.45)*(z<2e-5?.78:1.),who=1.-smoothstep(.30,.62,texture(uWho,p).a); // the sky only where it is really dark; who: somebody's body
 float dry=(grain.r*.6+fine.g*.55)-.55,shade=smoothstep(.03,.12,(mark*.86-tone)/max(mark,.03)*.95+dry*.46);
 // lines that run in to the hit: thick far out, a point near it, and none over the middle of it
 float n=150.,cell=floor(turn*n),in_=abs(fract(turn*n)-.5),w=fract(sin(cell*12.9898+uGo.z*78.233)*43758.5453),from=.42+.75*fract(w*7.31),speed=step(.42,w)*smoothstep(from,from+.9,r)*.46;
 speed=(1.-smoothstep(speed*.72,speed+.02,in_))*step(.001,speed)*smoothstep(.18,.42,fine.r+.25*w);
 // the blow itself: one wide dry stroke through the hit
 float along=dot(d,go),off=dot(d,over),wide=.085*(1.-smoothstep(.1,1.5,abs(along)))*(.7+.6*grain.g),blow=(1.-smoothstep(wide*.86,wide,abs(off)+.03*(fine.r-.5)))*smoothstep(.47,.54,grain.b*.5+fine.g*.5+.10-abs(along)*.11)*(1.-smoothstep(.9,1.5,abs(along)));
 float ink=smoothstep(.34,.62,max(max(line,shade),max(speed,blow)*(1.-who))); // ink is there or it is not
 ink*=smoothstep(.105,.120,r+.05*grain.r); // the point of the hit itself stays bare paper
 vec3 paper=vec3(.955,.940,.905)-.05*(fine.b-.5),black=vec3(.018,.016,.022),drawn=uHow.y>.5?mix(black,paper,ink):mix(paper,black,ink);
 // the light of the two who fight keeps its colour
 float hi=max(real.r,max(real.g,real.b)),lo=min(real.r,min(real.g,real.b)),own=0.;own=max(own,1.-smoothstep(uOne.z*.6,uOne.z,length(q-uOne.xy)));own=max(own,1.-smoothstep(uTwo.z*.6,uTwo.z,length(q-uTwo.xy)));
 float keep=own*smoothstep(.22,.48,hi-lo)*smoothstep(.40,.70,hi);keep*=mix(smoothstep(.10,.24,length(real-textureLod(uPic,vU,5.).rgb)),1.,who); // light stands out from what is round it, a blue sky or a sea behind them does not
 drawn=mix(drawn,min(real*1.12,vec3(1.)),keep);
 float rim=uHow.z<0.?0.:exp(-pow((r-torn)*22.,2.))*(1.-smoothstep(2.,3.6,uHow.z));
 if(uHow.z>=0.)real*=mix(.72,1.,smoothstep(1.4,4.6,uHow.z)); // the light of the blow itself is still up: colour comes back no brighter than it stays, or it would be one more change of light
 oC=vec4(mix(real,drawn,uHow.x*edge)+vec3(1.,.93,.78)*rim*.30,1.);
}`
export const sources=Object.freeze({ink:[VS,FS]})
const made=new WeakMap
function kit(gl){let k=made.get(gl);if(k)return k;const p=gl.createProgram(),none=gl.createVertexArray();for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p);made.set(gl,k={p,none,u:null,dead:false,to:null});gl.canvas?.addEventListener?.('webglcontextlost',()=>made.delete(gl),{once:true});return k}
function names(gl,k){if(k.u||k.dead)return !k.dead;if(!gl.getProgramParameter(k.p,gl.LINK_STATUS)){k.dead=true;console.error('No ink here:',gl.getProgramInfoLog(k.p),gl.getAttachedShaders?.(k.p)?.map(h=>gl.getShaderInfoLog(h)).join('\n'));return false}k.u={};for(const n of ['uPic','uDeep','uBrush','uWho','uRes','uHit','uGo','uOne','uTwo','uHow'])k.u[n]=gl.getUniformLocation(k.p,n);return true}
// Somewhere to put the finished picture, so that it can be drawn over. Made when it is first needed, thrown away afterwards.
function room(gl,k,W,H){
  if(k.to?.W===W&&k.to?.H===H)return k.to;leave(gl,k);const t=gl.createTexture(),f=gl.createFramebuffer();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,Math.floor(Math.log2(max(W,H)))+1,gl.RGBA8,W,H)
  for(const [a,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,v)
  gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return k.to={W,H,t,f}
}
function leave(gl,k){if(k.to){gl.deleteTexture(k.to.t);gl.deleteFramebuffer(k.to.f);k.to=null}}
const onScreen=(project,x,asp,b)=>{const p=project(x);return p.w>.2?[p.x*asp,p.y,min(2.2,b*5.2/p.w)]:[0,0,-9]}
// Two calls for each picture: begin() says where the finished picture goes, end() draws it to the screen.
function pass(now){return {
  begin(b){const {gl,W,H}=b,k=kit(gl);if(!names(gl,k))return null;return room(gl,k,W,H).f},
  end(b){
    const {gl,W,H,project,deep,brush,who,b:zoom}=b,k=kit(gl);if(k.dead||!k.to)return;const u=k.u,asp=W/H,{at,dir,one,two,how,seed}=now
    let h=onScreen(project,at,asp,zoom);if(h[2]<0)h=[0,0,0];h=[max(-asp*.9,min(asp*.9,h[0])),max(-.9,min(.9,h[1]))] // behind you: the middle of the picture
    const t=project(at.map((v,j)=>v+dir[j]*.5)),o=project(at),way=t.w>.2&&o.w>.2?[(t.x-o.x)*asp,t.y-o.y]:[1,.2],l=hypot(...way),go=l>1e-4?way.map(v=>v/l):[1,0]
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.useProgram(k.p);gl.bindVertexArray(k.none)
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,deep);gl.uniform1i(u.uDeep,1);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,brush);gl.uniform1i(u.uBrush,2);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,who);gl.uniform1i(u.uWho,3);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,k.to.t);gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1i(u.uPic,0)
    const s=how.turned?1:0;gl.uniform2f(u.uRes,W,H);gl.uniform4f(u.uHit,h[0],h[1],0,0);gl.uniform4f(u.uGo,go[0],go[1],((seed>>>s)%997)/997,((seed>>>(9+s))%991)/991);gl.uniform4f(u.uOne,...(one?onScreen(project,one,asp,zoom):[0,0,-9]),0);gl.uniform4f(u.uTwo,...(two?onScreen(project,two,asp,zoom):[0,0,-9]),0);gl.uniform3f(u.uHow,how.ink,how.turned,how.ring)
    gl.drawArrays(gl.TRIANGLES,0,6)
  },
}}
const ready={begin(b){kit(b.gl);return null},end(){}},empty={begin(b){const k=made.get(b.gl);if(k)leave(b.gl,k);return null},end(){}}
// White words on white paper cannot be read, so for as long as it is ink every word on the picture has a thin dark edge. Buttons and what is lit have a ground of their own.
const EDGE='body.inked #stage,body.inked #stage2{-webkit-text-stroke:2.6px #0b0a0e;paint-order:stroke fill}body.inked :is(#stage,#stage2) :is(button,.lit,.pk){-webkit-text-stroke:0}'
export function makeInk({calm=false,page=globalThis.document}={}){
  let edged=false;const edge=v=>{if(v===edged)return;edged=v;page?.body?.classList?.toggle('inked',v)}
  if(page?.head?.append&&page.createElement){const s=page.createElement('style');s.textContent=EDGE;page.head.append(s)}
  let on=null,time=0,warm=0,was=false
  return {
    get on(){return on},
    hear(events){for(const e of events)if(e.type==='ink')on={e,born:time}},
    draw(view,{time:now,at}){
      time=now;const both=view?.old??view;let how=null;if(on){how=now<on.born?null:inkAt(now-on.born,calm);if(!how)on=null}
      edge(!!how)
      if(!both)return null
      // In the first second the program is handed to the card, so that the hit itself does not wait for it. Afterwards the hook is empty: it costs nothing.
      both.brush=how?pass({at:on.e.at,dir:on.e.dir,seed:on.e.seed,one:at(on.e.by),two:at(on.e.to),how}):was?empty:warm<3?ready:null;warm=min(9,warm+1);was=!!how;return how
    },
  }
}
