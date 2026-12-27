// A worker reply can hold the whole inside of a fallen tower. Write new
// surfaces into *unseen* buffers. Keep the old wall and its instant mask
// until the last byte has arrived, then exchange the surfaces together.
export const PICTURE=384*1024, SLICE=96*1024, TIME=2
const bytes=p=>p.data.byteLength+p.index.byteLength
const limit=32

export function makeUploads(gl,{now,mesh,free,stats}){
  let start,left,ops
  function begin(){
    start=now()
    left=PICTURE
    ops=0
  }
  // Checking after each small call also works on a slow card with plenty of
  // spare bandwidth. A coarse clock alone cannot permit an unlimited burst.
  const open=()=>ops<limit&&left>0&&(ops===0||now()-start<TIME)
  function stage(m){
    let job=m.upload
    if(!job){
      const parts=m.piece?[m.piece]:m.far?[...m.far.parts,...m.far.turning]:[...(m.walls??[]),...m.layers]
      const last=m.cuts?.reduce((sum,p)=>sum+p.index.byteLength,0)??0
      job=m.upload={parts,next:0,last,offset:0}
    }
    while(job.next<job.parts.length){
      if(!open())return false
      const p=job.parts[job.next],n=bytes(p)
      if(!p.index.length){job.next++;continue}
      if(!p.staged){
        const small=n<=Math.min(left,SLICE)
        p.staged=mesh(p.data,p.index,!small)
        ops+=2
        if(small){left-=n;job.next++;continue}
      }
      const vertex=job.offset<p.data.byteLength
      const data=vertex?p.data:p.index,handle=vertex?p.staged.vb:p.staged.ib
      const at=job.offset-(vertex?0:p.data.byteLength),width=data.BYTES_PER_ELEMENT
      const size=Math.floor(Math.min(SLICE,left,data.byteLength-at)/width)*width
      if(!size)return false
      gl.bindVertexArray(null)
      const target=vertex?gl.ARRAY_BUFFER:gl.ELEMENT_ARRAY_BUFFER
      gl.bindBuffer(target,handle)
      gl.bufferSubData(target,at,data,at/width,size/width)
      gl.bindBuffer(target,null)
      stats.sent+=size
      left-=size;ops++;job.offset+=size
      if(job.offset===n){job.offset=0;job.next++}
    }
    // Cuts are small index intervals of the old, finished wall. Only apply
    // them together with their replacements. A single job is spatially bounded.
    if(!open()||left<job.last&&ops>0)return false
    left-=job.last
    ops+=m.cuts?.length??1
    return true
  }
  function drop(m){
    for(const p of m.upload?.parts??[])if(p.staged)free(p.staged)
  }
  function end(){
    const time=now()-start
    stats.uploadMs=time
    stats.maxUploadMs=Math.max(stats.maxUploadMs,time)
    stats.meshBytes=PICTURE-left
    stats.maxMeshBytes=Math.max(stats.maxMeshBytes,stats.meshBytes)
  }
  return {begin,stage,open,drop,end}
}
