// The same moves end in the same fight, whatever machine they are played on.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {existsSync} from 'node:fs'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
const run=promisify(execFile),fight=fileURLToPath(new URL('./replay.mjs',import.meta.url)),SECONDS=20
// A browser whose sin, exp and friends are off in the last digits. Some real ones are, each in its own way.
const off='data:text/javascript,'+encodeURIComponent("for(const k of ['sin','cos','tan','asin','acos','atan','atan2','sinh','cosh','tanh','exp','log','log2','log10','pow','hypot','cbrt']){const f=Math[k];Math[k]=(...a)=>f(...a)*(1+4e-16)}")
const node=async(...how)=>(await run(process.execPath,how)).stdout.trim()
test('on a machine that rounds in its own way it is still the same fight, second by second',async()=>{
  const [a,b]=await Promise.all([node(fight,SECONDS),node('--import',off,fight,SECONDS)])
  assert.equal(a.split('\n').length,3);assert.ok(a.split(' ').length>50,'about a minute was fought');assert.equal(a,b)
})
test('and this test can see the fault: with the machine\'s own sums the two part ways',async()=>{
  const [a,b]=await Promise.all([node(fight,'own',6),node('--import',off,fight,'own',6)]);assert.notEqual(a,b)
})
// Safari's engine is on every Mac. Chrome's is the one Node runs on.
const safari='/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc'
test('Safari\'s engine and Chrome\'s play the same fight',{skip:!existsSync(safari)&&'only a Mac has the second engine'},async()=>{
  const [a,b]=await Promise.all([node(fight,SECONDS),run(safari,['--module-file='+fight,'--',String(SECONDS)]).then(r=>r.stdout.trim())]);assert.ok(b);assert.equal(a,b)
})
