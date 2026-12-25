// The music and the hits make room for the voice.
//
// The voice in the device does not run through the game's sound, so the game cannot push it up. It can only step back itself, and it does:
// the music a long way, the hits a little, because a hit is part of what is being told.
//
// Rule: down before the second word, back slowly, and between two sentences that follow each other it stays down. It never pumps.
// Rule: when nobody can be heard, nothing goes down: no voice on this device, the announcer off, or the slider at nothing.
// Mass: two gain nodes in fight/hear.mjs, one behind the music and one behind the hits.
const {max,min,round,pow,log10}=Math
export const DOWN=Object.freeze({music:-14,hits:-6}) // dB
export const STEPS=10,FULL=8     // the same slider as the music's: ten steps, and it starts at eight
const FAST=.04,SLOW=.35,HOLD=.25 // s, s, and s after the last word before anything comes back
export const db=g=>20*log10(max(1e-9,g)),gain=d=>pow(10,d/20)
export const step=v=>Number.isFinite(v)?max(0,min(STEPS,round(v))):FULL
// How loud the voice itself is. The device knows no more than full, so above eight the game steps back further instead.
export const loud=v=>{v=step(v);return v<=0?0:gain(-2.5*max(0,FULL-v))}
export function makeDuck(){
  let left=0,low=false,was=''
  // Once a picture. Gives {music, hits, tau} when the sound has to go somewhere else, or null.
  return {step(dt,talking,volume=FULL){dt=Number.isFinite(dt)?max(0,min(.25,dt)):0;const v=step(volume)
    left=talking&&v>0?HOLD:max(0,left-dt);low=left>0;const more=max(0,v-FULL),key=low?'low'+more:'up';if(key===was||!was&&!low)return null;was=key
    return low?{music:gain(DOWN.music-2.5*more),hits:gain(DOWN.hits-1.5*more),tau:FAST}:{music:1,hits:1,tau:SLOW}},
    get low(){return low}}
}
// What the device kept: {voices, on, music, hits}. Anything odd in there is as if it were not there.
export function recall(text){let q={};try{q=JSON.parse(text)??{}}catch{}const one=v=>Number.isInteger(v)&&v>=0&&v<=STEPS?v:FULL;return {voices:one(q.voices),on:q.on===true,music:one(q.music),hits:one(q.hits)}}
