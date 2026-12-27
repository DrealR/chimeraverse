// A Chimera called by name: "/oro beam", "@chai guard me". They do that one thing the way they would do it themselves, and then
// they are their own again.
//
// Law: an order is only hands. It is paid for with the light of whoever does it, and nothing they could not do gets done.
// Rule: who has a person at the controls takes no orders. Three at most wait in a row, and one that cannot begin in four seconds is dropped.
import {call} from './call.mjs'
const {atan2,sin,cos,PI}=Math
export const MOST=3,WAITS=4 // orders in a row, and s one may wait for its moment
// Can it begin? Not out of a fall, and not in the middle of another cut.
export const ready=(a,f)=>!(!a.sent&&(a.stroke||a.power)&&(f.down>0||a.stroke&&(f.act||f.wait>0||f.step)))
// One picture's worth of an order, put into the hands `out`. yaw: what "forward" means. free: nobody is steering by hand.
export function obey(a,out,{yaw=PI/2,free=true,time=0}={}){
  a.until??=time+a.seconds
  if(a.move&&free){out.move=[sin(yaw)*a.move[2]+cos(yaw)*a.move[0],a.move[1],-cos(yaw)*a.move[2]+sin(yaw)*a.move[0]];out.boost=!!a.boost}
  if(a.guard)out.guard=true;if(a.gather&&free)out.gather=true;if(a.bear)out.bear=true;if(a.act)out.act=a.act;if(Number.isInteger(a.mate))out.mate=a.mate;if(a.lean!==undefined)out.lean=a.lean;if(a.tilt)out.tilt=a.tilt
  if(!a.sent){if(a.say)out.say??=a.say;if(a.stroke)out.stroke??=a.stroke;if(a.power)out.power??=a.power;a.sent=true}
  return time<a.until
}
// What is asked for you, and not for them: come here, guard me, mend me. Only a friend is asked these.
export const BESIDE=7,STAYS=3.2 // m from you, and s they stay
export function forMe(say,act,me){
  const t=` ${String(say??'').toLowerCase().replace(/[^\p{L}]+/gu,' ')} `;if(/ (come|over|get) (here|to me|over here|back) | (follow|join|stay with|stay by) me /.test(t))return {by:me,seconds:STAYS}
  if(/ (guard|protect|cover|help|save|shield|defend) me /.test(t))return {by:me,guard:true,seconds:STAYS};if(['mend','give','tag','join'].includes(act?.act)&&/ me /.test(t))return {...act,mate:me};return null
}
const still=()=>({move:[0,0,0],boost:false,guard:false,gather:false,bear:false,stroke:null,power:null,act:null})
export function makeOrders(){
  let lists=new Map
  const put=(i,list)=>{lists=new Map(lists);list.length?lists.set(i,list):lists.delete(i)}
  return {
    give(i,act){if(!Number.isInteger(i)||i<0||!act||typeof act!=='object')return false;put(i,[...lists.get(i)??[],{...act,seconds:Number.isFinite(act.seconds)?act.seconds:.2}].slice(-MOST));return true},
    busy:i=>lists.has(i),clear(i){i===undefined?lists=new Map:put(i,[])},
    // The hands of everybody, with those filled in who were told to do something. held(i): a person has them.
    step(u,s,{time=0,held=()=>false}={}){
      if(!lists.size)return u
      return u.map((w,i)=>{const list=lists.get(i),f=s.f[i];if(!list)return w;if(w||held(i)||!f||f.out){put(i,[]);return w}
        const a=list[0];a.asked??=time;if(!ready(a,f)){if(time-a.asked>WAITS)put(i,list.slice(1));return w}
        if(a.by!==undefined){const q=s.f[a.by];a.until??=time+a.seconds;if(!q||q.out||q===f||time>=a.until){put(i,list.slice(1));return w}
          const d=q.x.map((v,k)=>v-f.x[k]),l=Math.hypot(...d),out=still(),far=l>BESIDE;if(far){out.move=d.map(v=>v/l);out.boost=l>30}out.guard=!!a.guard&&!far;return out}
        const o=s.f[f.target]??s.f.find(q=>q.side!==f.side&&!q.out)??f,out=still(),yaw=o===f?PI/2:atan2(o.x[0]-f.x[0],-(o.x[2]-f.x[2]));if(!obey(a,out,{yaw,time}))put(i,list.slice(1));return out})
    },
  }
}
// Who is meant, and what is said to them. The one you are is meant when nobody is named.
export function called(text,who,me=0){const {who:name,say}=call(text,who),i=name===null?me:who.indexOf(name);return {i,say:name===null?text:say,named:name!==null}}
