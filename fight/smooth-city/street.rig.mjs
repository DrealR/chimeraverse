// The real join with a small stand-in for the second thread. No time or drawing in the fight changes.
import {fakeGL} from '../fakepage.mjs'
import {look} from '../view.mjs'
import '../town.mjs'
import {worlds} from '../voyage.mjs'
import {makeJoin} from '../../city/join/join.mjs'

export const corner=(k=40,points=3)=>({k,data:new Uint8Array(points*32),index:Uint16Array.from({length:points},(_,i)=>i)})
export function street({grid,world=0,auto=true,tick=()=>0,watch=()=>{},walls=[corner()],layers=[],parts=[],...options}={}){
  const {gl}=fakeGL(),sent=[]
  const card=new Proxy(gl,{get(t,k){const v=t[k];return typeof v!=='function'?v:(...a)=>{watch(k,a);return v(...a)}}})
  const g=grid??{X:144,Y:80,Z:144,cells:new Uint8Array(144*144*80)}
  const worker={dead:false,terminate(){this.dead=true},postMessage(m){
    if(auto&&m.do==='city')answer({key:m.key,walls,layers,cuts:[],done:true,n:0})
    else if(auto&&m.do==='far')answer({key:m.key,far:{parts,turning:[],globe:[144,144,1e4]}})
    else sent.push(m)
  }}
  const answer=data=>worker.onmessage({data})
  const join=makeJoin(card,{look,spawn:()=>worker,now:tick,...options})
  const eye=[0,30,90],off=eye.map(n=>-n)
  const frame={grid:g,world,eye,off,from:off,VP:[1,0,0,0,0,1,0,0,0,0,-1,-1,0,0,-.7,0],
    a:1,b:1,bag:{uT:0,uLamp:new Float32Array(32),uLampC:new Float32Array(24),uSee:new Float32Array(8),uSeeC:new Float32Array(6)},
    mat:{},tint:new Array(12).fill(1),apart:false,day(){}}
  function picture(){
    join.begin()
    const far=join.far(worlds[world].key,[0,0,0],()=>0)
    const main=join.prepare(frame)&&join.draw('main',frame)
    if(main)join.moving(frame)
    return {main,far}
  }
  return {g,gl,join,frame,picture,answer,sent,worker,open:()=>join.ready(g,world,500)}
}
