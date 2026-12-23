// A press that has nothing to hold yet still shows: the free hand goes out toward the one it means.
// Rule: this only moves the drawn arm. Whether anybody is caught is for the law to say (match.mjs).
export function makeReach(){
  const was=[{},{}]
  return (m,i,person)=>{const d=m.deeds[i],w=was[i],n=(d.grab??0)+(d.hurl??0);if(n>(w.n??0)){const f=m.s.f[i],o=m.s.f[m.aim(i)],v=o?o.x.map((q,k)=>q-f.x[k]):f.face,l=Math.hypot(...v)||1;person.reach(f.x.map((q,k)=>q+v[k]/l*1.6+(k===1?.5:0)))}w.n=n}
}
