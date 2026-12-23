// What the picture shows of the things that stay on somebody who was dragged through a wall or the sea (covers.mjs).
//
// Rule: a piece keeps the place on the body where it stuck and the colour of the wall it came from. How many there are is how much the law says there is.
//       What comes off is what the law says came off, and it leaves with the body's own speed and falls behind.
// Mass: where the pieces sit, how large they are, how they glint. Water has no pieces: it runs off.
import {SLOTS} from './flesh/body.mjs'
import {BONE} from './flesh/rig.mjs'
import {spin} from './pose.mjs'
import {KINDS,share} from './covers.mjs'
const {min,max,sin,cos,hypot,round,floor}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]]
const chance=n=>{const v=sin(n*127.1+31.7)*43758.5453;return v-floor(v)}
// Places on a body, in the frame of the bone they sit on: the back and the shoulders first, because that is what meets the wall.
const spots=[['back',[[0,.1,-.22],[.26,-.2,-.16],[-.26,-.16,-.18],[.1,-.5,-.12],[-.12,.3,-.12]]],['shoulderA',[[-.2,.12,-.06],[-.16,-.3,.12]]],['shoulderB',[[.2,.12,-.06],[.16,-.3,-.12]]],['chest',[[.3,.5,.36],[-.32,.4,.34],[.12,.12,.4],[-.2,.74,.28],[.4,.16,-.2]]],['head',[[0,.42,-.16],[.22,.2,-.1]]],['elbowA',[[-.12,-.2,.08],[.1,-.42,-.1]]],['elbowB',[[.12,-.2,.08],[-.1,-.42,-.1]]],['hipA',[[-.22,-.3,.1],[0,-.6,-.22]]],['hipB',[[.22,-.3,.1],[0,-.6,-.22]]],['kneeA',[[-.14,-.3,.1]]],['kneeB',[[.14,-.3,.1]]]]
const listed=spots.flatMap(([b,l])=>l.map(o=>({slot:SLOTS[b],o})));export const SEATS=Object.freeze(listed.map((_,i)=>listed[i*7%listed.length])) // spread over the body, so that a few of them are never all in one place
const LOOK=Object.freeze({glass:{size:.19,block:1,far:0},metal:{size:.24,block:5,far:5},sand:{size:.15,block:6,far:9},wood:{size:.2,block:2,far:13}}),COLOUR={glass:[.75,.95,1.1],metal:[.62,.58,.5],sand:[.72,.62,.46],wood:[.5,.34,.22],water:[.5,.72,.85]}
const TURN=SEATS.map((_,i)=>{const a=chance(i)*6.28,b=chance(i+50)*3.1,s=sin(b/2);return [s*cos(a),s*sin(a),s*chance(i+90),cos(b/2)]}).map(q=>{const l=hypot(...q);return q.map(v=>v/l)})
const DRIPS=26,BITS=14 // drops a second from somebody who is soaked, and pieces at most in one picture when something comes off
export function makeCaked(){
  const was=[],owed=[]
  return {
    // One body, once a picture. x: where it is. bones: person.mjs. size: how much larger than life this picture draws it.
    draw(pen,f,{x,bones,dt=0,time=0,size=1,calm=false,few=1,out=null}){
      if(!f?.on||!bones||!x?.every(Number.isFinite))return
      const spot=i=>{const q=SEATS[i],b=q.slot*BONE,t=[bones[b+4],bones[b+5],bones[b+6],bones[b+7]];return {at:add(add(x,[bones[b],bones[b+1],bones[b+2]],size),spin(t,q.o),size),t}},old=was[f.i]??{},v=f.v??[0,0,0]
      for(const k of KINDS){
        const s=share(f,k);if(!Number.isFinite(s))continue
        const L=LOOK[k],n=L?round(min(1,s*1.15)*SEATS.length*.8*few):0
        for(let j=0;j<n;j++){
          const i=(j+L.far)%SEATS.length,p=spot(i),q=qmul(p.t,TURN[i]),z=L.size*(.6+.7*chance(i+L.far*3))*size;pen.cube(...p.at,z,...q,f.coat?.[k]||L.block,0,i*9,3)
          if(k==='glass'&&j%3===0){const g=calm?.4:.35+.25*sin(time*1.7+i*2.1);pen.glow(add(p.at,[0,z*.5,0]),add(p.at,[0,z*.9,0]),.05*size,4,...COLOUR.glass.map(c=>c*g))}
        }
        // What the law took off since the last picture.
        const lost=(old[k]??0)-s;if(out&&dt>0&&lost>.004){const m=min(BITS,max(chance(time*9+f.i)<lost*30?1:0,round(lost*26*few)))
          for(let j=0;j<m;j++){const p=spot(floor(chance(time*61+j*3.3)*SEATS.length)).at,a=[chance(time+j)-.5,chance(time*2+j)-.3,chance(time*3+j)-.5],go=add(v.map(c=>c*.55),a,9)
            if(k==='sand')out.puff(p,go.map(c=>c*.8),.35*size,1.6,.7,[.5,.43,.32],.35);else out.spark(p,go,.5+.3*chance(j+time),.045*size,COLOUR[k].map(c=>c*.9),.9,14)}}
        old[k]=s
      }
      const wet=share(f,'water');if(out&&dt>0&&wet>.05){owed[f.i]=(owed[f.i]??0)+DRIPS*wet*few*min(.1,dt);while(owed[f.i]>=1){owed[f.i]--;const n=time*37+owed[f.i]*11;out.spark(spot(floor(chance(n)*SEATS.length)).at,add(v.map(c=>c*.7),[chance(n+1)-.5,-.6,chance(n+2)-.5],3),.7,.04*size,COLOUR.water.map(c=>c*.55),.5,16)}}
      was[f.i]=old
    },
    clear(){was.length=owed.length=0},
  }
}
// The three moments that are news (covers.mjs says them): somebody is covered, shards cut a hand, metal rings. Small on purpose: the blow beside them is the loud one.
export function stuck(e,{out,body=()=>null,r=Math.random}){
  const at=(e.to>=0&&body(e.to))||e.at,k=min(1,max(0,Number(e.k)||0)),any=n=>[(r()-.5)*n,(r()-.3)*n,(r()-.5)*n];if(!at?.every?.(Number.isFinite))return null
  if(e.type==='covered'){const c=COLOUR[e.kind];if(!c)return null;for(let i=0;i<5;i++)out.puff(at,any(9),1.1,2.6,.6,c.map(v=>v*.6),.25);if(e.kind==='glass'||e.kind==='water')for(let i=0;i<10;i++)out.spark(at,any(24),.4,.045,c,.9,12);return {kick:0,shake:.06}}
  if(e.type==='shards'){for(let i=0;i<14;i++)out.spark(at,any(30),.35,.04,COLOUR.glass.map(v=>v*1.3),.8,14);return {kick:0,shake:.12*k}}
  if(e.type==='ring'){for(let i=0;i<12;i++){const a=i/12*6.283;out.spark(at,[cos(a)*30,(r()-.5)*4,sin(a)*30],.3,.05,[1.5,1.1,.6],.5,0)}return {kick:0,shake:.15*k}}
  return null
}
