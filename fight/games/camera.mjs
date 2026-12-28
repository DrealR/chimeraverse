// The eye that follows one of thirty, or the whole of it.
//
// Rule: the one you stand by is always in the picture, and whoever they are busy with if it can be done. A wall never stands in between:
// the eye comes closer. Nobody's hand on the look for a while: it turns by itself, slowly.
import {CELL,X,Z} from '../city.mjs'
const {sin,cos,exp,hypot,min,max,abs,atan2,tan,PI}=Math
const plus=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],mix=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]
const turnTo=(a,b)=>atan2(sin(b-a),cos(b-a)),smooth=t=>{const x=min(1,max(0,t));return x*x*(3-2*x)}
export const NEAR=13,FARTHEST=64,GLIDE=90 // m the eye keeps from who it follows, and how far it glides to the next one instead of cutting
import {cellBlocked} from './moving/footing.mjs'
export const cellAt=grid=>{if(grid.district&&grid.pier)return (x,y,z)=>cellBlocked(grid,x,y,z);const m=grid.district?grid.cell:CELL;return (x,y,z)=>grid.get(Math.floor(x/m+X/2),Math.floor(y/m),Math.floor(z/m+Z/2))}
// How far back the eye can go from `at` along `way` before there is a wall.
export function room(solid,at,way,want){for(let d=.5;d<want;d+=.75){const p=plus(at,way,d);if(p[1]<1||solid(...p))return max(1.6,d-1.5)}return want}

// How much of the way from one place to another is free, 0 to 1.
export function free(solid,a,b){const d=plus(b,a,-1),l=hypot(...d);for(let q=.5;q<l+1;q+=.75)if(solid(...plus(a,d,q/(l||1))))return max(0,q-1.5)/(l||1);return 1}

// The same for a whole body and not a point: a hole in a wall that shows one hand is no view.
export function broad(solid,at,way,want){const l=hypot(way[0],way[2]),side=l>1e-6?[-way[2]/l,0,way[0]/l]:[1,0,0],lift=[-side[2]*way[1],l,side[0]*way[1]]
  for(let d=.5;d<want;d+=.75){const p=plus(at,way,d),r=min(1.3,d*.3);if(p[1]<1||solid(...p)||solid(...plus(p,side,r))||solid(...plus(p,side,-r))||solid(...plus(p,lift,r)))return max(0,d-1.5)}return want}
// The side with the most air around somebody: where the eye can stand off, with the least turning. A narrow yard is looked into from above.
export const TIGHT=8,AIRY=15 // m: nearer than that the wall fills the picture, and as far as it needs
export function airy(solid,at,yaw){let best=null
  for(let k=0;k<=6;k++)for(const side of k&&k<6?[-1,1]:[1])for(const tilt of [.24,.6,1,1.3,1.46]){const a=yaw+side*k*PI/6,l=broad(solid,at,[-sin(a)*cos(tilt),sin(tilt),cos(a)*cos(tilt)],AIRY),score=l-k*.7-tilt*2-(l<TIGHT?9:0);if(!best||score>best.score+1e-9)best={yaw:a,tilt,score}}
  return best}
// Under stones there is no picture of anybody. The eye keeps to the first air above them.
const above=(solid,at)=>{if(!solid(...at))return at;for(let h=1;h<40;h++)if(!solid(at[0],at[1]+h,at[2]))return [at[0],at[1]+h+.5,at[2]];return at}

export function makeEye({calm=false}={}){
  let yaw=0,tilt=.24,zoom=1,centre=null,far=30,ear=null,key=null,idle=9,from=null,age=9,lean=1,shut=0,way=null // shut: s without room. way: where there is air
  return {get yaw(){return yaw},set yaw(v){yaw=v},get ear(){return ear},cut(){centre=ear=null;key=null},
    // who: the place of the one you stand by, or null for all. foe: the place of the other one, or null. all: every place that counts.
    frame({who=null,foe=null,all=[],id=-1,pace=0,playing=false,aspect=1.6,dt=0,solid=()=>0,ring=200},{look=[0,0],drag=[0,0],turn=[0,0],scale=1}={}){
      const hand=abs(look[0])+abs(look[1])+abs(drag[0])+abs(drag[1])+abs(turn[0])+abs(turn[1])>.02;idle=hand?0:idle+dt
      yaw+=look[0]*dt+turn[0]+drag[0]*.005;tilt=min(1.25,max(-.35,tilt-look[1]*dt-turn[1]-drag[1]*.004));zoom=min(2.4,max(.6,zoom*scale))
      const fov=aspect<1?1.06:.84,wide=tan(fov/2),whole=!who
      let want,back
      if(whole){let c=[0,0,0];for(const p of all)c=plus(c,p,1/(all.length||1));want=[c[0]*.6,max(18,c[1]*.7),c[2]*.6]
        const R=min(210,max(40,...all.map(p=>hypot(p[0]-want[0],p[1]-want[1],p[2]-want[2])))) // the ball they are all in, and how far off it fits: its near side below, its flanks to the left and right
        back=R*max(cos(tilt)+max(.25,sin(tilt))/wide,.96/(wide*aspect))*1.02*zoom
        if(idle>1.5){yaw+=dt*(calm?.025:.06);tilt+=(.52-tilt)*(1-exp(-dt*.8))}}
      else{const gap=foe?hypot(foe[0]-who[0],foe[1]-who[1],foe[2]-who[2]):0,share=foe?min(.42,max(.12,.5-gap/420)):0
        back=min(FARTHEST,(playing?10:NEAR)+min(gap,110)*(playing?.13:.24)+min(playing?7:12,pace*.03))/min(1,aspect*1.1)*zoom
        // Between the two, and as near to your own one as it takes to keep them well inside the picture.
        const f=[sin(yaw)*cos(tilt),-sin(tilt),-cos(yaw)*cos(tilt)],r=[cos(yaw),0,sin(yaw)];let k=foe?share*min(1,70/(gap||1)):0
        for(let n=0;n<6;n++){want=foe?plus(who,plus(foe,who,-1),k):[...who];want[1]+=1.1;const q=onScreen({eye:plus(want,f,-back),f,r,fov},who,aspect);if(abs(q.x)<.6&&abs(q.y)<.42)break;k*=.62}
        if(foe&&gap>5&&!way&&idle>(playing?1.1:.6)){const to=atan2(foe[0]-who[0],-(foe[2]-who[2]))+.42,off=turnTo(yaw,to),free=playing?.55:.2,go=abs(off)>free?off-Math.sign(off)*free:0
          yaw+=max(-1,min(1,go*1.6))*(calm?.5:playing?.95:.8)*dt;if(idle>2.5)tilt+=(.2-tilt)*(1-exp(-dt*.7))}}
      // A new one to stand by: near ones are flown to, far ones are cut to. Calm: always a cut, so nothing swings.
      let cut=!centre
      if(key!==id){if(centre&&!whole&&key!==null){const d=hypot(want[0]-centre[0],want[1]-centre[1],want[2]-centre[2]);if(calm||d>GLIDE)cut=true;else{from=centre;age=0}}else cut=true;key=id}
      age+=dt
      if(cut){centre=want;far=back;from=null}
      else{const soft=1-exp(-(whole?1.2:(playing?12:8)+min(300,pace)*.06)*dt);centre=mix(centre,want,soft);if(from&&age<.45)centre=mix(from,centre,smooth(age/.45))}
      // No room behind it: it looks round for the side with air, at once with a new one and softly otherwise. A hand on the look decides alone.
      const root=whole?who:above(solid,who),behind=(a,t)=>[-sin(a)*cos(t),sin(t),cos(a)*cos(t)]
      if(whole||hand)way=null
      else{shut=broad(solid,root,behind(yaw,tilt),AIRY)<TIGHT?shut+dt:0
        if(cut?shut:shut>.35){way=airy(solid,root,yaw);shut=0}
        if(way){const a=turnTo(yaw,way.yaw),b=way.tilt-tilt,q=cut?1:min(1,(calm?1.2:3.2)*dt/(hypot(a,b)||1));yaw+=a*q;tilt+=b*q;if(q===1||foe&&hypot(a,b)<.02)way=null}}
      const f=[sin(yaw)*cos(tilt),-sin(tilt),-cos(yaw)*cos(tilt)],r=[cos(yaw),0,sin(yaw)],away=[-f[0],-f[1],-f[2]]
      // The middle between two can lie in a house. It moves back toward the one you follow until the way there is free, and the eye
      // looks for its room from that place. Softly, as long as that keeps it out of the wall; at once, if it does not.
      const clear=whole?1:free(solid,root,centre),place=k=>whole?centre:mix(root,centre,k),room_=m=>whole?back:min(back,room(solid,m,away,back)),put=m=>{const e=plus(m,away,far);e[1]=max(3.2,e[1]);return e}
      lean=cut?clear:lean+(clear-lean)*(1-exp(-(clear<lean?18:3)*dt));let middle=place(lean);const open=room_(middle);far=cut?open:far+(open-far)*(1-exp(-(open<far?18:2.4)*dt))
      let eye=put(middle);if(!whole&&(solid(...eye)||solid(...middle))){lean=min(lean,clear);middle=place(lean);far=min(far,room_(middle));eye=put(middle);
        for(let n=0;n<40&&solid(...eye);n++){if(far>3.5)far-=1;else{lean*=.6;middle=place(lean);far=min(back,room_(middle))}eye=put(middle)}}
      // Somebody this fast outruns any soft eye. Before they reach the edge of the picture, the eye goes along as fast as they do.
      const seen=()=>{const q=onScreen({eye,f,r,fov},who,aspect);return q.z>1&&abs(q.x)<.8&&abs(q.y)<.72}
      if(!whole)for(let n=0;n<24&&!seen();n++){lean=n<23?lean*.86:0;middle=place(lean);far=min(far,room_(middle));eye=put(middle)}
      ear={x:eye,right:r,v:ear&&dt>0&&!cut?eye.map((v,k)=>(v-ear.x[k])/dt):[0,0,0],wet:false}
      return {eye,f,r,fov,cut,far,whole}
    }}
}
// Is something on the picture, and how far from its middle? 1 is the edge.
export function onScreen({eye,f,r,fov},p,aspect){const d=plus(p,eye,-1),u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],z=d[0]*f[0]+d[1]*f[1]+d[2]*f[2],w=tan(fov/2)*max(.1,z)
  const x=(d[0]*r[0]+d[1]*r[1]+d[2]*r[2])/(w*aspect),y=(d[0]*u[0]+d[1]*u[1]+d[2]*u[2])/w;return {x,y,z,on:z>1&&abs(x)<1&&abs(y)<1}}
