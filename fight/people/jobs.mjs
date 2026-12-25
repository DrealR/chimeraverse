// The people in the street who are really building this game. Each of them carries one true piece of work from work.json.
//
//   [{"id":"beam-look","who":"Wick","what":"The beam goes where you look.","hard":"It leaves your hand and has to land where your eye is.","state":"building","place":"street","say":["...","...","..."],"answer":"..."}]
//
// Needed: id, who, what, state ("building", "waiting", "done"). The rest may be left out: hard, place ("street", "quay"), tool (TOOLS), say (three answers you can pick), answer (they bring it to you).
// Rule: what they say about their work comes from that file and from nowhere else. A line of it that does not fit is left out and named, never guessed.
// Rule: running through their work puts its light out for a moment. They look at you and pick it up again. Nobody is hurt and nothing is lost.
// Rule: what you tell them is a wish. It is kept as words and never carried out by itself.
// No page, no clock and no dice. Where they stand is in S.work; the words are read from the list.
const {hypot,min,max,floor,atan2,abs,PI}=Math
export const STATES=['building','waiting','done'],PLACES=['street','quay'],MOST_JOBS=16,TALKS=9,OFF=2.6 // so near you can talk to them, m; so long their light is out, s
export const TOOLS=['frame','water','string','twin','blade','clock','stone','post','puppet','horn','film'],AWAY={frame:1,water:1.75,string:.95,twin:1.35,blade:1.15,clock:1.05,stone:1.1,post:1,puppet:1.35,horn:1.2,film:.95} // how far before them it stands, m
const HINTS=[['frame',/beam/i],['twin',/twin/i],['blade',/blade|sword/i],['film',/picture|replay|film/i],['stone',/gravity|well\b/i],['water',/water|sea\b|planet|explosion/i],['string',/song|music/i],['horn',/voice|sound/i],['clock',/time|slow/i],['post',/post|world/i],['puppet',/fighter|alive|people/i]]
const DEFAULT=['That one matters to me.','Make it bigger.','Show me when it is done.']
const plain=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n&&!/[\u0000-\u001f\u007f<>]/.test(v)?v.trim():null
// The file as it came, and what of it can be used. odd: what was left out, and why.
export function readWork(v){
  const jobs=[],odd=[];if(!Array.isArray(v))return {jobs,odd:['It is not a list']}
  for(const [n,q] of v.entries()){const id=typeof q?.id==='string'&&/^[a-z0-9-]{1,40}$/.test(q.id)?q.id:null,who=plain(q?.who,20),what=plain(q?.what,120),bad=!id?'no id of small letters':jobs.some(j=>j.id===id)?'twice there: '+id:!who?'no name: '+id:jobs.some(j=>j.who===who)?'two with one name: '+id:!what?'no plain sentence of at most 120 letters: '+id:!STATES.includes(q.state)?'no state: '+id:jobs.length>=MOST_JOBS?'too many':null
    if(bad){odd.push(n+': '+bad);continue}
    const own=(Array.isArray(q.say)?q.say:[]).map(s=>plain(s,60)).filter(Boolean).slice(0,3);jobs.push({id,who,what,hard:plain(q.hard,120)??'',state:q.state,place:PLACES.includes(q.place)?q.place:'street',tool:TOOLS.includes(q.tool)?q.tool:HINTS.find(([,r])=>r.test(what))?.[0]??'frame',say:own.length===3?own:DEFAULT,answer:plain(q.answer,200)??''})}
  return {jobs,odd}
}
const low=s=>/^[A-Z][a-z]/.test(s)?s[0].toLowerCase()+s.slice(1):s
// What they say when you ask them what they are at: one line, and what is hard about it.
export const about=j=>j.state==='done'?`Done: ${low(j.what)} Go and try it!`:(j.state==='waiting'?'Next: ':'My work: ')+low(j.what)+(j.hard?' The hard part: '+low(j.hard):'')
const HEY=['Hey! Careful!','That took me all morning!','I have it. I have it.','Wait, my light! There it is.','Round it, not through it!'],THANKS=['I keep that. Thank you.','Good. I put it with my work.','That helps. I will think of it.']
const ACT={frame:'wind',water:'rod',string:'tune',twin:'craft',blade:'craft',clock:'tune',stone:'craft',post:'reach',puppet:'craft',horn:'tune',film:'wind'}
export function makeWork({S,g,seed,hash,street,cell,midX,midZ,stand,way,isle,wide,roomy,see,turn,act,go,follow,spend,tell}){
  const {people}=S,{X,Z}=g,size=X*Z,STEPS=[1,-1,X,-X],list=new Map;Object.assign(S,{work:[],workv:-1,talk:null,from:null})
  const dir=d=>[abs(d)===1?d:0,abs(d)===1?0:d/X],of=i=>S.work.find(w=>w.i===i),named=id=>S.work.find(w=>w.id===id),key=s=>[...s].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261)
  // A place to work: level street with room round it, or the edge of the water. The nearest to where you begin that is still free.
  function site(place){
    const [ax,az]=S.from;let best=null,most=1e9
    for(let c=X*2+2;c<size-X*2-2;c++){const x=c%X;if(x<2||x>X-3)continue;const d=hypot(midX(c)-ax,midZ(c)-az);if(d<7||d>95)continue;const h=street(c);if(!h||wide[isle[c]]<roomy||S.work.some(w=>hypot(w.x-midX(c),w.z-midZ(c))<10))continue
      let face=0;if(place==='quay')face=STEPS.find(d=>!g.cells[c+d]&&!g.cells[c+d+size]&&!g.cells[c+2*d]&&street(c-d)===h)??0
      else{let room=true;for(const a of [0,1,-1])for(const b of [0,X,-X])if(street(c+a+b)!==h)room=false;if(room)face=STEPS[floor(hash(c,71,seed)*4)]}
      if(!face)continue;const k=d+9*hash(c,72,seed);if(k<most){most=k;best={c,face}}}
    return best
  }
  const put=(w,c,d,tool)=>{const [dx,dz]=dir(d),a=AWAY[tool];w.x=midX(c);w.z=midZ(c);w.y=street(c)*2;w.d=d;w.face=atan2(dx,dz);w.px=w.x+dx*a;w.pz=w.z+dz*a}
  // Where they stand: before it while they work, beside it when it is done, so that everybody can see it.
  const spot=(w,j)=>{if(j.state!=='done'||j.tool==='water')return [w.x,w.z,w.face];const [dx,dz]=dir(w.d);return [w.px-dx*.15+dz*1.5,w.pz-dz*.15-dx*1.5,w.face+PI]}
  // The list as it is now, one of them in each step. from: where you stand when the first of them come out. known: answers they have brought you already.
  function set(jobs,v,from,known=[]){
    if(S.workv===v||!people.length)return;S.from??=[from[0],from[2]];list.clear();for(const j of jobs)list.set(j.id,j);S.work=S.work.filter(w=>list.has(w.id)&&people[w.i].name===list.get(w.id).who)
    const early=S.time<9||!S.work.length
    for(const j of jobs){if(named(j.id))continue;const q=site(j.place)??site('street');if(!q)continue
      const free=people.filter(p=>!p.small&&p.trade!==2&&!of(p.i)&&S.wish?.j!==p.i&&S.wish?.i!==p.i&&S.visit?.i!==p.i),near=early?free:free.filter(p=>p.inside||isle[cell(p.x,p.z)]===isle[q.c]);if(!near.length)continue
      const p=near[key(j.id)%near.length],w={id:j.id,i:p.i,off:-1e9,by:-1,hey:-1e9,told:known.includes(j.id+':'+j.answer)?j.answer:''};put(w,q.c,q.face,j.tool);S.work.push(w)
      const o=people.find(o=>o!==p&&o.name===j.who);if(o)o.name=p.name;p.name=j.who;p.path=[];p.trade=0;p.corner=q.c;if(early||p.inside){const [x,z,face]=spot(w,j);p.inside=false;p.x=p.ox=x;p.z=p.oz=z;p.y=p.oy=w.y;p.face=face}return}
    S.workv=v
  }
  const out=(w,by,t)=>{const first=t>w.off;w.off=t+OFF;w.by=by;const p=people[w.i];if(first&&!p.inside&&t-w.hey>6&&S.guests.includes(by)){w.hey=t;tell(p,HEY[floor(hash(p.i,S.n,seed)*HEY.length)])}}
  function step(bodies,signs,t){
    if(S.talk){const f=bodies.find(f=>f.i===S.talk.by),p=people[S.talk.i];if(!f||p.inside||p.mood===3||!of(p.i)||hypot(f.x[0]-p.x,f.x[1]-p.y-2,f.x[2]-p.z)>TALKS+6)S.talk=null}
    for(const w of S.work){const j=list.get(w.id);if(!j)continue;let c=cell(w.x,w.z)
      if(!street(c)||j.tool!=='water'&&!street(cell(w.px,w.pz))){c=stand(c,12,c=>street(c)&&STEPS.some(d=>street(c+d)===street(c)));if(c<0)continue;const d=STEPS.find(d=>street(c+d)===street(c));put(w,c,d,j.tool);w.off=t+OFF;w.by=-1}else w.y=street(c)*2 // the ground went: they carried it to where there still is some
      if(t<w.off-OFF*.5)continue
      const f=bodies.find(f=>hypot(...(f.v??[0,0,0]))>6.5&&min(hypot(f.x[0]-w.px,f.x[2]-w.pz),hypot(f.x[0]-w.x,f.x[2]-w.z))<2.6&&abs(f.x[1]-w.y-2)<4);if(f)out(w,f.i,t)
      else for(const q of signs)if(q.fresh&&q.loud>=100&&hypot(q.at[0]-w.px,q.at[1]-w.y-1,q.at[2]-w.pz)<9){out(w,q.by,t);break}}
  }
  // Whoever has work does it. True: this is what they do now.
  function mine(p,t,bodies){
    const w=of(p.i),j=w&&list.get(w.id);if(!j||S.visit?.i===p.i||S.wish&&(S.wish.i===p.i&&S.wish.phase!=='ask'||S.wish.j===p.i))return false
    const [x,z,front]=spot(w,j),face=f=>{turn(p,atan2(f.x[0]-p.x,f.x[2]-p.z),.45);see(p,f.x,120)},d=hypot(p.x-x,p.z-z),dark=t<w.off
    if(S.talk?.i===p.i){const f=bodies.find(f=>f.i===S.talk.by);if(f){p.path=[];act(p,'talk');face(f);return true}}
    if(dark&&t<w.off-OFF*.5){const f=bodies.find(f=>f.i===w.by);if(f){p.path=[];act(p,'flinch');face(f);return true}}
    if(p.look>75&&p.mood===1&&!dark)return false // they look up like everybody else
    if(d>2.6){if(dark)w.off=max(w.off,t+OFF*.45);if(!p.path.length&&spend())p.path=way(cell(p.x,p.z),cell(x,z));if(!p.path.length)return false;act(p,'walk');follow(p,2.6);return true}
    if(d>.35||d>.06&&p.act==='walk'){if(dark)w.off=max(w.off,t+OFF*.45);p.path=[];act(p,'walk');go(p,x,z,1.6);return true}
    if(dark){act(p,'gather');turn(p,w.face,.6);return true}
    const near=bodies.filter(f=>S.guests.includes(f.i)).map(f=>[hypot(f.x[0]-p.x,f.x[1]-p.y-2,f.x[2]-p.z),f]).sort((a,b)=>a[0]-b[0])[0]
    if(near&&near[0]<TALKS&&(j.state==='done'||(S.n/12+p.i*7)%60<16)){act(p,j.state==='done'?((t+p.i)%7<1.8?'wave':'proud'):'look');face(near[1]);return true}
    if(j.state!=='building'){act(p,'proud');turn(p,front,.3);return true}
    act(p,ACT[j.tool]);turn(p,w.face,.4);see(p,[w.px,w.y+1.2,w.pz],50);return true
  }
  // Somebody has an answer for you. They bring it (knows.mjs walks them over).
  const brings=()=>{for(const w of S.work){const j=list.get(w.id),p=people[w.i];if(j?.answer&&w.told!==j.answer&&!p.inside&&p.mood<2&&S.talk?.i!==p.i)return {i:w.i,text:j.answer}}return null}
  const told=(i,text)=>{const w=of(i);if(w)w.told=text}
  // Who of them stands near enough to talk to. x: where you are.
  function near(x,reach=TALKS){let best=null,d=reach;for(const w of S.work){const p=people[w.i],j=list.get(w.id);if(!j||p.inside||p.mood===3)continue;const e=hypot(x[0]-p.x,x[1]-p.y-2,x[2]-p.z);if(e<d){d=e;best={w,job:j,p}}}return best}
  // You press talk beside somebody who works. What they say is what the file says, and an answer comes first.
  function talk(by,x){const q=near(x);if(!q)return null;S.talk={i:q.w.i,by};q.p.path=[];const news=q.job.answer&&q.w.told!==q.job.answer;if(news)q.w.told=q.job.answer;q.line=news?q.job.answer:about(q.job);tell(q.p,q.line);return q}
  // You told them something.
  function heard(){const p=people[S.talk?.i];if(p)tell(p,THANKS[floor(hash(p.i,S.n,seed+3)*THANKS.length)])}
  return {set,step,mine,near,talk:Object.assign(talk,{heard,end(){S.talk=null}}),brings,told,list,has:i=>!!of(i)}
}
