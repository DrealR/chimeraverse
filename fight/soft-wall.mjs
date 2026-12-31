// Bright walls of the town, painted softer. White windows, lit roofs and sunny stone rushing past a camera made the picture jump between dark and bright.
// Rule: what a wall shines above `from` (a middle grey is .18) rises by the power `by`. Below it nothing changes, and no wall gets brighter.
// Rule: only what the town is built of. People, sparks, beams and the sky never pass through here, so a white beam stays white.
// Rule: a camera is softer when its name is in EYES. 0 is the big picture of the game itself. Every other camera keeps its light as it was, to the last digit.
// Its own switch: `?soft=off` in the address, or ON below. Off, the picture is made with exactly the program it had before.
const ON=true
export const EYES=Object.freeze(['first-person'])
export const softFor=viewer=>EYES.includes(viewer)
export const SOFT=Object.freeze({from:.1,by:.58})
export const soft=(x,{from,by}=SOFT)=>x>from?from*Math.pow(x/from,by):x
export const asked=(search='')=>!new URLSearchParams(search).getAll('soft').includes('off')
const f=v=>v.toFixed(4)
// `bright` is how much light a wall gives, as the lens sees it. The line goes last, when all of the wall's light is together.
export const softLine=(on=true,{from,by}=SOFT)=>on?`\n if(uDaylightMore.w>.5&&uDistrictCell>3.&&vGlow.a<.05&&id<64){float shine_=dot(c,vec3(.2126,.7152,.0722))*uDaylightMore.z;if(shine_>${f(from)})c*=pow(shine_*${f(1/from)},${f(by-1)});}`:''
export const SOFT_WALL=softLine(ON&&asked(globalThis.location?.search))
