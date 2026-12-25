# What we learned from others

No outside library, font, picture, model or sound is in this repository. The code was written for it. These are the outside ideas, sums and measurements it stands on.

## Code and sums

| What | Who | Licence | Where here |
|---|---|---|---|
| HALFLIGHT: the idea of reading a whole drawn stroke as a move (its commit 1a542a30, `src/mouse.js`). The reader here was written fresh. | Jason Michalas | MIT | `fight/stroke.mjs` |
| The five numbers of the filmic tone curve fitted to ACES (2.51, .03, 2.43, .59, .14), https://knarkowicz.wordpress.com/2016/01/06/aces-filmic-tone-mapping-curve/ | Krzysztof Narkowicz | published by its author on that page | `fight/daylight.glsl.mjs`, `fight/daylight.camera.mjs`, `city/skin/light.mjs` |
| mulberry32, a small seeded dice, https://gist.github.com/tommyettinger/46a874533244883189143505d203312c | Tommy Ettinger | public domain | `fight/build.mjs`, `fight/trace.mjs`, `laws/powers/acts.mjs`, `tests/replay.mjs` |
| FNV-1a, a short print of a longer text, http://www.isthe.com/chongo/tech/comp/fnv/ | Glenn Fowler, Landon Curt Noll and Kiem-Phong Vo | public domain | tests, `fight/awaken.mjs` |
| Sprite stacking: a solid cut from flat drawings, <https://github.com/danielwh2/sprite-stacking>. Our own small version. None of that code was run or copied. | Daniel White | MIT | `laws/carve/` |
| Rattle, the language the small rules in the `src/lib.rt` files are written in, <https://github.com/anthropics/rattle>. Neither the language nor a compiler is in this repository. | its authors | see its own page | the folders whose names end in `rattle`, and `fight/beat`, `fight/key`, `fight/thumb` |

## Measurements

All of them are listed one by one, with the paper each comes from, in `SOURCES` in `matter/matter.table.mjs`.

- Metals, glass and water: <https://refractiveindex.info>, whose database is CC0.
- Colour charts and Munsell colours turned to light: worked out with the colour-science package, https://github.com/colour-science/colour (BSD 3-Clause). Only the results are here.
- Light sent back by concrete: the value .30 from pvlib, https://github.com/pvlib/pvlib-python (BSD 3-Clause).
- Names of object colours: the Japanese standard JIS Z 8102.
- Strong and light materials in `laws/structures`: the maker's data sheet for Toray T1100G fibre, and a 2018 paper in Nature Nanotechnology on bundles of carbon nanotubes.

## Methods from papers

Each was written fresh from the idea, and the comment beside the code names its source.

- Surfaces and bodies: S. Gibson 1998 (surface nets), C. Ericson 2005 (distance to a triangle), P. de Leva 1996 (how a body's weight is shared out), Mueller, Kim and Chentanez 2012 (hair that follows its leader), Ekman and Friesen 1978, Prkachin and Solomon 2008 (faces).
- Light: Walter and others 2007, Heitz 2014, Karis 2014 (rough metal), Penner 2011 (skin), Kajiya and Kay 1989, Scheuermann 2004 (hair), Estevez and Kulla 2017 (cloth), Garg and Nayar 2007 (rain), Pope and Fry 1997, Morel and Prieur 1977, Lekner and Dorf 1988 (water).
- Weather and sea: Marshall and Palmer 1948, Gunn and Kinzer 1949, Atlas, Srivastava and Sekhon 1973, Hasselmann and others 1973, Cox and Munk 1954, Monahan and O'Muircheartaigh 1980. A hole in the sea that falls shut: Rayleigh 1917. A bubble that rises: Davies and Taylor 1950. A body or a stone hitting water: von Karman 1929, Clanet and others 2004.
- Breaking, burning and sparks: Grady 1982, Roberts and Wells 1954, Tabor 1951, Niemeyer, Pietronero and Wiesmann 1984, Kim and others 2007, Lebedev and Skal'skaya 1962, Mulholland and Croarkin 2000.
- Falling into step: Huygens 1665 (two clocks on one wall), Adler 1946, Kuramoto 1975, Dorfler, Chertkov and Bullo 2013.
- Heavy things and light: Einstein 1905, 1915 and 1936 (speeds together, light that bends, the ring round a well), Schwarzschild 1916 (from where no light comes back), Plummer 1911 (a pull that is soft in the middle).
- Running: Alexander and Jayes 1983 (how a stride grows with speed).
- Finding a way: Dijkstra 1959.

If something here belongs to you and is named wrongly or not at all, that is our mistake.
