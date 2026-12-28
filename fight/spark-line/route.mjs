// A stop reflects a real project in the Two Wells. Ghosts show the idea.
// Solid pieces reflect the current group. They go with the builders.
export const stops=Object.freeze([
 {key:'bridge',name:'Footbridge',task:'Lay a plank',unit:'plank',goal:'Join the two banks so builders can cross the canal.'},
 {key:'cistern',name:'Water garden',task:'Fit a tank',unit:'tank',goal:'Catch the rain and grow a garden above the city.'},
 {key:'beacon',name:'Night signals',task:'Light a lamp',unit:'lamp',goal:'Guide the next train home through the evening fog.'}
].map(Object.freeze))
export const SPACING=17
export const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
export const pieces=value=>Number.isSafeInteger(value)?clamp(value,0,6):0
export const ease=v=>v*v*v*(10+v*(6*v-15))
export const fresh=()=>({bridge:0,cistern:0,beacon:0})
export function readWorks(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return null
 const totals=fresh()
 for(const {key} of stops){
  if(!Number.isInteger(value[key])||value[key]<0||value[key]>24)return null
  totals[key]=pieces(value[key])
 }
 return totals
}
export function railway(){
 let from=-1,to=-1,age=1,seconds=1
 const place=()=>from+(to-from)*ease(age/seconds)
 return {
   get index(){return to+1},
   get x(){return SPACING*place()},
   get rolling(){return age<seconds},
   go(index,still=false){
     if(!Number.isInteger(index)||!stops[index])return false
     from=place();to=index-1
     seconds=.88+.55*Math.abs(from-to)
     age=still||from===to?seconds:0
     return true
   },
   tick(dt,still=false){
     age=still?seconds:Math.min(seconds,age+clamp(Number.isFinite(dt)?dt:0,0,.1))
   }
 }
}
