// Plain words in, a move out. The same moves a stick or a finger makes, so a
// person typing in chat plays the same game under the same rules.
const has=(s,...w)=>w.some(x=>new RegExp('\\b'+x+'\\b').test(s))
const stroke=(points,seconds)=>points.map((p,i)=>[p[0],p[1],seconds*i/(points.length-1)])
const paths={up:[[0,0],[0,1]],down:[[0,1],[0,0]],left:[[1,0],[0,0]],right:[[0,0],[1,0]],triangle:[[0,0],[.5,.9],[1,0],[0,0]],zed:[[0,1],[1,1],[0,0],[1,0]],
  circle:Array.from({length:25},(_,i)=>[Math.cos(i/12*Math.PI),Math.sin(i/12*Math.PI)])}
export function speak(text){
  if(typeof text!=='string'||text.length>200)return null
  const s=' '+text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N} ]+/gu,' ').replace(/\s+/g,' ').trim()+' '
  if(has(s,'guard','parry','shield')||has(s,'block')&&!/ (a|the|that|this|some|another|big|one) block /.test(s))return {guard:.45,seconds:.45}
  if(has(s,'step back'))return {move:[0,0,-1],boost:true,seconds:1.2}
  if(has(s,'dodge')&&!has(s,'left','up','down'))return {move:[1,0,0],boost:true,seconds:.6}
  for(const [power,words] of [['beam',['beam','laser','blast','wave']],['well',['well','gravity','black hole']],['hurl',['hurl','throw','grab','lift']],['step',['step','vanish','teleport','warp']]])if(has(s,...words))return {power,seconds:.1}
  const way=has(s,'up','rise','sky','higher')?'up':has(s,'down','slam','drop','lower')?'down':has(s,'left')?'left':has(s,'spin','circle')?'circle':has(s,'triangle','combo','three')?'triangle':has(s,'z','zed')?'zed':has(s,'right')?'right':null
  if(has(s,'strike','hit','attack','punch','slash','cut','kick','slam','combo','spin','smash'))return {stroke:stroke(paths[way??'right'],has(s,'fast','quick','hard')?.09:has(s,'slow','soft')?.5:.18),seconds:.1}
  if(has(s,'chase','charge','rush','get him','get them','closer'))return {move:[0,0,1],boost:true,seconds:1.2}
  if(has(s,'back','away','retreat','run'))return {move:[0,0,-1],boost:true,seconds:1.2}
  if((has(s,'fly','move','dodge','rise','go')||/^ (up|down|left|right) $/.test(s))&&way)return {move:{up:[0,1,0],down:[0,-1,0],left:[-1,0,0],right:[1,0,0]}[way]??[0,0,1],boost:has(s,'fast','quick','dodge'),seconds:1}
  if(has(s,'go'))return {move:[0,0,1],boost:true,seconds:1.2}
  return null
}
