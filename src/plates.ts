const originals = [
  { name: 'Port of Dawn', image: require('../assets/plate0.png') },
  { name: 'The White Whale', image: require('../assets/plate1.png') },
  { name: 'The Tempest', image: require('../assets/plate2.png') },
  { name: 'Treasure Island', image: require('../assets/plate3.png') },
  { name: 'The Tidal Abbey', image: require('../assets/plate4.png') },
  { name: 'The Kraken', image: require('../assets/plate5.png') },
  { name: 'Twenty Thousand Leagues', image: require('../assets/plate6.png') },
  { name: 'Northwest Passage', image: require('../assets/plate7.png') },
  { name: 'The Invisible City', image: require('../assets/plate8.png') },
  { name: 'The Smugglers’ Arch', image: require('../assets/plate9.png') },
  { name: 'Mirror Lake', image: require('../assets/plate10.png') },
  { name: 'The Last Keep', image: require('../assets/plate11.png') },
  { name: 'Sea of Sand', image: require('../assets/plate12.png') },
  { name: 'The Wishing Tree', image: require('../assets/plate13.png') },
  { name: 'Midnight Express', image: require('../assets/plate14.png') },
  { name: 'Windmill Vale', image: require('../assets/plate15.png') },
  { name: 'The Hanging City', image: require('../assets/plate16.png') },
  { name: 'Northern Lights', image: require('../assets/plate17.png') },
  { name: 'The Star Reader', image: require('../assets/plate18.png') },
  { name: 'The Hidden Falls', image: require('../assets/plate19.png') },
];

// Each sheet holds three separate panoramas. Bounds omit the seams.
// The order here is also the keyboard order in /art.
type Plate = { name: string; image: number; band?: [number, number] };
const tides = require('../assets/tides.png');
const woods = require('../assets/woods.png');
const voyages = require('../assets/voyages.png');
const afterHours = require('../assets/after-hours.png');
const remains = require('../assets/remains.png');
const rooms = require('../assets/rooms.png');
const traces = require('../assets/traces.png');

export const firstPanorama = originals.length;
export const plates: Plate[] = [
  ...originals,
  { name: 'Soundings', image: tides, band: [0, 339] },
  { name: 'The Empty Swing', image: woods, band: [346, 683] },
  { name: 'One More Page', image: voyages, band: [347, 682] },
  { name: 'Across the Pass', image: afterHours, band: [350, 680] },
  { name: 'First Coffee', image: afterHours, band: [0, 340] },
  { name: 'The Last Tram', image: require('../assets/winter.png'), band: [345, 684] },
  { name: 'The Light on the Rope', image: remains, band: [0, 347] },
  { name: 'The Long Way Home', image: voyages, band: [685, 1024] },
  { name: 'Two for Supper', image: woods, band: [687, 1024] },
  { name: 'The Bookmark', image: traces, band: [344, 680] },
  { name: 'After the Rain', image: rooms, band: [0, 338] },
  { name: 'Two Seats', image: rooms, band: [348, 677] },
  { name: 'The Squall', image: voyages, band: [0, 341] },
  { name: 'The Keeper', image: tides, band: [685, 1024] },
  { name: 'The Sunken Gate', image: tides, band: [346, 680] },
  { name: 'The Mooring', image: remains, band: [355, 677] },
  { name: 'The Swimmer', image: traces, band: [0, 340] },
  { name: 'The Mill Path', image: require('../assets/faraway.png'), band: [345, 677] },
  { name: 'Christmas Eve', image: remains, band: [686, 1024] },
  { name: 'Past the Cabin', image: traces, band: [685, 1024] },
];
