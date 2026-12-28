// What the town remembers of you, and what it asks of you.
//
// Rule: only what the fight itself says happened is remembered, and only if somebody could see it. Whoever saw it keeps it. A town has a few such faces (FACES), and they stay the same.
// Rule: when you stand still on a street and it is quiet, the one who saw it walks up to you and says so, in one line, once. If they cannot come, somebody near you has heard it from them.
// Rule: one wish at a time, from one person. It is done by going there and coming back. Nobody is told off for leaving it: after a while a boat or a stair does it.
// Rule: nothing here touches the fight. Whoever you carry weighs nothing and is only drawn on your back.
// No page, no clock and no dice. All of it is in S, like the rest of the street.
const {hypot,min,max,floor,atan2,abs}=Math
export const FACES=5,KEEPS=10,STILL=8,REST_=6,FIRST=14,AGAIN=40,REACH=5.5,LONG=5,WALKS=26 // faces, things they keep, steps you stand still, s between two that come, s until the first wish and between two, m, s a line of theirs stands, and how many steps of the street (2 m) somebody walks to reach you
export const WISHES=['sea','roof','word']
const CELL=2,flat=(p,x)=>hypot(p.x-x[0],p.z-x[2])
export function makeKnows({S,g,seed,hash,street,cell,midX,midZ,stand,way,isle,say,see,turn,act,follow,spend,jog,work=null,tell=null}){
  const {people}=S,{X,Y,Z}=g,size=X*Z
  Object.assign(S,{deeds:[],faces:[],visit:null,wish:null,next:FIRST,wished:0,told:-1e9,guests:[0],asks:-1,still:[0,0,0,0]})
  const full=(x,y,z)=>{const a=floor(x/CELL+X/2),b=floor(y/CELL),c=floor(z/CELL+Z/2);return a>=0&&b>=0&&c>=0&&a<X&&b<Y&&c<Z&&g.cells[a+X*(c+Z*b)]>0}
  // The first block on a line, in metres from its start. 0: nothing in the way.
  const meets=(a,d,most)=>{for(let l=1.5;l<most;l+=1.5)if(full(a[0]+d[0]*l,a[1]+d[1]*l,a[2]+d[2]*l))return l;return 0}
  const sees=(p,at)=>{const v=[at[0]-p.x,at[1]+1.5-p.y-1.7,at[2]-p.z],l=hypot(...v)||1;return !meets([p.x,p.y+1.7,p.z],v.map(k=>k/l),l-2.5)}
  // The edge of the square, where the streets begin.
  const ring=[];for(let c=0;c<size;c++){const x=c%X+.5-X/2,z=floor(c/X)+.5-Z/2,d=x*x+z*z;if(d>13.2*13.2&&d<225&&g.cells[c])ring.push(c)}
  let whole=ring.length
  const name=k=>people[k]?.name
  // Somebody saw it. The same thing again within some seconds is the same thing.
  function keep(kind,by,at,t,who=-1,to=-1){
    if(!S.guests.includes(by))return;const old=S.deeds.find(d=>d.kind===kind&&d.by===by);if(old&&t-old.t<8){old.t=t;return}
    if(who<0){const near=people.filter(p=>!p.inside&&p.act!=='float'&&p.act!=='cling').map(p=>[hypot(p.x-at[0],p.y-at[1],p.z-at[2])*(p.i===old?.who?.2:S.faces.includes(p.i)?.45:1),p]).filter(q=>hypot(q[1].x-at[0],q[1].y-at[1],q[1].z-at[2])<170).sort((a,b)=>a[0]-b[0]||a[1].i-b[1].i).slice(0,14);who=near.find(q=>sees(q[1],at))?.[1].i??-1}
    if(who<0)return // nobody saw it, so nobody knows
    if(!S.faces.includes(who)){S.faces.push(who);if(S.faces.length>FACES){const k=S.faces.findIndex(i=>i!==who&&!S.deeds.some(d=>d.who===i&&!d.told));S.faces.splice(max(0,k),1)}}
    if(old){Object.assign(old,{t,n:old.n+1,told:false,who,to});return}
    S.deeds.push({kind,by,t,n:1,told:false,who,to});if(S.deeds.length>KEEPS){const k=S.deeds.findIndex(d=>d.told);S.deeds.splice(k<0?0:k,1)}
  }
  // What the fight said just now.
  function hear(e,s){
    const at=e.at,t=s.time,by=e.by;if(!at||hypot(at[0],at[2])>190)return
    if(e.type==='splash'&&e.speed>=25)keep('sea',by,at,t)
    else if(e.type==='crash'&&e.speed>=90)keep('wall',by,at,t)
    else if(e.type==='win')keep('win',by,at,t)
    else if((e.type==='floored'||e.type==='knockout')&&e.to>=0)keep('down',e.to,at,t)
    else if(e.type==='sonic'&&at[1]<26)keep('low',by,at,t)
    else if(e.type==='endless')keep('endless',by,at,t)
    if(e.type==='burn'||e.type==='soak'||e.type==='mirror'||e.type==='seam-open')for(const i of S.guests){ // did it have the town behind it?
      const f=s.f?.[i];if(!f||hypot(f.x[0]-at[0],f.x[1]-at[1],f.x[2]-at[2])>(e.type==='seam-open'?60:6))continue;const b=(s.beams??[]).filter(b=>b.by!==i).at(-1);if(b&&meets(at,b.dir,240))keep('stood',i,at,t)}
  }
  function broke(dirty,t){if(!whole)return;let any=false;for(const i of dirty)if(i<size&&!g.cells[i]&&ring.includes(i))any=true;if(!any)return;const left=ring.reduce((n,c)=>n+(g.cells[c]>0),0);if(whole-left>=max(4,ring.length*.05)&&S.by>=0){whole=left;keep('ring',S.by,[0,1,0],t)}}
  const house=(h,by,at,t)=>{const p=people.find(p=>p.house===h);if(p)keep('house',by,at,t,p.i)}
  // You stand on a street and do not run.
  const stands=f=>{const h=street(cell(f.x[0],f.x[2]));return h>0&&f.x[1]-h*CELL<3.4&&f.x[1]-h*CELL>0&&hypot(...(f.v??[0,0,0]))<4}
  const front=(f,p)=>{const w=f.face??[0,0,1],l=hypot(w[0],w[2])||1,ok=c=>isle[c]===isle[cell(p.x,p.z)],a=stand(cell(f.x[0]+w[0]/l*4.4,f.x[2]+w[2]/l*4.4),1,ok);return a>=0?a:stand(cell(f.x[0],f.x[2]),3,ok)}
  const busy=p=>p.inside||p.mood>=2||p.i===S.rescue||p.act==='led'||p.held>=0&&S.rescue===p.i||S.wish&&(S.wish.i===p.i||S.wish.j===p.i)
  function step(s,bodies,t){
    const mine=bodies.filter(f=>S.guests.includes(f.i)),quiet=!S.bad&&!(s.beams?.length);for(const f of mine)S.still[f.i]=stands(f)?min(200,S.still[f.i]+1):0
    wishes(s,mine,t,quiet)
    const v=S.visit;if(v){const p=people[v.i],f=mine.find(f=>f.i===v.by);if(!f||p.inside||p.mood===3||!v.said&&(t-v.t>(v.text?45:18)||flat(p,f.x)>(v.text?170:60))){S.visit=null;S.told=max(S.told,t-REST_+2);if(v.ask&&S.wish?.phase==='ask'){S.wish=null;S.next=t+8}}return}
    if(!quiet||t-S.told<REST_)return
    // Somebody has an answer for you from whoever really builds it: that comes first.
    const news=work?.brings();if(news)for(const f of mine){const p=people[news.i];if(S.still[f.i]<STILL||busy(p)||flat(p,f.x)>150||!(flat(p,f.x)<6||reach(p,f,60)))continue;S.visit={i:p.i,by:f.i,kind:'answer',text:news.text,heard:false,ask:false,t,said:0};return}
    for(const f of mine){if(S.still[f.i]<STILL)continue
      const d=S.deeds.filter(d=>d.by===f.i&&!d.told&&t-d.t>3).sort((a,b)=>b.t-a.t)[0]
      if(d){const own=people[d.who],can=p=>!busy(p)&&(flat(p,f.x)<6||reach(p,f));let p=null
        if(S.n/12%2===0){if(flat(own,f.x)<40&&can(own))p=own}else p=people.filter(p=>p.i!==d.who&&!p.small&&!busy(p)&&flat(p,f.x)<45).sort((a,b)=>flat(a,f.x)-flat(b,f.x)).slice(0,3).find(can)??null
        if(p){S.visit={i:p.i,by:f.i,kind:d.kind,heard:p.i!==d.who,ask:false,t,said:0};return}}
      else if(!S.wish&&t>S.next&&S.still[f.i]>=STILL+4&&ask(f,t))return}
  }
  const reach=(p,f,most=WALKS)=>{if(!spend())return false;const to=front(f,p);if(to<0)return false;const w=way(cell(p.x,p.z),to,5000);if(!w.length||w.length>most)return false;p.path=w;return true}
  // ---- a wish
  function ask(f,t){
    const all=people.filter(p=>!p.small&&!busy(p)&&flat(p,f.x)<50).sort((a,b)=>flat(a,f.x)*(S.faces.includes(a.i)?.5:1)-flat(b,f.x)*(S.faces.includes(b.i)?.5:1)||a.i-b.i),p=all[++S.asks%min(5,max(1,all.length))];if(!p||!(flat(p,f.x)<6||reach(p,f))){S.next=t+1.5;return false}
    for(let k=0;k<3;k++){const kind=WISHES[(S.wished+k)%3],q=place(kind,p,f,t);if(!q)continue;S.wish={kind,i:p.i,j:q.j,at:q.at,phase:'ask',t,by:-1,call:0};S.visit={i:p.i,by:f.i,kind,heard:false,ask:true,t,said:0};return true}
    S.next=t+9;return false
  }
  // Who can be out there, and where. Nobody may vanish before your eyes, so it is somebody who is at home or far away.
  function place(kind,p,f,t){
    const gone=people.filter(o=>o!==p&&!work?.has(o.i)&&o.i!==S.visit?.i&&(kind!=='roof'||o.small||!o.old)).filter(o=>o.inside||hypot(o.x-f.x[0],o.z-f.x[2])>70).map(o=>[(kind==='roof'&&!o.small?2:0)+(o.inside?0:1)+hash(o.i,S.wished,seed),o]).sort((a,b)=>a[0]-b[0])[0]?.[1]
    if(kind==='word'){const o=people.filter(o=>o!==p&&!o.inside&&!o.small&&o.mood<2&&!work?.has(o.i)).map(o=>[abs(hypot(o.x-p.x,o.z-p.z)-65)+20*hash(o.i,S.wished,seed),o]).filter(q=>{const d=hypot(q[1].x-p.x,q[1].z-p.z);return d>32&&d<130}).sort((a,b)=>a[0]-b[0])[0]?.[1];return o?{j:o.i,at:[o.x,o.y,o.z]}:null}
    if(!gone)return null;let best=null,most=1e9
    if(kind==='sea')for(let k=0;k<90;k++){const a=k*2.39996,r=20+k*.55,x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;let open=true;for(let i=-1;i<=1&&open;i++)for(let j=-1;j<=1&&open;j++)for(let y=0;y<4;y++)if(full(x+i*2.4,y*2+.5,z+j*2.4)){open=false;break}
      if(!open||hypot(x,z)>150)continue;const u=[x-p.x,-1,z-p.z],l=hypot(...u),m=meets([p.x,p.y+1.7,p.z],u.map(v=>v/l),l-2)?30:0,c=abs(r-34)+m+hypot(x-f.x[0],z-f.x[2])*.1;if(c<most){most=c;best=[x,-1.55,z]}}
    else for(let k=0;k<160;k++){const a=k*2.39996,r=12+k*.35,c=cell(p.x+Math.sin(a)*r,p.z+Math.cos(a)*r);if(c<0||c>=size)continue;const top=roof(c);if(top<6||top>20)continue;let flat_=0;for(const d of [1,-1,X,-X])if(roof(c+d)===top)flat_++;if(flat_<2)continue;const e=abs(top-10)*1.5+abs(r-26)*.5-flat_*3;if(e<most){most=e;best=[midX(c),top*CELL,midZ(c)]}}
    return best?{j:gone.i,at:best}:null
  }
  const roof=c=>{for(let y=Y-1;y>=0;y--)if(g.cells[c+size*y])return y+1;return 0}
  const home=(p,t)=>{p.inside=true;p.out=t+3;p.path=[];p.speed=0;act(p,'inside')}
  function wishes(s,mine,t,quiet){
    const w=S.wish;if(!w||w.phase==='ask')return;const p=people[w.i],o=people[w.j]
    if(w.phase==='open'){
      if(w.kind==='word'){w.at=[o.x,o.y,o.z];if(o.inside){S.wish=null;S.next=t+15;return}}
      else if(w.kind==='roof'&&!full(w.at[0],w.at[1]-1,w.at[2])){home(o,t);S.wish=null;S.next=t+20;return} // the roof is gone: somebody took them in
      const f=mine.find(f=>hypot(f.x[0]-w.at[0],f.x[1]-(w.at[1]+1.6),f.x[2]-w.at[2])<(w.kind==='word'?7:REACH))
      if(f){w.by=f.i;w.t=t;if(w.kind==='word'){w.phase='done';w.thank='got-word';done(w,o,t)}else{w.phase='held';w.call=0}return}
      const near=min(1e9,...mine.map(f=>hypot(f.x[0]-w.at[0],f.x[1]-w.at[1],f.x[2]-w.at[2])));if(t-w.t>(near<60?100:48)){if(w.kind!=='word')home(o,t);w.phase='over';w.t=t}
    }else if(w.phase==='over'){ // they wait until nobody next to them is talking, so the word is not lost
      if(p.inside||say(p,'never-'+w.kind,null,w.j,true,{long:1})||t-w.t>6){S.wish=null;S.wished++;S.next=t+AGAIN}
    }else if(w.phase==='held'){
      const f=mine.find(f=>f.i===w.by);if(!f||hypot(f.x[0],f.x[2])>420||f.x[1]>220){home(o,t);S.wish=null;S.next=t+20;return}
      if(stands(f)&&t-w.t>.6){const c=stand(front(f,{x:f.x[0],z:f.x[2]}),2);if(c>=0){o.x=midX(c);o.z=midZ(c);o.y=street(c)*CELL;o.ox=o.x;o.oy=o.y;o.oz=o.z;o.path=[];o.face=atan2(f.x[0]-o.x,f.x[2]-o.z);o.fear=0;w.phase='done';w.t=t;w.thank='thank-'+w.kind;w.at=[o.x,o.y,o.z];done(w,o,t)}}
    }else if(t-w.t>7){S.wish=null;S.next=t+AGAIN}
  }
  function done(w,o,t){o.trust[w.by]=min(9,(o.trust[w.by]??0)+3);people[w.i].trust[w.by]=min(9,(people[w.i].trust[w.by]??0)+2);S.wished++;keep(w.kind==='sea'?'saved':w.kind,w.by,[o.x,o.y,o.z],t,w.kind==='word'?w.i:o.i,w.kind==='word'?o.i:-1);S.told=t}
  // Whoever is out there, or on your back. True: they have no other business now.
  function out(p,t,bodies){
    const w=S.wish;if(!w||w.j!==p.i||w.kind==='word'||w.phase!=='open'&&w.phase!=='held')return false
    p.inside=false;p.fear=0;p.mood=0;p.speed=0;p.path=[]
    if(w.phase==='open'){const f=bodies.filter(f=>S.guests.includes(f.i)).sort((a,b)=>flat(p,a.x)-flat(p,b.x))[0],k=w.kind==='sea'?min(1,(t-w.t)/1.4):1;[p.x,p.y,p.z]=w.at;if(w.kind==='sea'){p.x+=.5*Math.sin(t*.5);p.z+=.5*Math.cos(t*.37);p.y+=.13*Math.sin(t*1.9)-2.4*(1-k)*(1-k)}if(t-w.t<.15){p.ox=p.x;p.oy=p.y;p.oz=p.z}
      act(p,w.kind==='sea'?'float':'wave');if(f){turn(p,atan2(f.x[0]-p.x,f.x[2]-p.z),.3);see(p,f.x,90)}if(t>w.call&&k===1&&say(p,'help-'+w.kind,null,-1,true,{long:1}))w.call=t+9}
    else{const f=bodies.find(f=>f.i===w.by);if(f){const l=hypot(f.face?.[0]??0,f.face?.[2]??1)||1;p.x=f.x[0]-(f.face?.[0]??0)/l*.6;p.y=f.x[1]-1;p.z=f.x[2]-(f.face?.[2]??1)/l*.6;p.face=atan2(f.face?.[0]??0,f.face?.[2]??1)}act(p,'cling');if(!w.call&&say(p,'got-'+w.kind,null,-1,true,{long:1}))w.call=t}
    return true
  }
  // Whoever walks up to you, or asked you for something. True: this is what they do now.
  function mine(p,t,bodies){
    const v=S.visit,w=S.wish
    if(v?.i===p.i){const f=bodies.find(f=>f.i===v.by);if(!f)return false;const d=flat(p,f.x),face=()=>{turn(p,atan2(f.x[0]-p.x,f.x[2]-p.z),.5);see(p,f.x,120)}
      if(v.said){act(p,v.ask&&t-v.said<3.4?'point':'talk');if(v.ask){turn(p,atan2(w?.at[0]-p.x||0,w?.at[2]-p.z||0),.3);if(w)see(p,[w.at[0],w.at[1]+1,w.at[2]],150)}else face();if(t-v.said>4.2){S.visit=null;p.path=[];p.wait=t+(v.ask?2:0)}return true}
      if(v.text&&d<6.5){p.path=[];act(p,'talk');face();tell(p,v.text);work.told(p.i,v.text);v.said=t;S.told=t;p.wait=t+4;return true}
      if(d<6.5&&(!p.path.length||d<3.6||hypot(...(f.v??[0,0,0]))>3)){p.path=[];act(p,'talk');face()
        const e=S.deeds.find(e=>e.kind===v.kind&&e.by===v.by),line=v.ask?'ask-'+v.kind:(v.heard?'heard-':e?.n>1?'more-':'did-')+v.kind,to=v.ask?w.j:v.heard?e?.who:e?.to??-1
        if(say(p,line,null,to,true,{long:1,n:e?.n??1})){v.said=t;S.told=t;if(e&&!v.ask)e.told=true;if(v.ask){w.phase='open';w.t=t;w.call=t+2.2}}return true}
      if(!p.path.length||S.n/12%12===0&&d>7){if(!reach(p,f,v.text?60:WALKS)&&!p.path.length){if(d<9){v.near=(v.near??0)+1}if(d<5.2||v.near>6){p.path=[];v.t=-1e9}act(p,'look');face();return true}}
      act(p,'walk');follow(p,d>9?jog:2.3);see(p,f.x,80);return true}
    if(w?.phase==='open'&&w.i===p.i){act(p,(t-w.t)%9<4?'point':'look');turn(p,atan2(w.at[0]-p.x,w.at[2]-p.z),.3);see(p,[w.at[0],w.at[1]+1,w.at[2]],120);return true}
    if(w?.phase==='open'&&w.kind==='word'&&w.j===p.i){const f=bodies.find(f=>S.guests.includes(f.i)&&flat(p,f.x)<40);act(p,'stand');if(f){turn(p,atan2(f.x[0]-p.x,f.x[2]-p.z),.4);see(p,f.x,100)}return true}
    if(w?.phase==='done'&&(w.i===p.i||w.j===p.i)){const f=bodies.find(f=>f.i===w.by);if(!f)return false;turn(p,atan2(f.x[0]-p.x,f.x[2]-p.z),.5);see(p,f.x,120)
      if(p.i===w.j){act(p,t-w.t<2.6?'talk':'cheer');if(!w.said&&say(p,w.thank,null,-1,true,{long:1}))w.said=t}else act(p,'wave')
      if(w.said&&!w.both&&t-w.said>2&&w.kind!=='word'&&p.i===w.i&&flat(p,f.x)<110&&say(p,'thank-ask',null,w.j,true,{long:1}))w.both=t;return true}
    return false
  }
  return {hear,broke,house,keep,step,out,mine,name}
}
