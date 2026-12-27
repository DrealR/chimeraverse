// The place in the town where the Games are: a low round table on the square with the whole city on it, small, and thirty lights that
// hold together, let go and go out, as they do inside. Somebody stands beside it. Walk up and lean towards it, and you are in.
//
// Rule: walking past is never a yes. You have to come to rest near it, and then lean.
import {show,MOST} from '../people/body.mjs'
import {pose,ease,REST,wears,WIDE} from '../people/pose.mjs'
import {choice} from './borrow.mjs'
import {lots} from './dice.mjs'
import {inks,IVORY} from './signs.mjs'
import {wheel} from './far.mjs'
const {sin,cos,hypot,min,max,atan2,PI,exp}=Math
export const TABLE=[10,2,-16.8],HOST=[11.9,2,-19.3],COMES=4.6,GOES=5.6,ROUND=16 // m; s the small match on the table takes
const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],clamp=x=>max(0,min(1,x)),ease3=t=>{const a=clamp(t);return a*a*(3-2*a)}

export function doorstep(){
  let near=false,no=false,ask=null
  return {get near(){return near},shut(){no=true;near=false},
    // Which way you lean while you stand there. 'in': into it. 'watch': to either side. 'no': away from it.
    step(open,at,x,y){const d=hypot(at[0]-TABLE[0],at[2]-TABLE[2]);if(d>GOES+1)no=false
      if(!open||no||d>(near?GOES:COMES)||Math.abs(at[1]-4.2)>3){near=false;return null}
      if(!near)ask=choice(['watch','watch','in','no']);near=true
      const said=ask(x,y);if(said==='no'){no=true;near=false}return said}}
}
export function makeTable({calm=false}={}){
  const lot=lots(77),motes=Array.from({length:30},(_,i)=>({a:lot.next()*2*PI,r:.35+lot.next()*1.1,h:.25+lot.next()*.75,v:(lot.next()-.5)*1.6,out:lot.next()*.8+.1,pair:i%3===0?i+1:-1}))
  const towers=Array.from({length:26},()=>{const a=lot.next()*2*PI,r=.25+1.25*Math.sqrt(lot.next());return [r*cos(a),r*sin(a),.12+Math.pow(lot.next(),2)*.62]})
  const style=wears(k=>[.3,.7,.2,.5,.9][k%5]);style.colors[1]=[.16,.05,.22];style.colors[4]=[.95,.52,.12];style.scarf=true
  const host={tall:1.34,small:false,gait:0,speed:0,style,q:[...REST],seed:.37,warm:.4,shown:1,sun:1,aim:[0,0],wind:[.2,.1],drag:[0,0],mouth:0,x:HOST[0],y:HOST[1],z:HOST[2],face:0}
  return function draw(view,eye,time,dt,at,near){
    const d=hypot(eye[0]-TABLE[0],eye[2]-TABLE[2]),k=ease3((70-d)/20);if(k<=0)return false
    const {line,bead,curve}=inks(view),t=calm?4:time,base=plus(TABLE,[0,1.05,0]),u=(t%ROUND)/ROUND,left=1-u*.92,circle=1.62-.95*ease3((u-.2)/.6),n=d>35?12:24
    curve(q=>plus(base,[1.75*cos(q*2*PI),0,1.75*sin(q*2*PI)]),n*2,.07,[1,.55,.14],1.2*k);curve(q=>plus(base,[circle*cos(q*2*PI),.03,circle*sin(q*2*PI)]),n*2,.035,[.95,.72,1.35],1.5*k)
    for(let i=0;i<3;i++){const a=i*2*PI/3+.4;line(plus(base,[1.5*cos(a),0,1.5*sin(a)]),plus(base,[.5*cos(a),-1.03,.5*sin(a)]),.09,[1,.55,.14],.55*k)}
    for(const [x,z,h] of towers)line(plus(base,[x,0,z]),plus(base,[x,h,z]),.10,[.34,.46,.62],.5*k)
    const spot=m=>{const a=m.a+m.v*t*.6,r=min(m.r,circle*.95);return plus(base,[r*cos(a),m.h+.10*sin(t*2+m.a*3),r*sin(a)])}
    motes.forEach((m,i)=>{const on=clamp((left-m.out*.95)*14);if(on<=0)return;const p=spot(m),c=wheel(i);bead(p,.052,c,on*k);if(d<30){const b=motes[m.pair];if(b&&left>b.out*.95)line(p,spot(b),.022,c,.8*on*k)}})
    if(near)curve(q=>plus(base,[(1.95+.05*sin(t*3))*cos(q*2*PI),.02,(1.95+.05*sin(t*3))*sin(q*2*PI)]),n*2,.05,IVORY,1.3)
    person(time,dt,at,near,k);return true
  }
  // The host takes the first row of the town's own people for this picture.
  function person(time,dt,at,near,k){if(show.dead||show.n>=MOST)return;if(!show.on){show.n=0;show.many=[0,0,0]}
    const n=show.n;show.rows.copyWithin(WIDE*4,0,n*WIDE*4);const act=near?'talk':time%7<2?'wave':'look',to=near||time%7<2?atan2(at[0]-HOST[0],at[2]-HOST[2]):atan2(TABLE[0]-HOST[0],TABLE[2]-HOST[2])
    host.face+=atan2(sin(to-host.face),cos(to-host.face))*(1-exp(-dt*5));host.act=act;host.mouth=near?.4+.3*sin(time*10):0;host.blink=max(0,1-25*((time+1.3)%3.68));host.shown=k
    ease(host.q,act,dt);pose(host,time,show.rows,0);show.many[0]++;show.from=[0,show.many[0],show.many[0]+show.many[1]];show.n=n+1;show.frame++;show.on=true}
}
