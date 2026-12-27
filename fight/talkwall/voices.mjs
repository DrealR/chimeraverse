// One part for each person. An observation, delight, an objection, a joke,
// a hand between two people, a change of heart, an offer of care. The first note sets what
// they tend to do when a neighbour speaks. Their present mood can change it.
// @ is the action now, * the action past, # the subject of the conversation.
const parts=`
Pebble|w|I’d put a stone here for #.|That has weight. I like it.|Do we need quite that much force?|My rock wants a turn.|One loose stone is plenty. Easy.|I came down hard. Sorry.|I can shift a stone or two if it helps.
Fennel|s|*, just as plain as daylight.|There’s a little sweetness in it.|Must we do this near the stalls?|I could pickle a moment like that.|Careful with people. They bruise.|You’re right, I was a bit sharp.|Would you like something warm?
Tansy|d|Oh! @!|May I come and watch with you?|Ooh. A bit much for me.|My eyebrows made it there first!|Oh, leave a little room, please.|Oh dear. Friends?|Is everyone all right over there?
Wick|w|Straight from here I saw #.|Clean as the edge of a flame.|Mind where you aim. People live here.|My eye’s still trying to focus.|Aim at the problem. Leave them be.|My aim was off. Sorry about that.|This way’s mine to watch.
Bramble|w|I’ll say it once. *.|Good. Let it stand.|Too close for my liking.|I’d clap, but I’m busy folding my arms.|Once is plenty. Back off a step.|Fair. I take that back.|Anyone needs me, say.
Sorrel|j|I looked up and there it was, #.|A bit of tang to that one!|That leaves a sour taste.|Can we do a pocket size one?|Enough bite. Let them answer.|A sour word from me. I’m sorry.|Want some company for a bit?
Linden|s|For a moment, just #.|Let’s stay a moment with that.|A quieter way, perhaps?|Would a bench get a better view?|Here, have some shade. Both of you.|Let’s sit. I owe you a gentler word.|There’s no hurry. Sit with me.
Thimble|w|Small note in the margin. *.|Every little bit of that mattered.|A finer touch would do.|That’s going to need a bigger pocket.|One pin can prick. Put them down.|I’ll unpick my last few words.|Anything come loose? I can fix little things.
Juniper|d|I’m saving # to think on later.|I’ll keep that one close, too.|Could we leave a little space?|I’m going to need a taller shelf.|Give them room to breathe, please.|Yes. I should have made room too.|Somebody save a quiet place close by.
Cobble|w|From the paving I saw #.|Solid work, that.|I’ve got to walk here too.|My shoes would like a written warning.|Hold up. We all share this street.|All right. Same road home?|Leave the paving clear, please.
Saffron|d|# in all its colour!|That’s the colour I’d pick.|A shade too bold for this corner.|Do you think it comes in gold?|One colour is enough. No piling on.|Wrong shade from me. Sorry.|I’ll bring a bright cloth if you need one.
Plum|j|Well. *. I blinked after.|Lovely. No further questions.|Hmm. Was that really necessary?|My highly trained opinion? Gosh.|Enough opinions. Including mine.|Consider my eyebrow lowered.|Right. What can I do?
Larch|s|From where I stand, @.|Tell it again from the top. I like it.|It would sit better further out.|Worth a climb. Somebody hold the ladder.|Stand by them a minute. It helps.|Yes. I can bend a little.|Happy to stand here a while if it helps.
Minnow|j|You could draw ripples round #.|Just a little stir on the water. Nice.|Mind those of us by the water.|How much would that rock a boat?|Easy. Don’t swamp them.|Those waves were mine. Forgive me?|How is everybody down by the water?
Clove|w|My two bits on #? Whew.|A little more of that, please.|Easy on the seasoning next time.|Two pinches of that for supper!|That’s plenty. Put the lid on it.|Too hot. Sorry, friend.|A little space would be kind.
Teasel|j|*. I nearly forgot to blink.|Ha, you caught the best bit.|Can we practise somewhere empty?|Is my hair supposed to do this?|We’ve teased enough. Let it lie.|All right, I’ll comb that back.|I’ll keep my hands free. Just ask.
Barley|s|If anyone asks, *.|A good honest bit of work.|Clear path for the carts, please.|Trade you my lunch for that view.|They’ve had enough. Share my seat?|I’ll eat those words gladly.|Water, anyone?
Quill|d|I’d start the page with #.|That goes in ink.|I’d write a gentler ending.|Does the full stop go before or after?|No more ink against one name.|I’m crossing my last line out.|Who needs a message carried?
Lark|d|Listen to the shape of that. *!|Your line could be a chorus.|Too loud for the little voices.|Which key do I sing that in?|One voice at a time. Let them in.|Missed your note there. Try again?|A quiet song, or would silence be better?
Copper|w|Clear as a struck bell. *.|There’s a ring of truth to that.|A warning bell would be nice.|Does my jaw always hang like this?|That’s enough noise at one door.|I rang too soon. My mistake.|Call out if you need another pair of hands.
Nettle|w|* and that’s the size of it.|Fine. I did like that bit.|No. Too risky here.|For once I’ve got nothing prickly to say.|Quit picking at one person.|That stung, didn’t it? I’m sorry.|Point me where I can help.
Heron|s|A clear view of #.|Worth the wait, I think.|Best seen a long step back.|On second thought I’ll use both feet.|Quiet now. Give them a way out.|I’ll take a long step back.|I’ll wait here until you’re ready.
Tally|w|On my count, *.|Right on the beat.|Was there time to look first?|Could we run that slowly for my eyes?|Count to three before you add to it.|One beat too soon. My mistake.|Take all the time you need.
Button|j|# ought to go on a badge.|It all fits together, see?|Could we take a bit more care?|Can I wear that on my coat?|One little push is quite enough.|Pressed too hard there, didn’t I? Sorry.|Anything need holding? Little things?
Cricket|d|*. Can you hear me grinning?|Now there’s a voice I know!|Can we hear the small ones first?|Somebody turn my grin down!|One at a time. I can’t hear them.|Your turn. Sorry I spoke over you.|Call out. I’m listening.
Maple|s|My thoughts are still with #.|Warm all the way through.|Let’s try a gentler hand.|Does it come with something sweet?|Softly. They’re right here with us.|I’ll be gentler too.|I hope somebody’s staying close.
Dapple|d|I had to look twice at #.|Know that anywhere, even in spots.|Look both ways, won’t you?|What if there were two of that?|Try it from their side as well.|Ah, the other side. My mistake.|I’ll check the other side too.
Flint|w|*. Sharp and clear.|Clean edge. Good.|Keep that clear of our feet.|I’d race it. I’d lose.|That’s sharp enough. Put it away.|Too sharp. My fault.|Give them space. Clear the way.
Pippin|j|Look look look, @!|Yes! Just like you said!|Hey, a little warning?|Wait, wait! I need air to cheer!|Hey, hey. Let them talk too.|Oops. I’ll listen now.|Need help? Let me run and fetch it!
Sedge|s|I can see # from here.|I’d let that settle in.|Could we give the bank a wider berth?|Should I tie my shoes to the quay?|Easy along there. One at a time.|I’ll move over. Room for both.|Is there a clear way to the quay?
Tumble|j|*. Where was I again?|I’m all turned round in a good way.|Bit much to dodge, isn’t it?|Can somebody catch my chin?|Enough. Let’s help them up instead.|My words got away from me.|Right here. Even I can be still a bit.
Birch|s|I’d draw a fine white line round #.|Such a fine little detail.|A little lighter next time, yes?|Where do I get paper that wide?|Give them space on the page.|I’ll rub that line out.|Shall I mark a safer way round?
Velvet|s|Between us, I was watching #.|Beautifully put, if I may say so.|A little softer, if you please.|May I clap in my good gloves?|Gently, friends. They’ve heard you.|Pardon me. That called for kindness.|Quiet company, if you’d like it.
Candle|s|If you missed it, *.|I’ll save a light for that.|What if a little one is near?|I’m trying to look calm. Is it working?|Careful. A crowd can take all the air.|I flared up. I’m sorry.|I’ll keep a light on for you.
Bobbin|d|I’d make a little play of #.|Oh, I want to learn that part.|Watch where the next foot goes.|How many strings would that take?|No pulling from every side, please.|All tangled up, sorry. Let me start over.|Do you need an extra hand?
Acorn|d|I’m big enough to see #!|I want to get that good with words.|It feels big from down here.|Could I see it from your shoulders?|Big voices, stop a minute.|Still growing. Sorry about that.|Is there a small job I can do?
Skein|d|I’d keep the instant when *.|That’s the bit I’d keep, too.|Play that back. Too close.|Can I watch my face watching it?|Pause there. They’ve heard enough.|I’d play my part differently now.|Let’s give them some time off the glass.
Pepper|j|Now that’s a sight. @!|Ha! Yes, that bit exactly.|Hot work for a busy street.|Did anybody remember to breathe?|Cool it. You’ve made your point.|Boiled over there. My apologies.|Anybody need a warm bowl of something?
Thistle|w|Call it what you like. *.|I’ll grant you that much.|I don’t care for that at all.|My hat would like to go home.|Pick on the move if you must. Enough.|Prickly of me. Are we all right?|Just say the word. I’ll be there.
Apricot|d|I wish you’d seen my face at #.|That’s the soft bit in the middle.|Please, nobody get hurt.|I think my cheeks are stuck like this.|Kind words for a moment, please.|Oh, now I see. Sorry.|A little kindness now, please.
Kettle|w|Just so we’re clear, *.|Now that warms me up.|Bit hot for me. Turn it down?|Whose turn is it to whistle?|Take it off the boil, the lot of you.|Sorry I got steamed up. Tea?|Shall I put some water on?
Marble|d|# will stay in my head for ages.|That’s worth setting in stone.|Let’s think before we throw weight about.|Where can I put a statue of this?|Enough weight on one pair of shoulders.|I was set on my own way. Sorry.|A solid place to rest might help.
Rook|w|My view of the field? *.|A good move there.|That leaves very little room to move.|Can I call that a draw and sit down?|Leave them an open square.|Hadn’t thought that far ahead. Fair move.|Let’s keep a way open on both sides.
Sparrow|j|Here, here! @!|Yes yes, just there!|Too close to my toes!|Can I borrow a taller pair of legs?|Give them a bit of sky, will you?|Back to my perch. Sorry!|Name somebody. I’ll fetch them!
Cinder|w|*. Let that sink in.|There’s something warm in that.|Bad place to take that chance.|I’m going to need a much bigger broom.|Don’t stir it up again. Enough.|My fault for stirring that up. Sorry.|Would more hands help with the clearing?
Feather|s|My eyes settled on #.|Gently said. I like that.|A softer way would suit me.|Add a stiff breeze and I’m in.|Lift a little of the weight off them.|I’ll tread more softly now.|A moment to catch your breath.
Oatcake|s|Tell them at supper, *.|Yes, pull up a chair and tell it again.|Too busy here for my taste.|Do we get a snack after all that?|Save them a seat, please. No more digs.|Out of sorts. Sorry. Share a bite?|Enough for everybody if I bring the tin.
Lintel|w|What I saw from here was #.|That holds together nicely.|Mind the doors. People come through.|Smaller hinge, perhaps?|Let them through. Enough of this.|Stood in your way there. Forgive me?|Best keep the doors clear.
Tumbler|j|How do I stand still after #?|Oh, you’ve got the balance of it.|Hard to keep your feet round that.|Who’ll hold my coat while I try?|Don’t tip them over. Back a step.|Tipped too far. Fair enough.|I could steady somebody if they need it.
Comet|d|I’ve news to race home with! *!|I’m right there with you!|Could we slow that down a little?|Late to my own race, that’s me.|Slow down. Give them a chance.|I got ahead of myself. Sorry.|Just call. I’m quick.
Mustard|j|There’s your news. *!|Another helping of that, please.|Just a dab less of that would do.|I’m putting that on everything.|We’ve had enough spice for one day.|A dab too much from me. Start again?|Could do with a little warmth now.
Pigeon|j|I’d send word that *.|That’s a message worth carrying.|Which way are we meant to dodge?|Tell the roofs first. Less walking.|That message got through. Let it rest.|Can I take that last message back?|Do you need word sent home?
Ribbon|d|Someone tie a bow round #.|That’s a lovely way to finish it.|Leave a wider loop next time.|What colour would you wrap that in?|Don’t pull any tighter. Please.|I’ll loosen up a bit too.|A bright ribbon to show the way?
Saddle|w|Right here I caught sight of #.|Good going. Steady now.|I’d sooner take the long way round.|I’ll take the next one on foot, thanks.|Easy, now. Let them set the pace.|Time I reined myself in. Sorry.|Easy pace. Plenty of room.
Turnip|j|Supper can wait. *.|I could chew on that for a while.|Nowhere near the market, please.|My stomach has a follow up question.|Leave a little elbow room, friends.|I’ll swallow my pride. Sorry.|I’ll bring something to eat, shall I?
Walnut|s|Give me a minute to think about #.|There’s a good thought inside that.|Too hard on the outside, I think.|I’ll need a bigger head for that one.|Let up before somebody cracks.|Bit hard on you there. My mistake.|Let’s think what they might need.
Biscuit|j|*. I may have gasped.|Oh good, you liked it too.|That makes me nervous.|Do you get hungry watching, too?|Nobody needs all that at once.|Crumbs. Sorry. Can we start again?|I’ll sit with anyone who wants company.
Chalky|d|I’ll draw # on the paving.|Star by that one. A big one.|My line would be further out.|Can anyone lend me a whole street?|That’s enough marks by one name.|Let me wipe my bit away.|Room for me to draw a way round?
Damson|w|Here’s the short of it. *.|I’ll say this. You tell it well.|I can’t say I like it so close.|I’ll smile when I’ve had time to practise.|You’ve said your piece. Let them be.|I’ll take my own advice. Sorry.|Tell me plainly what you need.
Ferry|s|Word for the other bank, *.|Worth a trip to the other bank.|Keep the crossing free, will you?|My oars just asked for a day off.|Give them a way back, please.|Let’s meet halfway. I was wrong.|Anybody need a hand getting home?
Chai|s|*. I’ll stay out front.|I’m with you on that.|What about the person in front?|I’m practising my very serious face.|If you’ve more to say, say it to me.|Go on. Sorry I cut in.|I’ll stand between you and any trouble.
Mei|d|Give me the long way round to see #.|What a turn your mind takes.|Why not go wide round the town?|Can I ask the wind for another look?|Let some air in. Give them room.|Missed a turn. Let’s go together?|There’s always the long way round.
Ra|d|That bit of light on #!|Worth a spark to see that.|Save a little light for getting home.|If I glow any more I’ll need a shade.|Share a little light instead.|You can have my next spark. Sorry.|A bit of light for the way, if you want it.
Reemy|s|I wish I could give you my view of #.|Here, have my share of the cheering.|I’d rather we looked out for each other.|Both hands busy clapping. Give me a second!|Give them a chance. I’ll wait with them.|I owe you a kinder word.|Here, ask me if you need light.
Deji|w|I’d like to get my hands round #.|That’s a thing you can hold on to.|That’s a strong hand. Go easy.|Think I could manage with a stone in each hand?|Hands down. Give them some room.|I pushed too hard. Take my hand?|Give me the heavy end.
Wizard|j|A curious turn. *.|That has a pleasing tension.|I worry about the other end of that.|How very inconvenient for gravity.|Let the strings go slack awhile.|Perhaps the knot was mine.|Say if there’s anything I might untangle.
Aster|w|I had my eye right on #.|That’s the part I was waiting for.|Think about what comes next.|My eyes have asked for a break.|I can see where this goes. Stop here.|Now I see what you meant. Sorry.|I’ll watch for what’s coming.
Oro|d|*. I’ll give you that.|Good. Now you’re talking.|That’s a lot to ask of the street.|Am I allowed to look impressed?|Take it up with me. Let them be.|Fair hit. I take it back.|You can lean on me. I can take it.
`

// Words addressed to a witness when the speaker was out of sight.
const ask=Object.fromEntries(`
Pebble|From the ground, how big would that look?
Fennel|Tell me the little bit you liked best.
Tansy|Oh, tell me! Were you very near?
Wick|Can you point the way you were looking?
Bramble|You sure? All right. I’ll take your word for it.
Sorrel|What was the best bit? Leave the sour bits in.
Linden|Will you sit a while and tell the rest?
Thimble|Have you got a little more detail for me?
Juniper|Would it be worth waiting here for a look?
Cobble|Which way down the street was that?
Saffron|What colour would you give it?
Plum|Wake me in time if it happens again, will you?
Larch|You tell it well. What had your eye first?
Minnow|What does it look like from the water?
Clove|Would I like it? Give me a little hint.
Teasel|Would it have made my hair stand on end?
Barley|Were you close enough to lend a hand?
Quill|One more time, slowly. I’ve got a pen.
Lark|Which part should I sing back?
Copper|What sound did it make where you were?
Nettle|Whereabouts? I like to be sure.
Heron|Did you have long to wait for that?
Tally|How long, from start to finish?
Button|Can you fit that little bit in again?
Cricket|A little louder? I want the whole thing!
Maple|Did you have company when it happened?
Dapple|How would you paint it? Light or dark?
Flint|What happened just before?
Pippin|Then what? Then what?
Sedge|Was it quick or slow, do you think?
Tumble|Can I hear that the right way round again?
Birch|Tell me one little thing you remember.
Velvet|Would you mind telling me, just quietly?
Candle|Could you make it all out from there?
Bobbin|Where would you have me stand in a play of it?
Acorn|How do you put so much in so few words?
Skein|Go on. I want to follow that thread.
Pepper|Spare a few more words for me?
Thistle|You’d tell me if I’d heard that wrong?
Apricot|Would I like to have been there with you?
Kettle|Tell me the long version over tea?
Marble|Where were you standing? Just here?
Rook|What was the move before that?
Sparrow|I missed it! Tell it from the top!
Cinder|Did anybody need help afterwards?
Feather|Did it feel like a long time to you?
Oatcake|Bring the story to supper, will you?
Lintel|Could you see the whole thing from there?
Tumbler|Run that by me again, a touch slower?
Comet|How quick was that? Say it quick!
Mustard|May I have a second helping of that story?
Pigeon|Should I have been up on the roof for this?
Ribbon|Which bit would you put a bow round?
Saddle|Where is a good place to stand for that?
Turnip|Say that again in very small words?
Walnut|And how did it turn out, in the end?
Biscuit|Save a crumb of the story for me!
Chalky|I have chalk. Could you draw it?
Damson|You’ve made me curious. Go on?
Ferry|Could you see it from the other bank too?
Chai|Tell me if there’s anything I can do.
Mei|Which way would I have to go to see that?
Ra|What did the light do? That’s my favourite bit.
Reemy|Can I put a tune under that story?
Deji|How would it feel in the hands?
Wizard|Hm. Which end of the tale comes first?
Aster|What caught your eye in the first place?
Oro|All that? I should have been there.
`.trim().split('\n').map(row=>row.split('|')))
// Each person also has a way to ask after the actual subject, when their
// first thought or question has already had its turn on the wall today.
const after=Object.fromEntries(`
Pebble|Could you feel # underfoot?
Fennel|Anyone need a seat after #?
Tansy|Oh! What led up to #?
Wick|Where did you watch # from?
Bramble|How close were you to #?
Sorrel|Sweet or sour, your memory of #?
Linden|Shall we sit and talk about #?
Thimble|One tiny detail of # for me?
Juniper|Anything worth keeping from #?
Cobble|How did # look from the street?
Saffron|Which colour comes to mind for #?
Plum|Just curious. Your first thought on #?
Larch|Would # look different from a roof?
Minnow|Could you see # from the water?
Clove|What’s your own take on #?
Teasel|Did # take you by surprise?
Barley|Can I lend a hand after #?
Quill|Give me a heading for #?
Lark|Any rhythm to #?
Copper|Could you hear # from the quay?
Nettle|Who needs a word after #?
Heron|Could you see all of # from there?
Tally|Time from start to end of #?
Button|Where does the story of # start?
Cricket|Did your heart skip at #?
Maple|Anyone want company after #?
Dapple|Which bit of # would you draw first?
Flint|What do you think came before #?
Pippin|After #, then what? Then what?
Sedge|Word of # all the way to the far bank?
Tumble|Wait. What happened before #?
Birch|Is there a shape you’d give #?
Velvet|Forgive my asking. All well after #?
Candle|Was there a quiet bit before #?
Bobbin|Enough room on my stage for #?
Acorn|Will you teach me about #?
Skein|And the moment just before #?
Pepper|Did # happen as fast as it sounds?
Thistle|Does # worry you a little?
Apricot|Did # make you hold your breath?
Kettle|Time for tea after #?
Marble|Would you carve # into stone?
Rook|Next move after #?
Sparrow|Who saw # from up high?
Cinder|Who could use a light after #?
Feather|From way up high, could you make out #?
Oatcake|Shall we talk over # at supper?
Lintel|Could the doors be kept clear for #?
Tumbler|Where would you stand for #?
Comet|Who got the news of # home first?
Mustard|A little more on #, please?
Pigeon|Who should get word of #?
Ribbon|Best way to tie up a tale about #?
Saddle|Was there room round #?
Turnip|Anyone telling the tale of # over supper?
Walnut|Did # give you pause?
Biscuit|Could I hear a bit more about #?
Chalky|What if we drew # on the stones?
Damson|In a word, how was #?
Ferry|Did anyone across the water see #?
Chai|Need a little help after #?
Mei|Any way to see # from higher up?
Ra|How would you paint # in light?
Reemy|Could I help anyone after #?
Deji|What would you do next after #?
Wizard|A small question. What led up to #?
Aster|Does # feel different up close?
Oro|How would you answer #?
`.trim().split('\n').map(row=>row.split('|')))
// And a way to see it differently. It answers somebody's worry about any deed, says nothing about having seen it, and makes no
// light of the risk.
const differ=Object.fromEntries(`
Pebble|Some weight has its uses, I think.
Fennel|I’d taste it again before I spat it out.
Tansy|Oh, I rather like a bit of a stir!
Wick|My eye says give it a second look.
Bramble|Say what you like. I’d allow it.
Sorrel|A sharp bite isn’t always a bad one.
Linden|There’s room for that here, I’d say.
Thimble|One rough stitch doesn’t spoil the coat.
Juniper|A little wildness does a town good.
Cobble|This street has carried worse than that.
Saffron|I’d call it bold, and leave it there.
Plum|Hmm. I’d have done it too, honestly.
Larch|From a bit further off it looks all right.
Minnow|We small ones don’t mind a few waves.
Clove|A pinch of danger wakes you up.
Teasel|You worry, I’ll laugh. Fair split?
Barley|Folk need a bit of room to try things.
Quill|I’d read to the end before I judged it.
Lark|Not every loud note is a wrong one.
Copper|I’d wait to ring the alarm on this one.
Nettle|For once I don’t mind. Let it go.
Heron|Patience. It may turn out well.
Tally|By my count, no harm so far.
Button|It’s a small thing. We can mend small things.
Cricket|My heart jumped, and it liked it.
Maple|I’d trust them a little further.
Dapple|There’s a brighter side, if you turn round.
Flint|Hard isn’t the same as cruel.
Pippin|Aw, let them have another go!
Sedge|The bank has seen higher water than this.
Tumble|If nobody ever wobbled, nobody would learn.
Birch|I’d leave that line in the drawing.
Velvet|With respect, I found nothing unkind in it.
Candle|It needn’t frighten us. Not yet.
Bobbin|Every good dance has one wild step.
Acorn|I’d like to be that brave one day.
Skein|Follow it a bit longer before you cut it.
Pepper|Too mild for me, if anything.
Thistle|I’m prickly too, and I’d let it be.
Apricot|Maybe it was meant kindly?
Kettle|Let it cool, then tell me it was bad.
Marble|It stands up well enough, to my mind.
Rook|There was a plan in it, I’d bet.
Sparrow|You can’t fly with both feet down!
Cinder|A spark isn’t a fire. Keep calm.
Feather|It may land softer than you think.
Oatcake|Nothing there to put me off my lunch.
Lintel|The house still stands. That’ll do me.
Tumbler|I’ve taken bigger falls and come up smiling.
Comet|Quick doesn’t have to mean careless.
Mustard|Go on, a little heat never hurt.
Pigeon|I’d carry that home as good news.
Ribbon|Let it run out a little, then see.
Saddle|Give it some rein. It’ll settle.
Turnip|Plain truth, it didn’t bother me.
Walnut|Crack it open first. Then we’ll know.
Biscuit|I was nervous too, and it was fine.
Chalky|That’s one mark I wouldn’t rub out.
Damson|I’ll be honest. I’d stand by it.
Ferry|We’ll all get across, same as ever.
Chai|I’d stand next to them and find out.
Mei|There’s wind enough up there for all of us.
Ra|Look at it in a kinder light.
Reemy|I think they’ll learn from it. Let’s see.
Deji|Strong hands can be careful ones.
Wizard|Every knot has two ends. Pull the other.
Aster|Next time it could go another way. Wait and see.
Oro|I can carry that. Don’t you worry.
`.trim().split('\n').map(row=>row.split('|')))
// The same person has different first words for a street in danger,
// a neighbour helped, somebody in flight and a match of hands or light.
const moments=Object.create(null)
for(const row of `
Pebble|*. Mind your footing.|*. Weight off my chest.|@. Even I looked up.|I’m marking # with a white stone.
Fennel|Stand clear, please. *.|*. Something warm for them?|I might have let my tea cool over #.|Well, there’s a little bite to #.
Tansy|Oh, careful! *!|Oh, thank goodness. *!|Can you see? @!|Ooh, my eyes! @!
Wick|*. Keep a clear way out.|*. I’ll keep a little light on.|A bright point to follow. @.|Don’t blink. @.
Bramble|*. Back a step, all of you.|Good. *. That’ll do.|Fine, I looked. *.|You can have my view of #.
Sorrel|*. A sharp turn of things.|A sweet moment. *.|There goes my breath. @!|Bit of a kick to #!
Linden|*. Come stand by me.|*. I can breathe easy now.|I could sit all day and watch #.|Some quiet after #, please.
Thimble|*. Give it a wide hem.|*. I can put my needle down.|Room on my sleeve for #?|Small detail worth keeping. *.
Juniper|A little space, please. *.|That’s a relief. *.|I’ll remember how high I looked for #.|Let me think on # awhile.
Cobble|*. Clear the paving.|*. A clear road home, I hope.|My shoes felt heavy watching #.|#. My feet stayed put.
Saffron|*. That took my colour away.|*. I’d paint that warm gold.|Sky blue for #. Oh, yes.|I want every shade of #.
Plum|*. My eyebrow is staying up.|Oh, good. *. Tea?|I looked quite dignified until #.|*. My considered opinion? Hm.
Larch|*. I’ll stand back here.|*. There’s room to rest here.|No ladder long enough for #!|From my end of the street, @.
Minnow|*. Leave room by the water.|*. I’ll save a dry seat.|Think a fish could match #?|Does # make ripples?
Clove|*. Go easy, please.|*. Let me bring a little food.|A pinch of air and @!|Just enough spice in #.
Teasel|*. No teasing this time.|*. I can grin again.|Someone hold my hair. @!|You should see my hair after #.
Barley|Keep the way clear. *.|*. I’ve a seat to spare.|Worth a cold lunch, #.|*. Talk for the supper table.
Quill|*. Leave a path, please.|*. Best sentence of the day.|I ran out of page at #.|An opening for a story. *.
Lark|*. Let’s keep our voices low.|*. A good note to come in on.|Up a whole octave! @!|I’m tapping out the beat of #.
Copper|*. I’d ring a warning.|*. Ring the little bell.|A bell up there, please. @!|There’s my starting bell. *.
Nettle|*. Give that a wide berth.|*. Yes, I was worried.|Head up. @. Quick about it.|No fuss. I saw #.
Heron|*. Stand well clear.|*. Worth standing watch.|I stretched my neck for #.|Perfectly still, I watched #.
Tally|*. Count heads, please.|*. One worry fewer.|I lost count halfway through #.|On the beat, right there. *.
Button|*. Everyone in one piece?|*. I’ll pin that to my heart.|Pop goes a button if I try #!|I’ve just the badge for #.
Cricket|*. Can everyone hear me?|*. I could chirp all night.|How high can I sing? @!|My turn to call it. @!
Maple|*. I hope no one is hurt.|*. Oh, that warmed me.|What a view up there. *.|I’ll sit here and take in #.
Dapple|*. Look twice before you go.|*. I can stop looking back.|I’m seeing spots after #.|Both sides of #, please. In colour.
Flint|*. Clear the edges.|*. Good. Breathe.|Fast as a spark. @.|Sharp timing. @.
Pippin|Careful, careful! *!|Yes! Oh, yes! *!|There! Up there! @!|I saw it, I saw it! @!
Sedge|*. Give the bank some room.|*. Sit by the water a while?|Even the wind could learn from #.|I’ll let the water settle after #.
Tumble|*. Steady on your feet.|*. There. I can stand up now.|Which way’s up after #?|My head’s still spinning. *.
Birch|*. Mark a safe way round.|*. I’ll save a page for that.|See how I’d draw #? One long line.|Fresh page for #.
Velvet|*. Gently now, please.|*. I can unclench my gloves.|I do envy the view from #.|If you’ll pardon my staring, @.
Candle|*. Keep the little ones close.|*. I’ll leave a lamp burning.|A light for the way back. *.|*. I’ll keep my light steady.
Bobbin|*. Everyone back a little.|*. That’s the part I’d play.|I need longer strings for #.|My little stage could hold #.
Acorn|*. Look out for small feet.|*. Is it all right to come out?|On tiptoe I could just see #.|I’m tall enough to see this. @!
Skein|*. Hold the picture there.|*. Let’s keep that bit.|Slower, please. Let me take in #.|Let’s take # a piece at a time.
Pepper|*. I’m holding my breath.|*. Whew. Soup, anyone?|A little rush of heat. @!|I’m all fired up over #!
Thistle|Watch yourself. *.|*. I do feel better for it.|Hats off for #.|Can’t look away from #.
Apricot|*. Oh, please be careful.|*. My cheeks hurt from smiling.|I went a little pink at #.|Pink cheeks here after #.
Kettle|*. Easy. Let things cool.|*. I’ll put the water on.|It makes me want to whistle. *.|That brings me to the boil. *.
Marble|*. Watch your step here.|*. One for the mantelpiece.|I couldn’t carve # fast enough.|Cut # deep in stone, I say.
Rook|*. Leave an open square.|*. Room to move again.|A move I can only dream of. *.|My turn to watch. @.
Sparrow|*. Mind the little ones!|*. I’ll tell the rooftops!|Make room on the roof! @!|Down a perch to see #.
Cinder|*. Don’t crowd in.|*. A warm little moment.|Imagine the sparks if I tried #!|A glimmer of what’s possible. *.
Feather|*. Light feet, please.|*. I feel lighter already.|Let me drift up there too. *.|Let me watch # a little longer.
Oatcake|*. Need another pair of hands?|*. Time for something to eat.|How does the air taste after #?|Pass the tea. Let’s talk about #.
Lintel|*. Leave the doors free.|*. My door’s open to them.|No doorway high enough for #.|A fine thing to frame. *.
Tumbler|*. Keep your balance.|*. Both feet under me again.|Feet over ears if I try #.|Where’s the beat in #?
Comet|*. Wait for the way to clear.|*. Can I tell the others?|Now I want a race. @!|I could hardly keep up with #!
Mustard|*. I’d give them room.|*. A little bite to eat?|A dash of sky! @!|Now there’s a bit of heat. *.
Pigeon|*. Make a lane, please.|*. Good news to carry.|I’ll take the low way. @!|Anyone want word of #?
Ribbon|*. Leave a wide loop round it.|*. I can untie that knot now.|A long tail of silk would suit #.|*. I’d love to trace the pattern.
Saddle|*. Easy on the reins.|Steady now. *. Good.|Can anyone keep pace with #?|Slow to a walk and watch. @.
Turnip|*. Leave a gap in the crowd.|*. Supper for one more?|Down here at the roots, @!|Forgot all about supper. *.
Walnut|*. Give them a little space.|*. There’s a weight lifted.|I’m still trying to take in #.|A hard one to read. *.
Biscuit|*. Careful, things break.|*. I’d share my last crumb.|How do you hold on through #?|I could watch # all through tea.
Chalky|*. I’d mark a way round.|*. A little star in the margin.|One street’s too short to draw #!|Hold that pose for me. @.
Damson|*. Best give it a little time.|*. I’ll stop fretting now.|Short version? @.|I’ll give it to you straight. *.
Ferry|*. Keep the crossing clear.|*. I’ll wait for them here.|A quick way across. @!|I’m taking word of # to the quay.
Chai|*. I’ll take the front.|*. I’m right here if needed.|Some view from up there. *.|I saw #. Who’s watching the sides?
Mei|*. Give them a way through.|*. I’d walk with them a bit.|The high road for me too. @.|Another angle on #, please.
Ra|*. I’ll keep the path lit.|*. A little brighter already.|Look how the light moves. @!|Save me the light of #.
Reemy|*. Anyone need a hand?|*. I’ve got light to share.|Next time, take me too. *.|I want to learn something from #.
Deji|*. Watch what’s in reach.|*. Hands free if they need me.|I’d need a good grip for #.|I’m watching the hands. @.
Wizard|*. Shall we step aside?|*. A rather welcome turn.|A useful trick, that. *.|Worth a good long study, #.
Aster|*. Look out for one another.|*. I’ll keep an eye out.|Could I get a clear run at #?|I’m watching what follows #.
Oro|*. Give it room. Plenty.|*. I’ll be glad of that.|I’ll admit, I looked up. *.|All right, you have my attention. @.
`.trim().split('\n')){
  const [name,danger,relief,flight,contest]=row.split('|')
  moments[name]={danger,relief,flight,contest}
}
export const script=Object.create(null)
for(const row of parts.trim().split('\n')){
  const [name,lean,tell,wonder,worry,joke,stand,peace,care]=row.split('|')
  script[name]=Object.freeze({lean,tell,wonder,worry,joke,stand,peace,care,...moments[name],ask:ask[name],after:after[name],differ:differ[name]})
}
Object.freeze(script)
