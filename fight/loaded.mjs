// The loaded hand: what the seconds do that Slow and Hold it took (clocks.mjs), and where they go.
//
// Rule: whoever is slowed lends the rest of each step to whoever slowed them. The books are seconds.mjs, and nothing else may write in them.
// Rule: the next heavy blow gives all of them away at once. A light one keeps them, and so does one that meets a guard.
//       a wall     it goes through years: glass falls first, bronze stands longest. What holds nothing up any more comes down the city's own way.
//       somebody   they are never made older. A push that would have lasted so many seconds comes in one moment.
// Rule: a fighter does as much in a second as a wall in forty years. That is all YEARS means: the books count the second, the wall reads it as years.
// Rule: no block is lost. What crumbles is loose, and goes home when the town mends.
// Mass: which one of two equal blocks goes first is a number made from where it is. No page, no clock on the wall, no dice of the fight.
import {books,lend,give,home,held,room,sum,GRAIN,HAND,WALL,LOOSE} from './seconds.mjs'
const {min,max,hypot,floor,cbrt,sqrt}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2]),unit=(a,or=[0,0,1])=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:or}
export const YEARS=40,PASS=1.5,STAIN=40 // years of a wall in one second, s it takes to go through them all, s the mark is kept
export const LIFE=Object.freeze([60,70,50,15,420,90,260,2]) // years a block of each material stands with nobody to look after it: glass falls out of its frame, wood rots, paper goes first, bronze last, steel rusts, stone wears
export const PUSH=Object.freeze({each:15,most:200,down:.35,more:.06,longest:1.3}) // m/s for one second, m/s at most, s down, s more for each second, s at most
export const reach=S=>3.4+3*cbrt(max(0,S)) // m round the blow. A second is the same second whether few blocks share it or many
/** How old the wall is there. S: seconds given, d: m from the blow. */
export const older=(S,d)=>{const R=reach(S);return d>=R?0:S*YEARS*(1-Math.pow((d/R),2))}
const LIGHT=['jab','cross','knee','hook','pass'],mix=i=>{let n=Math.imul(i^0x5bd1e995,0x27d4eb2d);n^=n>>>15;n=Math.imul(n,0x85ebca6b);n^=n>>>13;return (n>>>0)/4294967296},ease=k=>{k=min(1,max(0,k));return k*k*(3-2*k)}
export function makeLoaded({s,T,say,solid,free,grid,foes,STEP=1/120,MASS=400}){
  T.secs=books(s.f.length);T.walls=[];T.part=s.f.map(()=>0);const B=()=>T.secs
  const whole=(at,n)=>{T.part[at]+=n;const k=floor(T.part[at]+1e-9);T.part[at]-=k;return k}
  // Everybody who was slow in this step pays that into the hand that slowed them. p: whose place it was.
  function takes(o,p,dt){const n=whole(o.i,dt*GRAIN*(1-(o.clock??1)));if(n&&lend(B(),p.by,o.i,n)<n)p.full=true}
  // All the loose stones and falling walls in one place. some: how many bodies they are like.
  function stones(p,k,dt){if(!(p.some>0))return;p.part=(p.part??0)+dt*GRAIN*k*p.some;let n=floor(p.part+1e-9);p.part-=n;n=min(255,n);if(n&&lend(B(),p.by,LOOSE,n)<n)p.full=true}
  const blow=f=>{const a=f.act,h=f.fist;return a?.live&&a.kind==='strike'&&a.shape!=='tap'?'blade':h?.move&&h.phase==='live'&&!h.hit&&!LIGHT.includes(h.move)?h.move:null}
  // A heavy blow with nobody there and a wall in its way.
  function walls(f,dt){
    const how=held(B(),f.i)>=GRAIN/2?blow(f):null;if(!how||f.out||f.within>=0)return
    const o=f.target>=0?s.f[f.target]:null,sp=len(f.v),far=3.6+sp*dt*1.6;if(foes(f).some(o=>len(sub(o.x,f.x))<5.6))return
    const way=how==='slam'||how==='spike'?[0,-1,0]:how!=='blade'?f.fist.way:sp>14?unit(f.v):f.ahead??(o&&len(sub(o.x,f.x))<40?unit(sub(o.x,f.x)):f.face)
    for(let d=1;d<=far;d+=.7){const x=add(f.x,way,d);if(!solid(x))continue;if(floor(x[1]/grid.cell)<1)return;ages(f,x,way);return} // the ground is not anybody's to make old
  }
  function ages(f,x,way){
    const n=give(B(),f.i,WALL,HAND),S=n/GRAIN,R=reach(S),{X,Y,Z,cell}=grid,c=[floor(x[0]/cell+X/2),floor(x[1]/cell),floor(x[2]/cell+Z/2)],r=Math.ceil(R/cell),list=[]
    for(let y=max(1,c[1]-r);y<=min(Y-1,c[1]+r);y++)for(let z=max(0,c[2]-r);z<=min(Z-1,c[2]+r);z++)for(let q=max(0,c[0]-r);q<=min(X-1,c[0]+r);q++){const id=grid.get(q,y,z);if(!id)continue
      const i=grid.at(q,y,z),d=hypot((q+.5-X/2)*cell-x[0],(y+.5)*cell-x[1],(z+.5-Z/2)*cell-x[2]),life=LIFE[id&7]*(.7+.6*mix(i)),old=older(S,d);if(old>life)list.push([life/old,i])}
    list.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const w={at:x,by:f.i,way:[...way],S,R,t:0,due:list.map(q=>q[0]),cell:list.map(q=>q[1]),next:0};T.walls.push(w);if(T.walls.length>6)T.walls.shift()
    say('slow',x,{by:f.i,part:'years',count:S,years:S*YEARS,wide:R,blocks:list.length})
  }
  function pass(dt){for(const w of T.walls){w.t+=dt;const g=ease(w.t/PASS),{X,Z}=grid;let n=0
    while(w.next<w.due.length&&w.due[w.next]<=g&&n<30){const i=w.cell[w.next],z=floor(i/X)%Z,y=floor(i/(X*Z)),x=i%X,a=mix(i+77),b=mix(i+191)
      if(grid.cells[i]&&!free(x,y,z,[(a-.5)*5-w.way[0]*2,-1-b*2,(b-.5)*5-w.way[2]*2])){if(w.t>PASS+3)w.next=w.due.length;break}w.next++;n++}}
    if(T.walls.some(w=>w.t>STAIN))T.walls=T.walls.filter(w=>w.t<=STAIN)}
  // After everything was settled: whom did it hit?
  function hits(){for(const e of s.events){if(e.type!=='hit'&&e.type!=='sunder'||!(e.by>=0)||!(held(B(),e.by)>=GRAIN/2)||e.shape==='tap'&&!e.fist||LIGHT.includes(e.fist))continue
    const f=s.f[e.by],o=s.f[e.to??1-e.by];if(!o||o===f||o.out)continue;const S=give(B(),f.i,o.i,HAND)/GRAIN,v=min(PUSH.most,S*PUSH.each),off=unit(sub(o.x,f.x),f.face),way=unit(len(o.v)>8&&dot(o.v,off)>0?o.v:off)
    o.p=add(o.p,[way[0],way[1]+.12,way[2]],o.mass*v);o.down=max(o.down,min(PUSH.longest,PUSH.down+PUSH.more*S));say('slow',e.at,{by:f.i,to:o.i,part:'push',count:S,way,speed:v,energy:.5*o.mass*v*v})}}
  return {takes,stones,pass,hits,held:i=>held(B(),i)/GRAIN,walls:()=>T.walls,full:i=>room(B(),i)<=0,sum:()=>sum(B()),
    step(dt){for(const f of s.f)walls(f,dt);pass(dt)},
    home(i){for(const f of s.f)if(i===undefined||f.i===i)home(B(),f.i)},
    // The same fight in another arena: the books go along, the walls stay where they are.
    hand(other){other.gets(structuredClone(T.secs));T.secs=books(s.f.length);T.walls=[]},gets(b){T.secs=b},
    print(m){B().hand.forEach(m);B().own.forEach(m);m(B().wall);for(const w of T.walls){m(w.next);m(w.t)}}}
}
