// Chai · woodcut masks, inked in the same colours as the field. 100 by 100.
// No downloaded bitmap, font, voice or random number stream.
import {lineup} from './company.mjs'
const DARK='#091525',PAPER='#fff4d8',GILT='#ffbe55',SEA='#64edcf',PINK='#fc6472'
const {cos,sin,PI}=Math
function brush(g){
 const poly=(c,...p)=>{
   g.fillStyle=c;g.beginPath();g.moveTo(p[0],p[1])
   for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
   g.closePath();g.fill()
 }
 const spot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,PI*2);g.fillStyle=c;g.fill()}
 const line=(c,w,...p)=>{
   g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(p[0],p[1])
   for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
   g.stroke()
 }
 return {poly,spot,line}
}
export function face(g,id,x=0,y=0,width=100){
 const h=lineup.find(k=>k.id===id)
 if(!h||!g.arc||!g.translate||!g.scale||!g.closePath)return
 g.save()
 try{
   const {poly:P,spot:O,line:L}=brush(g),c=h.tint,shade={monkey:'#a63425',robin:'#007f61',achilles:'#8c292b',beowulf:'#227380',count:'#6a163b',nemo:'#133f64',creature:'#5c6741',scheherazade:'#4a3086'}[id]
   g.translate(x,y);g.scale(width/100,width/100);g.lineJoin='round';g.lineCap='round'
   O(50,51,42,shade);O(50,51,36,DARK)
   for(let i=0;i<19;i++){
     const a=i*.338
     L(c,1.5,50+39*cos(a),51+39*sin(a),50+42*cos(a),51+42*sin(a))
   }
   P(shade,7,85,25,72,48,68,72,71,95,89,49,97)
   P(c,9,85,26,72,47,89,32,82)
   P(c,91,87,74,73,53,89,77,79)
   const pair=f=>{for(const q of [1,-1]){g.save();g.translate(50,0);g.scale(q,1);f(q);g.restore()}}
   if(id==='monkey'){
     L(DARK,9,11,86,88,16);L('#d7452f',6,11,86,88,16);L(GILT,6,77,26,91,13);L(GILT,6,19,79,7,90)
     pair(()=>{P('#c74a25',8,36,13,7,21,2,23,11,15,32);P(GILT,10,39,15,12,17,17);O(25,56,11,c);O(26,56,6,shade)})
   }else if(id==='scheherazade'){
     O(50,31,29,GILT);O(50,26,27,DARK);P(PAPER,50,1,53,10,61,13,53,15,50,23,47,15,39,13,47,10)
     pair(()=>{P('#8063ce',12,40,26,29,32,38,38,81,18,73);L(SEA,2,24,47,33,76)})
   }else if(id==='achilles'){
     P('#c93528',17,44,10,28,21,12,47,3,72,6,90,23,72,39,66,27,35,31)
     for(let i=-2;i<=2;i++)L('#fa6541',3,50+i*10,25+3*i*i,50+i*14,9+3*i*i)
   }else if(id==='count'){
     pair(()=>{P('#d32155',12,84,30,27,45,20,35,65);P(shade,22,83,39,34,29,77)})
   }else if(id==='nemo'){
     L(GILT,2,3,54,97,54);L(GILT,2,50,2,50,26);O(50,6,4,GILT)
     pair(()=>{P(steel(),22,42,33,51,32,68,21,72);O(28,60,6,c)})
   }else if(id==='beowulf'){
     pair(()=>{P('#815036',9,71,27,45,39,50,43,65,38,89,31,78,24,89);L(GILT,2,23,67,37,56)})
   }else if(id==='creature'){
     P('#696548',14,64,23,43,38,31,68,38,79,56,89,95,55,80,22,90)
     L(PAPER,2,14,71,44,79,75,80)
     for(let i=0;i<5;i++)L(c,2,15+5*i,69+i,18+5*i,75+i)
   }
   P(shade,24,49,29,34,49,24,68,32,76,52,68,72,50,86,30,73)
   P(c,25,48,30,34,50,25,70,34,76,48,67,66,61,73,50,78,36,71,29,61)
   P(shade,50,27,70,34,76,48,67,67,58,72,50,78)
   P(DARK,26,46,49,52,74,46,67,61,57,61,50,66,43,61,31,61)
   pair(()=>{P(PAPER,4,55,18,52,14,57,6,59);P(DARK,1,62,12,71,7,76,1,71)})
   if(id==='monkey'){
     L(GILT,5,24,45,31,38,46,39,50,44,55,39,69,38,77,45);O(50,42,4,PAPER)
     P(GILT,35,67,47,61,50,64,53,61,65,67,60,76,50,80,40,76);L(DARK,2,45,70,53,71,58,68)
   }else if(id==='robin'){
     P('#12a87a',13,44,32,31,65,14,72,35,88,43,59,40,38,45);P(c,16,43,31,34,62,17,43,34)
     P(PINK,63,35,69,14,96,5,90,21,83,19,81,25);L(PAPER,2,60,39,88,13)
     L(GILT,3,18,88,4,64,6,40,19,24);L(PAPER,1,19,24,18,88)
   }else if(id==='nemo'){
     P(DARK,20,31,29,21,58,16,79,23,73,40,27,42);P('#296290',20,30,27,20,65,17,82,24,72,32)
     L(GILT,4,24,40,50,37,77,39);O(50,29,6,GILT);O(50,29,3,DARK)
     P(steel(),37,66,50,62,63,66,57,78,50,81,43,78);L(SEA,2,44,70,56,70)
   }else if(id==='beowulf'){
     P('#2a8f9f',24,45,28,30,50,21,73,32,75,45,50,40);L(GILT,4,50,23,50,49)
     P('#cc7843',31,61,40,67,50,65,61,67,70,60,65,76,50,91,34,75)
     pair(()=>L(GILT,2,6,73,4,81))
   }else if(id==='achilles'){
     P(GILT,25,44,31,31,50,22,69,31,76,43,55,40,50,66,45,40)
     pair(()=>P(GILT,20,41,26,44,22,72,12,79,14,63))
   }else if(id==='scheherazade'){
     P(SEA,22,39,51,26,77,38,73,47,50,42,28,48);O(50,40,6,GILT);O(50,40,3,DARK)
     P('#926dd3',29,60,48,65,71,59,64,78,50,85,32,77);L(GILT,2,32,64,50,68,68,63)
     P(PAPER,19,79,45,83,50,90,56,82,82,78,79,90,51,96,24,90)
   }else if(id==='count'){
     P(DARK,21,37,36,21,67,22,78,32,71,44,62,34,50,48,36,36,29,46)
     pair(()=>P(PAPER,5,66,11,64,7,74))
     P(PINK,50,78,56,86,50,93,44,86)
   }else{
     P('#192b27',23,46,27,24,46,19,54,27,70,23,78,48,67,35,57,46,41,35,34,44)
     L(DARK,1.7,35,41,48,33,56,36);L(PAPER,2,40,35,43,40,48,31,49,37)
     O(79,78,10,GILT);O(79,78,6,PAPER);L('#5c452f',3,70,70,86,70);L('#5c452f',3,70,86,86,86)
   }
 }finally{g.restore()}
}
function steel(){return '#5792b1'}
