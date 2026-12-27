// What it costs to go from one place to another at once, and how long everybody sees you on the way. The same for everybody.
const {min,max}=Math
// least: m under which it is only a step. most, first: s. speed: m/s, a delay is a distance. stays: s your outline stays behind. base, metre, cap: J.
export const CROSS=Object.freeze({least:3,most:.34,first:.16,speed:1200,stays:.42,base:1e6,metre:2e4,cap:4e6})
export const lasts=d=>min(CROSS.most,CROSS.first+d/CROSS.speed)
export const price=d=>min(CROSS.cap,CROSS.base+CROSS.metre*max(0,d))
