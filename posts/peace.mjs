// A town you came to look at. Until somebody wants a fight nobody starts one: the other one waits at their own corner, and with no hands on you, you drift over the roofs.
//
// Rule: you drift to and fro on the side you came from, so the town stays between the two of you and in the picture.
// Rule: pure. It is told where the two of them are and says which way each leans. It never touches the fight.
const {min,hypot,cos,sin,atan2}=Math
const HITS=new Set(['hit','soak','stop','grab','throw','drive','slam','clang','clash','mirror'])
const toward=(x,v,goal,most=1)=>{const d=goal.map((g,k)=>(g-x[k])*.06-v[k]*.012),l=hypot(...d);return l>most?d.map(q=>q*most/l):d}
export const still={stroke:null,guard:false,power:null,boost:false,gather:false}
// Did this body begin it? One that stands for a person, and that touched the other one.
export const began=(events,me)=>events.some(e=>e.by===me&&HITS.has(e.type))
// Where the one who waits stands, and where the one who drifts goes, `t` seconds after they came.
export function posts(p,t,{calm=false}={}){
  const [a,b,c,d]=p.box,mid=[a+c-144,b+d-144],r=min(120,.5*(c-a+d-b)),turn=atan2(p.arrive.at[0]-mid[0],p.arrive.at[2]-mid[1])+(calm?0:.9*sin(t*.12)),corner=p.corner?.at??[p.arrive.look[0]+r*.12,9,p.arrive.look[2]+r*.3]
  return {wait:[corner[0]+(calm?0:2.2*sin(t*.5)),corner[1]+2.4+(calm?0:.7*sin(t*.9)),corner[2]+(calm?0:2.2*cos(t*.5))],drift:[mid[0]+r*.8*sin(turn),min(60,22+r*.18),mid[1]+r*.8*cos(turn)]}
}
export function hands(u,s,p,t,{me=0,calm=false}={}){
  const at=posts(p,t,{calm}),place=i=>{if(i===me)return at.drift;const k=i-(i>me?1:0);return k<1?at.wait:[at.wait[0]+7*sin(k*2.4),at.wait[1],at.wait[2]+7*cos(k*2.4)]} // a crowd stands round the corner, not in one spot
  return s.f.map((f,i)=>u[i]??{...still,move:toward(f.x,f.v,place(i),i===me?.55:.5),target:f.target})
}
