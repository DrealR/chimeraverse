// A sky fight through a city made of blocks. One clock, 120 steps a
// second. The same inputs always give the same fight. Nothing here draws.
//
// arena({seed,minds}) is a duel. arena({seed,fighters}) holds 2 to 40 bodies on
// any sides. Two default fighters fight the same fight through either door.
// arena({gentle:true}): friends cannot hurt each other. Off unless asked for.
// arena({whole:true}) adds what fighters can do with each other's light: beams that
// meet and hold. Without it every old fight stays the same, bit for bit.
// arena({drops:true}): sabers and hands are bodies that can leave a body, fall and be called back (drops.mjs), and the
// machines weigh their choices in a table anybody can read (choose.mjs, why(i)). Off unless asked for.
// arena({covers:true}): what somebody is dragged through stays on them for a while (covers.mjs). Off unless asked for.
// arena({things:true}): a bus, cars, lamps and signs stand in the town, and a hand can pick them up, and rubble too (things.mjs). Off unless asked for.
import {landing,LOOSE,mind as takedown} from './dive.mjs'
import {materialOf,strike,makeGrid} from './law.mjs'
import {age8,ends} from './blow.mjs'
import {laws,glass,body,velocity,energyOf,collide,C} from './clash.mjs'
import {read} from './stroke.mjs'
import {city,CELL,X,Y,Z,paints} from './city.mjs'
import {dice} from './build.mjs'
import {furnish,near as standsBy,lead,OVER,LIFTS} from './things.mjs'
import {clashes,DRAW} from './clashes.mjs'
import {ease,ending,mild,PACE,TELL,HOLD,LULL} from './ease.mjs'
import {charges} from './charge.mjs'
import {might} from './presence.fight.mjs'
import {friends as friendsOf,ACTS} from './friends.mjs'
import {drops as dropping,SLOWLY} from './drops.mjs'
import {chooser} from './choose.mjs'
import {makeCovers} from './covers.mjs'
export const STEP=1/120,ROOM=6000
export const powers=Object.freeze(['beam','well','hurl','step'])
export const price=Object.freeze({beam:14e6,well:11e6,hurl:7e6,step:5e6})
export const still=Object.freeze({move:[0,0,0],boost:false,stroke:null,guard:false,power:null})
const {hypot,floor,max,min,abs,sqrt,exp,sin,cos,round,PI}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const unit=a=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:[0,0,1]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const real=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)
export const CRUISE=58,BOOST=300,REACH=4.6,MASS=400,EDGE=210,ROOF=300,FULL=4e7,SHELL=[7,13,4],BITE=4.2e5,MIRROR=.8,SORE=70,EASE=11
// Whole fights: BRACE s on your feet after a blow; no plate meets more than FACE J of one blow, the rest throws you.
export const BRACE=.9,FACE=1.2e7
export const CROWD=40 // most bodies in one arena
// Between worlds there is no ground. The fight stays round MIDDLE, and past BOUND metres the same wind that turns you back at sea turns you back here.
export const MIDDLE=Object.freeze([0,70,0]),BOUND=14,NEARER=30 // m, and how fast a wider ring closes to it, m/s
// Rule: a hand carries GRIP newtons, tires after TIRE, and a sudden push above SNAP (N s) tears it open.
export const GRASP=5,ARM=2.4,GRIP=8e5,SNAP=2.4e4,STRETCH=4,TIRE=1.5
export const FLING=12e6,TOSS=180,CHUNK=40 // most joules and metres a second a throw adds, most blocks one hand tears out
const BODY=2.4 // two bodies this close are touching
const pane=m=>m.density*CELL*CELL*.02 // a city block is a thin box, two centimetres thick

export function wear(){ // armour: a small body of blocks, open where the joints are
  const [w,h,d]=SHELL,g=makeGrid(w,h,d,.19)
  for(let y=0;y<h;y++)for(let z=0;z<d;z++)for(let x=0;x<w;x++){
    const u=abs(x-3),leg=y<5,arm=u===3,head=y>10
    if(leg?(u===0||u>2||z===0||z===3):head?(u>1||z===3&&y===12):arm?(y<5||y>9||z===3):false)continue
    g.set(x,y,z,y===5||(!leg&&!head&&u===0&&z===3)?5:y===10&&arm?1:4)
  }
  return g
}
// Law of the hold: one push, felt by both bodies in opposite directions. A sudden push too large for the hand tears it.
// `gives`: the fingers slide instead, and hold with all they have. Only the length of the arm is the limit then (STRETCH).
export function joint(a,b,gap,dt,k=1,gives=false){
  const va=velocity(a),vb=velocity(b),rel=sub(vb,va),ma=hypot(a.mass,len(a.p)/C),mb=hypot(b.mass,len(b.p)/C),mu=ma*mb/(ma+mb),far=len(gap)
  if(!gives&&mu*len(rel)>SNAP*k)return {a:a.p,b:b.p,push:0,torn:true}
  const close=far>1e-9?-min(12,25/far):0;let J=gap.map((x,i)=>(x*close-rel[i])*mu);const l=len(J),most=GRIP*k*dt;if(l>most)J=J.map(x=>x*most/l)
  return {a:sub(a.p,J),b:add(b.p,J),push:min(l,most),torn:false}
}
// Law of the throw: the arm leans on the air as a fresh guard does. It spends at most `energy`. The bill is the arm's work
// or what the two real bodies gained, whichever is more, so flying fast never makes a throw cheap. The rest is heat.
export function toss(a,b,way,energy,top=TOSS){
  const lean=laws.brace(0),A={mass:a.mass*lean,p:a.p.map(x=>x*lean)},other=J=>energyOf({mass:b.mass,p:add(b.p,way,J)})-energyOf(b),arm=J=>energyOf({mass:A.mass,p:add(A.p,way,-J)})-energyOf(A)+other(J),gain=J=>energyOf({mass:a.mass,p:add(a.p,way,-J/lean)})-energyOf(a)+other(J),cost=J=>max(arm(J),gain(J))
  const mu=A.mass*b.mass/(A.mass+b.mass);let lo=0,hi=max(0,mu*(top-dot(sub(velocity(b),velocity(A)),way)))
  if(cost(hi)>energy){for(let i=0;i<48;i++){const m=(lo+hi)/2;if(cost(m)>energy)hi=m;else lo=m}}else lo=hi
  const paid=max(0,cost(lo));return {a:add(a.p,way,-lo/lean),b:add(b.p,way,lo),push:lo,paid,heat:max(0,paid-gain(lo))}
}
const word=(v,what)=>{if(Number.isSafeInteger(v))v=String(v);if(typeof v!=='string'||!v.trim()||v.length>24||v==='__proto__'||/[\u0000-\u001f<>]/.test(v))throw new RangeError(what+' must be a short plain word');return v.trim()}
// Who is here. Sides are free words: two armies, one against three, or everyone alone.
function seats(fighters,minds){
  if(fighters===undefined)return {sides:['Aster','Oro'],seats:[0,1].map(i=>({name:['Aster','Oro'][i],side:i,mind:minds[i],mass:MASS,x:[i?17:-17,70,0],face:[i?-1:1,0,0]}))}
  if(!Array.isArray(fighters)||fighters.length<2||fighters.length>CROWD)throw new RangeError('an arena holds 2 to '+CROWD+' fighters')
  const sides=[],words=[],crew=[],list=fighters.map((f,i)=>{
    if(!f||typeof f!=='object')throw new TypeError('a fighter is {name,side,mind,mass,x}')
    const name=f.name===undefined?'Chimera '+(i+1):word(f.name,'a name'),of=f.side===undefined?null:word(f.side,'a side'),mass=f.mass??MASS
    if(!Number.isFinite(mass)||mass<40||mass>4e4)throw new RangeError('a mass is 40 to 40000 kilograms')
    if(f.x!==undefined&&!(real(f.x)&&abs(f.x[0])<=200&&abs(f.x[2])<=200&&f.x[1]>=2&&f.x[1]<=180))throw new RangeError('a place is three numbers inside the city')
    let side=of===null?-1:words.indexOf(of);if(side<0){side=words.push(of)-1;sides.push(of??name);crew.push(0)}
    const note=f.note;if(note!==undefined&&!(Number.isFinite(note)&&note>=20&&note<=4000))throw new RangeError('a note is 20 to 4000 hertz')
    return {name,side,mind:typeof f.mind==='function'?f.mind:f.mind!==false,mass,note,x:f.x&&[...f.x],nth:crew[side]++}
  }),n=sides.length
  for(const [i,f] of list.entries())if(!f.x){ // sides ring the open water; a side stands in rows of four
    if(list.length===2)f.x=[i?17:-17,70,0]
    else{const a=PI+f.side/n*2*PI,m=crew[f.side],col=f.nth%4-(min(4,m)-1)/2,row=floor(f.nth/4)-(Math.ceil(m/4)-1)/2+(n>8?f.side%3-1:0),R=n>2?27:19;f.x=[cos(a)*R-sin(a)*col*7,70+row*10,sin(a)*R+cos(a)*col*7]}
  }
  for(const f of list){const d=[-f.x[0],0,-f.x[2]];f.face=list.length===2&&!d[2]?[d[0]<0?-1:1,0,0]:unit(d)}
  return {sides,seats:list}
}
export const NOTES=[146.83,110,183.54,220,293.66,165.19] // D, A, F sharp, A, D and E: any two of them can sit together
function clean(x,n=2,me=-1){
  if(!x||typeof x!=='object')return still
  const move=real(x.move)?x.move:[0,0,0],l=len(move);let stroke=null
  if(x.stroke)try{stroke=read(x.stroke)}catch{stroke=null}
  const w=real(x.throw)?len(x.throw):0
  return {move:l>1?move.map(v=>v/l):move,boost:x.boost===true,stroke,guard:x.guard===true,power:powers.includes(x.power)?x.power:null,
    target:Number.isInteger(x.target)&&x.target>=0&&x.target<n&&x.target!==me?x.target:null,grab:typeof x.grab==='boolean'?x.grab:null,throw:w>1e-6&&w<1e9?x.throw.map(v=>v/w):x.throw===true?true:null,
    lean:x.lean===false?false:Number.isFinite(x.lean)?max(0,min(2,x.lean)):null,tilt:real(x.tilt)&&len(x.tilt)>1e-6&&len(x.tilt)<1e9?unit(x.tilt):null,gather:x.gather===true,bear:x.bear===true,will:x.will===true,
    act:ACTS.includes(x.act)?x.act:null,mate:Number.isInteger(x.mate)&&x.mate>=0&&x.mate<n&&x.mate!==me?x.mate:null,
    call:x.call===true?true:Number.isInteger(x.call)&&x.call>=0&&x.call<n*3?x.call:null,let:x.let===true}
}
export function arena({seed=1,minds=[false,true],city:kind='four',fighters,grabs,dives=false,whole=false,might:strong=false,gentle=false,drops=false,covers=false,things=false,drive}={}){
  const who=seats(fighters,minds),N=who.seats.length,duel=N===2&&who.sides.length===2,handy=grabs??!duel
  const burst=whole?BITE*.5:BITE // J of plates one burst of light can take, so no single beam or falling star ends a third of a life
  const grid=typeof kind==='string'?city(seed,kind):kind,r=dice(seed^0x5bd1),stand=things&&kind!=='sky'?furnish(grid,seed):[],origin=grid.cells.slice(),look=glass(18),run=(n,...a)=>look.run(s.tick,n,...a)
  const plain={...grid,get:(x,y,z)=>grid.get(x,y,z)&7}
  const home=new Map(),seen=new Uint32Array(grid.cells.length);let epoch=0
  const L={n:0,x:new Float64Array(ROOM*3),v:new Float64Array(ROOM*3),id:new Uint8Array(ROOM),home:new Int32Array(ROOM),age:new Float32Array(ROOM),mode:new Uint8Array(ROOM),by:new Uint8Array(ROOM).fill(255)}
  const fighter=(c,i)=>({i,x:[...c.x],p:[0,0,0],v:[0,0,0],mass:c.mass,face:[...c.face],armour:wear(),chips:[],charge:8e6,guard:-1,guardWait:0,down:0,act:null,wait:0,wantGuard:false,shape:null,combo:0,sore:0,trail:[],
    name:c.name,side:c.side,home:[...c.x],target:N===2?1-i:-1,out:false,hold:null,heldBy:[],handWait:0,pause:0,flung:null,hurtBy:-1,bitten:false,ground:0,note:c.note??NOTES[i%NOTES.length]})
  const s={tick:0,time:0,pace:1,hold:0,phase:'fight',phaseAt:0,round:1,easy:0,flown:[],wins:who.sides.map(()=>0),grid,f:who.seats.map(fighter),loose:L,falling:[],slabs:[],cracks:[],shocks:[],beams:[],wells:[],events:[],dirty:new Set(stand.flatMap(t=>t.cells.map(c=>c.i))),things:stand,glass:look,total:{hit:0,spring:0,soak:0,clash:0,block:0,grab:0,fling:0,bump:0,out:0,paid:0,heat:0},minds:fighters?who.seats.map(c=>c.mind):[...minds],sides:who.sides,holds:[],lift:false,aloft:kind==='sky'?{at:[...MIDDLE],reach:BOUND}:null}
  // Rule of a gentle arena: nothing one of a side does hurts, stops or knocks down another of the same side. Light goes past a friend. (two/)
  const pals=(by,i)=>gentle&&by>=0&&by!==i&&s.f[by]?.side===s.f[i].side
  const full=s.f.map(f=>f.armour.cells.reduce((n,c)=>n+(c>0),0)),shell=f=>f.armour.cells.reduce((n,c)=>n+(c>0),0)+f.chips.length
  const to=o=>duel?null:{to:o.i} // a crowd's events also say who it was done to
  // The rival: the chosen body, or in a world at peace, the air ahead.
  const foe=f=>f.target>=0?s.f[f.target]:{i:-1,side:-1,x:add(f.x,f.face,60),v:[0,0,0],p:[0,0,0],mass:f.mass,guard:-1,act:null}
  const say=(type,at,more={})=>s.events.push({type,tick:s.tick,at:[...at],...more})
  const cx=v=>floor(v/CELL+X/2),cy=v=>floor(v/CELL),cz=v=>floor(v/CELL+Z/2),mid=(x,y,z)=>[(x+.5-X/2)*CELL,(y+.5)*CELL,(z+.5-Z/2)*CELL]
  const cells=grid.cells,XZ=X*Z,peek=(x,y,z)=>x>=0&&y>=0&&z>=0&&x<X&&y<Y&&z<Z?cells[x+X*(z+Z*y)]:0
  const solid=p=>peek(cx(p[0]),cy(p[1]),cz(p[2]))
  const touch=i=>s.dirty.add(i)
  // Take a block out of the wall and give it to the air. If the air is full, it stays.
  function free(x,y,z,v,mode=0){
    const i=grid.at(x,y,z),id=grid.cells[i];if(!id||L.n>=ROOM)return false
    const n=L.n++,m=mid(x,y,z);grid.cells[i]=0;touch(i);L.id[n]=id;L.home[n]=home.get(i)??i;home.delete(i);L.age[n]=0;L.mode[n]=mode;L.by[n]=255
    for(let k=0;k<3;k++){L.x[n*3+k]=m[k];L.v[n*3+k]=v[k]};s.total.block++
    s.cracks.push(x,y,z);return true
  }
  const drop=n=>{const e=--L.n;if(n===e)return;L.id[n]=L.id[e];L.home[n]=L.home[e];L.age[n]=L.age[e];L.mode[n]=L.mode[e];L.by[n]=L.by[e];for(let k=0;k<3;k++){L.x[n*3+k]=L.x[e*3+k];L.v[n*3+k]=L.v[e*3+k]}}
  // A loose block lies where it stopped, if something holds it from below. On a
  // steep heap it tips to the lower side. It never jumps to the top of a wall.
  function rest(n){
    const j=n*3,x=min(X-1,max(0,cx(L.x[j]))),z=min(Z-1,max(0,cz(L.x[j+2]))),y=max(0,min(Y-1,cy(L.x[j+1])))
    const kick=(a,u,c)=>{L.v[j]=a;L.v[j+1]=u;L.v[j+2]=c;return false}
    if(grid.get(x,y,z)){for(const [a,b,c] of [[0,1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,-1,0]])if(y+b>=0&&y+b<Y&&!grid.get(x+a,y+b,z+c)&&x+a>=0&&x+a<X&&z+c>=0&&z+c<Z){const m=mid(x+a,y+b,z+c);for(let q=0;q<3;q++)L.x[j+q]+=(m[q]-L.x[j+q])*.2;return kick(a*4,b>0?5:0,c*4)}return kick((r()-.5)*8,6,(r()-.5)*8)}
    if(y>0&&!grid.get(x,y-1,z))return kick(0,min(0,L.v[j+1]),0)
    if(y>0&&L.age[n]<20){const o=floor(r()*4);for(let q=0;q<4;q++){const [a,c]=[[1,0],[0,1],[-1,0],[0,-1]][(q+o)%4];if(x+a>=0&&x+a<X&&z+c>=0&&z+c<Z&&!grid.get(x+a,y,z+c)&&!grid.get(x+a,y-1,z+c))return kick(a*7,2.5,c*7)}}
    const i=grid.at(x,y,z);grid.cells[i]=L.id[n];if(L.home[n]!==i)home.set(i,L.home[n]);touch(i);drop(n);return true
  }
  // After a cut, follow the blocks around it. A piece that no longer reaches the ground comes down, lowest first.
  const six=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],leans=[],due=new Uint8Array(grid.cells.length) // blocks already told to fall
  const flood=new Int32Array(grid.cells.length),plain_=[0,1,2,3,4,5],upFirst=[2,0,1,4,5,3]
  // Follow every block joined to this one. Returns how many; `flood` holds them in the order found.
  function follow(start,marks,mark,base,floor_,order){
    let n=1;flood[0]=start;marks[start]=mark
    for(let h=0;h<n;h++){
      const i=flood[h],y=i/XZ|0,rest_=i-y*XZ,z=rest_/X|0,x=rest_-z*X
      if(y===0&&floor_<0){held=true;continue} // the ground holds it, and the search does not go through the street
      for(let e=0;e<6;e++){
        const k=order[e],u=k<1?x<X-1?i+1:-1:k<2?x>0?i-1:-1:k<3?y<Y-1?i+XZ:-1:k<4?y>max(0,floor_)?i-XZ:-1:k<5?z<Z-1?i+X:-1:z>0?i-X:-1
        if(u>=0&&cells[u]&&(base?marks[u]<base:marks[u]!==mark)){marks[u]=mark;flood[n++]=u}
      }
    }
    return n
  }
  const placesOf=n=>{const Q=new Array(n*3);for(let h=0;h<n;h++){const i=flood[h],y=i/XZ|0,q=i-y*XZ,z=q/X|0;Q[h*3]=q-z*X;Q[h*3+1]=y;Q[h*3+2]=z}return Q}
  let held=false
  function hang(){
    if(!s.cracks.length)return
    const give=[],first=epoch+1
    for(let q=0;q<s.cracks.length;q+=3)for(const [a,b,c] of six){
      const x=s.cracks[q]+a,y=s.cracks[q+1]+b,z=s.cracks[q+2]+c;if(!peek(x,y,z)||seen[grid.at(x,y,z)]>=first)continue
      epoch++;held=false
      const n=follow(grid.at(x,y,z),seen,epoch,0,-1,plain_);if(held&&n<200)continue
      const Q=placesOf(n)
      if(held){weigh(Q,give);continue}
      if(Q.length>=120&&s.slabs.length<12)topple(Q);else{let low=Y;for(let h=1;h<Q.length;h+=3)low=min(low,Q[h]);let more=0;for(let h=0;h<Q.length;h+=3){const i=grid.at(Q[h],Q[h+1],Q[h+2]);if(due[i])continue;due[i]=1;more++;s.falling.push({x:Q[h],y:Q[h+1],z:Q[h+2],when:s.time+(Q[h+1]-low)*.035})}if(more)say('fall',mid(Q[0],low,Q[2]),{blocks:Q.length/3,mat:grid.get(Q[0],Q[1],Q[2])&7})}
    }
    s.cracks.length=0;for(const c of give)free(c[0],c[1],c[2],[(r()-.5)*6,1,(r()-.5)*6])
  }
  // Every tower answers for its own cuts, at the height where its foot is thinnest.
  // Towers share a quay, so each is followed upward from its cut and never through the street.
  const tower=new Uint32Array(grid.cells.length);let walk=0
  function weigh(Q,give){
    const sides=[[0,1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]],cuts=[];let low=Y
    const beside=(c,marks,mark)=>{for(const w of six){const x=c[0]+w[0],y=c[1]+w[1],z=c[2]+w[2];if(peek(x,y,z)&&marks[grid.at(x,y,z)]===mark)return true}return false}
    for(let q=0;q<s.cracks.length;q+=3){const c=[s.cracks[q],s.cracks[q+1],s.cracks[q+2]];if(beside(c,seen,epoch)){if(c[1]>1)cuts.push(c);else low=min(low,c[1])}}
    if(!cuts.length){buckle(Q,low,give);return}
    const first=walk+1;cuts.sort((a,b)=>a[1]-b[1])
    for(const c of cuts)for(const [a,b,d] of sides){
      const x=c[0]+a,y=c[1]+b,z=c[2]+d;if(!grid.get(x,y,z)||tower[grid.at(x,y,z)]>=first)continue
      const floor_=c[1],rows=new Uint32Array(Y),n=follow(grid.at(x,y,z),tower,++walk,first,floor_,upFirst)
      if(n<120)continue
      for(let h=0;h<n;h++)rows[flood[h]/XZ|0]++
      let above=0,at=0,worst=0;const cut=new Set();for(const k of cuts)if(beside(k,tower,walk))cut.add(k[1])
      for(let v=Y-1;v>=floor_;v--){if(cut.has(v)&&rows[v]&&above/rows[v]>worst){worst=above/rows[v];at=v}above+=rows[v]}
      if(at)buckle(placesOf(n),at,give)
    }
  }
  // A foot holds only while the weight above still sits over what is left of it.
  function buckle(Q,y,give){
    const left=[],m=[0,0];let up=0,x0=X,x1=0,z0=Z,z1=0
    for(let h=0;h<Q.length;h+=3)if(Q[h+1]===y){left.push([Q[h],y,Q[h+2]]);x0=min(x0,Q[h]);x1=max(x1,Q[h]);z0=min(z0,Q[h+2]);z1=max(z1,Q[h+2])}else if(Q[h+1]>y){up++;m[0]+=Q[h];m[1]+=Q[h+2]}
    if(up<120||!left.length||y<1)return
    const x=m[0]/up,z=m[1]/up;if(x>=x0-.2&&x<=x1+.2&&z>=z0-.2&&z<=z1+.2&&left.length*90>up)return
    let fx=0,fz=0;for(const c of left){fx+=c[0]/left.length;fz+=c[2]/left.length}
    const over=[x-fx,0,z-fz];if(len(over)>.3)leans.push({at:mid(round(x),y,round(z)),way:unit(over),until:s.time+1.5})
    give.push(...left);say('groan',mid(round(x),y,round(z)),{blocks:up,mat:grid.get(...left[0])&7})
  }
  // A tall piece goes over like a tree: it hinges on the side that was cut, and
  // breaks from the end that meets something first.
  function topple(Q){
    let low=Y,high=0;for(let h=1;h<Q.length;h+=3){low=min(low,Q[h]);high=max(high,Q[h])}
    const foot=[0,0,0],hole=[0,0,0];let n=0,m=0;for(let h=0;h<Q.length;h+=3)if(Q[h+1]<low+2){const c=mid(Q[h],low,Q[h+2]);n++;for(let k=0;k<3;k++)foot[k]+=c[k]}
    for(let k=0;k<3;k++)foot[k]/=n
    for(let q=0;q<s.cracks.length;q+=3){const c=mid(s.cracks[q],s.cracks[q+1],s.cracks[q+2]);if(hypot(c[0]-foot[0],c[2]-foot[2])<24){m++;for(let k=0;k<3;k++)hole[k]+=c[k]}}
    while(leans.length&&leans[0].until<s.time)leans.shift()
    const lean=leans.find(l=>hypot(l.at[0]-foot[0],l.at[2]-foot[2])<20)
    let way=lean?lean.way:m?[hole[0]/m-foot[0],0,hole[2]/m-foot[2]]:[0,0,0];if(len(way)<.4){const a=r()*6.283;way=[cos(a),0,sin(a)]}way=unit(way)
    const at=[foot[0]+way[0]*2,low*CELL,foot[2]+way[2]*2],blocks=[]
    for(let h=0;h<Q.length;h+=3){const i=grid.at(Q[h],Q[h+1],Q[h+2]),c=mid(Q[h],Q[h+1],Q[h+2]);blocks.push({id:grid.cells[i],home:home.get(i)??i,o:sub(c,at)});grid.cells[i]=0;home.delete(i);touch(i)}
    const slab={at,v:[0,0,0],way,axis:cross([0,1,0],way),angle:0,spin:.05,tall:max(8,(high-low+1)*CELL),blocks,age:0,full:blocks.length};s.slabs.push(slab)
    say('topple',at,{blocks:blocks.length,mat:blocks[0].id&7,tall:slab.tall})
  }
  const spot=(q,o)=>{const up=dot(o,[0,1,0]),out=dot(o,q.way),side=dot(o,q.axis),c=cos(q.angle),d=sin(q.angle);return add(add(add(q.at,q.way,out*c+up*d),[0,1,0],up*c-out*d),q.axis,side)}
  const rush=(q,p)=>{const o=sub(p,q.at);return add(q.v,cross(q.axis,o),q.spin)}
  function shed(q,k,p,v,mode=0){ // one block leaves the piece
    if(L.n>=ROOM)return false
    const b=q.blocks[k],n=L.n++;L.id[n]=b.id;L.home[n]=b.home;L.age[n]=0;L.mode[n]=mode;L.by[n]=q.by??255;if(q.torn)q.mass-=pane(materialOf(b.id&7));for(let i=0;i<3;i++){L.x[n*3+i]=p[i];L.v[n*3+i]=v[i]}
    q.blocks[k]=q.blocks.at(-1);q.blocks.pop();s.total.block++;return true
  }
  function tip(dt){
    for(const q of s.slabs){
      if(L.n>=ROOM-40)continue // no room in the air: it waits, and gathers nothing while it waits
      q.age+=dt;const under=!q.torn&&solid([q.at[0],q.at[1]-1,q.at[2]])||!q.torn&&q.at[1]<=CELL
      if(under&&q.angle<.9){q.spin+=1.5*9.8*1.7/q.tall*sin(max(.03,q.angle))*dt;q.v=q.v.map(v=>v*.9)}else q.v[1]-=9.8*1.7*dt
      const c1=cos(q.angle),d1=sin(q.angle),fs=s.f.filter(f=>len(sub(f.x,q.at))<q.tall*1.3+20),odd=s.tick%2
      if(odd&&!fs.length){q.angle+=q.spin*dt;q.at=add(q.at,q.v,dt);continue}
      q.angle+=q.spin*dt;q.at=add(q.at,q.v,dt);let met=0,loud=0,where=null
      // Only a body inside the piece's own reach can touch one of its blocks.
      q.wide??=q.blocks.reduce((m,b)=>max(m,len(b.o)),0)+4;const close=fs.filter(f=>apart(f,{x:q.at})<q.wide)
      const [w0,,w2]=q.way,[a0,,a2]=q.axis,[q0,q1,q2]=q.at
      for(let k=q.blocks.length-1;k>=0;k--){
        const o=q.blocks[k].o,out=o[0]*w0+o[2]*w2,side=o[0]*a0+o[2]*a2,flat=out*c1+o[1]*d1,x=q0+w0*flat+a0*side,y=q1+o[1]*c1-out*d1,z=q2+w2*flat+a2*side
        let near=null;for(const f of close)if(abs(f.x[1]-y)<2.6&&abs(f.x[0]-x)<2.6&&hypot(f.x[0]-x,f.x[1]-y,f.x[2]-z)<2.6&&!(q.torn&&(q.hands.includes(f.i)||f.i===q.by&&s.time<q.clear)))near=f
        if(!near&&(odd||y>CELL*.4&&!peek(cx(x),cy(y),cz(z))))continue
        const p=[x,y,z]
        if(near&&q.torn){ram(q,k,p,near);continue}
        if(near){const v=near.v.map(x=>x*.45+(r()-.5)*20);if(shed(q,k,p,v)&&near.wait!==undefined){near.p=near.p.map(x=>x*.985);if(s.time-(near.lastBreak??-1)>.06){near.lastBreak=s.time;say('break',p,{by:near.i,mat:1,speed:len(near.v)})}};continue}
        const c=[cx(x),cy(y),cz(z)],id=peek(c[0],c[1],c[2])&7
        const v=rush(q,p),sp=len(v);if(sp<3&&q.age<1)continue
        if(id&&sp>14){const e=.5*pane(materialOf(q.blocks[k]?.id&7||1))*sp*sp;if(e>6*CELL*CELL*materialOf(id).toughness*.5)free(...c,v.map(x=>x*.4+(r()-.5)*8))}
        const away=v.map(x=>x*.3+(r()-.5)*14);away[1]=abs(away[1])*.6+2;if(shed(q,k,[p[0],max(CELL*.6,p[1]),p[2]],away)){met++;loud+=sp;where=p}
      }
      if(met){const share=min(.5,met/max(20,q.blocks.length));q.spin*=1-share*.8;q.v=q.v.map(v=>v*(1-share));if(s.time-(q.heard??-1)>.07){q.heard=s.time;say('crumble',where,{blocks:met,speed:loud/met,mat:q.blocks[0]?.id&7||6})}}
      if(q.torn&&(q.hands.length?q.blocks.length>(q.few??3):q.age<14&&q.blocks.length>(q.few??3)))continue
      if(q.blocks.length&&(q.blocks.length<24||q.age>14||q.angle>1.75&&len(q.v)<2))for(let k=0;k<60&&q.blocks.length;k++){const p=spot(q,q.blocks.at(-1).o),t=[p[0],max(CELL*.6,p[1]),p[2]];if(!shed(q,q.blocks.length-1,t,rush(q,p).map(x=>x*.5)))break}
    }
    s.slabs=s.slabs.filter(q=>q.blocks.length)
  }
  // A thrown piece hits like what it weighs: each block that meets a body gives it a push and takes the same push back.
  function ram(q,k,p,o){
    if(pals(q.by,o.i))return
    const m=pane(materialOf(q.blocks[k].id&7)),mat=q.blocks[k].id&7,va=rush(q,p),vb=velocity(o),d=sub(va,vb),sp=len(d),g=.7*m*o.mass/(m+o.mass);if(!shed(q,k,p,va.map((x,i)=>x-d[i]*g/m)))return
    o.p=add(o.p,d,g);o.v=velocity(o);if(q.mass>0)q.v=add(q.v,d,-g/(q.mass+m)*.5)
    if(sp<40||o.stung===s.tick)return
    o.stung=s.tick;const hurt=chip(o,min(9e4,m*sp*sp*.03),p,q.by);if(sp>70){o.down=max(o.down,.3);arms?.shaken(o,sp,d,'slam',q.by)};if(s.time-(o.lastSlam??-1)>.05){o.lastSlam=s.time;say('slam',p,{by:q.by,to:o.i,mat,speed:sp,blocks:q.blocks.length,chips:hurt,...(q.kind?{kind:q.kind,mass:q.mass}:null)})}
  }
  function release(){
    if(!s.falling.length)return
    const list=s.falling,known=s.cracks.length,gone=[];let sent=0,kept=0
    for(const b of list){if(!cells[grid.at(b.x,b.y,b.z)]){due[grid.at(b.x,b.y,b.z)]=0;continue}
      if(b.when>s.time||sent>90||!free(b.x,b.y,b.z,[(r()-.5)*2,-2-r()*3,(r()-.5)*2]))list[kept++]=b;else{due[grid.at(b.x,b.y,b.z)]=0;sent++;gone.push(b)}}
    // A falling block opens a crack only beside something that is not falling too.
    s.cracks.length=known;list.length=kept
    if(!gone.length)return
    for(const b of gone)for(const [a,c,d] of six)if(peek(b.x+a,b.y+c,b.z+d)&&!due[grid.at(b.x+a,b.y+c,b.z+d)]){s.cracks.push(b.x,b.y,b.z);break}
  }
  const smash=(p,energy,v)=>{ // spend energy on the wall at a point
    const list=strike(plain,{x:cx(p[0]),y:cy(p[1]),z:cz(p[2]),energy});let n=0
    for(const b of list){const m=mid(b.x,b.y,b.z),d=unit(sub(m,p)),k=8+18*r();if(free(b.x,b.y,b.z,[v[0]*.25+d[0]*k,v[1]*.25+d[1]*k+4,v[2]*.25+d[2]*k]))n++}
    return n
  }
  function shock(at,energy,by=-1){
    const list=[],R=min(13,floor(sqrt(energy/(4*Math.PI*54))/CELL)+1),X0=cx(at[0]),Y0=cy(at[1]),Z0=cz(at[2])
    for(let y=-R;y<=R;y++)for(let z=-R;z<=R;z++)for(let x=-R;x<=R;x++){const d=hypot(x,y,z)*CELL;if(d<=R*CELL&&grid.get(X0+x,Y0+y,Z0+z))list.push({x:X0+x,y:Y0+y,z:Z0+z,d})}
    list.sort((a,b)=>a.d-b.d||a.y-b.y||a.z-b.z||a.x-b.x);s.shocks.push({at:[...at],born:s.time,energy,by,list,next:0});if(energy>2e4)run('boom',energy,20)
    if(s.shocks.length>24)s.shocks.shift()
  }
  function ringOut(q){ // the wave breaks what it reaches, when it reaches it
    const R=(s.time-q.born)*343;while(q.next<q.list.length&&q.list[q.next].d<=R){const b=q.list[q.next++],id=grid.get(b.x,b.y,b.z)&7;if(!id)continue
      if(laws.boom(q.energy,b.d)*CELL*CELL>=6*CELL*CELL*materialOf(id).toughness){const d=unit(sub(mid(b.x,b.y,b.z),q.at)),k=14+16*r();free(b.x,b.y,b.z,[d[0]*k,d[1]*k+3,d[2]*k])}}
  }
  // The blow bites the armour where it lands. Armour that has just rung is stiffer, so one
  // flurry can never end a fight. It softens again by EASE plates a second.
  function chip(f,energy,from,by=-1,way='push'){
    if(pals(by,f.i))return 0
    if(by>=0&&by!==f.i)f.hurtBy=by;f.bitten=true
    const g=f.armour,[w,h,d]=SHELL;let at=null,best=1e9;const a=unit(sub(from,f.x)),side=cross([0,1,0],f.face),px=3-dot(a,side)*3,py=6.5+a[1]*5+(r()-.5)*5,pz=dot(a,f.face)>0?d-1:0
    for(let y=0;y<h;y++)for(let z=0;z<d;z++)for(let x=0;x<w;x++)if(g.get(x,y,z)){const q=hypot(x-px,y-py,(z-pz)*1.5);if(q<best){best=q;at={x,y,z}}}
    if(!at)return 0
    const broke=strike(g,{...at,energy:energy*(cov?cov.takes(f,way):1)*max(.06,1-f.sore/SORE)/(f.crew??1)/(f.tough??1)});f.sore+=broke.length;flake(f,broke,a)
    return broke.length
  }
  const flake=(f,list,a)=>{for(const b of list){f.armour.set(b.x,b.y,b.z,0);const k=18+30*r(),v=unit([a[0]+(r()-.5)*1.6,a[1]+r(),a[2]+(r()-.5)*1.6]);f.chips.push({x:add(f.x,a,.8),v:add(f.v,v,k),id:b.id,cell:b,age:0})}}
  const brokenArmour=f=>f.armour.cells.reduce((n,c)=>n+(c>0),0)<full[f.i]*.34
  const tips=(f,t)=>min(240,max(70,t.speed*13)),lifts={up:.95,down:-1.05,right:.12,left:.12,tap:0,square:.2,circle:0,triangle:.25,zed:-.3}
  // A swing carries the same energy whatever you weigh, so its push grows with the root of the mass.
  const arm=f=>f.mass===MASS?MASS:sqrt(f.mass*MASS)
  function begin(f,t,o){const tip=tips(f,t)*(arms?.force(f)??1),n=arms?.one(f)?1:t.shape==='triangle'?3:t.shape==='zed'?2:1;f.act={kind:'strike',shape:t.shape,tip:tip/sqrt(n),left:n,age:0,ready:run('windup',tip)*(mild(s,f.i)?TELL:1)*(arms?.slow(f)??1)+(pow?.pack(f)??0),live:false,until:0,at:o.i};f.guard=-1;say('swing',f.x,{by:f.i,tip,shape:t.shape})}
  const apart=(a,b)=>len(sub(b.x,a.x))
  // A live blade meets the one it was drawn for, or else the nearest standing foe in reach.
  function met(f){
    const long=arms?REACH*arms.blade(f):REACH
    if(f.act.at>=0&&apart(f,s.f[f.act.at])<=long)return s.f[f.act.at]
    let best=null,near=long;if(!duel)for(const o of s.f){if(o.side===f.side||o.out)continue;const l=apart(f,o);if(l<near){near=l;best=o}}
    return best
  }
  const swings=f=>f.act?.live&&f.act.kind==='strike'
  function meet(){
    if(s.phase!=='fight')return
    for(const f of s.f){if(!swings(f))continue;const o=met(f);if(!o)continue;const both=!!swings(o)&&met(o)===f;if(arms&&both&&!(arms.armed(f)&&arms.armed(o)))blow(...first(f,o),false);else blow(f,o,both)}
  }
  // A fist cannot meet a blade: the blade lands first. Of two fists, the one that was swung first.
  const first=(f,o)=>{const a=arms.armed(f),b=arms.armed(o);return (a!==b?a:f.act.age!==o.act.age?f.act.age>o.act.age:r()<.5)?[f,o]:[o,f]}
  function blow(f,o,both){
    if(!both&&!(s.time<(o.braced??0)))pow?.strike(f,o) // nobody's guard is broken in the moment they get to answer
    const [a,b]=f.i<o.i?[f,o]:[o,f],d=sub(b.x,a.x),la=a===f,at=add(a.x,d,.5),n=unit(d),landed=ends[run('blow',age8(o.guard),both?3:la?1:2)],type=landed==='hit'&&s.time<(o.braced??0)?'soak':landed
    if(type==='clash'){ // both blades arrive together
      const k=(a.act.tip+b.act.tip)*.5;a.p=add(a.p,n,arm(a)*k*.6);b.p=add(b.p,n,-arm(b)*k*.6);const h=collide(a,b,n,.95,run);a.p=h.a.p;b.p=h.b.p
      s.total.clash++;pay(h.loose+1e6,at,'clash',duel?{tip:k}:{tip:k,by:a.i,to:b.i},a,b);for(const f of [a,b]){f.act=null;f.wait=.12;f.charge=fill(f,1.2e6)};arms?.crossed(a,b,k,n);return
    }
    const q=f.act,was=o.act,to_=la?n:n.map(v=>-v),age=o.guard,spring=run('spring',age),brace=run('brace',age)
    const lift=lifts[q.shape]??0,side=cross([0,1,0],to_),line=unit(add(add(to_,[0,1,0],lift),side,q.shape==='right'?.45:q.shape==='left'?-.45:0))
    f.p=add(f.p,line,arm(f)*q.tip*.75);const anchor={mass:o.mass*brace,p:o.p.map(v=>v*brace)},h=collide(f,anchor,line,spring,run)
    f.p=h.a.p;o.p=h.b.p.map(v=>v/brace);f.v=velocity(f);o.v=velocity(o)
    s.total[type]++
    // Armour can only soak up so much of one blow. The rest throws you, and the buildings behind you.
    const bite=(whole?min(h.loose,FACE):h.loose)*(type==='hit'?.022:.006),deep=pow?pow.deep(f):1;let chips=0,dug=0
    if(type==='spring'){f.down=.55;f.act=null;f.wait=.2;o.charge=fill(o,5e6);o.guardWait=0;chips=chip(f,9e4,o.x,o.i);if(arms){const back=to_.map(v=>-v),off=arms.lands(o,f,q,back,q.tip);if(off.length){flake(f,off,to_);chips+=off.length};arms.shaken(f,q.tip,back,'spring',o.i)}} // the answer lands on the arm that swung
    else{dug=BITE*(1-exp(-bite/BITE))*(deep-1);chips=chip(o,BITE*(1-exp(-bite/BITE))*deep,f.x,f.i,!arms||arms.armed(f)?'cut':'push');o.down=type==='hit'?(whole?.62*max(.2,1-.14*f.combo):.62):.1;if(type==='hit'){o.act=null;f.combo++;o.combo=0;steady(o);if(cov)o.down+=cov.struck(o,f.i)}
      q.left--;if(q.left>0){q.live=false;q.age=0;q.ready=.1}else{f.act=null;f.wait=.14}
      if(arms&&type==='hit'){const off=arms.lands(f,o,was,line,q.tip);if(off.length){flake(o,off,to_.map(v=>-v));chips+=off.length};arms.shaken(o,q.tip,line,'hit',f.i)}}
    pay(h.loose-dug,at,type,{by:f.i,...to(o),tip:q.tip,shape:q.shape,chips,closing:h.closing,...(type!==landed?{braced:true}:null)},a,b)
    if(fri&&type==='hit'){fri.spill(o,h.loose);fri.landed(f,o,h.loose,at)}
  }
  // After a blow that staggers you, you are braced for a moment: the next one costs plates but cannot stop you, so you can always answer.
  const steady=o=>{if(whole&&duel)o.braced=s.time+BRACE}
  // Nobody holds more than their own fill. Two in one body, or someone who borrowed, hold more.
  const fill=(f,more)=>{const n=min(f.cap??FULL,f.charge+more);return whole?max(f.charge,n):n}
  // What a blow lets go returns to the two who met. In a duel the world holds its breath; in a crowd only their two clocks do.
  function pay(loose,at,type,more,a,b){const still_=run('hold',loose);if(duel)s.hold=still_;else a.pause=b.pause=still_;shock(at,loose*.035,more.by??-1);for(const f of [a,b])f.charge=fill(f,loose*.28);say(type,at,{energy:loose,...more})}
  function cast(f,o,kind,drawn=false){
    if(kin&&kind==='beam'&&!drawn){if(f.down<=0&&s.phase==='fight')kin.draw(f,o);return}
    if(f.charge<price[kind]||f.down>0||s.phase!=='fight'||s.aloft&&kind==='hurl')return // there is nothing to throw between worlds
    const E=price[kind];f.charge-=E;const d=sub(o.x,f.x),far=len(d),aim=kind==='beam'&&fri?.aim(f)||unit(add(d,o.v,run('seen',far)));say(kind,f.x,{by:f.i,...to(o),energy:E})
    if(kind==='beam'){const push=run('beam',E*2.4);f.p=add(f.p,aim,-push*.5);s.beams.push({by:f.i,from:add(f.x,aim,2),dir:aim,born:s.time,head:0,energy:E*2.4,done:0,hit:false});fri?.sent(f,s.beams.at(-1))}
    if(kind==='well')s.wells.push({by:f.i,at:add(f.x,aim,min(70,max(26,far))),born:s.time,life:2.6})
    if(kind==='step'){const past=add(o.x,aim,9);f.act=null;f.step={to:past,until:s.time+.45};f.guard=-1}
    if(kind==='hurl'){let got=0;const near=[];for(let n=0;n<L.n;n++)if(!L.mode[n]&&hypot(L.x[n*3]-f.x[0],L.x[n*3+1]-f.x[1],L.x[n*3+2]-f.x[2])<60)near.push(n)
      for(const n of near.slice(0,46)){L.mode[n]=2+f.i;L.age[n]=0;L.by[n]=f.i;got++}
      for(let R=1;R<26&&got<46;R++)for(let y=-R;y<=R&&got<46;y++)for(let k=0;k<14&&got<46;k++){const a=k/14*6.283+y,x=cx(f.x[0])+round(cos(a)*R),z=cz(f.x[2])+round(sin(a)*R),q=cy(f.x[1])+y;if(grid.get(x,q,z)&&free(x,q,z,[0,6,0],2+f.i)){got++;if(gentle)L.by[L.n-1]=f.i}}
      if(whole&&!got){f.charge+=E;say('bare',f.x,{by:f.i,energy:E})}} // nothing in reach to lift, so no light was spent
  }
  // --- Hands. A hold is {by, to, piece, o, age, tire, force}: `to` is a fighter's seat or -1, `piece` a slab or null.
  const friends=(a,b)=>a.side===b.side
  function reach(f,o,chosen){if(arms&&!arms.grabs(f))return // the hand goes for a body near by, else for whatever is in reach, else for the body
    const far=o.i>=0?apart(f,o):1e9
    if(o.i>=0&&(far<25||chosen&&far<230)||!pick(f)&&o.i>=0&&far<90){f.act={kind:'grab',shape:'grab',tip:0,left:1,age:0,ready:.08,live:false,until:0,at:o.i,chosen};f.guard=-1;say('reach',f.x,{by:f.i,to:o.i})}
  }
  function pick(f){ // a loose piece under the hand, or a lump torn out of the wall ahead
    f.handWait=.25
    for(const q of s.slabs)for(const b of q.blocks)if(len(sub(spot(q,b.o),f.x))<GRASP+1.5){take(f,null,q);return true}
    if(things){const t=standsBy(stand,grid,f.x,placeOf);if(t)return lift(f,t.cells.map(c=>c.i).filter(i=>grid.cells[i]),t.kind);const heap=rubble(f);if(heap)return lift(f,heap,'rubble')}
    for(const way of [f.face,unit(f.v),[0,-1,0]])for(let d=1;d<=7;d++){const p=add(f.x,way,d);if(solid(p)&&cy(p[1])>0)return tear(f,[cx(p[0]),cy(p[1]),cz(p[2])],way)}
    return false
  }
  const placeOf=i=>{const y=i/XZ|0,q=i-y*XZ,z=q/X|0;return mid(q-z*X,y,z)}
  // What fell there earlier lies loose. Whatever of it touches comes up together.
  function rubble(f){
    const c=[cx(f.x[0]),cy(f.x[1]),cz(f.x[2])];let from=-1,least=GRASP+1.5;for(let y=-3;y<=3;y++)for(let z=-3;z<=3;z++)for(let x=-3;x<=3;x++){if(c[1]+y<1||!peek(c[0]+x,c[1]+y,c[2]+z))continue;const i=grid.at(c[0]+x,c[1]+y,c[2]+z);if(!home.has(i))continue;const l=len(sub(placeOf(i),f.x));if(l<least){least=l;from=i}}
    if(from<0)return null;const out=[from],o=placeOf(from);for(let h=0;h<out.length&&out.length<CHUNK/2;h++){const y=out[h]/XZ|0,q=out[h]-y*XZ,z=q/X|0,x=q-z*X;for(const [a,b,d] of six){if(y+b<1||!peek(x+a,y+b,z+d))continue;const i=grid.at(x+a,y+b,z+d);if(home.has(i)&&!out.includes(i)&&len(sub(placeOf(i),o))<6&&out.length<CHUNK/2)out.push(i)}}
    return out
  }
  // A thing that only stands there is lifted whole. Nothing is torn, so nothing is owed but the work of moving it (joints).
  function lift(f,list,kind){
    if(s.slabs.length>=16||!list.length)return false
    const spots=list.map(placeOf),low=min(...spots.map(p=>p[1])),at=[0,1,2].map(k=>k===1?low:spots.reduce((m,p)=>m+p[k],0)/spots.length),way=unit([f.face[0],0,f.face[2]])
    const blocks=list.map((i,n)=>{const b={id:grid.cells[i],home:home.get(i)??i,o:sub(spots[n],at)};grid.cells[i]=0;home.delete(i);touch(i);s.cracks.push(cx(spots[n][0]),cy(spots[n][1]),cz(spots[n][2]));return b})
    const piece={at,v:[0,0,0],way,axis:cross([0,1,0],way),angle:0,spin:0,tall:8,blocks,age:0,full:blocks.length,few:0,kind};s.slabs.push(piece)
    take(f,null,piece);say('lift',at,{by:f.i,kind,mat:blocks[0].id&7,blocks:blocks.length,mass:piece.mass});return true
  }
  // Tearing a lump out costs the toughness of every face that has to open. The charge pays it, or the wall wins.
  function tear(f,c,way){
    if(s.slabs.length>=16)return false
    const cells=[c],mine=new Set([grid.at(...c)]),six=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]
    for(let h=0;h<cells.length&&cells.length<CHUNK;h++)for(const [a,b,d] of six){const x=cells[h][0]+a,y=cells[h][1]+b,z=cells[h][2]+d;if(y<1||cells.length>=CHUNK||!grid.get(x,y,z)||mine.has(grid.at(x,y,z))||hypot(x-c[0],y-c[1],z-c[2])>2.9)continue;mine.add(grid.at(x,y,z));cells.push([x,y,z])}
    if(cells.length<4)return false
    let bill=0;for(const [x,y,z] of cells)for(const [a,b,d] of six){const id=grid.get(x+a,y+b,z+d);if(id&&!mine.has(grid.at(x+a,y+b,z+d)))bill+=CELL*CELL*min(materialOf(id&7).toughness,materialOf(grid.get(x,y,z)&7).toughness)}
    if(bill>f.charge){say('strain',f.x,{by:f.i,mat:grid.get(...c)&7,energy:bill});return false}
    f.charge-=bill;s.total.paid+=bill;s.total.heat+=bill
    let low=Y;const mean=[0,0,0];for(const q of cells){low=min(low,q[1]);const m=mid(...q);for(let k=0;k<3;k++)mean[k]+=m[k]/cells.length}
    const flat=unit([way[0],0,way[2]]),at=[mean[0],mid(0,low,0)[1],mean[2]],blocks=cells.map(q=>{const i=grid.at(...q),b={id:grid.cells[i],home:home.get(i)??i,o:sub(mid(...q),at)};grid.cells[i]=0;home.delete(i);touch(i);s.cracks.push(...q);return b})
    const piece={at,v:[0,0,0],way:flat,axis:cross([0,1,0],flat),angle:0,spin:0,tall:max(8,CELL*4),blocks,age:0,full:blocks.length};s.slabs.push(piece)
    say('tear',mean,{by:f.i,mat:blocks[0].id&7,blocks:blocks.length,energy:bill});take(f,null,piece);return true
  }
  function take(f,o,q){
    const h={by:f.i,to:o?o.i:-1,piece:q,o:q?sub(f.x,q.at):null,age:0,tire:0,force:0}
    f.act=null;f.guard=-1;f.hold=h;s.holds.push(h);s.total.grab++;if(o&&cov&&!friends(f,o))cov.touch(f,o)
    if(o){if(!friends(f,o)){if(o.hold)letGo(o.hold,'caught');const fast=len(sub(f.v,o.v));o.act=null;o.guard=-1;f.combo=0;arms?.shaken(o,fast*.5,f.face,'grab',f.i)}o.heldBy.push(f.i)}
    else{if(!q.torn){q.torn=true;q.hands=[];q.mass=q.blocks.reduce((m,b)=>m+pane(materialOf(b.id&7)),0)}q.hands.push(f.i);q.by=f.i;q.spin*=.3}
    say('grab',f.x,o?{by:f.i,to:o.i}:{by:f.i,to:-1,blocks:q.blocks.length,mass:q.mass})
  }
  function letGo(h,why){
    const f=s.f[h.by],k=s.holds.indexOf(h);if(k<0)return
    s.holds.splice(k,1);f.hold=null;f.handWait=.45
    if(h.piece){h.piece.hands=h.piece.hands.filter(i=>i!==f.i);h.piece.clear=s.time+.6;h.piece.age=0}else s.f[h.to].heldBy=s.f[h.to].heldBy.filter(i=>i!==f.i)
    if(why!=='thrown')say('slip',f.x,{by:f.i,to:h.to,why})
  }
  function joints(dt){
    for(const h of [...s.holds]){
      const f=s.f[h.by],o=h.to>=0?s.f[h.to]:null,q=h.piece
      if(f.hold!==h)continue
      if(f.down>0||s.phase==='mend'||q&&!q.blocks.length){letGo(h,s.phase==='mend'?'mend':'hurt');continue}
      if(o)f.pause=o.pause=max(f.pause,o.pause) // two bodies in one hold keep one clock
      if(q?.kind){ // from the ground, round the front of the body, and up over the head
        const at=h.o.map(v=>-v),wide=hypot(at[0],at[2]),to=at[1]<OVER-1&&wide<3.4?[f.face[0]*4,max(at[1],0),f.face[2]*4]:at[1]<OVER-1?[at[0],OVER,at[2]]:[0,OVER,0],d=sub(to,at),l=len(d),k=l>1e-6?min(1,LIFTS*dt/l):0;h.o=at.map((v,n)=>-(v+d[n]*k))}
      const two=!!q?.kind,bond=o&&friends(f,o)||two?2:1,gap=o?sub(o.x,add(f.x,f.face,ARM)):sub(add(q.at,h.o),f.x),b=o??body({mass:q.mass,v:q.v}),had=energyOf(f)+energyOf(b),left=j=>energyOf({mass:f.mass,p:j.a})+energyOf({mass:b.mass,p:j.b}) // a friend holds on too
      let j=joint(f,b,gap,dt,bond,two),gain=j.torn?0:left(j)-had;if(gain>f.charge){j=joint(f,b,[0,0,0],dt,bond,two);gain=left(j)-had} // an arm with nothing left can hang on but cannot pull
      if(j.torn||(o?apart(f,o)-ARM:len(gap))>STRETCH){letGo(h,j.torn?'torn':'stretched');continue}
      f.p=j.a;f.v=velocity(f);if(o){o.p=j.b;o.v=velocity(o)}else q.v=velocity({mass:q.mass,p:j.b})
      if(gain>0){f.charge-=gain;s.total.paid+=gain}else s.total.heat-=gain
      h.age+=dt;h.force=j.push/dt
      h.tire+=dt*((o&&!friends(f,o)?.3:.1)+2.2*h.force/(GRIP*bond));if(h.tire>TIRE)letGo(h,'tired')
    }
  }
  // Throw what is held: along a given line, or at the nearest other foe with the fall allowed for.
  function hurlHeld(f,rival,way){
    const h=f.hold,o=h.to>=0?s.f[h.to]:null,q=h.piece,b=o??body({mass:q.mass,v:q.v}),from=o?o.x:q.at;let dir=way
    if(way===true){
      let t=rival.i>=0&&rival.i!==h.to&&!rival.out?rival:null,near=1e9
      if(!t)for(const e of s.f){if(e===f||e===o||e.out||friends(e,f))continue;const l=len(sub(e.x,from));if(l<near&&l<200){near=l;t=e}}
      if(t){const d=sub(t.x,from),time=len(d)/min(TOSS,max(20,sqrt(2*FLING/b.mass)));dir=unit(add(add(d,t.v,time),[0,1,0],(o?7:8.3)*time*time));if(q?.kind)for(let n=0;n<3;n++)dir=lead(d,t.v,q.v,len(sub(velocity({mass:b.mass,p:toss(f,b,dir,min(f.charge,FLING)).b}),q.v)),8.3)??dir}else dir=f.face
    }
    const sent=toss(f,b,dir,min(f.charge,FLING));f.charge-=sent.paid;s.total.paid+=sent.paid;s.total.heat+=sent.heat;s.total.fling++;f.p=sent.a;f.v=velocity(f);letGo(h,'thrown')
    if(o){o.p=sent.b;o.v=velocity(o);o.flung={by:f.i,until:s.time+1.3};if(!friends(f,o)){o.down=max(o.down,.55);o.hurtBy=f.i}}else{q.v=velocity({mass:q.mass,p:sent.b});q.by=f.i;q.spin=(r()-.5)*1.2}
    say('fling',from,{by:f.i,to:h.to,energy:sent.paid,speed:len(o?o.v:q.v),...(q?{blocks:q.blocks.length}:null),...(q?.kind?{kind:q.kind,mass:q.mass}:null)})
  }
  function catches(){ // an open hand closes on a body in reach. A guard stops a blow, not a hand.
    for(const f of s.f){
      const q=f.act;if(!(q?.live&&q.kind==='grab')||f.down>0||s.phase!=='fight')continue
      const o=s.f[q.at];if(!o||apart(f,o)>GRASP||o.hold?.to===f.i||o.heldBy.includes(f.i))continue
      if(swings(o)&&o.act.at===f.i)continue // the blade is faster
      take(f,o,null)
    }
  }
  // Two bodies cannot be in one place. They push apart, and a thrown one hurts what it meets.
  function bump(){
    if(duel)return
    const F=s.f
    for(let i=0;i<N;i++)for(let j=i+1;j<N;j++){
      const a=F[i],b=F[j],x=b.x[0]-a.x[0],y=b.x[1]-a.x[1],z=b.x[2]-a.x[2];if(abs(x)>=BODY||abs(y)>=BODY||abs(z)>=BODY||x*x+y*y+z*z>=BODY*BODY||a.step||b.step||a.hold?.to===j||b.hold?.to===i)continue
      const l=hypot(x,y,z),n=l>1e-6?[x/l,y/l,z/l]:[1,0,0],h=collide(a,b,n,.2);if(!(h.closing>0))continue
      a.p=h.a.p;b.p=h.b.p;a.v=velocity(a);b.v=velocity(b);s.total.heat+=h.loose
      if(h.closing<60)continue
      const by=a.flung?.until>s.time?a.flung.by:b.flung?.until>s.time?b.flung.by:-1,hurt=BITE*(1-exp(-h.loose*(by>=0?.03:.006)/BITE));s.total.bump++
      const chips_=chip(a,hurt,b.x,by>=0?by:j)+chip(b,hurt,a.x,by>=0?by:i);if(by>=0)for(const o of [a,b])if(!pals(by,o.i)&&!(gentle&&by===o.i))o.down=max(o.down,.4)
      say('bump',add(a.x,n,l/2),{by:by>=0?by:i,a:i,to:j,energy:h.loose,speed:h.closing,chips:chips_})
    }
  }
  // Whose hands or throw are moving this body, or -1.
  const pusher=f=>{for(const i of f.heldBy)if(s.f[i].side!==f.side)return i;return f.flung&&f.flung.until>s.time&&s.f[f.flung.by].side!==f.side?f.flung.by:-1}
  // A fighter against the city. Fast bodies break what they meet and slow down for it. Slow ones slide.
  // Two bodies in one hold meet the ground together, and it gives back what they brought.
  function ground(q){
    const f=q.hold?.to>=0?q:q.heldBy.length?s.f[q.heldBy[0]]:null;if(!f)return
    const o=s.f[f.hold.to];if(friends(f,o)||s.phase!=='fight')return
    const fell=max(-f.v[1],-o.v[1]),energy=energyOf(f)+energyOf(o),hit=landing({fell,energy,bite:BITE});if(!hit)return
    const at=[(f.x[0]+o.x[0])/2,1.5,(f.x[2]+o.x[2])/2],under=b=>[b.x[0]+(r()-.5)*3,b.x[1]-4,b.x[2]+(r()-.5)*3];let chips=0
    letGo(f.hold,'ground');for(const e of hit.held)chips+=chip(o,e,under(o),f.i);for(const e of hit.holder)chip(f,e,under(f),o.i)
    for(const [b,k] of [[o,.16],[f,.08]]){b.p=[b.p[0]*.3,-b.p[1]*k,b.p[2]*.3];b.v=velocity(b)} // what is left of the fall throws them up again, slowly
    o.down=max(o.down,1.1);f.down=max(f.down,.25);o.guard=-1;s.hold=max(s.hold,hit.pause);shock(at,hit.shock,f.i);arms?.shaken(o,fell,[f.face[0],.4,f.face[2]],'ground',f.i)
    say('dive',at,{by:f.i,to:o.i,speed:fell,energy,chips});say('slam',at,{by:f.i,to:o.i,mat:2,speed:fell,blocks:8,chips})
  }
  function plough(f,dt){
    let lost=0;const speed=len(f.v),n=max(1,Math.ceil(speed*dt/1.2)),fast=()=>len(f.v)>95
    for(let k=0;k<n;k++){
      const next=add(f.x,f.v,dt/n);let hitAny=0
      for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++){
        const c=[cx(next[0])+x,cy(next[1])+y,cz(next[2])+z],block=grid.get(...c),id=block&7;if(!id)continue
        const m=mid(...c),q=sub(next,m),gap=q.map(v=>max(0,abs(v)-CELL/2));if(len(gap)>1.45)continue
        const mat=materialOf(id),cost=6*CELL*CELL*mat.toughness*.35
        if(fast()&&energyOf(f)>cost*1.5&&L.n<ROOM){
          const before=[...f.p],had=energyOf(f),keep=laws.breach(f.mass,pane(mat));let p=f.p.map(v=>v*keep);const e=max(0,energyOf({mass:f.mass,p})-cost),w=e+f.mass*C*C,l=sqrt(max(0,w*w/(C*C)-Math.pow((f.mass*C),2)));p=unit(p).map(v=>v*l)
          const give=sub(before,p).map(v=>v/pane(mat)),lim=min(1,260/max(1,len(give)));f.p=p;f.v=velocity(f);lost+=had-energyOf(f);free(...c,give.map(v=>v*lim+(r()-.5)*16));hitAny=mat.id;if(cov){const by=pusher(f);cov.through(f,mat.id,pane(mat),by>=0?'dragged':f.hold?.to>=0?'holder':'alone',by,block)}
        }else if(f.pin>2&&free(...c,[0,2,0]))hitAny=mat.id // a steady push wears through, so no room is a prison
        else{f.rub=s.tick // slide along the nearest face, and never sink in
          const axis=[0,1,2].sort((i,j)=>abs(q[j])-abs(q[i])).find(i=>!grid.get(c[0]+(i===0?Math.sign(q[0]):0),c[1]+(i===1?Math.sign(q[1]):0),c[2]+(i===2?Math.sign(q[2]):0)))??1,sign=Math.sign(q[axis])||1,push=CELL/2+1.46-abs(q[axis])
          next[axis]+=sign*max(0,push);if(f.p[axis]*sign<0){if(f.down>0&&speed>70){say('crash',f.x,{by:f.i,mat:id,speed});chip(f,min(2.2e5,energyOf(f)*.01),m,pusher(f))};f.p[axis]*=-(f.down>0?mat.bounce*.6:0);f.v=velocity(f)}
        }
      }
      if(hitAny&&s.time-(f.lastBreak??-1)>.045){f.lastBreak=s.time;run('breach',f.mass,pane(materialOf(hitAny)));say('break',f.x,{by:f.i,mat:hitAny,speed:len(f.v)})}
      f.x=next
    }
    // Driven or thrown through a wall, the armour takes a part of what the wall took.
    if(lost>0&&pusher(f)>=0){f.ground+=lost;if(f.ground>2e5&&s.time-(f.lastDrive??-1)>.05){const by=pusher(f),hurt=chip(f,BITE*(1-exp(-f.ground*.03/BITE)),add(f.x,f.v,.01),by);f.lastDrive=s.time;f.ground=0;say('drive',f.x,{by,to:f.i,speed:len(f.v),chips:hurt})}}
    if(lost>3e5&&s.time-(f.lastBurst??-1)>.03){f.lastBurst=s.time;shock(f.x,min(9e5,lost*.05),f.i)}
    if(s.aloft){const g=sub(f.x,s.aloft.at),out=len(g);if(out>s.aloft.reach)f.p=add(f.p,g,-(out-s.aloft.reach)*dt*f.mass*22/out);f.v=velocity(f);return}
    if(f.x[1]<1.5){f.x[1]=1.5;if(dives)ground(f);if(f.v[1]<-25)say('splash',f.x,{by:f.i,speed:len(f.v)});if(f.p[1]<0)f.p[1]*=-.25}
    if(cov&&f.x[1]<1.6)cov.wet(f,dt,pusher(f)) // every town stands in the sea
    if(f.x[1]>EDGE-20&&f.p[1]>0)f.p[1]*=exp(-dt*6)
    if(f.x[1]>EDGE*1.5)f.p[1]-=(f.x[1]-EDGE*1.5)*dt*f.mass*22 // the sky has a top
    const out=hypot(f.x[0],f.x[2]);if(out>EDGE-45){const k=(out-EDGE+45)*dt*f.mass*22;f.p[0]-=f.x[0]/out*k;f.p[2]-=f.x[2]/out*k} // the sea wind turns you back
    if(!duel&&out>250){const k=exp(-dt*6);f.p[0]*=k;f.p[2]*=k} // far out the wind is a wall
    if(out>250){const k=(f.p[0]*f.x[0]+f.p[2]*f.x[2])/out;if(k>0){f.p[0]-=f.x[0]/out*k;f.p[2]-=f.x[2]/out*k}} // and nobody leaves through it
    f.v=velocity(f)
  }
  // What they can do with each other's light. Everything here is off unless the arena was opened whole.
  if(whole)s.atom={lent:0,home:0} // J the Super Atom gave out, and J that came home to it
  const kin=whole?clashes({s,price,FULL,cruise:CRUISE,drive,solid,BITE,say,chip:(f,e,from,by)=>chip(f,e,from,by,'light'),shock,dice:r,freeze:t=>{if(duel)s.hold=max(s.hold,t)},bond:(a,b)=>fri?.bond(a,b),work:(a,b,J)=>fri?.work(a,b,J)}):null
  const chi=whole?charges({s,price,FULL,DRAW,say,grid,seed:seed>>>0,dice:r}):null
  const pow=whole&&strong?might({s,grid,say,dice:r,FULL}):null
  // Two on one side: give, trade places, fire as one, join, carry the pieces home, and call on everyone.
  const fri=whole?friendsOf({s,FULL,BITE,price,CELL,DRAW,say,chip,shock,grid,home,L,touch,mid,solid,foe,seed:seed>>>0,pull:(x,y,z)=>free(x,y,z,[0,1,0]),drop:f=>{for(const h of [...s.holds])if(h.by===f.i||h.to===f.i)letGo(h,'friend')},letBlock:n=>{const h=L.home[n];grid.cells[h]=L.id[n];home.delete(h);touch(h);drop(n)}}):null
  // Rule: every Chimera pushes the air with the same force, so a heavier one is slower to turn and harder to move.
  const arms=drops?dropping({s,r:dice(seed^0x51ab7),full:FULL,wrists:who.seats.map((c,i)=>c.wrist??(i%2?130:118)),solid,open:(p,v)=>smash(p,3e5,v),say,whole:f=>shell(f)<=0?0:min(1,f.armour.cells.reduce((n,c)=>n+(c>0),0)/full[f.i])}):null
  const cov=covers?makeCovers({s,say,chip}):null // what the walls leave on whoever goes through them
  const table=arms?chooser({s,arms,r:dice(seed^0x7c3d),solid,price,full:FULL,wits:drops?.wits,stand,fling:FLING,near:(x,far)=>standsBy(stand,grid,x,placeOf,far)}):null
  function fly(f,o,u,dt){
    if(f.pause>0){f.pause=max(0,f.pause-STEP);dt*=.05} // in a crowd a big hit slows only the clocks of the two who met
    if(!duel&&f.act&&f.act.at>=0){if(s.f[f.act.at].out&&!f.act.chosen)f.act.at=o.i;else o=s.f[f.act.at]} // what was begun is finished on the one it was begun for
    const held=f.heldBy.length>0,v=len(f.v),own=dt*laws.clock(v);if(s.tick%40===f.i*20%40&&v>120)run('clock',v)
    f.wait=max(0,f.wait-own);f.guardWait=max(0,f.guardWait-own);f.down=max(0,f.down-(pow?own*f.rise:own));f.sore=max(0,f.sore-own*EASE);f.handWait=max(0,f.handWait-own);if(f.out&&!duel)f.down=max(1,f.down)
    if(u.guard&&!f.wantGuard&&f.guardWait<=0&&!f.act&&f.down<.35&&!f.hold&&!held){f.guard=0;f.down=0;say('guard',f.x,{by:f.i})}
    if(f.guard>=0){f.guard+=own;if(!u.guard&&f.guard>.1||f.guard>1.1){f.guard=-1;f.guardWait=.28}}
    f.wantGuard=u.guard
    if(s.phase==='fight'&&f.down<=0){if(u.power)cast(f,o,u.power);if(u.stroke&&!f.act&&f.wait<=0&&!f.step&&!held)begin(f,u.stroke,f.hold?.to>=0&&s.f[f.hold.to].side!==f.side?s.f[f.hold.to]:o)
      if(f.hold){if(u.throw)hurlHeld(f,o,u.throw);else if(u.grab===false)letGo(f.hold,'open')}else if(u.grab&&!f.act&&f.handWait<=0&&!f.step&&!held)reach(f,o,u.target!==null&&u.target!==undefined)}
    const d=sub(o.x,f.x),far=len(d);let want=u.move.map(x=>x*(u.boost?pow?BOOST*pow.top(f):BOOST:CRUISE)),pull=u.boost?760:300
    if(arms?.calls(f))want=want.map(x=>x*.5)
    if(f.draw){if(f.down>0||s.phase!=='fight')f.draw=null;else{want=want.map(x=>x*.4);if((f.draw.age+=mild(s,f.i)?own/TELL:own)>=DRAW&&!fri.waits(f)){f.draw=null;cast(f,o,'beam',true)}}}
    const q=f.act;if(q){q.age+=own
      if(!q.live&&q.age>=q.ready){q.live=true;q.until=q.age+.95;say('rush',f.x,{by:f.i,...to(o),tip:q.tip})}
      if(q.live&&q.kind==='grab'&&far<230&&q.age<=q.until){want=add(unit(d).map(x=>x*min(300,30+far*5)),o.v,o.act?.live&&o.act.kind==='grab'?.5:1);pull=2600} // an open hand matches speed, or it cannot close. Two open hands each match half, or they would chase each other faster and faster
      else if(q.live){if(q.age>q.until||far>250){f.act=null;f.wait=.42;f.combo=0;say('miss',f.x,{by:f.i})}else if(far<230){const lead=add(d,o.v,min(.3,far/420));want=add(unit(lead).map(x=>x*min(430,90+far*7)),o.v,.65);pull=2600}}
      else want=want.map(x=>x*.35)}
    if(f.step){const g=sub(f.step.to,f.x),l=len(g);if(l<16||s.time>f.step.until){f.step=null;f.p=o.p.map(x=>x*.6*(f.mass/o.mass));say('arrive',f.x,{by:f.i})}else{want=unit(g).map(x=>x*C*.86);pull=16000;if(s.tick%6===0)run('speed',len(f.p),MASS)}}
    if(cov)pull*=cov.slows(f)
    if(dives&&held)pull*=LOOSE // somebody has you by the arms: less of you is free to push
    // Law: a body flies by pushing air down. High above the towers the air thins, so the climb it can hold fades over the last 40 m and is gone at ROOF.
    if(!s.aloft&&f.x[1]>ROOF-40)want[1]=min(want[1],(ROOF-f.x[1])*3)
    if(f.down>0){f.p=f.p.map(x=>x*exp(-dt*.55));if(!s.aloft)f.p[1]-=f.mass*14*dt}
    else if(!held||len(u.move)>.05||f.step){const w=laws.weight(min(C*.99,len(want))),goal=want.map(x=>x*w*f.mass),g=sub(goal,f.p),l=len(g),room=pull*MASS*(f.crew??1)*dt,most=pow?pow.fly(f,g,room,pull,dt):room;f.p=l<=most?goal:add(f.p,g,most/l)}
    for(const h of s.wells)if(s.time-h.born>laws.seen(len(sub(h.at,f.x)))){const g=sub(h.at,f.x),l=len(g),k=laws.pull(1,l)*(h.by===f.i||pals(h.by,f.i)?.25:1);f.p=add(f.p,unit(g),f.mass*k*dt)}
    f.v=velocity(f);const flat=unit(f.hold?v>15?f.v:f.face:[d[0],d[1]*.35,d[2]]),k=1-exp(-dt*(f.down>0?2:f.hold?6:11));f.face=unit(add(f.face.map(x=>x*(1-k)),flat,k))
    const now=v>343;if(now&&!f.sonic){say('sonic',f.x,{by:f.i,speed:v});run('cone',v);shock(f.x,9e4,f.i)};f.sonic=now||v>320&&f.sonic
    if(!f.was||len(sub(f.x,f.was))>12){f.was=[...f.x];f.pin=0}else if((u.boost||f.act?.live)&&s.tick-f.rub<12)f.pin+=dt
    plough(f,dt)
    if(s.tick%2===0){f.trail.push([...f.x,v]);if(f.trail.length>90)f.trail.shift()}
  }
  function drift(dt){ // loose blocks
    for(let n=L.n-1;n>=0;n--){
      const j=n*3,mode=L.mode[n];if(fri&&mode===fri.CARRIED)continue;L.age[n]+=dt // someone is carrying that one home
      if(mode===1){ // going home
        const h=L.home[n],hx=h%X,hz=floor(h/X)%Z,hy=floor(h/(X*Z)),m=mid(hx,hy,hz),k=1-exp(-dt*(1.4+(whole&&s.phase==='mend'?max(L.age[n],s.time-s.phaseAt):L.age[n])*3.2));for(let q=0;q<3;q++){const was=L.x[j+q];L.x[j+q]+=(m[q]-L.x[j+q])*k;L.v[j+q]=(L.x[j+q]-was)/dt}
        if(hypot(L.x[j]-m[0],L.x[j+1]-m[1],L.x[j+2]-m[2])<.12){if(!grid.cells[h]){grid.cells[h]=L.id[n];touch(h);drop(n)}else if((home.get(h)??h)!==h){const id=grid.cells[h],own=home.get(h);grid.cells[h]=L.id[n];home.delete(h);touch(h);L.id[n]=id;L.home[n]=own;L.age[n]=0}}continue} // someone else is in its place: they trade, and that one goes home next
      if(mode>1){const f=s.f[mode-2],o=foe(f),a=L.age[n]*5+n*2.4,R=5+n%4
        if(L.age[n]<.42){const t=add(f.x,[cos(a)*R,sin(a*.7+n)*3,sin(a)*R]),k=1-exp(-dt*12);for(let q=0;q<3;q++){const was=L.x[j+q];L.x[j+q]+=(t[q]-L.x[j+q])*k;L.v[j+q]=(L.x[j+q]-was)/dt};continue}
        const p=[L.x[j],L.x[j+1],L.x[j+2]],d=sub(o.x,p),aim=unit(add(d,o.v,len(d)/330));for(let q=0;q<3;q++)L.v[j+q]=aim[q]*330+(r()-.5)*24
        f.p=add(f.p,aim,-pane(materialOf(L.id[n]&7))*.9);L.mode[n]=0;L.age[n]=0;if(n%5===0)say('throw',p,{by:f.i})}
      L.v[j+1]-=9.8*1.7*dt
      if(s.wells.length)for(const h of s.wells){const g=[h.at[0]-L.x[j],h.at[1]-L.x[j+1],h.at[2]-L.x[j+2]],l=len(g),k=laws.pull(1,l)*dt*1.5/max(1,l);for(let q=0;q<3;q++)L.v[j+q]+=g[q]*k-L.v[j+q]*dt*(l<14?2.2:0)}
      const nx=L.x[j]+L.v[j]*dt,ny=L.x[j+1]+L.v[j+1]*dt,nz=L.x[j+2]+L.v[j+2]*dt,sp=hypot(L.v[j],L.v[j+1],L.v[j+2])
      if(sp>90&&L.age[n]<1.2&&L.age[n]>.02)for(const o of s.f)if(abs(o.x[0]-nx)<3.2&&abs(o.x[2]-nz)<3.2&&hypot(o.x[0]-nx,o.x[1]-ny,o.x[2]-nz)<3.2&&o.stung!==s.tick&&o.guard<0&&(duel||L.by[n]!==o.i)&&!pals(L.by[n],o.i)){o.stung=s.tick;const m=pane(materialOf(L.id[n]&7));for(let q=0;q<3;q++){const dv=(L.v[j+q]-o.v[q])*.7,g=dv*m*o.mass/(m+o.mass);o.p[q]+=g;L.v[j+q]-=g/m};chip(o,min(3e4,m*sp*sp*.004),[nx,ny,nz],L.by[n]<N?L.by[n]:-1);L.age[n]=1.2;say('pelt',o.x,duel?{by:1-o.i,mat:L.id[n]&7}:{by:L.by[n]<N?L.by[n]:-1,to:o.i,mat:L.id[n]&7})}
      const X1=cx(nx),Y1=cy(ny),Z1=cz(nz)
      if(X1<0||X1>=X||Z1<0||Z1>=Z){L.v[j]*=-.4;L.v[j+2]*=-.4;L.x[j]=min((X/2-.6)*CELL,max((-X/2+.6)*CELL,L.x[j]));L.x[j+2]=min((Z/2-.6)*CELL,max((-Z/2+.6)*CELL,L.x[j+2]));continue}
      const under=ny<=CELL*.5||grid.get(X1,Y1,Z1)
      if(!under){L.x[j]=nx;L.x[j+1]=ny;L.x[j+2]=nz;continue}
      if(abs(L.v[j+1])>9&&L.age[n]<9){if(sp>26&&n%7===0)say('land',[nx,ny,nz],{mat:L.id[n]&7,speed:sp});const b=materialOf(L.id[n]&7).bounce*.55;L.v[j+1]=abs(L.v[j+1])*b*(ny<L.x[j+1]?1:-1);L.v[j]=L.v[j]*.55+(r()-.5)*5;L.v[j+2]=L.v[j+2]*.55+(r()-.5)*5;if(ny<CELL*.5)L.x[j+1]=CELL*.5;continue}
      rest(n)
    }
  }
  // Light has no side. A beam stops at the nearest body on its line, friend or foe.
  function lit(b,p){
    if(duel){const o=s.f[1-b.by];return len(sub(o.x,p))<3.4?o:null}
    let best=null,near=3.4;for(const o of s.f){const a=o.x[0]-p[0],c=o.x[1]-p[1],e=o.x[2]-p[2];if(o.i===b.by||pals(b.by,o.i)||abs(a)>=near||abs(c)>=near||abs(e)>=near)continue;const l=hypot(a,c,e);if(l<near){near=l;best=o}}
    return best
  }
  // An opposing beam may arrive during this step. Inspect only the path to
  // that meeting, before ordinary flight can burn a body farther down the line.
  // A wall or body already in front keeps the ordinary material or guard rule.
  function obstructed(b,travel){
    const start=add(b.from,b.dir,b.head)
    for(const f of s.f)if(f.i!==b.by&&!pals(b.by,f.i)){
      const v=sub(f.x,start),u=max(0,min(travel,dot(v,b.dir)))
      if(len(add(v,b.dir,-u))<3.4)return true
    }
    // Visit every crossed cell, including a thin corner between two probes.
    if(solid(start)||solid(add(start,b.dir,travel)))return true
    const stops=[0,travel]
    for(let k=0;k<3;k++){
      const d=b.dir[k];if(abs(d)<1e-12)continue
      const first=(floor(start[k]/CELL)+(d>0?1:0))*CELL
      for(let u=(first-start[k])/d;u<travel;u+=CELL/abs(d))if(u>0)stops.push(u)
    }
    stops.sort((a,b)=>a-b)
    for(let i=1;i<stops.length;i++)if(stops[i]>stops[i-1]&&solid(add(start,b.dir,(stops[i]+stops[i-1])*.5)))return true
    return false
  }
  function lights(dt){
    const step=C*dt,n=Math.ceil(step/1.5)
    if(kin){kin.cross();kin.step(dt);fri.beams(dt);kin.cross(step,n,obstructed)}
    for(const b of s.beams){
      if(b.done){b.done+=dt;continue}
      if(b.wait)continue // at the meeting place, until the friend's light is there too
      let turned=false;for(let k=0;k<n&&!b.done;k++){b.head+=step/n;const p=add(b.from,b.dir,b.head)
        if(solid(p)){const cost=6*CELL*CELL*materialOf(solid(p)&7).toughness*.5;if(b.energy>cost){b.energy-=cost;smash(p,cost*2.2,b.dir.map(v=>v*60))}else{b.done=dt;break}} // the wall took the last of it
        const o=lit(b,p);if(o&&kin?.caught(b,o))break;if(o){const push=run('beam',b.energy)
          if(ends[run('blow',age8(o.guard),1)]==='spring'){if(turned)break;o.p=add(o.p,b.dir,push*.35);const back=s.f[b.by];say('mirror',o.x,{by:o.i,...to(back),energy:b.energy});if(kin)b.payer??=b.by;b.by=o.i;b.from=[...o.x];b.dir=unit(sub(back.x,o.x));b.head=0;b.born=s.time;b.energy*=MIRROR;turned=true}
          else{const g=o.guard>=0;o.p=add(o.p,b.dir,push*(g?.5:1.7));o.down=g?0:.5;if(!g){o.act=null;steady(o)}const chips=chip(o,(g?6e4:burst)*(b.big??1),b.from,b.by,'light');shock(p,b.energy*.03,b.by);say('burn',o.x,{by:b.by,...to(o),energy:b.energy,chips});b.done=dt}}
        if(b.head>420)b.done=dt}
    }
    s.beams=s.beams.filter(b=>b.done<.5)
    for(const w of s.wells){const age=s.time-w.born;if(s.tick%4===0)for(let k=0;k<9;k++){const d=unit([r()-.5,r()-.5,r()-.5]),q=add(w.at,d,age*7*r()+2);if(solid(q))free(cx(q[0]),cy(q[1]),cz(q[2]),unit(sub(w.at,q)).map(v=>v*12))}
      if(age>w.life){shock(w.at,3.5e6,w.by);for(let n=0;n<L.n;n++){const d=[L.x[n*3]-w.at[0],L.x[n*3+1]-w.at[1],L.x[n*3+2]-w.at[2]],l=len(d);if(l<26)for(let q=0;q<3;q++)L.v[n*3+q]+=d[q]/max(1,l)*(110+90*r())}
        for(const f of s.f){const d=sub(f.x,w.at),l=len(d);if(l<30){f.p=add(f.p,unit(d),MASS*(200-5*l));if(f.i!==w.by&&!pals(w.by,f.i)){f.down=.5;steady(f);chip(f,min(4e5,burst),w.at,w.by)}}}say('collapse',w.at,{by:w.by,energy:3.5e6});w.gone=true}}
    s.wells=s.wells.filter(w=>!w.gone)
  }
  function chips(dt){for(const f of s.f)for(const c of f.chips){c.age+=dt
    if(s.phase==='mend'){const [w,,d]=SHELL,side=cross([0,1,0],f.face),t=add(add(add(f.x,side,(c.cell.x-(w-1)/2)*.24),[0,1,0],(c.cell.y-6)*.24),f.face,(c.cell.z-(d-1)/2)*.24),k=1-exp(-dt*5);c.x=add(c.x,sub(t,c.x),k);c.near=len(sub(t,c.x));continue}
    if(c.still)continue;const V=c.v,P=c.x;if(s.aloft){const k=exp(-dt*1.2);for(let q=0;q<3;q++)P[q]+=(V[q]*=k)*dt;continue} // broken plates hang in the air they carry with them
    V[1]-=16*dt;const x=P[0]+V[0]*dt,y=P[1]+V[1]*dt,z=P[2]+V[2]*dt;if(y<.2||peek(cx(x),cy(y),cz(z))){if(abs(V[1])<4){c.still=true;P[1]=max(.2,P[1])}V[0]*=.5;V[1]=abs(V[1])*.35;V[2]*=.5}else{P[0]=x;P[1]=y;P[2]=z}}}
  // The machine player sees the world a fifth of a second late, like a person does.
  let hands=[];const past=[];const plan=s.f.map(f=>({next:duel?.9:.9+f.i%8*.07,side:1,turn:0,guardUntil:0,high:0,hands:1.5+f.i%5*.3,carry:null}))
  // In a crowd the machine also minds its friends, its hands and the line it fires along.
  function crowdMind(i,m,out,o,far){
    const f=s.f[i],keeper=f.heldBy.length?s.f[f.heldBy[0]]:null
    if(keeper){out.stroke=null;out.guard=false;out.power=null;if(friends(keeper,f))out.move=[0,0,0];else{out.move=unit(sub(f.x,keeper.x));out.boost=true;if(f.charge>price.step&&r()<.012)out.power='step'}return out}
    if(f.hold){ // carry it hard toward something, then throw
      out.stroke=out.power=null;out.guard=false
      if(!m.carry){let way=o.x?unit(add(sub(o.x,f.x),[r()-.5,(r()-.5)*.4,r()-.5],far*.6)):f.face;if(f.hold.to>=0)for(let k=0;k<6;k++){const a=r()*2*PI,w=[cos(a),-.1,sin(a)];if([20,30,40,50].some(d=>solid(add(f.x,w,d)))){way=w;break}}m.carry={way,until:s.time+.45+.6*r()}}
      out.move=m.carry.way;out.boost=true;if(s.time>m.carry.until){out.throw=true;m.carry=null}
      return out
    }
    m.carry=null;let away=[0,0,0]
    for(const q of s.f){if(q===f||q.out||q.i===f.target)continue;const x=f.x[0]-q.x[0],y=f.x[1]-q.x[1],z=f.x[2]-q.x[2],l2=x*x+y*y+z*z;if(l2<196&&l2>1e-6){away[0]+=x/l2*6;away[1]+=y/l2*6;away[2]+=z/l2*6}}
    out.move=unit(add(out.move,away))
    if(out.power==='beam'){const d=unit(sub(o.x,f.x));for(const q of s.f){if(q===f||!friends(q,f)||q.out)continue;const w=sub(q.x,f.x),t=dot(w,d);if(t>0&&t<far+20&&len(add(w,d,-t))<7){out.power=null;break}}}
    if(s.time>m.hands&&f.down<=0&&!f.act){m.hands=s.time+1.2+2*r();if(far<70&&(o.guard>=0||r()<.4)||r()<.12){out.grab=true;out.stroke=out.power=null}}
    return out
  }
  function think(i){
    const old=past[0]??s,f=s.f[i],o=f.target>=0?old.f[f.target]:foe(f),m=plan[i],d=sub(o.x,f.x),far=len(d),n=unit(d),side=cross([0,1,0],n),out={move:[0,0,0],boost:false,stroke:null,guard:s.time<m.guardUntil,power:null}
    if(s.phase!=='fight')return {...out,move:add([0,0,0],unit([f.home[0]-f.x[0],f.home[1]-8-f.x[1],-(f.x[2]-f.home[2])]),min(1,len(sub([f.home[0],f.home[1]-8,f.home[2]],f.x))/30))}
    if(o.i===-1){const a=s.time*.25+i*2.4;return {...out,move:unit(add(sub(add(f.home,[cos(a)*30,sin(a*.7)*12,sin(a)*30]),f.x),[0,0,0])).map(x=>x*.4)}} // at peace: a slow turn about home
    if(s.time>m.turn){m.turn=s.time+.7+1.6*r();m.side=r()<.5?-1:1;m.high=24+80*r()}
    let g=add(side.map(x=>x*m.side*.85),n,far>78?1.2:far<34?-.7:.3);g=add(g,[0,1,0],max(-.8,min(.8,(m.high-f.x[1])*.03)));out.move=unit(g);out.boost=far>85||o.live&&far<120
    const soft=mild(s,i)
    if(o.live&&s.time>m.guardUntil&&far<95&&!f.act){if(r()<(soft?.055/PACE:.055))m.guardUntil=s.time+.12+.25*r()}
    if(soft&&(s.f[o.i]?.down>0))m.next=max(m.next,s.time+HOLD) // it lets you get up
    if(s.time>m.next&&f.down<=0){let k=r();m.next=soft?s.time+(.32+.75*r())*PACE:s.time+.32+.75*r();if(soft&&k<.22&&s.time<(m.lull??0))k=1 // its beam is put away, so it comes in with a blade
      if(f.charge>price.beam&&k<.22){out.power='beam';m.lull=s.time+LULL}else if(f.charge>price.well&&k<.36&&far<110)out.power='well';else if(f.charge>price.hurl&&k<.5&&far<130)out.power='hurl';else if(f.charge>price.step&&k<.6&&far>50)out.power='step'
      else if(far<210){const w=['up','down','right','left','circle','triangle','zed'][floor(r()*7)],t=.06+.2*r();out.stroke={up:[[0,0,0],[0,1,t]],down:[[0,1,0],[0,0,t]],right:[[0,0,0],[1,0,t]],left:[[1,0,0],[0,0,t]],circle:Array.from({length:21},(_,k)=>[cos(k/10*Math.PI),sin(k/10*Math.PI),t*k/20]),triangle:[[0,0,0],[.5,.9,t/3],[1,0,t*.66],[0,0,t]],zed:[[0,1,0],[1,1,t/3],[0,0,t*.66],[1,0,t]]}[w]}}
    return care(i,handy&&!(dives&&duel)?crowdMind(i,m,out,o,far):out,old)
  }
  // Held light, drawn light and friends: every machine minds these the same careful way, whoever taught it to fight.
  // A rival who is easing off, or who has somebody new in front of it, keeps bearing and the hardened fist to itself: both would take back the room it gives you.
  const care=(i,out,old=past[0]??s)=>{const o=kin?fri.mind(i,plan[i],kin.mind(i,plan[i],chi.mind(i,plan[i],out,old),old),old):out;return pow&&!mild(s,i)&&!out.light?pow.mind(i,plan[i],o,old):o}
  function rounds(){
    if(s.phase==='fight'){for(const f of s.f){
      if(f.out||!duel&&!f.bitten&&(s.tick+f.i)%16)continue
      f.bitten=false;if(!brokenArmour(f)||f.within>=0)continue
      fri?.broken(f)
      f.out=true;f.down=3;s.total.out++;const up=new Set();for(const o of s.f)if(!o.out)up.add(o.side)
      const by=duel?1-f.i:f.hurtBy;if(!duel){f.act=null;say('out',f.x,{by,to:f.i,side:f.side})}
      if(up.size>=(s.sides.length>1?2:1)){shock(f.x,6e5,by);continue} // a body that is out rests where it falls until the city mends
      const side=[...up][0]??-1,hero=duel||by>=0&&!s.f[by].out&&s.f[by].side===side?by:s.f.find(o=>!o.out)?.i??-1
      s.phase='slow';s.phaseAt=s.time;if(side>=0){s.wins[side]++;s.easy=ease(s.easy,ending(s,side))}s.winner=side;say('win',f.x,duel?{by:hero,energy:2e7}:{by:hero,to:f.i,side,energy:2e7});shock(f.x,3e6,hero);s.beams=[];kin?.clear();chi?.clear();pow?.clear();fri?.clear();for(const w of s.wells)w.born=s.time-w.life+.01;break}}
    else if(s.phase==='slow'&&s.time-s.phaseAt>(whole?.3:.95)){s.phase='mend';s.phaseAt=s.time;for(const f of s.f){f.out=false;f.flung=null;f.hurtBy=-1}for(const h of [...s.holds])letGo(h,'mend');s.falling=[];due.fill(0);say('mend',[0,40,0]);s.shocks=[]}
    else if(s.phase==='mend'){
      let sent=0;for(const q of s.slabs)while(q.blocks.length&&sent++<150){if(!shed(q,q.blocks.length-1,spot(q,q.blocks.at(-1).o),[0,0,0],1))break}s.slabs=s.slabs.filter(q=>q.blocks.length)
      for(let n=0;n<L.n;n++)if(L.mode[n]!==1){L.mode[n]=1;L.age[n]=0}
      for(const [i,h] of home){if(sent++>150||L.n>=ROOM)break;const id=grid.cells[i];if(!id){home.delete(i);continue}const x=i%X,z=floor(i/X)%Z,y=floor(i/(X*Z));free(x,y,z,[0,0,0],1);L.home[L.n-1]=h}
      s.cracks.length=0
      for(const f of s.f){f.down=0;f.act=null;f.chips=f.chips.filter(c=>{if(c.near<.25||c.age>30||s.time-s.phaseAt>(whole?3.1:6)){f.armour.set(c.cell.x,c.cell.y,c.cell.z,c.id);return false}return true})}
      if(!L.n&&!s.slabs.length&&!home.size&&s.f.every(f=>!f.chips.length)&&s.time-s.phaseAt>1.2&&(!arms||arms.done())){s.phase='fight';s.round++;for(const f of s.f){f.charge=8e6;f.combo=0;f.wait=.6;f.sore=0}for(const m of plan)m.next=s.time+1;say('ready',[0,60,0])}
    }
  }
  // Everyone faces the nearest standing foe. A chosen one is kept until another is clearly closer, so no eye flickers.
  function aim(){
    for(const f of s.f){let best=-1,near=Infinity;for(const o of s.f){if(o.side===f.side||o.out||o.within>=0)continue;const x=o.x[0]-f.x[0],y=o.x[1]-f.x[1],z=o.x[2]-f.x[2],l=(x*x+y*y+z*z)*(o.i===f.target?.5:1);if(l<near){near=l;best=o.i}}
      if(best>=0)f.target=best;else if(f.target>=0&&s.f[f.target].side===f.side)f.target=-1}
  }
  function step(inputs){
    s.events=[];s.tick++
    const goal=s.hold>0?.05:s.phase==='slow'?.22:s.linger>0?SLOWLY:1;if(s.linger>0)s.linger-=STEP;s.pace+=(goal-s.pace)*(goal<s.pace?.5:.16);s.hold=max(0,s.hold-STEP)
    const dt=STEP*s.pace;s.time+=dt
    past.push({f:s.f.map(f=>({i:f.i,x:f.x,v:f.v,live:!!f.act?.live,guard:f.guard,draw:!!f.draw,gather:!!f.gather}))});if(past.length>24)past.shift()
    if(!duel)aim()
    s.flown=s.f.map((_,i)=>!!inputs?.[i]) // whose hands came in from outside: a friend can fly a body that keeps its machine (ease.mjs)
    const u=hands=s.f.map((_,i)=>inputs?.[i]?clean(inputs[i],N,i):typeof s.minds[i]==='function'?clean(s.minds[i].who?care(i,s.minds[i](s,i)):s.minds[i](s,i),N,i):s.minds[i]?clean(think(i),N,i):still)
    if(!duel)for(const f of s.f)if(Number.isInteger(u[f.i].target))f.target=u[f.i].target
    if(s.lift)for(const f of s.f){const w=u[f.i];u[f.i]={...w,move:unit([w.move[0]*.4,1,w.move[2]*.4]),boost:true,gather:false}} // leaving: everyone climbs, and everything else goes on
    if(dives)for(const f of s.f){const e=foe(f);if(!s.minds[f.i]||s.flown[f.i]||s.phase!=='fight'||e.i<0)continue
      const w=takedown({f,o:e,far:apart(f,e),time:s.time,m:plan[f.i],r,out:u[f.i],foes:true});if(w!==u[f.i])u[f.i]=clean(w,N,f.i)}
    if(table)for(const f of s.f)if(s.minds[f.i]&&!s.flown[f.i]){const e=foe(f),w=table.hands(f,e.i<0?e:past[0]?.f[e.i]??e,plan[f.i],u[f.i]);if(w!==u[f.i])u[f.i]=clean(w,N,f.i)}
    if(kin){hands=[...u];kin.hands(u);fri.hands(u);chi.hands(u);pow?.hands(u)}
    if(arms)for(const f of s.f){if(u[f.i].let)arms.open(f);arms.hear(f,u[f.i].call)}
    if(s.holds.length)joints(dt)
    for(const f of s.f)if(!(f.within>=0))fly(f,foe(f),u[f.i],dt)
    cov?.step(dt) // before two bodies can become one: they shake it off first
    pow?.step(dt);chi?.step(dt);fri?.step(dt) // presence first, so the aura draws the light that is outside now
    arms?.step(dt)
    meet()
    catches()
    bump()
    lights(dt)
    for(const q of s.shocks)ringOut(q);s.shocks=s.shocks.filter(q=>s.time-q.born<1.4)
    if(s.aloft&&s.aloft.reach>BOUND)s.aloft.reach=max(BOUND,s.aloft.reach-NEARER*dt)
    if(s.tick%4===0&&s.phase!=='mend')hang();if(s.phase!=='mend'){release();tip(dt)}
    drift(dt);chips(dt);rounds();return s
  }
  const sum=g=>{let n=0;for(let i=0;i<g.length;i++)if(g[i])n++;return n}
  const mix=(h,v)=>Math.imul(h^(v|0),16777619)>>>0,cityPrint=()=>{let h=2166136261;for(let i=0;i<grid.cells.length;i++)if(grid.cells[i])h=mix(mix(h,i),grid.cells[i]);return h}
  return {s,step,shell,get hands(){return hands}, // what each one asked for on this step
    blocks:()=>sum(grid.cells)+L.n+s.slabs.reduce((n,q)=>n+q.blocks.length,0),spot,city:cityPrint,cell:mid,origin,
    print(){let h=cityPrint();for(const f of s.f)for(const v of [...f.x,...f.p,f.charge])h=mix(h,Math.round(v*1e3));for(let n=0;n<L.n*3;n++)h=mix(h,Math.round(L.x[n]*1e3));if(cov)h=cov.print(mix,h);return arms?arms.print(mix,h):h},
    drop(){for(const h of [...s.holds])letGo(h,'open');kin?.clear();fri?.clear()},arms:()=>arms,covers:()=>cov,within:i=>stand.length&&s.f[i]&&!s.f[i].hold?standsBy(stand,grid,s.f[i].x,placeOf):null,why:i=>table?table.why(i):null,knows:i=>table?table.knows(i):[],look:()=>kin?kin.look():[],feel:()=>chi?chi.look():null,might:()=>pow?pow.look():null,together:()=>fri?fri.look():null,deed:(i,j,worth)=>fri?.deed(s.f[i],s.f[j],worth),leave:(i,j)=>fri?.leave(s.f[i],s.f[j])??false,tug:(i,j)=>fri?.pull(s.f[i],s.f[j])??0, // every hand opens: call it before moving a body by hand
    forget(){past.length=0;chi?.forget();table?.forget();for(const m of plan){m.next=s.time+.3;m.guardUntil=0;m.turn=0;m.fill=0;m.busy=null;m.carry=null}}, // after a change of place, nobody aims at where the other one was
    throw(i,v){const f=s.f[i];f.p=body({mass:f.mass,v}).p;f.v=[...v];f.down=1.2},
    tallest(){for(let y=Y-1;y>=0;y--)for(let k=0;k<X*Z;k++)if(grid.cells[k+X*Z*y])return y;return 0},
    pull:(x,y,z)=>free(x,y,z,[0,1,0]),
    fell(y){for(let q=y;q<y+2;q++)for(let z=0;z<Z;z++)for(let x=0;x<X;x++)if(grid.get(x,q,z))free(x,q,z,[(r()-.5)*30,2,(r()-.5)*30])}}
}
