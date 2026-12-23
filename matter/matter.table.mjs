// What each thing is made of, in linear light, with where every number came from.
//
// Three honest grades. `table`: worked out here from the measured table itself (the wavelengths 400 to 700 nm, the 1931 observer,
// daylight D65). `quoted`: a number a named source gives, read in an excerpt and not in the full paper. `chosen`: no measurement was
// found; picked by eye, with the reason. How rough a thing is (`rough`) was chosen for all of them: no table of it was found.
//
// color: how much light comes back, or for a bare metal how much it mirrors face on. drinks: how far water gets in, 0 to 1.
export const GRADES=Object.freeze(['table','quoted','chosen'])
const entry=o=>Object.freeze(o)
export const SOURCES=Object.freeze({
  karlsson:entry({what:'Karlsson and Ribbing 1982, J. Appl. Phys. 53, 6340: n and k of stainless steel',read:'the table, in the refractiveindex.info database (CC0)'}),
  johnsonIron:entry({what:'Johnson and Christy 1974, Phys. Rev. B 9, 5056: n and k of iron',read:'the table, in the refractiveindex.info database (CC0)'}),
  johnsonGold:entry({what:'Johnson and Christy 1972, Phys. Rev. B 6, 4370: n and k of gold',read:'the table, in the refractiveindex.info database (CC0)'}),
  querry:entry({what:'Querry 1985, report CRDC-CR-85034: n and k of copper with 10 and 30 parts zinc',read:'the table, in the refractiveindex.info database (CC0)'}),
  rubin:entry({what:'Rubin 1985, Sol. Energy Mater. 12, 275: n and k of clear and green soda lime window glass',read:'the formula and table, in the refractiveindex.info database (CC0)'}),
  daimon:entry({what:'Daimon and Masumura 2007, Appl. Opt. 46, 3811: n of water at 20 C',read:'the formula, in the refractiveindex.info database (CC0)'}),
  babel:entry({what:'the 24 patch colour chart, average of 30 charts: patches dark skin and light skin',read:'the spectra, in the colour-science package'}),
  jis:entry({what:'JIS Z 8102, names of object colours, with a Munsell value for each',read:'pages that reprint its table; Munsell turned to linear light with the colour-science package'}),
  coblentz:entry({what:'Coblentz 1912, NBS Bulletin 9, 283: lampblack sends back about 1.5 parts in a hundred, bond paper 75',read:'an excerpt'}),
  limestone:entry({what:'Colour of rain washed limestone in Madrid, Geosciences 2016, 6(1), 4: pale stone above L* 74',read:'an excerpt; a* 1.5 and b* 10 were chosen'}),
  crust:entry({what:'Black crust on a monastery wall, Applied Sciences 16(4), 2080: L* 30.72, a* 2.00, b* 7.59',read:'an excerpt'}),
  scheinost:entry({what:'Scheinost and Schwertmann 1999, Soil Sci. Soc. Am. J. 63, 1463: lepidocrocite 6.8YR 5.5/8.2',read:'a later paper that reprints the average'}),
  pvsyst:entry({what:'PVsyst table of ground albedo: concrete .25 to .35',read:'the value .30, in the pvlib package'})
})
const M=(color,rough,o)=>entry({color:Object.freeze(color),metal:0,drinks:0,rough,...o})
const JIS=['jis']
export const MATTER=Object.freeze({
  // timber, and what is put on it
  cedar:M([.37,.20,.11],.68,{grade:'chosen',drinks:1,why:'reddish brown heartwood, about L* 55. Papers on the colour of cedar were found, their averages were not'}),
  silver:M([.262,.236,.209],.86,{grade:'chosen',drinks:1,why:'wood after the sun has broken its brown down and rain has carried it off: papers say pale grey, none that was read gives a number'}),
  tea:M([.0977,.0563,.0401],.62,{grade:'quoted',from:JIS,drinks:.8,say:'burnt tea brown, 5YR 3/2: smoked and oiled timber'}),
  vermilion:M([.8228,.081,.0759],.40,{grade:'quoted',from:JIS,drinks:.1,say:'6R 5.5/14'}),
  bengara:M([.2481,.0451,.0345],.55,{grade:'quoted',from:JIS,drinks:.3,say:'8R 3.5/7: iron oxide paint'}),
  red:M([.4518,.0604,.0512],.36,{grade:'quoted',from:JIS,drinks:.1,say:'vermilion over bengara, as deep as the two together: the middle of their logarithms'}),
  // paper and cloth
  paper:M([.8275,.7593,.6681],.92,{grade:'quoted',from:['jis','coblentz'],drinks:.6,say:'undyed fibre, 10YR 9/1. It sends back .77, and bond paper was measured at .75'}),
  ivory:M([.7321,.6624,.5256],.92,{grade:'quoted',from:JIS,drinks:.6,say:'2.5Y 8.5/1.5: the same paper after years of sun'}),
  cloth:M([.0172,.0695,.1433],.90,{grade:'quoted',from:JIS,drinks:.9,say:'indigo, 2PB 3/5'}),
  madder:M([.3485,.0141,.0394],.90,{grade:'quoted',from:JIS,drinks:.9,say:'4R 3.5/11'}),
  teal:M([.10,.42,.46],.80,{grade:'chosen',drinks:.9,why:'the fighter\'s own colour, kept as the first picture has it'}),
  // metals
  bronze:M([.96,.714,.463],.30,{grade:'table',from:['querry'],metal:1,nk:[[.32,3.396],[.519,2.415],[.98,1.945]],say:'90 copper, 10 zinc, sold as commercial bronze. No table of copper with tin was found'}),
  bell:M([.908,.779,.422],.20,{grade:'table',from:['querry'],metal:1,nk:[[.444,3.695],[.527,2.765],[1.094,1.829]],say:'70 copper, 30 zinc: brass'}),
  brown:M([.11,.065,.04],.55,{grade:'chosen',drinks:.2,why:'bronze after its first years, before it turns green: described everywhere, no number was found'}),
  verdigris:M([.0939,.2277,.1452],.78,{grade:'quoted',from:JIS,drinks:.4,say:'4G 5/4: the green pigment made from copper'}),
  steel:M([.528,.514,.493],.42,{grade:'table',from:['johnsonIron'],metal:1,nk:[[2.911,3.089],[2.95,2.932],[2.584,2.767]],say:'iron'}),
  stainless:M([.668,.64,.597],.32,{grade:'table',from:['karlsson'],metal:1,nk:[[2.44,4.182],[2.044,3.673],[1.678,3.117]]}),
  gold:M([1,.729,.364],.24,{grade:'table',from:['johnsonGold'],metal:1,nk:[[.156,3.602],[.424,2.472],[1.383,1.916]],say:'its red is a little past what a screen can show, held at 1'}),
  slate:M([.075,.085,.105],.42,{grade:'chosen',drinks:.05,why:'dark paint on the plates of the steel quarter, half as bright as the first picture had it'}),
  newRust:M([.4887,.1865,.0346],.92,{grade:'quoted',from:['scheinost'],drinks:.8,say:'lepidocrocite, four fifths of the rust on steel two years out in the rain'}),
  rust:M([.2801,.0367,.022],.90,{grade:'quoted',from:JIS,drinks:.8,say:'red rust, 9R 3.5/8.5'}),
  // glass and water
  glass:M([.012,.016,.0155],.04,{grade:'table',from:['rubin'],n:1.5251,say:'what mirrors is measured. The little that comes back from inside has the tint green glass lets through; how little was chosen'}),
  dust:M([.32,.27,.21],.85,{grade:'chosen',drinks:1,why:'dry street dust on a pane, between concrete and sand'}),
  water:M([.004,.012,.013],.03,{grade:'table',from:['daimon'],n:1.3347,say:'what mirrors is measured. Its own colour belongs to the air law'}),
  ice:M([.72,.82,.86],.16,{grade:'chosen',drinks:0,why:'no block of the city is made of it yet'}),
  // stone
  stone:M([.5297,.4583,.37],.80,{grade:'quoted',from:['limestone'],drinks:1,say:'limestone the rain keeps clean, L* 74'}),
  sand:M([.52,.402,.252],.84,{grade:'chosen',drinks:1,why:'the same stone with a little yellow iron in it, so that two neighbours differ'}),
  concrete:M([.31,.30,.285],.78,{grade:'quoted',from:['pvsyst'],drinks:.9,say:'.30, with a little warmth chosen'}),
  crust:M([.0805,.0628,.0461],.92,{grade:'quoted',from:['crust'],drinks:.7,say:'soot and gypsum where no rain runs'}),
  weed:M([.030,.045,.024],.70,{grade:'chosen',drinks:.4,why:'what grows on a pier where the water reaches'}),
  soot:M([.015,.015,.015],.96,{grade:'quoted',from:['coblentz'],drinks:.2,say:'lampblack'}),
  // the living
  skin:M([.5465,.2988,.2167],.46,{grade:'table',from:['babel'],n:1.4,say:'the chart\'s light skin'}),
  skinDark:M([.172,.0839,.0575],.44,{grade:'table',from:['babel'],n:1.4,say:'the chart\'s dark skin'})
})
// What each number in the grid is made of. The low three bits are the matter, the rest the paint (fight/city.mjs).
const blocks={1:'glass',9:'glass',17:'glass',25:'glass',2:'tea',10:'red',3:'paper',11:'paper',19:'paper',4:'bronze',12:'verdigris',20:'bell',5:'steel',13:'slate',21:'glass',29:'glass',37:'glass',6:'stone',14:'sand',22:'stone',30:'concrete',48:'teal',49:'gold',50:'teal',51:'paper',56:'madder',57:'gold',58:'madder',59:'slate'}
const plain=['glass','glass','tea','paper','bronze','slate','stone','ice']
export function ofId(id){if(!Number.isInteger(id)||id<0||id>63)throw new RangeError('a block is 0 to 63');return Object.hasOwn(blocks,id)?blocks[id]:plain[id&7]}
