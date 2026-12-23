import {test} from 'node:test'
import A from 'node:assert/strict'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {request} from 'node:http'
import {serve} from './serve.mjs'
const d=mkdtempSync(join(tmpdir(),'box-'));writeFileSync(join(d,'index.html'),'hello');writeFileSync(join(d,'a.mjs'),'export{}')
const ask=(port,path,method='GET')=>new Promise((ok,no)=>{const r=request({port,path,method,host:'127.0.0.1'},s=>{let b='';s.on('data',c=>b+=c).on('end',()=>ok({code:s.statusCode,type:s.headers['content-type'],b}))});r.on('error',no);r.end()})
test('the box plays from any computer that has node',async()=>{const s=await serve(d,0,'127.0.0.1'),p=s.address().port;try{
  A.deepEqual(await ask(p,'/'),{code:200,type:'text/html; charset=utf-8',b:'hello'});A.match((await ask(p,'/a.mjs')).type,/javascript/)
  for(const bad of ['/../../etc/passwd','/%2e%2e/%2e%2e/etc/passwd','/%00','/%','/nothing'])A.equal((await ask(p,bad)).code,404,bad)
  A.equal((await ask(p,'/','POST')).code,405)}finally{s.close()}})
