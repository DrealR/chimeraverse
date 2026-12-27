// A little two-colour print under the name. The view points along the
// witness's look. The skyline, shadows, bones and beams share that direction.
import {hash} from '../build.mjs'
import {paints} from '../city.mjs'
import {ACROSS} from './moment.mjs'

export const PW=384,PH=256
const {min,max,abs,PI}=Math
const chalk='#fff5c4',gold='#ffcb70',ink='#101e35',sea='#80e2d6'
const shut=38 // the unlit stone window in skyline.mjs
const skyward=new Set(['leap','takeoff','sonic','record'])
export function press(doc){
  const image=doc.createElement('canvas')
  image.width=PW;image.height=PH
  const c=image.getContext('2d',{alpha:true,willReadFrequently:true})
  const wash=(t,...colors)=>{
    colors.forEach((v,i)=>t.addColorStop(i/(colors.length-1),v))
    return t
  }
  const line=(from,to,color,width=1)=>{
    c.beginPath();c.moveTo(...from);c.lineTo(...to);c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  const oval=(x,y,w,h,tone,cut=0)=>{
    c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI)
    if(cut){c.strokeStyle=tone;c.lineWidth=cut;c.stroke()}else{c.fillStyle=tone;c.fill()}
  }
  const shape=(fill,...v)=>{
    c.beginPath()
    for(let i=0;i<v.length;i+=2)c.lineTo(v[i],v[i+1])
    c.closePath();c.fillStyle=fill;c.fill()
  }
  function frame(d){
    c.beginPath();c.moveTo(15+d,57+d)
    c.bezierCurveTo(46,51+d,84,10+d,192,10+d)
    c.bezierCurveTo(300,10+d,338,51+d,369-d,57+d)
    c.quadraticCurveTo(378-d,60+d,378-d,88+d);c.lineTo(378-d,198-d)
    c.quadraticCurveTo(378-d,229-d,348-d,229-d);c.quadraticCurveTo(270,231-d,192,246-d)
    c.quadraticCurveTo(114,231-d,36+d,229-d)
    c.quadraticCurveTo(6+d,229-d,6+d,198-d);c.lineTo(6+d,88+d)
    c.quadraticCurveTo(6+d,60+d,15+d,57+d);c.closePath()
  }
  function skyline(samples,far,wet){
    const stride=PW/ACROSS,y=far?166:186
    const face=far?wet?'#4b7885':'#ad645d':wet?'#174357':'#4b344a'
    for(let i=0;i<ACROSS;){
      const {height,paint}=samples[i],x=i*stride
      let count=1
      while(samples[i+count]?.height===height&&samples[i+count]?.paint===paint)count++
      i+=count
      const start=y-min(170,height*(far?1.29:2.23)),end=x+stride*count
      if(height<3)continue
      c.fillStyle=face;c.fillRect(x,start,end-x+.5,y-start+1)
      if(paint&&height>12){
        shape(face,x-2,start+1,x+3,start-4,(x+end)/2,start-(paint%4+1)*4,end-1,start-3,end+2,start+1)
        if(!far){
          line([x+1,start+1],[x+1,y],'#ffc07294',1.5)
          c.fillStyle='#ffda8099'
          for(let j=0;j<min(6,(y-start)/9);j++)if((j+i+paint)%3)c.fillRect(end-6,start+3+j*8,2.6,4.2)
        }
      }
    }
    c.fillStyle=face;c.fillRect(0,y,PW,PH-y)
  }
  function house(front){
    if(!front.length)return
    // The rubbing ends at the lowest visible course. Give it a foot on
    // the quay. Draw arched panes in the real bays, with the address picked
    // out in copper and the other windows left in the shade.
    const left=min(...front.map(p=>p.u)),right=max(...front.map(p=>p.u))
    const base=min(...front.map(p=>p.v)),crest=max(...front.map(p=>p.v))
    const wide=min(43,227/(right-left+1)),tall=min(37,143/(crest-base+1))
    const x=u=>177+(u-(left+right)*.5)*wide,y=v=>202-(v-base+1)*tall
    const l=x(left-.5),r=x(right+.5),a=y(crest),m=(l+r)/2
    const tint=wash(c.createLinearGradient(l,0,r,0),'#152039','#24556a','#16304a')
    c.save();c.transform(1,-.052,0,1,0,9)
    oval(m+16,205,(r-l)/2+57,6,'#051a349e')
    const tops=[]
    for(let u=left;u<=right;u++){
      const col=front.filter(p=>p.u===u)
      if(!col.length)continue
      const h=y(max(...col.map(p=>p.v))),start=x(u-.5),end=x(u+.5)
      tops.push([h,start,end])
      // Receding side and the slender pilasters on this face.
      shape(ink,end-.5,h,end+39,h+17,end+39,194,end,202)
      for(let j=1;j<4;j++)line([end+j*9,h+j*4+5],[end+j*9,202-j*2],'#3e999a70',2)
      c.fillStyle=tint;c.fillRect(start,h,wide+1,202-h)
      line([start+1,h],[start+1,202],'#ffe0a789',2)
      line([start+4,h],[start+4,202],'#89d7c955',1)
      for(const p of col){
        const v=y(p.v),z=x(p.u),w=wide*.5
        if(!p.glass&&p.paint!==shut&&p.paint!==paints.slot){
          line([z-w+4,v+1],[z+w-4,v+1],p.paint===paints.bronze?'#ffce8a9e':'#7bb7b840',1.5)
          continue
        }
        const deep=p.glass,lit=deep?p.lit:p.paint===paints.slot
        const high=v+1,low=v+tall-1,bow=tall*.46
        const arch=(span,color,d)=>{
          c.beginPath();c.moveTo(z-span,low);c.lineTo(z-span,high+bow)
          c.quadraticCurveTo(z-span,high+bow*.35,z,high+d)
          c.quadraticCurveTo(z+span,high+bow*.35,z+span,high+bow)
          c.lineTo(z+span,low);c.closePath();c.fillStyle=color;c.fill()
        }
        const span=min(w*.82,tall*.57)
        arch(span,deep?gold:'#5c8995',0)
        arch(span-2,deep?lit?gold:ink:'#10233e',2)
        if(lit)arch(span-3,deep?chalk:'#ab7046',4)
        const colour=deep?lit?'#bd6439':sea:'#41667a'
        line([z,v+4],[z,low],colour,1.8)
        line([z-span+2,high+bow],[z+span-2,high+bow],colour,1.8)
        line([z-span-2,low],[z+span+2,low],deep?gold:'#598694',deep?3:1.5)
      }
    }
    // Follow changes in the height of the actual cornice.
    for(const [h,start,end] of tops){
      const pitch=h===a?20:7
      c.beginPath();c.moveTo(start-4,h+1)
      c.bezierCurveTo(start+7,h-6,start+wide*.42,h-pitch*.48,start+wide/2,h-pitch)
      c.bezierCurveTo(end-wide*.42,h-pitch*.48,end-7,h-6,end+4,h+1)
      c.closePath();c.fillStyle=ink;c.fill()
      line([start-3,h+1],[end+3,h+1],gold,2)
      if(h===a){
        line([start+wide/2,h-pitch-5],[start+wide/2,h-8],gold,1.8)
        oval(start+wide/2,h-pitch-6,2.5,2.5,chalk)
      }
    }
    for(let k=0;k<3;k++)line([l-4-7*k,203+k*4],[r+4+k*7,203+k*4],k===1?ink:gold,2.8)
    c.restore()
  }
  function clouds(){
    for(const [y,tone] of [[88,'#87c1bf'],[78,'#346c81'],[60,'#1b405a']]){
      c.beginPath();c.moveTo(0,0);c.lineTo(0,y)
      for(let i=0;i<6;i++){
        const x=i*64,r=hash(i,y)*21
        c.bezierCurveTo(x+12,y+12+r,x+45,y+22+r,x+64,y)
      }
      c.lineTo(PW,0);c.closePath();c.fillStyle=tone;c.fill()
    }
    // A curled, still line marks the belly of the cloud.
    c.beginPath();c.moveTo(80,65);c.bezierCurveTo(150,64,153,14,216,38)
    c.bezierCurveTo(252,52,216,89,192,65);c.quadraticCurveTo(180,45,208,51)
    c.lineWidth=3;c.strokeStyle='#a6f1dbb0';c.stroke()
  }
  // Cut a rounded silhouette around the points of the visible stone. Set
  // its lit windows and facets one by one at their own projected centres.
  function broken(q,place,scale){
    const p=q.stones.map(({x,paint})=>[...place(x),paint,x[0]*q.way[0]+x[2]*q.way[1]])
    p.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
    function edge(list){
      const rim=[]
      for(const [x,y] of list){
        while(rim.length>1){
          const [u,v]=rim.at(-2),[a,b]=rim.at(-1)
          if((a-u)*(y-v)>(b-v)*(x-u))break
          rim.pop()
        }
        rim.push([x,y])
      }
      return rim
    }
    const r=scale*q.cell/2
    c.save();c.lineJoin='round';c.lineCap='round'
    c.beginPath()
    for(const [x,y] of [...edge(p),...edge(p.reverse())])c.lineTo(x,y)
    c.closePath();c.strokeStyle=gold;c.lineWidth=2*r+4;c.stroke()
    c.fillStyle=c.strokeStyle=wash(c.createLinearGradient(96,0,273,0),ink,'#225068',ink)
    c.lineWidth=2*r;c.stroke();c.fill()
    p.sort((a,b)=>b[3]-a[3])
    for(const [x,y,paint] of p){
      const lit=paint===paints.slot
      if(lit||paint===shut){
        const w=r*.58,v=y+r*.76
        c.beginPath();c.moveTo(x-w,v);c.lineTo(x-w,y)
        c.quadraticCurveTo(x-w,y-r*.7,x,y-r*.82)
        c.quadraticCurveTo(x+w,y-r*.7,x+w,y)
        c.lineTo(x+w,v);c.closePath()
        c.fillStyle=lit?chalk:ink;c.fill()
        c.lineWidth=1.6;c.strokeStyle=lit?gold:'#72afad';c.stroke()
        line([x-w,y],[x+w,y],lit?'#ca7a41':'#669895',1.4)
        line([x-w-2,v],[x+w+2,v],gold,1.6)
      }else if(paint===paints.bronze){
        const band=min(5,r*.32)
        line([x-r,y],[x+r,y],'#bc6952',band)
        line([x-r,y-band/2],[x+r,y-band/2],gold,1.6)
      }else{
        line([x-r*.89,y+.78*r],[x+r*.89,y+.78*r],'#77aaa580',1.5)
        line([x-r*.89,y+.78*r],[x-r*.89,y-.75*r],'#7fdaac52',1.3)
      }
    }
    c.restore()
  }
  function wake(p,place,a,b){
    const [x,y]=place(p.x),[dx,dy,dz]=p.v
    const u=a*dz-b*dx,v=-dy,d=Math.hypot(u,v)
    if(d<.01){
      for(let i=0;i<3;i++)oval(x,y,48+14*i,56+14*i,i===1?sea:chalk,2)
      return
    }
    c.save();c.translate(x,y);c.transform(u/d,v/d,-v/d,u/d,0,0)
    for(let i=-3;i<=3;i++){
      const n=i*13,tail=-184-16*(i%3)
      c.beginPath();c.moveTo(0,n)
      c.quadraticCurveTo(-90,n*.8,tail,n*1.3)
      c.lineTo(tail+35,n*1.36+2)
      c.quadraticCurveTo(-70,n*.8+2,0,n+3)
      c.fillStyle=i%2?'#fff2b78c':'#fff8ce';c.fill()
    }
    c.restore()
  }
  function figure(a,place,scale,side,kind){
    const {joints:b,x,name}=a,size=scale*a.scale
    // Both kinds of body use their own recorded joints. An arena without
    // a puppet can still lend us the centre, size and direction.
    const bone=(i,u,v)=>b?place([x[0]+a.scale*b[i*3],x[1]+a.scale*b[i*3+1],x[2]+a.scale*b[i*3+2]]):
      [centre[0]+u*size,centre[1]+v*size]
    const centre=place(x),pelvis=bone(0,0,.2),chest=bone(1,0,-.72)
    const head=bone(2,.05,-1.05)
    const shoulders=[bone(3,-.48,-.7),bone(6,.48,-.7)]
    const hands=[bone(5,-.8,.5),bone(8,.84,.3)]
    const feet=[bone(11,-.52,1.85),bone(14,.58,1.87)]
    const dark=ink,edge=name==='Oro'?'#ffca68':'#a7fae2'
    const boneLine=(u,v,d,wash=dark)=>line(u,v,wash,size*d)
    c.lineCap='round'
    for(const i of [0,1]){
      const sign=i*2-1,hip=bone(9+i*3,.26*sign,.2),knee=bone(10+i*3,.35*sign,1.05)
      const toe=[feet[i][0]+size*.28*side,feet[i][1]+size*.04]
      boneLine(hip,knee,.48);boneLine(knee,feet[i],.36);boneLine(feet[i],toe,.39)
      boneLine([knee[0]+size*.12,knee[1]],[feet[i][0]+size*.13,feet[i][1]],.046,edge)
      const elbow=bone(4+i*3,.74*sign,-.18)
      boneLine(shoulders[i],elbow,.42);boneLine(elbow,hands[i],.34)
      oval(...hands[i],size*.21,size*.22,ink)
    }
    boneLine(pelvis,chest,1.04);boneLine(...shoulders,.64);boneLine(chest,head,.54)
    const r=(a.kind==='reemy'?.78:.61)*size,hx=head[0],hy=head[1]-r*.59
    oval(hx,hy,r*.96,r*1.08,dark)
    if(a.kind==='reemy'){
      // Locks cut into the rim of Reemy’s silhouette, a guitar on the back.
      for(let k=-3;k<=3;k++){
        const x=hx+r*k*.32
        c.beginPath();c.moveTo(x,hy-.33*r)
        c.quadraticCurveTo(x+r*(k*.10-.42*side),hy+.15*r,x+r*(.13*k-.28*side),hy+r*(.74+.36*(k%2)))
        c.strokeStyle=ink;c.lineWidth=r*.27;c.stroke()
      }
      const a=[pelvis[0]-size*.31*side,pelvis[1]+size*.29]
      boneLine(a,[chest[0]+size*.62*side,chest[1]-.04*size],.14,'#ad522d')
      oval(...a,.38*size,.45*size,gold);oval(...a,.15*size,.16*size,ink)
    }else if(a.kind==='oro'){
      shape(gold,hx-.94*r,hy-.38*r,hx-1.05*r,hy-1.7*r,hx-.4*r,hy-r,hx,hy-1.84*r,hx+.48*r,hy-r,hx+r,hy-1.72*r,hx+.88*r,hy-.38*r)
    }
    c.beginPath();c.arc(hx,hy,r,-2.67,-.38)
    c.lineWidth=max(1,r*.09);c.strokeStyle=gold;c.stroke()
    oval(hx+r*.5*side,hy+.14*r,.17*r,.076*r,edge)
    if(kind==='guard'||kind==='mirror')oval(...hands[1],size*.9,size,sea,2.8)
  }
  function draw(q,ready){
    if(ready){c.putImageData(ready,0,0);return image}
    const {way:[a,b],at,cast,kind,rain}=q
    c.clearRect(0,0,PW,PH);c.save()
    frame(2);c.clip()
    const cool=rain&&kind==='storm'||kind==='mirror'||kind==='rescue'||kind==='calm'||kind==='home'
    c.fillStyle=cool?wash(c.createLinearGradient(0,0,0,202),'#142d4e','#378497','#96dfbc','#f9ce70'):
      wash(c.createLinearGradient(0,0,0,195),'#4b304f','#c65c49','#ffad58','#ffe0a1')
    c.fillRect(0,0,PW,PH)
    const air=skyward.has(kind),safe=kind==='rescue'||kind==='lead'
    const far=cast.length?max(0,...cast.map(p=>abs(b*(p.x[0]-at[0])-a*(p.x[2]-at[2])))):0
    let scale=min(air?38:33,150/(far+1.7))/max(1,cast[0]?.scale??1)
    let centre=192,high=safe?186-(at[1]-q.ground)*scale:air?101:119
    const place=([x,y,z])=>[centre+((z-at[2])*a-(x-at[0])*b)*scale,high-(y-at[1])*scale]
    if(q.stones?.length){
      let l=Infinity,r=-Infinity,u=-Infinity,d=Infinity
      const fit=([x,y,z],w,h)=>{
        const side=(z-at[2])*a-(x-at[0])*b
        l=min(l,side-w);r=max(r,side+w);u=max(u,y-at[1]+h);d=min(d,y-at[1]-h)
      }
      for(const p of q.stones)fit(p.x,q.cell/2,q.cell/2)
      for(const p of cast)fit(p.x,1.7*p.scale,2.2*p.scale)
      scale=min(33,248/(r-l),151/(u-d))
      centre-=scale*(l+r)/2;high=119+scale*(u+d)/2
    }
    const floor=min(238,high+(at[1]-q.ground)*scale)
    if(kind==='storm')clouds()
    else{
      oval(centre,111,100,100,'#fff4bc4d',1.8);oval(centre,111,83,83,'#fff5c480',3)
      oval(centre,111,76,76,cool?'#c1ffda':'#fff2b7')
      for(let i=-6;i<=6;i++)line([centre,137],[centre+52*i,0],'#fff4b34d',2.6)
    }
    skyline(q.horizon,true,cool);skyline(q.near,false,cool)
    c.fillStyle=wash(c.createLinearGradient(0,164,0,247),cool?'#286373':'#a35a4c',ink)
    c.fillRect(0,186,PW,72)
    for(let i=0;i<24;i++){
      const x=centre+(hash(i,5)-.5)*(q.ground?154:324),y=187+hash(i,3)*65
      line([x,y],[x+11+hash(i,2)*29,y],i%4?'#ffc5788a':'#fdf6c2b5',1.7)
    }
    if(q.front)house(q.front)
    if(q.stones?.length)broken(q,place,scale)
    if(kind==='storm')for(let i=0;i<14;i++){
      const x=28+hash(i,18,q.tick)*328,y=192+hash(i,13,q.tick)*35,r=8+hash(i,3)*12
      oval(x,y,r,r*.22,sea,1.7);oval(x,y,r*.38,r*.1,chalk)
      line([x-1,y-4],[x+2,y-12],chalk,2)
    }
    if(rain)for(let i=0;i<79;i++){
      const x=8+hash(i,7,q.tick)*PW,y=hash(i,11,q.tick)*PH
      line([x,y],[x-5,y+10+i%11*1.7],cool?'#d6fff4b2':'#fff9bb68',i%4?1:2.2)
    }
    const swift=(kind==='record'||kind==='sonic')&&cast[0]?.v
    if(swift)wake(cast[0],place,a,b)
    if(kind==='splash'||kind==='touch'||air&&!swift){
      for(let i=0;i<4;i++)oval(centre,floor+1,28+27*i,3+i*3,i%2?chalk:sea,i===2?4:1.7)
    }
    if(air&&!swift){
      for(let i=-3;i<=3;i++)line([183+i*19,floor-3],[194+i*26,60+abs(i)*19],i%2?'#fff0a995':'#fff9bf94',2)
    }
    if(safe)for(const p of cast){
      const [x]=place(p.x)
      oval(x,186,scale*p.scale,2.8,ink)
      line([x-scale*p.scale*1.2,188],[x+scale*p.scale*1.2,188],gold,1)
    }
    for(const v of q.beams){
      const from=place(v.from),to=place(v.from.map((p,i)=>p+v.dir[i]*v.head))
      c.lineCap='round'
      line(from,to,'#98ffeb4c',26);line(from,to,sea,15);line(from,to,chalk,6)
      oval(...to,4,4,chalk)
    }
    for(let j=cast.length-1;j>=0;j--){
      const p=cast[j]
      const side=(p.face?.[2]??0)*a-(p.face?.[0]??0)*b>0?1:-1
      figure(p,place,scale,side,j===0?kind:null)
    }
    if(kind==='seam'||kind==='hit'||kind==='clash'||kind==='mend'){
      const x=centre,y=high,r=kind==='seam'?70:34
      for(let i=0;i<4;i++){
        const d=i*PI/4
        c.save();c.translate(x,y);c.rotate(d)
        shape(chalk,-r,0,0,-6,r,0,0,6);c.restore()
      }
    }
    c.restore()
    frame(2);c.strokeStyle=gold;c.lineWidth=4;c.stroke()
    frame(8);c.strokeStyle='#ffefb5b0';c.lineWidth=1.35;c.stroke()
    return image
  }
  return {draw}
}
