// Plays the whole box from this computer: node serve.mjs, then open the address it prints. It only hands out the files beside it.
import {createServer} from 'node:http'
import {readFile,realpath} from 'node:fs/promises'
import {join,normalize,sep,extname} from 'node:path'
import {fileURLToPath} from 'node:url'
const KIND={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.m4a':'audio/mp4','.wav':'audio/wav','.wasm':'application/wasm','.txt':'text/plain; charset=utf-8'}
export const serve=(home,port=0,host='127.0.0.1')=>new Promise((ok,no)=>{
  if(!Number.isInteger(port)||port<0||port>65535)throw new Error('Choose a local port')
  const root=normalize(home+sep),s=createServer(async(q,r)=>{
  const end=(code,body='',type='text/plain; charset=utf-8')=>{r.writeHead(code,{'content-type':type,'x-content-type-options':'nosniff'});r.end(q.method==='HEAD'?'':body)}
  const near=['127.0.0.1','localhost','::1'].includes(host)
  if(near){
    const port=s.address().port,wanted=(q.headers.host??'').toLowerCase()
    const here=['localhost','127.0.0.1','[::1]']
    if(!here.some(name=>wanted===name+':'+port||port===80&&wanted===name))return end(421,'Use the local address.')
  }
  if(near&&q.method==='POST'&&q.url==='/__field')return (await import('./fight/join-field/issue.mjs')).issue(q,r,s)
  if(q.method!=='GET'&&q.method!=='HEAD')return end(405,'Only looking is allowed.')
  try{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';if(p.includes('\\')||p.split('/').some(n=>n.startsWith('.')))throw Error('hidden');const f=normalize(join(root,p));if(await realpath(f)!==join(await realpath(root),p))throw Error('indirect');if(p.includes('\0')||!f.startsWith(root))throw Error('outside');end(200,await readFile(f),KIND[extname(f)]??'application/octet-stream')}catch{end(404,'Nothing lives here.')}
});s.once('error',no);s.listen(port,host,()=>ok(s))})
if(process.argv[1]===fileURLToPath(import.meta.url)){const port=Number(process.env.PORT)||8080,host=process.env.HOST||'127.0.0.1';serve(fileURLToPath(new URL('./',import.meta.url)),port,host).then(()=>console.log('Chimeraverse is open at http://127.0.0.1'+':'+port),e=>{console.error(e.code==='EADDRINUSE'?`Something else is using ${port}. Try: PORT=8090 node serve.mjs`:e.message);process.exit(1)})}
