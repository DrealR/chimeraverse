// Between the game and the dragon: what it can know of the world, who is near, how it feels, and what the picture and the air get back.
// The body moves by dragon.law.mjs, its life by the rule all creatures share (creatures/live.mjs). Nothing here changes the fight.
import * as L from './dragon.law.mjs'
import * as B from './bones.mjs'
import {makePose} from './pose.mjs'
import {present as show,hide} from './draw.mjs'
const {floor,min,max,abs,sin,cos,PI,hypot,exp,sqrt}=Math,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,CELL=2,SEA=.35
// ---- the world: roofs and walls come from the game's own blocks. A column is looked at once and again now and then, so a wall that falls is noticed.
export function makeWorld(){
  let g=null,sea=null,X=0,Y=0,Z=0,tops=null,when=null,now=1
  const w={sea:SEA,warm:[],
    meet(grid,water){sea=water;if(grid===g)return w;g=grid;X=g.X;Y=g.Y;Z=g.Z;tops=new Float32Array(X*Z);when=new Uint16Array(X*Z);now=1;return w},
    tick(){if(++now>65000){now=1;when.fill(0)}},
    solid(x,y,z){return y<0&&!wet(x,z)||y>=0&&!!g.get(floor(x/CELL+X/2),floor(y/CELL),floor(z/CELL+Z/2))},
    top(x,z){const i=floor(x/CELL+X/2),j=floor(z/CELL+Z/2);if(i<0||j<0||i>=X||j>=Z)return wet(x,z)?SEA:0;const k=j*X+i;if(when[k]&&now-when[k]<90)return tops[k];when[k]=now;let y=Y-1;while(y>=0&&!g.get(i,y,j))y--;return tops[k]=y>=0?(y+1)*CELL:wet(x,z)?SEA:0},
    within(x,z){return abs(x)<X*CELL/2-3&&abs(z)<Z*CELL/2-3},
    folk:[],taken(x,z){for(const p of w.folk){const a=p[0]-x,b=p[2]-z;if(a*a+b*b<81)return true}return false},
    // loose blocks and crates that lie where it would stand (they are not part of the town's grid)
    loose:null,cluttered(x,z){const l=w.loose;if(!l)return false;const y=w.top(x,z);for(let n=0;n<l.n;n++){const a=l.x[n*3]-x,b=l.x[n*3+2]-z;if(a*a+b*b<30&&l.x[n*3+1]<y+7)return true}return false},
    hides(a,x,z,f){const dx=x-a[0],dz=z-a[2],l=hypot(dx,dz);let v=0;if(f){const r=(dz*f[0]-dx*f[2])/l/(hypot(f[0],f[2])||1);if(r<-.03&&r>-.62)v+=1.4} // the card with Chimera's words stands left of the middle when you begin
      for(const p of w.folk){const ex=p[0]-a[0],ez=p[2]-a[2],m=hypot(ex,ez);if(m<2||m>l)continue;const c=(ex*dx+ez*dz)/l/m;if(c>.985)v+=.5}return v}}
  const wet=(x,z)=>!!sea?.open?.(x,z);return w}
// ---- how it feels. The shared rule keeps tiredness, trust and wishes. The body keeps the light, so that it is counted in one place only.
export function makeMind(rule,id){
  let c=rule?.born?.('dragon',id)??null;if(c)c={...c,trust:{you:.5}} // this one lives by the start and half knows whoever begins there (README.md)
  let owed=0;const none=Object.freeze({yes:false,why:'The dragon looks at you.'})
  return {get c(){return c},
    tick(d,dt,around){if(!c)return;const lying=d.lying();c=rule.live({...c,light:d.light,spilled:lying},around,dt);const back=c.light-d.light
      if(back>0){owed+=back;const n=floor(owed*L.UNIT+1e-9)/L.UNIT;if(n>0){owed-=n;L.give(d,L.pick(d,n))}} // asleep, what it lost comes home to it, slowly
      d.wish=c.wish;d.tired_=c.asleep;if(c.asleep&&!d.asleep)d.asleep=true},
    did(who,what){if(c)c=rule.did(c,who,what)},asks(who,what){return c?rule.asks(c,who,what):none}}}
const SUNNY=8,BALL=[[B.CHEST,0,.1,.2,1.45],[B.RIB,0,0,0,1.5],[B.PELVIS,0,0,-.2,1.25],[7,0,0,0,.62],[3,0,0,0,.42],[B.HEAD,0,0,.6,.62]]
export function makeDragon({rule=null,seed=2,calm=false}={}){
  const world=makeWorld(),mind=makeMind(rule,'dragon-'+seed),pose=makePose();let d=null,grid=null,beat=1,think=0,turn=0,warmAt=0,trail=0,last='',cry=0,coming=false
  const sun=new Float32Array(B.ROWS).fill(1),up=new Float32Array(6),balls=new Float32Array(40),spot=new Float32Array(3),gaze=new Float32Array(3),who={at:new Float64Array(3),face:new Float64Array(3),speed:0},P=new Float64Array(3),V=new Float64Array(3)
  const out={at:null,rows:pose.rows,sun,sails:pose.sails,up,fill:0,flutter:0,open:1,gaze,lights:12,balls,spot,breath:0,throat:0,time:0,grounded:false,sunny:1}
  // warm air: over two sunlit places of the town, and for a while wherever it has flown itself. That is its job: gliders find it.
  const own=Array.from({length:10},()=>[0,0,13,0]);world.warm=[[8,-6,44,3.2],[34,-46,22,2.4],...own]
  const lit=(x,y,z,s)=>{if(s[1]<=.01)return 0;for(let k=1.2;k<150;k+=1.7){const h=y+s[1]*k;if(h>world.high)return 1;if(world.solid(x+s[0]*k,h,z+s[2]*k))return 0}return 1}
  world.high=160
  function wash(o){ // the air it throws down: dust and spray run out from under it, and the landing is felt
    const x=d.x,g=max(world.sea,world.top(x[0],x[2])),h=x[1]-g,wet=g<=world.sea+.01,push=d.effort*max(0,sin(d.phase))*cl(1.25-h/26);if(push>.12&&h<26&&d.act!=='stand'&&d.act!=='sleep'){cry+=push*o.dt*(calm?9:26);const v=sqrt(L.W/(2*L.AIR*L.DISC))*1.5*push+3
      while(cry>1){cry--;turn=(turn+2.399963)%(2*PI);const r=3+7*abs(sin(turn*7.3)),a=cos(turn),b=sin(turn);P[0]=x[0]+a*r;P[1]=g+.35;P[2]=x[2]+b*r;V[0]=a*v*1.6;V[1]=.7+wet*.8;V[2]=b*v*1.6;if(wet){o.puff?.([P[0],P[1],P[2]],[V[0],V[1],V[2]],.7,3.2,.9,[.80,.88,.92],.10);if(abs(sin(turn*31))>.55)o.spark?.([P[0],P[1],P[2]],[V[0]*1.2,3.5+3*push,V[2]*1.2],.8,.07,[.75,.88,.95],.7,24)}else o.puff?.([P[0],P[1],P[2]],[V[0],V[1],V[2]],.6,2.8,1.25,[.60,.50,.40],.13)}
      if(wet&&push>.5&&d.age-warmAt>.55){warmAt=d.age;o.wave?.([x[0],world.sea,x[2]],.22*push)}}
    if(last!==d.act){if(d.act==='stand'&&last==='come')for(let i=0;i<4;i++){const f=d.feet[i].at;for(let k=0;k<5;k++){const a=k*1.2566+i;o.puff?.([f[0]+cos(a)*.7,f[1]+.2,f[2]+sin(a)*.7],[cos(a)*4.5,.8,sin(a)*4.5],.45,2.6,1.1,[.60,.50,.40],.16)}}if(d.act==='stand'&&last==='come'||d.act==='leap'&&last==='crouch')o.shake?.(cl(1-o.near/45)*.5);last=d.act}}
  const me={get body(){return d},get out(){return !!d&&!coming},mind,pose,world,
    frame(o){
      if(!o.grid||!o.you){hide();return me}
      world.meet(o.grid,o.sea);world.folk=o.folk??world.folk;world.loose=o.loose??null;if(o.grid!==grid){grid=o.grid;world.high=0;for(let y=o.grid.Y-1;y>=0&&!world.high;y--)for(let k=0,n=o.grid.X*o.grid.Z,b=y*n;k<n;k++)if(o.grid.cells[b+k]){world.high=(y+1)*CELL;break}if(!d){d=L.born({seed,world,center:[4,-4],ring:92});d.calm=calm?1:0;d.stay=true;coming=true}}
      const dt=min(.1,o.dt>0?o.dt:0);world.tick();for(let i=0;i<3;i++){who.at[i]=o.you.at[i];who.face[i]=o.you.face[i]}who.speed=o.you.v?hypot(o.you.v[0],o.you.v[1],o.you.v[2]):0
      if(coming){if(dt&&L.arrive(d,who)){coming=false;d.stay=false}else{hide();return me}} // the first time it comes out of the sky you are looking at
      if(dt){L.step(d,who,dt);think+=dt;if(think>1){mind.tick(d,think,{calm:cl(1-(o.loud??0)),night:0});think=0}
        if(d.act==='circle'&&(trail+=dt)>1.6){trail=0;const w=own[beat++%own.length];w[0]=d.x[0];w[1]=d.x[2];w[3]=2.2}for(const w of own)w[3]*=1-dt/26
        o.near=hypot(d.x[0]-who.at[0],d.x[1]-who.at[1],d.x[2]-who.at[2]);wash(o)}
      pose.step(d,dt||1e-4)
      const s=o.sun;if(s)for(let k=0;k<SUNNY;k++){const r=(turnRow=(turnRow+37)%B.ROWS),a=lit(d.x[0]+pose.X[r*3],d.x[1]+pose.X[r*3+1],d.x[2]+pose.X[r*3+2],s);sun[r]+=(a-sun[r])*.6}
      const f=(r,x,y,z,to,i)=>{const R=pose.R,q=r*9,p=r*3;to[i]=pose.X[p]+R[q]*x+R[q+1]*y+R[q+2]*z;to[i+1]=pose.X[p+1]+R[q+3]*x+R[q+4]*y+R[q+5]*z;to[i+2]=pose.X[p+2]+R[q+6]*x+R[q+7]*y+R[q+8]*z}
      for(let k=0;k<BALL.length;k++){const b=BALL[k];f(b[0],b[1],b[2],b[3],balls,k*4);balls[k*4+3]=b[4]}
      for(let i=0;i<4;i++){const f=d.feet[i],q=(BALL.length+i)*4,l=d.act==='stand'||d.act==='sleep'||d.act==='crouch';balls[q]=f.at[0]-d.x[0]+sin(d.yaw)*.3;balls[q+1]=f.at[1]-d.x[1]+.42;balls[q+2]=f.at[2]-d.x[2]+cos(d.yaw)*.3;balls[q+3]=l?.95:0} // under each foot
      for(let k=0;k<2;k++){const q=(B.WINGS+k*B.WING+3)*9;up[k*3]=pose.R[q+1];up[k*3+1]=pose.R[q+4];up[k*3+2]=pose.R[q+7]}
      const g=world.top(d.x[0],d.x[2]),h=d.x[1]-g;out.grounded=g>world.sea+.5&&h<16;spot[0]=0;spot[1]=g-d.x[1]+.025;spot[2]=0;gaze[0]=pose.gaze[0];gaze[1]=pose.gaze[1];gaze[2]=pose.gaze[2]
      out.at=d.x;out.fill=pose.fill;out.flutter=pose.flutter;out.open=pose.open;out.lights=d.light;out.breath=pose.breath;out.throat=d.throat;out.time=d.age;out.sunny=sun[B.RIB];(o.present??show)(out)
      if(o.glow)for(let i=0;i<d.motes.length;i+=4){const n=d.motes[i+3];if(!n)continue;P[0]=d.motes[i];P[1]=d.motes[i+1]+.25*sin(o.time*1.7+i);P[2]=d.motes[i+2];o.glow(P,.35+.25*sqrt(n/20),n/20)}
      return me},hide}
  let turnRow=0;return me
}
