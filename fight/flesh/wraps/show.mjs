// Puts the six turbans on Reemy's body (doll.mjs), and draws the one that somebody wears.
//
// Rule: Reemy's body is on the card once. The six lie behind it in the same buffer, and whoever is drawn adds one short stretch of it:
//       a twin costs a number, not a body. Every picture, every shadow and every mirror that draws the body draws its turban the same way.
import {WRAPS,OWN} from './rule.mjs'
import {weave,covered,tieThreads,TIES,LIES} from './cloth.mjs'
export const wearer=kind=>kind==='reemy'
const isOne=p=>p.name.startsWith('wrap ')
// The doll with its hair laid under the cloth. whole: the finest one, whose locks are whole and can be told apart.
export const hatted=(kind,level,unpack)=>{const g=unpack(kind,level);return wearer(kind)?covered(unpack(kind,0),g,g.groups.findIndex(q=>q[0]==='head'&&q[1]===1)):g}
export function put(M,kind,level,{SLOTS,T,mat}){
  if(!wearer(kind))return;const first=[...TIES.map(t=>t.name),'wz'].map(n=>T.find(t=>t.name===n).slot),head=()=>[[SLOTS.head,1]]
  WRAPS.forEach((_,n)=>{const g=weave(n,level);M.add('wrap '+n,g,{mat,ao:v=>g.open[v],shell:true,seed:v=>g.seed[v],who:(x,y,z,v)=>{const h=g.hold[v];return h?h.w.map(([k,w])=>[first[h.thread]+k,w]):head()}})})
}
// Their threads, and what these lie on. `whole`: what the four finished dolls have in common (kin.mjs).
export const tied=(kind,whole)=>wearer(kind)?Object.freeze({...whole,threads:o=>{whole.threads(o);tieThreads(o.t)}}):whole
export const lies=(kind,joint,bone)=>wearer(kind)?LIES.map(({c,r})=>({b:bone,c:c.map((v,k)=>v-joint[k]),r:[...r]})):[]
// Everything but the six is put in drawing order as ever (`order`, draw.mjs). They come last, each a stretch of its own.
export function apart(b,order){
  const own=b.parts.filter(isOne);if(!own.length)return order(b)
  const o=order({...b,parts:b.parts.filter(p=>!isOne(p))});let n=o.all;o.wraps=own.map(p=>{o.index.set(b.index.subarray(p.from,p.from+p.count),n);n+=p.count;return [n-p.count,p.count]});return o
}
// Right after the body, with the body still bound. Answers how many triangles that was.
export function worn(gl,m,wrap){const w=m.wraps?.[wrap??OWN];if(!w)return 0;gl.drawElements(gl.TRIANGLES,w[1],m.type,w[0]*m.wide);return w[1]/3}
