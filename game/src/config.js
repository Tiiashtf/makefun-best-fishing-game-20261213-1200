// Dawn at Kestrel Cove — the cove's data: species, spots, gear, baits.
// Every name, colour and price here is invented for this game.

// Logical stage. The canvas scales to the window; all drawing uses these units.
export const VIEW = { w: 1280, h: 720, waterY: 300, floorY: 692 };
export const ANGLER = { x: 238, deckY: 268 }; // jetty deck the angler stands on

// A fishing day runs 06:00 to 19:00. Each cast costs daylight.
export const DAY = { startHour: 6, endHour: 19, castMinutes: 24, startCoins: 24 };

// Species: where they live (spots), when they feed (hours), what tempts them
// (bait ids), how deep they cruise (0 surface .. 1 bottom), how they fight.
// body/belly/fin/pattern drive the drawing in fish-art.js.
export const SPECIES = [
  { id: 'glass-minnow', name: 'Glass Minnow', spots: ['shallows', 'reeds'], hours: [6, 19], baits: ['worm'],
    depth: 0.18, size: [0.10, 0.18], kg: [0.05, 0.16], coins: 2, strength: 0.25, rarity: 0,
    body: '#bfe6ef', belly: '#eefbfd', fin: '#7fc4d8', pattern: 'plain', blurb: 'See-through, quick, everywhere.' },
  { id: 'copper-dace', name: 'Copper Dace', spots: ['shallows'], hours: [6, 12], baits: ['worm', 'shrimp'],
    depth: 0.35, size: [0.20, 0.34], kg: [0.2, 0.55], coins: 5, strength: 0.4, rarity: 0,
    body: '#c97e46', belly: '#f2cf9e', fin: '#9c5a2e', pattern: 'scales', blurb: 'A morning fish, bright as a coin.' },
  { id: 'sunspot-bream', name: 'Sunspot Bream', spots: ['shallows', 'reeds'], hours: [9, 17], baits: ['worm', 'shrimp'],
    depth: 0.45, size: [0.30, 0.48], kg: [0.5, 1.3], coins: 9, strength: 0.55, rarity: 1,
    body: '#e8b64c', belly: '#fbe7ae', fin: '#c98f2b', pattern: 'spots', blurb: 'Round, golden, fond of noon sun.' },
  { id: 'reed-pike', name: 'Reed Pike', spots: ['reeds'], hours: [6, 10], baits: ['shrimp', 'lure'],
    depth: 0.4, size: [0.55, 0.85], kg: [1.2, 3.4], coins: 18, strength: 0.95, rarity: 2,
    body: '#5d7d4a', belly: '#cfd8a8', fin: '#425c33', pattern: 'stripes', blurb: 'Ambush hunter of the reed beds. Dawn only.' },
  { id: 'moon-perch', name: 'Moon Perch', spots: ['reeds', 'deep'], hours: [16, 19], baits: ['shrimp', 'lure'],
    depth: 0.55, size: [0.32, 0.5], kg: [0.6, 1.6], coins: 14, strength: 0.7, rarity: 2,
    body: '#8fa3c8', belly: '#e6ecfa', fin: '#5f74a3', pattern: 'bars', blurb: 'Wakes as the light goes blue.' },
  { id: 'emberfin', name: 'Emberfin', spots: ['shallows', 'deep'], hours: [6, 9], baits: ['lure'],
    depth: 0.3, size: [0.28, 0.44], kg: [0.4, 1.1], coins: 16, strength: 0.8, rarity: 2,
    body: '#d95f43', belly: '#ffd9a8', fin: '#a83c26', pattern: 'flame', blurb: 'Only a glowing lure wakes it at dawn.' },
  { id: 'velvet-catfish', name: 'Velvet Catfish', spots: ['deep'], hours: [12, 19], baits: ['shrimp', 'worm'],
    depth: 0.9, size: [0.6, 0.95], kg: [2.0, 5.5], coins: 24, strength: 1.15, rarity: 3,
    body: '#4c4a63', belly: '#9a97b3', fin: '#35334a', pattern: 'whiskers', blurb: 'Slow, heavy, all whiskers and patience.' },
  { id: 'tide-runner', name: 'Tide Runner', spots: ['deep'], hours: [8, 16], baits: ['lure', 'shrimp'],
    depth: 0.5, size: [0.5, 0.78], kg: [1.0, 2.8], coins: 22, strength: 1.3, rarity: 3,
    body: '#3e8ea6', belly: '#d3f0f2', fin: '#27667c', pattern: 'stripe', blurb: 'Runs like the tide it is named for.' },
  { id: 'kestrel-trout', name: 'Kestrel Trout', spots: ['reeds', 'deep'], hours: [6, 19], baits: ['lure', 'worm'],
    depth: 0.38, size: [0.4, 0.62], kg: [0.8, 2.2], coins: 20, strength: 1.05, rarity: 3,
    body: '#7a9e7e', belly: '#f4e3c2', fin: '#c46a4a', pattern: 'speckle', blurb: 'The cove\'s namesake. Leaps when hooked.' },
  { id: 'lantern-eel', name: 'Old Lantern Eel', spots: ['deep'], hours: [17, 19], baits: ['lure'],
    depth: 0.82, size: [0.85, 1.15], kg: [3.0, 7.0], coins: 60, strength: 1.6, rarity: 5,
    body: '#2e4a5e', belly: '#7fb7a5', fin: '#1d3242', pattern: 'glow', blurb: 'A dusk legend with a lit tail. One a season, they say.' },
];

// Three places to fish from the jetty. Keys 1/2/3 or click the signs.
export const SPOTS = [
  { id: 'shallows', name: 'Jetty Shallows', key: '1', depth: 0.35,
    note: 'Warm sand, easy fish, morning bites.' },
  { id: 'reeds', name: 'Reed Channel', key: '2', depth: 0.55,
    note: 'Pike at dawn, perch at dusk. Snags bite back.' },
  { id: 'deep', name: 'The Deep Drop', key: '3', depth: 0.9,
    note: 'Cold and dark. Heavy fish, long fights.' },
];

// Gear tiers: each track is bought in order at the shop. Effects are read by
// world.js: castPower (throw distance), reelSpeed, tensionCap (line strength).
export const GEAR = [
  { id: 'rod', name: 'Rod', tiers: [
    { name: 'Hazel switch', price: 0, castPower: 1.0 },
    { name: 'Split-cane rod', price: 30, castPower: 1.22 },
    { name: 'Kestrel carbon', price: 85, castPower: 1.45 },
  ] },
  { id: 'reel', name: 'Reel', tiers: [
    { name: 'Wooden spool', price: 0, reelSpeed: 1.0 },
    { name: 'Brass winch', price: 35, reelSpeed: 1.35 },
    { name: 'Tide-gear reel', price: 95, reelSpeed: 1.75 },
  ] },
  { id: 'line', name: 'Line', tiers: [
    { name: 'Twine', price: 0, tensionCap: 1.0 },
    { name: 'Braided silk', price: 28, tensionCap: 1.3 },
    { name: 'Lantern-wire', price: 80, tensionCap: 1.65 },
  ] },
];

// Baits are spent one per cast. Q cycles the bait on the hook.
export const BAITS = [
  { id: 'worm', name: 'Garden worm', price: 1, note: 'Honest bait. Everything nibbles.' },
  { id: 'shrimp', name: 'Brine shrimp', price: 3, note: 'Channel and deep fish love it.' },
  { id: 'lure', name: 'Glow lure', price: 6, note: 'Wakes emberfin, trout — and the eel.' },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);
export const spotById = (id) => SPOTS.find((s) => s.id === id);

// Sky and water palettes keyed by hour; render.js lerps between neighbours.
export const SKY_KEYS = [
  { hour: 6,  top: '#7d6aa8', mid: '#e8907c', low: '#ffd9a0', sun: '#ffb37c', water: '#3d6b84', deep: '#17384a' },
  { hour: 9,  top: '#5fa8d3', mid: '#a8d4e8', low: '#eaf6f2', sun: '#fff3c4', water: '#2f7d96', deep: '#14425c' },
  { hour: 14, top: '#4f9fd0', mid: '#9fd0e6', low: '#e2f2e8', sun: '#fff8d8', water: '#2b7a94', deep: '#123f58' },
  { hour: 17, top: '#6a7fb8', mid: '#e8a37c', low: '#ffd29a', sun: '#ffab63', water: '#386a86', deep: '#16384e' },
  { hour: 19, top: '#3c4470', mid: '#b06a7c', low: '#f2a56b', sun: '#ff8f57', water: '#2c526e', deep: '#102a3e' },
];
