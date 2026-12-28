// Mei. Explain the actual hand, even when the city is driving itself.
// The controller names come from the same bindings as the action buttons.
import {padNames} from '../pad.mjs'
let previous,prompt
export function handHint({state,seat,id='',touch=false,ready=true,focus=true}={}){
 if(!focus)return 'Click inside the game to resume control'
 if(!ready)return 'Get ready · Move when the round starts'
 const cue=gripCue(state,seat,id,touch)
 if(cue)return cue
 if(!id)return touch?'Left thumb moves · Flick right side to strike · Drag slowly to look':'WASD move · Space rise · ↑ strike · F guard'
 if(previous!==id){
   previous=id
   const n=padNames(id)
   prompt='Left stick moves · '+n.rise+' rise · '+n.strike+' strike · '+n.guard+' guard'
 }
 return prompt
}

// Mei · a tip belongs to the fighter who has a hand on this window.
// Trust only a live joint. An ally carrying us isn't an attacker.
function gripCue(s,i,id,touch){
 const f=s?.f?.[i]
 if(!f||!s.flown?.[i]||s.phase!=='fight'||f.out||f.within>=0)return ''
 for(const j of f.heldBy??[]){
   const rival=s.f[j],h=rival?.hold
   if(!h||rival.side===f.side||h.by!==j||h.to!==i||h.piece||!s.holds?.includes(h))continue
   const water=f.sea?.wet>.5
   const key=id?padNames(id)[water?'guard':'dodge']:touch?'Guard':'F'
   const action='Hold '+key+' to '+(water?'blast free':'break free')
   if(water||!(h.escape>0))return 'Grabbed · '+action
   return action+' · '+Math.min(99,Math.floor(h.escape*100))+'%'
 }
 return ''
}
