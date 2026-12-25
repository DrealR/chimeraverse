import {pie} from '../extras/pie.mjs'
// The match, drawn. The bodies, the city, the light and the sparks are the game's own (fight/, city/, and the live show's
// way of putting any number of people in one picture). What is new here is one lens for two and beams and wells beside them.
//
// Rule: the law runs 120 times a second and takes the hands' presses on its very next step. The picture is drawn at the speed
//       of the screen, between the last two steps. If pictures come late, the picture gets lighter. The law never does.
import {STEP} from '../fight/arena.mjs'
import {makeKey} from '../fight/key.mjs'
import {AIR,C,laws} from '../fight/clash.mjs'
import {CELL,X,Y,Z} from '../fight/city.mjs'
import {worlds} from '../fight/voyage.mjs'
import {makeView,turnq} from '../fight/view.mjs'
import {makePerson,mood} from '../fight/person.mjs'
import {BONE} from '../fight/flesh/rig.mjs'
import {ready} from '../fight/ready.mjs'
import {makeTown} from '../fight/town.mjs'
import {DRAW} from '../fight/clashes.mjs'
import {clearing,crowd,wider,hole,swift,WALL,WIDE} from '../fight/clearing.mjs'
import {drawBlade,drawFriends,drawBeam,drawDraw,drawSeam,drawCharge} from '../fight/stage.mjs'
import {makeJoin} from '../city/join/join.mjs'
import {harbour} from './harbour.mjs'
import {makeBodies} from './bodies.mjs'
import {makeGlow} from './glow.mjs'
import {add,sub,dot,len,lerp,unit,cross} from './maths.mjs'
import {makeEye,YAW} from './eye.mjs'
import {makeReach} from './reach.mjs'
import {makeMatch} from './match.mjs'
import {hues,slotOf,wearOf,coatOf,chipsOf} from './coats.mjs'
const {PI,min,max,floor,sin,cos,exp,hypot,tan,atan,sqrt,ceil}=Math,AFAR=32
const spin=h=>[((h*73)%17)/17-.5,((h*37)%13)/13-.5,((h*91)%19)/19-.5]
export const TALL=.052,MOST=1.55,LEAD=1.22 // whoever plays is drawn a little larger still
export const PLAN=18 // which harbour: how many pieces of work its builders have done (two/growth.mjs)
export const newCity=()=>harbour({step:PLAN})

export async function makeScene(canvas,{turn=()=>new Promise(f=>setTimeout(f)),clock=()=>performance.now(),smooth=true,say=()=>{},city=newCity(),near,rainToggle=false}={}){
  const began=clock(),mark={},note=k=>{mark[k]=Math.round(clock()-began);say(k,mark[k])}
  let lost=false,broken=null;canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true})
  const town=makeTown(worlds[0],{phone:false,calm:false});await turn();note('town')
  const view=await ready(makeView(canvas,{phone:false,sliced:true,dials:{slip:.12}}),turn);note('view')
  view.dawn(city,0)
  let join=null
  if(smooth){join=makeJoin(view.gl,{phone:false,calm:false,grids:[city],look:view.look});const {cube,begin}=view;view.smooth=join;view.begin=()=>{join.begin();begin()}
    view.cube=(x,y,z,s,a,b,c,d,id,heat,hash,flag)=>{if(!join.lump(x,y,z,s,a,b,c,d,id,heat,hash,flag))cube(x,y,z,s,a,b,c,d,id,heat,hash,flag)}
    join.ready(city,0,60000).then(v=>note(v?'smooth':'blocks'))}
  for(let i=0;view.work(city,40)&&i<400;i++)await turn();note('walls')
  const folk=makeBodies(view.gl,turn).then(b=>{view.flesh=b;note('bodies');return b});folk.catch(e=>{broken=e})
  const tint=i=>hues[i>=0?slotOf(i):3],glow=makeGlow({tint,near:3.6,lamp:.45}),eye=makeEye()
  let crisp=(()=>{try{return sessionStorage.getItem('chimera_crisp')!=='0'}catch{return true}})()
  const rainMQ=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null
  let calmRain=Boolean(rainMQ?.matches)
  let rainWant=rainToggle&&!calmRain&&(()=>{try{return sessionStorage.getItem('chimera_settle_rain')==='1'}catch{return false}})()
  let rainNow=rainWant?48:0
  const rainListeners=[]
  rainMQ?.addEventListener?.('change',e=>{calmRain=Boolean(e.matches);if(calmRain)rainNow=0;for(const fn of rainListeners)fn()})
  let m=null,key=null,people=[],prev=[],acc=0,time=0,air=0,cut=true,roomy=0,opened=[0,0],pictures=0,was=null,wells=[],seats=[0,1],ears=null,oldEye=null,solo=-1
  let reach=makeReach();const sizes=[],rows=[],cost={law:0,draw:0,worst:0,frame:16.7},felt=glow.felt

  // ---- the bodies. To make one, its hair has to come to rest once, and that takes longer than a picture may. So all of them
  // are made while the city is built, and every match borrows them.
  const pool=[],body=(i,full)=>{if(!pool[i]){const p=pool[i]=makePerson(wearOf(i).figure,full,{calm:false,grip:true});p.coat=coatOf(i);p.paint=chipsOf(i)}return pool[i]}
  {const s=makeMatch({level:'hard',city}).s,a=s.f[0].armour,whole=a.cells.slice(),full={...a,cells:whole,get:(x,y,z)=>whole[x+a.X*(z+a.Z*y)]??0};for(const f of s.f){const p=body(f.i,full);p.follow(s,f.i,null,s.f[f.target]);p.draw(null,f,f.x,{dt:1/60,time:0,...mood(f),foe:null});p.cut();await turn()}note('people')}
  // ---- a match begins: these people, this fight
  function open(match){
    m=match;reach=makeReach();const s=m.s,f=s.f[0].armour,whole=f.cells.slice(),full={...f,cells:whole,get:(x,y,z)=>whole[x+f.X*(z+f.Z*y)]??0}
    people=s.f.map((_,i)=>body(i,full))
    prev=s.f.map(f=>[...f.x]);key=makeKey({world:worlds[0].key,calm:false});glow.by(key);glow.clear();cut=true;was=null;roomy=0;acc=0;wells=[];eye.cut();if(s.dirty.size)view.mark(s.grid,s.dirty)
    s.f.forEach((f,i)=>{people[i].cut();people[i].follow(s,i,null,s.f[f.target])})
  }
  const solo_=p=>{solo=p} // only one person plays: the lens is theirs
  // ---- more light: beams and wells
  const any=k=>{const a=Math.random()*2*PI,b=Math.random()*2-1,c=sqrt(1-b*b);return [c*cos(a)*k,b*k,c*sin(a)*k]}
  function bright(e){
    const hue=tint(e.by),at=e.at;if(!at)return
    if(e.type==='beam'){glow.flash(at,700,hue.map(v=>v*2),.4);felt.kick=max(felt.kick,.3);for(let i=0;i<30;i++)glow.spark(at,any(40*Math.random()),.4,.06,hue.map(v=>v*3))}
    else if(e.type==='burn'||e.type==='mirror'){glow.flash(at,900,hue.map(v=>v*2),.35);felt.kick=max(felt.kick,.5);felt.shake=max(felt.shake,.7);for(let i=0;i<60;i++)glow.spark(at,any(30+80*Math.random()),.3+.6*Math.random(),.06,hue.map(v=>v*(2+3*Math.random())))}
    else if(e.type==='dive'){const k=min(1.6,sqrt((e.energy??0)/1.2e7)),q=[.62,.56,.5];glow.flash([at[0],at[1]+3,at[2]],700*k,[2.4,1.7,1.1],.9);felt.kick=1;felt.shake=1
      for(let i=0;i<30;i++){const a=i/30*2*PI,u=(34+30*Math.random())*k;glow.puff(at,[cos(a)*u,3+5*Math.random(),sin(a)*u],2.2,15*k,1.5+.9*Math.random(),q.map(v=>v*(.55+.3*Math.random())),.38)}
      for(let i=0;i<100;i++){const a=Math.random()*2*PI,u=25+85*Math.random()*k;glow.spark(at,[cos(a)*u,14+60*Math.random(),sin(a)*u],.7+1.1*Math.random(),.08,i%3?q.map(v=>v*1.4):[3,1.7,.8],.7,26)}}
    else if(e.type==='well')glow.flash(at,300,[1.6,.8,2.6],.5)
    else if(e.type==='collapse'){glow.flash(at,1400,[2,1.4,2.8],.5);felt.kick=max(felt.kick,.8);felt.shake=1;for(let i=0;i<90;i++)glow.spark(at,any(60+130*Math.random()),.4+.7*Math.random(),.08,[2.4,1.5,3.4]);for(let i=0;i<8;i++)glow.puff(at,any(30),3,14,1.6,[.7,.62,.82],.3)}
    else if(e.type==='out'){const x=m.s.f[e.to]?.x??at,c=tint(e.to);glow.flash(x,700,c.map(v=>v*1.6),.4);felt.shake=max(felt.shake,.8);for(let i=0;i<70;i++)glow.spark(x,any(20+60*Math.random()),.5+.7*Math.random(),.07,c.map(v=>v*(2+2*Math.random())),1.2,14)}
    else if(e.type==='win')glow.flash(at,700,[2.2,1.8,1.3],.6)
  }
  // ---- the law
  function law(hands,yaw){
    const s=m.s;for(const f of s.f)prev[f.i]=f.x
    m.step(hands,yaw)
    for(const f of s.f){const i=f.i,foe=s.f[f.target]??s.f[(i+1)%s.f.length];if(f.jumped===s.tick){prev[i]=f.x;people[i].cut()}if(i<2)reach(m,i,people[i]);people[i].follow(s,i,null,foe)}
    key.step(s,solo>=0?solo:0);view.feed(s.grid,s.events,air)
    for(const e of s.events){glow.show(e,s);bright(e);ears?.play(e,ear(),s.pace,e.by===0?0:e.by===1&&m.duel?1:e.by>1?1:-1)}
    if(s.dirty.size)view.mark(s.grid,s.dirty)
  }
  const ear=()=>{const x=oldEye??[0,40,-120];return {x,v:[0,0,0],right:[cos(YAW),0,sin(YAW)]}}
  // ---- the picture
  const lamps=[],rings=[],dim=new Map
  const pen={ease:(k,v)=>{const w=dim.get(k)??v,n=v>w?v:w+(v-w)*.12;dim.set(k,n);return n},glow:(a,b,w,kind,...c)=>view.glow(a,b,w,kind,...c),cube:(...v)=>view.cube(...v),shell:(...v)=>view.shell(...v),lamp:(p,power,color)=>lamps.push({at:p,power:min(power,500),color}),ring:(p,r,a)=>rings.push({at:p,r,a}),bend(){}}
  function loose(lag,small){
    const {a}=m,s=a.s,L=s.loose,back=(lag-1)*STEP*s.pace,slot=i=>i>=0?slotOf(i):3
    for(let n=0;n<L.n;n++){const j=n*3,vx=L.v[j],vy=L.v[j+1],vz=L.v[j+2],mode=L.mode[n],h=L.home[n],sp=hypot(vx,vy,vz),x=L.x[j]+vx*back,y=L.x[j+1]+vy*back,z=L.x[j+2]+vz*back,near=small(x,y,z)*(mode>1?1:swift(sp));if(near<=.02)continue // a piece somebody threw stays as large as it is: you have to see it come
      const t=(mode===1?L.age[n]*4*exp(-L.age[n]*2.4):L.age[n]*(2+h%5))*min(1,sp/13),q=turnq(unit(spin(h)),t);view.cube(x,y,z,1.97*near,q[0],q[1],q[2],q[3],L.id[n],mode===1?14:mode>1?46:max(0,34-L.age[n]*110),h>>3,mode===1?1:mode>1?slot(mode===99?L.by[n]:mode-2):3)}
    for(const q of s.slabs){if(view.smooth?.slab(s.grid,q,back,[0,0,0]))continue;const angle=q.angle+q.spin*back,t=turnq(q.axis,angle),c=cos(angle),d=sin(angle),p=add(q.at,q.v,back);for(const b of q.blocks){const o=b.o,out=o[0]*q.way[0]+o[2]*q.way[2],sd=o[0]*q.axis[0]+o[2]*q.axis[2],flat=out*c+o[1]*d,x=p[0]+q.way[0]*flat+q.axis[0]*sd,y=p[1]+o[1]*c-out*d,z=p[2]+q.way[2]*flat+q.axis[2]*sd;view.cube(x,y,z,2*small(x,y,z),t[0],t[1],t[2],t[3],b.id,0,b.home>>3,3,true)}}
    for(const q of s.shocks){const R=AIR*(s.time-q.born),k=exp(-(s.time-q.born)*5.5)*min(1,q.energy/7e5);if(k>.04)view.shell(q.at,max(.5,R),[1,1.05,1.2],k*.6);if(q.at[1]<70&&q.energy>1e5&&R<200)rings.push({at:q.at,r:R,a:min(1.2,q.energy/9e5)*exp(-R/70)})}
    for(const f of s.f)for(const c of f.chips){if(people[f.i].holds?.(c))continue;const q=turnq(unit(spin(c.cell.x*7+c.cell.y*13+c.cell.z*3+1)),c.still?0:c.age*9);view.cube(...c.x,.23,...q,people[f.i].paint[c.id===5?1:0],max(0,50-c.age*70),90,slotOf(f.i))}
  }
  // Two people share one lens, so it is often far away. Whoever is far off is drawn larger than they are: never smaller than
  // TALL of the picture's height, as long as that takes no more than MOST times their size. The law knows nothing of it.
  const larger=(q,k,row)=>{const b=q.bones;for(let i=0;i<b.length;i+=BONE){row[i]=b[i]*k;row[i+1]=b[i+1]*k;row[i+2]=b[i+2]*k;row[i+3]=b[i+3]*k;row[i+4]=b[i+4];row[i+5]=b[i+5];row[i+6]=b[i+6];row[i+7]=b[i+7]}const o=Object.create(q);Object.defineProperty(o,'bones',{value:row});return o}
  const sizeOf=(x,q,more=1)=>max(1,min(MOST*more,TALL*more*max(1,dot(sub(x,q.eye),q.f))*q.ty)),JET=12.5 // metres: three times as long as somebody is tall, and no light behind anybody is longer
  function person(i,f,x,dt,eye,lead,lens){
    const K=sizes[i]=f.onFoot?1:sizeOf(x,lens,lead?LEAD:1),row=rows[i]??=new Float32Array(people[i].bones.length),big=v=>[0,1,2].map(n=>x[n]+(v[n]-x[n])*K),pen_={flesh:{put:q=>view.flesh?.put(K>1.001?larger(q,K,row):q)}}
    const hue=tint(i),sp=len(f.v),far=len(sub(x,eye)),p=people[i],guard=f.guard>=0,near=lead?.85:far<60?.75:.5
    if(f.pie&&!f.out){pie(view,x,eye,K,time);return}
    p.draw(pen_,f,x,{dt,time,...mood(f),foe:null});if(f.out)return;const held=big(p.hand),tip=big(p.tip)
    view.glow(x,x,max(2.4,far*.012),0,hue[0]*.10,hue[1]*.10,hue[2]*.10)
    if(sp>70){const d=f.v.map(v=>-v/sp),l=min(JET,sp*.03),sd=cross([0,1,0],f.face);for(const s of [-.26,.26]){const q=add(add(x,sd,s),d,1);for(let n=0;n<4;n++){const k=1-n/4;view.glow(add(q,d,l*n/4),add(q,d,l*(n+1)/4),.10*k+.02,4,...hue.map(c=>c*1.7*near*k*k))}view.glow(q,add(q,d,l*.3),.4,0,...hue.map(c=>c*.45*near))}}
    if(f.trail.length>3){const T=f.trail,n=T.length,jump=far>110?3:1;for(let k=jump;k<n;k+=jump){const a=T[k-jump],q=k+jump>=n?[...x,a[3]]:T[k],u=k/n,b=u*u*min(1,a[3]/170)*near*max(0,1-len(sub(x,a))/(JET*K));if(b<.02)continue;view.glow(a,q,.10+.42*u,0,hue[0]*b,hue[1]*b,hue[2]*b);if(u>.5)view.glow(a,q,.045,4,2*b,2*b,2*b)}}
    const goal=f.act?(f.act.live?1:.45):guard?.6:0;p.hot=(p.hot??0)+(goal-(p.hot??0))*(1-exp(-dt*16));const hot=p.hot*near
    drawBlade(pen,held,tip,{hue,eye,size:K,hot,on:p.steel??1})
    for(const l of p.smear())view.glow(add(x,l.a,K),add(x,l.b,K),l.wide*K,l.sort,...hue.map(c=>c*(l.sort===4?1.15:.5)*l.k*hot))
    if(guard){const fresh=max(0,1-f.guard/.1),c=hue.map(v=>v*(.35+1.2*fresh));view.glow(x,x,(2.3+.5*fresh)*K,3,...c);view.shell(x,2*K,hue,.5+1.0*fresh)}
    if(sp>AIR){const d=f.v.map(v=>v/sp);view.shell(add(x,d,2),46,[.8,.95,1.2],.10,laws.cone(sp),d)}
  }
  // Somebody who waits to be picked up is a slow light on the ground, in their own colour, that fills as a friend stays near.
  function waiting(i,x){const hue=tint(i),k=m.lift(i),b=.5+.5*sin(time*4),n=18,g=.55+.35*b;view.glow(x,x,3.2,0,...hue.map(c=>c*.16*(1+b)));for(let q=0;q<n;q++){const a=q/n*2*PI-PI/2,z=(q+.7)/n*2*PI-PI/2,on=q/n<k,R=3.4,c=on?2.6:.5*g;view.glow(add(x,[cos(a)*R,.3,sin(a)*R]),add(x,[cos(z)*R,.3,sin(z)*R]),on?.2:.09,4,...hue.map(v=>v*c))}for(let q=0;q<4;q++){const u=(time*.5+q/4)%1;view.glow(add(x,[0,1+u*9,0]),add(x,[0,1.8+u*9,0]),.10*(1-u)+.03,4,...hue.map(v=>v*1.6*(1-u)))}}
  const solid=p=>p[1]<0||!!city.get(floor(p[0]/CELL+X/2),floor(p[1]/CELL),floor(p[2]/CELL+Z/2)),wall=p=>p[1]>=0&&solid(p)
  function shown(i,lag){return lerp(prev[i],m.s.f[i].x,lag)}
  function picture(dt,lag){
    const {a}=m,s=a.s,base=worlds[0].top,gl=view.gl.canvas,aspect=max(.4,gl.clientWidth/max(1,gl.clientHeight)),pos=i=>shown(i,lag),lead=solo>=0?[solo]:[0,1]
    view.begin();lamps.length=rings.length=0;glow.age(dt)
    const must=lead.map(pos),nice=s.f.filter(f=>!lead.includes(f.i)&&!f.out).map(f=>pos(f.i)),q=eye.look(must,nice,dt,{aspect,solid:wall,kick:felt.kick*.5,near})
    let {f,r}=q;const at=q.eye,jolt=felt.shake;if(jolt>.004){const n=k=>sin(time*(61+k*17)+k*2)*sin(time*(37+k*11)+k);f=unit(add(add(f,r,n(1)*jolt*.007),[0,1,0],n(2)*jolt*.007));r=unit(sub(r,f.map(v=>v*dot(r,f))))}
    const world=add(base,at);if(view.flesh)view.flesh.eye=at
    lamps.push(...key.lamps(lead.map(i=>({x:pos(i),face:s.f[i].face,coat:tint(i)})),at,view.light?.color))
    const small=clearing(at,must);loose(lag,small)
    for(const g of s.f)if(g.within<0){const x=pos(g.i);person(g.i,g,x,dt,at,g.i<2,q);if(g.out&&g.i<2&&!m.duel&&s.phase==='fight')waiting(g.i,x)}
    const body=i=>{const g=s.f[i];return !g||g.within>=0||g.out?null:pos(i)}
    for(const b of s.beams)drawBeam(pen,b,{tint,calm:false,time})
    for(const g of s.f)if(g.draw)drawDraw(pen,{at:pos(g.i),face:g.face,age:g.draw.age,whole:DRAW,hue:tint(g.i),calm:false,time})
    for(const w of a.look())drawSeam(pen,w,{tint,calm:false,time})
    const c=a.feel();if(c)drawCharge(pen,c,{at:body,door:i=>s.f[i]?.door??0,tint,calm:false,time,eye:at})
    const t=a.together();if(t)drawFriends(pen,t,{at:body,tint,calm:false,time})
    town.build(!pictures)
    const out={cube:(x,y,z,s_,a_,b_,c_,d_,id,heat,hash,flag)=>view.cube(x,y,z,s_,a_,b_,c_,d_,id,heat,hash,flag|AFAR),glow:(...o)=>view.glow(...o)};if(view.smooth)out.far=(k,turned)=>view.smooth.far(k,[0,0,0],turned)
    town.sky.draw(out,{eye:at,f,wide:atan(tan(q.fov/2)*hypot(1,aspect)),time,grid:s.grid,bodies:[],life:false})
    view.crown(world,base,time);glow.draw(view,lamps,at);for(const v of glow.waves)rings.push({at:v.at,r:4+v.age*26,a:v.k*1.3*exp(-v.age*1.1)})
    wells=s.wells.map(w=>{const t=s.time-w.born,g=min(1,t*3)*min(1,(w.life-t)*7);return {at:w.at,size:max(.1,4.6*g),full:max(.1,4.6*g),a:1.4*g,g}});for(const w of wells)view.glow(w.at,w.at,20*w.g,0,.08*w.g,.04*w.g,.16*w.g)
    const through=(k,p)=>{const v=sub(p,at),l=len(v),n=ceil(l/1.1);let shut=0;for(let j=0;j<n&&!shut;j++){const t=j/n;if(l*(1-t)<WALL)break;if(solid(add(at,v,t)))shut=1}return opened[k]+=(shut-opened[k])*(1-exp(-dt*(shut?11:4)))}
    const share=crowd(at,{f,r,tx:q.tx,ty:q.ty},must,solid),k=wider(share);roomy+=(k-roomy)*(1-exp(-dt*(k>roomy?14:2.5)))
    view.work(s.grid,6)
    view.draw({eye:world,f,r,roll:0,fov:q.fov,see:lead.map((i,k)=>{const p=must[k];return {at:add(p,[0,.4,0]),r:max(through(k,p)*max(4.4,.06*len(sub(p,at))),roomy*WIDE),color:tint(i).map(v=>v*.5)}}),tints:hues,time,city:0,grid:s.grid,base,lamps,waves:rings,wells:wells.map(w=>({...w,size:hole(w.size,dot(sub(w.at,at),f),q.ty)})),dust:a.might().frame.bodies.map(b=>b.dust).filter(d=>d.thick>0),go:[0,0,1],beta:0,blur:0,crisp,rain:rainToggle&&!calmRain?(rainNow+=((rainWant?48:0)-rainNow)*(1-exp(-max(0,dt)*2.5))):0,kick:felt.kick*.5,cut,calm:false,air,dim:key.dim,folk:s.f.filter(g=>g.within<0).map(g=>pos(g.i))})
    cut=false;was=oldEye;oldEye=at;pictures++;last={eye:at,f,r,tx:q.tx,ty:q.ty,u:cross(r,f),dist:q.dist}
  }
  let last=null
  // Where on the glass a place of the world is, 0 to 1 from the left and from the top.
  function glass(p,out=[0,0,0]){if(!last)return null;const d=sub(p,last.eye),z=dot(d,last.f);out[2]=z;const k=1/max(.5,z);out[0]=.5+.5*dot(d,last.r)*k/last.tx;out[1]=.5-.5*dot(d,last.u)*k/last.ty;return out}
  // ---- one picture. ms: how long since the last one
  function draw(ms,hands,{still=false}={}){
    if(broken)throw broken
    if(lost)throw new Error('the graphics card let go of the picture')
    if(!m)return false
    const dt=min(.05,ms/1000),t0=clock();time+=dt;air=time;let steps=0
    if(!still){acc=min(acc+dt,STEP*7);while(acc>=STEP){acc-=STEP;law(hands,YAW);steps++;if(clock()-t0>14)acc=min(acc,STEP)}}
    const t1=clock();picture(dt,min(1,acc/STEP));const t2=clock()
    if(pictures===1)note('first');cost.law+=(t1-t0-cost.law)*.05;cost.draw+=(t2-t1-cost.draw)*.05;cost.worst=max(cost.worst*.995,t2-t0);cost.frame+=(ms-cost.frame)*.05;return true
  }
  // The law alone, with no picture: what a test uses to play whole rounds where drawing is slow.
  function skip(seconds,hands){for(let n=Math.round(seconds/STEP);n>0;n--)law(hands,YAW);time+=seconds;glow.age(seconds);cut=true;eye.cut()}
  let level=0;const levels=[1,.85,.7,.58,.45],ease=n=>{level=max(0,min(4,n));view.setScale(levels[level]);join?.quality(level>1?0:level?1:2);view.flesh?.ease(level>1)}
  return {canvas,open,draw,skip,glass,shown:i=>shown(i,min(1,acc/STEP)),size:i=>sizes[i]??1,solo:solo_,ease,get level(){return level},get people(){return !!view.flesh},get smooth(){return !join||join.off||!join.busy(city)},get lost(){return lost},mark,cost,view,get join(){return join},get crisp(){return crisp},setCrisp(v){crisp=Boolean(v);try{sessionStorage.setItem('chimera_crisp',crisp?'1':'0')}catch{}},get rain(){return rainToggle&&!calmRain&&rainWant?48:0},get rainCalm(){return calmRain},onRainChange(fn){rainListeners.push(fn)},setRain(v){if(!rainToggle||calmRain){rainNow=0;return}rainWant=Boolean(v);try{sessionStorage.setItem('chimera_settle_rain',rainWant?'1':'0')}catch{}},folk,city,hear(e){ears=e},get time(){return time},get last(){return last},
    end(){join?.end();view.gl.getExtension('WEBGL_lose_context')?.loseContext()}}
}
