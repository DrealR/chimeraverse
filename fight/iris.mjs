// What a lens does when something very bright goes off close to it: it closes a little, so the place stays a place and is not one flat sheet of colour.
// Rule: this is about the picture, never about the fight. No light is moved, and what is far from the lens is as bright as ever.
// Reading: with everything at once bright, nothing is. Up to KNEE every lamp shines as it is; past that the rest is squeezed into ROOM more, so a brighter blow is still the brighter one.
const {hypot,exp,min,max}=Math
export const KNEE=6,ROOM=4,FULL=.8 // light at the lens (power over distance squared, times the colour), twice. How much of the picture's half height a flash may cover at its full light
// All the light that falls on the place where the lens stands.
export function falling(lamps,eye){const sum=[0,0,0];for(const l of lamps){const k=l.power/(4+l.at.reduce((n,v,i)=>n+Math.pow((v-eye[i]),2),0));if(k>0&&Number.isFinite(k))l.color.forEach((c,i)=>{sum[i]+=max(0,c)*k})}return max(...sum)}
export function iris(lamps,eye){const e=falling(lamps,eye);if(!(e>KNEE))return lamps;const k=(KNEE+ROOM*(1-exp(-(e-KNEE)/ROOM)))/e;return lamps.map(l=>({...l,power:l.power*k}))}
// A soft light in the air, so wide and so far away: it has one amount of light, and the more of the glass it covers the thinner it lies.
export function spread(wide,far,ty){const c=wide/(max(.5,far)*max(.05,ty));return c>FULL?min(1,Math.pow((FULL/c),2)):1}
