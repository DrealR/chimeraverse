// How big a thing can get before its own weight brings it down. One number decides almost all of it: strength for weight.
// Real limits, not a promise that anybody will build it. Everything is worked at twice the needed strength.
const G=9.81,SAFE=2
// pull: newtons a square metre can hold. dense: kilograms in a cubic metre. age: when anybody has had it.
// steel: bridge-cable wire, a usual figure. carbon: Toray T1100G data sheet, 7,000 MPa and 1.79 g/cm3.
// nanotube: bundles of centimetres, over 80 GPa counted on the tubes alone (Nature Nanotechnology, 2018); 1.6 g/cm3 is worked back from the
// university's figure for one tube. sheet: one flawless layer of carbon atoms, 130 GPa in a dot a few thousandths of a millimetre wide.
export const STUFF=Object.freeze({
  steel:{pull:1.8e9,dense:7850,age:'now'},carbon:{pull:7e9,dense:1790,age:'now'},
  nanotube:{pull:8e10,dense:1600,age:'lab'},sheet:{pull:1.3e11,dense:2270,age:'far'}})
export const AGES=Object.freeze({now:'You can buy it today',lab:'Somebody has made a piece this strong, smaller than a finger',far:'Allowed by what we know. Nobody has made it this size'})
const RANK=Object.keys(AGES),worth=s=>STUFF[s].pull/STUFF[s].dense/SAFE
// From the ground to where a day takes a day: what a kilogram costs to lift, less what the turning gives back.
const GM=3.986e14,EARTH=6.378e6,TURN=7.2921e-5,HIGH=Math.pow((GM/Math.pow(TURN,2)),(1/3))
const LIFT=GM*(1/EARTH-1/HIGH)-Math.pow(TURN,2)*(Math.pow(HIGH,2)-Math.pow(EARTH,2))/2
export const taper=s=>Math.exp(LIFT/worth(own(STUFF,s))) // how many times fatter the line is at the top than at the ground
const FAT=100 // a line that has to be a hundred times fatter in the middle isn't a line any more
export const SAIL=3.828e26/(2*Math.PI*2.998e8*1.32712e20) // kg a square metre, where sunlight pushes as hard as the Sun pulls
const own=(t,k)=>{if(!Object.hasOwn(t,k))throw new RangeError(`no such thing: ${k}`);return k}
// Held up by strength: the better the stuff, the bigger it gets.
export const KINDS=Object.freeze({
  pendulum:{what:'A clock whose weight hangs on one straight cable',gives:'at the very top of the cable',most:s=>worth(s)/G},
  bridge:{what:'A road hung between two shores',gives:'where the cable meets the tower',most:s=>worth(s)/G*8*.1/Math.sqrt(1+16*.01)},
  ring:{what:'A turning ring you can live inside, as heavy as home',gives:'along the rim, all at once',most:s=>worth(s)/G},
  tether:{what:'A line from the ground to where a day takes a day',gives:'at the top, where it carries the most',most:s=>taper(s)<=FAT?HIGH-EARTH:LINE(s)},
  harp:{what:'A string whose lowest note is the lowest you can hear',gives:'in the middle of the string',most:s=>Math.sqrt(worth(s))/40}})
// Ruled by something else: no stuff makes these easier in the same way, so each has its own sum.
export const swing=long=>2*Math.PI/Math.sqrt(G*(1/long+1/EARTH)) // seconds there and back, on a round world
export const track=speed=>Math.pow(speed,2)/(2*3*G) // metres, never pushing harder than three times your own weight
export const cloud=(load,warmer)=>3*load*288/(1.225*warmer) // least radius in metres for a ball of warm air to lift `load` kg a square metre of skin
export const sail=stuff=>SAIL/STUFF[own(STUFF,stuff)].dense // how thin a sheet must be, in metres, to hang still in sunlight
function LINE(s){let lo=0,hi=HIGH-EARTH;const cost=h=>GM*(1/EARTH-1/(EARTH+h))-Math.pow(TURN,2)*(Math.pow((EARTH+h),2)-Math.pow(EARTH,2))/2
  for(let i=0;i<60;i++){const m=(lo+hi)/2;Math.exp(cost(m)/worth(s))<=FAT?lo=m:hi=m}return lo}
export const most=(kind,stuff)=>KINDS[own(KINDS,kind)].most(own(STUFF,stuff)) // metres
export function stand(kind,size,stuff){
  if(!(size>0&&Number.isFinite(size)))throw new RangeError('size must be above zero')
  const load=size/most(kind,stuff);return{holds:load<=1,load,gives:KINDS[kind].gives}
}
// The first age in which something could hold it, or null: nothing we know of could.
export const first=(kind,size)=>RANK.find(a=>Object.keys(STUFF).some(s=>STUFF[s].age===a&&stand(kind,size,s).holds))??null
// The whole city in one age: each kind as big as the best stuff of that age, or an earlier one, lets it be.
export function city(age){
  own(AGES,age);const has=Object.keys(STUFF).filter(s=>RANK.indexOf(STUFF[s].age)<=RANK.indexOf(age))
  return Object.keys(KINDS).map(kind=>{const stuff=has.reduce((a,b)=>most(kind,b)>most(kind,a)?b:a);return{kind,stuff,size:most(kind,stuff)}})
}
