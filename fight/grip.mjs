// A hand on what the town is made of (grip.law.mjs has the spring). In a running fight it reads who pulls and where they look.
//
//   const grip=makeGrip(w);  grip.hands(u) before will.hands,  grip.step(dt) before the pieces fall
//
// What it keeps: f.grip {state, at, dir0, age, piece, far, wide, low, c, t, w}. Everything else is scratch paper.
// Rule: look at stone and pull, and the stone comes. Look at the one you fight and it is them, as before (will.mjs). How long you dig says how much
// comes loose: tug early and it is a lump, go on and the whole of it breaks off at its foot. No clock and no dice.
import {keep as keep_} from './kept.mjs'
import {KNOCK,aims} from './knock.mjs'
import {GRIP,STATES,comes,costs,drags,leaves,far0,next,poseOf,quick,spring,sways,tiltOf,tugs,wants} from './grip.law.mjs'
const {hypot,max,min,floor}=Math,CLOSE=.93,MOST=26e3,LEAST=2e5,SENDS=62,FIRM=30 // CLOSE: cos 21°, that is them you look at. MOST: blocks in one piece (measured, README). SENDS: m/s that a push adds to something light. FIRM: m/s of a hit that breaks pieces off what you hold
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(...a)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],flat=v=>{const l=hypot(v[0],v[2]);return l>1e-6?[v[0]/l,0,v[2]/l]:[1,0,0]}
export function makeGrip(w){
  const {s,CELL,X,Y,Z,home,touch,mid,solid,spot,massOf,tough,say,foe,pals,thing=()=>null,pace=()=>1,reach=165}=w,grid=s.grid,XZ=X*Z
  let marks=null,list=null,mark=0 // scratch paper: the mark only counts up, so nobody has to copy it
  const cellOf=p=>[floor(p[0]/CELL+X/2),floor(p[1]/CELL),floor(p[2]/CELL+Z/2)],six=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]
  const placeOf=i=>{const y=i/XZ|0,q=i-y*XZ,z=q/X|0;return [q-z*X,y,z]}
  function paper(){marks??=new Uint32Array(grid.cells.length);list??=new Int32Array(grid.cells.length);return ++mark}
  // Everything joined to this block, not below row `low`, not farther than `wide` blocks. 0 when there is more than one piece may be.
  function joined(at,low,wide,most){
    const cells=grid.cells,m=paper(),r2=wide*wide;let n=1;list[0]=grid.at(...at);marks[list[0]]=m
    for(let h=0;h<n;h++){const [x,y,z]=placeOf(list[h]);for(const [a,b,c] of six){const p=x+a,q=y+b,r=z+c;if(q<low||p<0||r<0||p>=X||q>=Y||r>=Z)continue;const i=p+X*(r+Z*q);if(!cells[i]||marks[i]===m)continue;if(wide<1e9&&Math.pow((p-at[0]),2)+Math.pow((q-at[1]),2)+Math.pow((r-at[2]),2)>r2)continue;if(n>=most)return wide<1e9?n:0;marks[i]=m;list[n++]=i}}
    return n
  }
  // The foot is the lowest row where it stands by itself: a tower, and not the whole quay with everything on it.
  function whole(at){for(const low of [1,2,3,5,8,12]){if(low>at[1])break;const n=joined(at,low,Infinity,MOST);if(n)return n}return 0}
  function tears(f,at,wide){
    if(s.slabs.length>=16)return null
    const cells=grid.cells,all=wide===Infinity,n=all?whole(at):joined(at,1,wide,1500);if(n<4)return null
    const own=list.slice(0,n),m=mark;let bill=0
    const edge=[];for(const i of own){const [x,y,z]=placeOf(i),id=cells[i]&7;let open=false;for(const [a,b,c] of six){const o=grid.get(x+a,y+b,z+c);if(!o||marks[grid.at(x+a,y+b,z+c)]===m)continue;bill+=CELL*CELL*min(tough(o&7),tough(id));open=true}if(open)edge.push(x,y,z)}
    if(bill>f.charge){say('strain',f.x,{by:f.i,mat:cells[own[0]]&7,energy:bill});return null}
    f.charge-=bill;s.total.paid+=bill;s.total.heat+=bill
    const mean=[0,0,0];let low=Y,high=0;for(const i of own){const p=placeOf(i),q=mid(...p);low=min(low,p[1]);high=max(high,p[1]);for(let k=0;k<3;k++)mean[k]+=q[k]/n}
    const blocks=[];let mass=0;for(const i of own){const b={id:cells[i],home:home.get(i)??i,o:sub(mid(...placeOf(i)),mean)};mass+=massOf(b.id&7);blocks.push(b);cells[i]=0;home.delete(i);touch(i)}
    for(const v of edge)s.cracks.push(v)
    const way=flat(f.face),q={at:mean,v:[0,0,0],way,axis:cross([0,1,0],way),angle:0,spin:0,tall:max(8,(high-low+1)*CELL),blocks,age:0,full:n,few:3,torn:true,hands:[],by:f.i,clear:s.time+.6,mass};s.slabs.push(q)
    const foot=[mean[0],low*CELL,mean[2]];say('tear',mean,{by:f.i,mat:blocks[0].id&7,blocks:n,energy:bill});if(all&&n>=120)say('topple',foot,{by:f.i,blocks:n,mat:blocks[0].id&7,tall:q.tall});return q
  }
  function holds(f,q,dir){
    if(!q.torn){q.torn=true;q.hands=[];q.mass=q.blocks.reduce((m,b)=>m+massOf(b.id&7),0)}
    const c=[0,0,0];let wide=0,low=0;for(const b of q.blocks)for(let k=0;k<3;k++)c[k]+=b.o[k]/q.blocks.length;for(const b of q.blocks){const d=sub(b.o,c);wide=max(wide,hypot(d[0],d[2])+.45*Math.abs(d[1]));low=max(low,-d[1])}
    q.hands.push(f.i);q.by=f.i;const far=len(sub(spot(q,c),f.x));f.act=null
    Object.assign(f.grip,{piece:q,c,wide,low,held:0,far:far0(far,wide),t:tiltOf(q.way,q.angle),w:tiltOf(q.way,q.spin)});say('grab',f.x,{by:f.i,to:-1,blocks:q.blocks.length,mass:q.mass})
  }
  // How far away the place is that you look at: them, when they stand on that line, or the first wall, or as far as a throw is seen.
  // Never a place before it, or it would come back at you.
  function sees(f,dir,at){const least=max(6,dot(sub(at,f.x),dir)+10);let far=least;for(;far<GRIP.reach;far+=1)if(solid(add(f.x,dir,far)))break;const o=foe(f);if(o.i>=0&&!o.out){const d=sub(o.x,f.x),l=dot(d,dir);if(l>least&&l<far&&len(add(d,dir,-l))<max(4,l*.06))far=l}return max(least,min(far,130))}
  // Your own weight against its weight: you go the other way when it leaves your hand. Feet hold most of it.
  function back(f,q,dir){const more=f.onFoot?len(q.v):max(0,dot(sub(q.v,f.v),dir)),k=min(KNOCK.kick,q.mass*more/f.mass)*(f.onFoot?1-KNOCK.feet:1);f.p=add(f.p,dir,-f.mass*k)}
  // Off it goes along your look: you give it its swing and your throw, and your own speed stays in it.
  function gives(f,q,g,more){const own=f.onFoot?null:f.v,w=len(own?sub(q.v,own):q.v)+more,s=own?leaves(own,g.dir,w):w,v=aims({eye:f.x,look:g.dir,far:sees(f,g.dir,spot(q,g.c)),from:spot(q,g.c),speed:s||w,g:GRIP.g});return s?v:add(v,own)}
  function opens(f,why){ // whatever it does now, it goes on doing
    const g=f.grip,q=g?.piece;if(!q)return;g.piece=null
    q.hands=q.hands.filter(i=>i!==f.i);q.clear=s.time+.6;q.age=0;q.firm=0;q.by=f.i;q.spin=dot([g.w[0],0,g.w[1]],q.way);f.opened=s.time
    if(g.dir&&why==='open'&&len(f.onFoot?q.v:sub(q.v,f.v))>14){q.v=gives(f,q,g,0);back(f,q,g.dir)} // the speed of the swing, and the line you look along
    const sp=len(q.v);if(sp>14)say('fling',q.at,{by:f.i,to:-1,energy:min(2e7,.5*q.mass*sp*sp),speed:sp,blocks:q.blocks.length});else say('slip',f.x,{by:f.i,to:-1,why})
  }
  // What the look falls on: a piece in the air, a thing that stands there, or the wall.
  function finds(f,dir){
    let far=2;for(;far<GRIP.reach;far+=1)if(solid(add(f.x,dir,far)))break
    let best=null,least=Infinity;for(const q of s.slabs){if(q.hands?.length||!q.blocks.length)continue;const d=sub(q.at,f.x),l=dot(d,dir);if(l<3||l>min(GRIP.reach,far+8))continue;const off=len(add(d,dir,-l)),room=max(5,min(26,q.tall*.5));if(off<room&&off/room<least){least=off/room;best=q}}
    for(const o of s.f){if(o===f||o.out||o.within>=0||o.side===f.side||pals(f.i,o.i))continue;const d=sub(o.x,f.x),l=len(d);if(l<reach&&l<far+12&&dot(d,dir)/max(l,1e-6)>CLOSE)return {them:true}}
    if(best)return {piece:best}
    if(far>=GRIP.reach){ // nothing on the line itself: whatever is nearest to it
      const side=flat([-dir[2],0,dir[0]]),up=cross(side,dir);for(const a of [.05,.1])for(let k=0;k<8;k++){const w=add(add(dir,side,a*[1,0,-1,0,.7,-.7,.7,-.7][k]),up,a*[0,1,0,-1,.7,.7,-.7,-.7][k]);for(let l=4;l<GRIP.reach*.7;l+=1){const p=add(f.x,w,l);if(solid(p)){const at=cellOf(p);if(at[1]>=1&&grid.get(...at))return {at,p};break}}}
      return null
    }
    const at=cellOf(add(f.x,dir,far));return at[1]>=1&&grid.get(...at)?{at,p:add(f.x,dir,far)}:null
  }
  function hands(u){
    for(const f of s.f){
      const x=u[f.i],down=x.pull===true&&!!x.gaze,g0=f.grip??null
      if(!g0&&!down){if(x.push===true&&s.time-(f.opened??-9)<.5)u[f.i]={...x,push:false};continue} // the long hand pushes when it opens. What you swung goes by its own speed
      const may=s.phase==='fight'&&!(f.down>0)&&!f.out&&!(f.within>=0)&&!f.hold&&!f.star&&!f.heldBy.some(i=>!pals(i,f.i))&&f.charge>=LEAST&&!x.placing
      if(!g0&&f.gripless){if(down)continue;f.gripless=false}
      const was=g0?.state??STATES.free,free=was===STATES.free,hit=down&&may&&free?finds(f,x.gaze):null
      if(hit?.them){f.gripless=true;continue} // this press is for them, until you let go
      const g=g0??{state:STATES.free,at:null,dir0:null,age:0,piece:null}
      const ready=was===STATES.digs&&(g.age>=GRIP.whole||g.age>.1&&tugs(g.dir0,x.gaze??g.dir0)),kept=!!g.piece&&g.piece.blocks.length>3&&g.piece.hands.includes(f.i)&&s.slabs.includes(g.piece)
      const now=next(was,{down,may,found:free?!!hit:was===STATES.digs&&!!grid.get(...g.at),loose:!!hit?.piece,ready,kept})
      if(was===STATES.free&&now===STATES.free){f.grip=null;continue}
      f.grip=g;g.state=now;if(x.gaze)g.dir=[...x.gaze]
      if(was===STATES.free){g.age=0;g.dir0=[...x.gaze];if(now===STATES.holds)holds(f,hit.piece,x.gaze);else{g.at=hit.at;const t=thing(hit.p,f.i);if(t){holds(f,t,x.gaze);g.state=STATES.holds}else say('groan',hit.p,{by:f.i,blocks:40,mat:grid.get(...hit.at)&7})}}
      else if(was===STATES.digs&&now===STATES.holds){const q=tears(f,g.at,comes(g.age));if(q)holds(f,q,g.dir);else g.state=STATES.spent}
      else if(was===STATES.digs&&now===STATES.free&&g.age>.05&&may){const q=tears(f,g.at,comes(g.age));if(q){const back=sub(f.x,q.at),l=len(back),v=min(34,l*.9),n=[back[0]/l*v,back[1]/l*v+7,back[2]/l*v];f.charge=max(0,f.charge-costs(q.mass,q.v,n,0));q.v=n}} // a short press: it comes to you by itself
      else if(was===STATES.holds&&now!==STATES.holds)opens(f,down?'lost':'open')
      else if(now===STATES.holds&&x.push===true){const q=g.piece,v=gives(f,q,g,SENDS*Math.pow((quick(q.mass)/GRIP.fast),.6)),J=max(costs(q.mass,q.v,v,0),f.onFoot?0:costs(q.mass,sub(q.v,f.v),sub(v,f.v),0));if(J<=f.charge){q.v=v;back(f,q,g.dir);f.charge-=J;s.total.paid+=J;s.total.heat+=J}opens(f,'sent');g.state=STATES.spent}
      if(g.state===STATES.free)f.grip=null
      u[f.i]={...x,pull:false,push:false}
    }
  }
  function step(dt_){
    for(const f of s.f){const g=f.grip;if(!g)continue
      const dt=dt_*(g.piece?pace(g.piece.at):1) // what hangs in a slow place hangs on a slow spring
      if(g.state===STATES.digs){g.age+=dt;continue}
      const q=g.piece;if(g.state!==STATES.holds||!q||!q.blocks.length)continue
      g.age+=dt;g.held+=dt;q.firm=g.held<.4?1e9:FIRM;g.far=wants(g.far,g.wide,dt)
      const at=spot(q,g.c),to=add(f.x,g.dir,g.far);to[1]=max(to[1],g.low+4) // it hangs over the street and does not drag in it
      const own=f.onFoot?null:f.v,v=own?add(spring(at,sub(q.v,own),to,q.mass,dt),own):spring(at,q.v,to,q.mass,dt),J=costs(q.mass,q.v,v,v[1]*dt)+(own?drags(q.mass,len(v),dt):0) // the hand flies with you, so it pulls from where you are going. On your feet it stands in the world
      if(J>f.charge){f.charge=0;opens(f,'dim');g.state=STATES.spent;continue}
      f.charge-=J;s.total.paid+=J;s.total.heat+=J
      const a=[0,1,2].map(k=>(v[k]-q.v[k])/dt);[g.t,g.w]=sways(g.t,g.w,a,q.mass,q.tall,dt)
      const p=poseOf(g.t,q.way);q.way=p.way;q.axis=cross([0,1,0],q.way);q.spin=dot([g.w[0],0,g.w[1]],q.way);q.angle=p.angle-q.spin*dt // the fall adds this step's turn (arena.mjs, tip)
      q.v=[v[0],v[1]+GRIP.g*dt,v[2]] // and takes this much off for its weight
    }
  }
  return keep_({hands,step,finds},()=>({set:[],held:[s]}),()=>{})
}
