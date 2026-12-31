// The beam keeps the same width from the hand to its front.
// It is round at both ends, it ends by growing dark, and it never grows thin. The picture only: no number of the fight is another one.
//
// Rule: more power is a wider beam. A full shot is as wide all the way as it used to be at its widest place, so the view past it stays as free as it was. Nothing gets thicker than MOST.
// Rule: it is never a ball. While it is still short it is at most half as thick as it is long, so it does not swallow the one who throws it.
const {min,max,sqrt}=Math
export const MOST=3.72   // m from the middle to the edge
export const WAVE=1.6    // m for a shot of one price; the edge goes with the root of what was paid, so every square metre carries the same
export const SLIM=.24    // of its length
export const fits=(r,far)=>min(r,MOST,max(.02,SLIM*far))
const paid=b=>{const k=b.wide??1;return sqrt((b.big??1)/k)*k} // as grown.mjs has it: the same power out of a wide body is wider
const loud=b=>b.bigLight?1+.9*min(1,(b.bigJ??b.energy/2.4)/3.4e7):1 // where somebody gives all they have, the piece big-light draws it this much wider
export const ofThrown=(b,far)=>fits(WAVE*paid(b)*(b.how?.wide??1)*loud(b),far)
export const ofPour=(flow,wide,far)=>fits((1.05+1.6*min(1.2,max(0,flow)))*wide,far)
export const ofLine=(thick,far)=>fits(min(2.07*thick,.41+1.545*thick),far)   // one side of a clash, before it breaks. One and a half times the light still shows as a wider beam under MOST
export const ofColumn=(w,far)=>fits(1.4*w,far)          // and after: w is what column.mjs makes of the watts
// Whoever hands over a light without saying how wide it is gets this one: what that light grew to before, all the way along.
export function widthOf({kind,w,clash,fine,b}){
 return kind==='world'?0:clash?ofColumn(w,b):fits(fine?1.34*w:kind==='full'?1.34*w:kind==='quick'?2.1*w:w+min(w,.5+.13*w),b)
}
// Which ends are round: 1 at the hand, 2 at the front. 4: flat at the front, where two beams press on each other (liveHold).
export const endsOf=q=>q.ends??(q.liveHold?5:3)
// The tail of a shot runs after its front. It stops where the two round ends touch, and there the light goes out: it never shrinks to a point.
export const tailOf=(start,far,r)=>max(0,min(start,far-2*r-.001))
// The same rod from plain bars, for a card without the round light: out of the palm, one width, one round end.
export const barsOf=(far,r)=>{const z=max(r,far-r);return [{s:min(.4,z*.5),w:min(.4,r)},{s:min(r,z*.9),w:r},{s:z,w:r}]}
