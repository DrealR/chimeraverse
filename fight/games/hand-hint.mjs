// Mei. Explain the actual hand, even when the city is driving itself.
// The controller names come from the same bindings as the action buttons.
import {padNames} from '../pad.mjs'
let previous,prompt
export function handHint({id='',touch=false,ready=true,focus=true}={}){
 if(!focus)return 'Click inside the game to resume control'
 if(!ready)return 'Get ready · Move when the round starts'
 if(!id)return touch?'Left thumb moves · Flick right side to strike · Drag slowly to look':'WASD move · Space rise · ↑ strike · F guard'
 if(previous!==id){
   previous=id
   const n=padNames(id)
   prompt='Left stick moves · '+n.rise+' rise · '+n.strike+' strike · '+n.guard+' guard'
 }
 return prompt
}
