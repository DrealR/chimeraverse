// What stands before somebody who works: a frame with light on it, a harp, a ring with two hands. Made of the same round pieces as the people, and drawn with them.
// One thing is two rows: wood and rope, and the light in it. Its light shows how the work stands: low while it waits, steady when it is done, out for a moment when somebody runs through.
import {PARTS,WIDE} from './pose.mjs'
const {sin,cos,PI,min,max,abs,hypot}=Math,TAU=2*PI
const WOOD=[.170,.090,.040],DARK=[.035,.026,.030],STONE=[.150,.140,.130],ROPE=[.420,.330,.200],CLOTH_=[.520,.480,.400],WARM=[1,.60,.29]
const GLOW={frame:[1,.80,.42],water:[.35,.75,1],string:[.40,1,.82],twin:[1,.70,.45],blade:[.50,.85,1],clock:[1,.86,.55],stone:[.75,.55,1],post:[.75,1,.55],puppet:[1,.62,.40],horn:[1,.55,.62],film:[.85,.90,1]}
// Which pieces of a row may be used, by the colour they take: 0 coat, 1 leg, 2 hand, 3 one round thing, 4 one flat ring, 5 a rod, 6 ribbons.
const FREE=[[6,7,8,9],[12,13,14,15,16,17],[10,11],[4],[5],[21],[18,19,20]]
function row(out,at,x,y,z,parts,colors,{shown,sun,warm,seed}){
  for(let k=0;k<PARTS;k++)for(const e of [0,4]){const o=at+k*8+e;out[o]=x;out[o+1]=y;out[o+2]=z;out[o+3]=0}
  const next=[0,0,0,0,0,0,0];for(const [set,a,ra,b,rb] of parts){const k=FREE[set][next[set]++];if(k===undefined||!(ra>0||rb>0))continue;const o=at+k*8;out[o]=a[0];out[o+1]=a[1];out[o+2]=a[2];out[o+3]=max(1e-4,ra);out[o+4]=b[0];out[o+5]=b[1];out[o+6]=b[2];out[o+7]=max(1e-4,rb)}
  let o=at+PARTS*8;const four=(a,b,c,d)=>{out[o++]=a;out[o++]=b;out[o++]=c;out[o++]=d};four(1,0,0,.001);four(0,0,1,.001);colors.forEach((c,i)=>four(c[0],c[1],c[2],i===3?warm:i===5?y:0));four(shown,sun,0,seed)
}
// me: {x,y,z (the middle of it, on the street),face,tool,state,seed,shown,sun,lit (0..1, eased),hand:[x,y,z]} Two rows, from `at` on.
export function bench(me,time,out,at){
  const fx=sin(me.face),fz=cos(me.face),rx=fz,rz=-fx,P=(r,u,f=0)=>[me.x+rx*r+fx*f,me.y+u,me.z+rz*r+fz*f],lit=max(0,min(1,me.lit)),out_=1-lit,A=[],L=[],a=(s,p,r,q,k=r)=>A.push([s,p,r,q,k]),l=(s,p,r,q,k=r)=>L.push([s,p,r*(.25+.75*lit),q,k*(.25+.75*lit)])
  const move=me.state==='building'?1:me.state==='done'?.35:.12,t=time*move+me.seed*20,drop=out_*.5 // what is loose sinks a little while the light is out
  let main=WOOD,second=WOOD
  if(me.tool==='frame'){a(0,P(-.62,.04),.055,P(-.55,2.15),.045);a(0,P(.62,.04),.055,P(.55,2.15),.045);a(0,P(-.66,.55),.04,P(.66,.55));a(0,P(-.64,2.05),.04,P(.64,2.05));a(1,P(-.62,.05,-.35),.045,P(-.62,.05,.35));a(1,P(.62,.05,-.35),.045,P(.62,.05,.35))
    for(let k=0;k<10;k++){const r=-.42+k*.093,s=[[1,6],[0,4]][k<6?0:1];l(s[0],P(r,2.02,.05*(k%2?1:-1)),.021,P(r+.05,.58,.05*(k%2?-1:1)))}
    const h=me.hand;if(h&&me.state==='building')l(2,P(.46,1.3+.55*sin(t*2.1),0),.016,h,.012);l(3,P(0,2.42+.03*sin(t*1.3)-drop*.4),.09,P(0,2.42+.03*sin(t*1.3)-drop*.4))}
  else if(me.tool==='water'){const b0=P(.02,-2.7,.15),h=me.hand??P(-.35,1.25,-1.2),v=h.map((q,i)=>q-b0[i]),l_=hypot(...v)||1,on=k=>h.map((q,i)=>q+v[i]/l_*k);a(0,b0,.040,on(.75),.034);for(let k=0;k<5;k++)a(1,on(-.45-.42*k),.058,on(-.51-.42*k));main=ROPE;second=[.50,.06,.04]
    const u=1.75+.05*sin(t*1.4)-drop,b=.20+.015*sin(t*2.2);l(3,P(.05,u,.45),b,P(.05,u+.001,.45));for(let k=0;k<9;k++){const w=k/9*TAU+t*.8,r=.46+.10*sin(t*1.7+k*2),s=[[1,6],[0,4]][k<6?0:1];l(s[0],P(.05+r*cos(w),u+.16*sin(w*2+t),.45+r*sin(w)),.045,P(.05+r*cos(w+.16),u+.16*sin(w*2+.3+t),.45+r*sin(w+.16)),.02)}}
  else if(me.tool==='string'){a(0,P(-.60,.06),.075,P(.62,.10),.065);a(0,P(-.60,.08),.06,P(-.42,1.5),.05);a(0,P(-.42,1.5),.05,P(.10,2.35),.05);a(0,P(.10,2.35),.05,P(.66,2.2),.075);a(1,P(-.5,.04,-.3),.05,P(-.5,.04,.3));a(1,P(.5,.04,-.3),.05,P(.5,.04,.3))
    const TOP=[1.62,1.86,2.08,2.24,2.30,2.26];for(let k=0;k<6;k++){const r=-.34+k*.175,play=max(0,sin(t*1.6-k*1.05)),q=.035*play*sin(time*31+k)*lit;l(1,P(r,.14,q*.2),.015,P(r+.02+q,(TOP[k]+.14)/2,q),.017);l(k<4?0:2,P(r+.02+q,(TOP[k]+.14)/2,q),.017,P(r+.04,TOP[k],0),.015)}}
  else if(me.tool==='twin'||me.tool==='puppet'){const two=me.tool==='twin';a(0,P(-.75,.12),.13,P(.75,.12));a(1,P(-.7,.05,0),.07,P(-.7,.05,.01));a(1,P(.7,.05,0),.07,P(.7,.05,.01));main=STONE;second=STONE
    for(const [n,r] of two?[[0,-.42],[1,.42]]:[[0,-.36],[1,.50]]){const S=two?1.15:n?.72:1.22,w=t*(two?1.6:n?2.7:1.3)+(two?0:n*1.9),u=.27+(two?0:.22*max(0,sin(w))*(n?1.4:.6)),lean=.05*sin(w),k=two?1:n?-1:1,b=n?[0,1]:[0,1];l(0,P(r,u+.42*S,0),.10*S,P(r+lean,u+.70*S,0),.115*S);l(1,P(r-.05,u+.40*S),.05*S,P(r-.07,u+.03,.06*sin(w)*k),.035*S);l(1,P(r+.05,u+.40*S),.05*S,P(r+.07,u+.03,-.06*sin(w)*k),.035*S)
      l(1,P(r+lean-.10,u+.72*S),.034*S,P(r+lean-.22-.08*sin(w)*k,u+.62*S+.24*max(0,sin(w))*S,.10),.028*S);l(0,P(r+lean+.10,u+.72*S),.034*S,P(r+lean+.22,u+.52*S,.08*sin(w)),.028*S);l(n?4:3,P(r+lean*1.3,u+.95*S),.10*S,P(r+lean*1.3,u+.96*S),.10*S)}}
  else if(me.tool==='blade'){a(0,P(-.45,.05),.06,P(-.45,1.15),.045);a(0,P(.45,.05),.06,P(.45,1.15),.045);a(1,P(-.45,.05,-.3),.05,P(-.45,.05,.3));a(1,P(.45,.05,-.3),.05,P(.45,.05,.3))
    const go=(1-cos(t*1.1))/2*move*lit,h=me.hand??P(0,1.3,-1),c=P(0,1.24-drop*.6,0),m=c.map((v,i)=>v+(h[i]-v)*go*.82),tilt=go*1.1,v=[rx*cos(tilt),sin(tilt),rz*cos(tilt)],E=k=>m.map((q,i)=>q+v[i]*k);l(0,E(-.18),.048,E(1.02),.036);a(5,E(-.52),.046,E(-.20),.046);l(3,E(-.18),.075,E(-.17))}
  else if(me.tool==='clock'){a(0,P(0,.05),.10,P(0,.72),.045);a(1,P(-.4,.05),.05,P(.4,.05));for(let k=0;k<8;k++){const w=k/8*TAU,R=.72,c=P(R*sin(w),1.48+R*cos(w));k<5?a(1,c,.055,c.map((v,i)=>v+(i===1?.001:0))):a(0,c,.055,c.map((v,i)=>v+(i===1?.001:0)))}
    const back=t*.9-2.2*sin(t*.35);l(0,P(0,1.48),.030,P(.55*sin(-back),1.48+.55*cos(back)),.016);l(0,P(0,1.48),.034,P(.36*sin(-back/6),1.48+.36*cos(back/6)),.020);l(3,P(0,1.48),.075,P(0,1.481));for(let k=0;k<6;k++){const w=-back-k*.10;l(1,P(.62*sin(w),1.48+.62*cos(w)),.030*(1-k/7),P(.62*sin(w-.05),1.48+.62*cos(w-.05)))}}
  else if(me.tool==='stone'){a(0,P(-.45,.05),.05,P(0,.85),.035);a(0,P(.45,.05),.05,P(0,.85),.035);a(0,P(0,.05,.45),.05,P(0,.85),.035);a(3,P(0,1.55),.27,P(0,1.551));second=STONE
    for(let k=0;k<12;k++){const w=k*2.4+t*(1.5-.06*k),r=.42+.035*k-.0*out_,y=1.55+.13*sin(k*1.7)*cos(w)-drop*(1+k%3)*.5,s=k<6?1:k<10?0:2;l(s,P(r*cos(w),y,r*sin(w)),.040,P(r*cos(w+.12),y,r*sin(w+.12)),.018)}}
  else if(me.tool==='post'){a(0,P(-.85,.05),.05,P(-.85,2.0),.04);a(0,P(.85,.05),.05,P(.85,2.0),.04);a(1,P(-.85,1.95),.012,P(0,1.80));a(1,P(0,1.80),.012,P(.85,1.95));second=ROPE
    for(let k=0;k<3;k++){const r=-.5+k*.5,s=.05*sin(t*1.2+k*2);a(6,P(r,1.80+.05*abs(k-1)),.16,P(r+s*.4,1.52+.05*abs(k-1),s),.16)}for(let k=0;k<5;k++){const r=-.62+k*.31,q=.055+.045*((k*7)%3)/2,u=1.05-.12*((k*5)%3)+.04*sin(t*1.5+k)-drop;l(k<4?0:3,P(r,u),q,P(r,u+.001));l(1,P(r,u+q),.007,P(r,1.72))}}
  else if(me.tool==='horn'){a(0,P(0,.05),.10,P(0,1.05),.05);a(0,P(-.62,1.18),.05,P(-.10,1.30),.09);a(0,P(-.10,1.30),.09,P(.32,1.42),.21);a(0,P(.32,1.42),.21,P(.46,1.46),.33);a(1,P(-.4,.05),.05,P(.4,.05));main=[.36,.22,.07]
    for(let k=0;k<6;k++){const q=(t*.35+k/6)%1,r=.60+q*1.15,s=sin(q*PI);l(1,P(r,1.50+q*.55+.10*sin(q*9+k),.22*sin(k*2.1)*q),.085*s,P(r+.03,1.50+q*.55+.10*sin(q*9+k+.2),.22*sin(k*2.1)*q),.06*s)}l(3,P(.42,1.45),.15,P(.43,1.453))}
  else{a(0,P(-.62,.05),.05,P(-.62,1.45),.04);a(0,P(.62,.05),.05,P(.62,1.45),.04);a(1,P(-.62,.05,-.3),.05,P(-.62,.05,.3));a(1,P(.62,.05,-.3),.05,P(.62,.05,.3));a(3,P(-.62,1.5),.26,P(-.62,1.501));a(4,P(.62,1.5),.26,P(.62,1.501));for(let k=0;k<3;k++)a(6,P(-.40+k*.27,1.62-.10*(k===1?1:0)),.11,P(-.15+k*.27,1.62-.10*(k===1?1:0)),.11);second=DARK
    for(let k=0;k<6;k++){const q=((t*.16+k/6)%1),r=-.5+q;l(1,P(r-.05,1.66-.10*sin(q*PI),.05),.075*sin(q*PI),P(r+.05,1.66-.10*sin(q*PI),.05))}}
  const strong=(me.state==='waiting'?.55:me.state==='done'?1.9:1.45+.18*sin(time*2.3+me.seed*9))*lit,c=GLOW[me.tool].map((v,i)=>v/WARM[i]),glow=c.map(v=>v*.62),W=WIDE*4
  row(out,at,me.x,me.y,me.z,A,[STONE,main,second,DARK,CLOTH_,DARK,WOOD],{...me,warm:.10+.16*lit});row(out,at+W,me.x,me.y,me.z,L,[glow,glow,glow,glow,glow,glow,glow],{...me,warm:.05+strong*1.9})
}
