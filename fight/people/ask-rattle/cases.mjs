// What somebody answers. Written before the rule, and never read from it.
// `act` is what was said (words.mjs): 0 a wish, 1 fight, 2 stop, 3 go, 4 who, 5 what, 6 yes, 7 no, 8 hello, 9 come with me, 10 goodbye, 11 what can you do.
// `facts` is everything that is so just now: 64 they cannot or will not, 32 somebody else who plays has to say yes, 16 a question stands open between you,
//   8 you are at it together already, 4 that place is there, 2 you are in it.
// 0 it is kept as a wish, 1 they say something, 2 no, with a reason, 3 it is not there yet: they say so and it is kept as a wish, 4 it ends, 5 the other one is asked, 6 it begins.
export const cases=Object.freeze({
  reply(act,facts){
    const has=n=>Math.floor(facts/n)%2===1,no=facts>=64
    switch(act){
      case 1:case 9:return no?2:has(8)?1:has(32)&&!has(16)?5:6
      case 2:return has(8)||has(16)?4:1
      case 3:return no?2:!has(4)?3:has(2)?1:6
      case 6:return !has(16)?1:no?2:6
      case 7:return has(16)?4:1
      case 10:return 4
      case 4:case 5:case 8:case 11:return 1
      default:return 0
    }
  },
  // A blow in a friendly fight. `how` the other one stands: 0 open, 1 with the guard up, 2 still reeling. `far`: decimetres between them. 0 nothing, 1 it is stopped, 2 it touches.
  touch(how,far){if(far>55)return 0;return [2,1][how]??0},
  // Is it decided? Three touches when it is one against one, two more for every one more on the bigger side, three at the most.
  over(score,side){const n=[3,3,5,7][Math.min(3,side)];return score>=n?1:0}
})
