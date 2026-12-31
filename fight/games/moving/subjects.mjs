import {sea_behind} from './water-rule/laws.mjs'
// During the opening few seconds the city can be waiting for its air
// textures. Underwater, keep the sky behind the live mesh even then.
// Depth tests for buildings, weapons, bodies and the ground stay on.
export function seaDepth(near,offset,airy,field,inside,show,apart){
 const mode=(airy?1:0)|(field&&inside&&show&&!apart?2:0)
 return sea_behind(+(offset>0),mode)?0:near
}
// The Games Keeper. Each return monitor meters the pilots it actually
// follows. Their coordinates belong to the interpolated city frame, not
// the planet origin or a point above the head used for the wall window.
const isPoint=p=>p?.length===3&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Number.isFinite(p[2])
export function subjects(camera,source,a,b){
 if(!camera||camera.sky||source.inSpace||!isPoint(a))return null
 const other=camera.together&&isPoint(b)&&b!==a?b:null
 const folk=other?[a,other]:[a]
 // matterWay takes at most twelve rays. Keep live bystanders in range
 // but reserve the front of the queue for this shot, even in a crowd.
 const previous=source.clearFolk
 if(!Array.isArray(previous))return {folk}
 const clearFolk=other?[null,null]:[null]
 let lead=1,challenger=1
 for(const p of previous){
    if(!p)continue
    if(p.x===a){lead=p.size??1;continue}
    if(other&&p.x===other){challenger=p.size??1;continue}
    clearFolk.push(p.pri===0?{...p,pri:1}:p)
 }
 if(other)clearFolk[1]={x:other,size:challenger,pri:0}
 clearFolk[0]={x:a,size:lead,pri:0}
 return {folk,clearFolk}
}
