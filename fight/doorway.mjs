// The page at the door. There the picture has the whole page to itself. When the place is yours the chat comes in from
// its side, and the air, which was kept clear for the first picture, fills up again with the smoke and glow of the fight.
//
// Rule: the picture is made once for the door and once for play. While the chat comes in it stays as large as the page,
//       and only what shows of it gets smaller. Nothing in it moves or changes size the moment it is made again.
// Mass: none. It draws nothing.
import {ease} from './voyage.mjs'
export const COMES=.9,CLEARS=1.4,KEEPS=.3 // seconds for the chat, seconds for the air, and how much of the smoke and glow is left at the door
export function makeDoorway({body,stage,canvas,calm=false}){
  let out=true,since=0
  const room=()=>out?0:calm?1:ease(since/COMES)
  const put=()=>{const k=room();body.style.setProperty('--room',String(+k.toFixed(4)));body.classList.toggle('coming',!out&&k<1)}
  put()
  return {
    get room(){return room()},
    get air(){return KEEPS+(1-KEEPS)*(out?0:ease(since/CLEARS))},
    // How many times taller the picture is than what shows of it, and how wide it is for its height.
    get over(){return Math.max(1,canvas.clientHeight/Math.max(1,stage.clientHeight))},
    get whole(){return Math.max(.3,canvas.clientWidth/Math.max(1,canvas.clientHeight))},
    leave(){out=true;since=0;put()},enter(atOnce=false){if(out){out=false;since=atOnce?9:0;put()}},
    step(dt){if(out||since>=9)return;since+=dt;if(since>COMES&&since>CLEARS)since=9;put()},
  }
}
// The places on the page that words and buttons stand on, as a picture counts: -1 to 1, left to right and bottom to top.
export function covered(stage,things){
  const s=stage.getBoundingClientRect(),w=Math.max(1,s.width),h=Math.max(1,s.height)
  return things.map(e=>e.getBoundingClientRect()).filter(q=>q.width>0&&q.height>0).map(q=>[(q.left-s.left)/w*2-1,(q.left-s.left+q.width)/w*2-1,1-(q.top-s.top+q.height)/h*2,1-(q.top-s.top)/h*2])
}
