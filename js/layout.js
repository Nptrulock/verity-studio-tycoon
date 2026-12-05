/* Verity Ballet Studio Tycoon - LAYOUT (swap this file to change the map).
   Source: sheet A101.2 Overall Floor Plan (JS Design Group), 2173 W Main St, Lowell.
   Grid: 1 tile = 3 ft. x runs rear -> front (x=0 is the rear wall with the back exit, x=32.8 is the
   storefront on W Main St). y runs from the right-hand neighbor wall (y=0, the tall back wall in view)
   to the left-hand neighbor wall (y=13). The long side walls are shared with existing tenant spaces;
   the street is only on the short front end.
   Everything below is plain data: rooms, walls, doors, windows, walk graph, item spots, seats,
   outdoor strip, sign and mural config. Art and game code read it; nothing else hardcodes positions. */
(function () {
const L = {};
L.name = 'A101.2 floor plan (v2)';
L.ft = 3; // feet per tile
L.size = [32.8, 13];

// ---- rooms: r = main rect [x0,y0,x1,y1]; more = extra rects of the same room (L-shapes) ----
L.ROOMS = {
  out:      { name: 'Outside · 2173 W Main St', code: '', r: [32.8, -1, 42, 14.6], floor: 'walk' },
  lobby:    { name: 'Entry & Waiting Hall', code: '101 Entry · open front + hall', r: [16.77, 10, 30.63, 13], more: [[30.63, 7.67, 32.8, 13]], floor: 'tiered', wall: '#a9dcc9' },
  studioA:  { name: 'Studio A', code: '102 · gray Marley · 30\' x 41\'', r: [16.77, 0, 30.63, 10], more: [[30.63, 0, 32.8, 7.67]], floor: 'marleyA', wall: '#f4f2ee' },
  studioB:  { name: 'Studio B', code: '103 · speckled Marley · 25\' x 38\'', r: [3.9, 0, 16.77, 8.33], floor: 'marleyB', wall: '#f4f2ee' },
  hall:     { name: 'Hall in front of Studio B', code: 'posters, bench, coffee', r: [9.77, 8.33, 16.77, 13], more: [[0, 8.33, 9.77, 10.33]], floor: 'tiered', wall: '#a9dcc9' },
  changing: { name: 'Dressing Room', code: '104', r: [5.87, 10.33, 9.77, 13], floor: 'concrete', wall: '#e8d9ef' },
  lounge:   { name: 'Teacher Lounge', code: '105 · between the dressing room and bathroom', r: [2.17, 10.33, 5.87, 13], floor: 'concrete', wall: '#fbe7c6' },
  restroom: { name: 'Bathroom', code: '108', r: [0, 10.33, 2.17, 13], floor: 'tile', wall: '#bfe6e6' },
  elec:     { name: 'Electrical Closet', code: '106', r: [0, 5.27, 2.03, 8.33], floor: 'concrete', wall: '#cfd2d6' },
  mech:     { name: 'Mech Room', code: '107', r: [0, 0, 3.9, 3.8], floor: 'concrete', wall: '#cfd2d6' },
  storage:  { name: 'Costume Storage', code: 'the back hall past the bathroom', r: [2.03, 3.8, 3.9, 8.33], more: [[0, 3.8, 2.03, 5.27]], floor: 'concrete', wall: '#5b4a7a' },
};
L.LOCKS = { lounge: { cost: 500, stars: 0 }, studioB: { cost: 1000, stars: 1 }, storage: { cost: 1000, stars: 1 } }; // round game prices; stars = studio level index (★2 = 1)
L.ROOM_NUM = { lobby: '101', studioA: '102', studioB: '103', changing: '104', lounge: '105', elec: '106', mech: '107', restroom: '108' };
L.ROOM_ORDER = ['mech', 'elec', 'storage', 'restroom', 'lounge', 'changing', 'hall', 'studioB', 'studioA', 'lobby', 'out'];
L.PLATES = { lobby: [32.75, 9.9, 40, 'w'], studioA: [17.4, 10, 42], studioB: [16.0, 8.33, 42], changing: [9.77, 11.7, 42, 'w'], lounge: [4.0, 10.33, 42], restroom: [1.1, 10.33, 42], elec: [1.0, 8.33, 42], mech: [1.0, 3.8, 42] }; // room-number plates by each door
L.LABELS = { studioA: [24, 8.9], studioB: [10.3, 7.4], lobby: [24, 12.4], hall: [13.2, 9.6], changing: [7.8, 12.7], lounge: [4, 12.7], restroom: [1.1, 12.7], elec: [1, 7.8], mech: [2, 3.2], storage: [3, 7.8] };

// ---- walls: tall = back walls (rear x=0 and right neighbor y=0), everything else low cutaway ----
L.WALL = { tall: 78, low: 14, near: 30 };
// axis 'n' = plane y=c spanning x a0..a1; axis 'w' = plane x=c spanning y a0..a1; h = height; col = room key for color
L.WALLS = [
  { axis: 'w', c: 0, a0: 0, a1: 13, h: 'tall', col: 'storage' },
  { axis: 'n', c: 0, a0: 0, a1: 3.9, h: 'tall', col: 'mech' }, { axis: 'n', c: 0, a0: 3.9, a1: 16.77, h: 'tall', col: 'studioB' }, { axis: 'n', c: 0, a0: 16.77, a1: 32.8, h: 'tall', col: 'studioA' },
  { axis: 'n', c: 10, a0: 16.77, a1: 30.63, h: 'low', col: 'studioA' },          // Studio A hall-side wall (window + door 102)
  { axis: 'w', c: 30.63, a0: 7.67, a1: 10, h: 'low', col: 'studioA' }, { axis: 'n', c: 7.67, a0: 30.63, a1: 32.8, h: 'low', col: 'studioA' }, // entry jog
  { axis: 'w', c: 16.77, a0: 0, a1: 10, h: 'low', col: 'studioA' },             // A | B shared wall
  { axis: 'n', c: 8.33, a0: 3.9, a1: 16.77, h: 'low', col: 'studioB' },          // Studio B hall wall (window + door 103)
  { axis: 'w', c: 3.9, a0: 0, a1: 8.33, h: 'low', col: 'studioB' },
  { axis: 'n', c: 3.8, a0: 0, a1: 3.9, h: 'low', col: 'mech' },
  { axis: 'n', c: 5.27, a0: 0, a1: 2.03, h: 'low', col: 'elec' }, { axis: 'w', c: 2.03, a0: 5.27, a1: 8.33, h: 'low', col: 'elec' }, { axis: 'n', c: 8.33, a0: 0, a1: 2.03, h: 'low', col: 'elec' },
  { axis: 'n', c: 10.33, a0: 0, a1: 9.77, h: 'low', col: 'changing' },          // back column front wall (bath, lounge, dressing)
  { axis: 'w', c: 2.17, a0: 10.33, a1: 13, h: 'low', col: 'lounge' }, { axis: 'w', c: 5.87, a0: 10.33, a1: 13, h: 'low', col: 'changing' }, { axis: 'w', c: 9.77, a0: 10.33, a1: 13, h: 'low', col: 'changing' },
  { axis: 'n', c: 13, a0: 0, a1: 32.8, h: 'near', col: 'lobby', alpha: 0.55 },    // left neighbor wall (near side, see-through)
];
L.WINDOWS = [{ axis: 'n', c: 10, a0: 19.5, a1: 24.8 }, { axis: 'n', c: 8.33, a0: 6, a1: 12.3 }];
L.DOORS = [
  { axis: 'n', c: 10, a: 17.4 }, { axis: 'n', c: 8.33, a: 16.0 }, { axis: 'w', c: 9.77, a: 11.7 }, { axis: 'n', c: 10.33, a: 1.1 }, { axis: 'n', c: 10.33, a: 4.0 },
  { axis: 'n', c: 8.33, a: 1.0 }, { axis: 'n', c: 3.8, a: 1.0 }, { axis: 'w', c: 0, a: 9.3, tall: true, exit: true },
];
L.TRUSS = [{ axis: 'n', c: 0, a0: 3.9, a1: 32.8 }, { axis: 'w', c: 0, a0: 0, a1: 13 }];
L.DUCT = [[4.2, 0, 32.6, 0]];
L.RAIL = [{ axis: 'n', c: 12.98, a0: 21.9, a1: 30.6, h: 28 }]; // pine rail over the white chairs
L.TAPED = [{ axis: 'n', c: 9.98, a: 18.6 }];                   // class lists + light switch between window and door (Studio A side)

// ---- front: facade on plane x = 32.8, then covered walkway, sidewalk, parking lot, W Main St ----
L.FRONT = {
  x: 32.8, y0: 0, y1: 13,
  glass: [[0.3, 2.1], [2.2, 4.0], [4.1, 5.9], [6.0, 7.5], [9.3, 12.8]], door: [8.1, 9.2], transom: '2173',
  decals: [{ pose: 'lunge', y: 1.3 }, { pose: 'leap', y: 3.9 }, { pose: 'arabesque', y: 6.4 }], // viewer's right -> left
  qr: [7.2, 9.6], brick: [-1.2, 0], column: [34.25, 7.6],
  band: [42, 64], red: [64, 69], stucco: '#efe4cf', redCol: '#a8322e',
  walkway: [32.8, 34.4], sidewalk: [34.4, 35.6], lot: [35.6, 39.6], street: [39.6, 42],
  hopscotch: [34.6, 2.6], lamps: [[37.6, 0.6], [37.6, 12.4]], stalls: { x0: 35.9, x1: 39.2, step: 3 }, crosswalk: [8.0, 9.6],
  neighbors: [[0, 13, 32.8, 14.6], [0, -1.6, 32.8, 0]],
};
L.SIGN = { // the real storefront sign (Noah's photo): long horizontal purple glitter cabinet over the glass
  y0: 0.9, y1: 7.0, h0: 45, h1: 62, script: 'Verity', caps: 'BALLET', bg: ['#2f0f5a', '#6a2fb8', '#3a1470'], glitter: '#f2c94c', dancers: true,
};
L.MURAL = { // 1 Peter 4:10 mural on the hall wall straight out of the Studio A door
  axis: 'n', c: 12.97, a0: 17.85, a1: 22.15, h0: 6, h1: 76,
  lines: [['AS EACH HAS', 'caps'], ['received a gift', 'script'], ['USE IT TO SERVE', 'caps'], ['one another', 'script'], ['as good stewards of', 'small'], ["GOD'S GRACE", 'caps']],
  ref: '1 PETER 4:10',
  flowers: [ // [u 0..1, v 0..1, radius (fraction of height), kind, color]
    [0.12, 0.12, 0.12, 'peony', '#f28db2'], [0.24, 0.07, 0.05, 'bell', '#6f8fe8'], [0.86, 0.12, 0.15, 'anemone', '#7a6be0'], [0.72, 0.1, 0.06, 'daisy', '#ffffff'],
    [0.08, 0.5, 0.1, 'anemone', '#5a8ee8'], [0.17, 0.6, 0.06, 'daisy', '#ffe1ec'], [0.88, 0.82, 0.13, 'dahlia', '#ff9a7a'], [0.76, 0.9, 0.05, 'bell', '#6f8fe8'], [0.5, 0.95, 0.06, 'daisy', '#ffe7ef'],
  ],
  wall: '#eaf7f1',
};

// ---- walk graph ----
L.NODES = {
  OUT: [36.8, 8.7], FRONT: [33.6, 8.7], ENT: [32.0, 8.7], LOB1: [29.8, 11.6], LOB: [25, 11.6], LOB3: [19.6, 11.6], SAD: [17.4, 10.7], SA: [24, 5.2],
  JUNC: [16.3, 11.4], SBD: [16.0, 9.0], SB: [10.3, 4.4], H2: [13, 11.2], H3: [10.6, 11.2], CHGD: [10.2, 11.7], CHG: [7.8, 11.7],
  C1: [8.6, 9.3], C2: [4.0, 9.3], LNG: [4.0, 11.8], STOD: [3.0, 9.2], STO: [3.0, 6.3], C3: [1.1, 9.3], RR: [1.1, 11.8], ELD: [1.0, 8.9], EL: [1.0, 6.8], PASS: [1.0, 4.5], MCH: [1.8, 2.0],
};
L.EDGES = [['OUT', 'FRONT'], ['FRONT', 'ENT'], ['ENT', 'LOB1'], ['LOB1', 'LOB'], ['LOB', 'LOB3'], ['LOB3', 'SAD'], ['SAD', 'SA'], ['LOB3', 'JUNC'], ['JUNC', 'SBD'], ['SBD', 'SB'], ['JUNC', 'H2'], ['H2', 'H3'],
  ['H3', 'CHGD'], ['CHGD', 'CHG'], ['H3', 'C1'], ['C1', 'C2'], ['C2', 'LNG'], ['C2', 'STOD'], ['STOD', 'STO'], ['STOD', 'C3'], ['C3', 'RR'], ['C3', 'ELD'], ['ELD', 'EL'], ['STO', 'PASS'], ['PASS', 'MCH']];
L.ROOM_NODE = { out: 'OUT', lobby: 'LOB', changing: 'CHG', lounge: 'LNG', restroom: 'RR', storage: 'STO', hall: 'H2', studioA: 'SA', studioB: 'SB', elec: 'EL', mech: 'MCH' };
L.MAZE_DOOR = { x: 0.15, y: 4.5, axis: 'w', c: 0.02, a: 4.5 }; // glowing rear-exit door at the end of the back hall

// ---- people spots ----
L.SPOTS = {
  applicants: [[31.3, 11.8], [31.9, 12.4], [32.2, 11.1], [31.2, 12.6], [31.8, 10.4], [32.3, 12.7]],
  desk: { x: 29.9, y: 12.2, dx: 0.5, dy: 0.0, row: -0.4 }, // line when no kiosk is built
  kioskQueue: [0, 1], kioskStep: 0.42, kioskGap: 0.6,
  teach: { A: [23.7, 1.4], B: [10.3, 1.3] }, center: { A: [23.7, 5.4], B: [10.3, 4.6] },
  lounge: [2.6, 5.5, 10.8, 12.6], loungeLocked: [11, 15.5, 11.4, 12.6],
  parentsAny: [21, 29, 11, 12.4], changing: [6.4, 9.3, 11.2, 12.4],
  slots: { studioA: { x0: 20.6, y0: 3.0, dx: 1.15, dy: 1.1, cols: 6 }, studioB: { x0: 7.4, y0: 2.7, dx: 1.15, dy: 1.1, cols: 6 } },
};
L.SEATS = { white_chairs: { from: [23.2, 12.6], step: [0.7, 0] }, teal_chairs: { from: [19.9, 10.5], step: [0.7, 0] }, hbench: [[12.4, 12.6], [13.1, 12.6]] };
L.DECOR = { garland: { axis: 'n', c: 0.03, a0: 18, step: 1.1, n: 13, h: 64 }, tree: [32.1, 12.5], fish: [26, 12.9, 46], sunflower: [30.3, 12.8, 40] };

// ---- item positions: id: [room, x, y, extra] (extra overrides art props like axis/len/wall) ----
L.ITEM_POS = {
  sign: ['out', 32.85, 3.95], decals: ['out', 32.86, 3.9], bench_out: ['out', 33.7, 11.6],
  kiosk1: ['lobby', 27.2, 10.4], kiosk2: ['lobby', 28.3, 10.4], kiosk3: ['lobby', 29.4, 10.4],
  desk: ['lobby', 31.6, 12.1], computer: ['lobby', 31.4, 10.3],
  white_chairs: ['lobby', 26.0, 12.62, { axis: 'x', len: 6.0 }], teal_chairs: ['lobby', 22.15, 10.45, { axis: 'x', len: 5.3 }],
  tree: ['lobby', 26.3, 11.4], mural: ['lobby', 20.0, 12.97, { wall: 'n' }], merch: ['lobby', 17.25, 12.75, { wall: 'n' }], woodsign: ['lobby', 29.9, 12.97, { wall: 'n' }],
  coffee: ['hall', 10.4, 12.55], poster1: ['hall', 11.2, 13.07, { wall: 'n' }], poster2: ['hall', 13.0, 13.07, { wall: 'n' }], poster3: ['hall', 14.8, 13.07, { wall: 'n' }],
  hbench: ['hall', 12.8, 12.6], water: ['hall', 6.6, 10.0],
  barreA1: ['studioA', 27.9, 9.62, { axis: 'x', len: 4.6 }], /* side wall (lobby window wall): the mirror wall stays clear */ mirrorA: ['studioA', 23.7, 0.08, { len: 11, wall: 'n' }], barreA2: ['studioA', 17.1, 5.0, { axis: 'y', len: 6 }],
  marleyA: ['studioA', 21.6, 6.6], floorLobby: ['lobby', 18.6, 11.4], floorHall: ['hall', 14.6, 9.4], speakerA: ['studioA', 30.0, 0.7], cubbyA: ['studioA', 31.8, 0.8], stoolsA: ['studioA', 28.4, 0.7], lightsA: ['studioA', 24, 5],
  barreB: ['studioB', 4.25, 4.2, { axis: 'y', len: 6 }], mirrorB: ['studioB', 10.3, 0.08, { len: 9, wall: 'n' }], portable: ['studioB', 10.3, 6.2, { axis: 'x', len: 3 }],
  ballrack: ['studioB', 14.6, 0.45], mat: ['studioB', 7.0, 6.9], stripebench: ['studioB', 16.2, 7.6], marleyB: ['studioB', 13.4, 6.4], speakerB: ['studioB', 4.6, 0.7],
  cubbiesC: ['changing', 6.6, 12.6], bunmirror: ['changing', 8.5, 12.7], ribbon: ['changing', 6.5, 10.9], benchC: ['changing', 8.2, 11.0],
  couch: ['lounge', 4.3, 12.0], fridge: ['lounge', 2.6, 12.6], snacks: ['lounge', 5.4, 12.6], tank: ['lounge', 3.5, 12.75], lamp: ['lounge', 5.5, 10.75],
  art: ['lounge', 2.3, 11.4, { wall: 'w' }], karaoke: ['lounge', 5.3, 11.6], footspa: ['lounge', 2.9, 10.9], piggy: ['lounge', 4.4, 10.75],
  toilet1: ['restroom', 0.5, 12.5], toilet2: ['restroom', 1.5, 12.6], sink: ['restroom', 0.45, 11.0], fresh: ['restroom', 1.8, 11.0],
  panel: ['elec', 0.5, 6.1], hvac: ['mech', 1.9, 1.3],
  rack1: ['storage', 2.5, 4.4], rack2: ['storage', 3.5, 5.6], rack3: ['storage', 2.5, 7.0], bins: ['storage', 3.5, 7.8], mkhead: ['storage', 1.4, 4.3], snowmachine: ['storage', 3.5, 4.3],
};
L.REMOVED_ITEMS = ['odesk']; // the old front office is gone (Noah: "just open"); admin lives in the menus

// camera framing (grid coords) and world extent for the static cache
// portrait projection: x (rear -> storefront) runs down the screen, y (right wall -> left wall) runs right -> left
L.PROJ = { x: [8, 24], y: [-30, 10] };
L.CAM = { center: [27.6, 11.0], fitW: 440, zoom: [1.35, 2.2] }; // default view: storefront, lobby and Studio A; fitW = world px across at default zoom
L.EXTENT = { x0: -0.5, y0: -1.8, x1: 42.2, y1: 14.8, top: 120 };
window.VL = L;
})();
