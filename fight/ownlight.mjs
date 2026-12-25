// What the moves in own.mjs look like. The fight has decided all of it already; this reads it and writes nothing back.
// Rule: who, to whom, how far along, how much. Nothing here comes or goes in less than a fifth of a second, so nothing flashes.
// Mass: the slack in a string, the beads on the way, the nine rays.
import {READY,SHOWING,DOING,OWNS,THROW} from './own.mjs'
const {sin,cos,min,max,hypot,exp,PI,sqrt}=Math,add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-6?a.map(x=>x/l):[0,1,0]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],times=(c,k)=>[c[0]*k,c[1]*k,c[2]*k]
const STONE={1:[1.0,.42,.26],2:[.7,.95,1.1],3:[.75,.82,.95],4:[.95,.62,.32],5:[.85,.80,.70]},SUN=[1.35,.72,2.4]
// Light in an open hand: a slow ember at rest, and a long soft flame as far as the blow truly reaches while there is one. Never a rod.
export function drawPalm(pen,hand,tip,{hue,hot=0,time=0,calm=false,size=1}){
  const beat=calm?1:1+.12*sin(time*2.1),way=sub(tip,hand),side=unit(cross(unit(way),[0,1,.01]));pen.glow(hand,hand,.62*size*beat,0,...times(hue,.55+.5*hot));pen.glow(hand,hand,.20*size,0,...times(hue,1.5+1.5*hot))
  if(hot>.04)for(const [s,far,wide,k] of [[0,.96,.34,1],[1,.72,.24,.7],[-1,.72,.24,.7]]){const bend=calm?0:.10*sin(time*9+s*2),mid=add(add(hand,way,far*.5),side,(s*.15+bend)*sqrt(hot)),end=add(add(hand,way,far),side,s*.05);pen.glow(hand,mid,wide*size,5,...times(hue,1.5*k*hot));pen.glow(mid,end,wide*.7*size,5,...times(hue,1.1*k*hot))}
  pen.lamp?.(hand,(14+34*hot)*size,hue)
}
export function makeOwnLight({calm=false}={}){
  const seen=new Map(),marks=[] // how bright each one is now, and what is still going out
  const ease=(key,to,dt,up=6,down=3.4)=>{const v=seen.get(key)??0,w=v+(to-v)*(1-exp(-dt*(to>v?up:down)));seen.set(key,w<.004&&!to?0:w);return w}
  const string=(pen,a,b,hue,k,{slack=.4,time=0,n=8,wide=.06,phase=0}={})=>{const side=unit(cross(unit(sub(b,a)),[0,1,.02])),at=t=>{const w=sin(t*PI)*slack;return add(add(mix(a,b,t),side,w*(calm?.6:sin(time*3+t*5+phase))),[0,1,0],-w*.5)};let p=a;for(let j=1;j<=n;j++){const q=at(j/n);pen.glow(p,q,wide,6,...times(hue,k));pen.glow(p,q,wide*6,5,...times(hue,k*.28));p=q}}
  return {
    hear(e){if(e.type==='own'&&e.part==='does'&&['mei','oro','throw'].includes(e.kind)&&e.to>=0&&e.to!==e.by){marks.push({...e,age:0});if(marks.length>6)marks.shift()}},
    // at(i): the middle of a body in the picture. hand(i): the open palm. hue(i): their light.
    draw(pen,{state,at,hand,hue,dt=0,time=0,face}){
      if(!state)return
      for(let i=0;i<state.length;i++){const q=state[i],x=at(i),c=hue(i);if(!q.kind||!x)continue
        const live=k=>q.kind===k&&!q.brother,on=q.stage===DOING,show=q.stage===SHOWING
        const lift=ease('show'+i,show?1:0,dt,9,5);if(lift>.02){const h=hand(i)??x;pen.glow(h,h,1.5*lift,0,...times(c,.9*lift));pen.ring?.(h,1.2+1.6*lift,.10*lift)}
        if(q.kind==='chai'){const k=ease('chai'+i,live('chai')&&on?1:0,dt);if(k>.02){const f=face(i),full=1-exp(-q.took/5e5);pen.shell(x,2.5+.2*k,c,(.45+.5*full)*k);for(let j=-2;j<=2;j++){const a=j*.42,s=[f[2],0,-f[0]],p=add(add(x,f,cos(a)*2.7),s,sin(a)*2.7),h=1.5-.22*Math.abs(j);pen.glow(add(p,[0,1,0],h),add(p,[0,1,0],-h),.20+.12*full,5,...times(c,(1.0+1.2*full)*k))}}}
        if(q.kind==='ra'){const k=ease('ra'+i,live('ra')&&(on||show)?on?1:.35:0,dt,4,2.4);if(k>.02){const f=face(i),b=add(add(x,f,-.7),[0,1,0],.9),s=[f[2],0,-f[0]];pen.glow(b,b,4.2*k,0,...times(SUN,.55*k));for(let j=0;j<9;j++){const a=PI*(j+.5)/9,d=add(times(s,cos(a)),[0,1,0],sin(a)),l=(2.2+(j%2?1.0:2.4))*k;pen.glow(add(b,d,.9),add(b,d,.9+l),.26,5,...times(SUN,1.25*k));pen.glow(add(b,d,.9),add(b,d,.9+l*.6),.07,6,...times([2,1.8,1.3],.9*k))}pen.lamp?.(add(b,[0,1,0],1),260*k,SUN)}}
        if(q.kind==='oro'){const k=ease('gift'+i,q.gift>1?1:0,dt);if(k>.02){const h=hand(i)??x;pen.glow(h,h,1.1*k,0,...times(c,1.1*k));pen.glow(x,x,2.6*k,0,...times(c,.30*k))}}
        if(q.kind==='chai'){const k=ease('debt'+i,q.gift>1?1:0,dt);if(k>.02){const h=hand(i)??x;pen.glow(h,h,1.4*k,0,...times(c,1.4*k))}}
        if(q.kind==='deji'){const k=ease('stone'+i,live('deji')&&on&&q.stuff?1:0,dt,5,2.6);if(q.stuff)seen.set('of'+i,q.stuff);if(k>.02){const m=STONE[seen.get('of'+i)]??STONE[5];pen.shell(x,1.75,m,.85*k);for(let j=0;j<7;j++){const a=j/7*2*PI+(calm?0:time*.5),y=-1.3+.42*j,r=1.05-.05*Math.abs(j-3),p=add(x,[cos(a*3)*r,y*.62+.2,sin(a*3)*r]),w=add(p,[-sin(a*3)*.34,.05,cos(a*3)*.34]);pen.glow(p,w,.24,5,...times(m,.8*k))}}}
        if(q.bound>=0||(seen.get('held'+i)??0)>.02){const k=ease('held'+i,q.bound>=0?1:0,dt,7,4);if(q.bound>=0)seen.set('by'+i,q.bound);const w=seen.get('by'+i),from=w>=0?hand(w)??at(w):null;if(from)for(let j=0;j<3;j++)string(pen,add(from,[0,.12*(j-1),0]),add(x,[[.55,.7,0],[0,-.2,0],[-.55,1.2,0]][j]),[[2.0,.4,.4],[1.9,1.2,.4],[1.5,.4,1.9]][j],.95*k,{slack:.35+.5*(1-k),time,phase:j*2.1})}
        if(q.kind==='wizard'){const k=ease('reach'+i,live('wizard')&&show?1:0,dt,5,5),t=q.to>=0?at(q.to):null;if(k>.02&&t){const from=hand(i)??x;for(let j=0;j<3;j++)string(pen,from,mix(from,add(t,[0,.5*(j-1),0]),k*.9),[[2.0,.4,.4],[1.9,1.2,.4],[1.5,.4,1.9]][j],.6*k,{slack:1.6*(1-k*.6),time,phase:j*2.1})}}
      }
      for(let n=marks.length-1;n>=0;n--){const m=marks[n];m.age+=dt;const all=m.kind==='throw'?.7:.9,u=m.age/all;if(u>=1){marks.splice(n,1);continue}const a=at(m.by),b=at(m.to);if(!a||!b)continue;const c=hue(m.by),k=min(1,u*6)*(1-u)
        if(m.kind==='oro')for(let j=0;j<7;j++){const t=min(1,max(0,u*1.7-j*.10)),p=add(mix(a,b,t),[0,1,0],sin(t*PI)*1.6);if(t>0&&t<1)pen.glow(p,p,.55,0,...times(c,2.2*k+.2))}
        else for(let j=0;j<(m.kind==='throw'?2:3);j++)string(pen,a,b,m.kind==='throw'&&j?hue(m.to):c,1.5*k,{slack:m.kind==='throw'?1.1:2.2,time:time*.6,phase:j*PI*(m.kind==='throw'?1:.66),wide:.09,n:12})}
    },
    clear(){seen.clear();marks.length=0}
  }
}
