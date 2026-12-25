// What a controller means on the page where you choose. No page and no clock in here: the time is handed in.
const DEAD=.18,FULL=.6,FIRST=420,AGAIN=190 // a resting stick, how far counts as a push, ms before it repeats and between repeats
export const turned=(i,d,n)=>((i+d)%n+n)%n
// One controller, once a frame. m is its own memory. A push counts once, and again if you keep it there.
export function held(m,g,now){
  const down=i=>!!g.buttons?.[i]?.pressed,axis=i=>{const v=g.axes?.[i];return Number.isFinite(v)&&Math.abs(v)>DEAD?v:0}
  const once=i=>{const d=down(i),was=m[i];m[i]=d;return d&&was===false} // a button that was down when the page opened does nothing until it is let go
  const way=down(15)||axis(0)>FULL?1:down(14)||axis(0)<-FULL?-1:0;let turn=0
  if(m.way===undefined)m.way=way;else if(way!==m.way){m.way=way;turn=way;m.at=now+FIRST}else if(way&&m.at&&now>=m.at){turn=way;m.at=now+AGAIN}
  const yes=once(0)||(m.menu=once(9)),back=once(1),family=once(3),look=axis(2)
  return {turn,yes,back,family,look,any:!!(turn||yes||back||family||look)}
}
