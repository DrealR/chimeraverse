// One world in several windows. The order of things, and nothing else.
//
// Rule: one window keeps the count. It takes what everybody presses, puts it into numbered steps, and says each step once. Everybody
// lives those steps and only those, in that order, so every window has the very same world. Nobody guesses ahead, and nobody waits
// for anybody: a press that comes late goes into the next step.
//
//   const peer=makePeer({id,birth,bodies:2,send,world,say})
//   peer.share([0],now)  or  peer.look(now) … peer.offers() … peer.join(w,now)
//   every tick:     peer.tick(now,hands,words);  for(let s;s=peer.take();){…live s.hands and s.words…;peer.lived()}
//   every picture:  peer.flush(now)              every message: peer.hear(m,now)
//
// world: {copy():{world,sum}|null, put(world,sum):boolean, sum('mark'|'whole'):number, nudge()}. It is the only one who knows what a world is.
// If the keeper goes, the next in line goes on with the count, under a higher number (its reign), from the last step anybody still has.
// Mass: none. No page, no clock and no dice: `now` is given, in thousandths of a second.
import {hands as clean,lasting,merge,pack,packPresses,word,heard,ONCE,STEPS,PRESSES,PEOPLE} from './words.mjs'
export const MARK=120,WHOLE=600      // steps between two small comparisons, and between two of the whole world
export const SILENT=500,TURN=250     // ms without a word until the next in line takes over, and ms more for each one after
export const GRACE=250               // ms the new keeper gives the others at most, to hand over steps it has not heard. It goes on as soon as everybody has answered
export const GONE=5000               // ms without a word until somebody is taken out of the world
export const STANDS=60               // steps a body goes on doing what it did when no press comes. After that it stands
export const SLACK=4,CATCH=8,FAR=360 // presses that may wait, steps one tick may catch up, steps behind from which a new copy is quicker
const AGAIN=500,ASKS=20

// silent: how long the way between them may hold its breath before somebody else goes on with the count (another computer: longer).
export function makePeer({id,birth,bodies=2,send,world,say=()=>{},silent=SILENT,goneAfter=GONE,far=FAR,live=false}){
  let state='out',w=null,r=0,boss=null,base=0             // out, look, ask, in, keeper. Which world, which reign, who counts, and the last step of the reign before
  let n=0,high=0,top=0,line=[],log=new Map                // the step this window has lived, the last one it knows without a gap, the last it has heard of, who is in
  let offers=new Map,asks=0,asked=-1/0,mend=null,mended=0,undone=0,due=0,dry=true,least=[] // least: how many steps were left over, lately
  let quiet=0,last=null,sent=-1/0,ended=0,away=false,back=new Set,gone=new Set     // back: whose window is at the back. gone: who said goodbye
  let seq=0,open=[],acks=new Map,sums=new Map,theirs=new Map,check=null
  let owed=new Map,claimed=-1/0,queues=new Map,lines=new Map,wait=new Set,news=[],from=0,copied=-1/0,told=-1/0,looked=-1/0,gap=-1/0,lone=-1/0
  let rank=0 // the step this reign went on from. Of two who took over in the same moment, the one with more of the world stays. After that, the first name
  const before=(reign,from,who)=>reign!==r?reign>r:from!==rank?from>rank:who<boss
  const tell=(m,now)=>{sent=now;send({...m,w,id})}
  const people=(l=line)=>[...new Set(l.map(q=>q[0]))],seat=(who,l=line)=>l.filter(q=>q[0]===who&&q[1]>=0).map(q=>q[1]),inside=who=>line.some(q=>q[0]===who)
  const free=()=>{const all=[...line.map(q=>q[1]),...news.filter(q=>q[0]==='came').map(q=>q[2])];for(let b=0;b<bodies;b++)if(!all.includes(b))return b;return -1}
  // Who is in the world changes only by a sealed word, so everybody has the same list at the same step.
  function turned(l,words){for(const q of words){if(q[0]==='went')l=l.filter(p=>p[0]!==q[1]);else if(q[0]==='came'){const [,who,b]=q;if(b>=0&&l.some(p=>p[1]===b)||l.some(p=>p[0]===who&&(p[1]===b||b<0)))continue;l=[...l.filter(p=>!(p[0]===who&&p[1]<0)),[who,b]].slice(0,PEOPLE)}}return l}
  function trim(){for(const k of log.keys()){if(k<=high-STEPS)log.delete(k);else break}}
  // A step somebody told us. It may come twice, late, or before the one it follows.
  function learn(at,list){
    for(let i=0;i<list.length;i++){const k=at+i;if(k>high&&k<=high+STEPS&&!log.has(k))log.set(k,list[i]);if(k>top&&k<=high+STEPS)top=k}
    while(log.has(high+1)){high++;const s=log.get(high);if(s.words.length)line=turned(line,s.words);log.delete(high);log.set(high,{...s,line})}
    trim()
  }
  // Somebody else counts from here on. b: the last step that is still good. What we lived beyond it never happened.
  function follow(who,reign,b,now,from=b){rank=from
    if(state==='keeper'){queues=new Map;wait=new Set;news=[]}
    if(state!=='look'&&state!=='ask')state='in';boss=who;r=reign;quiet=0;gone.delete(who);back.delete(who);check=null;due=0
    if(b!==null)cut(b,now)
  }
  function cut(b,now){base=b;for(const k of [...log.keys()])if(k>b)log.delete(k);if(high>b){line=log.get(b)?.line??line;high=b}top=high;if(n>b)need(now)}
  const need=now=>{if(mend===null){mend=now-AGAIN;asks=0}}
  function ask(now){if(now-asked<(live&&asks?2000:AGAIN))return;asked=now;if(++asks>ASKS){stop();say('lost');return}tell({k:'ask',birth},now)}
  function stop(){state='out';boss=null;mend=null;line=[];log=new Map;queues=new Map;wait=new Set;news=[];open=[];offers=new Map;back=new Set;gone=new Set;sums=new Map;theirs=new Map;acks=new Map;lines=new Map;check=null;due=0;high=top=n}
  const missing=()=>{const l=[];for(let k=high+1;k<top&&l.length<1;k++)if(!log.has(k))l.push(k);return l[0]}

  // ---- the keeper
  function reign(now){r++;boss=id;base=rank=high;state='keeper';ended=now+GRACE;quiet=0;queues=new Map;news=[];wait=new Set;lines=new Map(people().map(q=>[q,now]));from=high+1;check=null;mend=null;owed=new Map;claimed=now
    for(const q of people())if(gone.has(q)&&q!==id)news.push(['went',q]);tell({k:'claim',r,n:high},now)}
  const queue=who=>{let q=queues.get(who);if(!q)queues.set(who,q={used:acks.get(who)??0,list:[],last:new Map,dry:0});return q}
  function put(who,seqs,list){const q=queue(who),mine=seat(who);list.forEach((e,i)=>{const k=seqs+i;if(k<=q.used||q.list.some(o=>o.q===k))return
    if(live&&world.withdraw?.(e.hands,mine)){q.used=k-1;q.list=q.list.filter(o=>o.q>k)}
    if(q.list.length>=PRESSES)return
    q.list.push({q:k,hands:e.hands.filter(([b])=>mine.includes(b)),words:e.words.filter(s=>mine.includes(s[1]))})});q.list.sort((a,b)=>a.q-b.q)}
  const clash=(a,b)=>a.hands.some(([k,h])=>{const o=b.hands.find(p=>p[0]===k)?.[1];return h&&o&&ONCE.some(f=>f in h&&f in o)})
  function next(who){
    const q=queue(who);while(q.list.length>SLACK&&(q.list.length>PRESSES/2||!clash(q.list[0],q.list[1]))){const [a,b]=q.list;q.list.splice(0,2,{q:b.q,words:[...a.words,...b.words].slice(0,4),hands:b.hands.map(([k,h])=>[k,merge(a.hands.find(p=>p[0]===k)?.[1]??null,h)])})}
    const e=q.list.shift();if(e){q.used=e.q;acks.set(who,e.q);q.dry=0;q.last=new Map(e.hands);return e}
    q.dry++;return {hands:[...q.last].map(([b,h])=>[b,q.dry>STANDS?null:lasting(h)]),words:[]}
  }
  // One more step for everybody. loose: hands for a body nobody sits in, told to it by this very window.
  function seal(loose){
    const out=Array(bodies).fill(null),words=news.splice(0,PEOPLE)
    for(const who of people())if(seat(who).length){const e=next(who);for(const [b,h] of e.hands)if(seat(who).includes(b))out[b]=h;for(const s of e.words)if(words.length<PEOPLE*2)words.push(s)}
    for(let b=0;b<bodies;b++)if(loose[b]&&!line.some(q=>q[1]===b))out[b]=clean(loose[b])
    for(const s of words)if(s[0]==='went'||s[0]==='came')queues.delete(s[1]),acks.delete(s[1])
    learn(high+1,[{hands:out,words}])
  }
  // Somebody wants to come in, or has a world that is not ours any more. They get ours, as soon as nothing in it is half done.
  function serve(now){
    if(state!=='keeper'||now<ended||!wait.size||n!==high||now-copied<60)return false
    const c=world.copy();if(!c)return false;copied=now
    for(const who of wait){tell({k:'copy',to:who,r,b:base,n,line,sum:c.sum,world:c.world},now);lines.set(who,now);if(!inside(who)&&!news.some(q=>q[0]==='came'&&q[1]===who))news.push(['came',who,free()])}
    wait=new Set;return true
  }
  function flush(now){
    if(state==='keeper'){if(now<ended||high<from)return;const list=[];for(let k=from;k<=high&&list.length<STEPS;k++)list.push(log.get(k));tell({k:'steps',r,b:base,at:from,list:pack(list),a:[...acks].filter(([q])=>inside(q)),...(check?{c:check}:null)},now);from=high+1;check=null}
    else if(state==='in'){if(open.length)tell({k:'press',q:open[0].q,list:packPresses(open)},now);else if(now-sent>1000)tell({k:'alive',n:high,hidden:away},now)}
  }
  function resend(a,b,now,to){const list=[];let at=a;for(let k=a;k<=b;k++){const s=log.get(k);if(!s||k>high){if(list.length)break;at=k+1;continue}list.push(s)}if(list.length)tell({k:'steps',r,b:base,at,list:pack(list),a:[...acks].filter(([q])=>inside(q)),...(to?{to}:null)},now)}
  function compare(k){const a=sums.get(k),b=theirs.get(k);if(!a||!b)return;sums.delete(k);theirs.delete(k);if(a[0]===b[0]&&a[1]!==b[1]&&mend===null){say('apart',k);need(last??0)}}
  const older=(map,k)=>{map.set(...k);if(map.size>8)map.delete(map.keys().next().value)}

  const peer={
    state:()=>state,n:()=>n,high:()=>high,line:(at=line)=>at.map(q=>[...q]),lineAt:()=>log.get(n)?.line??line,seats:()=>state==='in'||state==='keeper'?seat(id,peer.lineAt()):[],watching:()=>(state==='in'||state==='keeper')&&!seat(id).length,
    behind:()=>high-n,view:()=>({state,w,r,boss,base,n,high,mended,undone,kept:log.size,known:lines.size+wait.size+queues.size,open:open.length,line:peer.line()}),
    // Begin: this window's world is the one that is shared, and it flies these bodies.
    share(mine,now,name=id,at=0){if(state!=='out'&&state!=='look')return false;stop();w='w'+name;r=1;boss=id;rank=base=n=high=top=at;line=mine.length?mine.map(b=>[id,b]):[[id,-1]];state='keeper';ended=now;from=at+1;seq=0;last=now;mended=0;lines=new Map([[id,now]]);return true},
    look(now){if(state==='in'||state==='keeper'||now-looked<100)return;looked=now;if(state==='out')state='look';w??='w'+id;tell({k:'hello'},now)},
    offers:()=>[...offers.values()],
    join(which,now,keeper){const o=offers.get(which)??(live&&keeper&&which==='w'+keeper?{id:keeper,w:which,r:1,b:0}:null);if(!o||state==='in'||state==='keeper')return false;w=o.w;boss=o.id;r=o.r;base=o.b;state='ask';asks=0;asked=-1/0;log=new Map;high=n=0;top=0;seq=0;open=[];acks=new Map;mended=0;quiet=0;last=now;ask(now);return true},
    sit(now){if(state==='in')tell({k:'ask',birth,sit:true},now);else if(state==='keeper'&&!seat(id).length&&free()>=0)news.push(['came',id,free()])},
    leave(now){if(state==='keeper'||state==='in'){flush(now);tell({k:'bye',n:high},now)}stop()},
    // At the back nobody draws and nobody counts. Whoever keeps the count gives it to somebody who can be seen.
    hide(on,now){away=on;last=now;quiet=0;if(state==='in'&&on)tell({k:'alive',n:high,hidden:true},now);else if(state==='keeper'&&on)hand(now);else if(state==='in'&&back.has(boss))quiet=silent},
    // One tick of this window's clock: what is pressed here, for each body, and words such as ['out',body,to].
    tick(now,u,words=[]){
      const dt=last===null?0:Math.max(0,Math.min(50,now-last));last=now // a window that was asleep has not listened, so its sleep is nobody's silence
      if(state==='look')return;if(state==='ask'){quiet+=dt;if(quiet>1500){quiet=0;tell({k:'hello'},now)}ask(now);return}if(state==='out')return
      const mine=seat(id);if(mine.length&&(!live||mine.some(b=>u[b]!==undefined))){const e={q:++seq,hands:mine.map(b=>[b,u[b]?clean(u[b]):null]),words:words.map(s=>word(s,bodies)).filter(s=>s&&s[0]==='out'&&mine.includes(s[1])).slice(0,2)}
        if(state==='keeper')put(id,e.q,[e]);else{open.push(e);if(open.length>PRESSES){const [a,b]=open;open.splice(0,2,{q:b.q,words:[...a.words,...b.words].slice(0,4),hands:b.hands.map(([k,h])=>[k,merge(a.hands.find(p=>p[0]===k)?.[1]??null,h)])})}}}else if(!mine.length)open=[]
      if(state==='keeper'){
        if(now<ended){if(people().every(q=>q===id||back.has(q)||gone.has(q)||owed.get(q)<=high))ended=now;else{if(now-claimed>=30){claimed=now;tell({k:'claim',r,n:high},now)}return}}
        if(ended){ended=0;base=rank=high}
        for(const [who,t] of lines)if(who!==id&&now-t>goneAfter){lines.delete(who);if(inside(who)&&!news.some(q=>q[1]===who))news.push(['went',who])}
        if(live&&world.framing?.())return
        seal(u);due=high-n>CATCH?CATCH:high-n;return
      }
      quiet+=dt;const others=people().filter(q=>q!==boss&&!back.has(q)&&!gone.has(q)),place=Math.max(0,others.indexOf(id)),known=gone.has(boss)||back.has(boss)
      if(inside(id)&&!away&&quiet>(mend!==null?silent*4:known?0:silent)+TURN*place){reign(now);return}
      const hole=missing();if(hole!==undefined&&now-gap>100){gap=now;tell({k:'gap',from:hole,to:Math.max(hole,Math.min(top-1,hole+STEPS/2))},now)}
      if(mend!==null)ask(now);if(state==='out')return;if(!inside(id)){if(lone<0)lone=now;else if(now-lone>1000){lone=-1/0;need(now)}}else lone=-1/0
      const left=high-n;if(left>far)need(now);if(left<=0){dry=true;due=0;return}if(live){due=Math.min(CATCH,left);return}if(dry&&left<2)return;dry=false
      least.push(left-1);if(least.length>MARK)least.shift();const slow=least.length===MARK&&Math.min(...least)>1;if(slow)least=[]
      due=left>6?Math.min(CATCH,1+Math.ceil(left/8)):slow?2:1
    },
    take(){if(due<=0||n>=high)return null;due--;n++;const s=log.get(n);if(!s){n--;need(last);due=0;return null}return {n,hands:s.hands,words:s.words,line:s.line}},
    // This step has been lived. Every so often both look at what came of it.
    lived(){const kind=n%WHOLE===0?'whole':n%MARK===0?'mark':null;if(!kind)return;const v=world.sum(kind)>>>0;if(state==='keeper'){check=[n,kind,v];return}older(sums,[n,[kind,v]]);compare(n)},
    flush(now){serve(now);flush(now)},
    hear(raw,now){
      const m=heard(raw,bodies);if(!m||m.id===id)return
      if(m.k==='hello'){if(state==='keeper'&&now-told>=100){told=now;const mine=w;send({k:'here',w:mine,id,r,n:high,b:base,birth,line})}return}
      if(m.k==='here'){if(state==='look'||state==='ask'){if(offers.size<PEOPLE||offers.has(m.w))offers.set(m.w,{w:m.w,id:m.id,r:m.r,b:m.b,n:m.n,birth:m.birth,line:m.line,same:m.birth===birth});if(state==='ask'&&m.w===w&&m.r>=r){boss=m.id;r=m.r}}return}
      if(m.w!==w||state==='out'||state==='look')return
      if(lines.has(m.id))lines.set(m.id,now);if(m.id===boss&&['steps','claim','copy','pass'].includes(m.k))quiet=0 // only counting is a sign of a keeper
      if(state!=='ask'&&inside(m.id)){if(m.k==='alive'&&m.hidden)back.add(m.id);else if(m.k==='press'||m.k==='alive')back.delete(m.id)}
      HEAR[m.k]?.(m,now)
      if(away&&state==='in'&&now-sent>1000)tell({k:'alive',n:high,hidden:true},now)
    }
  }
  // Going to the back with the count in hand: the first one in line who can be seen gets it.
  function hand(now){flush(now);const to=people().find(q=>q!==id&&!back.has(q)&&!gone.has(q)&&now-(lines.get(q)??-1/0)<1500);if(to)tell({k:'pass',to,n:high},now);return !!to}
  // At the back there are no pictures, so somebody who asks to come in is answered from here: a few steps if something is half done, then the copy.
  function atTheBack(now){let i=0;while(!serve(now)&&i++<WHOLE*2&&wait.size){copied=-1/0;world.nudge();if(state!=='keeper')return}world.nudge();flush(now);hand(now)}
  const HEAR={
    ask(m,now){
      if(state!=='keeper')return;if(m.birth!==birth){tell({k:'no',to:m.id,why:'other'},now);return}
      if(m.sit){if(inside(m.id)&&!seat(m.id).length&&free()>=0)news.push(['came',m.id,free()]);return}
      if(!inside(m.id)&&people().length+wait.size>=PEOPLE){tell({k:'no',to:m.id,why:'full'},now);return}
      wait.add(m.id);if(away)atTheBack(now)
    },
    no(m){if(state==='ask'&&m.to===id&&m.id===boss){stop();say('no',m.why)}},
    copy(m,now){
      if(m.to!==id||!(state==='ask'||state==='in'&&mend!==null)||m.r<r||m.id!==boss&&!(state==='in'&&quiet>300))return
      if(!world.put(m.world,m.sum,m.n)){say('bad copy');if(state==='ask'||mend!==null)return}
      if(m.r>r)log=new Map;const was=state;if(state==='in')undone+=Math.max(0,n-m.n);boss=m.id;r=m.r;rank=base=m.b;n=m.n;for(const k of [...log.keys()])if(k<=n)log.delete(k);top=Math.max(n,...log.keys());high=n;line=m.line;const rest=[...log].sort((a,b)=>a[0]-b[0]);log=new Map(rest);learn(n+1,[])
      state='in';quiet=0;dry=true;due=0;sums=new Map;theirs=new Map;asks=0;least=[];if(mend!==null)mended++;mend=null;if(was==='ask')say('in')
    },
    steps(m,now){
      if(m.id===boss&&asks>1&&(state==='ask'||mend!==null))asks=1 // they are there and they count. Something in their world is half done, a flight perhaps, so the copy comes later
      if(state==='ask'){if(m.id===boss&&m.r>=r){if(high===0&&log.size===0)high=0;for(let i=0;i<m.list.length;i++)if(log.size<STEPS*2)log.set(m.at+i,m.list[i])}return}
      if(m.r>r||m.r===r&&m.id!==boss&&m.to===undefined&&before(m.r,m.b,m.id)){ // a higher reign, or two who took over in the same moment
        if(!inside(m.id)){if(state==='keeper'||quiet>300){follow(m.id,m.r,null,now,m.b);need(now)}return} // it went on without us, and since then with people we never met
        follow(m.id,m.r,m.b,now)
      }
      if(state==='keeper'){if(m.r<r&&now<ended&&inside(m.id)){learn(m.at,m.list);for(const [q,k] of m.a)if((acks.get(q)??0)<k)acks.set(q,k)}return}
      if(m.id!==boss||m.r!==r)return;rank=m.b;if(m.b!==base)cut(m.b,now);if(m.at+m.list.length-1-high>far)need(now)
      learn(m.at,m.list);for(const [q,k] of m.a)if((acks.get(q)??0)<k)acks.set(q,k);const used=acks.get(id)??0;if(live)seq=Math.max(seq,used);open=open.filter(e=>e.q>used)
      if(m.c&&m.c[0]>=n-MARK*4){older(theirs,[m.c[0],[m.c[1],m.c[2]]]);compare(m.c[0])}
    },
    press(m){if(state==='keeper'&&inside(m.id))put(m.id,m.q,m.list)},
    gap(m,now){if(state==='keeper'&&inside(m.id))resend(m.from,m.to,now)},
    bye(m,now){if(!inside(m.id))return;gone.add(m.id);if(state==='keeper'&&!news.some(q=>q[0]==='went'&&q[1]===m.id))news.push(['went',m.id])},
    pass(m,now){if(state==='in'&&m.id===boss&&m.to===id&&!away){back.add(boss);if(mend===null)reign(now)}},
    alive(m){if(state==='keeper')owed.set(m.id,m.n)},
    // Somebody takes over. Whoever has steps they have not heard hands them over, and says how far it knows.
    claim(m,now){const known=m.r===r&&m.id===boss;if(!inside(m.id)||!known&&!before(m.r,m.n,m.id))return;if(high>m.n)resend(m.n+1,high,now,m.id);tell({k:'alive',n:high,hidden:away},now);if(known)rank=Math.max(rank,m.n);else follow(m.id,m.r,null,now,m.n)}
  }
  return peer
}
