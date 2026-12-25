// A quiet piece of sky with people standing in it: the same picture and the same bodies as the fight, with nobody fighting.
// Rule: a body is made only when somebody asks to see it. Until it has grown, its place stays empty.
import {makeView} from './view.mjs'
import {ready} from './ready.mjs'
import {arena,STEP} from './arena.mjs'
import {makeFlesh} from './flesh.mjs'
import {makePerson} from './person.mjs'
import {worlds} from './voyage.mjs'
const {sin,cos,min,max,hypot,exp,tan}=Math,add=(a,b)=>a.map((v,k)=>v+b[k]),unit=v=>{const l=hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
// `at` is how high over the first world the sky is taken, in metres from the middle of its town.
export async function makeStage(canvas,{phone=false,calm=false,turn,at=[260,560,-900],most=2}={}){
  const view=await ready(makeView(canvas,{phone,sliced:true}),turn);view.flesh=await ready(makeFlesh(view.gl,{tier:phone?'phone':'wide',sliced:true,kinds:[]}),turn)
  const base=add(worlds[0].top,at),law=arena({seed:3,city:'sky',fighters:Array.from({length:most},(_,i)=>({name:'p'+i,side:'s'+i}))}),s=law.s,people=new Map(),full={...s.f[0].armour,get:s.f[0].armour.get};let time=0,owed=0,cut=true
  // One of each kind and place is kept, so changing back and forth is free.
  const person=(slot,kind)=>{const k=slot+kind;if(!people.has(k)){const p=makePerson(slot,full,{kind,calm});for(let n=0;n<90;n++)p.follow(s,slot,null,null);people.set(k,p)}return people.get(k)}
  return {view,s,get time(){return time},person,cut(){cut=true},
    // who: [{kind,x,turn,act}] in metres from the middle of the picture. eye and look are too. Returns nothing.
    draw(dt,{who,eye,look=[0,0,0],fov=.6,lamps=[],see=[]}){
      time+=dt;owed=min(.1,owed+dt);while(owed>=STEP){owed-=STEP;who.forEach((w,i)=>{const f=s.f[i];f.x=[...w.x];f.v=[0,0,0];f.face=[sin(w.turn),0,cos(w.turn)];f.guard=w.guard?time:-1;person(i,w.kind).follow(s,i,null,null)});s.tick++;s.time+=STEP}
      view.begin();who.forEach((w,i)=>{const f=s.f[i];f.face=[sin(w.turn),0,cos(w.turn)];person(i,w.kind).draw(view,f,w.x,{dt,time})})
      const f=unit(look.map((v,k)=>v-eye[k])),r=unit(cross(f,[0,1,0])),world=add(base,eye);view.flesh.eye=eye
      view.draw({eye:world,f,r,roll:0,fov,time,city:-1,grid:null,base,lamps,see,cut,calm,blur:0,folk:who.map(w=>w.x)});cut=false}}
}
