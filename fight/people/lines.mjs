// What people in the street say. Every line is ours, and every line is only said by somebody who can see or hear that very thing.
//
// Rule: a line belongs to a group (what happened) and may ask for a place: where it is, seen from the one who speaks.
//   harbour: over the water in the middle, high up · up: high up · roof: over the houses · close: right here · street: in the streets · water: at the water · away: far off · no word: it is true anywhere
// Rule: nothing comes back until sixty others were said, and if a group is that small, not before all of its own were.
// `?` at the end of the place: it asks something, and somebody beside them may answer.
const RAW=`
light|harbour|Up there! Over the harbour.
light|harbour|The whole harbour just lit up.
light|harbour?|Who is that, over the water?
light|up|Is that light coming down?
light|up|Look up. Look up!
light|up?|Did you see that? Right above us.
light|roof|It went right over the roofs!
light|roof|Behind the houses. That glow.
light|close|Too bright. Too close!
light|close|Cover your eyes!
light|street|There is light in our street!
light|away|Far off. Like a lamp being lit.
light|away?|Is that a star, or somebody?
light||My shadow moved.
light||It is as bright as noon.
burn||Somebody got hit by that!
burn|up|It caught one of them. Up there.
burn|harbour|Right over the harbour. It hit!
burn||I felt that on my face.
burn|away|Even from here it is warm.
hold||She's holding it back!
hold||They are standing in front of us.
hold|up|One of them is stopping it. With bare hands.
hold|close|Stay behind them. Stay behind!
hold||Hold on. Please hold on.
hold|harbour|The two lights are pushing each other!
hold|street|Right in the street, and it holds!
hold||It is not getting through.
stones|up|Stones. In the air. Look!
stones|close|Mind your head!
stones|roof|The roofs are coming off!
stones||That was somebody's wall.
stones||It is raining bricks.
stones|street|Off the street, all of you!
stones|harbour|They threw it across the whole harbour!
topple||The tower is leaning!
topple||It's going. It's going!
topple|close|Away from the wall! Now!
topple|street|Not that way, it falls that way!
topple|away|One of the tall ones just fell.
topple||I walked past it this morning.
groan||Do you hear it creak?
groan||That sound is the beams.
groan|close|This wall is talking. Go.
groan||Something up there is giving way.
near|close|That landed right here!
near||What did they throw?
near|street|It came down in the street!
near||That was a piece of a house.
crash|close|Somebody fell out of the sky!
crash|close?|Are they getting up?
crash|street|They went through the street!
crash|roof|Into the roof. Right into the roof.
crash|water|Into the water, that one.
crash||Nobody gets up from that. Do they?
crash||The ground jumped.
ground||Did the ground move?
ground||The cups fell off the shelf.
ground|close|The street is cracking!
ground||I felt that in my teeth.
ground|away|Here it comes. Feel it? Under your feet.
well||The air went the wrong way.
well|up|There's a hole up there. A dark one.
well||My hat! It took my hat!
well||Hold on to something!
blast||Down! Get down!
blast|away|Count with me. One. Two... there it is.
blast||All the windows at once.
blast|up|The clouds opened. All of them.
blast|close|I can't hear you! What?
sonic||First they pass. Then you hear it.
sonic||Too fast. I only saw the wind.
sonic||There goes my washing.
sonic|close|That nearly took me along!
splash||The harbour came up over the wall.
splash|water|They went in! Right there!
splash||My boat. Mind my boat!
gather|up|All that light is going into one hand.
gather||The lamps are flickering.
gather||It is getting quiet. I don't like it.
gather|harbour|The water is standing still.
gather|close|My hair is standing up.
gather||Something big is coming.
fight|close|Not in front of the bakery!
fight|close|Mind the lamps, you two!
fight|street|They're fighting. Right there in the street.
fight|street|Did you see that kick?
fight|water|They are fighting in the water!
fight|harbour|Over the harbour. Fists, no light.
fight|up|How do they stay up there?
fight||Every hit sounds like a door.
fight||Why do they fight?
fight||Neither of them gives way.
fight||I can't look. Tell me what happens.
fight|away|Hear that? Like somebody chopping wood.
dare||They found each other.
dare||Here we go. Step back.
dare||Those two. Again.
dare||Take the children off the quay.
leap||Off they go!
leap|close|My flowers! The wind!
leap||Straight up. Like a cork.
leap|close|Hold your hat!
down||One of them is down!
down||Get up. Come on, get up!
down|close?|Do they need help?
over||Is it over?
over||It's over. I think it's over.
over||You can come out now.
mine||My window...
mine||That was my kitchen.
mine||Our house. That is our house.
mine||I had just swept.
mine||The blue cup was in there.
mine||Not the stairs. Grandmother built those.
back||My window is back!
back||It stands again. All of it.
back||Every stone where it was.
allin||They put everything into it. Everything.
allin|up|Look at their hands.
allin||Nobody could carry that much.
allin||They went dark. Why did they go dark?
endless||It isn't stopping.
endless||It goes on and on!
endless|up|It went past the sky.
endless||Through the street, through the hill, through all of it!
endless||Get out of its way! Out of its way!
endless||Where does it end?
empty||They have nothing left.
empty||They can hardly stand.
empty|up|They are falling. Somebody catch them!
cracks||There is light in the ground!
cracks||The whole world is cracking!
cracks||Take somebody's hand. Now.
cracks||Run? Run where?
cracks||The sea is going down. Look at the sea!
mends||It is coming back together.
mends||Look. The pieces are coming home.
mends||I'm still holding your hand.
mends||We are all still here.
run||This way! Along the water!
run||Don't look back!
run||Go, go, go!
run||Leave the cart!
run||Inside! Everybody inside!
run||To the bridge!
run||Stay together!
run||Under the arch, quick!
duck||Whoa!
duck||Down!
duck||Watch out!
duck||That was close.
duck||Jump!
going||{who}? Where is {who}?
going||I'm going back for {who}.
going||{who}! Stay there, I'm coming!
going||Nobody leaves {who} behind.
fetch||Got you, {who}. Come.
fetch||{who}, take my hand.
fetch||Look at me, {who}. We walk now.
fetch||With me, {who}. One foot, then the other.
brave||Go on! We're with you!
brave||I'm not going in. I want to see this.
brave||Come on! You can do it!
brave||As long as they stand, I stand.
brave||Show them how we do it here!
brave||That's our street! Our street!
thanks||Thank you! Up there! Thank you!
thanks||You stood in front of my house. I saw it.
thanks||Come and eat with us!
thanks||That's the one who held it back.
thanks||Hey! Hey! We're all right down here!
thanks||There is soup, if you're hungry!
blame||That one broke my house.
blame||They could at least help sweep.
blame||I know who threw that.
blame||Next time, over the sea. Please.
sweep||Glass goes in the blue bucket.
sweep||Leave that stone. It makes a good seat.
sweep||Start at the door. Always start at the door.
sweep||The roof can wait. Tea can't.
sweep||Hand me that end.
sweep||Half a wall is still a wall.
after|?|Is everybody here? Count again.
after|?|Did you see how they stood there?
after|?|Were you frightened?
after|?|Whose shoe is this?
after|?|Do you think they'll come back?
after||I forgot the bread in the oven.
after||Listen. The birds are back.
after||I will tell this one for years.
after||My knees are still shaking.
answer||All of us. I counted twice.
answer||I saw it. I still see it.
answer||A little. You?
answer||I don't know. Stay by me.
answer||They always come back.
answer||Let's go and look. Slowly.
answer||Yes. No. Maybe.
answer||Ask me again after tea.
full||The air is standing up on my arms.
full||They glow. All of them glows.
full|up|That is not the sun. That is a person.
full|harbour|The whole harbour leans away from them.
full|close|My teeth are humming. Step back!
full||There is no more room in them. Look at it!
full||Everybody quiet. Something is about to happen.
spark||Black lightning. Black!
spark||Did the light just go dark?
spark|close|It cracked right past my ear!
spark|up|Up there it cracks like old ice.
spark||My knees went soft. Yours too?
spark||The birds have all sat down.
ink||The whole world went white!
ink||For a moment there were no colours.
ink||I saw it like a drawing.
ink||That was the one. That was the big one!
ink||Everything stood still. Did you feel it?
ink||My heart forgot a beat.
round||They went all the way round!
round||They left that way and came back this way!
round||Round the whole world. Before my tea was cold.
round||Did you bring us something from the other side?
round|water|Look, over the water! They're back!
round|street|They ran it! On their own two feet!
round||So it is round. I always said so.
again||Again! They went round again!
again||How many times is that now?
again||I had just sat down, and there they are again.
again||Do they ever get dizzy?
calm||Lean on me, {who}.
calm||It's past, {who}. Breathe with me.
calm||I've got you, {who}. Feel the wall? It stands.
calm||Come here, {who}. Sit a moment.
play||You're it!
play||Do the flying one! Do the flying one!
play||I'm the one with the light today!
play||Look how high I can go!
fish||They won't bite with all that noise.
fish||Something big went past down there.
fish||Shh. Nearly.
fish||The water knows it before we do.
did-sea||I saw you fall into the sea.
did-sea||You went in right there. Are you dry yet?
did-sea||That splash of yours came up to my door.
more-sea||Into the sea again. That makes {n}.
more-sea||{n} times in the sea. Do you like it there?
heard-sea||{who} says you fell into the sea.
heard-sea||You are the one from the water! {who} told me.
did-wall||You hit that wall so hard, my cups jumped.
did-wall||I saw you go into that wall. Is your head all right?
more-wall||Another wall. That makes {n}.
more-wall||{n} walls. They were here first, you know.
heard-wall||{who} says walls jump aside when you come.
did-house||That was my wall. The kettle is fine.
did-house||My house had one more wall before you came.
more-house||My wall again. I will build the next one softer.
heard-house||{who} is still sweeping because of you.
did-ring||You broke the ring round the harbour. We jump now.
more-ring||The ring again. I had just learned to jump it.
heard-ring||{who} saw you break the ring round the harbour.
did-stood||That light was coming for our town. You stood in it.
did-stood||Behind you were all our roofs. You were in between.
more-stood||{n} times you stood in front of us. I count.
heard-stood||{who} says you stopped a light meant for us.
did-round||You went all the way round the world. What is there?
more-round||{n} times round the world. Your poor shoes.
heard-round||{who} says you went round the whole world.
did-win||You won up there. I forgot to breathe.
did-win||I saw it all. You won. My tea went cold.
more-win||You won again. That makes {n}.
heard-win||{who} saw you win. By now we all know.
did-down||You went down. And here you stand.
did-down||I saw you fall. I saw you get up, too.
more-down||{n} times down, and still standing here.
heard-down||{who} says you got up again. Good.
did-low||You flew past so low, it took my hat.
did-low||That was you over my roof. The washing is gone.
more-low||{n} times past my window. I tie my hat on now.
heard-low||{who} is looking for a hat because of you.
did-endless||That light of yours did not stop. Where is it now?
more-endless||That light again. The sky has {n} stripes now.
heard-endless||{who} still sees a stripe where your light was.
did-saved||You pulled me out of the water. I don't forget that.
did-saved||It's you! I'm dry again. Look!
more-saved||That makes {n} of us you pulled out of the sea.
heard-saved||{who} told me who came out there. Thank you.
did-roof||You got me down from that roof. I still dream of it.
more-roof||That makes {n} of us you brought down.
heard-roof||{who} won't stop talking about flying with you.
did-word||You ran all that way to {who} for me. Thank you.
more-word||{n} times you ran for us. Have some soup.
heard-word||{who} says you carry words faster than the wind.
ask-sea||Somebody is out there in the water!
ask-sea||{who} is out there in the water. Can you reach them?
ask-roof||{who} climbed up there and can't get down.
ask-roof||Look, on that roof. That's {who}. Could you?
ask-word||Would you tell {who} the soup is ready? Over there.
ask-word||{who} forgot the time. Tell them the soup is ready?
help-sea||Over here!
help-sea||I'm all right! Only wet!
help-sea||The boat went without me!
help-roof||Up here! It looked lower from below!
help-roof||I wanted to see the whole harbour!
help-roof||I'm not afraid. Only a little!
got-sea||I've got you. Any street will do!
got-sea||You came! To the street, please. Any street.
got-roof||I'm holding on! Any street will do!
got-roof||Not too fast! Any street is fine!
got-word||The soup is ready? Oh! Thank you!
got-word||You came all this way for that? Thank you!
thank-sea||Ground. Good old ground. Thank you!
thank-sea||You came all that way for me. Thank you.
thank-roof||That is the best way down there is. Thank you!
thank-roof||Again! No. Yes. Thank you!
thank-ask||You got {who}. Thank you.
thank-ask||That was kind. We saw it, all of us.
never-sea||It's all right. A boat has {who} now.
never-roof||{who} found the stairs. All is well.
never-word||I'll tell {who} myself. A walk does me good.
day|?|Is it going to rain?
day|?|Did you sleep?
day|?|Have you eaten?
day|?|Whose boat is that?
day||The bread is good today.
day||Listen to that bell.
day||The lanterns go up tonight.
day||Mind the wet stones.
day||My sister paints her door again. Yellow.
day||I like it here in the morning.
day||One more cup, then I work.
day||The light on the water. Every day.
`
export const LINES=Object.freeze(RAW.trim().split('\n').map(l=>{const [group,place,text]=l.split('|');return Object.freeze({group,place:place.replace('?',''),asks:place.endsWith('?'),text})}))
export const GROUPS=new Map();LINES.forEach((l,k)=>{if(!GROUPS.has(l.group))GROUPS.set(l.group,[]);GROUPS.get(l.group).push(k)})
// Which line. used: the last ones, the newest at the end. u: a number from 0 to 1. -1: there is nothing true to say that was not just said.
export function pick(group,place,used,u){
  const all=(GROUPS.get(group)??[]).filter(k=>!LINES[k].place||LINES[k].place===place);if(!all.length)return -1
  let left=all.filter(k=>!used.includes(k))
  if(!left.length){const last=used.at(-1),old=all.map(k=>[used.lastIndexOf(k),k]).sort((a,b)=>a[0]-b[0]).slice(0,Math.max(1,all.length>>1)).map(q=>q[1]);left=old.filter(k=>k!==last)}
  if(!left.length)return -1
  // What is true of this very place is better than what is true anywhere.
  const here=left.filter(k=>LINES[k].place);if(here.length&&u<.7){return here[Math.min(here.length-1,Math.floor(u/.7*here.length))]}
  return left[Math.min(left.length-1,Math.floor(u*left.length))]
}
const COUNTS=['No','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve']
export const words=(k,name='',n=1)=>LINES[k].text.replaceAll('{who}',name).replace(/^\{n\}/,COUNTS[n]??'So many').replaceAll('{n}',COUNTS[n]?.toLowerCase()??'a great many')
