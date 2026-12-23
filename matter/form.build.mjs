// Turns the shader text into JavaScript, word for word. `node matter/form.build.mjs --write` after every change to form.text.mjs.
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {text} from './form.text.mjs'
const names=s=>s.split(',').map(v=>v.trim())
export function twin(){
  const globals=[],functions=[]
  const js=text.replace(/^\s*\/\/js (.*)$/gm,'$1').split('\n').map(line=>{
    const g=/^(?:float|int) ([\w, ]+);$/.exec(line);if(g){const n=names(g[1]);globals.push(...n);return 'let '+n.map(v=>v+'=0').join(',')}
    return line.replace(/^(?:float|int|void) (\w+)\(([^)]*)\)\{/,(_,n,a)=>{functions.push(n);return `function ${n}(${a.replace(/\b(float|int) /g,'')}){`})
      .replace(/(^|[\s;{(])(?:float|int) (?=[A-Za-z_])/g,'$1let ')
  }).join('\n')
  return `// Made from form.text.mjs by form.build.mjs. Change the text, not this file.
const {min,max,abs,sqrt,floor}=Math,mul=Math.imul,float=x=>x,int=Math.trunc
let ledger=null
${js.trim()}
export const answer=()=>({d:gD,part:gP,id:gI,share:gShare,also:gAlso,alsoId:gAlsoId})
export const distance=()=>gD
export const matterId=()=>gI
export const facts=()=>({kind:gK,arms:gArms,quads:gQuads,skin:gT})
export function record(run){ledger=[];try{run();return ledger}finally{ledger=null}}
export {plan,shape}
`
}
if(import.meta.url===pathToFileURL(process.argv[1]??'').href&&process.argv.includes('--write')){const s=twin();writeFileSync(new URL('./form.law.mjs',import.meta.url),s);console.log('form.law.mjs',s.length,'characters')}
