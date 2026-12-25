// How the windows of this browser on this computer hear each other: a BroadcastChannel. It never leaves the browser. There is no server in
// it and no network, and only pages of this very address can hear it.
//
// Rule: it does not exist until somebody asks for it. A window that never shares has no channel and hears nothing.
// Everything else only knows these three: send(message), on(message => …), close(). Another way between windows is another file like this one.
export const NAME='chimera.one-world.1'
export function nearby({name=NAME,Channel=globalThis.BroadcastChannel}={}){
  if(typeof Channel!=='function')return null
  const c=new Channel(name);let hear=null
  c.onmessage=e=>{hear?.(e.data)};c.onmessageerror=()=>{}
  return {send(m){try{c.postMessage(m);return true}catch(e){console.warn('Not sent:',e.message);return false}},on(f){hear=f},close(){hear=null;c.close()}}
}
