// A matching watch needs a complete tick series, a distinct venue,
// a result and agreement with it. An independent end mark earns the next grade.
export const cases=Object.freeze({replay_grade:(flags,conflict)=>
  conflict||flags>31||(flags&15)!==15?0:1+Number(!!(flags&16))})
