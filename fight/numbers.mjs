// Every number of the open world, in one place. Change them here and reload the page: nothing else has to be touched.
// Metres, seconds, metres a second. One body is about four metres tall, so 16 m/s is four of its own lengths a second.
// n is how many Super Atoms a body holds, 1 to 12.

// ------------------------------------------------------------- moving, growing, fighting or not
export const TABLE=Object.freeze({
  // on the ground
  jog:n=>15+.6*n,run:n=>20+8.4*n,    // m/s with the stick pushed, and at a run. At twelve a run is a blur
  accel:n=>112+14*n,first:6,         // m/s²: full jog in 0.15 s. first: m/s your first step gives you at once
  brake:n=>130+6*n,bite:1.5,         // m/s², and how much of a higher speed goes with every second on top: a jog stops in 0.12 s
  coast:.7,                          // per s: how much speed you lose while you land running with the stick still pushed
  slides:27,                         // m/s²: what slows somebody who was knocked along the ground
  grip:n=>150+16*n,turn:13,          // m/s² sideways, and at most this many radians a second: 540 degrees a second at a jog, wider the faster you are
  jump:n=>13+1.4*n,fall:22,sink:4,   // m/s up, m/s² down, m/s down while you glide
  early:.16,late:.12,                // s: a jump pressed this long before the ground still counts, and one this long after its edge too
  glide:15,                          // m/s: a boost in the air before you can fly pushes you forward this fast at least, and you glide
  stand:2.2,wade:.7,                 // m: from the floor to the middle of a body that stands on it, and how much of it running over water keeps dry
  skim:20,scale:20,                  // m/s that carries you over water, and up a wall
  // leaving the ground
  lift:54,leap:30,                   // m/s on the ground at which you leave it for the first time. Six Super Atoms run that fast. Or jump at `leap` and hold it
  // in the air
  cruise:46,boost:n=>78+9*n,         // m/s
  long:2,longer:1,                   // s, share: after this long straight on in a boost it grows by this share more
  dive:.4,                           // share a boost gains when you point straight down
  hold:240,push:620,chase:.84,       // m/s², how quickly you gather way without and with a boost. The machine is always this much slower than you, so you can leave
  still:2.4,swerve:2.2,              // per s: hands off, and this share of a high speed goes every second until you hover. The same, for turning at speed
  let:.8,                            // s: let go of a boost and you slow to a cruise in about this long
  hopUp:26,                          // m/s a jump gives you while you fly
  legs:2500,                         // m from the town: on foot you get no further out than about this. Flying has no such line
  thin:250,fast:1000,                // m: above the roofs, each of these adds the whole boost once more, up to `fast` m/s
  tide:4,deep:1500,                  // far from every world the way itself carries you: this many times your own speed more, from this height on
  // Super Atoms
  most:12,start:1,total:24,          // what one body can hold, what each starts with, how many there are for the two
  gather:12,take:3.2,patience:12,    // m, m, s: a loose Super Atom comes to you from here, and is yours here. Below what flying takes, one comes by itself when you found none for this long
  gain:2.6,shake:2.6,                // s: at the soonest, a landed blow brings you a loose one, and a blow that breaks your focus shakes one out
  // a blow
  carry:30,                          // m/s: how much of somebody's own flight a blow of yours follows. More than this and a fight drags you across the sky
  help:n=>12+n,helped:.33,         // m a blow helps you to its mark from, and for how many seconds
  brings:1.5,                        // s: how long the machine flies at you with a blow it meant from too far away
  short:.14,                         // s: the longest a blow that missed keeps you from the next one
  force:n=>.42+.58*Math.pow(Math.min(12,n)/12,.7), // how hard it is, against one with all twelve
  thrown:n=>28+6*Math.pow(n,1.6),    // m/s, the most it can throw somebody, by how many the one who hit holds. Twelve throw as far as ever
  // fighting or not
  near:26,                           // m: in calm a blow this near to somebody is meant for them
  comes:160,                         // m: call somebody out from further than this and they step out of the light beside you
  sore:14,forgets:4,                 // plates you break on somebody who only lives here before it is a fight, whatever broke them (one thing breaks 13 at most, so one accident is none), and s without a chip after which that is forgotten
  hush:1.2,                          // s after a fight ends in which a blow already on its way does not start it again
  away:60,awayFor:1.6,gone:400,      // m, s, m: this far, for this long, steering away, and the fight is over. Past the last one it is over at once
  heal:.15                           // s for each plate that comes back while nobody fights
})

// ------------------------------------------------------------- hands
// ready: the wind-up. live: how long it can land. after: the way back. reach: from middle to middle. push and lift: what it does to
// the other. reel: how long they stumble. down: how long they have no say at all. stop: how long the world holds still when it lands.
export const MOVES=Object.freeze({
  jab:   {ready:.07,live:.07,after:.16,reach:2.9,push:5, lift:0,  reel:.30,down:0,  stop:.045,energy:1.1e6,bite:.20},
  cross: {ready:.09,live:.08,after:.19,reach:3.0,push:7, lift:0,  reel:.38,down:0,  stop:.06, energy:1.8e6,bite:.28},
  kick:  {ready:.16,live:.10,after:.30,reach:3.4,push:21,lift:4,  reel:.72,down:0,  stop:.10, energy:7e6,  bite:.62},
  pass:  {ready:.05,live:.5,after:.16,reach:3.7,push:13,lift:3,  reel:.62,down:0,  stop:.05,energy:3.4e6,bite:.40}, // at speed: a hit as you go by (gears.mjs)
  launch:{ready:.15,live:.11,after:.26,reach:3.0,push:2, lift:15.5,reel:.3,down:.95,stop:.12, energy:6e6,  bite:.44},
  knee:  {ready:.07,live:.11,after:.14,reach:3.4,push:3, lift:7.5,reel:.2, down:.62,stop:.05, energy:1.6e6,bite:.20},
  hook:  {ready:.08,live:.11,after:.16,reach:3.4,push:4, lift:8,  reel:.2, down:.66,stop:.06, energy:2.2e6,bite:.24},
  slam:  {ready:.16,live:.11,after:.28,reach:3.2,push:3, lift:-14,reel:.4, down:.95,stop:.12, energy:8e6,  bite:.60},
  send:  {ready:.16,live:.11,after:.30,reach:3.4,push:40,lift:8,  reel:.4, down:.85,stop:.13, energy:8e6,  bite:.60},
  spike: {ready:.13,live:.12,after:.30,reach:3.6,push:9, lift:-40,reel:.4, down:1.15,stop:.12,energy:9e6,  bite:.66}
})
export const HANDS=Object.freeze({
  ground:['jab','cross','kick'],air:['knee','hook','spike'],
  chain:.62,keep:.38,cancel:.08,         // s: the next one counts as the same chain this long, an early press is kept this long, and it may follow a landed one this soon
  close:2.35,near:9.5,nearAir:17,         // m: where a step in ends, and from how far it is taken, on the ground and after somebody in the air
  stepIn:34,stepFor:.24,run:24,           // m/s, s: how fast a step in is and how long it may last. Above `run` m/s the first blow is the running kick
  dodge:38,dodgeFor:.25,safe:[0,.18],dodgeWait:.40, // m/s, s: a dodge step, when in it nothing lands. A second one at once, then this much rest
  opens:5,openFor:2.6,                    // so many blows on one guard inside so many seconds, and it gives way
  most:6,within:1.3,proof:.9,             // after so many in a row, each this soon after the last, nothing stops them for this long
  wind:.9,wound:.9,                       // s, share: a heavy blow held while you stand still winds up this long, then hits this much harder. It gathers no light
  breaks:.35,                             // s: wound up at least this long, it goes through a guard
  out:{from:2,costs:.25,free:14,push:26,safe:.45}, // a break-out: from which blow in a row, the share of a full light it costs, s until one is free without that light, m/s that sends them off, s in which nothing lands after it
  rush:{fast:80,longest:.42,from:60,after:.9},     // after somebody you sent off: m/s, s, m, and how many s after your blow the jump still means that
  missed:.10,                             // s: the way back from a blow that found nobody. It never holds your feet
  dodgeAir:78,                            // m/s: a dodge while you fly
  slow:.22,through:.9,guarding:.42,                  // the share of your pace a move on somebody, a move on nobody and a guard leave you
  apart:1.75                              // m: two bodies standing on the ground are never nearer than this
})
