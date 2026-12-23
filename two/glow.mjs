// Sparks, smoke, flashes and waves: what the law says happened, turned into light the way the game does it (fight/play.mjs).
//
// Rule: every flash asks the light first (key.mjs). A second holds so much and no more, whoever is fighting, however many.
import {lasts,seenAt} from '../fight/key.mjs'
import {dice} from '../fight/build.mjs'
import {add,sub,len,unit,cross} from './maths.mjs'
const {PI,min,max,sqrt,cos,sin,exp,hypot}=Math
const dust=[[.6,.6,.6],[.75,.86,.9],[.55,.36,.24],[.9,.8,.62],[.62,.44,.26],[.5,.54,.6],[.72,.64,.54],[.8,.9,1]]
export function makeGlow({tint,seed=9,near=Infinity,lamp=1}){ // near: metres, no flash is wider. lamp: how much of it falls on the walls.
  const r=dice(seed),sparks=[],puffs=[],flashes=[],waves=[],felt={kick:0,shake:0};let light=null
  const spark=(x,v,life,w,c,drag=.6,fall=9)=>{if(sparks.length<1100)sparks.push({x:[...x],v,life,age:0,w,c,drag,fall})}
  const puff=(x,v,size,grow,life,c,thick=.5)=>{if(puffs.length>200)puffs.shift();puffs.push({x:[...x],v,size,grow,life,age:0,c,thick})}
  const flash=(at,power,color,life=.22)=>{if(flashes.length>=48){if(power<150)return;flashes.shift()}const g=light?.flash({power,life:lasts(life)})??1;flashes.push({at:[...at],power:power*g,color,life:lasts(life,g),age:0,g})}
  const any=k=>{const a=r()*2*PI,b=r()*2-1,c=sqrt(1-b*b);return [c*cos(a)*k,b*k,c*sin(a)*k]}
  const ring=(at,v,n,size)=>{const a=unit(cross(v,[.3,1,.2])),b=cross(v,a);for(let i=0;i<n;i++){const t=i/n*2*PI,o=add(a.map(x=>x*cos(t)),b,sin(t));puff(add(at,o,2*size),add(o.map(x=>x*26*size),v,30),1.1*size,9*size,.55,[.95,.97,1],.3)}}
  const splash=(at,speed)=>{const k=min(1.8,speed/160);waves.push({at:[at[0],0,at[2]],age:0,k});for(let i=0;i<34*k+10;i++){const a=r()*2*PI,u=.4+r();spark([at[0],.4,at[2]],[cos(a)*18*k*u,(20+34*r())*k,sin(a)*18*k*u],1.1+r()*.6,.14,[.85,.95,1],.5,30)}for(let i=0;i<9;i++)puff([at[0],1,at[2]],add(any(8*k),[0,9*k,0]),2,8,1.3,[.86,.93,1],.4)}
  function show(e,s){ // one event from the law becomes light
    const at=e.at,hue=tint(e.by),E=e.energy??0,q=dust[e.mat??6]??dust[6],t=e.type;if(!at)return
    if(t==='hit'||t==='spring'||t==='soak'||t==='clash'){
      const k=min(1.6,sqrt(E/1.2e7)),c=t==='clash'?[2.2,2,1.8]:t==='spring'?tint(e.to??e.by):hue;flash(at,520*k+140,c.map(x=>x*1.4),.2+.12*k);felt.kick=max(felt.kick,.4*k);felt.shake=max(felt.shake,.7*k)
      const dir=unit(s.f[e.by??0].v);for(let i=0;i<30+60*k;i++){const d=any(1),v=t==='soak'?d.map(x=>x*22):add(d.map(x=>x*(24+90*r()*k)),dir,40*r());spark(at,v,.25+.5*r(),.05+.05*r(),c.map(x=>x*(2+3*r())),1.6)}
      if(t!=='soak')for(let i=0;i<4;i++)puff(at,any(9),1.4,14*k+5,.7,[.9,.9,.95],.18)
    }else if(t==='sunder'){const c=tint(e.to),v=unit(sub(at,s.f[e.by].x));flash(at,1100,c.map(x=>x*1.6),.3);felt.kick=max(felt.kick,.5);ring(at,v,18,1);for(let i=0;i<80;i++){const d=any(1);spark(add(at,d,2),add(d.map(x=>x*(30+60*r())),v,50*r()),.35+.6*r(),.06,(i%3?c:hue).map(x=>x*(2+3*r())),1.4,6)}}
    else if(t==='break'){for(let i=0;i<4;i++)puff(at,add(any(6),[0,2,0]),1.2,5,1.2+r(),q,.4);const n=e.mat===1||e.mat===7?22:9;for(let i=0;i<n;i++)spark(at,any(16+50*r()),.35+.6*r(),.045,e.mat===1?[1.3,1.6,1.7]:q.map(x=>x*1.5),.8,20);felt.shake=max(felt.shake,.12)}
    else if(t==='crumble'){const n=min(9,2+e.blocks/4);for(let i=0;i<n;i++)puff(add(at,any(7)),add(any(7),[0,2.5,0]),3,7,2.4+1.6*r(),q,.5);felt.shake=max(felt.shake,min(.3,e.blocks/90))}
    else if(t==='groan'||t==='fall'||t==='topple'){for(let i=0;i<10;i++)puff(add(at,any(8)),add(any(8),[0,1,0]),2.5,6,2.6,q,.45)}
    else if(t==='land'){puff(at,[0,1.4,0],1,3.4,1.1,q,.3);for(let i=0;i<3;i++)spark(at,add(any(9),[0,7,0]),.3,.04,q)}
    else if(t==='crash'||t==='pelt'){flash(at,60,[1.5,1.2,.9],.12);for(let i=0;i<16;i++)spark(at,any(34),.35,.05,[2.6,1.8,.9]);puff(at,any(3),1,6,.9,q,.35)}
    else if(t==='splash')splash(at,e.speed??60)
    else if(t==='sonic'){ring(at,unit(s.f[e.by].v),26,1);flash(at,90,[1.3,1.5,1.8],.16);felt.kick=max(felt.kick,.15)}
    else if(t==='gather'){for(let i=0;i<22;i++){const d=any(1);spark(add(at,d,9+6*r()),d.map(v=>-v*26),.42,.05,hue.map(x=>x*3),0,0)}}
    else if(t==='crackle'){flash(at,110,hue.map(x=>.5+x),.16);for(let i=0;i<9;i++)spark(at,any(24),.25,.045,hue.map(x=>1.5+x*2),1.2,14)}
    else if(t==='tremor'){for(let i=0;i<8;i++){const a=i/8*6.283+r();puff(add(at,[cos(a)*(e.radius??9)*.6,.6,sin(a)*(e.radius??9)*.6]),[cos(a)*3,1.2,sin(a)*3],1,4,1,q,.28)}}
    else if(t==='bond'){for(let i=0;i<22;i++)spark(at,any(9),.7,.05,(i%2?hue:tint(e.to)).map(x=>x*2.4),1,-2)}
    else if(t==='set'){for(let i=0;i<7;i++)spark(at,any(9),.25,.05,hue.map(x=>x*2.4),1,4)}
    else if(t==='pick'||t==='spill'){for(let i=0;i<12;i++)spark(at,any(12),.35,.05,hue.map(x=>x*2.6),1.4,2)}
  }
  function age(dt){
    for(let i=sparks.length-1;i>=0;i--){const p=sparks[i];p.age+=dt;if(p.age>p.life||p.x[1]<-1){sparks[i]=sparks[sparks.length-1];sparks.pop();continue}const k=exp(-p.drag*dt);p.v[0]*=k;p.v[1]=p.v[1]*k-p.fall*dt;p.v[2]*=k;for(let q=0;q<3;q++)p.x[q]+=p.v[q]*dt}
    for(let i=puffs.length-1;i>=0;i--){const p=puffs[i];p.age+=dt;if(p.age>p.life){puffs.splice(i,1);continue}const k=exp(-1.8*dt);for(let q=0;q<3;q++){p.v[q]*=k;p.x[q]+=p.v[q]*dt}p.size+=p.grow*dt*exp(-p.age*1.8)}
    for(let i=flashes.length-1;i>=0;i--){flashes[i].age+=dt;if(flashes[i].age>flashes[i].life)flashes.splice(i,1)}
    for(let i=waves.length-1;i>=0;i--){waves[i].age+=dt;if(waves[i].age>5)waves.splice(i,1)}
    felt.shake*=exp(-dt*7);felt.kick*=exp(-dt*5.5)
  }
  function draw(view,lamps,eye){
    const L=view.light,sun=L?L.color.map((c,k)=>c*.26+L.zenith[k]*1.1+L.horizon[k]*.18):[1,1,1]
    for(const f of flashes){const k=seenAt(f.age,f.life,f.g);lamps.push({at:f.at,power:f.power*k*lamp,color:f.color});view.glow(f.at,f.at,min(near,1.2+sqrt(f.power)*.32*(.7+.3*k)),0,...f.color.map(c=>c*1.6*k*f.g))}
    for(const p of sparks){const k=1-p.age/p.life;view.glow(p.x,add(p.x,p.v,-.018),p.w*(.5+.5*k),4,p.c[0]*k,p.c[1]*k,p.c[2]*k)}
    for(const [p,far] of puffs.map(p=>[p,hypot(p.x[0]-eye[0],p.x[1]-eye[1],p.x[2]-eye[2])]).sort((a,b)=>b[1]-a[1])){const k=min(1,p.age*9)*Math.pow((1-p.age/p.life),1.4);view.glow(p.x,p.x,p.size,2,p.c[0]*sun[0],p.c[1]*sun[1],p.c[2]*sun[2],p.thick*k*max(0,min(1,(far-2)/7)))}
  }
  return {show,age,draw,felt,waves,flash,spark,puff,by(key){light=key},clear(){sparks.length=puffs.length=flashes.length=waves.length=0;felt.kick=felt.shake=0},get count(){return sparks.length+puffs.length}}
}
