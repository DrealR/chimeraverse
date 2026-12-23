// Eyes are lamps fed by the charge behind them. The shape says what the body
// is doing, the brightness says how much it has left to spend. They are part of
// the picture only: they take nothing from the fight and give nothing back.
// Rule: shape comes from state, light comes from charge, size comes from how far away you stand.
// Mass: four shapes drawn by hand, on a plate as dark as soot.
import {doing,coats,paintable} from './key.mjs'
import {shown} from './daylight.camera.mjs'
import {FULL,CROWD} from './arena.mjs'
const {min,max,hypot,exp,sqrt}=Math
export const states=Object.freeze(['rest','focus','effort','pain'])
const says=['rest','focus','effort','effort','pain'] // rest, guard, wind-up, strike, thrown
export const state=(s,i)=>says[doing(s,i)]
// Three points for each eye, in metres on a mask one metre wide. The left one is the right one in a mirror.
const drawn={rest:[.07,[.36,0],[.295,0],[.23,0]],focus:[.043,[.45,0],[.295,0],[.14,0]],effort:[.05,[.42,.115],[.28,.01],[.145,-.09]],pain:[.045,[.43,.12],[.17,0],[.43,-.12]]}
export const shapes=Object.freeze(Object.fromEntries(Object.entries(drawn).map(([name,[width,...points]])=>[name,Object.freeze([-1,1].map(side=>({width,points:points.map(([u,v])=>[u*side,v])})))])))
export const MASK=Object.freeze([.009,.011,.014]) // the plate's paint: soot, it gives back about one part in ninety
const UP=.608 // how high the eyes of a block head sit over the place it turns
export const LEAST=24,MOST=2.6 // the smallest face in CSS pixels, and the most it may grow to get there
const place=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),good=v=>Number.isFinite(v)&&v>0
const turn=([x,y,z,w],[a,b,c])=>{const i=2*(y*c-z*b),j=2*(z*a-x*c),k=2*(x*b-y*a);return [a+w*i+y*k-z*j,b+w*j+z*i-x*k,c+w*k+x*j-y*i]}
// Law: an eye looks the same in noon light and in the dark. This undoes the camera's exposure and the dimmer.
const undo=(gain,dim)=>1/(gain*dim)
// Law: the same charge looks as bright in teal as in ember. A red runs out of screen before a teal does, so the strength is found through the film itself.
const CORE=.25,SHEATH=.21,burns=(hot,own,want)=>{let lo=.05,hi=6;for(let n=0;n<18;n++){const m=(lo+hi)/2,s=shown(hot.map((c,k)=>m*(c/luma(hot)*CORE*1.95+own[k]*SHEATH)),1);if(luma(s.map(v=>Math.pow(v,2.2)))<want)lo=m;else hi=m}return hi}
const luma=c=>.2126*c[0]+.7152*c[1]+.0722*c[2] // how bright a screen's red, green and blue look
export function makeEyes(by,{coat=coats[by%2]}={}){
  if(!Number.isInteger(by)||by<0||by>=CROWD||!paintable(coat))throw new RangeError('eyes belong to one body, and shine in a real colour')
  // Law: equal charge, equal brightness. The hue may differ, the light may not. More charge is hotter: tinted when
  // empty, close to white when full. All of it stays near where glare begins, or an eye would drown its own mask.
  const own=coat.map(c=>c/luma(coat)),pose=shapes.rest[1].points.map(p=>[...p]);let width=shapes.rest[1].width,fed=null,now='rest'
  return {
    get state(){return now},get points(){return [pose.map(([u,v])=>[-u,v]),pose.map(p=>[...p])]},
    // One step of 1/120 s. The shape arrives within a tenth of a second and never closes on the way.
    step(s){
      const charge=s?.f?.[by]?.charge;if(!Number.isFinite(charge))throw new RangeError('charge is a number of joules')
      const goal=sqrt(min(1,max(0,charge/FULL)));fed=fed===null?goal:fed+(goal-fed)*(1-exp(-10/120))
      now=state(s,by);const to=shapes[now][1],k=1-exp(-45/120);width+=(to.width-width)*k;pose.forEach((p,j)=>{for(let q=0;q<2;q++)p[q]+=(to.points[j][q]-p[q])*k})
    },
    // Where the face is drawn. `head` is where the head turns and how, `px` is CSS pixels to a metre at the head.
    // A grown head says how high its eyes sit (`up`) and that it has a face of its own (`own`): it gets the light the eyes throw, and no mask.
    face(o){
      const {head,px,gain,dim,eye}=o??{}
      if(!place(head?.at)||!Array.isArray(head.q)||head.q.length!==4||!head.q.every(Number.isFinite)||!good(head.up??UP)||!good(px)||!good(gain)||!good(dim)||!place(eye))throw new RangeError('a face needs a head, a camera and an exposure')
      const front=turn(head.q,[0,0,1]),d=eye.map((v,k)=>v-head.at[k]),facing=(front[0]*d[0]+front[1]*d[1]+front[2]*d[2])/max(1e-6,hypot(...d)),see=min(1,max(0,facing/.35))
      // Law: a face seen from far away grows until it can be read, and only for someone in front of it.
      const g=1+(min(MOST,max(1,LEAST/px))-1)*see*see*(3-2*see),z=.48+(g-1)*.1,plate=g/3,skin=z+plate/2+.03
      const up=head.up??UP,at=(u,v,w)=>{const p=turn(head.q,[u*g,up+v*g,w]);return p.map((n,k)=>n+head.at[k])}
      const k=undo(gain,dim),lit=fed??0,hot=coat.map(c=>c+(1-c)*(.27+.42*lit)),grown=burns(hot,own,.51+.14*lit)*k,core=hot.map(c=>c/luma(hot)*CORE*grown),halo=own.map(c=>c*SHEATH*grown),strokes=[],halos=[]
      if(!head.own)for(const side of [-1,1]){
        for(let j=0;j<2;j++){const a=at(pose[j][0]*side,pose[j][1],skin),b=at(pose[j+1][0]*side,pose[j+1][1],skin);strokes.push({a,b,width:width*g,color:core});halos.push({a,b,width:(width+.055)*g,color:halo})}
      }
      return {q:head.q,grow:g,cubes:head.own?[]:[-1/3,0,1/3].map(u=>({at:at(u,0,z),size:plate})),strokes,halos,lamp:{name:'eyes',by,at:at(0,0,skin+.9),power:4+11*lit,color:coat}}
    }
  }
}
