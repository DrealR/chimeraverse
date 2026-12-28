// Both entrances use exactly the same keeper and loopback listener.
import {fileURLToPath} from 'node:url'
import {run} from './room.mjs'
export {openRoom} from './room.mjs'
if(process.argv[1]===fileURLToPath(import.meta.url))run().catch(e=>{console.error(e.message);process.exitCode=1})
