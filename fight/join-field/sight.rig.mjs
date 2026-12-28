// Test page only. Record a real call to the view for comparing its two
// cameras where the test screen has no pixels. No change to a match.
import {sky} from '../turnback.mjs'
import {uniformFor} from '../games/harbor/foundry.mjs'
import {stamps,dress} from '../games/harbor/rush-plates.mjs'

export function sight(c,page,action,state) {
  if(action==='night'){sky.turn=Math.PI;return}
  const g=c.thirty,m=g.match,v=c.view
  const players=m.s.f.map(({i,x,out})=>({i,x:[...x],out,name:m.people[i].name,kit:uniformFor(m.people[i])?.kind}))
  if(action==='players')return players
  const cubes=[],air=[],flesh=[]
  const {cube,glow,draw}=v,put=v.flesh?.put
  let shot
  try {
    v.cube=(...q)=>{cubes.push(q);return cube(...q)}
    v.glow=(a,b,...q)=>{air.push([[...a],[...b],...q]);return glow(a,b,...q)}
    if(put)v.flesh.put=p=>{
      const {kind,at,size=1,bones,health,bare}=p
      flesh.push({kind,at:[...at],size,bones:bones.slice(),health:[...health],bare})
      return put.call(v.flesh,p)
    }
    v.draw=function(pic){
      const ans=draw.call(v,pic)
      if(pic.fieldView){
        const {f,r,fov,eye,base,grid,time,rain,calm,lamps,city,roll,harbor=[]}=pic
        const h=stamps(),fleet=[],armour=[]
        for(const q of harbor??[]){
          if(q.rush){
            dress(h,q.rush,q.time,q.lod,false)
            armour.push({i:q.i,x:q.x,lod:q.lod})
          }else if(q.rig) {
            const {rig,x,angles,frame,scale,tint}=q
            fleet.push({rig,x,angles,frame,scale,tint})
          }
        }
        const plates=[...h.bins].map(([key,b])=>[key,b.data.slice(0,b.n*16)])
        shot={eye:eye.map((x,k)=>x-base[k]),f,r,fov,roll,time,rain,calm,city,lamps,
          light:v.light,wide:innerWidth,tall:innerHeight,plates,fleet,armour,
          grid:{cells:grid.cells,X:grid.X,Y:grid.Y,Z:grid.Z,cell:grid.cell},
          cubes,air,flesh,players}
      }
      return ans
    }
    g.frame(0)
  } finally {
    Object.assign(v,{cube,glow,draw})
    if(put)v.flesh.put=put
  }
  if(!shot)throw Error('No field picture')
  const rail=page.doc.body.kids.find(e=>e.id==='field-edge')
  return {...shot,state:state(),sum:g.sharedSum(),caption:rail.kids[2].textContent}
}
