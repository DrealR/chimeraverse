// Whatever a menu did, a person does. You walk up to somebody, say what you want, and it begins where you stand.
//
//   folk.ask.open(by)          you press talk beside somebody. They say something, and three lines stand over their head
//   folk.ask.hear(by,text)     what you typed or said. folk.ask.pick(by,k): one of the three lines
//     → {act,line,wish,do}     do: what the page carries out: {fight:true} {stop:true} {go:1}. wish: words that are kept and nothing more
//
// Rule: words.mjs says which act it is, ask-rattle says what comes of it. Nothing begins against a no, and between two who play it begins when both have said yes.
// Rule: a friendly fight is about touches. Nobody is hurt, no house is meant, and whoever goes away has not lost.
// Rule: who leads the way waits for you, and who comes along with you goes on their own legs. Nobody is pulled along.
// No page, no clock, no dice. All of it is in S (chats, asked, spar, lead, tail, aloud).
import {hear as understand,FIGHT,STOP,GO,WHO,WHAT,YES,NO,HELLO,WISH,FOLLOW,BYE,ABLE} from './words.mjs'
import {reply,touch,over} from './ask-rattle/laws.mjs'
const {hypot,min,max,abs,atan2,round,ceil,floor,cos,sin,PI}=Math
export const CANNOT=64,OTHER=32,OPEN=16,ON=8,THERE=4,HERE=2 // the facts of the rule
export const WISHED=0,SAYS=1,REFUSES=2,NOT_YET=3,ENDS=4,ASKS=5,BEGINS=6
// m: so near you can talk to somebody, to who works, to a fighter, and so much farther the talk is over. s: a question stands. m: the ring, where friends come from, how far behind you may be. s: after a fight
export const NEAR=7,WORKS=9,BIG=13,LEAVES=6,WAITS=12,ROUND=23,FRIENDS=46,LEADS=16,BREATH=6
// so many walk with you at once. m: so far they still come after you, so far they see you at all. s: they look for you, and they have time for you
export const TAILS=3,AFTER=60,SIGHT=150,LOOKS=22,FREE=240
const JOG=4.2,ARM=2.4,LONG_ARM=3.7 // m/s; m that a townsperson reaches, and up to one of the big ones
export const NOBODY='Nobody else is near, so it is you and me. ',MANY='Three on a side is the most. '
const NOS={small:'I am too small for that. ',old:'My knees say no. ',shaking:'Not now. My hands still shake. ',busy:'I have to finish something first. ',one:'One at a time! We are at it already. ',tired:'Now I need some water first. ',shy:'Fighting is not for me. '}
const STAYS={small:'I am small. I may not go far from home. ',old:'My knees say no. ',shaking:'Not now. My hands still shake. ',busy:'I have to finish something first. ',sour:'With you? Not today. ',full:'You are three already. That is enough. '}
const COMES=['Good! I am right behind you.','All right, you go first.','Yes! I was only standing around.'],BYES=['See you!','Take care.','Goodbye! Come by again.']
const COUNTS=['None','One','Two','Three','Four','Five','Six'],BLOWS=['jab','hook','kick'],HI=['Hello! What do you need?','Hey! You are big from down here.','Yes?','Nice to see you.','Good day. Are you looking for something?'],BIGS=['Yes?','What are we doing?','I am listening.']
export function makeAsk({S,g,seed,hash,street,cell,midX,midZ,stand,way,isle,see,turn,act,go,follow,spend,tell,work}){
  const {people}=S;Object.assign(S,{chats:[null,null,null,null],asked:null,spar:null,lead:null,tail:[],last:null,aloud:[],bouts:{},bodies:[],calm:true,rests:-1e9,offers:false,know:{who:[],play:[0],world:0,worlds:3,sisters:[],homes:[],post:false,apart:false,board:false}})
  const body=i=>S.bodies.find(f=>f.i===i),plays=i=>S.know.play.includes(i),at=c=>c.k==='p'?people[c.i]:c.k==='f'?body(c.i):S.sisters[c.i]?{x:S.sisters[c.i][0],y:S.sisters[c.i][1]-2,z:S.sisters[c.i][2]}:null
  const name=c=>c.k==='p'?people[c.i].name:c.k==='f'?S.know.who[c.i]??'Somebody':S.know.sisters[c.i]??'One of the sisters',names=()=>[...S.know.who,...S.know.sisters,'the sisters',...people.map(p=>p.name)]
  const job=i=>{const w=S.work.find(w=>w.i===i);return w?work.list.get(w.id):null},any=(i,l)=>l[(hash(i*17+3,S.count+S.n,seed)*l.length)|0],flat=(f,q)=>hypot(q.x-f.x[0],q.z-f.x[2]),metres=(f,q)=>round(flat(f,q))
  // Nothing solid between two heads. x, y (the street under them), z; aside: the same line so many metres to the left. A crate up to the waist is no wall.
  const sight=(a,b,aside=0)=>{const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=hypot(dx,dz);if(l<2.4)return true;const n=ceil(l/.4);for(let k=1;k<n;k++){const u=k/n;if(l*min(u,1-u)<.5)continue;const c=cell(a.x+dx*u-dz/l*aside,a.z+dz*u+dx/l*aside),y=floor((a.y+dy*u+2.3)/2);if(c>=0&&y>=0&&y<g.Y&&g.cells[c+g.X*g.Z*y])return false}return true}
  const under=f=>({x:f.x[0],y:f.x[1]-2,z:f.x[2]}),meets=(a,b)=>sight(a,b)||sight(a,b,1.1)||sight(a,b,-1.1) // you see somebody past a post or a corner, and that is enough for a word. A blow goes the straight way
  // Somebody who is no townsperson speaks: one of the two big ones, or a sister.
  const aloud=(c,text,by)=>{S.aloud=S.aloud.filter(q=>q.k!==c.k||q.i!==c.i);S.count++;S.aloud.push({k:c.k,i:c.i,name:name(c),text,by,t:S.time,n:S.count,lasts:min(14,3.2+text.length/15)})}
  const speak=(c,text,by)=>{c.k==='p'?tell(people[c.i],text):aloud(c,text,by);return text}
  const kept=()=>S.know.board?'I put it on the board.':'I wrote it down. Nobody else can read it from here.' // the board is there only where somebody reads it
  // A wish for what they build goes the way it always went (jobs.mjs), and they thank you for it.
  const thanks=(i,by)=>{S.talk={i,by};work.talk.heard();return S.said.at(-1)?.text??''}
  // --- who will, and who will not
  const mine=i=>S.spar?.team.some(l=>l.some(m=>m.i===i)),sparring=()=>!!S.spar&&S.spar.phase!=='over',bound=i=>S.wish&&S.wish.phase!=='ask'&&(S.wish.i===i||S.wish.j===i)||S.rescue===i||S.lead?.i===i,tails=by=>S.tail.filter(q=>q.by===by),with_=(i,by)=>S.tail.some(q=>q.i===i&&q.by===by)
  // by: whoever asks. Who walks with somebody else has no time for you.
  const no=(p,by=-1)=>p.inside?'busy':p.small?'small':p.old?'old':p.mood===3||p.fear>=70?'shaking':bound(p.i)||S.tail.some(q=>q.i===p.i&&q.by!==by)?'busy':sparring()&&mine(p.i)?'one':(S.bouts[p.i]?.n??0)>=4?'tired':p.kind===1&&hash(p.i,81,seed)<.6?'shy':''
  const stays=(p,by)=>p.inside||bound(p.i)||sparring()&&mine(p.i)||S.work.some(w=>w.i===p.i)||S.tail.some(q=>q.i===p.i&&q.by!==by)?'busy':p.small?'small':p.old?'old':p.mood===3||p.fear>=70?'shaking':(p.trust[by]??0)<-1?'sour':tails(by).length>=TAILS?'full':''
  const willing=(x,z,skip=[],most=FRIENDS)=>{const home=isle[stand(cell(x,z),6)];return people.filter(p=>!skip.includes(p.i)&&!no(p)&&!S.chats.some(c=>c?.k==='p'&&c.i===p.i)&&isle[cell(p.x,p.z)]===home&&hypot(p.x-x,p.z-z)<most).sort((a,b)=>hypot(a.x-x,a.z-z)-hypot(b.x-x,b.z-z)||a.i-b.i)}
  function cannot(by,c){
    if(c.k==='s')return `We only watch. Ask ${S.know.who.find((n,i)=>i!==by&&n)??'somebody in the street'}.`
    if(sparring()&&(S.spar.by!==by||c.k==='f'&&!S.spar.real))return NOS.one
    if(c.k==='f')return S.time<S.rests+BREATH?'Give me a breath first.':''
    const p=people[c.i],why=no(p,by);if(!why)return '';const o=['one','shaking','tired'].includes(why)?null:willing(p.x,p.z,[p.i])[0];return (NOS[why]+(o?`Ask ${o.name}, over there.`:'')).trim()
  }
  // The same for whoever should come along with you.
  function stuck(by,c){
    if(c.k==='s')return 'We stay up here. We see you from here.';if(c.k==='f')return plays(c.i)?'':'I go my own way. But I am never far.'
    const p=people[c.i],why=stays(p,by);if(!why)return '';const o=['shaking','sour','full'].includes(why)?null:people.filter(o=>o.i!==p.i&&!stays(o,by)&&!with_(o.i,by)&&hypot(o.x-p.x,o.z-p.z)<FRIENDS).sort((a,b)=>hypot(a.x-p.x,a.z-p.z)-hypot(b.x-p.x,b.z-p.z)||a.i-b.i)[0];return (STAYS[why]+(o?`Ask ${o.name}, over there.`:'')).trim()
  }
  // The nearest piece of street there that somebody can walk to: the other side of a wall is no place to meet.
  const ground=(x,z,i)=>{const home=isle[cell(people[i].x,people[i].z)];let best=-1,d=1e9;for(let b=-10;b<=10;b+=1)for(let a=-10;a<=10;a+=1){const c=cell(x+a,z+b);if(!street(c)||isle[c]!==home)continue;const e=hypot(midX(c)-x,midZ(c)-z);if(e<d-1e-9){d=e;best=c}}return best}
  // You walk up to somebody, so they stand straight before you, and in the picture that is behind your own back. So they step round to your side before they bow: the side where there is street and nothing between you.
  const round_=(f,ux,uz,i)=>{const a=under(f),one=hash(i??0,S.n,seed)<.5?1:-1;for(const w of [.85,.6])for(const s of [one,-one]){const c=cos(w*s),n=sin(w*s),x=ux*c-uz*n,z=ux*n+uz*c,px=a.x+x*4.8,pz=a.z+z*4.8,k=cell(px,pz),h=street(k);if(h&&abs(h*2-a.y)<2.5&&isle[k]===isle[cell(people[i??0].x,people[i??0].z)]&&sight(a,{x:px,y:h*2,z:pz}))return [x,z]}return [ux,uz]}
  // --- a friendly fight. first: whoever you asked. Beside a real fight there is nobody first, and as many friends on one side as on the other.
  function ring(by,first,[a,b],real,foe){
    S.spar=null;const f=body(by),to=first!==null?people[first]:foe,l=flat(f,to)||1,[ux,uz]=real?[(to.x-f.x[0])/l,(to.z-f.x[2])/l]:round_(f,(to.x-f.x[0])/l,(to.z-f.x[2])/l,first),pool=willing(f.x[0],f.x[2],first!==null?[first]:[]),team=[[],[]],need=[a-1,b-1]
    if(first!==null)team[1].push(first);for(const q of tails(by))if(need[0]>0&&q.i!==first&&!no(people[q.i],by)){need[0]--;team[0].push(q.i)} // who walks with you stands beside you
    while((need[0]>0||need[1]>0)&&pool.length)for(const s of [1,0])if(need[s]>0&&pool.length){need[s]--;team[s].push(pool.shift().i)}
    if(real){while(team[0].length!==team[1].length)team[team[0].length>team[1].length?0:1].pop();if(!team[0].length)return null}
    const cx=f.x[0]+ux*2.2-(real?uz*11:0),cz=f.x[2]+uz*2.2+(real?ux*11:0) // in a real fight they stand a little to the side of it
    const slot=(s,k)=>{const w=(s?1:-1)*(real?1.7:s?2.6:2.4),n=k+(s||real?0:1),side=(n%2?1:-1)*ceil(n/2)*2.5,c=ground(cx+ux*w-uz*side,cz+uz*w+ux*side,team[1][0]??team[0][0]);return c<0?null:[midX(c)+(hash(k,s+91,seed)-.5)*.6,midZ(c)+(hash(k,s+95,seed)-.5)*.6]}
    S.spar={by,first,real,at:[cx,cz],t:S.time,phase:'come',score:[0,0],size:[team[0].length+(real?0:1),team[1].length],asked:[a,b],out:0,swing:null,cool:-1e9,soft:-1e9,won:-1,hits:[],team:team.map((l,s)=>l.map((i,k)=>({i,s,slot:slot(s,k)??[people[i].x,people[i].z],ok:false,lost:0,m:'near',until:0,blow:0})))}
    for(const m of members()){people[m.i].path=[];people[m.i].brave=max(people[m.i].brave,200)}
    return S.spar
  }
  const members=()=>S.spar?S.spar.team.flat():[]
  const facing=m=>{const T=S.spar,o=T.team[1-m.s].filter(o=>o.ok),n=T.team[m.s].indexOf(m);return !T.real&&m.s&&(n===0||!o.length)?{f:T.by}:{m:o.length?o[(T.real?n:m.s?n-1:n+1)%o.length]:null}}
  const spot=o=>{if(o.f!==undefined){const f=body(o.f);return f?{x:f.x[0],y:f.x[1]-2,z:f.x[2]}:null}return o.m?people[o.m.i]:null}
  function point(s,x,y,z,hard){const T=S.spar;T.hits.push({x,y,z,t:S.time,s,hard});if(T.hits.length>8)T.hits.shift();if(!hard)return;T.score[s]++;if(over(min(255,T.score[s]),max(...T.size)))finish(s);else if(!T.real)tell(people[T.team[1][0].i],`${COUNTS[T.score[s]]??T.score[s]} for ${s===0?'you':T.size[1]>1?'us':'me'}.`)}
  function finish(won,line=''){
    const T=S.spar;if(!T||T.phase==='over')return;T.phase='over';T.won=won;T.t=S.time;const p=people[T.first??T.team[1][0]?.i??-1],[a,b]=T.score
    if(won>=0)for(const m of members()){const q=people[m.i];q.trust[T.by]=min(9,(q.trust[T.by]??0)+1);S.bouts[m.i]={n:(S.bouts[m.i]?.n??0)+1,t:S.time}}
    if(T.first!==null)S.last={i:T.first,by:T.by,sides:[...T.asked],t:S.time};if(p&&!p.inside)tell(p,line||(won===0?`${a} to ${b}. Good one! Again?`:won===1?`${b} to ${a} for us! Again?`:'All right. That was fun.'))
  }
  function spar(t){
    const T=S.spar;if(!T)return;const f=body(T.by);if(T.phase==='over'){if(t-T.t>5)S.spar=null;return}
    for(const l of T.team)for(let k=l.length-1;k>=0;k--){const p=people[l[k].i];if(p.inside||p.mood===3||S.rescue===p.i)l.splice(k,1)}
    if(!f||!T.team[1].length||T.real&&!T.team[0].length||T.first!==null&&!T.team[1].some(m=>m.i===T.first))return finish(-1,'That is too big for me!')
    if(T.real){if(S.calm&&t-T.t>4||t-T.t>90)return finish(-1)}
    else{T.out=hypot(f.x[0]-T.at[0],f.x[2]-T.at[1])>ROUND||f.x[1]-people[T.team[1][0].i].y>16?T.out+1:0;if(T.out>30)return finish(-1,'Another time, then!')}
    if(T.phase==='come'){if(members().every(m=>m.ok)||t-T.t>8){T.phase='bow';T.t=t}return}
    if(T.phase==='bow'){if(t-T.t>1.1){T.phase='on';T.t=t;for(const m of members()){m.m='guard';m.until=t+.3+.8*hash(m.i,S.n,seed)}if(!T.real)tell(people[T.team[1][0].i],'Go!')}return}
    // Your blow: whoever stands before you, near enough. A raised guard stops most of them, a step aside too.
    if(T.swing){const s=T.swing;T.swing=null;let best=null,most=1e9;for(const m of T.team[1]){const p=people[m.i],dx=p.x-f.x[0],dz=p.z-f.x[2],d=hypot(dx,dz);if((d<2||(dx*s[0]+dz*s[1])/d>.1)&&d<most&&abs(p.y+2-f.x[1])<4.5&&sight(under(f),p)){most=d;best=m}}
      if(best){const p=people[best.i],how=best.m==='reel'?2:(best.m==='guard'||best.m==='slip')&&hash(p.i,S.n,seed+9)<.62?1:0,r=touch(how,min(255,round(most*10)));if(r===2){best.m='reel';best.until=t+.9}if(r)point(0,p.x,p.y+1.7,p.z,r===2);if(T.phase==='over')return}}
    let busy=T.team[1].some(m=>m.m==='windup'&&facing(m).f!==undefined) // one at a time comes at you
    for(const m of members()){if(!m.ok||t<m.until)continue;const p=people[m.i],o=facing(m),big=o.f!==undefined,q=spot(o);if(!q)continue;const d=sight(p,q)?hypot(q.x-p.x,q.z-p.z):99,reach=big?LONG_ARM:ARM // behind a wall is far away
      if(m.m==='windup'){m.m=BLOWS[m.blow%3];m.until=t+.35;const how=big?(t-T.soft<.9?2:f.guard>=0?1:0):o.m.m==='reel'?2:o.m.m==='guard'?1:0,r=d<=reach+.7&&abs(q.y-p.y)<3.4?touch(how,min(55,round(d*10))):0
        if(r===2){if(big)T.soft=t;else{o.m.m='reel';o.m.until=t+.9}}if(r){point(m.s,(p.x+q.x)/2,p.y+1.8,(p.z+q.z)/2,r===2);if(T.phase==='over')return}continue}
      if(d>reach){m.m='near';m.until=t+.2;continue}
      const h=hash(p.i,S.n,seed+5);if(h<.42&&!(big&&busy)){m.m='windup';m.blow++;m.until=t+(big?.6:.45);if(big)busy=true}else if(h<.76){m.m='guard';m.until=t+.5+.5*hash(p.i,S.n,seed+6)}else{m.m='slip';m.blow++;m.until=t+.45}}
  }
  // One of them for a tenth of a second. A step only where there is street, and always with the eyes on the other one.
  const pace=(p,x,z,v)=>{const d=hypot(x-p.x,z-p.z);if(d<.05)return;const k=min(d,v*.1)/d,h=street(cell(p.x+(x-p.x)*k,p.z+(z-p.z)*k));if(!h||abs(h-street(cell(p.x,p.z)))>1)return;const face=p.face;go(p,x,z,v);p.face=face}
  function fights(p,t){
    const T=S.spar,m=members().find(m=>m.i===p.i),q=T.phase==='on'||T.real?spot(facing(m)):spot(m.s?{f:T.by}:{m:T.team[1][0]}),big=facing(m).f!==undefined,front=(k=.8)=>{if(q){turn(p,atan2(q.x-p.x,q.z-p.z),k);see(p,[q.x,q.y+2,q.z],140)}};p.brave=max(p.brave,190)
    if(!m.ok&&T.phase!=='over'||T.phase==='come'){const [x,z]=m.slot,d=hypot(x-p.x,z-p.z);if(d<.6||m.ok){m.ok=true;p.path=[];act(p,'guard');front();return}
      act(p,d>1.2?'run':'walk');if(d>1.8){if(!p.path.length&&spend()){p.path=way(cell(p.x,p.z),cell(x,z));if(!p.path.length&&++m.lost>3)m.ok=true}if(p.path.length)follow(p,d>4?6.2:5.2);return} // quick, you are waiting for them: round the corners, and the last step straight
      p.path=[];const was=[p.x,p.z];go(p,x,z,JOG);if(!street(cell(p.x,p.z))){[p.x,p.z]=was;m.ok=true}return}
    if(m.m==='near'&&T.phase==='on'&&q&&(p.path.length>1||!sight(p,q))){if(!p.path.length&&spend()){const c=stand(cell(q.x,q.z),4);p.path=c<0?[]:way(cell(p.x,p.z),c)}if(p.path.length){act(p,'run');follow(p,JOG);return}}
    p.path=[];if(T.phase==='bow'){act(p,'bow');front();return}if(T.phase==='over'){act(p,T.won<0?'wave':T.won===m.s?'cheer':'bow');front(.4);return}
    if(!q){act(p,'guard');return}front();const dx=q.x-p.x,dz=q.z-p.z,d=hypot(dx,dz)||1,reach=(big?LONG_ARM:ARM)*.72
    if(m.m==='near'){act(p,'guard');pace(p,q.x-dx/d*reach,q.z-dz/d*reach,3.8)}else if(m.m==='slip'){act(p,'slip');const s=m.blow%2?1:-1;pace(p,p.x-dz/d*s*2,p.z+dx/d*s*2,2.4)}
    else if(m.m==='reel'){act(p,'reel');if(m.until-t>.5)pace(p,p.x-dx/d*2,p.z-dz/d*2,2.6)}else{act(p,m.m);if(d<reach*.5)pace(p,p.x-dx/d,p.z-dz/d,1.6)}
  }
  // --- the way there
  const goal=G=>{if(G.k==='c')return G.i<0?null:{x:midX(G.i),y:street(G.i)*2,z:midZ(G.i)};const p=at(G);return !p?null:G.k==='f'?{x:p.x[0],y:p.x[1]-2,z:p.x[2]}:p}
  function guide(i,by,G,name){const q=goal(G),p=people[i],c=q?stand(cell(q.x,q.z),8):-1;if(c<0||isle[c]!==isle[cell(p.x,p.z)])return false;S.lead={i,by,goal:G,name,t:S.time,late:0,lost:0,called:S.time};p.path=[];return true}
  const arrives=(p,text)=>{if(text)tell(p,text);p.path=[];p.wait=S.time+9;S.lead=null}
  function leads(p,t){
    const L=S.lead,f=body(L.by),q=goal(L.goal);if(!f||!q)return arrives(p,'They are gone. Another time, then.');const d=flat(f,p),left=hypot(q.x-p.x,q.z-p.z),v=hypot(f.v[0],f.v[2])
    if(left<(L.goal.k==='f'?7:4.4)){act(p,'point');turn(p,atan2(q.x-p.x,q.z-p.z),.8);see(p,[q.x,q.y+2,q.z],160);if(d<LEADS)return arrives(p,L.goal.k==='c'?`Here is ${L.name}.`:`Here is ${L.name}. Say it yourself.`)}
    if(d>LEADS||f.x[1]-p.y>16){L.late+=.1;act(p,'wave');turn(p,atan2(f.x[0]-p.x,f.x[2]-p.z),.6);see(p,f.x,150);if(L.late>26||d>120)return arrives(p,'Another time, then.');if(t-L.called>7){L.called=t;tell(p,'This way!')}return}
    L.late=max(0,L.late-.05);if(!p.path.length&&spend()){const c=stand(cell(q.x,q.z),8);p.path=c<0?[]:way(cell(p.x,p.z),c);if(!p.path.length&&++L.lost>3)return arrives(p,'There is no way through on foot. It is over there.')}
    const fast=v>4||d<4;act(p,fast?'run':'walk');follow(p,fast?6:3)
  }
  // --- who comes along with you. They walk where you walked, a little behind, and stand when you stand.
  const parts=(q,text)=>{const p=people[q.i];if(text&&!p.inside)tell(p,text);p.path=[];p.wait=S.time+4;S.tail=S.tail.filter(o=>o!==q)}
  function trails(p,t,q){
    const f=body(q.by);if(!f)return parts(q,'');if(t-q.t>FREE)return parts(q,'I have to get back now. That was a good walk.');const d=flat(f,p),up=f.x[1]-p.y>16,all=tails(q.by),gap=3.2+1.2*all.indexOf(q),cut=q.lost>2,look=()=>{turn(p,atan2(f.x[0]-p.x,f.x[2]-p.z),.5);see(p,f.x,140)}
    if(up||cut||d>AFTER)q.late+=.1;else{q.late=max(0,q.late-.2);if(!q.late)q.told=0}
    if(q.late>LOOKS||d>SIGHT)return parts(q,'I stay here, then. See you!');const why=up?1:cut?2:d>AFTER?4:0;if(why&&!(q.told&why)){q.told|=why;tell(p,up?'I can not fly! I wait for you here.':cut?'I can not get through there. I wait for you here.':'Wait for me!')}
    if(up){p.path=[];act(p,q.late<3?'wave':'look');look();return}
    const o=all.map(o=>people[o.i]).find(o=>o!==p&&hypot(o.x-p.x,o.z-p.z)<1.5) // two of them do not stand in one another
    if(d<gap+(p.path.length?0:1.6)){p.path=[];q.lost=0;act(p,'look');look();if(d<1.8&&d>1e-6)pace(p,p.x*2-f.x[0],p.z*2-f.x[2],2);else if(o)pace(p,p.x*2-o.x+(p.i<o.i?.1:-.1),p.z*2-o.z,1.6);return}
    const c=stand(cell(f.x[0],f.x[2]),6);if(c<0){act(p,'look');look();return} // you stand where nobody can walk
    if((!p.path.length&&(!cut||t>q.next)||t>q.next&&hypot(midX(c)-midX(q.c),midZ(c)-midZ(q.c))>5)&&spend()){q.c=c;q.next=t+.8;const l=way(cell(p.x,p.z),c);if(l.length){p.path=l;q.lost=0}else if(cell(p.x,p.z)!==c)q.lost++}
    if(!p.path.length){act(p,cut&&q.late<3?'wave':'look');look();return}const v=hypot(f.v[0],f.v[2]),fast=d>8||v>4;act(p,fast?'run':'walk');follow(p,d>7?6.6:fast?5.2:2.8)
  }
  // --- talking
  const gone=(c,by)=>{const f=body(by),p=at(c);if(!f||!p)return true;const far=c.k==='f'?hypot(p.x[0]-f.x[0],p.x[1]-f.x[1],p.x[2]-f.x[2]):hypot(p.x-f.x[0],p.y+2-f.x[1],p.z-f.x[2]);return far>(c.k==='f'?BIG:WORKS)+LEAVES||c.k==='p'&&(p.inside||p.mood===3)||c.k==='f'&&!S.calm}
  // Who you mean: whoever is nearest, and a little rather who stands before you.
  function near(by,most=1e9){
    const f=body(by);if(!f||S.know.apart)return null;let best=null,d=1e9;const look=(c,x,y,z,reach)=>{const dx=x-f.x[0],dz=z-f.x[2],e=hypot(dx,y-f.x[1],dz);if(e>min(most,reach))return;const k=e*(1.25-.25*(f.face[0]*dx+f.face[2]*dz)/(hypot(dx,dz)||1));if(k<d){d=k;best={...c,far:e}}}
    for(const p of people)if(!p.inside&&p.mood!==3&&abs(p.x-f.x[0])<WORKS&&abs(p.z-f.x[2])<WORKS&&meets(under(f),p))look({k:'p',i:p.i},p.x,p.y+2,p.z,S.work.some(w=>w.i===p.i)?WORKS:NEAR);if(S.calm)for(const o of S.bodies)if(o.i!==by)look({k:'f',i:o.i},...o.x,BIG);S.sisters.forEach((q,i)=>look({k:'s',i},...q,WORKS));return best
  }
  const LINES={fight:[['One against one','fight me'],['Two against two','2 against 2'],['Three against three','3 against 3']],yes:[['Yes, let’s go','yes'],['Not now','no']],spar:[['Stop','stop'],['Go on','']],again:[['Again','again'],['Two against two','2 against 2'],['That was enough','no']],
    main:c=>[['Let’s fight','>fight'],...c.k==='p'&&with_(c.i,c.by)?[['Take me somewhere','>go'],['Stay here','stay here']]:[c.k==='p'?['Let’s go','>walk']:['Take me somewhere','>go'],c.k==='p'&&job(c.i)?['I have an idea for it','>work']:['Who is here?','who is here']]],
    walk:[['Follow me','follow me'],['Take me somewhere','>go'],['Goodbye','goodbye']],
    go:c=>{const w=S.know.world,f=body(c.by),o=w?null:S.work.filter(q=>!(c.k==='p'&&c.i===q.i)&&!people[q.i].inside).map(q=>people[q.i]).sort((a,b)=>flat(f,a)-flat(f,b)||a.i-b.i)[0];return [...[['Lantern Reach','take me to lantern reach',1],['Bell Deep','take me to bell deep',2],['Spark City','take me to spark city',0]].filter(q=>q[2]!==w).slice(0,2),o?['To '+o.name+', who builds','take me to '+o.name]:w?['Who is here?','who is here']:['The harbour','take me to the harbour']]},
    work:c=>(job(c.i)?.say??[]).map(s=>[s,'='+s])}
  const open_=(c,by)=>c.k==='f'&&(S.asked?.to===by&&S.asked.by===c.i||S.offers&&!plays(c.i))
  const which=(c,by)=>open_(c,by)&&c.menu==='main'?'yes':sparring()&&S.spar.by===by&&!S.spar.real?'spar':S.last?.by===by&&c.k==='p'&&c.i===S.last.i&&S.time-S.last.t<14&&c.menu==='main'?'again':c.menu
  const picks=by=>{const c=S.chats[by];if(!c)return [];const l=LINES[which(c,by)];return (typeof l==='function'?l(c):l).slice(0,3)}
  function open(by){
    const c=near(by);if(!c)return null;const chat={k:c.k,i:c.i,by,menu:'main'};S.chats[by]=chat;let line='';const w=which(chat,by)
    if(w==='main'){if(c.k==='p'){const p=people[c.i],trust=p.trust[by]??0;if(S.lead?.i!==p.i)line=job(p.i)?work.talk(by,[p.x,p.y+2,p.z])?.line??'':speak(c,trust<-1?'What do you want?':trust>1?'It is you! What do you need?':any(c.i,HI),by)}
      else line=speak(c,c.k==='s'?'We see all of it from up here. Yes?':any(c.i,BIGS),by)}
    return {...chat,name:name(c),line}
  }
  const close=by=>{const c=S.chats[by];S.chats[by]=null;if(c&&S.talk?.by===by)work.talk.end();return !!c}
  function census(by,c){
    const f=body(by),out=people.filter(p=>!p.inside),o=S.bodies.find(q=>q.i!==by),l=out.filter(p=>!(c.k==='p'&&c.i===p.i)).sort((a,b)=>flat(f,a)-flat(f,b)||a.i-b.i).slice(0,2).map(p=>p.name)
    return `${out.length} of us are out here.${l.length>1?` ${l[0]} and ${l[1]} are close by.`:''}${o&&!(c.k==='f'&&c.i===o.i)?` ${name({k:'f',i:o.i})}${plays(o.i)?', who plays too,':''} is ${metres(f,{x:o.x[0],z:o.x[2]})} metres from you.`:''}${S.sisters.length&&c.k!=='s'?' The sisters sit up there.':''}`
  }
  function doing(by,c){
    if(c.k==='s')return 'We watch over the street, and sometimes we sing.';if(c.k==='f')return 'I train. Every day a little.'
    const p=people[c.i],w=S.work.map(w=>people[w.i]).filter(q=>!q.inside).sort((a,b)=>hypot(a.x-p.x,a.z-p.z)-hypot(b.x-p.x,b.z-p.z)||a.i-b.i)[0]
    return (p.small?'I am building a boat. A small one.':p.trade===2?'I fish. It is slow and I like it.':p.old?'I sit here and watch you fly.':p.trade===4?'I carry bread around.':'I live here, that is all.')+(w?` ${w.name} is building something, ${round(hypot(w.x-p.x,w.z-p.z))} metres from here.`:'')
  }
  // Two who play. The question stands over the head of whoever asked, and nothing happens until the other one says yes.
  const ask=(by,to,sides=[1,1])=>{S.asked={by,to,sides:[...sides],t:S.time};const n=name({k:'f',i:to});aloud({k:'f',i:by},max(...sides)>1?`${n}, ${sides[0]} against ${sides[1]}?`:`${n}, do you want to fight?`,by)}
  // Somebody asks for a fight with the button and not with words. true: it may begin now.
  function dare(by){const o=S.bodies.find(f=>f.i!==by);if(!S.calm||!o||!plays(o.i)||!plays(by))return true;const q=S.asked;if(q?.to===by&&q.by===o.i){S.asked=null;return true}if(q?.by!==by)ask(by,o.i);return false}
  function begin(by,c,sides){
    if(c.k==='f'){S.asked=null;const o=at(c);const T=max(...sides)>1?ring(by,null,sides,true,{x:o.x[0],z:o.x[2]}):null;return {do:{fight:true},line:T?'Bring your friend, I bring mine. Come on!':max(...sides)>1?NOBODY+'Come on!':'Here and now. Come on!'}}
    const T=ring(by,c.i,sides,false),[a,b]=T.size,list=l=>l.map(m=>people[m.i].name).join(' and ')
    return {do:null,line:a+b===2?(max(...sides)>1?NOBODY:'All right! ')+'First to three touches.':`${b>1?list(T.team[1].slice(1))+' with me':'Only me here'}, ${a>1?list(T.team[0])+' with you':'only you there'}. First to ${max(a,b)===2?'five':'seven'}!`}
  }
  // You say something to whoever you talk to.
  function hear(by,text){
    const h=understand(text,names(),S.know.homes),c=S.chats[by],out={act:h.act,name:c?name(c):'',line:'',wish:null,do:null,end:false},f=body(by),ends=()=>{out.end=true;close(by);return out}
    if(!c){ // stop is heard wherever you stand, and a goodbye by whoever walks with you
      if(h.act!==STOP&&h.act!==BYE||!f)return null;if(h.act===STOP){if(!S.calm){out.do={stop:true};return out}if(sparring()&&S.spar.by===by){finish(-1);return out}}
      if(S.lead?.by===by){arrives(people[S.lead.i],'All right. Another time.');return out}const l=tails(by);for(const q of l)parts(q,h.act===BYE?any(q.i,BYES):'All right, I stay here.');return l.length?out:null}
    if(!h.words)return out;const say=t=>{out.line=t?speak(c,t,by):''}
    const again=h.again&&S.last?.by===by?S.last:null,opens=open_(c,by),sides=again?again.sides:opens&&h.act===YES&&S.asked?S.asked.sides:h.sides,inside=sparring()&&S.spar.by===by
    const other=h.who&&h.who!==name(c)&&(h.act===FIGHT||h.act===GO)?S.know.who.includes(h.who)?{k:'f',i:S.know.who.indexOf(h.who)}:h.who==='the sisters'?{k:'s',i:1}:S.know.sisters.includes(h.who)?{k:'s',i:S.know.sisters.indexOf(h.who)}:{k:'p',i:people.findIndex(p=>p.name===h.who)}:null
    const act_=other?GO:h.act,P=h.place;const along=c.k==='p'&&with_(c.i,by);let facts=((act_===FOLLOW?along:inside||act_===STOP&&(S.lead?.by===by||along))?ON:0)|(opens?OPEN:0),why=''
    if(act_===GO&&!other&&!P&&!h.to&&!h.who){c.menu='go';say('Where do you want to go?');return out}
    if(act_===FIGHT||act_===YES&&opens){why=cannot(by,c);if(c.k==='f'&&plays(c.i))facts|=OTHER}
    if(act_===FOLLOW&&!along){why=stuck(by,c);if(c.k==='f'&&plays(c.i))facts=OTHER} // an open question to fight is no yes to that
    if(act_===GO){if(inside)why='Not while we are at it. Say stop first.';if(h.who&&!other)facts|=THERE|HERE;else if(other?!!at(other)&&!(other.k==='p'&&people[other.i].inside):P&&(P.here||P.home||P.world<S.know.worlds))facts|=THERE;if(P?.world===S.know.world||P?.home&&P.home===S.know.home)facts|=HERE}
    const r=reply(act_,facts|(why?CANNOT:0));if(r!==SAYS)c.menu='main'
    if(r===WISHED){const j=c.k==='p'?job(c.i):null;out.wish={id:j?j.id:'street',words:h.words};if(j){thanks(c.i,by);say('That is not there yet. I wrote it down for my work.')}else say('That I can not do yet. '+kept());return out}
    if(r===REFUSES){say(why);return out}
    if(r===NOT_YET){
      if(other){say(`${h.who} is not out just now.`);return out}
      if(P?.id==='own-world'&&S.know.post&&/^(my|our)\b/i.test(h.to)){out.do={post:true};say('Yours grows out of a post. Give me the words, and we stand in it.');return ends()}const w=S.work.find(w=>/world.*post|post.*world/i.test(work.list.get(w.id)?.what??'')),q=w&&people[w.i];out.wish={id:'place',words:h.words}
      say(P?.id==='own-world'?`${/^(my|our|your)\b/i.test(h.to)||!h.to?'Your own world':h.to} is not there yet.${q?` ${q.name} is building worlds out of posts.`:''} ${kept()}`:P?`There is no way to ${P.name} from here yet. ${kept()}`:`I do not know the way to ${h.to}. ${kept()}`);return out}
    if(r===ENDS){
      if(opens&&S.asked){S.asked=null;aloud({k:'f',i:by},'Not now.',by)}else if(opens){S.offers=false;say('Another time.')}else if(act_===BYE){const w=S.lead?.by===by?S.lead.i:-1;if(w>=0)arrives(people[w],c.k==='p'&&c.i===w?'':'All right. Another time.');for(const q of tails(by))if(c.k==='p'&&q.i===c.i)parts(q,'');if(inside&&S.spar.first===c.i&&c.k==='p')finish(-1);say(any(c.i,BYES))}
      else if(S.lead?.by===by)arrives(people[S.lead.i],out.line='All right. Another time.');else if(inside){finish(-1);out.line='All right. That was fun.'}else for(const q of tails(by))if(q.i===c.i)parts(q,out.line='All right, I stay here.')
      return ends()}
    if(r===ASKS&&act_===FOLLOW){aloud({k:'f',i:by},`${name(c)}, come with me!`,by);out.line=S.aloud.at(-1).text;return ends()} // they have hands of their own
    if(r===ASKS){ask(by,c.i,sides);out.line=S.aloud.at(-1).text;return ends()}
    if(r===BEGINS&&act_===FOLLOW){const p=people[c.i];p.path=[];S.tail.push({i:c.i,by,t:S.time,late:0,lost:0,next:0,c:cell(p.x,p.z),told:0});say(any(c.i,COMES));return ends()}
    if(r===BEGINS&&act_!==GO){const b=begin(by,c,sides);out.do=b.do;say((h.most?MANY:'')+b.line);return ends()}
    if(r===BEGINS&&!other&&P.home){out.do={home:P.home};say(`${P.name}. Take my hand!`);return ends()}
    if(r===BEGINS&&!other&&P.world!==undefined){out.do={go:P.world};say(c.k==='f'?`${P.name}! Together, then. Up!`:`${P.name}! Straight up. Come down again if you want to stay.`);return ends()}
    if(r===BEGINS){
      const G=other??{k:'c',i:stand(cell(0,0),40)},nm=other?h.who:P.name,first=other&&h.act===FIGHT?`Ask ${h.who} yourself. `:'',who=c.k==='p'?people[c.i]:willing(f.x[0],f.x[2],[],90)[0]
      if(who&&guide(who.i,by,G,nm)){say(first+(c.k==='p'?'Come, I know the way.':`${who.name} knows the way. Follow them.`));return ends()}
      const q=goal(G);say(first+(q?`${nm[0].toUpperCase()+nm.slice(1)} is ${metres(f,q)} metres ${where(f,q)}. There is no way on foot, you have to fly.`:'I can not see it from here.'));return out}
    say(act_===WHO?census(by,c):act_===WHAT?(c.k==='p'&&job(c.i)?null:doing(by,c)):act_===HELLO?'Hello! Say what you need.':act_===ABLE?'Say fight, follow me, who is here, or a place. I do it, or I say no. Anything else I write down.':act_===FOLLOW?'I am right behind you already.':act_===GO?h.who?'That is me!':'You are standing in it.':act_===FIGHT?'We are at it already!':act_===YES?'Yes to what? Say it whole.':'All right.')
    if(act_===WHAT&&!out.line){const p=people[c.i];out.line=work.talk(by,[p.x,p.y+2,p.z])?.line??''}return act_===NO||act_===STOP?ends():out
  }
  const where=(f,q)=>{const a=atan2(q.x-f.x[0],q.z-f.x[2])-atan2(f.face[0],f.face[2]);return ['straight ahead','to your left','behind you','to your right'][((round(a/(PI/2))%4)+4)%4]}
  function pick(by,k){
    const c=S.chats[by],l=picks(by)[k];if(!l)return null;const [text,w]=l,out={act:-1,name:name(c),line:'',wish:null,do:null,end:false,said:text}
    if(!w){close(by);return {...out,end:true}}if(w[0]==='>'){c.menu=w.slice(1);return out}
    if(w[0]==='='){c.menu='main';return {...out,act:WISH,line:thanks(c.i,by),wish:{id:job(c.i).id,words:w.slice(1)}}}return {...hear(by,w),said:text}
  }
  return {near,open,close,hear,pick,picks:by=>picks(by).map(l=>l[0]),dare,ask,name,fights:i=>!!mine(i)&&!S.spar.real,busy:i=>!!mine(i)||S.lead?.i===i||S.calm&&S.tail.some(q=>q.i===i)||S.chats.some(c=>c?.k==='p'&&c.i===i),
    // What the page knows and the street does not: names, which bodies are played, which world this is, and whether it is just now left behind.
    know(k){Object.assign(S.know,k)},
    // Every step of the fight. A blow of yours is one breath of air, and it counts where a friendly fight is on.
    event(e,s){const T=S.spar;if(e.type!=='fist'||!T||T.real||T.phase!=='on'||e.by!==T.by||s.time<T.cool)return;const f=(s.f??[]).find(f=>f.i===e.by);if(!f)return;const l=hypot(f.face[0],f.face[2])||1;T.swing=[f.face[0]/l,f.face[2]/l];T.cool=s.time+.3},
    step(s,bodies,t){
      S.bodies=bodies.filter(f=>f.i<4).map(f=>({i:f.i,x:[f.x[0],f.x[1],f.x[2]],v:[...(f.v??[0,0,0])],face:[...(f.face??[0,0,1])],guard:f.guard??-1}));const calm=s.climb?.mood!=='fight',offers=!!s.climb?.asks;if(calm&&!S.calm)S.rests=t;S.calm=calm;S.offers=offers
      S.aloud=S.aloud.filter(q=>t-q.t<q.lasts);if(S.asked&&(t-S.asked.t>WAITS||!body(S.asked.to)||!body(S.asked.by)||!calm))S.asked=null
      S.chats.forEach((c,by)=>{if(c&&gone(c,by))close(by)});for(const i in S.bouts)if(t-S.bouts[i].t>60)delete S.bouts[i];if(S.lead&&(people[S.lead.i].inside||people[S.lead.i].mood===3))S.lead=null;if(S.tail.length)S.tail=S.tail.filter(q=>!people[q.i].inside&&people[q.i].mood!==3&&S.rescue!==q.i);spar(t)
    },
    // What they do now because of you. true: this is all they do.
    mine(p,t){
      if(mine(p.i)){fights(p,t);return true}
      const c=S.chats.find(c=>c?.k==='p'&&c.i===p.i),f=c&&body(c.by);if(f){if(S.lead?.i!==p.i)p.path=[];p.fear=max(0,p.fear-4);act(p,'talk');turn(p,atan2(f.x[0]-p.x,f.x[2]-p.z),.5);see(p,f.x,130);return true}
      if(S.lead?.i===p.i){leads(p,t);return true}
      const w=S.calm&&S.tail.find(q=>q.i===p.i);if(w){trails(p,t,w);return true}
      // Whoever is near a friendly fight stops and watches, and nobody stands in it.
      const T=S.spar;if(!T||T.phase==='come'||S.work.some(w=>w.i===p.i)||S.wish?.i===p.i||S.wish?.j===p.i||S.visit?.i===p.i)return false;const dx=p.x-T.at[0],dz=p.z-T.at[1],d=hypot(dx,dz);if(d>17||hash(p.i,83,seed)<.25)return false
      p.path=[];if(d<5.5){const c=stand(cell(T.at[0]+dx/(d||1)*8,T.at[1]+dz/(d||1)*8),3);if(c>=0){act(p,'walk');go(p,p.x+(midX(c)-p.x),p.z+(midZ(c)-p.z),2);if(!street(cell(p.x,p.z))){p.x=p.ox;p.z=p.oz}return true}}
      const hot=T.hits.some(h=>h.hard&&t-h.t<1.3)||T.phase==='over'&&T.won>=0;act(p,hot&&hash(p.i,T.score[0]*7+T.score[1],seed)<.6?'cheer':'look');turn(p,atan2(-dx,-dz),.5);see(p,[T.at[0],p.y+2,T.at[1]],120);return true
    },
    anew(){S.chats=[null,null,null,null];S.asked=S.spar=S.lead=S.last=null;S.tail=[];S.aloud=[];S.bouts={};S.rests=-1e9;S.offers=false}
  }
}
