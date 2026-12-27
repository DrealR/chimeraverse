// The real page with several people at one screen, a controller each: what the two tests beside it share (oro.page, aster.page).
import './first.mjs'
import {existsSync,readFileSync} from 'node:fs'
import {AT,COUNT} from './padmap.mjs'
import {IN} from './more.mjs'
const fitted=existsSync(new URL('./fakepage.mjs',import.meta.url));export const only={skip:!fitted&&'it needs the game around it'}
const {openPage}=fitted?await import('./fakepage.mjs'):{}
export const GIFT=[AT.l2,AT.r3],JOIN=[AT.cross]
let n=0
export async function people(search,run){
  const named=readFileSync(new URL('./index.html',import.meta.url),'utf8').match(/<html[^>]*data-you="(\w+)"/)?.[1],page=openPage({search,touch:false,wide:1440,tall:900}),doc=globalThis.document;let list=[]
  doc.documentElement??={dataset:{you:named},style:{setProperty(){}}};Object.defineProperty(doc,'head',{get:()=>new Error().stack.includes('/folk.mjs')?{append(){}}:undefined});doc.createTextNode??=data=>({data,get textContent(){return this.data}})
  globalThis.navigator.getGamepads=()=>list
  await import('./play.mjs?oro='+n++);const g=globalThis.chimera,pad=(down,index)=>({connected:true,index,timestamp:0,mapping:'standard',id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',axes:[0,0,0,0],buttons:Array.from({length:COUNT},(_,i)=>({pressed:down.includes(i),touched:down.includes(i),value:+down.includes(i)}))})
  const s=()=>g.arena.s,p={g,s,been:[],said:new Set,body:k=>g.padroom.player(k)?.body??-1,name:i=>s().f[i]?.name,at:name=>s().f.findIndex(f=>f.name===name),
    hold(k,...downs){list=downs.map(pad);for(let i=0;i<k;i++){g.pad();g.one(1/60);s().own.forEach((q,i)=>{(p.been[i]??=new Set).add(q.stage)});p.said.add(doc.getElementById('caption').textContent)}}, // been: every stage each one's gift went through. said: every line the page showed,
    // Everybody a good way from the next, whole, with light, and no machine thinking for anybody.
    calm(){const still=list.map(()=>[]);for(let i=0;i<30&&s().phase!=='fight';i++)p.hold(60,...still);p.hold(1,...still);s().minds.fill(false);s().f.forEach((f,i)=>{f.x=[i*60-30,120,0];f.v=[0,0,0];f.p=[0,0,0];f.down=0;f.charge=2e7})
      s().twins.forEach(q=>{for(const t of q.two)Object.assign(t,{J:0,stage:IN,did:0});Object.assign(q,{rest:0,fist:0})});for(const q of s().own)Object.assign(q,{stage:0,t:0,gift:1,asked:false});p.been.length=0;p.said.clear()}}
  g.open();try{return await run(p)}finally{page.close()}
}
