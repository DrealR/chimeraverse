// The pen follows the already travelled path. The root is the stroke at
// the leading edge. Depth is along the flight, so it reads from either side.
import {add} from './law.mjs'
import {spin} from '../pose.mjs'
import {marks} from '../flesh/sculpt.mjs'
import {side,gap,edge as rim,born,forked,remaining,HOLD} from './paths.mjs'
const {sin,cos,PI,min,max,sqrt,ceil,abs,floor}=Math
const TAU=2*PI
const hue={
  wind:[.32,1,.75],water:[.11,.63,1],fire:[1,.26,.062],stone:[1,.59,.23],
  light:[1,.9,.42],dark:[.52,.28,1],time:[.34,.66,1],sound:[1,.26,.62],
  thread:[1,.47,.38],seed:[.48,1,.21],breath:[.64,.81,.92]
}
const gold=[1,.73,.31],milk=[.9,.97,1]
const blend=(a,b,w)=>[0,1,2].map(j=>a[j]+(b[j]-a[j])*w)
const smooth=t=>t>=1?1:t<=0?0:t*t*(3-2*t)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]

// Six connected cubic curves. The two round sides get double the
// samples. A multiple of eight keeps all three tips on a quiet phone.
const flame=[
  [0,-.96, -.79,-.9, -.93,-.14, -.63,.38],
  [-.63,.38, -.61,.17, -.43,.03, -.30,.02],
  [-.30,.02, -.48,.52, .09,.76, -.08,1.13],
  [-.08,1.13, .37,.88, .53,.39, .34,.09],
  [.34,.09, .47,.13, .61,.37, .57,.54],
  [.57,.54, .98,-.11, .73,-.97, 0,-.96]
]

// A single continuous path for each root, in its own turning frame. The
// nib starts and ends narrow, with a little extra light along the curve.
const stroke={
  wind(t,a,v){
    const b=a*1.36+v,r=1.04-.9*t
    return [cos(b)*r,sin(b)*r,-1.36+1.72*t]
  },
  water(t,a,v){
    const h=abs(cos(a*.5))
    return [sin(a)*(.56+.21*h),1.04-2*Math.pow(h,1.26),.18*sin(a*1.5)+.09*cos(a*2+v)-.13]
  },
  fire(t,a,v){
    const j=t*8,k=j<2?j*.5:j>6?j*.5+2:j-1
    const i=min(5,floor(k)),p=flame[i],s=k-i,b=1-s
    const c=b*b*b,d=3*b*b*s,e=3*b*s*s,f=s*s*s
    const h=c*p[1]+d*p[3]+e*p[5]+f*p[7]
    const flick=max(0,h)*sin(4.7*h+v*1.71)
    return [c*p[0]+d*p[2]+e*p[4]+f*p[6]+.14*flick,h,.17*cos(3*a-v)+.16*flick-.12]
  },
  ember(t,a,v){
    const h=1-abs(cos(a*.5))
    return [.43*sin(a)+.24*sin(h*6+v)*h,1.95*h-1.24,.21*sin(a+v)]
  },
  stone(t,a,v){
    const k=floor((a+.38)*5/TAU)
    const r=.76/cos(a+.38-(k+.5)*TAU/5)
    return [r*cos(a),r*sin(a),.32*sin(3*a+v)]
  },
  light(t,a){
    const c=cos(a),s=sin(a)
    return [c*c*c*1.12,s*s*s*1.12,.3*cos(a*4)]
  },
  dark(t,a){
    // The two sides share tips. The inner edge bites into the outer arc.
    return [.47-.84*abs(cos(a))+(cos(a)>0?.54:0)*Math.pow(cos(a),2),sin(a),.14*cos(a)]
  },
  sound(t,a,v){
    const x=2*t-1
    return [1.1*x,.79*sin(3*a+v)*sin(t*PI),.35*cos(a*2)]
  },
  time(t,a,v){
    return [.68*sin(a*2),.94*cos(a),.39*sin(a+v*.3)]
  },
  thread(t,a,v){
    const b=a*2+v
    return [sin(b)*.57,cos(b)*.57,t*2.15-1.64]
  },
  seed(t,a,v){
    const r=.3+.68*Math.pow(sin(a*1.5),2)
    return [r*cos(a),r*sin(a),.4*cos(3*a+v)-.19]
  },
  breath(t,a){
    return [cos(a)*t*.8,sin(a)*t*.8,-.9*t]
  }
}

function flight(q,opts,cap){
  const {lag,eye,phone,calm,pen,puppets}=opts
  const held=q.heldBy>=0,age=q.age,d=q.dir,{root,second,verb,tiny}=q.form
  const body=age<.17&&puppets?.[q.by]
  let x=blend(q.prev,q.x,lag)
  if(body?.head&&body.kind&&!q.turns){
    const lip=add(body.head.at,spin(body.head.q,marks(body.kind).mouth),body.size??1)
    x=blend(lip,x,smooth(age/.17))
  }
  const far=gap(eye,x)
  const fade=remaining(held?HOLD-q.hold:q.life-age)*smooth((far-.18)/1.85)*(1-smooth((far-360)/360))
  if(fade<.002||cap<1)return
  const birth=born(q),t=calm?0:age
  const c=hue[root],edge=second?hue[second]:blend(c,milk,.26)
  const opened=forked(q)
  const paid=sqrt(min(1,q.energy/1.6e6)),lit=fade*(calm?.63:1)*(.44+.56*paid)*(.24+.76*birth)*(q.branch?opened:1)
  const radius=max(.01,rim(q))
  const w=min(radius,far*.32),nib=min(.23,max(.018,w*(q.form.marks.includes('sharp')?.037:.063),far*(phone?.00218:.00112)))
  const right=side(d),up=cross(right,d)
  const angle=calm?0:(root==='thread'||root==='wind'?t*2.3:.13*sin(t*2.4))
  const r=add(right.map(k=>k*cos(angle)),up,sin(angle)),u=cross(r,d)
  const local=(a,b,z=0)=>[
    x[0]+w*(a*r[0]+b*u[0]+z*d[0]),
    x[1]+w*(a*r[1]+b*u[1]+z*d[1]),
    x[2]+w*(a*r[2]+b*u[2]+z*d[2])]
  let left=cap
  const line=(a,b,width,kind,col,k)=>{
    if(left<=0||k<.002||width<.001)return
    const j=k*lit
    pen.glow(a,b,width,kind,j*col[0],j*col[1],j*col[2])
    left--
  }
  const highlight=q.fresh&&!tiny?smooth(age/.14)*(1-smooth((age-.21)/.67)):0
  const veil=verb==='hide',litRadius=max(.09,min(w*1.9,far*.48))
  if(!q.branch&&opened<1)line(x,x,min(far*.48,q.whole*1.9),0,c,.21*(1-opened))
  line(x,x,litRadius,0,c,veil?.23:.39)
  line(x,x,max(w*.27,nib*2.1),0,edge,veil?.45:1.36)
  if(opts.lamps>0&&!tiny&&far<100&&lit>.03){
    pen.lamp?.(x,min(94,4+q.energy*.000028)*lit*(1+.38*highlight),c)
    opts.lamps--
  }
  if(q.hand){
    // The palm is an offset on the current pose. Show where the thread
    // meets it, including the frames when the guard turns under the word.
    const p=puppets?.[q.heldBy],palm=p?.at&&p.palm?add(p.at,p.palm):q.hand
    line(x,palm,.86*nib,0,gold,.68)
  }
  if(held&&q.intent&&left>=6){
    // Two curved strands gather at the point where this throw will go.
    // Give even a crowded phone enough pen for both sides and the root.
    const open=smooth(q.hold/.16),steps=min(calm?5:8,floor((left-4)/2))
    const tip=q.intent,across=side(tip),lift=cross(across,tip)
    const reach=min(far*.36,w*(1.1+1.83*open))
    for(const sign of [-1,1]){
      let p=add(x,tip,-w*.72)
      for(let j=1;j<=steps;j++){
        const h=j/steps,bow=sin(PI*Math.pow(h,.78))
        const along=add(x,tip,-w*.72+(reach+w*.72)*h)
        const end=add(add(along,across,sign*w*.78*bow),lift,w*(.27+.62*sign)*bow)
        line(p,end,nib*(1.2-.61*h),4,gold,open*(.52+.49*h))
        p=end
      }
    }
    if(left>4)line(add(x,tip,reach),add(x,tip,reach),nib*3.9,0,gold,1.7*open)
  }
  if(q.thread)line(x,q.thread,.5*nib,0,edge,1.18)
  // A bent word trails its old path. Keep the long line thin near a lens.
  const tail=q.tail,knots=min(tail.length,ceil(cap*.17),phone||calm?5:11)
  let b=x
  for(let k=1;k<=knots;k++){
    const z=k/knots,a=tail[tail.length-ceil(z*tail.length)]
    if(gap(b,a)>.04)line(a,b,nib*(1.16-.71*z),far>9?5:0,edge,(1-.9*z)*.61)
    b=a
  }
  if(!left)return
  // Reserve the face of a field before spending strokes on a second
  // outline. Its edge must not pop in as the first gold highlight fades.
  if(!held&&(veil||verb==='hold'||verb==='grow')&&left>=19){
    const steps=calm||left<34?6:10
    const curl=root==='wind'&&verb==='hold',rise=smooth(age/.32)
    for(const sign of [-1,1]){
      let p
      for(let j=0;j<=steps;j++){
        const h=j/steps,a=PI*h
        let i,v,z
        if(curl){
          // Both streams climb in the plane of the real updraft even
          // while the smaller spiral in the middle is turning.
          i=sign*(.33+.58*sin(a)+.1*sin(2*a+t*1.7))
          v=-.87+1.91*h
          z=-.69+1.36*h+.35*sin(2*a+t*.83)
        }else if(veil){
          i=sign*1.02*sin(2.46*h)
          v=1.03*cos(2.46*h)
          z=-.63*h+.19*sin(a+t)
        }else if(verb==='grow'){
          i=sign*1.04*sin(a)
          v=.86*cos(a)
          z=.61*cos(a)
        }else{
          i=sign*(.49+.56*sin(a))
          v=.91*cos(a)
          z=-.19*cos(2*a+t)
        }
        const here=add(add(add(x,right,i*w),up,v*w),d,z*w)
        if(p)line(p,here,nib*(1.2+.69*sin(a)),0,edge,rise*(.24+.36*sin((j-.5)*PI/steps)))
        p=here
      }
    }
  }
  const room=left,detail=calm?26:phone?34:42
  const reserve=(second&&room>=18?8:0)+(highlight>.015&&room>=12?4:0)
  let n=min(detail,max(5,floor(room*(calm?.82:.56))),max(8,ceil(18+132*w/far)),room-reserve)
  if(root==='fire'&&n>=8)n-=n%8
  if(root==='water'&&n>=8)n-=n%2
  // The little echo inside a root is the colour of the second word.
  function write(size,offset,turn,segments,col,fine,k,name=root){
    const C=cos(turn),S=sin(turn),points=stroke[name]
    let prev=null
    for(let j=0;j<=segments&&left;j++){
      const a=j/segments
      const [i,h,z]=points(a,TAU*a,t*1.52)
      const p=local(size*(C*i-S*h),size*(C*h+S*i),size*z+offset)
      if(j){
        const press=.39+.61*sin((j-.5)*PI/segments)
        // A glow with a cut end keeps bright beads off every joint.
        line(prev,p,nib*press*fine,far>=13?6:4,col,k*(.52+.48*press))
      }
      prev=p
    }
  }
  write(1,0,0,n,c,1,phone?1.03:.91)
  if(!left)return
  if(highlight>.015){
    const arc=min(calm?4:11,max(0,left-(second&&room>=18?8:0)))
    for(let j=0,p;j<=arc&&arc;j++){
      const a=(calm?.78:age*3.2)+j*PI*(calm?.56:1.31)/arc,h=1.15-.53*j/arc
      const here=local(h*cos(a),h*sin(a),j/arc-.65)
      if(p)line(p,here,nib*.58,4,gold,.91*highlight*sin(PI*(j-.5)/arc))
      p=here
    }
  }
  if(!tiny&&left>=6&&(second||root==='fire'||root==='water'||!calm&&left>=13)){
    const back=root==='sound'||root==='wind'||root==='thread'||root==='dark'
    const size=second?.51:root==='dark'?.38:root==='sound'?.78:.54
    const points=min(max(second?16:8,ceil(n*.73)),left)
    if(root==='water'&&!second){
      // A little line of foam follows the low lip of the drop.
      for(let j=0,p;j<=points;j++){
        const a=j/points*1.58-.13
        const here=local(.52*sin(a),-.22-.44*cos(a),.09+.08*sin(a*2+t))
        if(p)line(p,here,nib*.65,4,milk,.93*sin(PI*(j-.5)/points))
        p=here
      }
    }else{
      const hue=!second&&root==='fire'?blend(c,gold,.78):edge
      const twist=second?-angle:root==='wind'||root==='thread'?PI:root==='dark'?-.18:.11
      const inner=second??(root==='fire'?'ember':root)
      const count=inner==='fire'&&points>=8?points-points%8:points
      write(size,back?-.42:.1,twist,count,hue,.74,second?1.07:.78,inner)
    }
  }
  if(!left||tiny)return
  if(!calm&&birth>.1){
    // Motes share the speed and frame of their word.
    for(let j=0;j<min(6,n/3)&&left;j++){
      const a=t*1.87+j*2.4,k=.63+.39*sin(j*4.8+t),p=local(cos(a)*k,sin(a)*k,-.66+.49*cos(j*1.7+t))
      line(p,p,nib*(1.2+.35*sin(j+t)),0,edge,.91)
    }
  }
}
function traces(r,{pen,eye,calm},cap){
  const far=gap(r.at,eye),t=r.age/r.life,heat=r.kind==='steam'
  const k=(1-smooth(t))*smooth((far-.18)/2)*(calm?.47:1)*(1-smooth((far-320)/240))
  if(k<.004||cap<1)return
  const c=heat?[.64,.83,.97]:hue[r.root],d=r.dir,right=side(d)
  const w=max(.05,min(r.r,far*.21)),tail=r.tail
  const x=heat?add(r.at,[0,1,0],w*t*1.65):r.at
  const line=(a,b,width,color,n)=>pen.glow(a,b,width,0,...color.map(v=>v*n*k))
  line(x,x,w*(.85+t),c,.37)
  const n=min(cap-1,calm?3:heat?9:5)
  for(let j=0;j<n;j++){
    const h=(j+.5)/n,a=j*2.4
    if(heat){
      const p=add(add(add(x,[0,1,0],w*(h-.4)),right,w*cos(a+t)*(.28+t)),d,w*sin(a+t)*.47)
      line(p,p,w*(.28+.39*h),c,.32)
    }else if(tail.length){
      const p=tail[ceil(h*tail.length)-1]
      line(p,blend(p,r.at,.12),w*.086,c,h*.69)
    }
  }
}
export function drawWords(pen,book,{lag=1,eye=[0,0,0],calm=false,phone=false,puppets}={}){
  if(!book?.air.length&&!book?.traces.length)return
  const opts={pen,puppets,lag:max(0,min(1,lag)),eye,calm,phone,lamps:phone?2:4}
  const pool=phone?300:480
  const spent=min(floor(pool*.32),book.traces.length*10)
  const each=min(calm?46:phone?66:96,floor((pool-spent)/max(1,book.air.length)))
  for(const q of book.air)flight(q,opts,each)
  const rest=floor(spent/max(1,book.traces.length))
  for(const q of book.traces)traces(q,opts,rest)
}
