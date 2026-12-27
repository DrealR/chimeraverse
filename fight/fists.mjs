import {keep as keep_} from './kept.mjs'
// Hands. How two bodies fight before anybody holds a blade, with their feet on the ground.
//
// Rule: a move is a wind-up, a moment in which it can land, and a way back. Three in a row are a chain: the first two hold the other in
//       place, the third sends them off. A launcher sends them up, and up there they are open. A guard takes a blow, a dodge step is
//       not there when it comes. Whoever has been hit too often in a row gets a moment nobody can stop, so nobody is ever locked in.
//       A move steps in to its mark for a quarter of a second at most, and not at all if you steer away.
// Mass: none. What a move looks like is in fists.pose.mjs. Only an arena opened with `climb` has hands (climb.mjs).
import {body,velocity,C} from './clash.mjs'
import {lands as weighs,rushOf,crush,WEIGHT,races,sends,met} from './weight.mjs'
import {ends,age8,blow} from './blow.mjs'
import {MOVES,HANDS} from './numbers.mjs'
import {sizeOf,quick,nimble,tall,between,span,felt,meets,sizedMove} from './size.mjs'
import {KNOCK,gives,answers,stops,bears} from './knock.mjs'
export {MOVES,HANDS}
const {hypot,max,min,abs,exp,round,sqrt}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2])
const unit=a=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:[0,0,1]},flat=(a,or)=>{const l=hypot(a[0],a[2]);return l>1e-6?[a[0]/l,0,a[2]/l]:or}

const fresh=()=>({move:null,phase:null,age:0,close:0,mark:-1,way:[0,0,1],from:[0,0,0],hit:false,hitAt:0,next:null,chain:0,chainAt:-9,reel:0,reelFor:1,reelWay:[0,0,0],reelBy:null,dodge:null,dodgeWait:0,held:false,taken:0,takenAt:-9,proof:0,blocks:0,blockAt:-9,lofted:null,fell:0,slow:1,wind:0,holds:false,heavy:false,had:false,spear:null,missed:false,sprung:false,dodgedAt:-9,one:false,aim:null,hopped:false,left:false,free:0,rush:null})

export function handsOf({cogs,s,struck,T,S,G,BITE,say,chip,shock,fill,armed,steered}){
  const plates=s.f.map(f=>f.armour.cells.reduce((n,c)=>n+(c>0),0))
  const H=HANDS,Q=s.f.map(f=>f.fist=fresh()),aired=f=>{const g=G[f.i];return g.fly||!g.on&&s.time-g.left>.14}
  const drop=q=>{q.move=q.phase=null;q.next=null;q.mark=-1;q.slow=1;q.wind=0;q.heavy=q.sprung=false;q.aim=null}
  const FREE=['jab','cross','knee','hook','pass'],FULL=4e7,named=(kind,aim,high)=>kind!=='heavy'&&kind!=='launch'?kind:aim==='up'?'launch':aim==='away'?'send':aim==='down'?high?'heavy':'slam':kind // where the hand points says which heavy blow it is
  const what=(shape,w,f)=>shape==='up'||s.time-(G[f.i].leapt??-9)<.22?'launch':shape==='down'?aired(f)?'heavy':'slam':'chain'
  // Strokes and guards become moves. What is left goes on to the arena.
  function read(f,w){
    const q=Q[f.i],g=G[f.i],t=s.time,m=w.move,ml=hypot(m[0],m[2]),edge=w.guard&&!q.held,j=w.jobs,slip=j?j.dodge&&!q.had:edge&&ml>.3;q.held=w.guard;q.had=!!j?.dodge;q.holds=!!j?.heavy
    // Being hit is never the end of your say. From the second blow on, a dodge or a guard breaks you out of it, paid with light.
    const outs=j?j.out&&!q.left||slip:edge;q.left=!!j?.out;if(outs&&(q.reel>0||f.down>0&&q.lofted)&&!f.heldBy.length&&!f.hold&&breakout(f))return {...w,stroke:null,job:null,guard:false,power:null}
    // Right after a blow of yours that sent them off, a jump goes after them.
    const hop=j?j.jump||j.chase:m[1]>.35,up_=s.f[1-f.i];if(hop&&!q.hopped&&f.down<=0&&!f.hold&&!f.heldBy.length&&up_.fist.lofted?.by===f.i&&t-up_.fist.lofted.at<H.rush.after&&len(felt(f,up_))<H.rush.from&&q.reel<=0){drop(q);q.hit=false;q.rush={at:t};g.hop=-9;g.up=true;f.act=null;say('rush',f.x,{by:f.i,to:up_.i})}q.hopped=!!hop
    if(q.phase==='wind'&&j?.heavy&&w.aim)q.aim=w.aim
    if(f.down>0||f.hold||f.heldBy.length||f.seam||f.step){if(q.move||q.next||q.dodge||q.rush||q.spear){drop(q);q.dodge=q.rush=q.spear=null}return w}
    if(q.reel>0)w={...w,move:[0,0,0],boost:false,power:null,grab:null,guard:w.guard&&q.reel<.1}
    if((w.stroke||w.job)&&!f.act&&!q.spear&&q.reel<=0&&s.phase==='fight'){const o=s.f[1-f.i];const aim_=w.job==='heavy'?w.aim??null:'no';if(o&&!o.out&&(races(between(f,o),sub(f.v,o.v))||(aim_===null||aim_==='away')&&bears(between(f,o),sub(f.v,o.v)))){drop(q);q.dodge=q.rush=null;q.spear={at:t,hard:w.job?w.job!=='quick':w.stroke.shape!=='tap',sp:len(f.v)};say('fist',f.x,{by:f.i,fist:'send'});w={...w,stroke:null,job:null}}}
    if(q.spear)return {...w,stroke:null,job:null,guard:false,power:null}
    if(w.stroke&&!f.act&&(!armed(f)||!aired(f)&&w.stroke.shape==='up')){q.next={what:what(w.stroke.shape,w,f),at:t};w={...w,stroke:null}}
    if(w.job&&!f.act)q.next={what:w.job==='quick'?'chain':aired(f)||s.f[1-f.i].fist.lofted&&len(felt(f,s.f[1-f.i]))<H.nearAir?'heavy':'launch',at:t,held:w.job==='heavy',aim:w.job==='heavy'?w.aim??null:null}
    if(q.dodge)return {...w,guard:false,power:null}
    if(slip&&(j||!aired(f))&&t>=q.dodgeWait&&q.reel<=0&&(!f.act||f.act.live&&f.act.age>f.act.ready+.1)&&(!q.move||q.hit||q.phase==='after'||q.phase==='wind')){ // the last part of a blow lets you go
      const next=q.next,up=aired(f),o=s.f[1-f.i],d=felt(f,o),all=hypot(...m);if(f.act)f.act=null;drop(q);q.next=next
      const way=up&&all>.3?unit(m):ml>.3?[m[0]/ml,0,m[2]/ml]:!o.out&&len(d)<14?flat(d,[1,0,0]).map(v=>-v):flat(f.face,[1,0,0]).map(v=>-v) // no way given: back, out of reach
      q.dodge={way,at:t,slipped:false,air:up,fast:max((up?H.dodgeAir:H.dodge)*quick(f),min(400,dot(f.v,way)*1.1)),keep:len(f.v),on:all>.3,...carries(f,way,up)};const again=t-q.dodgedAt<.8&&q.one;q.one=!again;q.dodgedAt=t;q.dodgeWait=t+H.dodgeFor+(again?H.dodgeWait/nimble(f):0);f.guard=-1;say('dodge',f.x,{by:f.i});return {...w,guard:false,power:null}
    }
    if(q.move&&w.grab&&(q.hit||q.phase==='after'))drop(q)
    if(q.move)w={...w,guard:q.phase==='after'&&w.guard,power:q.phase==='after'?w.power:null}
    if(f.guard>=0&&!aired(f)&&w.guard&&!armed(f))f.guard=min(f.guard,.9) // hands stay up for as long as you hold them there
    if(q.next&&t-q.next.at>H.keep)q.next=null
    if(q.next&&q.reel<=0&&!f.act&&(!q.move||q.hit&&q.age>=q.hitAt+H.cancel||q.phase==='after'&&(q.gone||q.age>MOVES[q.move].after*.7)))begin(f,w)
    return w
  }
  function begin(f,w){
    const q=Q[f.i],g=G[f.i],o=s.f[1-f.i],t=s.time,d=felt(f,o),far=len(d),m=w.move,ml=len(m),air=aired(f)||!!o.fist.lofted&&d[1]>1.2,sp=hypot(f.v[0],f.v[2]),goes=q.next.what==='chain'&&cogs.fast(f),soon=cogs.ahead(f),side=flat(d,[1,0,0])
    if(t-q.chainAt>H.chain)q.chain=0
    const aim=q.next.aim??null,kind=named(q.next.what,aim,air),name=goes?'pass':MOVES[kind]?kind:kind==='heavy'?air?'spike':'kick':air?H.air[q.chain]:sp>H.run&&q.chain===0?'kick':H.ground[q.chain]
    const toward=ml<.2||dot(m,d)>-.2*ml*far,reach=(air||o.fist.lofted?H.nearAir:H.near)+soon,mark=!o.out&&far<reach&&toward&&(!goes||dot(unit(f.v),d)>.8*far)&&(far<4||dot(flat(f.face,side),d)>-.1*far||ml>.2)?o.i:-1
    const way=mark>=0?side:flat(ml>.2?m:f.face,[1,0,0]),close=!goes&&mark>=0&&far>H.close+.5?max(H.stepFor,min(.5,far/max(sp,20)+.05)):0
    Object.assign(q,{move:name,phase:close?'close':'ready',age:0,close,mark,way,from:[...f.v],hit:false,hitAt:0,next:null,slow:goes?1:mark>=0?H.slow:H.through,gone:false,wind:0,sprung:false,heavy:!!q.next.held&&(!aired(f)||g.fly),aim,rush:null,power:steered(f.i)?1:min(1.6,1+max(0,sp-H.run)/60)});f.guard=-1;f.act=null
    say('fist',f.x,{by:f.i,fist:name}) // the beginning of a move. The page hears it as a short breath of air
  }
  // How a move carries you. null: your own legs or wings do it.
  function drive(f,u){
    const q=Q[f.i],o=s.f[1-f.i],m=u.move,ml=len(m)
    if(q.dodge){const w=q.dodge.goes??q.dodge.way.map(v=>v*q.dodge.fast);return {v:[w[0],q.dodge.air&&G[f.i].fly?w[1]:null,w[2]],k:40}}
    if(q.spear){const d=between(f,o),far=len(d),sp=max(q.spear.sp,len(f.v)),to=unit(add(d,o.v,min(1,far/max(sp,1))));if(ml>.2&&dot(m,d)<-.25*ml*far){q.spear=null;return null}return {v:to.map(v=>v*min(sp,1100)),k:34,air:true}}
    if(q.rush){const d=felt(f,o),far=len(d);if(ml>.2&&dot(m,d)<-.25*ml*far){q.rush=null;return null}return {v:add(unit(d).map(v=>v*min(max(H.rush.fast,hypot(...f.v)),max(0,far-H.close)*sizeOf(f)/.045)),o.v),k:40,air:true}}
    if(q.move==='pass')return by_(f,q,m,ml)
    if(!q.move||q.phase==='after'||q.hit)return null
    if(q.phase==='wind')return aired(f)?null:{v:[0,null,0],k:18} // the feet are planted while it winds up
    if(q.mark>=0){
      const d=felt(f,o),far=len(d),level=hypot(d[0],d[2]);if(ml>.2&&dot(m,d)<-.25*ml*far){q.mark=-1;q.close=0;return null} // steering away is steering away
      const air=aired(f)||d[1]>2.6,l=air?far:level,on=q.phase==='close'?min(max(H.stepIn,hypot(...q.from)),(l-H.close+.25)*sizeOf(f)/.05):min(13*max(1,sizeOf(f)),(l-H.close+.3)*sizeOf(f)/.07),n=air?unit(d):flat(d,q.way),e=Q[o.i],each=air&&s.minds[f.i]?.whole&&s.minds[o.i]?.whole&&e.move&&e.mark>=0&&e.phase!=='after'&&!e.hit,with_=each?o.v.map((k,i)=>(k+f.v[i])*.4):o.v,v=n.map((k,i)=>k*max(0,on)+with_[i]*(i===1?air?1:0:.85))
      return {v:[v[0],air?v[1]:null,v[2]],k:q.phase==='close'?34:22,air}
    }
    return q.phase==='ready'?{v:[q.way[0]*max(5,hypot(q.from[0],q.from[2])*.8),aired(f)&&!G[f.i].fly?max(-3,f.v[1]):null,q.way[2]*max(5,hypot(q.from[0],q.from[2])*.8)],k:16}:null
  }
  // In passing: your own speed, bent just enough to go by them at arm's length.
  function by_(f,q,m,ml){
    if(q.mark<0)return null
    const o=s.f[q.mark],air=aired(f),v=air?f.v:[f.v[0],0,f.v[2]],sp=len(v);if(sp<1)return null
    const n=unit(v),far=between(f,o),t=min(.5,len(far)/sp),d=add(far,o.v,t),on=dot(d,n);if(!air)d[1]=0;if(on<=0||ml>.2&&dot(m,far)<.2*ml*len(far)){q.mark=q.hit?-1:q.mark;return null} // past them, or you steer away: your own legs again
    const off=add(d,n,-on),l=len(off),side=l>.01?unit(off):[-n[2],0,n[0]],to=unit(add(d,side,-span(f,o,2.4))).map(k=>k*sp);return {v:[to[0],air?to[1]:null,to[2]],k:11,air}
  }
  const way=f=>{const q=Q[f.i];if(q.move&&q.phase!=='after'){const o=s.f[1-f.i];return q.mark>=0?flat(sub(o.x,f.x),q.way):q.way}return null}
  const to_=(d,to)=>{const l=hypot(...d);return l>.5?d.map(v=>v/l):to}
  // Fast in the air a dodge is a step beside your way, not off it: the way you had goes on under it, and after it you have it whole. Leaning back still brakes.
  function carries(f,way,up){const v=len(f.v),along=v>0?dot(f.v,way)/v:0;if(!up||!G[f.i].fly||!steered(f.i)||v<H.dodgeAir*1.5||along<-.3)return null
    const a=f.v.map(c=>c/v),k=max(v,min(400,v*(1+.1*max(0,along))));return {from:[...f.v],goes:a.map((c,j)=>c*k+(way[j]-c*along)*H.dodgeAir*quick(f))}}
  const set=(o,v)=>{o.p=body({mass:o.mass,v}).p;o.v=velocity(o)}
  const both=(f,o,r)=>{f.p=r.a.p;o.p=r.b.p;f.v=velocity(f);o.v=velocity(o);return {gives:round(r.gives),held:r.held.map(round)}} // one push, two bodies (knock.mjs)
  // Does it land, and what then. Every blow goes through the fight's own rule for a blow and a guard (blow.mjs).
  function land(f,o){
    const q=Q[f.i],e=Q[o.i],M=sizedMove(f,MOVES[q.move]),t=s.time,d=between(f,o),to=flat(d,q.way),at=meets(f,o,.55,q.move==='kick'?.1:.55),n=S.atoms[f.i],apart=cogs.between(q.from,to,o),k=T.force(n)*q.power*cogs.force(apart),whole=!FREE.includes(q.move),carry=steered(f.i)&&whole?sends(apart):0,brought=dot(q.from,to) // your legs or wings stop you before it lands. What you ran with still counts, once (knock.mjs)
    if(e.dodge&&t-e.dodge.at>=H.safe[0]&&t-e.dodge.at<H.safe[1]){if(!e.dodge.slipped){e.dodge.slipped=true;say('dodged',o.x,{by:o.i,to:f.i});if(steered(o.i)){e.dodgeWait=t+.1;e.proof=max(e.proof,t+.25)}}return} // not there any more
    const faces=dot(flat(o.face,to),to)<.35;let type=ends[blow(faces?age8(o.guard):255,f.i<o.i?1:2)];if(type==='spring'&&!steered(o.i)&&n<6)type='soak' // the machine does not turn a beginner's own blow on them
    const bring_=max(dot(q.from,to_(d,to)),dot(f.v,to_(d,to)),dot(f.brought?.way??f.v,to_(d,to))),rush=rushOf(bring_,-dot(o.v,to_(d,to)),C),heavy=weighs(type,rush),fast=rush>WEIGHT.from?{rush,speed:max(0,bring_-dot(o.v,to_(d,to)))}:null,more_=(q_,part,p)=>part>0?crush(q_,part,plates[q_.i],chip,p.x,p.i,'push',70):0;f.brought=null
    const by={...fast,by:f.i,to:o.i,fist:q.move,tip:M.push*6,shape:q.move==='launch'?'up':q.move==='spike'||q.move==='slam'?'down':'tap'};q.hit=true;q.hitAt=q.age;q.chain=(q.chain+1)%3;q.chainAt=t;s.total[type]++
    if(type==='spring'){Object.assign(q,{move:null,phase:null,next:null,slow:1,chain:0});reel(f,.6,to,-1,'spring');by.moved=both(f,o,answers({a:f,b:o,way:to,brought}));f.knock={at:t,by:o.i};cogs.spent(f);f.act=null;o.charge=fill(o,3e6);o.guardWait=0;s.hold=max(s.hold,.07);say('spring',at,{...by,energy:3e6,chips:chip(f,6e4,o.x,o.i)+more_(f,heavy.you,o),closing:M.push});return}
    if(type==='soak'){
      if(!whole)set(o,[to[0]*M.push*.4,o.v[1],to[2]*M.push*.4]);else{const r=gives({a:f,b:o,way:to,brought,push:M.push*.4,ground:!aired(f),soft:true});if(!aired(o)){const got=sub(r.b.p,o.p).map(v=>v*.5);r.b={...o,p:add(o.p,got)};r.held=add(r.held,got)};by.moved=both(f,o,r);if(carry>10)cogs.spent(f)};e.blocks=t-e.blockAt<H.openFor?e.blocks+((M.whole??M.push)>20?2:1):1;e.blockAt=t;s.hold=max(s.hold,.03)
      if(e.blocks>=H.opens||q.sprung&&q.wind>=H.breaks){e.blocks=0;o.guard=-1;o.guardWait=.8;reel(o,.55,to,f.i,'open');say('sunder',at,{...by,energy:M.energy*k,chips:chip(o,BITE*M.bite*.3*k,f.x,f.i,'push')});return}
      say('soak',at,{...by,energy:M.energy*k*.4,chips:chip(o,BITE*M.bite*.12*k,f.x,f.i,'push')+more_(o,heavy.them,f),closing:M.push});return
    }
    e.taken=t-e.takenAt<H.within?e.taken+1:1;e.takenAt=t;const stands=t<e.proof,was=o.v,pw=q.sprung?q.power:1,big=whole?gives({a:f,b:o,way:to,brought,push:M.push*((M.whole??M.push)>20?KNOCK.arm*pw*(.72+.28*min(1.6,k)):1),lift:M.lift>0?M.lift*sqrt(pw):M.lift,ground:!aired(f)}):null
    if(!stands){
      o.act=null;o.draw=null;o.guard=-1;drop(e);e.dodge=null;reel(o,M.reel,to,f.i,q.move);f.combo++;o.combo=0
      if(big){
        if(q.move==='launch'&&aired(f)){const up=max(0,f.mass*M.lift*.8-big.a.p[1]);big.a={...big.a,p:add(big.a.p,[0,up,0])};big.held=add(big.held,[0,-up,0])} // your wings take you up after them, and push the air down for it
        by.moved=both(f,o,big);o.knock={at:t,by:f.i}
      }else set(o,[to[0]*M.push,M.lift||0,to[2]*M.push])
      if(M.down){o.down=max(o.down,M.down);e.lofted=M.lift>0?{by:f.i,at:t,until:t+M.down}:null;e.rush=null;G[o.i].on=false;G[o.i].left=-9}
      if(big){if(carry>10)cogs.spent(f)}else if(aired(f)&&M.lift>0)set(f,[f.v[0]*.4,max(f.v[1]*.4,M.lift*.8),f.v[2]*.4]);else if(q.move!=='pass')set(f,[f.v[0]*.25,f.v[1],f.v[2]*.25])
      if(e.taken>=H.most){e.taken=0;e.proof=t+M.reel+H.proof;say('steady',o.x,{by:o.i})}
    }else{const kept=[to[0]*2.5,o.v[1],to[2]*2.5];if(big){big.held=add(big.held,sub(big.b.p,body({mass:o.mass,v:kept}).p));big.b={...o,p:body({mass:o.mass,v:kept}).p};by.moved=both(f,o,big)}else set(o,kept)}
    const E=M.energy*k,chips=chip(o,BITE*M.bite*k*(stands?.4:1),f.x,f.i,'push')+more_(o,stands?heavy.them*.4:heavy.them,f);s.hold=max(s.hold,stands?.03:big?stops(big.gives/o.mass):min(.12,M.stop));for(const b of [f,o])b.charge=fill(b,E*.5);if(E>3e6)shock(at,min(7e4,E*.012),f.i)
    if(!stands&&min(len(o.v),len(sub(o.v,was)))>50&&struck?.(o,E*.6,f.i))e.lofted=null
    say('hit',at,{...by,energy:E,chips,closing:M.push+abs(M.lift)})
  }
  function breakout(f){
    const q=Q[f.i],t=s.time,o=s.f[1-f.i],price=FULL*H.out.costs,pays=f.charge>=price;if(q.taken<H.out.from||!pays&&t<q.free)return false
    if(pays)f.charge-=price;else q.free=t+H.out.free
    const d=felt(f,o),near=len(d)<H.nearAir&&!o.out&&!o.hold,to=flat(d,[1,0,0]);drop(q);q.reel=0;q.reelBy=null;q.lofted=q.dodge=q.rush=null;q.taken=0;q.proof=t+H.out.safe;f.down=0;f.act=null
    f.knock=null;set(f,[-to[0]*12,max(f.v[1],7),-to[2]*12]);if(near){drop(Q[o.i]);o.act=null;reel(o,.4,to,f.i,'out');set(o,[to[0]*H.out.push,5,to[2]*H.out.push]);shock(meets(f,o,.4),3e4,f.i)}
    s.hold=max(s.hold,.06);say('breakout',f.x,{by:f.i,to:o.i,paid:pays});return true
  }
  function reel(o,time,way,by,why){const q=Q[o.i];q.reel=q.reelFor=time;q.reelWay=[...way];q.reelBy=why}
  // A blade on the ground keeps the same count as hands: the first two hold them there, the third sends them off.
  function cut(f,o){
    const q=Q[f.i],e=Q[o.i],t=s.time;if(aired(f)&&!e.lofted)return false
    if(t-q.chainAt>H.chain+.4)q.chain=0;const last=q.chain===2;q.chain=(q.chain+1)%3;q.chainAt=t;if(last)return false
    const to=flat(sub(o.x,f.x),[1,0,0]);e.light=e.lofted?2:1;set(o,[to[0]*8,e.lofted?8:0,to[2]*8]);if(!cogs.fast(f))set(f,[f.v[0]*.25,f.v[1],f.v[2]*.25]);return true
  }
  function step(all){
    const t=s.time;let dt=all
    for(const f of s.f){const q=Q[f.i],g=G[f.i];dt=all*(f.clock??1);if(dt<all)for(const w of [q.dodge,q.rush,q.spear])if(w)w.at+=all-dt // a hand on a slow clock
      if(q.light){if(q.light===1){f.down=min(f.down,.1);reel(f,.42,unit(f.v),1-f.i,'cut')}q.light=0}
      if(q.reel>0){q.reel-=dt;if(q.reel<=0)q.reelBy=null}
      if(q.lofted&&(t>q.lofted.until+.4||f.down<=0&&g.on))q.lofted=null
      if(q.rush){const o=s.f[1-f.i];if(f.down>0||o.out||t-q.rush.at>H.rush.longest||len(felt(f,o))<H.close+.35){q.rush=null;if(f.down<=0)set(f,o.v.map(v=>v*.9));if(!g.fly){g.on=false;g.left=-9}}}
      if(q.spear){const o=s.f[1-f.i],d=between(f,o),v=sub(f.v,o.v),n=met(d,v,span(f,o,WEIGHT.reach),dt)
        if(f.down>0||o.out||f.hold||f.heldBy.length||f.step||t<q.spear.at||t-q.spear.at>WEIGHT.ahead+.6||dot(d,v)<0&&n===null)q.spear=null // they were not where you came
        else if(n!==null&&s.phase==='fight'){const hard=q.spear.hard;f.x=add(f.x,v,-n*dt);Object.assign(q,{spear:null,move:hard?'send':'cross',phase:'live',age:0,close:0,mark:o.i,way:flat(sub(o.x,f.x),flat(v,q.way)),from:[...f.v],hit:false,hitAt:0,next:null,slow:1,gone:false,wind:0,sprung:false,heavy:false,aim:null,power:1});land(f,o);if(!q.hit){q.phase='after';q.gone=true;q.age=0}continue}}
      if(q.dodge&&t-q.dodge.at>=H.dodgeFor){const D=q.dodge;if(D.goes){q.dodge=null;set(f,D.from)}else{const to=D.on?max(min(D.keep,D.fast),D.air?H.dodgeAir*.55:H.dodge*.6):D.fast*.35,k=to/D.fast;q.dodge=null;set(f,[f.v[0]*k,D.air?f.v[1]*k:f.v[1],f.v[2]*k])}} // out of it at the speed you came with
      // somebody thrown comes down: say how hard, once
      if(f.down>0&&q.fell<-13&&f.v[1]>q.fell*.4&&f.x[1]<200)say('touch',f.x,{by:f.i,speed:-q.fell,thrown:true});q.fell=f.down>0?f.v[1]:0
      if(!q.move)continue
      if(f.down>0||f.hold||f.heldBy.length||f.step||f.act||s.phase!=='fight'&&s.phase!=='ready'){drop(q);continue}
      const M=MOVES[q.move],slow=steered(f.i)?1:S.atoms[1-f.i]<4?2.1:1.6;q.age+=dt*nimble(f)
      if(q.phase==='close'){q.close-=dt;if(q.close<=0||q.mark<0||len(felt(f,s.f[q.mark]))<H.close+.45){q.phase='ready';q.age=0}}
      if(q.phase==='ready'&&q.age>=M.ready*slow*(q.sprung?.3:1)){
        if(q.heavy&&q.holds&&!q.sprung){q.phase='wind';q.age=0;say('wind',f.x,{by:f.i})}else{q.phase='live';q.age=0;q.hitAt=0}}
      else if(q.phase==='wind'){
        const was=q.wind;q.wind=min(H.wind,q.wind+dt);if(was>=H.wind)q.from=q.from.map(v=>v*exp(-dt*KNOCK.fades));if(was<H.wind&&q.wind>=H.wind)say('full',f.x,{by:f.i})
        if(!q.holds){const o=s.f[1-f.i],d=felt(f,o),far=len(d),to=named(q.move==='spike'?'heavy':'launch',q.aim,aired(f));q.move=MOVES[to]?to:to==='heavy'?'spike':'launch';q.power=(1+H.wound*q.wind/H.wind);q.sprung=true;q.mark=!o.out&&far<H.near?o.i:-1;if(q.mark>=0)q.way=flat(d,q.way);q.close=q.mark>=0&&far>H.close+.5?H.stepFor:0;q.phase=q.close?'close':'ready';q.age=0}
      }
      else if(q.phase==='live'&&q.age>=(q.move==='pass'&&q.mark<0?.14:M.live)&&!q.hit){q.phase='after';q.gone=true;q.slow=1;q.age=steered(f.i)?M.after-H.missed:-.08} // through the air: your feet are yours at once, a machine needs a moment
      else if(q.phase==='live'&&q.hit&&q.age>=(q.move==='pass'?min(M.live,q.hitAt+.14):M.live)){q.phase='after';q.age=0;q.hitAt=-9}
      else if(q.phase==='after'&&q.age>=M.after)drop(q)
    }
    dt=all;const ready=s.f.filter(f=>{const q=Q[f.i],o=s.f[1-f.i];return q.move&&q.phase==='live'&&!q.hit&&!o.out&&s.phase==='fight'&&!f.hold&&!(o.down>0&&!q.move.match(/knee|hook|spike|launch|slam/)&&o.x[1]-tall(o)<f.x[1]-tall(f)-.4)&&len(felt(f,o))<=MOVES[q.move].reach+(o.fist.lofted?.5:0)&&(dot(flat(sub(o.x,f.x),q.way),q.way)>.25||len(felt(f,o))<1.2)})
    if(ready.length===2&&MOVES[Q[0].move].push<20&&MOVES[Q[1].move].push<20){ // fist on fist
      const [a,b]=ready,d=flat(sub(b.x,a.x),[1,0,0]),at=meets(a,b,.5,.6);for(const [f,k] of [[a,-1],[b,1]]){drop(Q[f.i]);reel(f,.16,d.map(v=>v*k),1-f.i,'clash');set(f,[d[0]*7*k,f.v[1],d[2]*7*k])}
      s.hold=max(s.hold,.07);s.total.clash++;say('clash',at,{tip:40,by:a.i,to:b.i,energy:2.4e6,fist:'jab'})
    }else for(const f of ready.sort((a,b)=>Q[b.i].age-Q[a.i].age||a.i-b.i))if(Q[f.i].move&&Q[f.i].phase==='live')land(f,s.f[1-f.i])
    // nobody stands inside somebody else
    const [a,b]=s.f;if(b&&!a.hold&&!b.hold&&!a.out&&!b.out&&!G[0].fly&&!G[1].fly&&!a.act&&!b.act&&!a.step&&!b.step){const d=between(a,b),l=hypot(d[0],d[2]),A_=H.apart*(sizeOf(a)+sizeOf(b))/2;if(l<A_&&abs(d[1])<2.4){const n=l>.05?[d[0]/l,0,d[2]/l]:[1,0,0],k=(A_-l)*.5*min(1,dt*18);a.x=add(a.x,n,-k);b.x=add(b.x,n,k)}}
  }
  const slows=f=>{const q=Q[f.i];return q.move?q.slow:f.guard>=0?H.guarding:1}
  return  keep_({HANDS:H,read,drive,way,step,slows,cut,drop:i=>{drop(Q[i]);Q[i].dodge=Q[i].rush=Q[i].spear=null;Q[i].reel=0},busy:i=>!!Q[i].move||!!Q[i].dodge||!!Q[i].rush||!!Q[i].spear||Q[i].reel>0,
    ground:f=>{const q=Q[f.i];return q.reel>0?q.reel:f.knock?.1:0}, // knocked along the ground: until a hand steers, they slide
    print(mix,h){for(const q of Q)for(const v of [q.reel,q.age,q.proof,q.dodgeWait,q.chain,q.taken,q.wind])h=mix(h,round(v*1e4));return h}},()=>({set:[cogs,s,struck,T,S,G,BITE,say,chip,shock,fill,armed,steered],held:[H,Q,FREE,FULL]}),v_=>{[cogs,s,struck,T,S,G,BITE,say,chip,shock,fill,armed,steered]=v_})
}
