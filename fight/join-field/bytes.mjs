// The local suits are packed as base64. On older screens do not let
// the iterable constructor build a temporary list of millions of letters
// on the drawing thread while the first sealed steps are coming in.
export function bytes(source){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(source)
  const text=atob(source),out=new Uint8Array(text.length)
  for(let i=0;i<out.length;i++)out[i]=text.charCodeAt(i)
  return out
}
