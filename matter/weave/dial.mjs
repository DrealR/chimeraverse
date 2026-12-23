// The dial. 0 is today's blocks. Each whole step turns one more thing real.
export const rungs=Object.freeze(['Block','Joined','Built','Matter','Light','Life','Break','Seamless'].map((name,k)=>Object.freeze({name,k})))
export const TOP=rungs.length-1
const {max,min}=Math
// How far each step is turned up when the dial stands at x. w[0] is 1 while only the first picture is drawn. light: how much of the costly bounced light is wanted, 0 to 1.
export function weights(x,{light=1}={}){if(typeof x!=='number'||!(x>=0&&x<=TOP))throw new RangeError('dial');if(typeof light!=='number'||!(light>=0&&light<=1))throw new RangeError('light');const w=rungs.map((_,k)=>k?max(0,min(1,x-(k-1))):0);w[0]=x===0?1:0;w[4]*=light;return w}
export const nameAt=x=>rungs[Math.round(max(0,min(TOP,x)))].name
