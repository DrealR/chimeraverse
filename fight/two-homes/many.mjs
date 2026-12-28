// The Many · hand and shield from the shared game. Same rows and holds.
// A knot is one little one. The two entries after its place say whose arms it
// takes. Other children may catch its shoulders. Nothing fills in between them.
import {PARTS} from '../../matter/weave/shape.mjs'
export const COUNT=150, ARM=.43
export const PRICES=Object.freeze({call:3200,hold:780,carry:13,reach:280}) // J per head, W per head, W/N, W per held arm
export const DECK=1, FOOT=2, BAR=4, STEP=8, FLOAT=16, CUFF=32, PALM=64, RIM=128
const {sin,cos,PI,max,abs,floor}=Math

// Rows are read from near to far or low to high. A blank is really a hole.
// A new shape can also just supply {points:[[right,up,ahead,kind],...],holds:[[a,b],...]}.
function rows(w,h,point,wrap=false){
  const points=[],holds=[],ids=new Int16Array(w*h).fill(-1)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const p=point(i,j)
    if(!p)continue
    const here=points.length,k=j*w+i
    ids[k]=here;points.push(p)
    if(i&&ids[k-1]>=0)holds.push([ids[k-1],here])
    if(j&&ids[k-w]>=0)holds.push([ids[k-w],here])
    if(wrap&&i===w-1)holds.push([here,ids[j*w]])
  }
  return {points,holds}
}

// The depth of a bridge is a fraction of the crossing. Six people abreast.
// The outer two rows lean in at the landings and rise a little at the middle.
const bridge=rows(6,25,(i,j)=>{
  const t=j/24,edge=i===0||i===5,bow=4*t*(1-t)
  return [(i-2.5)*(.53+.065*bow),.32+bow*(edge?.23:.12),t,DECK|FOOT]
})

// A cupped shield. Its hem rests on the ground and the palms face out.
const shield=rows(15,10,(i,j)=>{
  const a=(i-7)/7,t=j/9,h=2*t-1
  const x=a*(2.56-.89*h*h),y=.32+t*(4.62-.86*a*a)
  return [x,y,.52-.39*a*a-.32*h*h,BAR|FOOT|CUFF]
})

// Each rail has three lines of hands to take the weight above it.
const ladder=rows(10,17,(i,j)=>{
  const rung=j%3!==2
  if(!rung&&i>2&&i<7)return null
  return [(i-4.5)*.4,.32+j*.67,j*.14,(rung?STEP:0)|FOOT|(j===16?DECK:0)]
})
const wall=rows(15,10,(i,j)=>{
  const a=(i-7)/7
  return [a*4.2,.32+j*.53-(j===9&&i%3===1?.18:0),.48-.72*a*a,FOOT|BAR]
})
// Four fingers in pairs and a shorter thumb, curling over the palm.
const lengths=[6,8,7,5]
const palm=rows(13,16,(i,j)=>{
  const d=i-2,n=d<0?-1:floor(d/3),v=max(0,j-7)
  if(d<0?j<4||j>8:v&&(d%3===2||v>lengths[n]))return null
  const x=(d-5)*.47
  return [x,.32+.43*j,(d<0?.27:0)+.032*x*x+.026*v*v,FOOT|BAR|PALM]
})
// Rim around an empty axle, and a pointed hull. No hidden wheel or deck.
const radius=2.65
const wheel=rows(30,5,(i,j)=>{
  const a=i*2*PI/30
  return [(j-2)*.51,.32+radius*(1-cos(a)),radius*sin(a),RIM|FOOT|DECK]
},true)
const boat=rows(10,15,(i,j)=>{
  const a=(i-4.5)/4.5,h=(j-7)/7,u=abs(a)
  return [a*(2.37-1.6*h*h),.29+.36*h*h+.74*Math.pow(u,4),.59*j,FOOT|FLOAT|(u<.9?DECK:0)]
})

export const SHAPES={
  bridge:{...bridge,name:'Bridge',part:PARTS.floor,place:'span',hint:'Run over the gap'},
  ladder:{...ladder,name:'Ladder',part:PARTS.lattice,place:'rise',hint:'Walk into the rungs'},
  wall:{...wall,name:'Wall',part:PARTS.wall,place:'stand',hint:'Bar the way'},
  shield:{...shield,name:'Shield',part:PARTS.plate,place:'guard',hint:'Catch a beam'},
  'great hand':{...palm,name:'Great hand',part:PARTS.flesh,place:'stand',hint:'Lift whoever steps close'},
  wheel:{...wheel,name:'Wheel',part:PARTS.band,place:'roll',radius,hint:'Send it rolling'},
  boat:{...boat,name:'Boat',part:PARTS.pier,place:'float',hint:'Step aboard and steer'}
}
export const names=Object.freeze(Object.keys(SHAPES))

// Store the two ends and a short list at each body. An arm is counted once.
export function weave({points,holds}){
  const n=points.length,links=holds.length
  if(n<1||n>COUNT||links>2*n)throw RangeError('Too many hands')
  const arms=new Int16Array(n*2).fill(-1),degree=new Uint8Array(n),from=new Uint16Array(links),to=new Uint16Array(links)
  for(const p of points)if(!Number.isFinite(p[0])||!Number.isFinite(p[1])||!Number.isFinite(p[2])||
    p[3]!=null&&(!Number.isInteger(p[3])||p[3]<0||p[3]>255))throw RangeError('A place in the city')
  const flags=Uint8Array.from(points,p=>p[3]??(FOOT|BAR)),beside=new Int16Array(n).fill(-1)
  const pairs=new Set()
  for(let e=0;e<links;e++){
    const [a,b]=holds[e]
    if(holds[e].length!==2||!Number.isInteger(a)||!Number.isInteger(b)||
      !(a>=0&&a<n&&b>=0&&b<n&&a!==b)||arms[2*a+1]!==-1)throw RangeError('Whose arm?')
    if(pairs.has(a*n+b)||pairs.has(b*n+a))throw RangeError('Already holding')
    pairs.add(a*n+b)
    const u=points[a],v=points[b]
    const d=Math.pow(u[0]-v[0],2)+Math.pow(u[1]-v[1],2)+Math.pow(u[2]-v[2],2)
    if(d<.001||d>4*ARM*ARM)throw RangeError('Out of reach')
    if(beside[a]<0&&beside[b]<0&&abs(points[a][0]-points[b][0])>.19&&abs(points[a][1]-points[b][1])<.39)
      beside[a]=beside[b]=e
    arms[2*a+(arms[2*a]>=0?1:0)]=e;degree[a]++;degree[b]++;from[e]=a;to[e]=b
  }
  const start=new Uint16Array(n+1),edges=new Uint16Array(links*2),peers=new Uint16Array(links*2)
  for(let i=0;i<n;i++)start[i+1]=start[i]+degree[i]
  degree.fill(0)
  // Put the other shoulder next to the arm. The load can visit it
  // several times in a step without having to find the far end again.
  for(let e=0;e<links;e++)for(const i of holds[e]){
    const k=start[i]+degree[i]++
    edges[k]=e;peers[k]=from[e]+to[e]-i
  }
  const reached=new Set([0])
  for(const i of reached)for(let j=start[i];j<start[i+1];j++){
    reached.add(peers[j])
  }
  if(reached.size!==n)throw RangeError('The word cannot reach everyone')
  return {n,links,flags,from,to,arms,start,edges,peers,beside,deck:flags.some(v=>v&DECK)}
}
// List the points and holds above. Footing, a plain barrier, a name,
// an outline and the path of a word are supplied even for a bare list.
export function pattern(form,name){
  return {name:name[0].toUpperCase()+name.slice(1),place:'stand',hint:'Hold here',part:PARTS.body,
    ...form,net:weave(form)}
}
for(const name of names)SHAPES[name]=pattern(SHAPES[name],name)
