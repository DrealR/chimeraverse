// Many viewers, two hands: turns chat orders into controller inputs for two fighters.
//
// Rule: agreeing sets the move, never its strength or length. One person counts once.
// Rule: no viewer name, hash, salt or chat text is ever exposed from the returned object.
import {read as defaultRead} from './words.mjs'
const {hypot,min,sin,cos,PI}=Math
export const TURN=1.2,FRESH=6,QUIET=20,HERE=180,ROOM=2048
const HOLD=.33

function makeSalt(){
  const s=new Uint32Array(4)
  if(globalThis.crypto?.getRandomValues)globalThis.crypto.getRandomValues(s)
  else for(let i=0;i<4;i++)s[i]=(Math.random()*0x100000000)>>>0
  return s
}

function makeHand(){
  const wait=new Map
  const h={
    stick:[0,0],
    held:{boost:false,guard:false,up:false,down:false},
    flick:null,
    take(b,now){const at=wait.get(b);if(at===undefined)return false;wait.delete(b);return now-at<=HOLD},
    asked(b,now){const at=wait.get(b);return at!==undefined&&now-at<=HOLD}
  }
  const press=(b,at)=>{wait.set(b,at)}
  const open=()=>{h.stick=[0,0];h.held.boost=h.held.guard=h.held.up=h.held.down=false;h.flick=null;wait.clear()}
  return {h,press,open}
}

function toStick(dx,dz,yaw,scale=1){
  const l=hypot(dx,dz)
  if(l<1e-6)return [0,0]
  const ux=dx/l,uz=dz/l,c=cos(yaw),s=sin(yaw)
  return [(c*ux+s*uz)*scale,(s*ux-c*uz)*scale]
}

export function makeCrowd({sides,read=defaultRead}={}){
  if(!Array.isArray(sides)||sides.length!==2)throw new RangeError('Crowd requires exactly two sides')
  const salt=makeSalt()
  const people=new Map,voters=[new Set,new Set],sideCount=[0,0],lastSpoke=[-Infinity,-Infinity]
  const handState=[makeHand(),makeHand()],hands=[handState[0].h,handState[1].h]
  const dodgeSign=[1,1]
  let seq=0,lastMatch=null,seated=[null,null],orders=[null,null],holdSince=[-1,-1]

  function idOf(str){
    let a=salt[0]^str.length,b=salt[1]
    for(let i=0;i<str.length;i++){
      const c=str.charCodeAt(i)
      a=Math.imul(a^c,0x9e3779b1);a^=a>>>15
      b=Math.imul(b^(c+i),0x85ebca6b);b^=b>>>13
    }
    a=Math.imul(a^salt[2],0xc2b2ae35);a^=a>>>16
    b=Math.imul(b^salt[3],0x27d4eb2d);b^=b>>>16
    return (a>>>0).toString(36)+'.'+(b>>>0).toString(36)
  }

  function drop(id,p){
    people.delete(id)
    sideCount[p.side]--
    if(p.move!==null)voters[p.side].delete(p)
  }

  let local
  function selectLocal(next){
    const id=idOf('here'),p=people.get(id)
    if(p){
      const old=p.side
      drop(id,p)
      if(!sideCount[old]){
        lastSpoke[old]=-Infinity
        orders[old]=null;seated[old]=null;holdSince[old]=-1
        handState[old].open()
      }
    }
    local=next
  }
  function pruneOld(at){
    for(const [id,p] of people){
      if(local!=null&&id===idOf('here'))continue
      if(at-p.seen<=HERE)break
      drop(id,p)
    }
  }

  function say(msg){
    if(!msg||typeof msg!=='object')return null
    const {from,text,at}=msg
    if(typeof from!=='string'||!from.length||typeof text!=='string'||typeof at!=='number'||!Number.isFinite(at))return null
    const got=read(text,sides)
    if(!got||(got.side!==0&&got.side!==1&&!got.move))return null
    pruneOld(at)
    const id=idOf(from),was=people.get(id)
    const side=(got.side===0||got.side===1)?got.side:was?was.side:(sideCount[0]<=sideCount[1]?0:1)
    const move=got.move??null
    let p=was
    if(p){
      people.delete(id)
      if(p.side!==side){
        sideCount[p.side]--
        if(p.move!==null){voters[p.side].delete(p);p.move=null}
        p.side=side
        sideCount[side]++
      }
      p.seen=at
    }else{
      while(people.size>=ROOM){const [k,v]=people.entries().next().value;drop(k,v)}
      p={side,seen:at,move:null,voteAt:-Infinity,seq:0}
      sideCount[side]++
    }
    people.set(id,p)
    if(move!==null){
      // Repeating an already-fresh word neither renews it nor changes its place in ties.
      const sameFresh=p.move===move&&at-p.voteAt<FRESH
      if(!sameFresh){p.move=move;p.voteAt=at;p.seq=++seq;voters[side].add(p)}
    }
    if(at>lastSpoke[side])lastSpoke[side]=at
    return {side,move}
  }

  function tally(side,now){
    const counts=new Map,first=new Map
    for(const p of voters[side]){
      if(p.move===null||now-p.voteAt>=FRESH)continue
      const m=p.move
      counts.set(m,(counts.get(m)??0)+1)
      const f=first.get(m)
      if(!f||p.voteAt<f[0]||(p.voteAt===f[0]&&p.seq<f[1]))first.set(m,[p.voteAt,p.seq])
    }
    let word=null,best=0,bestAt=Infinity,bestSeq=Infinity
    for(const [m,n] of counts){
      const [at,s]=first.get(m)
      if(n>best||(n===best&&(at<bestAt||(at===bestAt&&s<bestSeq)))){word=m;best=n;bestAt=at;bestSeq=s}
    }
    return {word,best}
  }

  function spend(side){
    for(const p of voters[side])p.move=null
    voters[side].clear()
  }

  function runOrder(side,ord,f,o,now,mNow,yaw){
    const hs=handState[side],h=hs.h
    const dx=o.x[0]-f.x[0],dy=o.x[1]-f.x[1],dz=o.x[2]-f.x[2],gd=hypot(dx,dz),dist=hypot(dx,dy,dz)
    const elapsed=now-ord.began
    switch(ord.kind){
      case 'strike':
      case 'spin':{
        h.stick=toStick(dx,dz,yaw,1)
        h.held.up=dy>3;h.held.down=dy<-3
        const acting=!!f.act
        if(ord.pressed&&acting){ord.left--;ord.pressed=false}
        if((ord.left<=0&&!acting)||elapsed>=(ord.kind==='spin'?3.8:3.2)){orders[side]=null;return}
        h.held.boost=dist>7
        if(dist<=7.2&&!acting&&f.down<=0&&now-ord.lastPress>=.15){hs.press('strike',mNow);ord.pressed=true;ord.lastPress=now}
        return
      }
      case 'grab':
        if(ord.grabbed||elapsed>=3.2){orders[side]=null;return}
        h.stick=toStick(dx,dz,yaw,1)
        h.held.up=dy>3;h.held.down=dy<-3
        h.held.boost=dist>6
        if(dist<=6.5&&!f.act&&f.down<=0&&now-ord.lastPress>=.2){hs.press('grab',mNow);ord.lastPress=now}
        return
      case 'beam':
      case 'hurl':
      case 'well':
        h.stick=toStick(dx,dz,yaw,1)
        if(!ord.pressed){hs.press(ord.kind,mNow);ord.pressed=true}
        if((elapsed>=.6&&!f.act)||elapsed>=TURN)orders[side]=null
        return
      case 'dodge':
        h.stick=gd>1e-4?toStick(-dz*ord.dir,dx*ord.dir,yaw,1):[ord.dir,0]
        if(!ord.pressed){hs.press('step',mNow);ord.pressed=true}
        if(elapsed>=.45)orders[side]=null
        return
      case 'guard':
        h.held.guard=true
        if(elapsed>=TURN)orders[side]=null
        return
      case 'left':
        h.stick=[-1,0]
        if(elapsed>=1)orders[side]=null
        return
      case 'right':
        h.stick=[1,0]
        if(elapsed>=1)orders[side]=null
        return
      case 'up':
        h.held.up=true
        if(elapsed>=1)orders[side]=null
        return
      case 'down':
        h.held.down=true
        if(elapsed>=1)orders[side]=null
        return
      case 'near':
        h.stick=toStick(dx,dz,yaw,1)
        h.held.boost=dist>10
        h.held.up=dy>3;h.held.down=dy<-3
        if(elapsed>=TURN||dist<7)orders[side]=null
        return
      case 'away':
        h.stick=gd>1e-4?toStick(-dx,-dz,yaw,1):[0,-1]
        h.held.boost=true
        if(elapsed>=TURN)orders[side]=null
        return
      case 'fast':
        if(gd>1e-4){const ux=dx/gd,uz=dz/gd,rad=gd>26?.35:gd<14?-.35:0;h.stick=toStick(-uz+ux*rad,ux+uz*rad,yaw,1)}
        else h.stick=[1,0]
        h.held.boost=true
        if(elapsed>=1.5)orders[side]=null
        return
    }
  }

  function step(now,match,yaw=PI){
    if(match!==lastMatch){
      lastMatch=match;seated=[null,null];orders=[null,null];holdSince=[-1,-1]
      for(const hs of handState)hs.open()
    }
    const mNow=match.now
    for(let side=0;side<2;side++){
      const hs=handState[side],h=hs.h
      if(side!==local&&now-lastSpoke[side]>=QUIET){
        if(seated[side]!==false){match.leave(side);seated[side]=false;orders[side]=null;holdSince[side]=-1;hs.open()}
        continue
      }
      if(seated[side]!==true){match.take(side);seated[side]=true}
      const f=match.s?.f?.[side],o=match.s?.f?.[1-side]
      if(f?.hold){if(holdSince[side]<0)holdSince[side]=now}else holdSince[side]=-1
      let ord=orders[side]
      if(!ord||now-ord.began>=TURN){
        const {word}=tally(side,now)
        if(word){
          spend(side)
          if(f?.hold)hs.press('grab',mNow)
          if(word==='dodge')dodgeSign[side]*=-1
          ord={kind:word,began:now,left:word==='spin'?4:word==='strike'?3:0,pressed:false,grabbed:false,lastPress:-Infinity,dir:dodgeSign[side]}
          orders[side]=ord
        }
      }
      h.stick=[0,0];h.held.boost=h.held.guard=h.held.up=h.held.down=false
      if(!f||!o||f.out)continue
      const dx=o.x[0]-f.x[0],dz=o.x[2]-f.x[2],gd=hypot(dx,dz)
      if(f.hold){
        if(ord?.kind==='grab')ord.grabbed=true
        h.stick=gd>.5?toStick(dx,dz,yaw,1):[side?1:-1,0]
        if(holdSince[side]>=0&&now-holdSince[side]>=.9){hs.press('grab',mNow);if(ord?.kind==='grab')orders[side]=null}
        continue
      }
      if(ord)runOrder(side,ord,f,o,now,mNow,yaw)
      else if(gd>28)h.stick=toStick(dx,dz,yaw,min(1,(gd-24)/6))
      else if(gd<14)h.stick=toStick(-dx,-dz,yaw,min(1,(16-gd)/6))
    }
  }

  function board(now){
    const playing=[0,0]
    for(const p of people.values())if(now-p.seen<=HERE||p.side===local)playing[p.side]++
    const t0=tally(0,now),t1=tally(1,now)
    return {
      playing,
      word:[t0.word,t1.word],
      agree:[playing[0]?t0.best/playing[0]:0,playing[1]?t1.best/playing[1]:0],
      house:[local!==0&&now-lastSpoke[0]>=QUIET,local!==1&&now-lastSpoke[1]>=QUIET]
    }
  }

  return {say,step,board,hands,selectLocal}
}
