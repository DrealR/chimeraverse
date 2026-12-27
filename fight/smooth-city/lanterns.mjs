// A hanging light a couple of pixels across needs its candle, not all the
// lashings and hoops. Keep its first coat, height, pivot and swinging motion.
import {makeStore,makeTools,LAMP} from '../../city/join/bench.mjs'

export function distantWare({name,size,data}){
  const s=makeStore(),t=makeTools(s),p=s.paint
  p.kin=data[19];p.rgb=[16,17,18].map(j=>Math.pow((data[j]/255),2))
  p.lit=data[20]/255;p.rose=data[21]/255;p.ends=data[22]/255;p.own=data[23];p.sees=data[15]/255
  const lamp=p.kin===LAMP,bell=name==='bell',wood=name==='crate'||name==='stall'
  const r=size*(wood?.56:bell?.43:lamp?.34:.39),h=size*(lamp?.4:.45)
  const rows=bell?[[0,-h],[r,-h],[.57*r,h*.65],[0,h]]:
    wood?[[0,-h],[r,-h*.8],[r,h*.8],[0,h]]:
    [[0,-h],[r*(lamp?.85:1),-.50*h],[r*.84,.46*h],[0,h]]
  t.lathe([0,0,0],rows,{sides:wood?6:8,spin:Math.PI/4,soft:!wood,shape:wood?'flat':null,v0:h,H:h*2})
  return {data:s.bytes(),index:Uint16Array.from(s.index)}
}

export function shelf(gl,{wares,mesh,free,give,keeps}){
  const MANY=480,stock=wares.kinds.map(k=>{
    const small=keeps?distantWare(k):null
    return {m:mesh(k.data,k.index),tiny:small&&mesh(small.data,small.index),size:k.size,still:k.still,n:0,list:[]}
  })
  const wf=new Float32Array(MANY*9),buf=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,wf.byteLength,gl.DYNAMIC_DRAW)
  let n=0,sent=false
  function add(k,x,y,z,s,a,b,c,d,hash){
    if(n>=MANY)return
    const t=stock[k],v=t.list[t.n]??=new Float32Array(9)
    v[0]=x;v[1]=y;v[2]=z;v[3]=s/t.size;v[4]=a;v[5]=b;v[6]=c;v[7]=d
    const u=t.still?x*.137+z*.071:hash/256
    v[8]=u-Math.floor(u);t.n++;n++
  }
  function draw(o,from,share,stats){
    if(!n)return 0
    gl.bindBuffer(gl.ARRAY_BUFFER,buf)
    if(!sent){
      let j=0
      for(const k of stock)for(let i=0;i<k.n;i++){wf.set(k.list[i],j);j+=9}
      gl.bufferSubData(gl.ARRAY_BUFFER,0,wf,0,j);sent=true;stats.instances+=j*4
    }
    give(o,{uWare:1,uLoose:1,uWait:0,uMove:from,uSpin:[1,0,0,0,1,0,0,0,1]})
    let tris=0
    function show(tiny){
      let at=0
      give(o,{uHigh:tiny?1:0,uShow:tiny?share:1,uOther:tiny?0:share})
      for(const k of stock){
        if(!k.n)continue
        const m=tiny?k.tiny:k.m
        gl.bindVertexArray(m.vao)
        gl.bindBuffer(gl.ARRAY_BUFFER,buf)
        for(const [i,count,b] of [[7,4,0],[8,4,16],[9,1,32]]){
          gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1)
          gl.vertexAttribPointer(i,count,gl.FLOAT,false,36,at+b)
        }
        gl.drawElementsInstanced(gl.TRIANGLES,m.n,m.type,0,k.n)
        at+=k.n*36;tris+=m.n/3*k.n
      }
    }
    if(share<1)show(false)
    if(share>0)show(true)
    give(o,{uWare:0,uLoose:0,uHigh:0,uOther:0,uShow:1})
    return tris
  }
  return {add,draw,get count(){return n},begin(){n=0;sent=false;for(const k of stock)k.n=0},end(){
    gl.deleteBuffer(buf)
    for(const k of stock){free(k.m);if(k.tiny)free(k.tiny)}
  }}
}
