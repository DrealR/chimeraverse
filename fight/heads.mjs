// Puts a head (heads/head.mjs) on a body of the arena.
//   arena({climb,minds:[head('mei',{seed:7}),head('oro',{seed:8})],…})       nobody at the controls, and both of them mean it
// Rule: a head sees the other body as it was a fifth of a second ago, like a person does, and asks for things by the names of the buttons. `whole` tells climb.mjs
// that this one walks, jumps and flies for itself, so it is not led by the hand. Its memory is kept with the fight (kept.mjs): five seconds back is five seconds back for the head as well.
// Mass: none.
import {mind,think} from './heads/head.mjs'
import {keep as keep_} from './kept.mjs'
import {can} from './climb.mjs'
import {mild} from './ease.mjs'
import * as rival from './keen.mjs'
import {CELL,X,Z} from './city.mjs'
// How far it is open in this direction, and whether that is water: what somebody sees who looks where they are going. Eight looks, two metres apart.
const {floor}=Math
function way(grid,x,fly){const low=floor((x[1]-1.2)/CELL);return (dx,dz)=>{let wet=false;for(let k=1;k<=8;k++){const a=floor((x[0]+dx*k*2)/CELL+X/2),c=floor((x[2]+dz*k*2)/CELL+Z/2);if(a<0||c<0||a>=X||c>=Z)return {far:k*2,wet:true};if(grid.get(a,low+1,c)&&(fly||grid.get(a,low+2,c)))return {far:(k-1)*2,wet};if(k<4&&!fly){let dry=false;for(let h=low+1;h>=0&&h>=low-3;h--)if(grid.get(a,h,c)){dry=true;break}if(!dry)wet=true}}return {far:16,wet}}}
const still=Object.freeze({move:[0,0,0]}),RING=30,DT=1/120
const heavy=f=>f.fist?.move?/launch|kick|slam|send|spike/.test(f.fist.move):!!f.act&&(f.act.tip??0)>200
const look=(s,f)=>Object.freeze({x:Object.freeze([...f.x]),v:Object.freeze([...f.v]),act:!!f.act,heavy:heavy(f),move:f.fist?.move??null,guard:f.guard>=0,dodge:!!f.fist?.dodge,fly:s.climb?s.climb.mode[f.i]==='air':false,up:s.climb?s.climb.mode[f.i]==='air'||f.v[1]>5:false,down:f.down,power:!!f.draw,grab:!!f.hold,lofted:!!f.fist?.lofted,reel:f.fist?.reel>0&&f.fist.reelBy>=0,face:Object.freeze([...f.face]),light:f.charge/4e7})
export function head(kind,{seed=1,name=kind,fast=false}={}){
  let m=mind(kind,seed,{fast}),ring=[],was={combo:0,theirs:0,gave:0,took:0,tick:-1}
  function thinks(s,i){
    const f=s.f[i],o=s.f[1-i]??s.f.find(q=>q.side!==f.side);if(!f||!o||o.out)return still
    if(was.tick>s.tick||s.tick-was.tick>240){ring=[];was={...was,combo:f.combo,theirs:o.combo}}
    ring.push(look(s,o));if(ring.length>RING)ring.shift()
    const back=Math.round(m.way.eye*120),old=ring[Math.max(0,ring.length-1-back)],gave=Math.max(0,f.combo-was.combo),took=Math.max(0,o.combo-was.theirs),k=rival.fade(DT)
    was={combo:f.combo,theirs:o.combo,gave:was.gave*k+gave,took:was.took*k+took,tick:s.tick}
    const n=s.climb?.atoms[i]??12,own=s.own?.[i],q=f.fist,gentle=mild(s,i)
    const flies=s.climb?s.climb.mode[i]==='air':true,does=think(m,{t:s.time,dt:DT,keen:rival.keen(was.gave,was.took,gentle),mild:gentle,gave,took,chained:o.combo,blocked:!!q&&s.time-q.blockAt<.12,now:look(s,o),old,way:s.grid?way(s.grid,f.x,flies):null,armed:s.climb?.blade[i]===true&&!(f.arms?.holds[0]<0),lost:s.climb?.blade[i]===true&&f.arms?.holds[0]<0&&!f.arms.lost[0],
      me:{x:f.x,v:f.v,fly:flies,wet:s.climb?.mode[i]==='water',on:s.climb?s.climb.mode[i]==='ground':false,hit:!!q?.hit,met:q?.chainAt??-9,move:q?.move??(f.act?'cut':null),reel:q?.reel??0,clash:q?.reel>0&&q.reelFor===.16,down:f.down,caught:!!f.heldBy?.length,holds:!!f.hold,light:f.charge/4e7},
      can:w=>w==='own'?!!own&&own.stage===0&&f.charge>14e6:w==='grab'?!f.hold&&!s.climb?.blade[i]:w==='wings'?!!s.climb?.wings[i]:!s.climb||can(w,n)&&f.charge>14e6})
    if(fast&&does.guard&&f.guard<0&&f.wantGuard)does.guard=false // the arms did not come up when they were asked to: let go of the button, and press it again
    if(does.shows)s.events.push({type:does.shows,tick:s.tick,at:[...f.x],by:i,...(does.shows==='read'?{to:o.i}:null)}) // a feint, a laugh, a rest: the page can hear and film it, the law does nothing with it
    return does}
  thinks.blade=(s,i)=>!m.never.has('blade')&&(!m.never.has('draws')||!!s.climb?.blade[1-i]) // who carries one at all, and who only answers one
  thinks.whole=true;thinks.kind=m.kind;thinks.as=thinks.ready=()=>{};/* the page asks this of the first rival, who fights differently on every world: a head is the same person everywhere */Object.defineProperty(thinks,'mind',{get:()=>m})
  return keep_(thinks,()=>({set:[m,ring,was],held:[]}),v=>{[m,ring,was]=v})
}
