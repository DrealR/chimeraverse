// What the picture makes of a size. The law says how large somebody is (size.mjs); this draws the same body so large, feet on the ground.
//
// Rule: somebody of their own size is drawn by the very same code as before. Nothing here is worked out for them.
// Rule: how a body stands, runs and leans is worked out in its own measure: for somebody a quarter as tall a metre of street is four of theirs.
//   So the feet stay where they stand, small legs take many steps and long ones few, and nobody slides.
// Rule: it changes softly, like something soft: it goes a little too far and swings back once. With less motion it does not swing.
// Mass: none. Everything here reads the fight and writes nothing into it. No page, no clock and no dice.
import {SIZES} from './size.mjs'
const {min,max,abs,hypot,exp,log,sqrt}=Math,STAND=SIZES.stand
const KEPT=128                         // steps a second machine may go back over
export const ARM=.66                   // the lens stands size^ARM times as far away: somebody small still looks small, somebody tall fills more of the glass. Chosen by eye
const SWING=15,DAMP=.32,GIVE=.055,MOST=.11 // the soft swing: how quick (1/s), how soon it is over, how far it gives for a rate of 1/s, and the most of it
const SOFT=.004                        // under this it is still

// ------------------------------------------------------------- the way somebody goes, in their own measure
export function makePath(){
  let on=false,at=null,was=null,tick=-1;const ring=Array(KEPT).fill(null),out={f:null,g:null,foe:null,get on(){return on}}
  const floor=(x,k)=>x[1]-STAND*k,here=(x,k)=>[x[0],floor(x,k)+STAND,x[2]]
  return Object.assign(out,{
    // After a step of the law. f: for the feet. g: for the rest of the body, which feels a speed with the root of its size, as every body that walks does. foe: whoever they fight, as far away as it feels.
    step(f,foe,k,dt,t=tick+1){
      const back=t<=tick?ring[((t-1)%KEPT+KEPT)%KEPT]:null;if(back&&back.t===t-1){on=back.on;at=back.at;was=back.was}tick=t
      const x=[...f.x],d=was?[x[0]-was.x[0],floor(x,k)-floor(was.x,was.k),x[2]-was.x[2]]:null,far=!d||hypot(...d)>4+3*dt*hypot(...f.v)
      if(k!==1){at=on&&!far?[at[0]+d[0]/k,at[1]+d[1]/k,at[2]+d[2]/k]:here(x,k);on=true}else if(on){if(far){on=false;at=null}else at=[at[0]+d[0],at[1]+d[1],at[2]+d[2]]}
      was={x,k};ring[(t%KEPT+KEPT)%KEPT]={t,on,at,was}
      if(!on){out.f=out.g=f;out.foe=foe;return out}
      const r=sqrt(k),slow=(v,n)=>v.map(q=>q/n);out.f={...f,x:at,v:slow(f.v,k)};out.g=k===1?out.f:{...f,x:at,v:slow(f.v,r)}
      out.foe=foe?{...foe,x:out.at(foe.x),v:slow(foe.v,r)}:foe;return out
    },
    // A place in the world, in their measure. The middle is the middle.
    at(p){return !on||!p?p:p.map((v,i)=>at[i]+(v-was.x[i])/was.k)},
    // Where the picture has them, between two steps of the law, in their measure.
    x(x,f,k){return on?x.map((v,i)=>at[i]+(v-f.x[i])/k):x},
    // The steps this moment brought, back on the street.
    told(steps,f,k,t){if(on&&steps)for(const e of steps)if(e.tick===t&&e.size===undefined){e.at=e.at.map((v,i)=>f.x[i]+(v-at[i])*k);e.speed*=k;e.size=k}},
    plates(list,x,shape,k){return on&&Array.isArray(list)?list.map(l=>Array.isArray(l.x)?{...l,x:l.x.map((v,i)=>shape.x[i]+(v-x[i])/k)}:l):list}
  })
}

// ------------------------------------------------------------- the swing of something soft
export function makeJelly({calm=false}={}){
  let last=null,w=0,v=0
  return {get now(){return w},step(k,dt){
    if(calm)return 0;if(last===null||!(dt>0)){last??=k;return w}
    const rate=log(k/last)/dt;last=k;const pull=abs(rate)>6?0:max(-MOST,min(MOST,rate*GIVE)) // set down at another size by a new round: no swing
    if(w===0&&v===0&&pull===0)return 0
    for(let left=min(.1,dt);left>1e-9;){const e=min(1/240,left);v+=((pull-w)*SWING*SWING-2*DAMP*SWING*v)*e;w+=v*e;left-=e}
    w=max(-MOST,min(MOST,w));if(pull===0&&abs(w)<SOFT&&abs(v)<SOFT*SWING)w=v=0;return w
  }}
}
// A place on the body, from its middle. k: how large, w: how far it is drawn out just now, foot: 1 when it stands (the soles stay), 0 in the air (the middle stays).
export const put=(v,k,w=0,foot=1)=>k===1&&w===0?v:[v[0]*k*(1-w/2),(v[1]*(1+w)+STAND*w*foot)*k,v[2]*k*(1-w/2)]
// The same for every bone. How it is turned stays; a hand that is gone (size 0) stays gone.
export function swell(b,k,w,foot,stride){const s=k*(1-w/2),h=STAND*w*foot*k,y=k*(1+w);for(let o=0;o<b.length;o+=stride){b[o]*=s;b[o+1]=b[o+1]*y+h;b[o+2]*=s;b[o+3]*=k}return b}

// ------------------------------------------------------------- the lens, the light and the street
export const armOf=k=>k===1?1:Math.pow(k,ARM)
export const windowOf=k=>k===1?1:max(.35,k) // how wide a wall opens for somebody behind it
export const sized=(x,k)=>k===1?x:Object.assign([...x],{size:k})
export function faceOf(face,c,k){
  if(k===1)return face;const at=p=>p.map((v,i)=>c[i]+(v-c[i])*k)
  return {...face,cubes:face.cubes.map(q=>({...q,at:at(q.at),size:q.size*k})),strokes:face.strokes.map(q=>({...q,a:at(q.a),b:at(q.b),width:q.width*k})),halos:face.halos.map(q=>({...q,a:at(q.a),b:at(q.b),width:q.width*k})),lamp:face.lamp&&{...face.lamp,at:at(face.lamp.at)}}
}
// How much of a heavy step reaches the lens. e: the step as the law tells it.
export const feltShake=(e,eye)=>{if(!(e.shake>0)||!e.at)return 0;const l=hypot(e.at[0]-eye[0],e.at[1]-eye[1],e.at[2]-eye[2]),k=max(0,1-l/120);return min(.9,e.shake*1.1)*k*k}
// Is there a block this near the lens? The city's picture starts its rays on a shell round the blocks, `room` blocks away from them. The shell has no underside,
// so a lens inside it saw no street at all, only the sea below. Somebody small has the lens there all the time. eye: in the town's metres, two of them a block.
export function near(grid,eye,room){
  if(!grid)return false;const c=[eye[0]/2+72,eye[1]/2,eye[2]/2+72],a=c.map(v=>Math.floor(v-room)),b=c.map(v=>Math.floor(v+room))
  for(let y=a[1];y<=b[1];y++)for(let z=a[2];z<=b[2];z++)for(let x=a[0];x<=b[0];x++)if(grid.get(x,y,z))return true
  return false
}
