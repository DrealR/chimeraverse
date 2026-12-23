// The chat panel keeps its heading (the way back to the city) on every phone, and has one grid row for each thing shown.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8'),css=html.match(/<style>([\s\S]*?)<\/style>/)[1]
const kids=['#chat h1','#log','#tries','#talk']
const rules=(text,name)=>[...text.matchAll(new RegExp('(?:^|[}\\s])'+name+'\\{([^}]*)\\}','g'))].map(m=>m[1])
const media=[...css.matchAll(/@media\(max-width:759px\)([^{]*)\{((?:[^{}]*\{[^}]*\})*)\s*\}/g)].map(m=>({short:/max-height/.test(m[1]),body:m[2]}))
const count=rows=>rows.replace(/minmax\([^)]*\)/g,'x').trim().split(/\s+/).length
const at=short=>{const parts=[css.replace(/@media[^{]*\{(?:[^{}]*\{[^}]*\})*\s*\}/g,''),...media.filter(m=>short||!m.short).map(m=>m.body)]
  const hidden=kids.filter(k=>parts.some(p=>rules(p,k).some(r=>/display:none/.test(r))||rules(p,'#tries').some(r=>k==='#tries'&&/display:none/.test(r))))
  const rows=parts.flatMap(p=>rules(p,'#chat')).map(r=>r.match(/grid-template-rows:([^;]+)/)?.[1]).filter(Boolean).at(-1)
  return {hidden,rows:count(rows),grows:rows.replace(/minmax\([^)]*\)/g,'x').trim().split(/\s+/).indexOf('x')}}
// The third is the light glass panel the chat opens as (body.glass). It keeps the rows of the first two, so what is asked below holds for it as well.
test('all three phone rules are found',()=>assert.deepEqual(media.map(m=>m.short),[false,true,false]))
for(const short of [false,true])test(`${short?'short':'tall'} phone`,()=>{
  const {hidden,rows,grows}=at(short),shown=kids.filter(k=>!hidden.includes(k))
  assert.ok(shown.includes('#chat h1'),'the heading is the way back')
  assert.equal(rows,shown.length,'one row for each thing shown')
  assert.equal(shown[grows],'#log','the talk is the part that stretches')
})
