// What the law says, as light: the field round a body, two coils it leaves in the air, and the body itself smeared along the way it really came.
import {soft,swift,size,egg,skin,wall,dented,angle} from './law.mjs'
const {min,max,hypot,sin,cos,PI,floor}=Math
const plus=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=(v,d=[0,1,0])=>{const l=hypot(...v);return l>1e-5?[v[0]/l,v[1]/l,v[2]/l]:d}
export const KEEP=.42,FIELDS=7,COILS=5,NEAR=95
const STRANDS=[.95,.5,0,-.5,-.95]
export function makeSeen({calm=false,phone=false}={}){
  const way=new Map() // who: {past:[{x,t,o}], o, on}
  function follow(i,x,t){let w=way.get(i);if(!w)way.set(i,w={past:[],o:0,on:0});const l=w.past[w.past.length-1]
    if(l){const d=hypot(...sub(x,l.x));if(d>45||t<l.t){w.past.length=0}else{if(t-l.t<.004)return w;w.o+=d}}
    w.past.push({x:[...x],t,o:w.o});while(w.past.length>2&&t-w.past[0].t>KEEP)w.past.shift();return w}
  return {
    draw(view,{fighters,body,hue,eye,follow:me=-1,time,dt=0,line:drawn=true}){ // drawn: the edge as a line, for a machine that has no field of force (games/shield)
      const near=[];for(const f of fighters){if(f.out||f.within>=0)continue;const x=body(f.i),d=hypot(...sub(x,eye)),w=follow(f.i,x,time);if(d<NEAR*2.2)near.push({f,x,d,w,v:hypot(...f.v),m:f.mass*(f.size??1)})}
      near.sort((a,b)=>a.d-b.d);let fields=0,coils=0
      for(const q of near){const {f,x,d,w,v}=q,c=hue(f.i),k=swift(v),e=egg(size(f.mass),v),dents=[],to=unit(f.v,[0,0,1])
        for(const p of near){if(p===q)continue;const o=sub(p.x,x),l=hypot(...o);if(l>9||l<.05)continue;const n=[o[0]/l,o[1]/l,o[2]/l],pe=egg(size(p.f.mass),p.v),hit=wall(l,skin(e,dot(n,to)),skin(pe,-dot(n,unit(p.f.v,[0,0,1]))),q.m,p.m);if(hit)dents.push({n,...hit})}
        const press=dents.reduce((s,p)=>max(s,p.press),0),want=f.down>.3?0:max(k,soft(press*2.2),f.i===me?.22:0);w.on+=(want-w.on)*(1-Math.exp(-dt*7))
        // The body, exposed for as long as an eye does it. It begins behind the back and never lies over somebody.
        if(k>.02&&!calm&&d<NEAR){const past=w.past,n=past.length,up=unit(cross(cross(to,[0,1,0]),to),[0,1,0]),long=.07+.09*k,rows=phone||d>45?[STRANDS[1],STRANDS[3]]:STRANDS
          for(const s of rows)for(let j=n-1;j>0;j--){const a=past[j],b=past[j-1],age=time-a.t;if(age>long)break;if(hypot(...sub(a.x,x))<1.1)continue;const u=1-age/long,g=.6*k*u*u;view.glow(plus(b.x,up,s),plus(a.x,up,s),.3+.16*u,5,c[0]*g,c[1]*g,c[2]*g)}}
        // Two coils, one from above and one from below. They stay where they were made and widen, like a wave on water.
        if(k>.1&&!calm&&coils<(phone?1:COILS)&&d<NEAR){coils++;const past=w.past,n=past.length,side=unit(cross([0,1,0],to),[1,0,0]),up=cross(to,side)
          for(const arm of [0,1]){const h=arm?[.35*c[0]+.12,.35*c[1]+.38,.35*c[2]+1.05]:[c[0]*.8+.35,c[1]*.75+.12,c[2]*.7];let was=null
            for(let j=0;j<n;j++){const p=past[j],u=1-(time-p.t)/KEEP,far=hypot(...sub(p.x,x));if(u<=0||far<1.6)continue
              const r=e.side*(.95+.9*(1-u)),many=j?max(1,min(5,Math.ceil((p.o-past[j-1].o)/2.2))):1
              for(let z=1;z<=many;z++){const m=z/many,l=j?past[j-1]:p,o=l.o+(p.o-l.o)*m,a=angle(o,arm),at=plus(plus([l.x[0]+(p.x[0]-l.x[0])*m,l.x[1]+(p.x[1]-l.x[1])*m,l.x[2]+(p.x[2]-l.x[2])*m],up,cos(a)*r),side,sin(a)*r)
                if(was){const g=k*u*(1-u)*4*.75;view.glow(was,at,.045+.07*u,5,h[0]*g,h[1]*g,h[2]*g)}was=at}}
          }}
        // The field: its edge, the way one sees a soap bubble. A clear line outside and a breath of colour inside.
        // Where two press each other flat the clear line goes and only the soft breath stays, brighter: a straight bright line beside a body is a stick.
        if(drawn&&w.on>.03&&fields<(phone?2:FIELDS)&&d<NEAR){fields++;const look=unit(sub(x,eye),[0,0,1]),a=unit(sub(to,look.map(t=>t*dot(to,look))),unit(cross(look,[0,1,0]),[1,0,0])),b=cross(look,a),n=phone||d>40?18:d>16?30:46,fade=w.on*(1-soft((d-NEAR*.6)/(NEAR*.4))),pts=[]
          for(let j=0;j<=n;j++){const t=j/n*2*PI,g=[0,1,2].map(z=>a[z]*cos(t)+b[z]*sin(t)),r=dented(skin(e,dot(g,to)),g,dents);pts.push([g,r,dents.some(p=>dot(g,p.n)>.05&&r>=p.at/dot(g,p.n)-.02)])}
          for(let j=1;j<=n;j++){const [g0,r0,h0]=pts[j-1],[g1,r1,h1]=pts[j],flat=h0||h1,s=fade*(.75+.25*cos(j/n*4*PI+1)),line=s*(flat?.12:1),band=s*(flat?1+2.2*press:1),wide=max(.022,d*.0013)
            view.glow(plus(x,g0,r0),plus(x,g1,r1),wide,5,(c[0]*.75+.22)*line,(c[1]*.75+.22)*line,(c[2]*.75+.26)*line)
            view.glow(plus(x,g0,r0*.93),plus(x,g1,r1*.93),.17*e.R/1.75,5,c[0]*.13*band,c[1]*.13*band,c[2]*.14*band)}}
      }
      return {fields,coils}
    },
    get ways(){return way}
  }
}
