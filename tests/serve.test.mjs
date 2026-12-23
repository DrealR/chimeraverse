// The local game serves ordinary files. Leave version history and indirect files out.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,writeFileSync,symlinkSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {request} from 'node:http'
import {serve} from '../serve.mjs'
test('only direct, visible game files can be read',async t=>{
  const root=mkdtempSync(join(tmpdir(),'game-')),dir=join(root,'game')
  t.after(()=>rmSync(root,{force:true,recursive:true}))
  mkdirSync(join(dir,'.git'),{recursive:true})
  writeFileSync(join(dir,'.git','HEAD'),'test')
  writeFileSync(join(dir,'index.html'),'Play')
  writeFileSync(join(root,'other'),'outside')
  mkdirSync(join(root,'game-neighbour'))
  writeFileSync(join(root,'game-neighbour','index.html'),'not here')
  const server=await serve(dir,0,'127.0.0.1')
  t.after(()=>new Promise(resolve=>server.close(resolve)))
  const ask=(path,method='GET',headers={})=>new Promise((ok,no)=>{
    request({host:'127.0.0.1',port:server.address().port,path,method,headers},r=>{
      let body=''
      r.setEncoding('utf8').on('data',chunk=>body+=chunk).on('end',()=>ok([r.statusCode,body]))
    }).on('error',no).end()
  })
  assert.deepEqual(await ask('/?a=1'),[200,'Play'])
  assert.deepEqual(await ask('/index.html','HEAD'),[200,''])
  for(const method of ['GET','HEAD']){
    assert.equal((await ask('/../game-neighbour/index.html',method))[0],404)
    assert.equal((await ask('/',method,{Host:'localhost:'+server.address().port}))[0],200)
    for(const host of ['example.invalid','localhost.invalid','127.0.0.1:1','localhost:0']){
      assert.equal((await ask('/',method,{Host:host}))[0],421)
    }
  }
  for(const path of ['/../other','/../index.html','/%00','/index.html%00','/%252e%252e/other','/%2e%2e%2fother','/%25%32%65git/HEAD','/%ZZ','/.git/HEAD','/%2egit/HEAD','/.git%2fHEAD','/index.html/../.git/HEAD','/%2e%2e/other','/%5cother']){
    for(const method of ['GET','HEAD'])assert.equal((await ask(path,method))[0],404,path)
  }
  assert.equal((await ask('/index.html','POST'))[0],405)
  if(process.platform!=='win32'){
    symlinkSync(join(root,'other'),join(dir,'link'))
    symlinkSync(join(dir,'index.html'),join(dir,'local-link'))
    symlinkSync(root,join(dir,'folder'))
    for(const path of ['/link','/local-link','/folder/other','/folder/game/index.html']){
      for(const method of ['GET','HEAD'])assert.equal((await ask(path,method))[0],404,path)
    }
  }
})
