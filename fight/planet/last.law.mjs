// The numbers of the light that does not end. Nothing in here has a clock or a memory.
//
// Law: energy in is energy out. What you pour in is all there is. In flight one joule of yours is worth GAIN of them, as in every beam of the game.
//      Each thing it meets keeps only what that thing takes, and the rest goes on. So it never ends at something. It ends when it is spent.
const {min,max,exp,log,abs,sqrt}=Math
export const FULL=4e7       // J a body holds (arena.mjs)
export const GAIN=2.4       // pour.law.mjs says the same
export const LEAST=2.4e7    // J: with less than this in you it is the big beam you know
export const HOLD=.55       // s your hands are full before the rest of you follows. Let go inside it and it is the big beam
export const REST=.85       // s the rest of you needs to follow
export const ARMS=3.2       // s you can hold all of it. Then it goes by itself
export const HUSH=.5        // s of nothing after you let go. The line stands still from here on: this is the time to get out of it
export const LASTS=2.4      // s it leaves your hands
export const WIDE=3         // m, half of its width as a body meets it
export const CUT=4.4        // m, half of the road it opens through a town
export const EMPTY=Object.freeze({least:3,most:9,enough:5e6,slow:.42}) // s, s, J, share of your pace: how long you are nobody's match
export const WORLD=2.6e7    // J a planet takes when it is met through its middle
export const GRAZE=.12      // of its diameter: a shorter way through leaves a furrow and no more
export const DEAD=2e5       // J: less than this is a spark
export const OUT=150000     // m: everything there is lies nearer
const START=420,TAU=.6,FAST=16000 // m/s in your hands, s in which it gets e times faster, m/s at the most
const KNEE=TAU*log(FAST/START),AT=TAU*(FAST-START)
// How far the front has come, t seconds after it left. Slow enough to see and to answer beside you, and through a planet in about one second.
export const head=t=>t<=0?0:t<KNEE?START*TAU*(exp(t/TAU)-1):AT+(t-KNEE)*FAST
export const when=d=>d<=0?0:d<AT?TAU*log(1+d/(START*TAU)):KNEE+(d-AT)/FAST
export const tail=t=>head(t-LASTS)
// What a planet takes, by how much of it is in the way.
export const worldTakes=(way,R)=>WORLD*min(1,max(0,way/(2*R)))
export const breaks=(way,R)=>way/(2*R)>=GRAZE
// What a body takes: at most one great blow's worth. A guard halves what it does and never stops it.
export const bodyTakes=E=>min(6e6,E*.12)
// Down you go, and it is a drop and not a death: the nearer the floor, the slower.
export const fallSpeed=h=>7+min(62,max(0,h)*1.15)
export const share=J=>max(0,min(1,J/FULL))
