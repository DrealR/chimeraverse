// How thick a beam is really drawn, read out of the program the graphics card gets. The text of holdRadius is almost JavaScript as it stands,
// so the very same lines are run here and nobody has to keep a second copy of the shape in step.
import {RAY_FS,shapeOf} from '../ray.light.mjs'
import {branches} from '../effects/arc-light/sight.mjs'
const from=RAY_FS.indexOf('float holdRadius('),till=RAY_FS.indexOf('return coat;}',from)
if(from<0||till<0)throw new Error('holdRadius is not in the beam’s program any more')
const body=RAY_FS.slice(RAY_FS.indexOf('{',from)+1,till+12).replace(/\bfloat /g,'let ')
const run=new Function('s','uSpan','uBody','uRun','uGuard','uBranch','uGrow','uLump',
 `const {exp,sin,max,min}=Math,mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>max(a,min(b,v)),smoothstep=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};let extraR=0;${body}`)
const xyzw=v=>({x:v[0],y:v[1],z:v[2],w:v[3]})
// q: what a painter hands to pen.light. s: m from its first end. Back: m, the radius drawn there.
export function drawnRadius(q,s,{time=1,calm=false}={}){
 const full={kind:'held',a:0,k:1,open:.3,head:true,two:null,fine:false,clash:false,tip:0,gap:0,time,calm,...q},S=shapeOf(full)
 return run(s,xyzw(S.span),xyzw(S.body),xyzw(S.run),{x:S.guard[0],y:S.guard[1]},xyzw(branches(full)),S.grow,S.lump)
}
// The places a person looks at: n of them, from `after` metres past the hand to the front.
export function along(q,{n=20,after=2,...o}={}){
 const a=Math.max(q.a??0,after);return Array.from({length:n},(_,i)=>{const s=a+(q.b-a)*i/(n-1);return {s,r:drawnRadius(q,s,o)}})
}
