// A stranger's status flag cannot widen an unlinked flight.
export const cases=Object.freeze({keep_pair:(link,units)=>Number(units/4<=(link===1?25:14))})
