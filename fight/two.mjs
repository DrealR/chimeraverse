// One fight, two pictures: when the window is shared, how it lies, and which words are for both. Pure: it is told, and it answers.
//
// Rule: the picture is split while two people at this screen fly against each other, and at no other time. Two on the same side have one enemy and one picture.
// Rule: nothing here is ever heard by the fight. With one picture or two, the same presses make the same fight.
const {max,min,abs}=Math
export const KEY='chimera.two' // where the choice of one shared picture is kept
// 'one', 'beside' (left and right) or 'stacked' (top and bottom, when the window is taller than it is wide).
export const lay=({wanted=true,inside=false,second=-1,wide=1,tall=1}={})=>!wanted||!inside||!(second>=0)?'one':tall>wide?'stacked':'beside'
// Whose body the second picture follows, or -1. sitting: the bodies people with a controller of their own sit in, in the order they came. sides: the side of every body.
export const against=(sitting,me,sides)=>sitting.find(i=>i>=0&&i!==me&&sides[i]!==undefined&&sides[i]!==sides[me])??-1
// Words over the fight that both have to read. What speaks to "you", or about your buttons or your camera, belongs to one of the two.
export const both=(text,great=false)=>great||!/\b(you|your|yours|yourself|hold|press|push|stick|again)\b|^camera/i.test(text)
// Where the other one's name stands in a picture W by H: over their head, and at the edge they left by while they are out of it. p: {x,y,w} as the picture counts, -1 to 1.
export function nameAt(p,W,H){const g=p.w<.5?-1:1,px=(.5+.5*p.x*g)*W,py=(.5-.5*p.y*g)*H,x=max(44,min(W-44,px)),y=max(min(116,H/2),min(H-min(176,H/2),py));return {x,y,out:g<0||abs(px-x)+abs(py-y)>30}}
// How much of somebody's armour stands, as the bar shows it: at a third of it they are down.
export const barOf=share=>max(0,min(1,(share-.34)/.66))
