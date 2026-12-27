// Rain falls out of the clouds. Under them it rains, over them it does not.
// The clouds of every world hang in three sheets, at .50, .575 and .65 of the depth of its air (light.mjs draws them there).
export const CLOUDS=Object.freeze([.5,.65])
// How much of a storm reaches an eye h metres over a world whose air is `air` metres deep: 1 under the clouds, 0 over them.
export const rainAt=(h,air)=>{if(!(air>0))return 0;const k=Math.min(1,Math.max(0,(h/air-CLOUDS[0])/(CLOUDS[1]-CLOUDS[0])));return 1-k*k*(3-2*k)}
// The same for an eye written from the top of a round world.
export const rainOver=(eye,world)=>rainAt(Math.hypot(eye[0],eye[1]+world.R,eye[2])-world.R,world.air)
