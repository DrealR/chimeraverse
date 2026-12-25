// The powers under L2, from the controller, on the real page: the name of each one stands on the screen while it is there.
// Rule: the names are the announcer's (announcer/moves.mjs). This only proves that a controller brings them, in both threes.
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {AT,COUNT,SETS} from './padmap.mjs'
const fitted=['./fakepage.mjs','./announcer/moves.mjs'].every(n=>existsSync(new URL(n,import.meta.url))),skip=!fitted&&'it needs the page and the announcer around it'
const {openPage}=fitted?await import('./fakepage.mjs'):{},{MOVES}=fitted?await import('./announcer/moves.mjs'):{}
const pad=(down=[])=>({connected:true,index:0,timestamp:0,mapping:'standard',id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',axes:[0,0,0,0],buttons:Array.from({length:COUNT},(_,i)=>({pressed:down.includes(i),value:+down.includes(i)}))})
const under=(e,id)=>{for(const c of e?.children??[]){if(c.id===id)return c;const q=under(c,id);if(q)return q}return null}
const KEYS=[AT.square,AT.triangle,AT.cross]
test('L2 with a power: its name is on the screen, with the button that did it, in both threes',{skip},async t=>{
  const page=openPage({touch:false,wide:1280,tall:720}),box=new Map();let now=[];globalThis.navigator.getGamepads=()=>[pad(now)];globalThis.localStorage={getItem:k=>box.get(k)??null,setItem:(k,v)=>box.set(k,String(v)),removeItem:k=>box.delete(k)}
  try{
    await import('./play.mjs?powername');const g=globalThis.chimera,run=(k,down=[],each)=>{now=down;for(let i=0;i<k;i++){g.arena.s.minds.fill(false);g.pad();g.one(1/60);if(each?.(i))return i}return -1}
    const names=()=>[...under(page.get('stage'),'names')?.children??page.get('names')?.children??[]].filter(e=>+(e.style.opacity??0)>.05).map(e=>({name:e.children[0].children[1].textContent,sign:e.children[0].children[0].children.length}))
    g.open();run(4);for(let i=0;i<900&&g.arena.s.phase!=='fight';i++)run(1);run(4,[AT.square]);run(60)
    const full=g.arena.s.f.map(f=>[...f.armour.cells]),late=[]
    for(const [k,three] of SETS.entries()){
      if(k){run(6,[AT.l2]);run(6,[AT.l2,AT.right]);run(20)}
      for(const [i,id] of three.entries()){
        const called=MOVES.find(m=>m.id===id)?.name;if(!called)continue // the wish is a line you type, and has no name to shout
        g.arena.arms()?.settle?.();for(const f of g.arena.s.f){f.charge=4e7;f.down=0;f.v=[0,0,0];f.p=[0,0,0];full[f.i].forEach((v,c)=>{f.armour.cells[c]=id==='mend'&&f.i===g.me?v*.5:v});f.x=[f.i===g.me?21:-21,96,0]}
        run(20);run(10,[AT.l2]);const seen=new Set(),at=run(60,[AT.l2,KEYS[i]],()=>{for(const q of names())seen.add(q.name);return names().some(q=>q.name===called&&q.sign>0)});late.push(`${called} ${at<0?'never':(at/60).toFixed(2)+' s'}`)
        assert.ok(at>=0,`${called}: only saw ${[...seen].join(', ')||'nothing'}`);run(150)
      }
    }
    t.diagnostic(late.join(' · '));assert.equal(late.length,5)
  }finally{page.close()}
})
