// What the announcer can say. Only words: when he may say them is in saying.mjs.
//
// {A} did it, {B} got it. {move} is a name from moves.mjs. A sentence with a word in curly brackets can only be used when that word is known,
// and one that begins with something like "behind:" only when that is so. That is what keeps him honest.
//   A, B      the names of the two                 after   what {A} came out of just before: "right after taking a hit"
//   move      the move, by its name                where   "high above the city", only when it is
//   n         "Three", "Four": hits in a row       round   the number of the round
//   duel      there are only two of them           near / far           right next to each other / a long way apart
//   ahead / behind / even   how {A} stands         again   {A} did the same one just before
//   answer    {B} had just done something to {A}
//
// Rule: "they" or the name, never "he" or "she". The game does not say which they are.
// Rule: the old 22 lines are all still here, first in their row. Three are worded anew: "the blade", "into the wall" (not always through),
//       and that somebody is full of light instead of a promise of what comes next. `tear` was read as a broken guard; it is a lump torn out of a wall, and is said as that now.
const row=(id,weight,...say)=>Object.freeze({id,weight,say:Object.freeze(say)})
export const WORDS=Object.freeze([
  row('start',9,'duel: Two of them. One city. Go!','Round {round}. Go!','{A} and {B}. Go!'),
  row('end',9,'And that is the fight!','{A} wins the round!','That round goes to {A}!'),
  row('turn',8,'Not done yet!','{A} is not done yet!','And {A} hits back!'),
  row('clash',7,'Beam on beam!','Light against light!','{A} and {B}, and neither lets go!'),
  row('friend',7,'Here comes a friend!'),row('fused',7,'Two of them become one!','{A} and {B} are one now!'),row('two',7,'Two on one!'),
  row('low',6,'One more and it’s over!','{A} is nearly out!','Can {A} still turn this around?'),
  row('big',5,'{A} is full of light!','Watch {A}! Full of light!','What will {A} do with all that light?'),
  row('hot',6,'Coming in hot!','That is fast enough to burn!'),
  row('lost',6,'There goes the blade!','{A} loses the blade!','No more blade for {A}!'),
  row('tag',6,'Switch!','{A} and {B} trade places!'),
  row('echo',6,'Sent right back!','{A} sends it right back!','{B} gets that one back!'),
  row('chain',5,'{n} in a row!','{n} in a row for {A}!','{n} in a row, and {B} has no answer!'),
  row('burn',5,'Right on target!','{B} is right in the light!','Full on {B}!','far: From all the way over there!'),
  row('throw',5,'And thrown!','{B} goes flying!','{A} throws {B} away!'),
  row('wall',5,'Right into the wall!','{A} goes right into the wall!','after: Into the wall, {after}!','That wall is not getting out of the way!'),
  row('thud',4,'{A} comes down hard!','Down hard!','after: {A} comes down hard, {after}!'),
  row('smash',5,'{B} gets hit by a piece of the city!','A piece of the city, right on {B}!'),
  row('dive',5,'Straight down!','{A} takes {B} all the way down!','Down they go!'),
  row('lean',5,'It’s leaning!','One of them is giving way!'),
  row('caught',5,'It came back to the hand!','{A} has the blade again!'),
  row('loose',5,'{A} breaks out!','{A} will not stay in there!'),
  row('dodged',5,'{A} is not there any more!','Right past {A}!'),
  row('down',5,'{A} is down!','{A} hits the floor!','{A} is down! Will {A} get up?','after: {A} is down, {after}!'),
  row('blast',5,'{A} clears the floor!','Nobody stays near {A}!'),
  row('grab',4,'Got a hold!','{A} has got {B}!','{B} is caught!','after: {A} grabs {B}, {after}!'),
  row('open',4,'The guard is gone!','{A} goes right through the guard!'),
  row('close',4,'Oh, that was close!','{A} misses by nothing at all!','Just past them!'),
  row('cross',4,'Both at once!','They hit at the same moment!'),
  row('hit',4,'That one landed!','{B} felt that one!','{A} lands {move}!','{A} catches {B} {where}!','after: {A} hits back, {after}!','near: Right up close!','behind: {A} needed that one!'),
  row('fall',4,'There goes a wall!','Something big is coming down!','That is a piece of the city coming down!'),
  row('water',4,'{A} goes into the water!','Into the water!'),
  row('use',4,'{A} uses {move}!','{move}, from {A}!','again: {move} again!','after: {A} uses {move}, {after}!','answer: And {A} answers with {move}!','near: {move}! From this close!','far: {move}, from all the way back there!','where: {move}, {where}!'),
  row('chase',3,'No, you don’t!','{A} goes after {B}!','{A} is right behind {B}!','No rest for {B}!'),
  row('free',3,'{B} gets loose!','{A} cannot hold on!'),
  row('piece',3,'{A} picks up a piece of the city!','What is {A} going to do with that?'),
  row('back',2,'Backing off!','{A} is backing off!','{A} wants some room!','Where is {A} going?','What is {A} doing?','after: {A} backs off, {after}.','behind: {A} is behind, and backing off.','ahead: {A} is ahead. So why back off?'),
  row('up',2,'{A} is up again!','{A} gets back up!','And up again!'),
  row('charge',2,'Charging up!','{A} is charging up!','What is {A} saving up for?','{A} stands still and fills up with light.'),
  // when it has gone quiet. Longer, and more of them are questions
  row('wait',1,'Nobody moves.','Who goes first?','What is {A} waiting for?','They are looking at each other. Who goes first?'),
  row('apart',1,'That is a lot of air between them.','What is {A} doing all the way over there?','They have gone a long way apart. Who comes back first?'),
  row('lead',1,'{A} is ahead, and {B} has to do something.','It is {A}’s round so far.','What does {B} have left?'),
  row('even',1,'This is as even as it gets.','Nobody is ahead. Not even a little.','Who wants it more?'),
  row('recap',1,'That was quite a hit from {A}.','{A} hit {B} hard there.','How is {B} still standing?'),
  row('sky',1,'They are high above the city now.','Look how far down the city is.')
])
export const NUMBERS=Object.freeze(['None','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve'])
// "right after taking a hit": said of whoever did it, and only for a moment afterwards.
export const AFTERS=Object.freeze({hurt:'right after taking a hit',up:'straight from the floor',held:'right out of a hold',dodged:'right after stepping aside',caught:'with the blade back in hand',dry:'straight out of the water'})
// A sentence and what it needs: "behind: {A} is behind." needs `behind` and `A`.
export function parse(text){const m=/^([a-z]+): (.+)$/.exec(text),say=m?m[2]:text;return Object.freeze({say,needs:Object.freeze([...new Set([...(m?[m[1]]:[]),...[...say.matchAll(/\{(\w+)\}/g)].map(q=>q[1])])]),long:say.split(/\s+/).length>6,asks:say.endsWith('?')})}
export const fill=(say,facts)=>say.replace(/\{(\w+)\}/g,(_,k)=>facts[k])
