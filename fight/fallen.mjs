// What the picture shows of a saber that left its hand, and of a hand that left its arm.
//
// Rule: it is where the law says it is (drops.mjs), all the time. Nothing is hidden and nothing blinks: a saber is lit while it moves,
//       goes dark once it lies still, and then keeps one small light, no smaller in the picture however far away it is.
// Rule: a saber keeps its own colour, whoever holds it. The line of a pull has the colour of whoever pulls, and it is brighter the harder they pull.
// Mass: the grip, the light round it, the line of the pull. The cut itself is a clean edge that glows and cools. There is nothing else to see there.
import {SLOTS,PALM,MOUTH,stand,slots} from './flesh/body.mjs'
import {BONE} from './flesh/rig.mjs'
import {frame,spin,BLADE} from './pose.mjs'
import {STEP} from './arena.mjs'
import {drawBlade} from './stage.mjs'
const {min,max,exp,sin,cos,hypot,PI}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
const unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[0,0,1]}
// By hand: 0 is the one that swings, 1 the one that grabs.
const WRIST=[SLOTS.wristB,SLOTS.wristA],PARTS=[[SLOTS.wristB],[SLOTS.wristA,SLOTS.knuckleA,SLOTS.tipsA,SLOTS.thumbA]]
const TURNS=.3,TRAIL=.08,FAR=.0042,EMBER=[2.6,1.15,.45] // of the way to the eye: the least a small light may measure. The colour of an edge that has just been cut
const place=(b,s)=>[b[s*BONE],b[s*BONE+1],b[s*BONE+2]],turned=(b,s)=>[b[s*BONE+4],b[s*BONE+5],b[s*BONE+6],b[s*BONE+7]]
const lay=(b,s,p,q,size=1)=>{const o=s*BONE;b[o]=p[0];b[o+1]=p[1];b[o+2]=p[2];b[o+3]=size;b[o+4]=q[0];b[o+5]=q[1];b[o+6]=q[2];b[o+7]=q[3]}
// How somebody stands who has the blade in the other hand, who calls something, or who has just lost a hand. For pose.mjs.
export function arms(s,f){
  const a=f.arms,out={};if(a.holds[1]>=0)out.left=true;if(a.lost[0]||a.lost[1])out.hurt=.7
  if(a.calls>=0){const t=s.arms.things[a.calls],h=t.kind==='hand'?t.side:!a.lost[0]&&a.holds[0]<0?0:1;out.reach=h?{a:t.x}:{b:t.x}}
  return out
}
// Before a body goes on the card: a hand that is gone is gone, and the grip is in the hand that holds it. Returns whose saber this one holds, or -1.
export function dress(rig,f){
  const a=f.arms,b=rig.bones;for(const h of [0,1])for(const s of PARTS[h])b[s*BONE+3]=a.lost[h]?0:1
  const h=a.holds[0]===f.i?0:a.holds[1]===f.i?1:-1;if(h<0)b[SLOTS.hilt*BONE+3]=b[SLOTS.blade*BONE+3]=0
  else{const p=place(b,WRIST[h]),q=turned(b,WRIST[h]);lay(b,SLOTS.hilt,add(p,spin(q,PALM)),q);lay(b,SLOTS.blade,add(p,spin(q,MOUTH)),q,rig.steel)}
  return a.holds[0]>=0?a.holds[0]:a.holds[1]
}
// Which way round a thing lies whose long side points along d.
export function lying(d){const z=unit(d),x=unit(cross(Math.abs(z[1])>.96?[1,0,0]:[0,1,0],z));return frame(x,cross(z,x),z)}
const hand=(d)=>{const y=unit(d).map(v=>-v),z=unit(cross(Math.abs(y[1])>.96?[1,0,0]:[0,1,0],y));return frame(cross(y,z),y,z)} // fingers first
// The line somebody pulls with: two threads round each other, and beads of light that run the way it is pulled.
export function drawPull(pen,from,to,hue,k,{time=0,calm=false,wide=1}={}){
  const d=sub(to,from),l=len(d);if(!(l>.4)||!(k>.02))return;const z=unit(d),x=unit(cross(Math.abs(z[1])>.96?[1,0,0]:[0,1,0],z)),y=cross(z,x),n=calm?8:16,lit=c=>hue.map(v=>v*c*k)
  const at=(u,s)=>{const r=.42*wide*sin(PI*u),t=u*min(9,l*.22)+(calm?0:time*5)+s*PI;return add(add(add(from,d,u),x,cos(t)*r),y,sin(t)*r)}
  pen.glow(from,to,.9*wide,0,...lit(.20));for(const s of [0,1])for(let i=0;i<n;i++)pen.glow(at(i/n,s),at((i+1)/n,s),.075*wide,4,...lit(1.5))
  if(!calm)for(let i=0;i<4;i++){const u=1-((time*1.5+i/4)%1),p=add(from,d,u);pen.glow(p,add(p,z,.7*wide),.2*wide,4,...lit(2.4*sin(PI*u)))}
  pen.glow(from,from,1.1*wide,3,...lit(.8))
}
// Everything that is not where it belongs, once a picture.
// people: what person.mjs makes, one for each fighter. at(i): where body i is in this picture. size(x), of(i): how much larger than life this picture draws at a place, and body i.
export function makeFallen(people){
  const N=people.length,ghosts=[],lamps=[],paths=Array.from({length:N},()=>[]),sweeps=Array.from({length:N},()=>[])
  const ghost=i=>ghosts[i]??={kind:people[i].kind,bones:new Float32Array(slots(people[i].kind)*BONE),rig:{face:{units:new Float32Array(people[i].rig.face.units.length)}},health:new Float32Array(people[i].health.length).fill(1),glow:0,alarm:0,charge:0,index:i,at:[0,0,0],slight:true}
  const palmOf=(i,h,at,K)=>{const b=people[i].bones,s=WRIST[h];return add(at(i),add(place(b,s),spin(turned(b,s),PALM),b[s*BONE+3]||1),K)}
  const wristOf=(i,h,at,K)=>add(at(i),place(people[i].bones,WRIST[h]),K)
  return {
    // Where a thing is in this picture, for whoever wants to look at it.
    place(s,n,{lag=1,at}){const t=s.arms.things[n];return t.by>=0?at(t.by):add(t.x,t.v,(lag-1)*STEP*s.pace)},
    draw(s,{lag=1,flesh,pen,eye,at,tint,size=()=>1,of=i=>size(at(i)),dt=0,time=0,calm=false}){
      const T=s.arms;if(!T||!people[0].rig)return;const back=(lag-1)*STEP*s.pace
      for(let i=0;i<N;i++){
        const g=ghost(i),own=[T.things[i],T.things[N+2*i],T.things[N+2*i+1]],parts=[],hue=tint(i),P=people[i],S=stand(P.kind),path=paths[i]
        for(const t of own){
          if(t.kind==='saber'){
            const on=lamps[i]=(lamps[i]??1)+((t.lit?1:0)-(lamps[i]??1))*(1-exp(-dt*9))
            if(t.by===i){path.length=sweeps[i].length=0;continue}
            if(t.by>=0){if(s.f[t.by].within>=0||!people[t.by].rig)continue;const b=people[t.by].bones,w=WRIST[t.hand];parts.push({hilt:true,x:palmOf(t.by,t.hand,at,1),q:turned(b,w)});path.length=sweeps[i].length=0;continue} // in somebody else's hand. That hand draws the light of it
            const x=add(t.x,t.v,back),K=size(x),d=unit(t.d),far=len(sub(x,eye)),least=far*FAR;parts.push({hilt:true,x,q:lying(d),K})
            if(on>.03)drawBlade(pen,x,add(x,d,BLADE*K),{hue,eye,size:K,hot:.55*min(1,len(t.v)/30),on})
            // Its point draws the turning in the air, and the drawing goes along with it: a wheel of light, so you know from afar that it tumbles and nobody holds it.
            const ring=sweeps[i];if(!t.rest)ring.push({x,d,at:time});while(ring.length&&time-ring[0].at>TURNS)ring.shift();if(!calm)for(let k=1;k<ring.length;k++){const p=ring[k-1],q=ring[k],u=1-(time-q.at)/TURNS,a=lerp(x,p.x,TRAIL),b=lerp(x,q.x,TRAIL);for(const [far_,k_] of [[1,1],[.8,.55],[.6,.3]])pen.glow(add(a,p.d,BLADE*K*far_),add(b,q.d,BLADE*K*far_),max(.10*K,least*.8)*(.4+.6*u),4,...hue.map(c=>c*1.5*u*u*k_*on))}
            // The way it came, as thin as the path of a body and gone in under half a second.
            if(!t.rest)path.push({x,at:time});while(path.length&&time-path[0].at>.45)path.shift();for(let k=1;k<path.length;k++){const u=1-(time-path[k].at)/.45;pen.glow(path[k-1].x,path[k].x,max(.12,least)*(.4+.6*u),4,...hue.map(c=>c*.9*u*u*on))}
            const low=1-.75*on;pen.glow(x,x,max(1.5,least*7)*K,0,...hue.map(c=>c*.34*low));pen.glow(x,x,max(.30,least)*K,3,...hue.map(c=>c*2.2*low));pen.lamp?.(add(x,[0,.5,0]),16*low,hue)
            // And while it lies somewhere, a thread of its own light stands on the spot, longer from farther away.
            if(low>.3){const tall=min(16,5+far*.06),m=(low-.25)/.75;for(let k=0;k<4;k++){const u=1-(k+.5)/4;pen.glow(add(x,[0,tall*k/4,0]),add(x,[0,tall*(k+1)/4,0]),max(.09,least*.6),4,...hue.map(c=>c*.75*u*m))}}
          }else{
            const f=s.f[i],h=t.side,hot=min(1,max(0,t.hot??0));if(t.by>=0||f.within>=0)continue
            const K=of(i),w=wristOf(i,h,at,K),join=f.arms.weld>0?1:0,heat=max(hot*hot,.06)
            if(!f.out)pen.glow(w,w,(.20+.16*hot)*K,3,...EMBER.map(c=>c*1.6*heat)),pen.glow(w,w,(.5+.5*hot)*K,0,...EMBER.map(c=>c*.5*heat)) // the edge at the arm
            if(join){const u=(calm?.5:(time*2.2)%1);for(let q=0;q<10;q++){const a=q/10*2*PI+u*2*PI,z=a+PI/7,R=.34*K*(1.6-min(1,f.arms.weld/.7));pen.glow(add(w,[cos(a)*R,0,sin(a)*R]),add(w,[cos(z)*R,0,sin(z)*R]),.05*K,4,...hue.map(c=>c*3))}pen.glow(w,w,.9*K,0,...hue.map(c=>c*.9))}
            const x=join?w:add(t.x,t.v,back),k=join?K:size(x),least=len(sub(x,eye))*FAR;parts.push({side:h,x,q:join?turned(P.bones,WRIST[h]):hand(t.d),K:k})
            if(!join){const e=add(x,unit(t.d),-.02);pen.glow(e,e,(.16+.14*hot)*k,3,...EMBER.map(c=>c*1.5*heat));pen.glow(x,x,max(1.0,least*6)*k,0,...hue.map(c=>c*.26));pen.glow(x,x,max(.12,least*.8)*k,3,...hue.map(c=>c*1.3))}
          }
        }
        if(!parts.length||!flesh?.put)continue
        let near=parts[0],l=1e9;for(const p of parts){const q=len(sub(p.x,eye));if(q<l){l=q;near=p}}
        const b=g.bones;for(let k=3;k<b.length;k+=BONE)b[k]=0;for(let k=0;k<3;k++)g.at[k]=near.x[k]
        for(const p of parts){const o=sub(p.x,near.x),K=p.K??1
          if(p.hilt)lay(b,SLOTS.hilt,o,p.q,K);else{const base=WRIST[p.side],rest=n=>[0,1,2].map(k=>(S[n*3+k]-S[base*3+k])*K);for(const n of PARTS[p.side])lay(b,n,add(o,spin(p.q,rest(n))),p.q,K)}}
        flesh.put(g)
      }
      // The pulls. Two on one thing: you see from whose side the brighter line comes.
      for(const f of s.f){const n=f.arms.calls;if(n<0||f.within>=0||f.out)continue;const t=T.things[n];if(t.by>=0)continue
        const h=t.kind==='hand'?t.side:!f.arms.lost[0]&&f.arms.holds[0]<0?0:1,K=of(f.i),from=f.arms.lost[h]?wristOf(f.i,h,at,K):palmOf(f.i,h,at,K),all=t.pulled.length>1
        drawPull(pen,from,add(t.x,t.v,back),tint(f.i),f.arms.weld>0?.3:all?1.15:.85,{time,calm,wide:K})}
    }
  }
}
// Where on the glass a mark goes for something that is not in the picture: at the edge it left by, or null while it can be seen.
export function edge(p,{w,h,whole=1,over=1,pad=[44,120,44,176]}){
  const g=p.w<.5?-1:1,px=(.5+.5*p.x*g*whole*over)*w,py=(.5-.5*p.y*g*over)*h;if(g>0&&px>8&&px<w-8&&py>8&&py<h-8)return null
  const c=[w/2,h/2],d=[px-c[0],py-c[1]],l=hypot(...d)||1,X=max(pad[0],min(w-pad[2],px)),Y=max(pad[1],min(h-pad[3],py));return {x:X,y:Y,turn:Math.atan2(d[1]/l,d[0]/l)}
}
// What a stranger should notice when a saber or a hand leaves, lands and comes home. One place for it, for every game that draws with these.
// go: {flash(at,power,colour,life), spark(at,v,life,wide,colour,drag,fall), puff(at,v,size,grow,life,colour,thick), any(k): a random way, tint(i), feel(kick,shake)}
export function moment(e,{flash,spark,puff,any,tint,feel}){
  const at=e.at,hue=tint(e.saber>=0?e.saber:e.by),n=(k,f)=>{for(let i=0;i<k;i++)f(i)}
  if(e.type==='saber-out'){if(e.why==='let'){flash(at,90,hue,.2);return true}flash(at,420,hue.map(v=>v*1.7),.35);feel(.35,.35);n(26,i=>spark(at,any(16+46*(i%5)/5),.4+.05*(i%6),.055,hue.map(v=>v*(2+i%3)),1.6,8));return true}
  if(e.type==='saber-land'){const k=min(1,(e.speed??10)/30);flash(at,70+110*k,hue,.2);n(8+12*k|0,i=>spark(at,add(any(12+16*k),[0,9,0]),.3+.04*(i%5),.045,hue.map(v=>v*2.4),1.2,20));puff(at,[0,1.2,0],.8,3,.9,[.72,.70,.66],.24);return true}
  if(e.type==='saber-back'||e.type==='saber-taken'){const took=e.type==='saber-taken';flash(at,took?620:480,hue.map(v=>v*1.8),.4);feel(took?.35:.25,0);n(30,()=>{const o=any(1);spark(add(at,o,5),o.map(v=>v*-17),.3,.055,hue.map(v=>v*3),.2,0)});return true}
  if(e.type==='hand-off'){flash(at,520,[2.2,1.5,.9],.45);feel(.5,.6);n(30,i=>spark(at,any(12+30*(i%4)/4),.35+.05*(i%6),.05,i%2?EMBER:hue.map(v=>v*2),1.4,10));return true} // light, and nothing but light
  if(e.type==='hand-back'){flash(at,460,hue.map(v=>v*1.8),.5);n(26,()=>{const o=any(1);spark(add(at,o,4),o.map(v=>v*-11),.36,.05,hue.map(v=>v*2.8),.2,0)});return true}
  return e.type==='saber-rest'||e.type==='call'||e.type==='strain'
}
