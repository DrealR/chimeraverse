// What a hit looks like: the page's side. It reads what the fight wrote down, never writes to it, and never touches a hand.
//  hold    the picture and the bodies in it stand still for a moment. The fight does not: a body that was held is let go and catches up in a few pictures.
//  water   the crown, the column, the white tunnel, the hole of a blast, the shiver before the touch and the drops (crest.mjs draws them).
//  lens    thrown back by the hit so the water can be seen standing up, then down after the one who fell. A hand on the camera ends it at once. With less motion it stays home.
//  sound   thinner while you fall, gone for half a breath once you are under, then one deep thud.
import {FALL,THROWS,SLOWS,crestOf,rimAt,columnAt,pulledAt,holdOf,touches,streaks,ballOf,ballAt,throwOf,squash,shakeOf} from './impact-laws.mjs'
import {sprayLine} from './spray.mjs'
import {makeCrest,WAYS} from './crest.mjs'
const {min,max,hypot,exp,sin,cos,abs,floor,sqrt,PI}=Math,clamp=(v,a=0,b=1)=>min(b,max(a,v)),soft=t=>{t=clamp(t);return t*t*(3-2*t)}
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t),unit=v=>{const l=hypot(...v)||1;return v.map(k=>k/l)}
export const MOST={hits:3,drops:900},PHONE={hits:2,drops:260}
const TONES={1:[.9,1,1.05],2:[.86,.78,.68],5:[.8,.8,.82],6:[.95,.84,.66]} // what the ground is made of
export function makeImpact({calm=false,phone=false,feel=()=>{},sound=()=>{},say=()=>{}}={}){
  const most=phone?PHONE:MOST,N=most.drops,luck=new Float32Array(N*4);let seed=77;for(let i=0;i<luck.length;i++){seed=(seed*1664525+1013904223)>>>0;luck[i]=seed/4294967296}
  const fans=sprayLine({calm,phone})
  const hits=[],held=new Map(),wets=new Map(),pressed=new Map(),shapes=[];let still=0,cast=null,crest=null,of=null,count=0,clock=0,near=Infinity,grip=null,told=0,last=null,mine_=-1,deaf=-1,said=0,wet=false,turn=0,thump=-1
  const pairOf=(s,f)=>{const j=f.hold?.to>=0?f.hold.to:f.heldBy?.length?f.heldBy[0]:-1;return j>=0&&s.f[j]?s.f[j]:null}
  const room=()=>{while(hits.length>=most.hits)hits.splice(hits.findIndex(h=>h!==cast?.hit),1)}
  function fell(e,s,me,mine){
    const f=s.f[e.by];if(!f)return;const o=s.f[e.to]??pairOf(s,f),who=o?[e.by,o.i]:[e.by];if(hits.some(h=>h.kind==='sea'&&h.age<.6&&h.who.some(i=>who.includes(i))))return // the blow itself can already have opened the hand
    const v=e.speed??hypot(...f.v),J=e.to>=0?e.energy:.5*(f.mass+(o?.mass??0))*v*v,c=crestOf(J);if(!c)return
    room();const yours=mine&&who.includes(me),h={kind:'sea',at:[e.at[0],0,e.at[2]],c,who,age:.05,seed:(turn=(turn+.37)%1),lean:[clamp(f.v[0]*.05,-3,3),clamp(f.v[2]*.05,-3,3)],yours,ways:who.map(i=>({i,p:[]})),two:!!o};hits.push(h);for(const i of who)pressed.set(i,{J:J*.5,t:0})
    feel(yours?.35:.15,yours?min(1.1,.35+c.R*.16):.2);if(!yours)return
    still=holdOf(J,'water',calm);if(still)for(const i of who){const x=s.f[i].x;held.set(i,{at:[x[0],max(x[1],-.4),x[2]],off:null,age:0})}
    if(!calm)cast={hit:h,t:0,stay:.30+.04*c.R+(o?.1:0),back:null,push:throwOf(c.R,14)};deaf=0;said=0
  }
  // Out of the water: it bulges, tears, and what clings to them comes off in the first second.
  function rose(e,s,me,mine){
    const v=e.speed??0,f=s.f[e.by];if(!f||v<8)return;wets.set(e.by,{t:0,p:[]});const c=crestOf(.2*f.mass*v*v);if(!c)return
    room();const h={kind:'sea',at:[e.at[0],0,e.at[2]],c,who:[],age:.04,seed:(turn=(turn+.37)%1),lean:[0,0],yours:mine&&e.by===me,ways:[],rise:e.by};hits.push(h);if(!h.yours)return;feel(.2,.35);if(!calm&&v>18)cast={hit:h,t:0,stay:min(.42,42/v),back:null,push:throwOf(c.R,20),rise:e.by} // seen from beside for as long as they are near
  }
  // On stone: the same blow, the same stop. What stands up is dust, and it is lower.
  function landed(e,s,me,mine){
    const who=[e.by,e.to].filter(i=>i>=0&&s.f[i]&&hypot(...sub(s.f[i].x,e.at))<9),J=e.energy>0?e.energy:.5*400*Math.pow((e.speed??0),2);if(!(J>5e5)||hits.some(h=>h.kind==='stone'&&h.age<.5&&hypot(...sub(h.at,e.at))<6))return
    const c=crestOf(J*.22);if(!c)return;room();const yours=mine&&who.includes(me),h={kind:'stone',at:[e.at[0],e.at[1]-(e.type==='floored'?1.1:0),e.at[2]],c:{...c,up:c.up*.62},who,age:.05,seed:(turn=(turn+.37)%1),lean:[0,0],yours,ways:[],tone:TONES[e.mat]??TONES[2]};hits.push(h);for(const i of who)pressed.set(i,{J,t:0});feel(yours?.5:.2,yours?min(1.2,.5+c.R*.2):.25);if(!yours)return
    still=holdOf(J,'stone',calm);if(still)for(const i of who)held.set(i,{at:[...s.f[i].x],off:null,age:0});if(!calm)cast={hit:h,t:0,stay:.16+.03*c.R,back:null,push:throwOf(c.R,10)};thump=still
  }
  function burst(e,s,me,mine){
    const deep=-e.at[1];if(!(deep>.5))return;const b=ballOf(e.radius??9,deep),yours=mine&&(e.by===me||hypot(...sub(s.f[me].x,e.at))<(e.radius??9)*1.6);room();const h={kind:'ball',at:[...e.at],b,c:{R:b.R},who:[e.by],age:0,seed:(turn=(turn+.37)%1),yours,rose:deep>b.R*2.2};hits.push(h)
    feel(yours?.5:.2,yours?1:.3);if(!yours)return;still=holdOf(e.energy??0,'water',calm);if(!calm)cast={hit:h,t:0,stay:b.open+b.shut*.95,back:null,push:throwOf(b.R*.7,12)};deaf=0;said=0
  }
  return {
    hits,shapes,get still(){return still},get cast(){return cast},get drops(){return count},get crest(){return crest},feel:shakeOf,get grip(){return grip},
    hear(list,s,me,mine){fans.hear(list,s);for(const e of list)if(e.type==='splash')fell(e,s,me,mine);else if(e.type==='blast')burst(e,s,me,mine);else if(e.type==='surface')rose(e,s,me,mine);else if((e.type==='dive'||e.type==='floored'&&e.cause==='ground')&&e.at[1]>0)landed(e,s,me,mine)},
    // Once a picture, before anything asks where a body is. dt: this picture. pace: how fast the fight itself runs.
    tick(dt,pace=1){
      clock+=dt;const was=still;still=max(0,still-dt);const t=(was>0?max(0,dt-was)+min(dt,was)*.10:dt)*max(.12,pace) // the water all but stands while the picture is held
      fans.tick(t)
      for(let i=hits.length-1;i>=0;i--){const h=hits[i];h.age+=t;if(h.age>(h.kind==='ball'?h.b.open+h.b.shut+1.7:h.c.life+1.6))hits.splice(i,1);else if(h.kind==='ball'&&!h.rose&&h.age>h.b.open+h.b.shut){h.rose=true;const c=crestOf(3e6*Math.pow((h.b.R/4),4));if(c)hits.push({kind:'sea',at:[h.at[0],0,h.at[2]],c,who:[],age:c.shut*.55,seed:h.seed,lean:[0,0],yours:h.yours,ways:[]})}}
      for(const [i,q] of held){if(still>0)continue;q.age+=dt;if(q.age>.5)held.delete(i)}
      for(const [i,q] of pressed){if(!(was>0))q.t+=dt;if(q.t>.5)pressed.delete(i)}
      for(const [i,q] of wets){q.t+=t;if(q.t>3.2)wets.delete(i)}
      if(deaf>=0){deaf+=was>0?0:dt;if(!said&&deaf>.42){said=1;sound('thud')}if(deaf>1.8)deaf=-1}
    },
    // How body i is pressed by its last hit, for whoever draws bodies: {along, across}, 1 is unpressed. along is the way it hit, straight down here.
    body(i){const q=pressed.get(i);return q&&!calm?squash(q.J,q.t):null},
    // Where body i is drawn. While the picture is held it is where it touched; after that it catches up with where it really is.
    put(i,x){const q=held.get(i);if(!q)return x;if(still>0)return q.at;q.off??=sub(q.at,x);return add(x,q.off,exp(-q.age*13))},
    // Before: how near each body is to the water it will hit. Then the path each one takes below.
    frame(dt,{s,at,sea,me,trip=false}){
      near=Infinity;shapes.length=0;if(trip||!sea){fans.clear();grip=null;hits.length=0;held.clear();still=0;cast=null;wets.clear();return}
      for(const [i,q] of wets){const f=s.f[i];if(!f||q.t>.3&&f.sea?.wet>.6){wets.delete(i);continue}if(q.t<1.2&&q.p.length<90)q.p.push({x:[...at(i)],v:f.v.map(v=>clamp(v,-26,26)),w:[...f.v],t:q.t})}
      for(const h of hits)if(h.kind==='sea')for(const w of h.ways){const x=at(w.i),l=w.p.at(-1);w.now=x;w.v=hypot(...s.f[w.i].v);if(still<=0&&x[1]<-.6&&w.v>14&&(!l||hypot(...sub(x,l.x))>1.7)){w.p.push({x:[...x],t:h.age});if(w.p.length>WAYS-1)w.p.shift()}}
      for(const f of s.f){if(f.within>=0||pairOf(s,f)?.hold?.to===f.i)continue;const x=at(f.i),v=hypot(...f.v),t=touches(x[1],f.v[1]);if(t>.55||v<30||held.has(f.i))continue
        const p=[x[0]+f.v[0]*t,x[2]+f.v[2]*t];if(!sea.open(...p))continue;if(f.i===me)near=min(near,t)
        const k=soft(1-t/.55)*clamp(v/110)*(calm?.4:1);if(k>.03)shapes.push({kind:'shiver',at:[p[0],0,p[1]],size:3+4.5*k,go:[.5*k,0,clock%100,f.i*.31],show:k})}
    },
    // One in the hands of the other, on the way down: the picture comes in close and stays with both, down through the hit and a little below it.
    hold({s,at,sea,me},dt){last=at;mine_=me
      const p=s.f[me],o=p&&pairOf(s,p),v=p?hypot(...p.v):0,t=o?touches(at(me)[1],p.v[1]):Infinity,hit=o&&hits.find(h=>h.two&&h.yours&&h.who.includes(o.i)&&h.age<1.6)
      if(!o||at(me)[1]>-1)told=0;else if(!told&&hit&&hit.age>.75){told=1;say(p.heldBy?.length?'held':'holding')}
      const on=!!o&&!calm&&(!!hit||t<1.1&&v>26&&!!sea?.open?.(at(me)[0]+p.v[0]*t,at(me)[2]+p.v[2]*t))
      if(on&&!grip)grip={w:0,a:me,b:o.i,off:false,side:null};if(!grip)return
      grip.on=on;grip.w=clamp(grip.w+(on&&!grip.off?dt*4.5:-dt*3));if(grip.w<=0&&!on)grip=null;else{grip.m=mix(at(grip.a),at(grip.b),.5);grip.wet=grip.m[1]<0}
    },
    draw(view,pen,{s,at,eye}){
      const first=view.old??view;wet=eye[1]<0;const data=(of===first?crest:(of=first,crest=makeCrest(view.gl,{most:N*2,fine:!phone}))).data // two pictures share one card and one hook: the first one, and the finer one that lies over it (matter/weave.mjs)
      for(const f of s.f){if(f.within>=0||held.has(f.i))continue;const v=hypot(...f.v),x=at(f.i),k=streaks(v,x[1])*(calm?.35:1);if(!(k>.03)||f.v[1]>-20||f.sea?.wet>0)continue;const d=unit(f.v),e=unit(abs(d[1])<.9?[d[2],0,-d[0]]:[d[1],-d[0],0]),g=[d[1]*e[2]-d[2]*e[1],d[2]*e[0]-d[0]*e[2],d[0]*e[1]-d[1]*e[0]]
        const n=phone?9:18;for(let i=0;i<n;i++){const a=(i+luck[i])*2*PI/n,go=(clock*(3.1+luck[i+40])+luck[i+80])%1,r=.55+.75*luck[i+120]+.5*go,p=add(add(add(x,e,cos(a)*r),g,sin(a)*r),d,1.4-7*go);pen.glow(p,add(p,d,-(1.2+3.4*k*luck[i+7])),.035+.03*k,7,...[.9,.97,1].map(c=>c*1.1*k*sin(PI*go)))}}
      for(const h of hits)if(h.kind==='stone')haze(h,pen);for(const [i,q] of wets)shine(q,at(i),pen)
      const front=shapes.length,lay=under=>{wet=under;shapes.length=front;count=0;compose(at,data);laid=under};let laid;lay(wet)
      first.water=shapes.length||count||hits.length||wets.size||fans.size?bag=>{if(bag.sea>0!==laid)lay(bag.sea>0);crest.draw(bag,shapes,count)}:null // on a split screen one lens may be under water while the other is above it
    },
    // q: the eye and where it looks, in the world. base: the top of this town in the same measure. hand: somebody turns the camera now.
    lens(q,dt,{base,hand=false,solid=()=>false}){
      let near_=null;if(grip?.m&&grip.w>0){if(hand)grip.off=true
        const b=sub(sub(q.eye,base),grip.m),l=hypot(b[0],b[2]);grip.side??=l>.6?[b[0]/l,b[2]/l]:(m=>[-q.f[0]/m,-q.f[2]/m])(hypot(q.f[0],q.f[2])||1)
        const m=grip.m,a=grip.side,up=grip.wet?-.5:1.5;let d=0;for(let i=1;i<=5.2;i+=.6){if(solid([m[0]+a[0]*(i+.6),m[1]+up,m[2]+a[1]*(i+.6)]))break;d=i}
        if(d>2){const w=soft(grip.w),E=mix(sub(q.eye,base),[m[0]+a[0]*d,m[1]+up,m[2]+a[1]*d],w),g=unit(mix(q.f,unit(sub(add(m,[0,-.35,0]),E)),w)),k=hypot(g[0],g[2])||1;near_={eye:add(E,base),f:g,r:[-g[2]/k,0,g[0]/k]};q={...q,...near_}}}
      const away_=cast&&last&&mine_>=0?hypot(...sub(last(mine_),cast.hit.at)):0;if(away_>420)cast=null
      if(!cast)return near_;if(hand)cast.left=min(cast.left??1,1)-dt*9;if(cast.left<=0){cast=null;return near_}
      const h=cast.hit,R=h.c.R,eye=sub(q.eye,base),ball=h.kind==='ball';if(!cast.back){const b=sub(eye,h.at),l=hypot(b[0],b[2]);cast.back=l>.6?[b[0]/l,b[2]/l]:(m=>[-q.f[0]/m,-q.f[2]/m])(hypot(q.f[0],q.f[2])||1);cast.far=0;const up=ball?.35*R:1.2+.62*R,D=ball?2.4*R+2.5:min(3.5*R+2.5,9+1.5*R),[bx,bz]=cast.back,hidden=(b,far,up)=>{for(const side of [0,1,-1])for(let k=.2;k<1.05;k+=.06){const o=side*(.8*R*(1-k)+.9);if(solid([h.at[0]+b[0]*far*k-b[1]*o,h.at[1]+max(.4,.9+(up-3.9)*k),h.at[2]+b[1]*far*k+b[0]*o]))return true};return false};for(const turn_ of [0,.4,-.4,.8,-.8,1.3,-1.3,1.9,-1.9,2.6,-2.6]){const c=cos(turn_),n=sin(turn_),b=[bx*c-bz*n,bx*n+bz*c];let far=0;for(let d=1;d<=D;d+=.5){const p=[h.at[0]+b[0]*(d+1),h.at[1]+up,h.at[2]+b[1]*(d+1)];if(solid(p)||ball&&p[1]>-.6)break;far=d}while(!ball&&far>2&&hidden(b,far,up))far-=1;if(far>cast.far+.5){cast.far=far;cast.back=b}if(far>=D*.85)break}
        if(h.kind==='stone'&&cast.far<3){cast=null;return near_} // walled in on every side: the eye stays with you, or the one who bounces off the street fills the lens
        cast.up=cast.far<1.4*R?up+1.3*(1.4*R-cast.far):up}
      if(still<=0){cast.t+=dt;cast.push=cast.push.step(dt)}const t=cast.t,OUT=.26;if(t>cast.stay+OUT){cast=null;return near_}
      const w=(still>0?.12:t<cast.stay?1-.88*exp(-t*13)*cos(t*9):1-soft((t-cast.stay)/OUT))*(cast.left??1)*(1-soft((away_-160)/240)),k=cast.push.x
      const to=[h.at[0]+cast.back[0]*(cast.far+k*.5),h.at[1]+cast.up+k*.22,h.at[2]+cast.back[1]*(cast.far+k*.5)],from=t<cast.stay&&!ball?[eye[0],max(eye[1],1.7),eye[2]]:eye,E=mix(from,to,w),M=cast.rise>=0&&last?((a,b)=>[a[0]+(b[0]-a[0])*.4,min(.42*h.c.tall,.5+b[1]*.55),a[2]+(b[2]-a[2])*.4])(h.at,last(cast.rise)):[h.at[0],h.at[1]+(ball?0:min(h.c.tall*.42,.4+t*h.c.up*.5)),h.at[2]],g=unit(mix(q.f,unit(sub(M,E)),t<cast.stay?clamp(w):soft(w*1.7-.7))),l=hypot(g[0],g[2])||1
      return {eye:add(E,base),f:g,r:[-g[2]/l,0,g[0]/l]}
    },
    get lid(){if(deaf>=0)return deaf<.07?19000:deaf<.42?110:min(19000,300*exp((deaf-.42)*3.2));return near<.5?19000*exp(-2.1*(1-near/.5)):19000}
  }
  // Everything that stands, for one lens: above the water or below it.
  function compose(at,data){
      if(fans.size)count=fans.show(shapes,data,count,wet)
      for(const h of hits){const t=h.age
        if(h.kind==='ball'){const R=ballAt(h.b,t);if(R>.15)shapes.push({kind:'ball',at:h.at,size:R,go:[clamp(t/h.b.open)*(1+1.6*clamp((t-h.b.open)/h.b.shut)),0,t,h.seed],show:clamp(t*30)});if(wet)foam(h,data);continue}
        const c=h.c;if(h.kind==='stone'){dusty(h);continue}if(!wet&&t<c.open+2.2*c.up/FALL)shapes.push({kind:'crown',at:h.at,size:c.R,go:[c.up,c.open,t,h.seed],lean:h.lean,show:1-soft((t-1.5*c.up/FALL)/(.7*c.up/FALL))})
        const up=h.rise>=0,H=up?pulledAt(c,t):columnAt(c,t);if(H>.3)shapes.push({kind:'column',at:h.at,size:c.R,go:[H,up?t:t-c.shut,c.R*(up?.34:.46),h.seed],lean:h.lean.map(v=>v*.3),show:wet?.5*clamp((t-c.shut)*2):1})
        if(t>.04)shapes.push({kind:'froth',at:h.at,size:c.R*(1.1+1.5*(1-exp(-t*1.6))),go:[clamp(t*7),t<c.shut?Math.pow(sin(PI*min(1,t/c.shut)),.7)*c.R*.92/(c.R*(1.1+1.5*(1-exp(-t*1.6)))):0,t,h.seed],show:1-soft((t-1)/(c.life+.4))})
        if(t>.05&&t<1.5&&!wet)shapes.push({kind:'froth',at:h.at,size:c.R*1.5+13*t,go:[1,0,t,h.seed+.3],show:.8*(1-t/1.5)*clamp(t*8),tone:[0,0,0,2]}) // the ring that runs out
        for(const w of h.ways){if(!w.now||w.p.length<2)continue;const p=[...w.p].reverse().filter(q=>t-q.t<2.2);if(p.length<2)continue;const L=[...w.now],way=[],from=unit(sub(p[0].x,L));for(const [k,q] of [{x:add(L,from,.7),t},...p].slice(0,WAYS).entries()){const a=t-q.t,l=hypot(...sub(q.x,L));way.push(...q.x,(k?1:.25)*(h.two?1.75:1.25)*clamp(l/3)*Math.pow(max(0,1-a/2.2),.6))}
          shapes.push({kind:'tunnel',at:L,size:1,go:[0,0,clamp((t-w.p.at(-1).t)/1.1),h.seed],way:new Float32Array(way),show:1-soft((t-w.p.at(-1).t-.9)/1.2)})}
        if(wet)fizz(h,data);else drops(h,data)
      }
      if(!wet)for(const [i,q] of wets)shed(q,at(i),data)
  }
  // Four kinds of drop, none of them remembered: where one is follows from when it left. Beads off the curtain, needles from the first touch (air stops them), mist, and what the column sheds.
  function drops(h,data){const c=h.c,t=h.age,put_=(x,v,w,a)=>{const k=count++*8;data[k]=x[0];data[k+1]=x[1];data[k+2]=x[2];data[k+3]=w;data[k+4]=v[0];data[k+5]=v[1];data[k+6]=v[2];data[k+7]=a}
    for(let i=0;i<N&&count<N*2;i++){const a=luck[i*4]*2*PI,q=Math.pow(luck[i*4+1],1.5),z=luck[i*4+2],y=luck[i*4+3],C=cos(a),S=sin(a),kind=i%8
      if(kind<4){const from=q*THROWS*c.open,g=t-from-.03;if(g<=0)continue;const u=c.up*(1-SLOWS*Math.pow(q,.7))*(.72+.5*z),d=1+.22*g,o=(.26+.42*y)*u,out=c.R*(.42+.58*sin(PI/2*min(1,from/c.open)))+o*g/d,Y=.95*u*g/d-.5*FALL*g*g/(1+.1*g);if(Y<0)continue;put_([h.at[0]+C*out+h.lean[0]*g,Y,h.at[2]+S*out+h.lean[1]*g],[C*o/d/d,.95*u/d/d-FALL*g,S*o/d/d],.014+.055*Math.pow(z,4),.95)}
      else if(kind<6){const g=t-.02*q,K=4.2;if(g<=0||g>1.1)continue;const u=c.up*(1.1+2.6*z*z),lift=.35+.85*y,run=(1-exp(-K*g))/K,Y=.2+u*sin(lift)*run-.5*FALL*g*g*.8;if(Y<0)continue;const e=exp(-K*g)*u;put_([h.at[0]+C*(c.R*.45+u*cos(lift)*run),Y,h.at[2]+S*(c.R*.45+u*cos(lift)*run)],[C*cos(lift)*e*1.8,(sin(lift)*e-FALL*g*.8)*1.8,S*cos(lift)*e*1.8],.012+.034*z*z,Math.pow((1-g/1.1),.7))}
      else if(kind<7){if(i%16>7)continue;const g=t-q*.25-.02;if(g<=0||g>1.7)continue;const p=rimAt(c,.06+.7*q,t),Y=max(.4,p.y*(.55+.6*y));put_([h.at[0]+C*(p.out+1.2*z*g+.3)+h.lean[0]*g,Y,h.at[2]+S*(p.out+1.2*z*g+.3)+h.lean[1]*g],[0,1,0],(.5+1.3*g)*(.5+.25*c.R*z),-.30*(1-g/1.7)*min(1,g*9))}
      else{const g=t-c.shut-q*.5;if(g<=0)continue;const u=c.rise*(1-.55*q)*(.8+.3*z),Y=u*g-.5*FALL*g*g;if(Y<0)continue;put_([h.at[0]+C*(.4+2.4*y*g),Y,h.at[2]+S*(.4+2.4*y*g)],[C*2.4*y,u-FALL*g,S*2.4*y],.02+.09*Math.pow(z,3),.9)}}
  }
  function dusty(h){const c=h.c,t=h.age,T=1.5*c.up/FALL;if(t<1.1)shapes.push({kind:'froth',at:[h.at[0],h.at[1]+.06,h.at[2]],size:c.R*1.3+15*t*(1-.35*t),go:[1,0,t,h.seed+.3],show:.75*(1-t/1.1)*clamp(t*9),tone:[...h.tone,2]});const k=1-soft((t-.7*T)/(.6*T));if(k>0)shapes.push({kind:'crown',at:h.at,size:c.R,go:[c.up,c.open,t,h.seed],lean:[0,0],show:.85*k,tone:[...h.tone,1]})}
  function haze(h,pen){const c=h.c,t=h.age,n=phone?18:46,r=c.R*(1+3.4*(1-exp(-t*3))),w=.22+c.R*.24*(1-exp(-t*4)),a=.30*Math.pow(max(0,1-t/1.5),1.3);if(a>.01)for(let i=0;i<n;i++){const u=(i+luck[i])/n*2*PI,v=r*(.78+.34*luck[i+50]),y=h.at[1]+w*(.25+.5*luck[i+90]);pen.glow([h.at[0]+cos(u)*v,y,h.at[2]+sin(u)*v],[h.at[0]+cos(u+.17)*v,y+.1,h.at[2]+sin(u+.17)*v],w*(.8+.5*luck[i+130]),10+.9*luck[i+170],...h.tone.map(x=>x*.62),a)}}
  // What runs off somebody who came out: it leaves with their speed, hangs where that speed ends, and falls. What stays on them shines until it is dry.
  function shed(q,x,data){
    const V=q.p.at(-1)?.w,l=V?hypot(...V):0;if(l>3){const d=V.map(v=>v/l),m=N*.45*Math.pow(max(0,1-q.t/1.5),.6);for(let j=0;j<m&&count<N*2;j++){const T=.35+.45*luck[j*4+1],g=(q.t+luck[j*4]*T)%T,a=luck[j*4+2]*2*PI+j,z=luck[j*4+3],go=min(l,60)*.055*g/T*(1+4*z*g),o=.34+.9*z*g,k=count++*8
      data[k]=x[0]+cos(a)*o-d[0]*go;data[k+1]=x[1]+(luck[(j*4+7)%N]*2-1)*.95-d[1]*go-.5*FALL*g*g;data[k+2]=x[2]+sin(a)*o-d[2]*go;data[k+3]=.018+.075*Math.pow(z,2.5);for(let u=0;u<3;u++)data[k+4+u]=-d[u]*min(l,60)*.5-(u===1?FALL*g:0);data[k+7]=.95*(1-Math.pow((g/T),2));if(data[k+1]<0)count--}}
const n=N*.4;for(let j=0;j<n&&count<N*2&&q.p.length;j++){const go=1.05*Math.pow(luck[j*4],1.7),g=q.t-go;if(g<=0||g>1.5)continue;const p=q.p[min(q.p.length-1,floor(go/max(.001,q.p.at(-1).t)*(q.p.length-1)))],K=1.6,e=exp(-K*g),a=luck[j*4+1]*2*PI,z=luck[j*4+2],u=luck[j*4+3],o=[cos(a)*.55,u*2-1.1,sin(a)*.55],v=add(p.v,[cos(a)*3.4*z,1.5*u,sin(a)*3.4*z],1).map((k,m)=>k*(m===1?.7:.8))
      const k=count++*8;for(let m=0;m<3;m++){data[k+m]=p.x[m]+o[m]+v[m]*(1-e)/K-(m===1?.5*FALL*g*g*.8:0);data[k+4+m]=v[m]*e-(m===1?FALL*g*.8:0)}data[k+3]=.012+.05*Math.pow(z,3);data[k+7]=.95*(1-Math.pow((g/1.5),3));if(data[k+1]<0)count--}}
  function shine(q,x,pen){const dry=Math.pow((1-q.t/3.2),.7);for(let j=0;j<(phone?6:14);j++){const a=luck[j+300]*6.28,y=1-((luck[j+320]+q.t*(.10+.25*luck[j+340]))%1)*2.1,p=[x[0]+cos(a)*.42,x[1]+y,x[2]+sin(a)*.42],b=dry*(.35+.65*max(0,sin(clock*(3+4*luck[j+360])+j)));pen.glow(p,add(p,[0,-.16,0]),.022,7,.75*b,.9*b,b)}}
  function foam(h,data){const g0=h.b.open+h.b.shut,R=ballAt(h.b,h.age);for(let i=0;i<N*.8&&count<N*2;i++){const a=luck[i*4]*2*PI,y=luck[i*4+1]*2-1,w=sqrt(1-y*y),z=luck[i*4+2],u=luck[i*4+3],g=h.age-g0;let r,lift=0,k=1;if(g<0){r=R*(1.0+.16*z*z);k=.9*clamp(h.age*12)}else{r=h.b.R*(.15+1.05*z)*(1-exp(-g*6));lift=2.4*g*(.3+u);k=(1-g/1.7)}
      const p=count++*8,Y=h.at[1]+y*r+lift;if(Y>-.1||r<.05){count--;continue}data[p]=h.at[0]+cos(a)*w*r;data[p+1]=Y;data[p+2]=h.at[2]+sin(a)*w*r;data[p+3]=.02+.13*Math.pow(u,3.2);data[p+4]=0;data[p+5]=0;data[p+6]=0;data[p+7]=.9*k}}
  // Below: the air that was dragged down comes off the tunnel in bubbles and starts to rise.
  function fizz(h,data){for(const w of h.ways)for(let i=0;i<N*.6&&count<N*2;i++){const L=w.p.length;if(L<2)return;const q=w.p[floor(luck[i*4]*L)],g=h.age-q.t-luck[i*4+1]*.1;if(g<=0||g>2.2)continue;const a=luck[i*4+2]*2*PI,z=luck[i*4+3],r=(.5+1.5*z)*(1-exp(-g*4))*(h.two?1.5:1.1),k=count++*8,y=q.x[1]-1.7*luck[i*4+1]+2.6*g*(.4+z);if(y>-.1){count--;continue}data[k]=q.x[0]+cos(a)*r;data[k+1]=y;data[k+2]=q.x[2]+sin(a)*r;data[k+3]=.025+.17*Math.pow(z,3.4);data[k+4]=0;data[k+5]=0;data[k+6]=0;data[k+7]=.9*(1-g/2.2)}}
}
