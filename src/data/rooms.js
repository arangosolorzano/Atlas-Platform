import { blankRecord } from '../../shared/schema.js';

export * from '../../shared/schema.js';

// Sample site layout. Replace with your own buildings / floors / zones.
// `map` is optional: set it to an image under /public (e.g. '/floorplans/level-1.png')
// and add per-room `coords` ({ ROOM: { x, y } } as % of the image) to place
// clickable room labels on the plan. Areas without a map show a room grid.
const range = (prefix, from, count) => Array.from({ length: count }, (_, i) => `${prefix}${from + i}`);

export const AREAS = [
  { name: 'Building A · Ground', rooms: range('A', 1, 12), map: null },
  { name: 'Building A · Level 1', rooms: range('A', 101, 16), map: null },
  { name: 'Building A · Level 2', rooms: range('A', 201, 16), map: null },
  { name: 'Building B · Ground', rooms: range('B', 1, 10), map: null },
  { name: 'Building B · Level 1', rooms: range('B', 101, 14), map: null }
];

export const SEED_ROOMS = AREAS.flatMap(a => a.rooms.map(r => blankRecord(a.name, r)));
