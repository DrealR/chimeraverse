// The whole box: every page finds every file it names, nothing is fetched from anywhere else, and our own sums always come first.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readdirSync,readFileSync,statSync} from 'node:fs'
import {join,dirname,relative} from 'node:path'
import {fileURLToPath} from 'node:url'
const top=fileURLToPath(new URL('../',import.meta.url)),all=[]
const look=d=>{for(const n of readdirSync(d)){if(n==='node_modules'||n.startsWith('.git'))continue;const f=join(d,n);if(statSync(f).isDirectory())look(f);else all.push(f)}};look(top)
function checkPage(f,to,why){
  const path=decodeURIComponent(to.split('?')[0])
  assert.ok(!path.startsWith('/')&&!path.includes('\\')&&!path.includes(':'),why)
  const full=path?join(dirname(f),path,path.endsWith('/')?'index.html':''):f
  assert.ok(full.startsWith(top)&&existsSync(full)&&statSync(full).isFile(),why)
}
const read=f=>readFileSync(f,'utf8'),name=f=>relative(top,f),pages=all.filter(f=>f.endsWith('.html')),code=all.filter(f=>f.endsWith('.mjs'))
test('every file that is named is here, and nothing comes from an outside address',()=>{
  assert.ok(pages.length>=4&&code.length>100)
  // A file is named from where the code lies, or, when an address is made from the page's own, from where a page lies.
  for(const f of code)for(const [,to,by] of read(f).matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|new URL\(\s*)'(\.[^'?$]*)(?:\?[^']*)?'\s*(,\s*(?!import\.meta\.url))?/g))if(!/\/$/.test(to))assert.ok((by?pages:[f]).some(p=>existsSync(join(dirname(p),to)))||/\.test\.mjs$/.test(f),`${name(f)} names ${to}`)
  for(const f of code.filter(f=>!/\.test\.mjs$/.test(f)))for(const [,to] of read(f).matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bfetch\s*\(\s*)'([a-z]+:[^']*)'/g))assert.ok(to.startsWith('node:'),`${name(f)} asks for ${to}`)
  for(const f of pages)for(const [,to] of read(f).matchAll(/\b(?:src|href)="([^"#]*)"/g)){assert.doesNotMatch(to,/^(\w+:)?\/\//,`${name(f)} asks for ${to}`);if(to&&!to.startsWith('data:'))checkPage(f,to,`${name(f)} names ${to}`)}
})
test('on every page with a fight our own sums are there before anything else',()=>{
  for(const at of ['fight','two','settle']){const first=/<script type="module"([^>]*)>/.exec(read(join(top,at,'index.html')));assert.match(first?.[1]??'',/fight\/first\.mjs|\.\/first\.mjs/,at)}
})
test('no file of the game raises to a power with the browser\'s own operator, which rounds as it likes',()=>{
  for(const f of code.filter(f=>!/\.test\.mjs$/.test(f)))for(const [i,l] of read(f).split('\n').entries())assert.doesNotMatch(l.replace(/\/\/.*$/,'').replace(/'[^']*'|`[^`]*`|"[^"]*"/g,''),/[\w)\]]\s*\*\*\s*[\w(+-]/,`${name(f)}:${i+1}`)
})
