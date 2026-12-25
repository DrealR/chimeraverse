// Down: two bodies in one hold and one long fall. Numbers only: no page, no clock, no dice.
// Law: the air in front of something fast is squeezed, and squeezed air is hot. The power that takes goes with the cube of the speed.
//      In real air that shines at kilometres a second. Here it shines from HOT on, because this is a game (chosen, not nature).
// Rule: a hand tires from the one who struggles and not from the wind. Somebody who hangs still, or is out, can be carried the whole way down. In the wind even a struggle finds little to push against, so it counts for less.
// Rule: when a hand slips, whoever was held takes over if their own hand is closed at that moment. Then they turn, and the other one lands first.
export const HOT=55,SHINES=150,FAST=30,CLOSE=.35,CARRIED=.1,PULLED=.5
const {min,max,exp,sqrt}=Math,fine=v=>Number.isFinite(v)?v:0
export function glow(v,calm=false){v=fine(v);return v<=HOT?0:(1-exp(-(Math.pow(((v-HOT)/(SHINES-HOT)*.9+.1),3))+.001))*(calm?.35:1)}
// The cap of hot air: how wide, how far ahead of the first body, how long the light trails behind.
export function capOf(v,mass){v=max(1,fine(v));const wide=1.15*Math.pow((max(1,fine(mass))/400),(1/3))+.25;return {wide,ahead:.9+1.1*exp(-v/160),long:min(16,3+v*.035)}}
export const wearies=({fell,struggles})=>fell>FAST?struggles?PULLED:CARRIED:1
export const turns=({since,fell,out})=>!out&&since>=0&&since<=CLOSE&&fell>FAST
// For the controller, all the way down: strong is the heavy side, weak the light one.
export function roarOf(v){const g=glow(v);return g>0?{strong:min(.6,.12+.45*g),weak:min(.6,.10+.5*sqrt(g))}:null}
