// What the JavaScript and the shader share.
const {sqrt,cos,sin,PI}=Math
// --- three sizes of picture. A pixel has a purse of reads and can never overdraw it.
// most: reads in the purse. first, more: lines to the sun, and how many more when the first ones disagree.
// faces: how many sides of a block a rounded surface may borrow light from. dull: a reflection fainter than this is not looked up.
export const STEPS=Object.freeze({phone:Object.freeze({most:16,first:2,more:2,faces:1,dull:.09}),beside:Object.freeze({most:28,first:4,more:3,faces:2,dull:.05}),wide:Object.freeze({most:40,first:4,more:8,faces:3,dull:.03})})
// Places on the sun's face, best first: two across, two across the other way, then the middle filled in.
export const PLACES=Object.freeze(Array.from({length:12},(_,k)=>{const r=k<4?.87:sqrt((k-3.5)/8)*.95,a=k<4?[0,PI,PI/2,PI*1.5][k]:k*2.39996323;return Object.freeze([r*cos(a),r*sin(a)])}))
