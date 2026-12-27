// What a step leaves behind: dust where the foot stood, rings where the water was, and at the top gears one thin line of light for each push.
// Rule: it comes from the foot that is drawn, at the moment that foot comes down or leaves. Mass: how much dust, how long the line.
const {min,max,hypot}=Math,ease=(a,b,x)=>{const k=min(1,max(0,(x-a)/(b-a)));return k*k*(3-2*k)},add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const DUST=[.72,.66,.58],WATER=[.8,.92,1],LASTS=.24
export function makeTrace({calm=false,few=1}={}){
  const lines=[]
  // people: what person.mjs makes. out: puffs, sparks, rings on water and sound, as free.mjs has them.
  function hear(people,s,out,play=()=>{}){
    for(let i=0;i<people.length;i++){const q=people[i]?.steps;if(!q?.length)continue
      for(const e of q.splice(0)){
        const v=e.speed,at=e.at,back=e.way.map(k=>-k),z=e.size??1
        if(e.kind==='touch'&&v>7&&z>.4)play({type:'land',mat:6,energy:0,by:i,at,speed:min(46,(4+v*.5)*max(.6,z))},s)
        if(e.kind==='push'&&v>40){lines.push({by:i,a:at,b:add(at,back,(.8+.035*v)*(calm?.6:1)),t:s.time,k:ease(40,70,v)});if(lines.length>40)lines.shift()}
        if(e.wet&&v>18&&e.kind!=='land')out.puff(at,add(add(out.any(1),[0,e.kind==='push'?3.2:1.6,0]),back,e.kind==='push'?min(14,v*.16):1),.22,.5+v*.012,.32,WATER,min(.3,.1+v*.003)) // spray: up where it comes down, thrown back where it leaves
        if(e.wet){if(e.kind!=='push'){out.waves.push({at:[at[0],0,at[2]],age:0,k:min(.5,v/160)});for(let k=0;k<3*few;k++)out.spark(at,add(out.any(4),[0,5+v*.05,0]),.45,.05,WATER,.6,20)}continue}
        if(e.kind==='touch'&&v>13)out.puff(at,add(out.any(1.2*z),back,1.5*z),.2*z,(.9+v*.018)*z,.4*max(1,Math.sqrt(z)),DUST,min(.24,.06+v*.004))
        if(e.kind==='push'&&v>16)out.puff(at,add(add(out.any(1.4*z),[0,1.3*z,0]),back,min(9,v*.10)),.25*z,(1.1+v*.04)*z,.5+v*.005,DUST,min(.36,.08+v*.0045)) // thrown back, away from the push
        if(e.kind==='skid'){out.puff(at,add(add(out.any(1.6*z),[0,1.6*z,0]),e.way,4),.35*z,2.2*z,.6,DUST,.28);if(!calm)for(let k=0;k<2*few;k++)out.spark(at,add(out.any(6),[0,4,0]),.3,.035,[2.2,1.5,.8])}
      }}
  }
  function draw(view,s,tint,eye){
    while(lines.length&&(s.time-lines[0].t>LASTS||s.time<lines[0].t))lines.shift()
    for(const l of lines){const k=1-(s.time-l.t)/LASTS;if(!(k>0))continue;const hue=tint(l.by),far=hypot(l.a[0]-eye[0],l.a[1]-eye[1],l.a[2]-eye[2]);if(far>400)continue
      view.glow(add(l.a,[0,.05,0]),add(l.b,[0,.05,0]),(.05+.0012*far)*(.4+.6*k),0,...hue.map(c=>(c*.8+.35)*2.2*l.k*k*k))}
  }
  return {hear,draw,get lines(){return lines}}
}
