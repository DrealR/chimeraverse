// One color history per automatic lens. The two small side views reuse a
// renderer but never a picture. The renderer retires its textures and frame
// buffers with the rest of this view on resize or shutdown.
export function exposureFor(g,role,auto){
 if(!auto||!g?.live||!g.show||g.ground!==2||g.many!==30||!(g.seat<0)||
    g.calm||g.flight||g.result||g.fieldGlass||g.travel?.active||
    (g.town!=='breakwater'&&g.town!=='bell')||!g.s?.grid?.district||!Number.isFinite(g.s.time)||
    !Number.isSafeInteger(g.s.tick)||g.s.tick<0)return null
 if(role!=='kick'&&role!=='x'&&role!=='first-person')return null
 // The first high shot already has the street shutter. Do not add a
 // second exposure to its opening clash.
 if(!(g.s.time>(role==='first-person'?3.65:0)))return null
 return {role,tick:g.s.tick,round:g.bout,seed:g.seed,bell:g.town==='bell'}
}

export function daylightPair(gl,T,w,h,tex,frameOf,request){
 if(!request||!(w>=2&&h>=2&&w*h<=810000))return null
 const {role,tick,round,seed}=request
 if(!['kick','first-person','x'].includes(role)||![tick,round,seed].every(Number.isSafeInteger))return null
 const films=T.dawnFilms??=new Map()
 let roll=films.get(role)
 if(!roll){
   const make=()=>{
     const t=tex(w,h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,null,gl.NEAREST)
     if(!t)return null
     T.all.push(t)
     const f=frameOf(t)
     if(!f)return null
     T.frames.push(f)
     if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)return null
     return {f,t}
   }
   const first=make(),second=first&&make()
   roll=first&&second?{a:first,b:second}:{off:true}
   films.set(role,roll)
 }
 if(roll.off)return null
 const use=roll.round===round&&roll.seed===seed&&tick>=roll.tick&&tick-roll.tick<=20
 const prior=roll.a,out=roll.b
 roll.a=out;roll.b=prior;roll.tick=tick;roll.round=round;roll.seed=seed
 return {target:out.f,image:out.t,previous:prior.t,mode:use?(request.bell?3:2):1}
}

export function finishDaylight(gl,w,h,stock){
 // The last draw is opaque on this canvas. Its alpha is available to
 // the next exposure only, and never shared with a score or an inset.
 gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null)
 gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST)
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null)
 // Average only the activity for the next exposure. The next draw
 // still reads the exact previous RGB texel to measure its change.
 gl.activeTexture(gl.TEXTURE0)
 gl.bindTexture(gl.TEXTURE_2D,stock.image)
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_NEAREST)
}
