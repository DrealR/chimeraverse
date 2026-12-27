// Addresses in the picture only. The fight sets every stone on its own
// 120 Hz clock. Only its last word about each address needs to travel.
const {min,max,floor,clz32}=Math
export const BATCH=256
export const patch=(x,y,z)=>(x>>4)+9*((z>>4)+9*(y>>4))
export const where=k=>[k%9,floor(k/81),floor(k/9)%9]
const local=(x,y,z)=>(x&15)|((z&15)<<4)|((y&15)<<8)
const gap=(x,p)=>max(0,p*16-x,x-p*16-15)

// One bit per cell says it is waiting, another says what to do when the
// worker reaches it. An entire tower can go without growing a map per stone.
export function waiting({X,Z}){
  const ny=X*Z,parts=[],pending=new Set()
  const key=i=>patch(i%X,floor(i/ny),floor(i/X)%Z),bit=i=>local(i%X,floor(i/ny),floor(i/X)%Z)
  let size=0
  function change(i,v,k=key(i),j=bit(i)){
    let p=parts[k]
    if(!p){
      if(v<0)return
      const [x,y,z]=where(k)
      p=parts[k]={x,y,z,n:0,base:16*(x+X*z+ny*y),active:new Uint32Array(128),value:new Uint32Array(128)}
    }
    const a=j>>5,b=1<<(j&31),had=p.active[a]&b
    if(v<0){
      if(had){p.active[a]&=~b;size--;if(!--p.n)pending.delete(p)}
      return
    }
    if(!had){p.active[a]|=b;if(!p.n++)pending.add(p);size++}
    if(v)p.value[a]|=b
    else p.value[a]&=~b
  }
  function* cells(p){
    const m=p.active
    for(let a=0;a<128;a++)for(let u=m[a];u;u&=u-1){
      const j=a*32+31-clz32(u&-u)
      yield p.base+(j&15)+((j>>4)&15)*X+(j>>8)*ny
    }
  }
  function pick(eye){
    const x=(eye[0]+143)*.5,y=(eye[1]-1)*.5,z=(eye[2]+143)*.5
    const bound=g=>Math.pow(gap(x,g.x),2)+Math.pow(gap(y,g.y),2)+Math.pow(gap(z,g.z),2)
    let best=Infinity,nearest
    for(const g of pending){
      const d=bound(g)
      if(d<best){best=d;nearest=g}
    }
    if(!nearest)return []
    let first=-1
    best=Infinity
    // The eye can stand at the edge of an almost empty patch. Check the
    // neighbours whose nearest corner could still beat our closest stone.
    function visit(g){
      for(const i of cells(g)){
        const d=Math.pow((i%X-x),2)+Math.pow((floor(i/ny)-y),2)+Math.pow((floor(i/X)%Z-z),2)
        if(d<best){best=d;first=i;nearest=g}
      }
    }
    visit(nearest)
    for(const g of pending)if(g!==nearest&&bound(g)<best)visit(g)
    const at=[first],a=first%X,b=floor(first/ny),c=floor(first/X)%Z
    for(const i of cells(nearest)){
      if(i!==first)at.push(i)
      if(at.length===BATCH)return at
    }
    // A small hole straddling a patch boundary still goes as one.
    const reach=size<=BATCH?15:7
    for(const g of pending){
      if(g===nearest||gap(a,g.x)>reach||gap(b,g.y)>reach||gap(c,g.z)>reach)continue
      for(const i of cells(g)){
        if(Math.abs(i%X-a)>reach||Math.abs(floor(i/ny)-b)>reach||Math.abs(floor(i/X)%Z-c)>reach)continue
        at.push(i)
        if(at.length===BATCH)return at
      }
    }
    return at
  }
  return {
    get size(){return size},
    get(i){
      const g=parts[key(i)],j=bit(i),a=j>>5,b=1<<(j&31)
      return g&&g.active[a]&b?+(!!(g.value[a]&b)):undefined
    },
    set:change,delete(i){change(i,-1)},pick
  }
}

// Store each damaged patch in card order (x, y, z). The four channels are
// missing wall, falling wall, lost panes and missing original stone. A small
// box takes a single straight copy of its packed colours, even across quays.
export function changes({X,Z}){
  const parts=[],dirty=[],ny=X*Z,holes=new Set(),panes=new Set()
  function set(i,channel,on,x=i%X,y=floor(i/ny),z=floor(i/X)%Z,k=patch(x,y,z),v=on?255:0){
    let b=parts[k]
    if(!b){
      if(!on)return
      const data=new Uint8Array(16384)
      b=parts[k]={data,rgba:new Uint32Array(data.buffer),x:x&~15,y:y&~15,z:z&~15,
        lo:16,mid:0,back:0,hi:0,top:0,front:0,holes:0}
    }
    x&=15;y&=15;z&=15
    const j=4*(x+16*y+256*z)+channel
    if(b.data[j]===v)return
    b.data[j]=v
    if(b.lo===16){
      b.lo=b.hi=x;b.mid=b.top=y;b.back=b.front=z;dirty.push(b)
    }else{
      b.lo=min(b.lo,x);b.mid=min(b.mid,y);b.back=min(b.back,z)
      b.hi=max(b.hi,x);b.top=max(b.top,y);b.front=max(b.front,z)
    }
    if(channel===0){
      if(on){if(!b.holes++)holes.add(k)}
      else if(!--b.holes)holes.delete(k)
    }else if(channel===2){if(on)panes.add(i);else panes.delete(i)}
  }
  function flush(put){
    let bytes=0
    for(const b of dirty){
      const w=b.hi-b.lo+1,h=b.top-b.mid+1,d=b.front-b.back+1,n=w*h*d
      const start=b.lo+16*b.mid+256*b.back
      let data=b.data
      if(n<4096){
        if(d*h===1||w===16&&(d===1||h===16))data=data.subarray(start*4,(start+n)*4)
        else{
          const out=new Uint32Array(n)
          let j=0
          for(let z=0;z<d;z++)for(let y=0;y<h;y++){
            const q=start+16*y+256*z
            for(let x=0;x<w;x++)out[j++]=b.rgba[q+x]
          }
          data=new Uint8Array(out.buffer)
        }
      }
      put(b.x+b.lo,b.y+b.mid,b.z+b.back,w,h,d,data)
      bytes+=n*4
      b.lo=16
    }
    dirty.length=0
    return bytes
  }
  return {set,flush,holes,get dirty(){return !!dirty.length},closePanes(){for(const i of panes)set(i,2,false)}}
}

// Window lights change paint far more often than walls change occupancy.
// Hear each address once, even when both hands strike the same patch.
export function notice(c,first,dirty,arriving){
  const {cells,X,Z}=c.grid,ny=X*Z,was=c.missing
  const sent=c.sent.size>0
  for(const i of dirty){
    const v=cells[i]?1:0
    if(c.live[i]===v)continue
    c.live[i]=v
    if(c.book){
      if(!!first[i]===!!v)c.book.changed.delete(i)
      else c.book.changed.add(i)
    }
    if(first[i])c.missing+=v?-1:1
    const w=c.mine[i],x=i%X,y=floor(i/ny),z=floor(i/X)%Z,k=patch(x,y,z)
    if(c.district)c.district.touch(k%81,first[i]?!v:!!v)
    // Unlike red, this channel keeps a hole open in every spare inner
    // surface until that stone is put back, even across two separate hits.
    if(first[i]&&y<79)c.mask.set(i,3,!v,x,y,z,k)
    if(w)c.mask.set(i,0,!v,x,y,z,k)
    else arriving(c,i,v)
    if(c.tailor||c.wake){
      const told=sent?c.sent.get(i)??w:w
      c.wait.set(i,v===told?-1:v,k,local(x,y,z))
    }
  }
  if(was&&!c.missing)c.blew=-1e9
}

// The mason visits the grid in address order. A stone owns consecutive
// triangles, even when it carries a sill. Two integers per visible stone
// let Mend borrow its original face before the torn edge has caught up.
export function homes(list,cells,part){
  const places=[]
  let last=-1
  for(let j=0;j<list.length;j++){
    const i=cells[list[j]]
    if(i===last||!part.count[j])continue
    places.push(i,part.start[j])
    last=i
  }
  return Uint32Array.from(places)
}
export function home(range,i){
  let a=0,b=range.length>>1
  while(a<b){
    const k=(a+b)>>>1,j=range[k*2]
    if(j<i)a=k+1
    else if(j>i)b=k
    else return k*2+1
  }
  return -1
}

// Distance to the middle of the built-up height. A long lens shows a nearer
// street. Both views use the same fraction so the water keeps its reflection.
export function distanceShare([x,y,z],b){
  const d=Math.hypot(x,y-45,z)/max(1,b*.5)
  const u=max(0,min(1,(d-255)/165))
  return u*u*(3-2*u)
}
