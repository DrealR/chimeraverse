// Each report points at this step of the fight. It can carry a few actual poses.
// No words in the arena, chat, a sign or a job can turn themselves into news.
import {EVERY} from '../people/law.mjs'
import {FROM} from '../pace.mjs'
import {point,clear,square} from './sight.mjs'

const {floor,abs,hypot}=Math
const house=(h,g)=>h?.who&&h.cells?.length&&h.cells.every(i=>g.cells[i]&&(g.cells[i]===h.on||g.cells[i]===h.off))
function outside(g,i){
  const {X,Z,cell}=g,x=i%X,y=floor(i/(X*Z)),z=floor(i/X)%Z
  for(const [a,b,c] of [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]]){
    if(!g.get(x+a,y+b,z+c))return [(x+.5+.55*a-X/2)*cell,(y+.5+.55*b)*cell,(z+.5+.55*c-Z/2)*cell]
  }
  return null
}

// Pick a real exposed pane. A window can face a narrow room as well as the
// street. Prefer the face open to the street, near the building's door.
function front(s,kind,h,id,door){
  const {grid:g}=s,{X,Z,cell}=g
  let best=-Infinity,pane,at
  for(const i of h?.cells??[]){
    const x=i%X,y=floor(i/(X*Z)),z=floor(i/X)%Z
    if(!g.cells[i]||g.cells[i]!==h.on&&g.cells[i]!==h.off)continue
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
      let n=0
      while(n<8&&!g.get(x+(n+1)*a,y,z+(n+1)*b))n++
      if(!n)continue
      const score=n-(door==null?0:hypot(door%X-x-a,floor(door/X)-z-b))
      if(score<=best)continue
      best=score
      at=[(x+.5+.55*a-X/2)*cell,(y+.5)*cell,(z+.5+.55*b-Z/2)*cell]
      pane={i,normal:[a,b],on:h.on,cells:[...h.cells]}
    }
  }
  return pane&&fact(s,kind,at,82,[],{house:id,pane})
}

function body(f){
  return {id:'f'+f.i,name:f.name,x:[...f.x],v:point(f.v)?[...f.v]:[0,0,0],face:point(f.face)?[...f.face]:null}
}
function neighbour(p,x,S){
  const {i,name,face=0,tall=1,small,old,trade,gait=0,speed=0,act}=p
  const walk={i,face,tall,small,old,trade,gait,speed,act,time:S.time,count:S.people.length}
  return {id:'p'+i,name,x,v:[0,0,0],face:[Math.sin(face),0,Math.cos(face)],walk}
}
function fact(s,kind,at,reach,subjects=[],extra={}){
  if(!point(at)||abs(at[0])>225||abs(at[2])>225||at[1]>165||at[1]<-4)return null
  return {kind,at:[...at],tick:s.tick,reach,subjects,...extra}
}
function action(s,kind,at,reach,f,extra={}){
  if(!f?.name||!point(f.x)||square(at,f.x)>20*20)return null
  return fact(s,kind,at,reach,[body(f)],{by:f.i,who:f.name,...extra})
}

export function report(e,s){
  if(!point(e?.at)||e.tick!=null&&e.tick!==s.tick)return null
  const {at,by,type}=e,f=Number.isInteger(by)?s.f[by]:null
  switch(type){
    case 'leap':return action(s,type,at,96,f,{air:!!e.air,wet:!!e.wet,speed:e.speed})
    case 'takeoff':case 'sonic':return action(s,type,at,126,f,{speed:e.speed})
    case 'splash':case 'touch':return e.speed>9?action(s,type,at,75,f,{speed:e.speed,wet:!!e.wet}):null
    case 'tear':return action(s,type,at,80,f,{blocks:e.blocks})
    case 'hit':case 'bout':case 'wake':case 'calm':
      return action(s,type,at,80,f)
    case 'beam':case 'mirror':return action(s,type,at,132,f)
    case 'spring':case 'soak':{
      // The blow is filed under the striker. The hand that stopped it belongs to the other one.
      const guard=e.to??(s.f.length===2?1-by:-1)
      return f&&guard!==by?action(s,'guard',at,80,s.f[guard]):null
    }
    case 'seam-open':return fact(s,'seam',at,145)
    case 'clash':return fact(s,type,at,115)
    case 'topple':
      // Grip rings both bells when a whole tower comes up in the hands.
      // Lifting it does not mean it has tipped over on the street.
      if(by!=null&&s.events?.some(v=>v.type==='tear'&&v.by===by&&v.blocks===e.blocks))return null
      return fact(s,type,at,115,[],{blocks:e.blocks})
    case 'set':{
      if(e.to!=null)return null // armour
      const {grid:g}=s,x=floor(at[0]/g.cell+g.X/2),z=floor(at[2]/g.cell+g.Z/2),y=floor(at[1]/g.cell)
      if(!g.get(x,y,z))return null
      return fact(s,'mend',outside(g,g.at(x,y,z)),68)
    }
    default:return null
  }
}

// Small cursors for changes that have no arena bell of their own. Kept with the street.
export function watch(folk){
  return {rain:false,homes:folk.town.homes.length,lost:[...folk.S.lost],repairs:folk.S.lost.flatMap((n,i)=>n>=8?[i]:[]),windows:[],flights:[],safe:null,lead:-1}
}
const shower=[10,6,-1]
export function observe(before,{s,folk,rain=false}){
  const {S,town}=folk,g=s.grid,stories=[]
  let next=before
  const add=a=>{if(a)stories.push(a)}
  if(rain!==before.rain){
    next={...next,rain}
    if(rain&&clear(g,shower,[shower[0],g.Y*g.cell,shower[2]]))add(fact(s,'storm',shower,104))
  }
  for(const e of s.events)add(report(e,s))

  // A pace sample is not yet a story. Only eyes which saw a previous pass can compare.
  if(s.tick%EVERY===0)for(const f of s.f){
    const air=s.climb?.mode[f.i]==='air'&&!f.out&&!(f.down>0)&&!f.knock&&!f.step&&point(f.v)
    const run=air?before.flights[f.i]??s.tick:null
    if((before.flights[f.i]??null)!==run){
      if(next.flights===before.flights)next={...next,flights:[...before.flights]}
      next.flights[f.i]=run
    }
    if(!air)continue
    const speed=hypot(...f.v)
    if(speed>=FROM)add(action(s,'pass',f.x,106,f,{speed,run}))
  }
  if(S.n%EVERY===0){
    const w=S.wish
    if(w?.phase==='done'&&(w.kind==='sea'||w.kind==='roof')&&before.safe!==w.t){
      next={...next,safe:w.t}
      const p=S.people[w.j],f=s.f[w.by]
      if(p&&point(w.at)){
        const at=[w.at[0],w.at[1]+1,w.at[2]]
        const q=action(s,'rescue',at,76,f,{other:p.name})
        if(q){q.subjects.push(neighbour(p,at,S));add(q)}
      }
    }
    const a=S.people[S.rescue],b=a&&S.people[a.held],lead=a?.act==='lead'&&b?.act==='led'?a.i:-1
    if(before.lead!==lead){
      next={...next,lead}
      if(lead>=0&&!a.inside&&!b.inside&&hypot(a.x-b.x,a.z-b.z)<2.5){
        const at=[a.x,a.y+1,a.z]
        add(fact(s,'lead',at,60,[neighbour(a,at,S),neighbour(b,[b.x,b.y+1,b.z],S)],{who:a.name,other:b.name}))
      }
    }
    for(let i=0;i<S.lost.length;i++)if(before.lost[i]!==S.lost[i]){
      const lost=S.lost[i],damaged=before.repairs.includes(i)||before.lost[i]>=8
      if(lost>=8&&!damaged)next={...next,repairs:[...next.repairs,i]}
      if(!lost&&damaged){
        const {door,c}=folk.houses[i]
        const home=town.homes.find(b=>b.cells[0]%(g.X*g.Z)===c)
        add(front(s,'home',home,i,door))
        next={...next,repairs:next.repairs.filter(j=>i!==j)}
      }
      if(next.lost===before.lost)next={...next,lost:[...S.lost]}
    }
    // Turning the lamp on in an old flat does not count. A new home must really
    // join the town register and have its own intact windows facing the street.
    const homes=town.homes
    if(before.homes!==homes.length||before.windows.length){
      const wait=before.windows.filter(i=>i<homes.length)
      for(let i=before.homes;i<homes.length;i++)wait.push(i)
      const windows=[]
      for(const i of wait){
        const h=homes[i]
        if(!house(h,g)){windows.push(i);continue}
        if(homes.some((b,j)=>j<i&&b.cells?.some(c=>h.cells.includes(c))))continue
        const story=front(s,'house',h,i)
        if(story)add(story)
        else windows.push(i)
      }
      next={...next,homes:homes.length,windows}
    }
  }
  return {next,stories}
}
