// Who holds what in the thirty (keeper: Ra). Facts only: one row per seat, no deciding code.
// light: a blade of light. Exactly one seat has one, so everybody can see whose it is.
// reach: how much of the way to the place a blow lands the thing itself fills. The stroke through the air shows the rest.
// kept: who carried the right thing before there was a table keeps it in that hand, at that angle, drawn by figures.mjs as it always was.
// Only the blade of light in the right hand is gone, so the blow of the Creature and of Scheherazade comes from a bare hand.
// The round carries the number of the table as `gear`: 0 is before there was one (every hand a blade of light), 1 is this one, seen only.
export const AIR=1 // the table in the main view when nobody asks for another
export const TABLES=Object.freeze([0,1])
const row=(who,thing,reach=1,light=false,kept='')=>({who,thing,reach,light,kept}),ARM=who=>row(who,'arm',.86)
export const KIT=Object.freeze([
 row('Kestrel','stick'),row('Deji','stone'),row('your own','palm'),
 ARM('machine'),ARM('machine'),ARM('machine'),ARM('machine'),ARM('machine'),
 row('Kite','light',1,true),row('Axle','staff'),row('Mica','sticks',.86),row('Halo','palm',.86),
 row('Chai','palm'),row('Mei','palm'),row('Ra','palm'),row('own row','palm'),
 ARM('machine'),ARM('machine'),ARM('machine'),
 row('Axle II','hook'),row('Mica II','mirror',.86),row('Halo II','shield',.86),
 row('The Creature','branch',.86,false,'left'),row('Scheherazade','book',.66,false,'left'),row('Beowulf','sword',.86),row('Achilles','spear'),
 row('Nemo','axe',.66),row('Robin Hood','quarterstaff'),row('Monkey King','iron',1,false,'right'),row('The Count','rapier',.86)
].map((r,seat)=>Object.freeze({seat,...r})))
/** What was asked for in the address: a table we have, or the one in the main view. */
export const asked=(params,air=AIR)=>{const n=params?.has?.('gear')?Number(params.get('gear')):air;return TABLES.includes(n)?n:air}
