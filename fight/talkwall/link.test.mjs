// The card links the wall's two programs in its own time. No picture waits for it, and if it never works the street goes on without.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {near} from '../skyline.mjs'
import {makePicture} from './picture.mjs'
import {blank} from './law.mjs'

const grid=near('spark',4).grid
const q={...blank(9),topics:[{id:1,wall:0,born:1,gone:7201,lines:[{name:'Bobbin',text:'I want my puppets to jump like Reemy.',tick:1}]}]}
const bag=gl=>({gl,off:[5,-6,34],W:1280,H:720,gain:1,VP:[.94,0,0,0,0,1.65,0,0,0,0,-1,-1,0,0,-.7,0]})
function card(run,{works=true}={}){
  const page=openPage(),{gl}=page,ext=gl.getExtension,ask=gl.getProgramParameter,draw=gl.drawElements,c={done:false,early:0,drawn:0,asked:0},warn=console.warn,said=[]
  gl.getExtension=k=>k==='KHR_parallel_shader_compile'?{COMPLETION_STATUS_KHR:'linked?'}:ext(k)
  gl.getProgramParameter=(p,k)=>{if(k==='linked?')return c.done;if(k===gl.LINK_STATUS){c.asked++;if(!c.done)c.early++;return works}return ask(p,k)}
  gl.drawElements=(...a)=>{c.drawn++;return draw(...a)};console.warn=(...a)=>said.push(a.join(' '))
  try{run({c,said,at:makePicture(page.doc,{gl}),bag:bag(gl)})}finally{console.warn=warn;page.close()}
}
test('nobody asks before the card is done, nothing is drawn until then, and then the wall is there',()=>card(({c,at,bag})=>{
  for(let i=8;i<20;i++)at.draw(bag,q,i,grid);assert.deepEqual([c.early,c.drawn],[0,0])
  c.done=true;at.draw(bag,q,20,grid);assert.ok(c.drawn>0);const {asked}=c;at.draw(bag,q,21,grid);assert.equal(c.asked,asked,'asked once')
}))
test('a card that cannot do it leaves the walls dark, says so once, and nothing else stops',()=>card(({c,said,at,bag})=>{
  c.done=true;for(let i=8;i<20;i++)at.draw(bag,q,i,grid);assert.equal(c.drawn,0);assert.equal(said.length,1)
},{works:false}))
