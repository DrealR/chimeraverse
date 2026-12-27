// Dice of this game's own, so a match never disturbs the arena's.
import {dice} from '../build.mjs'
export const lots=seed=>{const r=dice(seed>>>0);return {next:r,to:n=>Math.floor(r()*n),pick:l=>l[Math.floor(r()*l.length)],yes:p=>r()<p,
  shuffle(l){const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}}}
