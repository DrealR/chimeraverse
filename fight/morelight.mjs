// What the two others look like (more.mjs decides where they are and what they do; nothing is written back).
//
// Rule: the same body as yours, whole. The pose is your own, drawn a beat ago and turned the way that one looks. Around it runs a thin edge of light.
//       They step out of you sideways, the way a page is opened. The real one alone has a heartbeat, one slow pulse in the chest, about one a second.
// Mass: your own skin (flesh). Far away the edge is left out. Nothing here is brighter than a blade, and nothing fills the picture.
import {IN,BORN,BESIDE,GOES,LIGHT,HOME,MORE} from './more.mjs'
import {lean} from './layers.mjs'
import {SLOTS} from './flesh/body.mjs'
import {drawTeam} from './team.light.mjs'
import {styleOf} from './pour.law.mjs'
import {wrapOf} from './flesh/wraps/rule.mjs'
const {min,max,hypot,exp,atan2,sin,cos,PI}=Math,B=8,KEEP=36,FAR=70
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-6?a.map(x=>x/l):[0,0,1]},times=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],ease=k=>{k=min(1,max(0,k));return k*k*(3-2*k)}
const LIMBS=[['pelvis','chest'],['chest','head'],['shoulderA','elbowA'],['elbowA','wristA'],['shoulderB','elbowB'],['elbowB','wristB'],['hipA','kneeA'],['kneeA','ankleA'],['hipB','kneeB'],['kneeB','ankleB']].map(l=>l.map(n=>SLOTS[n]*B))
export const LATE=[.13,.27],BEAT=1.15 // s: how long after you each one does what you did, and from one heartbeat to the next
const bump=(t,w)=>{const u=t/w;return u>0&&u<1?Math.pow(sin(u*PI),2):0}
// 0 to 1: a strong beat and a soft one after it, and then quiet.
export const pulse=t=>{const p=((t%BEAT)+BEAT)%BEAT;return bump(p,.26)+.55*bump(p-.24,.26)}
// A pose turned about the upright line, `turn` in radians, from `from` into `to`.
export function turned(from,to,turn){
  const c=cos(turn),s=sin(turn),h=cos(turn/2),y=sin(turn/2)
  for(let i=0;i+7<from.length;i+=B){const x=from[i],z=from[i+2],qx=from[i+4],qy=from[i+5],qz=from[i+6],qw=from[i+7]
    to[i]=x*c+z*s;to[i+1]=from[i+1];to[i+2]=z*c-x*s;to[i+3]=from[i+3]
    to[i+4]=h*qx+y*qz;to[i+5]=h*qy+y*qw;to[i+6]=h*qz-y*qx;to[i+7]=h*qw-y*qy}
  return to
}
const spin=(p,turn)=>{const c=cos(turn),s=sin(turn);return [p[0]*c+p[2]*s,p[1],p[2]*c-p[0]*s]}
export function makeMoreLight({calm=false}={}){
  const kept=new Map(),marks=[];let tick=-1,shown=0
  const room=(i,n)=>{let k=kept.get(i);if(!k||k.n!==n){k={n,at:0,full:0,ring:Array.from({length:KEEP},()=>({time:-1,bones:new Float32Array(n),hand:[0,0,0],tip:[0,0,0],palm:[0,0,0],yaw:0})),body:[0,1].map(()=>({kind:'',bones:new Float32Array(n),at:[0,0,0],rig:null,health:null,glow:0,charge:0,bare:false,slight:true})),tail:[[],[]],hand:[null,null],tip:[null,null],palm:[null,null],stage:[IN,IN]};kept.set(i,k)}return k}
  const write=(k,p,f,x,time)=>{const r=k.ring[k.at=(k.at+1)%KEEP];r.time=time;r.bones.set(p.rig.bones);for(let j=0;j<3;j++){r.hand[j]=p.hand[j]-x[j];r.tip[j]=p.tip[j]-x[j];r.palm[j]=(p.palm??r.hand)[j]}r.yaw=atan2(f.face[0],f.face[2]);k.full=min(KEEP,k.full+1);return r}
  const ago=(k,time,late)=>{let r=k.ring[k.at];for(let j=0;j<k.full;j++){r=k.ring[(k.at-j+KEEP)%KEEP];if(time-r.time>=late)break}return r}
  const clear=()=>{kept.clear();marks.length=0}
  function turn(e){
    const k=kept.get(e.by),put=x=>add(e.at,lean(sub(x,e.from),e.d,e.a))
    if(k){
      k.tail=k.tail.map(path=>path.map(put))
      for(const body of k.body)body.at=put(body.at)
    }
    for(const m of marks)if(m.by===e.by)m.at=put(m.at)
  }
  function limbs(pen,bones,x,hue,k,{wide=.5,eye=null,out=0}={}){
    const back=eye?unit(sub(x,eye)):[0,0,0]
    for(const [a,b] of LIMBS){const p=[0,1,2].map(j=>bones[a+j]*(1+out)+back[j]*.34),q=[0,1,2].map(j=>bones[b+j]*(1+out)+back[j]*.34);pen.glow(add(x,p),add(x,q),wide,5,...times(hue,k))}
  }
  return {clear,get shown(){return shown},
    hear(e){if(e.type==='layer')return turn(e)
      if(e.type!=='more')return;if(['popped','caught','back','hit','turned','in'].includes(e.part)){marks.push({part:e.part,by:e.by,at:[...e.at],age:0});if(marks.length>8)marks.shift()}},
    // at(i): the middle of a body in the picture. hold(i): which blade it holds (-1: none), how hot, how much of it. hue(i): its light.
    draw(view,pen,{s,at,puppets,hue,hold,open=()=>false,blade,palm,time=0,dt=0,lag=1,step=1/120,eye=[0,0,0]}){
      shown=0;const S=s.twins;if(!S)return
      if(s.tick<tick||s.tick>tick+90)clear();tick=s.tick
      for(let i=0;i<S.length;i++){const q=S[i],p=puppets[i],f=s.f[i];if(!q.gift||!p?.rig?.bones)continue
        if(!q.two.some(t=>t.stage!==IN)){if(kept.has(i)){const k=kept.get(i);k.full=0;k.tail=[[],[]]}if(q.fist>0){const h=p.hand,c=hue(i);pen.glow(h,h,1.2,0,...times(c,.9));pen.glow(h,h,.45,0,...times(c,1.6))}continue}
        const X=at(i),c=hue(i),k=room(i,p.rig.bones.length),fell=f.down>0||f.heldBy?.length>0
        if(!fell||!k.full)write(k,p,f,X,time);else for(const r of k.ring)r.time+=dt // on your back you are no pattern: they stay on their feet
        // The heartbeat. Only you have one.
        if(q.two.some(t=>t.stage===BESIDE||t.stage===GOES)&&!f.out){const b=p.rig.bones,j=SLOTS.chest*B,h=add(X,[b[j],b[j+1]+.1,b[j+2]]),v=pulse(q.beat);pen.glow(h,h,1.5+.9*v,0,...times(c,.10+1.15*v));if(v>.05)pen.glow(h,h,.5,0,...times([1.3,1.25,1.15],v*.8))}
        for(const t of q.two){const n=t.k,x=t.stage===BORN?add(add(t.x,f.x,-1),X):add(t.x,t.v,step*(lag-1)),tail=k.tail[n],was=k.stage[n],off=len(sub(x,eye)),L=k.body[n];k.stage[n]=t.stage
          if(t.stage===IN)continue
          if(t.stage===LIGHT){
            if(t.t<.4&&L.rig){const u=t.t/.4;limbs(pen,L.bones,L.at,c,1.7*Math.pow((1-u),2),{wide:.6*(1-.5*u),out:.55*ease(u)})}
            tail.push([...x]);if(tail.length>14)tail.shift()
            for(let j=1;j<tail.length;j++){const u=j/tail.length;pen.glow(tail[j-1],tail[j],.10+.34*u,5,...times(c,1.7*u*u))}
            const b=.5+.5*min(1,t.t*4);pen.glow(x,x,1.7,0,...times(c,.7*b));pen.glow(x,x,.55,0,...times([1.6,1.55,1.4],b));pen.lamp?.(x,22,c);continue}
          tail.length=0
          const e=t.stage===BORN?ease(t.t/MORE.born):t.stage===HOME?1-ease(t.t/.5):1,r=ago(k,time,LATE[n]*e)
          const yaw=atan2(t.face[0],t.face[2]),turn=yaw-r.yaw+(t.stage===BORN?(1-e)*1.35*(n?1:-1):0)
          turned(r.bones,L.bones,turn);for(let j=0;j<3;j++)L.at[j]=x[j]
          L.kind=p.kind;L.wrap=wrapOf(s,i,n);L.rig=p.rig;L.health=p.health;L.glow=max(.35,p.glow||0);L.charge=.45+.35*(1-e);if(off>1.1){view.flesh?.put?.(L);shown++}
          // the edge of light, behind the body as you see it, so that only its rim shows
          if(off<FAR&&off>3)limbs(pen,L.bones,x,c,.34+.75*(1-e),{eye,wide:.62})
          const hand=add(x,spin(r.hand,turn)),tip=add(x,spin(r.tip,turn)),P=add(x,spin(r.palm,turn)),h=hold(i),hot=t.stage===GOES?1:h.hot*.8
          if(h.has>=0){if(off<220)blade(pen,hand,tip,{hue:hue(h.has),eye,hot,on:h.on*(.55+.45*e)})}else if(open(i)&&off<220)palm(pen,hand,tip,{hue:c,hot,time,calm})
          if(t.stage===BORN){const m=add(X,sub(x,X),.5),w=(1-e);pen.glow(add(m,[0,-2,0]),add(m,[0,2.1,0]),.10+.10*w,6,...times([1.5,1.45,1.3],w));pen.glow(add(m,[0,-1.9,0]),add(m,[0,2,0]),1.1,5,...times(c,.8*w))} // the fold the page opens on
          if(t.stage===GOES&&!t.done){const v=len(t.v);if(v>25){const d=times(t.v,-1/v);pen.glow(x,add(x,d,min(7,v*.05)),.9,4,...times(c,.8))}}
          if(t.pours||s.tick-(t.shot??-99)<24){const d=f.pour?.dir??unit(f.face),a=t.pours?1:max(0,1-(s.tick-t.shot)/24);drawTeam(pen,{from:add(X,d,1.6),hand:P,dir:d,far:f.pour?.far>6?f.pour.far:95,n,style:f.pour?.how??styleOf(f.beam),hue:c,eye,time,age:f.pour?.age??1,calm,k:a})}
        }
      }
      for(let j=marks.length-1;j>=0;j--){const m=marks[j];m.age+=dt;const u=m.age/(m.part==='in'||m.part==='back'?.5:.34);if(u>=1){marks.splice(j,1);continue}
        const c=hue(m.by),h=m.part==='in'||m.part==='back',x=h?at(m.by):m.at,w=Math.pow((1-u),2);if(!x)continue
        if(h)pen.glow(x,x,2.6-1.4*u,0,...times(c,.9*w));else{pen.glow(x,x,.8+2.2*u,0,...times(c,1.5*w));if(m.part!=='caught')for(let a=0;a<5;a++){const g=a*1.2566+j,d=[cos(g),.5*sin(g*2.3),sin(g)];pen.glow(add(x,d,.4+2.4*u),add(x,d,.7+3.4*u),.12,6,...times([1.6,1.5,1.3],w))}}}
    }}
}
// What the page says about it, in few words. null: nothing to say.
export function words(e,{me,mine,who=[]}){
  if(e.type!=='more')return null;const you=mine&&e.by===me
  if(e.part==='sleeping')return you?['Your gift is still sleeping',2]:null
  if(e.part==='split')return you?['Two more of you. Press again and they come home',2.6]:['Three of them. Only the real one has a heartbeat',2.6]
  if(e.part==='poor')return you?[e.why==='trade'?'Not enough light to change places. Fill up first':'Not enough light to share. Fill up first',2]:null
  if(e.part==='team')return you?['Three beams, one light',1.8]:['Three of them, one beam',1.8]
  if(e.part==='home')return you?['They are home. What they did is in your next heavy blow',2.4]:null
  if(e.part==='caught')return you?['They caught its light',1.6]:mine&&e.to===me?['Its light is yours',1.6]:null
  return null
}
