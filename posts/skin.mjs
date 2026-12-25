// One skin for the towns that posts make, beside whatever skin the city wears.
//
// Rule: everybody asks `view.smooth`. This one answers for a post town and passes every other question on. If the slime cannot be worn here, the picture falls back to the plain blocks, as it does in the city.
import {makeSkin} from './slime/skin.mjs'
export function wear(view,{phone=false,calm=false,make=makeSkin}={}){
  const old=view.smooth??null,{cube,begin}=view,ours=new WeakSet();let mine=null,on=false,tries=0,mat=null,fresh=null
  const get=()=>{if((!mine||mine.off)&&tries<2){tries++;mine=make(view.gl,{phone,calm,look:view.look,grids:[]})}return mine}
  const own=grid=>!!grid&&ours.has(grid),ask=(k,...a)=>old?.[k]?.(...a)
  // The table of paints is on the card already. Only the lines of this town are written again.
  function colour(){const gl=view.gl,was=gl.getParameter(gl.TEXTURE_BINDING_2D);gl.bindTexture(gl.TEXTURE_2D,mat);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null);for(const [id,c] of Object.entries(fresh)){gl.texSubImage2D(gl.TEXTURE_2D,0,+id,0,1,1,gl.RGBA,gl.FLOAT,new Float32Array(c.slice(0,4)));gl.texSubImage2D(gl.TEXTURE_2D,0,+id,1,1,1,gl.RGBA,gl.FLOAT,new Float32Array(c.slice(4,8)))}gl.bindTexture(gl.TEXTURE_2D,was);fresh=null}
  const skin={
    paint(p){fresh=p},
    get stats(){return on?mine.stats:old?.stats},get off(){return on?mine.off:old?.off},get mine(){return mine},get on(){return on},
    hear(grid,dirty){if(own(grid))mine?.hear(grid,dirty);else ask('hear',grid,dirty)},
    knock(...a){on?mine.knock(...a):ask('knock',...a)},blow(...a){on?mine.blow(...a):ask('blow',...a)},
    prepare(o){mat=o.mat??mat;if(fresh&&mat)colour();on=own(o.grid);if(on){ask('prepare',{...o,grid:null});return get().prepare({...o,world:-1})}mine?.prepare({...o,grid:null});return ask('prepare',o)??false},
    draw(kind,o){return on?mine.draw(kind,o):ask('draw',kind,o)??false},moving(o){return on?mine.moving(o):ask('moving',o)??false},
    slab(grid,...a){return own(grid)?mine?.slab(grid,...a)??false:ask('slab',grid,...a)??false},
    loose(...a){return on?mine.loose(...a):ask('loose',...a)??false},lump(...a){return on?mine.lump(...a):ask('lump',...a)??false},far(...a){return on?false:ask('far',...a)??false},
    step(raw){mine?.step(raw);ask('step',raw)},begin(){mine?.begin();ask('begin')},
    ready(grid,world,most){return own(grid)?get().ready(grid,-1,most):ask('ready',grid,world,most)??Promise.resolve(false)},
    busy:grid=>own(grid)?!!mine?.busy(grid):!!ask('busy',grid),end(){mine?.end();ask('end')},
    // A town of a post: put it on, and take it off for good.
    take(grid,near){ours.add(grid);return get().ready(grid,-1,12000,near)},forget(grid){if(ours.has(grid)){ours.delete(grid);mine?.forget(grid)}},warm:()=>void get()
  }
  view.smooth=skin;view.begin=()=>{mine?.begin();begin()};view.cube=(...a)=>{if(!(on&&mine.lump(...a)))cube(...a)};return skin
}
