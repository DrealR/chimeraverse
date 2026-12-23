// Call a Chimera by name from anything that has a chat: /wizard beam, @chai guard me, "oh wizard, crack the sky".
// Whatever is not a call goes through whole, to your own Chimera.
const HAIL=/^(?:oh|o|hey|yo|hi|ok|okay|oye|hola|ey|hé|salut|hallo|ei)[\s,!¡]+/iu,fold=s=>String(s??'').normalize('NFKC')
export function call(text,names){
  const t=fold(text).slice(0,600).trim(),open=t.replace(/^[¡¿"“'\s]+/u,''),mark=/^[/@]/.test(open),hailed=!mark&&HAIL.test(open)
  const rest=mark?open.slice(1):hailed?open.replace(HAIL,''):open,low=rest.toLowerCase()
  for(const n of [...names].sort((a,b)=>b.length-a.length)){const k=fold(n).toLowerCase();if(!k||!low.startsWith(k))continue
    const after=rest.slice(k.length);if(after&&/^[\p{L}\p{N}_-]/u.test(after))continue
    if(!mark&&!hailed&&after&&!/^\s*[,:!]/.test(after))continue
    return {who:n,say:after.replace(/^[\s,:!.]+/,'').trim()}}
  return {who:null,say:t}
}
