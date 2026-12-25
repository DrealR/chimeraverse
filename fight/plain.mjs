// What the picture says in words while they fight. Only what somebody playing can see or use, in words anybody has.
// Rule: no counters, no grades and no names of parts. When nothing has happened yet, it says nothing.
const at=(list,n)=>list[Number.isInteger(n)?Math.max(0,Math.min(list.length-1,n)):0]
const GROUND=['','The ground is cracked','The land is split','The planet is broken'],SMALL=['','Ground cracked','Land split','Planet broken']
const LIGHT=['','Your light flickers','Your light is coming loose','Your light is scattered'],THEIRS=['','flickers','is coming loose','is scattered']
const STEPS=['','The blades are out','They take to the sky','Nothing held back'],CRASH=['','Into the wall','Straight through a building','Building after building']
const BREAKS=['','The ground cracks','The land splits','The planet breaks']
// The small line under the score. form: how loose the light of the one you are is, 0 to 3. ground: how broken the world is, 0 to 3.
export const pill=({form=0,ground=0,small=false}={})=>small?at(LIGHT,form)||at(SMALL,ground):[at(LIGHT,form),at(GROUND,ground)].filter(Boolean).join(' · ')
export const crashed=grade=>at(CRASH,grade)
export const loosened=(who,form)=>at(THEIRS,form)?`${who}’s light ${at(THEIRS,form)}`:''
export const caught=(by,other)=>`${by} caught ${other} holding back`
export const slammed=water=>water?'Slammed into the water':'Slammed into the ground'
export const climbs=tier=>at(STEPS,tier)
export const breaks=ground=>at(BREAKS,ground)
export const arrived=(world,ground)=>at(BREAKS,ground)?`${world}. ${at(BREAKS,ground)}`:world
