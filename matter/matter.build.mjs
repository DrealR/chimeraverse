// Turns the shader text into JavaScript, word for word. `node matter/matter.build.mjs --write` after every change to matter.text.mjs or matter.table.mjs.
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {text} from './matter.text.mjs'
export function twin(){
  const names=[],kinds='float|int|bool|vec2|vec3|vec4'
  const js=text.trim().split('\n').map(line=>line
    .replace(new RegExp(`^(?:${kinds}|Matter) (\\w+)\\(([^)]*)\\)\\{`),(_,n,a)=>{names.push(n);return `function ${n}(${a.replace(new RegExp(`\\b(${kinds}) `,'g'),'')}){`})
    .replace(/(^|[\s;{(])Matter m;/g,'$1const m={};')
    .replace(new RegExp(`(^|[\\s;{(])(?:${kinds}) (?=[A-Za-z_])`,'g'),'$1let ')).join('\n')
  return `// Made from matter.text.mjs by matter.build.mjs. Change the text, not this file.
import {vec2,vec3,vec4,mix,dot,normalize,clamp,smoothstep,fract,mtRole,mtStep,mtRain,mtSouth,mtPast,mtToss,noiseAt} from './matter.words.mjs'
const {min,max,abs,sqrt,floor,exp,log,log2}=Math,float=x=>x,int=Math.trunc
${js}
export {${names.join(',')}}
`
}
if(import.meta.url===pathToFileURL(process.argv[1]??'').href&&process.argv.includes('--write')){const s=twin();writeFileSync(new URL('./matter.law.mjs',import.meta.url),s);console.log('matter.law.mjs',s.length,'characters')}
