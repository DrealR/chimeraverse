// The people who live here. Who they are, what they notice, what they feel, where they go and what they say.
//
//   const folk=makeFolk({town,seed:7});  after every step of the fight: folk.tick(s)     folk.S is everything there is to know
//
// Rule: ten times a second each of them notices what really happened. Light is seen at once. Sound walks to them at the speed of sound, and they turn when it arrives.
// Rule: three feelings, whole numbers from 0 to 255 (fear, wonder, courage). They pass to whoever stands next to you, always a little weaker, and they fade. So a street can never frighten itself for ever.
// Rule: nobody is hurt. A stone or a fighter that comes close makes them jump aside, and where the ground goes they are pulled to where it still is.
// No page, no clock and no dice: the same fight gives the same street. All of it is in S, so the last seconds can be lived again (timeroom.join).
import {LINES,pick} from './lines.mjs'
import {fade,pass,shock,grow} from './feel.mjs'
import {makeKnows,LONG} from './knows.mjs'
import {makeWork} from './jobs.mjs'
import {makeAsk} from './ask.mjs'
const {floor,hypot,min,max,abs,sqrt,atan2,sin,cos,PI,round}=Math
export const CELL=2,EVERY=12,DT=.1,AIR=343,COUNT=56   // m, law steps between two of theirs, s, m/s, people in a town
export const WALK=1.7,RUN=6.4,JUMP=9.5,STROLL=20       // m/s. STROLL: you walk at about 16, and up to here it is a walk
export const FULL=4e7,HOME=150,WAITS=60                // J in a full body; m from the town where somebody who went round the world is seen coming; s the street waits for them
// What they do all day. Old ones have a stick and like to sit. Fishers stand at the water.
export const FISHES=2,STICK=3,BASKET=4,BAG=5
export const NAMES='Pebble Fennel Tansy Wick Bramble Sorrel Linden Thimble Juniper Cobble Saffron Plum Larch Minnow Clove Teasel Barley Quill Lark Copper Nettle Heron Tally Button Cricket Maple Dapple Flint Pippin Sedge Tumble Birch Velvet Candle Bobbin Acorn Skein Pepper Thistle Apricot Kettle Marble Rook Sparrow Cinder Feather Oatcake Lintel Tumbler Comet Mustard Pigeon Ribbon Saddle Turnip Walnut Biscuit Chalky Damson Ferry'.split(' ')
export const MOODS=['calm','curious','startled','afraid','brave']
// What each kind of person does when it gets bad.
export const RUNS=0,FREEZES=1,WATCHES=2,GOES_BACK=3
const hash=(i,k,s)=>{let h=Math.imul(i|0,374761393)+Math.imul(k|0,668265263)+Math.imul(s|0,1442695041)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
const far=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),flat=(p,at)=>hypot(p.x-at[0],p.z-at[2])

// What happened, how loud it is where it happened (0 to 255), and what somebody may say about it. shows: it can be seen from far away before it is heard.
export const SIGNS=Object.freeze({
  light:{loud:70,say:'light',shows:true},burn:{loud:120,say:'burn',shows:true},mirror:{loud:90,say:'hold',shows:true},'seam-open':{loud:130,say:'hold',shows:true},guard:{loud:30,say:'hold'},
  crumble:{loud:110,say:'stones'},topple:{loud:200,say:'topple',shows:true},fall:{loud:150,say:'topple'},groan:{loud:80,say:'groan'},slam:{loud:170,say:'near'},crash:{loud:130,say:'crash'},dive:{loud:200,say:'crash'},tremor:{loud:170,say:'ground'},
  collapse:{loud:200,say:'well',shows:true},blast:{loud:210,say:'blast',shows:true},sonic:{loud:150,say:'sonic'},splash:{loud:60,say:'splash'},fling:{loud:60,say:'stones',shows:true},tear:{loud:120,say:'stones',shows:true},knockout:{loud:90,say:'down'},floored:{loud:120,say:'crash'},
  clash:{loud:75,say:'fight',shows:true},fist:{loud:40,say:'fight',shows:true},bout:{loud:20,say:'dare',shows:true},takeoff:{loud:70,say:'leap',shows:true},
  draw:{loud:20,say:'gather',shows:true},brink:{loud:60,say:'gather',shows:true},win:{loud:20,say:'over'},mend:{loud:0,say:'mend',shows:true},
  full:{loud:80,say:'full',shows:true},crackle:{loud:60,say:'spark',shows:true},ink:{loud:235,say:'ink',shows:true},
  'all-in':{loud:40,say:'allin',shows:true},endless:{loud:255,say:'endless',shows:true},through:{loud:230,say:'endless',shows:true},drained:{loud:0,say:'empty',shows:true},'world-cracks':{loud:255,say:'cracks',shows:true},'world-mends':{loud:0,say:'mends',shows:true}
})

export function makeFolk({town,seed=1,count=COUNT}){
  const g=town.grid,{X,Y,Z}=g,size=X*Z,cell=(x,z)=>floor(z/CELL+Z/2)*X+floor(x/CELL+X/2),midX=c=>(c%X+.5-X/2)*CELL,midZ=c=>(floor(c/X)+.5-Z/2)*CELL
  // How high the street is in this column, in blocks: something to stand on and two empty blocks above it. 0: nobody can stand here.
  const street=c=>{if(c<0||c>=size)return 0;const {cells}=g;let below=cells[c];for(let y=1;y<5;y++){const here=cells[c+size*y];if(below&&!here&&!cells[c+size*(y+1)])return y;below=here}return 0}
  const STEPS=[1,-1,X,-X],on=c=>{const x=c%X;return x>0&&x<X-1&&c>=X&&c<size-X}
  const near=c=>{const out=[];if(!on(c))return out;const h=street(c);for(const d of STEPS){const k=street(c+d);if(k&&abs(k-h)<2)out.push(c+d)}return out}
  // The nearest place somebody can stand, looking in rings.
  function stand(c,most=9,ok=null){if(street(c)&&(!ok||ok(c)))return c;const x=c%X,z=floor(c/X);let best=-1,gap=1e9;for(let r=1;r<=most&&best<0;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){if(max(abs(i),abs(j))!==r)continue;const a=x+i,b=z+j;if(a<1||b<1||a>=X-1||b>=Z-1)continue;const q=b*X+a,d=i*i+j*j;if(d<gap&&street(q)&&(!ok||ok(q))){gap=d;best=q}}return best}
  // The way from here to there along the streets, by the fewest steps.
  const from=new Int32Array(size),stamp=new Int32Array(size),line=new Int32Array(size);let mark=0
  function way(a,b,most=9000){
    if(a===b||!street(a)||!street(b))return []
    mark++;let head=0,tail=0;line[tail++]=b;stamp[b]=mark;from[b]=-1
    while(head<tail&&head<most){const c=line[head++];if(c===a){const out=[];for(let k=from[c];k!==-1;k=from[k])out.push(k);return out}if(!on(c))continue;const h=street(c)
      for(const d of STEPS){const n=c+d;if(stamp[n]===mark)continue;const k=street(n);if(!k||abs(k-h)>1)continue;stamp[n]=mark;from[n]=c;line[tail++]=n}}
    return []
  }
  // Which streets hang together, on foot. Two that do not have the same number are two islands.
  const isle=new Int16Array(size),wide=[0];{let n=0;for(let a=0;a<size;a++){if(isle[a]||!street(a))continue;n++;let head=0,tail=0;line[tail++]=a;isle[a]=n;while(head<tail)for(const q of near(line[head++]))if(!isle[q]){isle[q]=n;line[tail++]=q}wide[n]=tail}}
  // A door opens on a street that goes somewhere, never into a yard with walls all round.
  const roomy=max(24,max(...wide)*.08),opens=c=>wide[isle[c]]>=roomy
  // Who lives where. Homes nearer the harbour are taken first: that is where the town is.
  const base=town.homes.map((h,i)=>{const q=h.cells[0],c=q%size;return {i,c,x:midX(c),z:midZ(c)}}),order=base.map(b=>[hypot(b.x,b.z)*(.55+.9*hash(b.i,11,seed)),b]).sort((a,b)=>a[0]-b[0]||a[1].i-b[1].i).map(q=>q[1])
  const houses=[],people=[],whole=[],owner=new Int16Array(size).fill(-1)
  for(const b of order){if(houses.length>=count*.6)break;const door=stand(b.c,12,opens);if(door<0||houses.some(h=>h.door===door))continue
    const id=houses.length;houses.push({c:b.c,door});const x=b.c%X,z=floor(b.c/X);for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){const a=x+i,q=z+j;if(a>=0&&q>=0&&a<X&&q<Z&&owner[q*X+a]<0)owner[q*X+a]=id}}
  const blocks=h=>{const x=houses[h].c%X,z=floor(houses[h].c/X);let n=0;for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){const a=x+i,q=z+j;if(a<0||q<0||a>=X||q>=Z)continue;const c=q*X+a;if(owner[c]!==h)continue;for(let y=1;y<Y;y++)if(g.cells[c+size*y])n++}return n}
  for(let h=0;h<houses.length;h++)whole.push(blocks(h))
  // Street corners people like: where something is being done, and doors where several meet.
  const spots=[];for(const j of town.jobs){const c=stand(cell(j.at[0]+j.over[0]*3,j.at[2]+j.over[1]*3),3,opens);if(c>=0&&!spots.includes(c))spots.push(c)}
  spots.sort((a,b)=>hypot(midX(a),midZ(a))-hypot(midX(b),midZ(b))||a-b);spots.splice(16);for(const h of houses){if(spots.length>=12)break;if(!spots.includes(h.door))spots.push(h.door)}
  // The nearest place on the street with the water beside it.
  const wet=c=>{if(on(c)&&street(c))for(const d of STEPS)if(!g.cells[c+d]&&!g.cells[c+d+size])return d;return 0}
  const quays=[];function water_(c){const x=c%X,z=floor(c/X);let best=-1,gap=1e9,home=isle[c];for(let i=-14;i<=14;i++)for(let j=-14;j<=14;j++){const a=x+i,b=z+j;if(a<1||b<1||a>=X-1||b>=Z-1)continue;const q=b*X+a,d=i*i+j*j+3*hash(q,33,seed);if(d<gap&&isle[q]===home&&wet(q)&&!quays.some(k=>abs(k%X-a)<2&&abs(floor(k/X)-b)<2)){gap=d;best=q}}if(best>=0)quays.push(best);return best}
  const names=NAMES.map((n,i)=>[hash(i,21,seed),n]).sort((a,b)=>a[0]-b[0]).map(q=>q[1])
  for(let i=0;i<count&&houses.length&&spots.length;i++){
    const r=k=>hash(i,k,seed),house=i%houses.length,door=houses[house].door
    // Their corner is one of the three nearest to their door, so whoever lives together also meets.
    const reach=spots.filter(c=>isle[c]===isle[door]),mate=i%27===5?null:people[i-9],mine=i%9===5&&mate&&isle[mate.corner]===isle[door]?mate.corner:(reach.length?reach:[door]).map(c=>[hypot(midX(c)-midX(door),midZ(c)-midZ(door)),c]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])[floor(r(1)*min(3,max(1,reach.length)))][1],kind=r(2)<.30?RUNS:r(2)<.46?FREEZES:r(2)<.87?WATCHES:GOES_BACK
    const c=r(3)<.6?stand(mine+(floor(r(4)*3)-1)+X*(floor(r(5)*3)-1),4):door,at=c<0?door:c
    const small=i%9===5,old=!small&&r(52)<.18,quay=!small&&!old&&r(53)<.20?water_(mine):-1,trade=small?0:old?STICK:quay>=0?FISHES:r(54)<.30?BASKET:r(54)<.52?BAG:0
    people.push({i,name:names[i%names.length],old,trade,small:i%9===5,tall:i%9===5?.66+.08*r(6):.92+.17*r(6),kind:i%9===5?FREEZES:kind,house,corner:quay>=0?quay:mine,x:midX(at)+(r(7)-.5)*1.1,z:midZ(at)+(r(8)-.5)*1.1,y:street(at)*CELL,ox:0,oy:0,oz:0,face:r(9)*2*PI-PI,gait:0,speed:0,
      act:'stand',since:0,crowd:false,goal:-1,best:0,jam:0,mood:0,fear:0,wonder:0,brave:0,path:[],lx:0,ly:0,lz:0,look:0,shy:0,inside:false,out:0,wait:r(10)*7,errands:reach.map(c=>[hypot(midX(c)-midX(door),midZ(c)-midZ(door)),c]).filter(q=>q[0]>9).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).slice(0,small?3:7).map(q=>q[1]),trust:[0,0,0,0],broke:-1,saved:-1,held:-1,prev:-1,hush:0})
    const p=people[i];p.ox=p.x;p.oy=p.y;p.oz=p.z
  }
  const S={n:0,time:0,then:0,people,signs:[],said:[],used:[],count:0,quiet:0,lost:houses.map(()=>0),due:[],by:-1,bad:null,after:-1e9,rescue:-1,sisters:[],at:[],lit:-1e9,words:0,inks:-1,full:[0,0,0,0],round:[],glad:null}
  const get=(x,y,z)=>{const a=floor(x/CELL+X/2),b=floor(y/CELL),c=floor(z/CELL+Z/2);return a>=0&&b>=0&&c>=0&&a<X&&b<Y&&c<Z?g.cells[a+X*(c+Z*b)]:0}
  // Where something is, as somebody in the street would say it.
  const water=c=>c>=0&&c<size&&!g.cells[c]
  function where(p,at){const d=flat(p,at),h=at[1]-p.y;if(h>14&&h>d*.45)return water(cell(at[0],at[2]))&&hypot(at[0],at[2])<34?'harbour':'up';if(d<16&&h<8)return 'close';if(water(cell(at[0],at[2]))&&at[1]<14)return 'water';if(h>9)return 'roof';return d>75?'away':'street'}
  const say=(p,group,at=null,to=-1,now=false,more=null)=>{ // Few at once, never two people over each other, and nothing that was said a short while ago
    if(p.inside||S.said.length>=6||!now&&(S.time-S.quiet<.4||p.hush>S.time)||S.at.length&&!S.at.some(x=>hypot(x[0]-p.x,x[1]-p.y,x[2]-p.z)<120))return false
    for(const q of S.said){const o=people[q.who];if(hypot(o.x-p.x,o.z-p.z)<9&&S.time-q.t<(q.lasts??(q.long&&!more?LONG:1.5)))return false}
    const k=pick(group,at?where(p,at):'',S.used,hash(S.count,p.i,seed));if(k<0)return false
    S.count++;S.used.push(k);if(S.used.length>60)S.used.shift();S.said.push({who:p.i,k,to,t:S.time,...more});S.quiet=S.time;p.hush=S.time+5+3*hash(S.count,3,seed);S.words++;return true
  }
  const see=(p,at,k)=>{if(k>=p.look){p.lx=at[0];p.ly=at[1];p.lz=at[2];p.look=k}}
  const turn=(p,a,k)=>{let d=a-p.face;d-=2*PI*round(d/(2*PI));p.face+=max(-k,min(k,d))}
  const act=(p,a)=>{if(p.act!==a){p.act=a;p.since=S.time}}
  function go(p,x,z,speed){const dx=x-p.x,dz=z-p.z,d=hypot(dx,dz),s=min(d,speed*DT);if(d>1e-6){p.x+=dx/d*s;p.z+=dz/d*s;turn(p,atan2(dx,dz),speed>3?1.1:.5)}p.speed=s/DT;p.gait+=s;return d-s<.05}
  const at_=(p,c)=>[midX(c)+(hash(p.i,31,seed)-.5)*1.1,midZ(c)+(hash(p.i,32,seed)-.5)*1.1]
  // Away from what is bad, along the street. A door is the best place there is.
  function flee(p,home){
    const c=cell(p.x,p.z),bad=S.bad;let best=-1,most=-1e9;const h=houses[p.house],standing=S.lost[p.house]<30
    if(home&&standing&&(!bad||hypot(midX(h.door)-bad.at[0],midZ(h.door)-bad.at[2])>14)){if(c===h.door||hypot(midX(h.door)-p.x,midZ(h.door)-p.z)<1.4){p.inside=true;p.out=S.time+4+6*hash(p.i,S.n>>5,seed);p.path=[];p.speed=0;act(p,'inside');return}
      if(!p.path.length&&budget>0){budget--;p.path=way(c,h.door,2600)}if(p.path.length)return follow(p,RUN)}
    for(const n of near(c)){const d=bad?hypot(midX(n)-bad.at[0],midZ(n)-bad.at[2]):0,k=d+hash(n,p.i,seed)*.8-(n===p.prev?3:0);if(k>most){most=k;best=n}}
    if(best<0){p.speed=0;return}const [x,z]=at_(p,best);if(go(p,x,z,RUN))p.prev=c
  }
  const strolls=p=>p.act==='walk'||p.act==='carry' // an ordinary walk: whoever runs, spars or comes along with you has rules of their own
  function follow(p,speed){const n=p.path[0],c=cell(p.x,p.z);if(n===undefined)return true;const h=street(n);if(!h||abs(h-(street(c)||h))>1){p.path=[];return true}const [x,z]=at_(p,n);if(go(p,x,z,speed)||p.crowd&&cell(p.x,p.z)===n)p.path.shift()
    // Full is full: three seconds without coming closer, and this is where they stay.
    const d=hypot(x-p.x,z-p.z);if(!strolls(p)||p.goal!==n||d<p.best-.05){p.goal=n;p.best=d;p.jam=0}else if(++p.jam>30){p.path=[];p.jam=0;p.goal=-1}
    return !p.path.length}
  let budget=0
  // Words that are nobody's line but this person's own: what they are building, or an answer they bring. It stands as long as it takes to read it.
  const tell=(p,text,to=-1)=>{const k=S.said.findIndex(q=>q.who===p.i);if(k>=0)S.said.splice(k,1);else if(S.said.length>=6)S.said.shift();S.count++;S.said.push({who:p.i,k:1000+S.count,text,to,t:S.time,long:1,lasts:min(14,3.2+text.length/15)});S.quiet=S.time;p.hush=S.time+4;S.words++;return true}
  const W=makeWork({S,g,seed,hash,street,cell,midX,midZ,stand,way,isle,wide,roomy,see,turn,act,go,follow:(p,v)=>follow(p,v),spend:()=>budget>0&&budget-->0,tell})
  const K=makeKnows({S,g,seed,hash,street,cell,midX,midZ,stand,way,isle,say,see,turn,act,follow:(p,v)=>follow(p,v),spend:()=>budget>0&&budget-->0,jog:4.2,work:W,tell})
  const Q=makeAsk({S,g,seed,hash,street,cell,midX,midZ,stand,way,isle,see,turn,act,go,follow:(p,v)=>follow(p,v),spend:()=>budget>0&&budget-->0,tell,work:W})
  const folk={S,town,houses,spots,street,cell,midX,midZ,stand,way,where,say,
    // Who else is here: the sisters on their roofs, in metres. The page says it, and it is part of S from then on.
    beside(list){S.sisters=list.map(q=>[round(q[0]),round(q[1]),round(q[2])])},
    // The people who are really building this (jobs.mjs). The page brings the list, and says who stands beside whom.
    jobs:W.set,near:W.near,talk:W.talk,work:W.list,
    // What you ask of somebody: a friendly fight, the way to a place, who is here (ask.mjs).
    ask:Q,
    // Which bodies belong to people who play: only what those did is told to them.
    guests(list){S.guests=list.filter(i=>i>=0&&i<4)},
    // Once after every step of the fight. s is the fight's own state and is only read.
    tick(s){
      if(s.aloft)return
      if(s.time<S.time-1)anew(s.time-S.time)
      for(const e of s.events??[]){const k=SIGNS[e.type];K.hear(e,s);Q.event(e,s);if(Number.isInteger(e.by)&&e.by>=0&&(k?.loud>=100||e.type==='break'))S.by=e.by
        if(!k||!e.at)continue;const same=S.signs.find(q=>q.kind===e.type&&s.time-q.t<.4&&far(q.at,e.at)<18);if(same)continue
        const big=e.energy>0?min(1.35,.55+.1*Math.log10(1+e.energy/1e5)*2.4):1;S.signs.push({kind:e.type,at:[e.at[0],e.at[1],e.at[2]],t:s.time,loud:min(255,round(k.loud*big)),by:Number.isInteger(e.by)?e.by:-1,to:Number.isInteger(e.to)?e.to:-1,fresh:true})
        if(e.type==='win')S.after=s.time}
      for(const b of s.beams??[])if(b.born>S.lit){S.signs.push({kind:'light',at:[b.from[0]+b.dir[0]*8,b.from[1]+b.dir[1]*8,b.from[2]+b.dir[2]*8],t:s.time,loud:SIGNS.light.loud,by:b.by,to:-1,fresh:true});S.lit=max(S.lit,b.born)}
      // Somebody whose body is full of light. It is said once, and again only after a good part of it is gone.
      for(const f of s.f??[])if(f.i<4){if(f.charge>=FULL*.975&&!S.full[f.i]&&(f.gather||f.wind)){S.full[f.i]=1;S.signs.push({kind:'full',at:[f.x[0],f.x[1],f.x[2]],t:s.time,loud:SIGNS.full.loud,by:f.i,to:-1,fresh:true})}else if(f.charge<FULL*.7)S.full[f.i]=0}
      // Round the world: it is told far outside, over the sea. The street remembers it until they come home (laps.mjs).
      for(const e of s.events??[])if((e.type==='lap'||e.type==='shore')&&e.by>=0){S.round=S.round.filter(q=>q.by!==e.by);S.round.push({by:e.by,t:s.time,n:e.type==='lap'?max(1,e.n|0):0})}
      if(s.dirty?.size)for(const i of s.dirty){const h=owner[i%size];if(h>=0&&!S.due.includes(h))S.due.push(h)}
      if(s.dirty?.size)K.broke(s.dirty,s.time)
      if(S.signs.length>24)S.signs.splice(0,S.signs.length-24)
      if(++S.n%EVERY)return;S.time=s.time;step(s);S.then=S.time
    }}
  // Another fight begins, and its clock with it. They stay who they are and know what they know.
  function anew(d){for(const p of people)for(const k of ['since','shy','out','wait','hush'])p[k]+=d;for(const k of ['quiet','after','lit','then','next','told'])S[k]+=d;for(const q of S.deeds)q.t+=d;S.time+=d;S.signs=[];S.said=[];S.round=[];for(const w of S.work)w.off+=d;S.bad=S.glad=S.visit=S.wish=S.talk=null;Q.anew()}
  function step(s){
    const t=S.time,was=S.then;budget=2;S.said=S.said.filter(q=>t-q.t<(q.lasts??(q.long?LONG:2.6)))
    // Houses: one of them is counted in each step.
    if(S.due.length){const h=S.due.shift(),n=max(0,whole[h]-blocks(h)),had=S.lost[h];S.lost[h]=n;if(n>=8&&had<8)S.signs.push({kind:'mine',house:h,at:[midX(houses[h].c),6,midZ(houses[h].c)],t,loud:110,by:S.by,to:-1,fresh:true});if(n>=8&&had<8)K.house(h,S.by,[midX(houses[h].c),6,midZ(houses[h].c)],t);if(n===0&&had>=8)for(const p of people)if(p.house===h){p.wonder=grow(p.wonder,90);if(say(p,'back'))break}}
    // Somebody comes home who went round the whole world. Whoever is not afraid turns round, and those in front wave them in.
    if(S.glad&&t-S.glad.t>5)S.glad=null;S.round=S.round.filter(q=>t-q.t<WAITS)
    for(const q of S.round){const f=(s.f??[]).find(f=>f.i===q.by);if(!f||hypot(f.x[0],f.x[2])>HOME||f.x[1]>120)continue;S.round=S.round.filter(o=>o!==q);S.glad={by:q.by,t,n:q.n,said:false};K.keep('round',q.by,f.x,t);break}
    // The worst place just now is what everybody runs from.
    if(S.bad&&t-S.bad.t>3.2)S.bad=null;for(const q of S.signs)if(q.fresh&&q.loud>=100&&q.at[1]<46&&(!S.bad||q.loud>=S.bad.loud*.8||t-S.bad.t>1.2))S.bad={at:q.at,t:q.t,loud:q.loud}
    const bodies=(s.f??[]).filter(f=>!(f.within>=0)),stones=[],L=s.loose;S.at=bodies.map(f=>[f.x[0],f.x[1],f.x[2]]);if(L)for(let n=0,k=0;n<L.n&&k<220;n+=max(1,floor(L.n/220))){k++;if(L.x[n*3+1]<16)stones.push(n)}
    K.step(s,bodies,t);W.step(bodies,S.signs,t);Q.step(s,bodies,t);let shout=null
    for(const p of people){
      p.ox=p.x;p.oy=p.y;p.oz=p.z;p.look=max(0,p.look-3);p.speed=0
      // --- what they notice
      let hit=0
      for(const q of S.signs){const d=hypot(q.at[0]-p.x,q.at[1]-p.y,q.at[2]-p.z),k=SIGNS[q.kind]
        if(q.fresh&&(k?.shows||q.kind==='mine')&&d<230&&!p.inside){p.wonder=grow(p.wonder,q.kind==='mine'?0:d<120?70:35);see(p,q.at,d<120?120:70)}
        const comes=q.t+d/AIR;if(comes<=was||comes>t)continue // the sound is here now
        const force=shock(q.loud,min(255,round(d)));if(!force)continue;if(!p.inside)see(p,q.at,min(255,90+force))
        {const k=p.brave>90?force>>1:force;p.fear=grow(max(p.fear,k),k>>3)};p.wonder=grow(p.wonder,24);if(force>=26&&!p.inside){hit=max(hit,force);p.shy=t+.65}
        if(!p.inside&&(!shout||force>shout.force))shout={p,q,force,d}
        // Who did it, and who stood in front of whom.
        if(q.kind==='mine'&&q.house===p.house&&q.by>=0&&q.by<4){p.broke=q.by;p.trust[q.by]=max(-9,p.trust[q.by]-4)}
        if((q.kind==='mirror'||q.kind==='guard'||q.kind==='seam-open')&&q.by>=0&&q.by<4&&d<70){p.trust[q.by]=min(9,p.trust[q.by]+1);p.saved=q.by}}
      // --- what they feel. It fades, and it comes from whoever stands beside them.
      if(!((S.n/EVERY+p.i)%4))p.fear=fade(p.fear);if(!((S.n/EVERY+p.i)%2)){p.wonder=fade(p.wonder);p.brave=fade(p.brave)}
      for(const o of people)if(o!==p&&!o.inside&&!p.inside&&abs(o.x-p.x)<7&&abs(o.z-p.z)<7){p.fear=pass(p.fear,o.fear);p.wonder=pass(p.wonder,o.wonder);p.brave=pass(p.brave,o.brave)}
      for(const q of S.sisters)if(hypot(q[0]-p.x,q[2]-p.z)<26)p.brave=grow(p.brave,9)
      for(const f of bodies)if((p.trust[f.i]??0)>1&&hypot(f.x[0]-p.x,f.x[1]-p.y,f.x[2]-p.z)<30)p.brave=grow(p.brave,9)
      p.mood=p.brave>110&&p.brave>=p.fear?4:p.fear>=105?3:p.shy>t?2:p.wonder>=36?1:0
      if(K.out(p,t,bodies))continue
      // --- inside, until it has been quiet for a while
      if(p.inside){if(t>p.out&&(!S.bad||flat(p,S.bad.at)>48)){const c=stand(houses[p.house].door,14);if(c>=0){p.inside=false;[p.x,p.z]=at_(p,c);p.y=street(c)*CELL;p.ox=p.x;p.oy=p.y;p.oz=p.z;p.path=[];p.wait=t+3;act(p,'peek')}else p.out=t+3}continue}
      // --- the ground. Where it is gone they are pulled to the nearest place that still stands. Where there is none, somebody took them inside.
      let c=cell(p.x,p.z);if(!street(c)){const n=stand(c,5);if(n<0){p.inside=true;p.out=t+7;act(p,'inside');continue}const [x,z]=at_(p,n);p.path=[];act(p,'pulled');const d=hypot(x-p.x,z-p.z);go(p,x,z,max(JUMP,d*4));if(!street(cell(p.x,p.z))){p.x=x;p.z=z}p.y=street(cell(p.x,p.z))*CELL;p.fear=grow(p.fear,60);continue}
      // --- something comes right at them: out of its way
      // Whoever only walks here in peace frightens nobody. They step aside when you would walk into them.
      let nx=0,nz=0,close=1e9,aside=false;if(!Q.fights(p.i))for(const f of bodies){const d=hypot(f.x[0]-p.x,f.x[1]-p.y-1,f.x[2]-p.z),v=f.v??[0,0,0];if(d>=6.5||d>=close||hypot(...v)<=9)continue;const walks=S.calm&&abs(f.x[1]-2-p.y)<1.4&&abs(v[1])<4&&hypot(v[0],v[2])<=STROLL;if(walks&&(d>3.4||(p.x-f.x[0])*v[0]+(p.z-f.x[2])*v[2]<0||Q.busy(p.i)))continue;close=d;aside=walks;nx=p.x-f.x[0];nz=p.z-f.x[2]}
      for(const n of stones){const x=L.x[n*3],y=L.x[n*3+1],z=L.x[n*3+2],d=hypot(x-p.x,(y-p.y-1)*.5,z-p.z);if(d<4&&d<close&&hypot(L.v[n*3],L.v[n*3+1],L.v[n*3+2])>4){close=d;aside=false;nx=p.x-x;nz=p.z-z}}
      if(close<1e9){const l=hypot(nx,nz)||1;let best=-1,most=-1e9;for(const n of near(c)){const k=(midX(n)-p.x)*nx/l+(midZ(n)-p.z)*nz/l;if(k>most){most=k;best=n}}if(!aside)p.fear=grow(p.fear,W.has(p.i)?5:40);p.path=[];if(best>=0&&most>0){const [x,z]=at_(p,best);go(p,x,z,aside?RUN:JUMP)}act(p,aside?'slip':'duck');p.y+=(street(cell(p.x,p.z))*CELL-p.y)*.7;if(!aside&&hash(p.i,S.n,seed)<.05)say(p,'duck');continue}
      // --- and what they do about it
      const bad=S.bad?flat(p,S.bad.at):1e9,frightened=p.mood===3,fast=p.act==='run'
      if(S.rescue===p.i)fetch(p,t)
      else if(!frightened&&Q.busy(p.i)&&Q.mine(p,t)){} // whoever is asked something, leads the way or is in a friendly fight does that and nothing else
      else if(p.mood===2&&!fast){act(p,'flinch');turn(p,atan2(p.lx-p.x,p.lz-p.z),1.2)}
      else if(frightened){
        const frozen=p.kind===FREEZES&&(p.act==='freeze'?t-p.since<3.4+2*hash(p.i,5,seed):!fast)
        if(p.act==='led'&&t-p.since<6){flee(p,true);p.act=p.inside?'inside':'led'}
        else if(frozen)act(p,'freeze')
        else if(p.kind===GOES_BACK&&S.rescue<0&&whom(p)){S.rescue=p.i;act(p,'fetch')}
        else if(p.kind===WATCHES&&bad>24){act(p,hash(p.i,floor(t/2.6),seed)<.5?'crouch':'point');turn(p,atan2(p.lx-p.x,p.lz-p.z),.6)}
        else{act(p,'run');flee(p,p.kind!==WATCHES);if(!p.inside&&hash(p.i,S.n,seed)<.02)say(p,'run')}
      }
      else if(fast&&t-p.since<2.2&&bad<40){flee(p,p.kind!==WATCHES)}
      else if(K.mine(p,t,bodies)||W.mine(p,t,bodies)||Q.mine(p,t)){}
      else if(S.glad&&welcome(p,t,bodies)){}
      else if(p.mood===4){act(p,hash(p.i,floor(t/2.2),seed)<.45?'cheer':'point');turn(p,atan2(p.lx-p.x,p.lz-p.z),.5);if(hash(p.i,S.n,seed)<.012)say(p,'brave')}
      else if(p.mood===1&&p.look>20){const h=hash(p.i,floor(t/2.4),seed);act(p,h<.38?'point':'look');turn(p,atan2(p.lx-p.x,p.lz-p.z),.4)}
      else day(p,t,bodies)
      if(!p.inside){room(p);const h=street(cell(p.x,p.z));if(h)p.y+=(h*CELL-p.y)*.6}
    }
    if(S.rescue>=0&&(people[S.rescue].inside||t-people[S.rescue].since>12))S.rescue=-1
    // One of them says it: whoever noticed it most.
    if(shout){const {p,q}=shout,k=SIGNS[q.kind];if(q.kind==='mine'){const o=people.find(o=>o.house===q.house&&!o.inside);if(o)say(o,'mine',q.at)}else if(k&&!say(p,k.say,q.at,-1,k.loud>=200)&&k.loud>=200){let n=0;for(const o of people)if(o!==p&&!o.inside&&n++<6&&say(o,k.say,q.at,-1,true))break}} // something this big is said by somebody, whatever was said just now
    for(const q of S.signs)if(q.fresh){q.fresh=false;const k=SIGNS[q.kind];if(k?.shows){let best=null,d=140;for(const p of people)if(!p.inside&&p.mood!==3){const e=far([p.x,p.y,p.z],q.at)*(.7+.6*hash(p.i,S.n,seed));if(e<d){d=e;best=p}}if(best)say(best,k.say,q.at)}}
    S.signs=S.signs.filter(q=>t-q.t<1.1)
  }
  function welcome(p,t,bodies){
    const f=bodies.find(f=>f.i===S.glad.by);if(!f)return false;const d=hypot(f.x[0]-p.x,f.x[1]-p.y,f.x[2]-p.z);if(d>95||t-S.glad.t<.25+1.4*hash(p.i,12,seed)+d/AIR)return false
    p.wonder=grow(p.wonder,14);see(p,f.x,110);turn(p,atan2(f.x[0]-p.x,f.x[2]-p.z),.6);const h=hash(p.i,S.glad.by*7+51,seed);act(p,d<45||p.small?h<.6?'cheer':'wave':h<.4?'wave':h<.7?'point':'look')
    if(!S.glad.said&&(S.at.some(x=>hypot(x[0]-p.x,x[1]-p.y,x[2]-p.z)<90)))S.glad.said=say(p,S.glad.n>1?'again':'round',f.x);else if(hash(p.i,S.n,seed)<.02)say(p,'round',f.x);return true
  }
  // Nobody stands inside somebody else. Both step aside a little, as long as there is street to step on.
  // Whoever walks keeps right: what would push them straight back turns them aside too, so they go round. Where there is no street on the right they take the left.
  function room(p){
    p.crowd=false
    let x=0,z=0;for(const o of people){if(o===p||o.inside||p.held===o.i&&S.rescue===p.i||o.held===p.i&&S.rescue===o.i)continue;const dx=p.x-o.x,dz=p.z-o.z,need=p.act==='hold'||o.act==='hold'?.62:1.05;if(abs(dx)>=need||abs(dz)>=need)continue;const d=hypot(dx,dz);if(d>=need)continue
      const a=d>1e-3?0:hash(min(p.i,o.i),max(p.i,o.i),seed)*2*PI+(p.i<o.i?0:PI),k=(need-d)*.5;x+=(d>1e-3?dx/d:cos(a))*k;z+=(d>1e-3?dz/d:sin(a))*k}
    if(hypot(x,z)<.02)return
    const step=(x,z)=>{const l=hypot(x,z),k=min(1,.17/l),nx=p.x+x*k,nz=p.z+z*k,n=cell(nx,nz),h=street(n);if(!h||abs(h-street(cell(p.x,p.z)))>1||p.act==='fish'&&!wet(n))return false;p.x=nx;p.z=nz;p.gait+=l*k;p.speed=max(p.speed,l*k/DT*.6);return true}
    if(p.path.length&&strolls(p)){p.crowd=true;const hx=sin(p.face),hz=cos(p.face),back=-(x*hx+z*hz);if(back>0&&(step(x-hz*back,z+hx*back)||step(x+hz*back,z-hx*back)))return}
    step(x,z)
  }
  // Somebody who cannot move, small ones first. The one who goes back runs there, takes their hand, and they leave together.
  const whom=p=>{let best=null,d=46;for(const o of people)if(o!==p&&!o.inside&&o.act==='freeze'){const e=hypot(o.x-p.x,o.z-p.z)*(o.small?.5:1);if(e<d){d=e;best=o}}if(best)p.held=best.i;return best}
  function fetch(p,t){
    const o=people[p.held];if(!o||o.inside||o===p){S.rescue=-1;p.held=-1;act(p,'run');return flee(p,true)}
    if(p.act==='lead'){act(o,'led');flee(p,true);if(p.inside){o.inside=true;o.out=p.out+.6;act(o,'inside');S.rescue=-1}else{const x=p.x-sin(p.face)*.9,z=p.z-cos(p.face)*.9,c=cell(x,z);o.path=[];if(street(c))go(o,x,z,RUN*1.15)}p.act=p.inside?'inside':'lead';return}
    act(p,'fetch');if(hypot(o.x-p.x,o.z-p.z)<1.6){p.path=[];act(p,'lead');act(o,'led');say(p,'fetch',null,o.i);return}
    if(!p.path.length&&budget>0){budget--;p.path=way(cell(p.x,p.z),cell(o.x,o.z),2600);if(!p.path.length){S.rescue=-1;p.held=-1;return}say(p,'going',null,o.i)}follow(p,RUN*1.1)
  }
  // An ordinary day: a walk, a corner, somebody to talk to. After a bad hour a broom.
  function day(p,t,bodies){
    const c=cell(p.x,p.z),mine=S.lost[p.house]
    const friend=bodies.find(f=>(p.trust[f.i]??0)>0&&hypot(f.x[0]-p.x,f.x[1]-p.y,f.x[2]-p.z)<75)
    if(friend&&(t-S.after<14||hash(p.i,floor(t/7),seed)<.25)){see(p,friend.x,60);act(p,'wave');turn(p,atan2(friend.x[0]-p.x,friend.x[2]-p.z),.3);if(hash(p.i,S.n,seed)<.006)say(p,'thanks',friend.x);return}
    if(p.path.length){act(p,p.trade===BASKET?'carry':'walk');if(follow(p,WALK*(p.small?1.9:p.old?.62:1)))p.wait=t+(p.small?7:p.old?16:13)+17*hash(p.i,S.n,seed);return}
    if(mine>=8&&hypot(midX(houses[p.house].door)-p.x,midZ(houses[p.house].door)-p.z)<5){act(p,'sweep');if(hash(p.i,S.n,seed)<.012)say(p,p.broke>=0&&hash(p.i,S.n,3)<.5?'blame':'sweep');return}
    if(t>p.wait&&budget>0&&mine<8){ // where to: home, their own corner, or an errand to one of the corners round it. A fisher goes back to the water
      const u=hash(p.i,S.n,seed),to=(p.trade===FISHES||p.small)&&u<.8?p.corner:u<.28?houses[p.house].door:u<.55?p.corner:p.errands[floor(hash(p.i,S.n,4)*p.errands.length)]??p.corner,goal=to===p.corner&&p.trade===FISHES?to:stand(to+(floor(hash(p.i,S.n,5)*3)-1)+X*(floor(hash(p.i,S.n,6)*3)-1),5);budget--;p.wait=t+3+4*hash(p.i,S.n,9);if(goal>=0)p.path=way(c,goal);return}
    if(t>p.wait&&budget>0){const back=mine>=8||hypot(midX(p.corner)-p.x,midZ(p.corner)-p.z)<5,goal=stand(back?houses[p.house].door:p.corner+(floor(hash(p.i,S.n,seed)*3)-1)+X*(floor(hash(p.i,S.n,4)*3)-1),5);budget--;p.wait=t+5+8*hash(p.i,S.n,9);if(goal>=0)p.path=way(c,goal);return}
    // Fishers look at the water, not at you.
    if(p.trade===FISHES){const w=wet(c);if(w){act(p,'fish');turn(p,atan2(abs(w)===1?w:0,abs(w)===1?0:w/X),.3);p.wait=max(p.wait,t+.5+20*hash(p.i,floor(t/40),seed));if(hash(p.i,S.n,seed)<.003)say(p,'fish');return}}
    let other=null,d=4.6;for(const o of people)if(o!==p&&!o.inside&&!o.path.length){const e=hypot(o.x-p.x,o.z-p.z)*(p.small&&o.small?.5:1);if(e<d&&e>.15){d=e;other=o}}
    // Whoever is still shaking gets an arm round them.
    if(other&&p.fear<40&&other.fear>=45&&other.act!=='run'){act(p,'hold');turn(p,atan2(other.x-p.x,other.z-p.z),.4);other.fear=max(0,other.fear-3);if(hash(p.i,S.n,seed)<.03)say(p,'calm',null,other.i);return}
    if(p.small&&other?.small){act(p,'play');turn(p,atan2(other.x-p.x,other.z-p.z),.4);p.wait=min(p.wait,t+3);if(hash(p.i,S.n,seed)<.008)say(p,'play');return}
    if(p.old&&!mine&&hash(p.i,floor(t/23),seed)<.55){act(p,'sit');p.wait=max(p.wait,t+1);if(other)turn(p,atan2(other.x-p.x,other.z-p.z),.1);if(hash(p.i,S.n,seed)<.004)say(p,'day');return}
    if(other){act(p,'talk');turn(p,atan2(other.x-p.x,other.z-p.z),.25)
      const last=S.said.find(q=>q.who===other.i&&t-q.t>1.5),asks=last&&LINES[last.k]?.asks;if(asks)say(p,'answer');else if(hash(p.i,S.n,seed)<.006)say(p,t-S.after<20||mine>=8||S.lost.some(n=>n>=8)?'after':'day')}
    else act(p,'stand')
  }
  return folk
}
