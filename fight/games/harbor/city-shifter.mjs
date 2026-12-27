// Chassis is independent of pilot and team. The instructions below request
// motion from the same contact, energy, wind and obstacle solver as a Strider.
import {V,sub,flat,clip,size,unit,mul,move,clamp,ease,dot} from './rise-vector.mjs'
const {abs,min,max}=Math
export const modes=Object.freeze({
 Walker:{top:11.6,hover:9.2,turn:140,beam:true},Car:{top:48,turn:56,beam:false},Jet:{top:92,turn:39,beam:true}
})
export function fitShifter(a,key,tick){
 if(a.morph)return
 a.morph={key,form:'Walker',prior:'Walker',since:tick,until:tick,at:tick,max:0,miles:0,steps:0,
    car:0,wing:0,folds:0,blocked:0,nextBeam:tick}
 a.mass*=1.31
 a.mind.grounded=false
 a.fullPowers=true
}
export function aimForm(gap,high,rolling,charge,form){
 if(charge<.13||gap<13)return 'Walker'
 if(gap>=(form==='Jet'?43:61)||high>9&&gap>23)return 'Jet'
 if(gap>=(form==='Car'?17:25)&&rolling&&high<6)return 'Car'
 return 'Walker'
}
export function shiftControl(m,a,c){
 const r=a.morph
 if(!r||!a.alive)return
 const {tick,hz}=m,dt=1/hz
 const mark=a.route||a.mind.seen?.p,d=mark&&sub(mark,a.p),gap=d?size(d):0
 const k=a.support!==-2||a.p.y<3.25,speed=size(a.v)
 const free=a.held<0&&a.hold<0&&a.stun<=m.t&&!a.move&&!a.veil
 const next=free?aimForm(gap,d?Math.abs(d.y):0,k,a.charge,r.form):'Walker'
 if(free&&next!==r.form&&tick>=r.until&&(tick-r.since>=hz*.92||gap<9||a.drained)){
    r.prior=r.form;r.form=next;r.since=tick;r.until=tick+Math.ceil(hz*.46);r.folds++
 }
 const kf=ease((tick-r.since)/Math.max(1,r.until-r.since))
 const part=name=>(r.form===name?kf:0)+(r.prior===name?1-kf:0)
 r.car=part('Car');r.wing=part('Jet')
 r.max=max(r.max,speed);r.miles+=size(flat(a.v))*dt
 const spec=modes[r.form],fold=tick<r.until,jet=r.form==='Jet',car=r.form==='Car'
 r.hover=false
 if(!free)return
 // A fold costs time. The car has no beam, and an airborne pass may
 // release only along the current line of travel, then has to cool down.
 const aim=c.look||a.look
 if(c.action==='beam'&&(fold||!spec.beam||jet&&(tick<r.nextBeam||dot(aim,unit(a.v))<.91))){
    delete c.action;r.blocked++
 }
 if((car||jet||fold)&&c.action&&!['veil','beam','escape'].includes(c.action))delete c.action
 if(jet&&!fold&&!c.action&&!a.route&&a.mind.seen&&gap>32&&gap<84&&
    tick>=r.nextBeam&&a.charge>.66&&m.t>=a.fireAt&&dot(aim,unit(a.v))>.94)c.action='beam'
 if(jet&&c.action==='beam')r.nextBeam=tick+Math.ceil(hz*3.9)
 let desired=c.velocity||V()
 const top=11.6+36.4*r.car+80.4*r.wing
 if(d&&(jet||car)&&gap>16){
    const lead=jet?d:flat(d)
    const stop=Math.sqrt(max(0,2*(gap-8)*spec.turn))
    desired=mul(unit(lead),min(top,stop))
    c.fly=jet;c.stride=true
 }else desired=clip(desired,top)
 if(car){desired=flat(desired);c.fly=false}
 // A heavy upright suit can brake in mid-air, rise to a nearby balcony
 // or keep level with a floating rival. This spends its usual flight
 // reserve. It still has to unfold the wings to make a fast crossing.
 if(!jet&&!car&&!fold&&a.charge>.17&&!a.drained&&c.action!=='veil'){
    const dy=d?.y??0,air=a.support===-2
    const lift=dy>1.35&&gap<28
    if(lift||air&&(dy> -5||c.fly||!d)){
       const y=lift?min(6.5,dy*2.2):d?clamp((dy+.2)*1.74,-5,5):0
       desired=clip(V(desired.x,y,desired.z),spec.hover)
       c.fly=true;c.cruise=true;c.stride=false;c.coast=false;r.hover=true
    }
 }
 if(c.action==='veil'&&jet)desired=clip(c.velocity||desired,118)
 // Limit the change of heading, leaving collision impulse, acceleration,
 // gravity, turning friction, reserve draw and the hard speed cap to propel.
 const base=car?flat(a.v):a.v
 if(plateau(base,desired)){
    const dir=unit(base),axial=mul(dir,dot(desired,dir))
    desired=move(axial,clip(sub(desired,axial),spec.turn*dt),1)
 }
 c.velocity=desired
}
function plateau(base,desired){return size(base)>8&&size(desired)>6&&dot(base,desired)>0}

