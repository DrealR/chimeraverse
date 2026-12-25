// Turning round. A body that is asked to look the other way turns, it does not wait.
//
// The fight mixes the way you look a little toward the way you want to look, every step. That is a good turn up to a quarter round.
// Past it the two begin to cancel, and exactly behind you they cancel whole: you flew backwards for about a second and then whipped round.
// Rule: what lies more than a quarter behind is reached by way of the quarter, on the shorter side. So a big turn runs at the fastest speed the mix ever had,
//       and up to a quarter nothing is different.
// Rule: exactly behind you is always the same side. Nothing is thrown for it.
const {hypot}=Math
export const EVEN=.02 // this close to exactly behind (about a degree) both ways are as short, and you turn to your right
export function toward(face,want){
  const h=hypot(face[0],face[2]),w=hypot(want[0],want[2]);if(h<.1||w<1e-9||face[0]*want[0]+face[2]*want[2]>=0)return want
  const side=[-face[2]/h,face[0]/h],off=(side[0]*want[0]+side[1]*want[2])/w,s=off<-EVEN?-w:w
  return [side[0]*s,want[1],side[1]*s]
}
