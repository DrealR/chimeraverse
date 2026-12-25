// For the tests only: where the game itself is. One folder up, or the folder that GAME= names.
import {existsSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
const beside=fileURLToPath(new URL('../crier.mjs',import.meta.url))
export const home=existsSync(beside)?new URL('../',import.meta.url).href:pathToFileURL((process.env.GAME??process.cwd())+'/fight/').href
const get=n=>import(home+n)
const {worth,left,LOW,WORN}=await get('crier.mjs'),{watch,still,LINES,LATE,AGAIN,OVER}=await get('caller.mjs')
export const old={LINES,LATE,AGAIN,OVER,WORN}
export const game={worth,left,LOW,watch,still}
export const {arena,STEP}=await get('arena.mjs')
export const WHOLE={city:'spark',minds:[true,true],whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,force:true,things:true,seas:true,wakes:true}
