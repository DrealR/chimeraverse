// The page's side of the water and of being down: what sea.mjs and downed.mjs already decided, as bubbles, steam, dust, light and a few plain words.
// It reads the fight and never writes to it. Where nothing is under water and nobody is down it does next to nothing.
// The camera is not its own: low, open and lens are what it would wish for (camera-wish.mjs, README), and nothing here calls them.
import {rises,swollen,makeDip,DIP} from './under-laws.mjs'
import {reachOf,PAY,READY} from './downed.mjs'
import {roomFor} from './planet/way-out.mjs'
const {min,max,hypot,exp,floor,ceil,sqrt,cos,sin,abs,PI}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mix=(a,b,t)=>[0,1,2].map(k=>a[k]+(b[k]-a[k])*t)
const LOSES=[.35,.0605,.0542],WHITE=[.8,.93,1] // what a metre of this water keeps back (air.mjs)
const through=(d,c=WHITE)=>c.map((v,k)=>v*exp(-LOSES[k]*d))
export function makeUndersea({r=Math.random,calm=false,phone=false,touch=false,cell=2,out:o,say=()=>{},hush=()=>{},hint=()=>{},names=()=>null,tint=()=>[1,1,1],veil=null}={}){
  const most=phone?80:220,B=[],dip=makeDip(),owed=new Map(),dry=new Map(),rings=[],walls=new WeakMap();let there=true,away=0,pressed=false,downs=0,told=-9,now=0,wet=false,deaf=false,shown='0.000',lid=0 // lid: how high the lens is, metres
  const few=phone?.45:1
  function bubble(at,v,wide,life=6){if(at[1]>-.15)return;if(B.length>=most)B.shift();B.push({x:[...at],v:[...v],w:wide,from:-at[1],wide,age:0,life,k:r()*6.28})}
  const near=(at,k)=>[at[0]+(r()-.5)*k,at[1]+(r()-.5)*k,at[2]+(r()-.5)*k]
  const plume=(at,v,n,k=1.6)=>{for(let i=0;i<n*few;i++)bubble(near(add(at,v,.02+.05*r()),k),add(v.map(x=>x*(.05+.25*r())),[r()-.5,r()-.5,r()-.5],5),.06+.26*r()*r())}
  const steam=(at,n,k=1)=>{for(let i=0;i<n*few;i++)o.puff(near([at[0],max(.5,at[1]),at[2]],2.4*k),[(r()-.5)*6*k,6+9*r()*k,(r()-.5)*6*k],.6*k,3.2*k,1+.6*r(),[.95,.97,1],.24)}
  const button=k=>touch?({guard:'Guard'})[k]:names()?.[k]??({guard:'F'})[k]
  function events(list,s,me,mine){
    for(const e of list){const at=e.at,you=mine&&(e.to??e.by)===me
      if(e.type==='splash'){const f=s.f[e.by],v=f?f.v:[0,-20,0];plume([at[0],-1.2,at[2]],[v[0],-abs(v[1])-10,v[2]],10+min(50,(e.speed??40)*.45),3);if(you)hint('sea','You are in the sea. Everything is slower here, and a push carries further than a cut.',3.4)}
      else if(e.type==='surface')o.splash(at,(e.speed??30)*.8)
      else if(e.type==='skip')o.splash(at,(e.speed??60)*.55)
      else if(e.type==='plop')o.splash(at,18)
      else if(e.type==='wave'){if(at[1]<0){const k=min(1.6,sqrt((e.energy??0)/2e7));plume(at,[0,2,0],14+26*k,3+4*k)}}
      else if(e.type==='boil'){steam(at,7);plume([at[0],min(-.4,at[1]),at[2]],[0,-6,0],14,1.6)}
      else if(e.type==='douse'){plume(at,[0,3,0],22,2.4);if(you)hint('douse','Your blade went dark. The water boiled its light away. Come up for air, or gather.',3.2)}
      else if(e.type==='kindle')o.flash(at,260,tint(e.by),.4)
      else if(e.type==='knockout'){if(you){told=now;wake()}}
      else if(e.type==='floored'){floor_(e,s);if(you&&now-told>1){told=now;wake(true)}else if(you)wake(true)}
      else if(e.type==='rising'){if(at[1]>0)for(let i=0;i<5*few;i++)o.puff(add(near(at,1.6),[0,-1.1,0]),[(r()-.5)*4,1.2,(r()-.5)*4],.7,2.4,.8,[.62,.6,.57],.25)}
      else if(e.type==='wake'){if(you)hush()} // you are up: the words about getting up have done their work
      else if(e.type==='blast'){const R=e.radius,c=tint(e.by),k=min(1,(e.energy??0)/1e7);o.flash(at,700+700*k,c.map(v=>.6+v),.45);if(at[1]>-.5)rings.push({at:[...at],R,age:0,c})
        if(at[1]<-1)plume(at,[0,1,0],50,R*.7);else for(let i=0;i<(calm?10:22)*(phone?.6:1);i++){const a=i/22*2*PI+r()*.2,d=[cos(a),.08+.2*r(),sin(a)];o.puff(add(add(at,d,2.4),[0,-.9,0]),d.map(v=>v*R*(2.4+1.4*r())),1.1,6+5*k,.75+.4*r(),[.74,.72,.7],.34);o.spark(add(at,d,2),d.map(v=>v*R*(4+3*r())),.35+.25*r(),.05,c.map(v=>v*2.6),2.6,2)}}
    }
  }
  // The blow of a body on the ground or a wall: a low ring of dust along it, and what broke under them thrown up.
  function floor_(e){const at=e.at,k=min(1.5,(e.speed??60)/110),under=at[1]<-1;if(under){plume(at,[0,4,0],24*k,3);return}
    const n=ceil((phone?10:20)*min(1,k)),low=e.cause==='ground'?-1.2:0;for(let i=0;i<n;i++){const a=i/n*2*PI+r()*.3,d=e.cause==='ground'?[cos(a),.1,sin(a)]:[cos(a)*.7,sin(a),r()-.5];o.puff(add(add(at,d,1.5),[0,low,0]),d.map(v=>v*(12+12*r())*k),1.1,6*k,1.1+.7*r(),[.62,.6,.57].map(v=>v*(.7+.4*r())),.4)}
    for(let i=0;i<26*k*(phone?.5:1);i++)o.spark(add(at,[0,low,0]),[(r()-.5)*34,8+22*r()*k,(r()-.5)*34],.6+.6*r(),.07,[.8,.76,.7],.7,30)}
  function wake(down=false){const any=touch?'Tap anywhere':'Press anything',more=down?` Hold ${button('guard')} to blast them back.`:'';say(any+' to get up.'+more,down?1.7:1.2)}
  return {
    B,dip,get away(){return away},get under(){return deaf}, // your own head is under, wherever the lens is
   
    press(){pressed=true},take(){const v=pressed;pressed=false;return v}, // any key, any finger, since the fight last asked
    pad(g){const n=(g?.buttons??[]).reduce((k,b)=>k+!!b?.pressed,0);if(n>downs)pressed=true;downs=n}, // any button of the controller you hold
    hear(list,s,me,mine){if(list.length)events(list,s,me,mine)},
    // A lit blade under water is shorter, by what the fight says, and a dark one is only a hilt.
    tip(f,H,P){const q=f.sea;if(!q||!(q.wet>0))return P;return q.dark?add(H,sub(P,H),.04):mix(H,P,1-.25*q.wet)},
    get low(){return dip.low},open:(p,sea)=>p[1]<0&&dip.under&&!!sea&&!sea.solid(p),
    // The eye the picture is taken from, and which way it looks after it was carried through the surface.
    lens(eye,f,body,dt,{base=0,cut=false}={}){if(!there)return null;const y=dip.at(eye[1]-base,dt,cut)+base;if(abs(y-eye[1])<1e-6)return null;const l=max(4,hypot(...sub(body,eye))),mark=add(eye,f,l),to=roomFor([eye[0],y,eye[2]],body,eye,f),d=sub(mark,to),n=hypot(...d)||1;const g=d.map(v=>v/n),w=hypot(g[0],g[2])||1;return {eye:to,f:g,r:[-g[2]/w,0,g[0]/w]}},
    // Once a picture. at(i): where body i is drawn. arm(i): its hand and the end of its blade.
    frame(dt,{s,me,time,sea,eye,trip=false,at,arm,mine=true,pace=1}){
      now=time;lid=min(0,eye[1]);const f=s.f[me],d=f?.downed,in_=s.climb?.inside?.[me]!==false,on=!!sea&&!trip&&!s.aloft&&in_;there=in_;dip.step(dt,on?f.x[1]:9,on);wet=on&&eye[1]<0;deaf=wet||on&&f.sea?.wet>.5
      const goal=d&&mine&&!trip?d.part===1?1:d.part===2?.6*min(1,d.lie*1.3):0:0;away+=(goal-away)*(1-exp(-dt*(goal>away?10:4.5)));if(away<.004)away=0;shade()
      const t=dt*pace
      for(let i=B.length-1;i>=0;i--){const b=B[i];b.age+=t;b.wide=swollen(b.w,b.from,-b.x[1]);const up=rises(b.wide),k=1-exp(-t*3.2);b.v[0]+=(-b.v[0])*k;b.v[2]+=(-b.v[2])*k;b.v[1]+=(up-b.v[1])*k;const w=calm?0:.35*Math.pow(b.wide,.3);b.x=[b.x[0]+(b.v[0]+w*sin(b.age*7+b.k))*t,b.x[1]+b.v[1]*t,b.x[2]+(b.v[2]+w*cos(b.age*6+b.k))*t];if(b.x[1]>-.1||b.age>b.life){B[i]=B.at(-1);B.pop()}}
      for(let i=rings.length-1;i>=0;i--)if((rings[i].age+=t)>.42)rings.splice(i,1)
      if(on)for(const g of s.f){const q=g.sea;if(!q||g.within>=0)continue;const x=at(g.i),v=hypot(...g.v)
        if(q.wet>.4){let n=(owed.get(g.i)??0)+t*few*(3+min(60,v*1.4)+(q.heat>0?min(70,q.heat/2.4e4):0));while(n>=1){n--;const hot=q.heat>0&&r()<.72,[H,P]=arm(g.i);if(hot)bubble(near(mix(H,P,r()*.8),.35),[(r()-.5)*3,2,(r()-.5)*3],.05+.12*r());else bubble(near(x,1.8),g.v.map(c=>c*.3),.05+.14*r()*r())}owed.set(g.i,n)}
      }
      if(on)for(const b of s.beams??[])if(b.wet>0&&r()<40*t*few)bubble(near(add(b.from,b.dir,b.head*(.8+.2*r())),1),[0,3,0],.12+.2*r())
    },
    draw(pen,{s,sea,eye,at,arm,time,trip=false}){
      for(const b of B){const d=hypot(...sub(b.x,eye));if(d>46)continue;const c=through(d*.8),k=min(1,b.age*8)*(d<1.5?d/1.5:1),x=b.x;pen.glow(x,x,b.wide*1.15,0,...c.map(v=>v*.10*k));pen.glow(add(x,[-.22*b.wide,.3*b.wide,0]),add(x,[.22*b.wide,.34*b.wide,0]),b.wide*.16,7,...c.map(v=>v*.62*k))}
      if(sea&&!trip)for(const g of s.f)if(g.sea?.heat>0&&g.sea.wet>.4&&!(g.within>=0)){const [H,P]=arm(g.i),d=hypot(...sub(H,eye)),c=through(d),hot=g.sea.heat>1e6?1:.55;for(let k=0;k<4;k++){const p=mix(H,P,.18+.24*k+.05*sin(time*9+k*2));pen.glow(p,p,.42+.12*sin(time*13+k*1.7),2,...c.map(v=>v*.5),.16*hot)}}
      for(const g of s.f){const d=g.downed;if(d?.part!==4||g.within>=0)continue // it can be seen coming, and how far it will reach
        const x=at(g.i),R=reachOf(d.t),c=tint(g.i),u=min(1,d.t/READY),y=x[1]-1.3,n=phone?20:32,turn=calm?0:time*1.6;for(let i=0;i<n;i++){const a=(i+.15)/n*2*PI+turn,b=(i+.75)/n*2*PI+turn;pen.glow([x[0]+cos(a)*R,y,x[2]+sin(a)*R],[x[0]+cos(b)*R,y,x[2]+sin(b)*R],.10,4,...c.map(v=>v*(.35+.6*u)))}
        const q=R*(1-(calm?.5:(time*1.9)%1));for(let i=0;i<n;i++){const a=i/n*2*PI,b=(i+1)/n*2*PI;pen.glow([x[0]+cos(a)*q,y,x[2]+sin(a)*q],[x[0]+cos(b)*q,y,x[2]+sin(b)*q],.05,7,...c.map(v=>v*.3*u))}
        pen.glow(add(x,[0,-.4,0]),add(x,[0,-.4,0]),1.2+1.6*u,0,...c.map(v=>v*.5*u));pen.lamp?.(x,90+260*u,c)}
      for(const q of rings){const u=q.age/.42,R=2+(q.R-2)*(1-Math.pow((1-u),2)),k=Math.pow((1-u),1.5),n=phone?24:40;for(let i=0;i<n;i++){const a=i/n*2*PI,b=(i+1)/n*2*PI;pen.glow([q.at[0]+cos(a)*R,q.at[1]-.6,q.at[2]+sin(a)*R],[q.at[0]+cos(b)*R,q.at[1]-.6,q.at[2]+sin(b)*R],.5*k+.08,4,...q.c.map(v=>(.5+v)*1.6*k))}pen.shell?.(q.at,R,[.9,1,1.15],.5*k)}
    },
    // The stone the town stands on, near a lens that is under water. Only the outer face, and only as far as the water lets you see.
    stone(cube,{sea,grid,eye}){
      if(!wet||!sea)return 0;let list=walls.get(grid);if(!list){list=[];const {X,Z}=grid;for(let a=0;a<X;a++)for(let c=0;c<Z;c++){const x=(a+.5-X/2)*cell,z=(c+.5-Z/2)*cell;if(sea.rock(x,z)&&[[cell,0],[-cell,0],[0,cell],[0,-cell]].some(([p,q])=>!sea.rock(x+p,z+q)))list.push([x,z,(a*7+c*13)&31])}walls.set(grid,list)}
      const far=phone?17:27,tall=cell;let n=0;for(const [x,z,h] of list){const dx=x-eye[0],dz=z-eye[2],flat=dx*dx+dz*dz;if(flat>far*far)continue;const reach=sqrt(far*far-flat),top=min(-1,eye[1]+reach),low=max(DIP.bed,eye[1]-reach);for(let y=-1-ceil((-1-top)/tall)*tall;y>low;y-=tall){cube(x,y,z,tall*1.0,0,0,0,1,2,0,(h*5+floor(-y)*11)&31,3);if(++n>=900)return n}}
      return n},
    // Smoke stays above the water. From below it is a pale stain on the surface, not a sheet over the picture.
    thin:x=>x[1]<-.4?0:wet?.22*exp(.2*lid):1,
    get dim(){return 1-(calm?.22:.34)*away},
    get lid(){return min(deaf?1500:19000,away>0?19000*exp(-3.9*away):19000)}
  }
  // The edges of the picture close softly and open again. No blur: the fight stays readable, and it is still while less motion is asked for.
  function shade(){if(!veil)return;const v=(away*(calm?.45:.92)).toFixed(3);if(v!==shown){shown=v;veil.style.opacity=v}}
}
