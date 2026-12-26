// Each sheet holds three separate panoramas. Bounds omit the seams.
type Plate = { name: string; image: number; band: [number, number] };
const tides = require('../assets/tides.png');
const woods = require('../assets/woods.png');
const voyages = require('../assets/voyages.png');
const afterHours = require('../assets/after-hours.png');
const remains = require('../assets/remains.png');
const rooms = require('../assets/rooms.png');
const traces = require('../assets/traces.png');

export const plates: Plate[] = [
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
