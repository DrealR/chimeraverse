// Comes first on the page of every game. Browsers round sin, exp, pow and their kin each in their own way, and in a fight a
// last digit that differs is a different fight two seconds later. From here on the page uses our own sums (same.mjs).
import {Same,LOOSE} from './same.mjs'
for(const k of LOOSE)Math[k]=Same[k]
