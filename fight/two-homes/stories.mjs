// Mei · Eight arrivals from the old books. The prices, dilemmas, colours,
// apprenticeships here and physical moves are our own Spark City inventions.
// Years identify old works or witnesses, never the modern editions on a website.
const chapter='Chinese Wikisource · 西遊記 · 第003回'
const shelves=new Map([
 ['monkey',chapter],['beowulf',16328],['achilles',6130],['robin',62474],
 ['scheherazade',128],['nemo',164],['creature',41445],['count',345]
].map(([id,ref])=>[id,typeof ref==='number'?'Project Gutenberg ebook '+ref:ref]))

export function checkStory(raw){
 if(!raw||!shelves.has(raw.id)||shelves.get(raw.id)!==raw.source)throw TypeError('A known book is required')
 for(const key of ['book','year','name','land','teacher','bond','wish','doubt','gift','debt','use']){
   if(typeof raw[key]!=='string'||!raw[key].trim()||raw[key].length>146)throw TypeError('Missing '+key)
 }
 if(!Number.isSafeInteger(raw.price)||raw.price<=0||raw.price>8e6)throw RangeError('A gift needs a price')
 if(!/^#[0-9a-f]{6}$/.test(raw.tint))throw TypeError('A colour of their own')
 return Object.freeze({...raw})
}
function story(id,name,book,year,land,teacher,bond,wish,doubt,gift,price,use,debt,tint){
 return checkStory({id,source:shelves.get(id),name,book,year,land,teacher,bond,wish,doubt,gift,price,use,debt,tint})
}
export const STORIES=Object.freeze([
 story('monkey','Monkey King','Journey to the West · chapter 3','1592','Mountain of Flowers and Fruit','Patriarch Subhuti','The monkeys of his mountain',
 'I could make a bridge out of this staff.','Who gets to say which bank it reaches?',
 'Rising iron',800000,'Strike within 17 m to unfold your staff.','The longer arm slows your turn and your next swing.','#ffad48'),
 story('beowulf','Beowulf','Beowulf · the old poem','manuscript c. 1000','Geatland','The court of Hrethel','Wiglaf',
 'I want the last one through the door to be safe.','Will I let someone guard me?',
 'Hall grip',650000,'Guard a close blow to brace your feet.','A beam slips straight through the grip.','#78dfcd'),
 story('achilles','Achilles','Homer · Iliad','c. 8th century BCE','Phthia','Phoenix','Patroclus',
 'I will make a path for my friend.','What if I run so far ahead I leave him behind?',
 'Bronze stride',750000,'Boost toward a foe for a short burst.','A hit from behind staggers you during the burst.','#ffc368'),
 story('robin','Robin Hood','The English and Scottish Popular Ballads · III','Child collection, 19th century','The greenwood','The archers of the wood','Little John',
 'Let the smallest village keep its harvest.','The people I rob have children too.',
 'High bow',2800000,'Use Beam to lead a moving target with an arrow.','The shot takes time. A turn or a ridge can stop it.','#a8e364'),
 story('scheherazade','Scheherazade','The Thousand and One Nights · frame tale','medieval collection','The royal court','The books in her care','Her sister Dinarzade',
 'One more morning. Enough for a different ending.','Whose turn is it to tell the next story?',
 'One more dawn',1400000,'Guard near a friend below 8 MJ to share light.','You need enough left to finish the telling.','#d6a6ff'),
 story('nemo','Captain Nemo','Verne · Twenty Thousand Leagues under the Sea','1869–70','The Nautilus','The deep sea','The crew of the Nautilus',
 'I can give a stranded crew a way out.','Who am I taking them away from?',
 'Keel current',1800000,'Build at the yard to feed a waiting hull.','Fuel for the ship comes from your reserve.','#65d9fa'),
 story('creature','The Creature','Shelley · Frankenstein','1818','Ingolstadt','The De Laceys, from a distance','The family at the cottage',
 'I can carry someone home.','Will their door open for me too?',
 'Winter arms',900000,'Move with a fallen friend to lift their weight.','The extra lift ends after two seconds.','#d9e5bc'),
 story('count','The Count','Stoker · Dracula','1897','Transylvania','The old histories','The three at the castle',
 'I want the house to live forever.','How much light would I take to keep it alive?',
 'Dusk toll',500000,'Strike up close to draw light from an opponent.','Guarded opponents keep their light. A lean target costs you more than you gain.','#ff8598')
])
export const storyById=id=>STORIES.find(h=>h.id===id)??null
// The sky fixes the birth seats. Its own advancing day does not move a native
// to another home. The caller keeps sky separate from the daily battle seed.
export function homeOf(id,sky){
 if(!Number.isSafeInteger(sky))throw RangeError('invalid birth sky')
 const i=STORIES.findIndex(a=>a.id===id)
 if(i<0)return -1
 const side=(i+sky)&1,position=(Math.floor(i/2)+Math.floor(sky/2))&3
 return 10*side+[1,3,5,8][position]
}
export function roster(sky){
 const list=Array(20).fill(null)
 for(const person of STORIES)list[homeOf(person.id,sky)]=person
 return Object.freeze(list)
}
export const cast=(sky,index)=>roster(sky)[index]??null
