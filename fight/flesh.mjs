import {NAMES as KIN_NAMES} from './flesh/kin.mjs'
import {coats as coatsOf} from './city.mjs'
// Aster and Oro as people. Same joints, same reach, same weight as the puppet they replace (makePuppet in figure.mjs).
import {makePose} from './pose.mjs'
import {MASS,FULL} from './arena.mjs'
import {SHELL_MASS,calm} from './figure.mjs'
import {wears} from './city.mjs'
import {space} from './flesh/body.mjs'
import {makeRig} from './flesh/rig.mjs'
import {MATS} from './flesh/body.mjs'
import {body,boots,head,shells,hem,joints} from './flesh/sculpt.mjs'
import {PAINT} from './flesh/look.mjs'
import {level,cost,makeFlesh} from './flesh/draw.mjs'
export {PAINT,level,cost,makeFlesh}
const kinds=['aster','oro',...KIN_NAMES],chipsOf=k=>{const c=coatsOf[k];return c?[c.main,c.trim,c.light,c.deep]:wears[0]},kindAt=(i,kind)=>kinds.includes(kind)?kind:kinds[i===1?1:0]
// Law: what the fight says a fighter weighs is shared out by size and by how heavy each stuff is. The sum never moves.
const HEAVY={flesh:1050,cloth:1400*.002,hair:1300} // kg/m3, and a square metre of 2 mm cloth
export function weigh(kind){const s=space(kindAt(0,kind)),raw={flesh:s.body*HEAVY.flesh,cloth:s.sheet*HEAVY.cloth,hair:s.hair*HEAVY.hair},sum=raw.flesh+raw.cloth+raw.hair,left=MASS-SHELL_MASS;return {parts:{armour:SHELL_MASS,flesh:raw.flesh/sum*left,cloth:raw.cloth/sum*left,hair:raw.hair/sum*left},space:s,density:left/s.body}}
// The same calls as today's puppet. What a view can draw it with is handed to `view.flesh`; a view without one only gets the numbers.
// The third word is a name, or the look a cast gives (`{paint}`). `paint` is four look ids, for the chips that fly off. `bare` is one who is inside another's body.
// Rule: the numbers belong to whoever paints, and there is one table of them, in city.mjs.
export function makePuppet(i,full,kind){
  const who=kindAt(i,kind),paint=Array.isArray(kind?.paint)?kind.paint:wears[kinds.indexOf(who)]??chipsOf(who),pose=makePose(who),rig=makeRig(who,i+1),hand=[0,0,0],tip=[0,0,0],g={},ring=calm(0)
  const puppet={hand,tip,palm:[0,0,0]/* the open hand, from the middle of the body */,paint,pose,rig,bones:rig.bones,health:rig.health,kind:who,index:i,at:[0,0,0],glow:0,alarm:0,charge:0,bare:false,get steel(){return rig.steel}, // how much of the saber is out, 0 to 1
    
    // The ring at his back shows the share of a full charge he holds, a moment late, and never flashes.
    fill(f,dt){puppet.charge=ring(Math.max(0,Math.min(1,(f.charge||0)/FULL)),1-Math.exp(-dt*12),dt)},
    draw(view,f,x,{dt=0,time=0,glowing=0,alarm=0,foe=null,far=0,reach=null,floor=null,pieces=null,tended=0,bare=false,stow=reach||tended?1:0}={}){
    Object.assign(g,f);g.x=x;pose.step(g,{dt,foe,glowing,reach,tended});for(let k=0;k<3;k++){hand[k]=x[k]+pose.hand[k];tip[k]=x[k]+pose.tip[k];puppet.at[k]=x[k]}
    rig.step(pose,g,{dt,time,foe,floor,full,stow,pieces:Array.isArray(pieces)?pieces.map(p=>p.of===f?{...p,of:g}:p):null});puppet.fill(f,dt);puppet.glow=glowing;puppet.alarm=alarm;puppet.far=far;puppet.bare=bare===true;view?.flesh?.put?.(puppet);return pose.q}}
  return puppet
}
const has=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k),real=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
// Law: what light meets at a point of a person. Wear takes the coat off the plates first, then the colour; nothing else wears.
export function matter(kind,part,point,wear=0){if(!has(PAINT,kind)||!has(PAINT[kind],part))throw new TypeError('no such stuff');if(!real(point))throw new TypeError('a point is three numbers');const [r,g,b,rough,metal,clear,bump]=PAINT[kind][part],w=part==='plate'?Math.max(0,Math.min(1,+wear||0)):0,mix=(a,c)=>a+(c-a)*w*.6;return {color:[mix(r,.40),mix(g,.39),mix(b,.38)],rough:mix(rough,.46),metal:mix(metal,1),clear:clear*(1-w),bump}}
// Law: a person is ordinary matter, never a surface that hides more depth. The answer is always 0.
export const depth=part=>{if(!MATS.includes(part))throw new TypeError('no such stuff');return 0}
// Law: how far a point is from the nearest skin, cloth, boot or plate of a fighter at rest, and which it is. Metres; below zero is inside. Finer levels add nothing here: the detail beyond this is paint and bump.
export function form(cell,point,lod=0){
  const kind=cell?.id;if(!has(PAINT,kind))throw new TypeError('aster or oro');if(!real(point)||!Number.isFinite(lod))throw new TypeError('a point is three numbers');const [x,y,z]=point,J=joints(kind),[hx,hy,hz]=J.head,b=body(kind)(x,y,z);let d=b,part=hem(kind)(x,y,z)>0?'body':'skin'
  const take=(v,p)=>{if(v<d){d=v;part=p}};if(y>hy-.35)take(head(kind)(x-hx,y-hy,z-hz),'skin');take(boots(kind)(x,y,z),'boot')
  for(const [name,s] of Object.entries(shells(kind))){if(name.endsWith('A'))continue;const X=name.endsWith('B')?Math.abs(x):x,[a,e,f,A,E,F]=s.box,far=Math.hypot(Math.max(a-X,0,X-A),Math.max(e-y,0,y-E),Math.max(f-z,0,z-F));if(far>.05)continue;take(s.d(X,y,z),name==='heart'?'light':name==='head'?'gold':'plate')}
  return {d,part,id:kind}}
