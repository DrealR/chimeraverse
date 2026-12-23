// Makes the sounds away from the picture, so learning them never costs a frame.
import {voice} from './sound.mjs'
onmessage=e=>{const [name,mat,take,size]=e.data,a=voice(name,{...size,mat:mat||undefined},take*7+3);postMessage([name,mat,take,a],[a.buffer])}
