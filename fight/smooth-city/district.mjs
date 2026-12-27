// Each column is 16 by 16 cells. Use the spare channel in nine little rows
// of the existing mask. The quarter strength at the corner of a column must
// still leave room for the real hole and a coping stone beyond it.
const span=30
export function districts(){
  const gone=new Uint16Array(81),level=new Uint8Array(81),around=new Uint8Array(81)
  const fresh=new Set(),closing=new Set()
  let count=0
  function border(k,n){
    const x=k%9,z=Math.floor(k/9)
    for(let a=Math.max(0,x-1);a<=Math.min(8,x+1);a++)
      for(let b=Math.max(0,z-1);b<=Math.min(8,z+1);b++)around[a+b*9]+=n
  }
  function touch(k,changed){
    if(changed){
      if(!gone[k]++){
        if(!level[k]){count++;border(k,1)}
        level[k]=span
        closing.delete(k)
        fresh.add(k)
      }
    }else if(!--gone[k])closing.add(k)
  }
  function paint(mask,waiting){
    if(!waiting)for(const k of closing){
      if(!--level[k]){count--;border(k,-1);closing.delete(k)}
      fresh.add(k)
    }
    for(const k of fresh){
      const x=k%9,z=Math.floor(k/9),v=Math.round(255*Math.pow((level[k]/span),2))
      mask.set(x+144*(z+144*79),3,v,x,79,z,324,v)
    }
    fresh.clear()
  }
  return {touch,paint,shows:k=>around[k%81]!==0,get count(){return count},get healing(){return closing.size>0}}
}

export const focus=`
uniform vec2 uDistrict;
float outlineShare(float share){
  vec2 p=clamp(vAt.xz/32.,vec2(.5),vec2(8.5));
  float real=textureLod(uGone,vec3(p.x,79.5,p.y)/vec3(144.,80.,144.),0.).a;
  return max(uDistrict.y,share*(1.-smoothstep(.015,.16,real)));
}
`
