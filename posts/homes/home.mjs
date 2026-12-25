// A home: a small world of somebody's posts, each one grown into the thing that it means. Pure: numbers and words only.
//
//   world: {id, name, by, v, from, line, look, grow?, drafts?, posts:[{id, text, says?, day, thing?, size?, mood?, near?, answers?:{home, post}, from?, draft?}]}      homes/all.mjs
//   homePlan(world, {at, land}) -> what a post town's plan is (streets, signs, paints, sky, box), and things:[{id, thing, at:[x,y,z] metres, r, h, post}]
//   lands(world) -> how many lands its posts need. One land carries thirteen.
//   fork(world, {id, by}) -> the same place under a new name, that says where it came from. The first one is untouched.
//   lift(world, thing, other) -> the other world, with that one thing standing in it too, and where it was first grown.
//   grow(world, text, more) -> the world with one more post
//
// Rule: where a world lies is not written in it. That is in MAP (homes/all.mjs) alone, so moving a world changes nothing inside it.
// Rule: the same world is the same place on every machine. A thing that is there keeps its place when another one grows.
import {IDS,X,Y,Z,span,wheel} from '../plan.mjs'
import {read} from '../read.mjs'
import {grown,thingOf,seedOf,THINGS} from './things.mjs'
const {PI,sin,cos,min,max,round,floor,hypot,atan2,abs}=Math,say=v=>round(v*1000)/1000+0
export const CARRIES=13,INNER=5,WAY=36
const C=X/2,R1=23,R2=50
// Where the n-th thing stands, in blocks from the middle. The first is the middle, five go round it, the rest go round those.
export function spot(n){if(!n)return [0,0,4];const inner=n<=INNER,k=inner?n-1:n-1-INNER,of=inner?INNER:CARRIES-1-INNER,a=inner?-PI/2+PI/of+k*2*PI/of*2:-PI/2+k*2*PI/of*3+.12,r=inner?R1:R2;return [round(cos(a)*r),round(-sin(a)*r),inner?2:1]}
export const lands=w=>max(1,Math.ceil((w.posts?.length??0)/CARRIES))
const wrap=(t,most)=>{const rows=[];let row='';for(const w of t.split(/\s+/)){if(row&&[...row+' '+w].length>most){rows.push(row);row=w}else row=row?row+' '+w:w}if(row)rows.push(row);return rows}
export function words(text){ // the lines of a sign: as many as make a good leaf, never more than eight
  const n=[...text].length,most=n<44?16:n<90?21:n<150?26:30;let rows=wrap(text,most);if(rows.length>8){rows=rows.slice(0,8);rows[7]=rows[7].replace(/[\s.,;:!?]*$/,'')+'…'}return rows
}
const MOOD={calm:.8,bright:1.25,playful:1.1,strange:.9,tender:.9,restless:1.1,brave:1.15,quiet:.6}
function paints(look){
  const P={},put=(id,c,gloss=.35,e=0)=>{P[id]=[...c,gloss,...c.map(v=>round(v*e*1e4)/1e4),0]},l=look.lit??1.5
  ;[[.60,.20,25],[.72,.17,55],[.84,.165,92],[.66,.16,145],[.60,.15,245],[.58,.19,300]].forEach((c,k)=>put(IDS.house[k],wheel(...c),.45,.05))
  put(IDS.chief,wheel(.93,.04,85),.5,.05);put(IDS.against,wheel(.26,.03,285),.5);put(IDS.jam,wheel(.46,.085,52),.3)
  put(IDS.land,look.land??wheel(.66,.13,138),.15);put(IDS.land2,look.land2??wheel(.72,.12,122),.15);put(IDS.street,look.street??wheel(.87,.055,85),.2);put(IDS.shore,look.land2??wheel(.86,.05,82),.2);put(IDS.deep,look.land?look.land.map(v=>v*.6):wheel(.42,.07,60),.1)
  put(IDS.lit,look.lit_??[.36,.62,1],.6,l);put(IDS.lamp,[1,.78,.42],.6,l*1.2);return P
}
export function homePlan(world,{land=0,at=null}={}){
  const seed=seedOf(world.id+land),own=(world.posts??[]).slice(land*CARRIES,(land+1)*CARRIES),answered=new Set(own.map(p=>p.answers?.home===world.id?p.answers.post:null).filter(Boolean))
  const things=[],signs=[],streets=[],edge=[[0,0]]
  const R=own.length>1+INNER?R2+11:own.length>1?WAY+5:20
  own.forEach((p,n)=>{
    const got=read(String(p.text??'').replace(/…/g,'⋯')),quiet=!got.words?.length||got.kind==='hush'||got.kind==='none'||got.kind==='link',text=quiet?'':got.text.replace(/⋯/g,'…'),name=Object.hasOwn(THINGS,p.thing??'')?p.thing:quiet?'flower':thingOf(text),g=grown(name,seedOf(world.id+p.id+text),{text,answered:answered.has(p.id)}),[sx,sz,base]=spot(n),x=C+sx,z=C+sz
    // Between the five and the rest goes a round way. Everything has its front to it, and the middle looks to the south, where people come from.
    const l=hypot(sx,sz),o=n<=INNER?1:-1,face=n?[say(o*sx/l),say(o*sz/l)]:[0,1],turn=atan2(face[0],face[1]),c=cos(turn),s=sin(turn)
    const cells=[];const seen=new Set;for(const [a,y,b,id] of g.cells){const u=round(a*c+b*s),w=round(-a*s+b*c),k=u+','+y+','+w;if(seen.has(k))continue;seen.add(k);cells.push([x+u,base+y,z+w,id])}
    // Turning round leaves pinholes. A place with matter on two sides of it is full.
    const all=new Map(cells.map(q=>[q[0]+X*(q[2]+Z*q[1]),q[3]]));if(n)for(const [i] of [...all])for(const d of [1,X]){if(!all.has(i+d)&&all.has(i+2*d))all.set(i+d,all.get(i))}
    const holds=[...all.keys()],heart=[(sx+g.heart[0]*c+g.heart[2]*s+.5)*2,(base+g.heart[1])*2+1,(sz-g.heart[0]*s+g.heart[2]*c+.5)*2].map(say)
    const it={id:p.id,thing:name,at:[say((sx+.5)*2),(base+1)*2,say((sz+.5)*2)],x,z,base,r:g.r,h:g.h,hole:g.hole??0,all,face,heart,post:p,sign:-1};things.push(it)
    if(text){const rows=words(text),size=rows.length>5?1.02:rows.length>3?1.25:1.5,out=(n?(g.front??g.r)+1.5:g.r-1)*2;it.sign=signs.length
      signs.push({of:'post',thing:n,rows,size,weight:n?.6:1,face:[...face],heart,out,...(g.front?{flank:(g.r+1.5)*2,front:[...face]}:null),holds,at:[say(heart[0]+face[0]*out),say((base+1)*2+(n?6:6.8)),say(heart[2]+face[1]*out)],house:n,lamp:-1,reach:n?36:48})}
    // The way to it.
    if(n){const from=n<=INNER?[0,0,4]:((q)=>q)(spot(1+[...Array(INNER).keys()].map(k=>[hypot(spot(k+1)[0]-sx*.56,spot(k+1)[1]-sz*.56),k]).sort((a,b)=>a[0]-b[0])[0][1])),d=[sx-from[0],sz-from[1]],L=hypot(...d),side=[-d[1]/L,d[0]/L],w=((seedOf(p.id)%7)-3)*.9,pts=[],hs=[],a0=n<=INNER?11:0,a1=L-g.r+1
      if(n<=INNER)for(let t=a0;t<=a1;t+=.8){const u=t/L,b=sin(PI*u)*w;pts.push([say(C+from[0]+d[0]*u+side[0]*b),say(C+from[1]+d[1]*u+side[1]*b)]);hs.push(round(from[2]+(base-from[2])*min(1,max(0,(t-a0)/(a1-a0)))))}
      else{ // round the thing in front, not through it
        const A=atan2(sz,sx),r0=13,r1=R2-g.r+1;let off=0;for(let k=0;k<12;k++){const t=(k%2?-1:1)*Math.ceil(k/2)*.12;if([...Array(INNER).keys()].every(q=>{const [a,b]=spot(q+1);return abs(cos(A+t)*b-sin(A+t)*a)>9||cos(A+t)*a+sin(A+t)*b<0})){off=t;break}off=t}
        for(let r=r0;r<=r1;r+=.8){const u=(r-r0)/(r1-r0),b=A+off*sin(PI*min(1,u*1.15))*(1-u*.25)*(u<.95?1:.4);pts.push([say(C+cos(b)*r),say(C+sin(b)*r)]);hs.push(round(4+(base-4)*min(1,max(0,u*1.1))))}}
      if(pts.length)streets.push({pts,half:1.7,hs})}
  })
  // A round place about the middle, and one way in from the south.
  const plaza=[];for(let i=0;i<=72;i++){const a=i/72*2*PI;plaza.push([say(C+cos(a)*11.5),say(C+sin(a)*11.5)])}streets.unshift({pts:plaza,half:1.9,hs:plaza.map(()=>4)})
  if(own.length>1){const ring=[];for(let i=0;i<=200;i++){const a=i/200*2*PI;ring.push([say(C+cos(a)*(WAY+.8*sin(a*5+seed%6))),say(C+sin(a)*(WAY+.8*sin(a*5+seed%6)))])}streets.push({pts:ring,half:2,hs:ring.map(()=>2)})}
  const way=[],hw=[];for(let r=12;r<=R-3;r+=.8){way.push([say(C+sin(r*.17)*1.6),say(C+r)]);hw.push(round(max(1,4-(r-12)/(R-15)*3)))}streets.push({pts:way,half:2,hs:hw})
  const P=paints(world.look??{}),k=world.look??{},box=[C-R,C-R,C+R,C+R].map(v=>round(max(2,min(X-3,v))))
  return {kind:'home',form:'home',home:world.id,land,name:world.name,says:world.line??'',seed,houses:[],lamps:[],things,signs,streets,chief:0,box,ground:{x:C,z:C,r:R},pool:null,paints:P,sky:{sky:k.sky??[.15,.36,.68],glow:k.glow??[1,.62,.31],sea:k.sea??[.012,.11,.17],land:P[IDS.land].slice(0,3).map(v=>round(v*.6*1e4)/1e4),cloud:k.cloud??.42,sun:k.sun??.32},place:at,ink:'light',
    tint:(()=>{const S=32,a=P[IDS.land],b=P[IDS.land2],o=[];for(let z=0;z<S;z++)for(let x=0;x<S;x++){const t=.5+.5*sin(x*.7+seed%5)*sin(z*.6+seed%3);for(let q=0;q<3;q++)o.push(round((a[q]*(1-t)+b[q]*t)*1e4)/1e4)}return o})(),light:null,arrive:{at:[0,40,R*2],look:[0,6,0]},corner:null}
}
// ---- one post answers another: a thin path of light between two homes
// ties(world, homes) -> [{thing, home, post, name}]   thing: the number of the thing here, home and post: where the light goes
export function ties(world,homes={}){
  const own=world.posts??[],out=[],at=id=>own.findIndex(p=>p.id===id);own.forEach((p,i)=>{const a=p.answers;if(a&&a.home!==world.id&&homes[a.home])out.push({thing:i,home:a.home,post:a.post,name:homes[a.home].name})})
  for(const [id,w] of Object.entries(homes))if(id!==world.id)for(const p of w.posts??[])if(p.answers?.home===world.id&&at(p.answers.post)>=0)out.push({thing:at(p.answers.post),home:id,post:p.id,name:w.name});return out
}
export const LONG=170 // metres of light. Past the middle of it you are in the other home
export function light(from,here,there,n=44){ // the path, from the heart of a thing towards the place where the other world lies
  const d=here&&there?there.map((v,k)=>v-here[k]):[0,1,0],l=hypot(d[0],d[2])||1,[x,z]=[d[0]/l,d[2]/l],P=[];for(let i=0;i<=n;i++){const t=i/n,q=t*LONG,w=3.2*sin(t*PI)*sin(t*7);P.push([from[0]+x*q*.62*Math.pow(t,.35)-z*w,from[1]+q*.80*(.35+.65*t),from[2]+z*q*.62*Math.pow(t,.35)+x*w].map(say))}return P
}
// ---- taking a world with you
const copy=v=>JSON.parse(JSON.stringify(v))
const NAME=/^[a-z0-9][a-z0-9-]{0,39}$/
export function fork(world,{id,by,name}={}){if(!NAME.test(id??''))throw new Error('A world needs a short name of small letters.');if(id===world.id)throw new Error('A copy needs a name of its own.');return {...copy(world),id,by:by??'',v:1,from:world.id,...(name?{name}:null)}}
export function lift(world,thing,other){
  const t=world.posts.find(p=>p.id===thing);if(!t)throw new Error('There is no such thing in that world.')
  const o=copy(other),has=new Set(o.posts.map(p=>p.id));let id=t.id,n=2;while(has.has(id))id=t.id+'-'+n++
  const got=copy(t);delete got.near;return {...o,v:(o.v??1)+1,posts:[...o.posts,{...got,id,from:t.from??world.id+'/'+t.id}]}
}
export function grow(world,text,more={}){
  const got=read(text);if(got.kind==='none'||got.kind==='link')return {says:got.says}
  const o=copy(world),has=new Set(o.posts.map(p=>p.id));let n=o.posts.length+1;while(has.has('p'+n))n++
  const quiet=got.kind==='hush';return {world:{...o,v:(o.v??1)+1,posts:[...o.posts,{id:'p'+n,day:'draft',draft:true,text:quiet?'':got.text,thing:quiet?'flower':thingOf(got.text),...more}]},id:'p'+n}
}
