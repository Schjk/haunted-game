/**
 * Single source of truth for Blackwood Manor (two-story Gothic Estate + Courtyard + Graveyard + Crypt + West Forest).
 * World coordinates: North = -Z, South = +Z (entrance faces South), West = -X, East = +X.
 * Ground floor Y = 0.0, Upper floor Y = 3.8, Grand Foyer atrium rises to Y = 7.4.
 */

export const FLOOR_HEIGHT = 3.8;
export const WALL_H = 3.8;
export const UPPER_WALL_H = 3.5;

// Grand Central Staircase (runs South -> North inside Grand Foyer)
export const STAIR = {
  minX: -1.65,
  maxX: 1.65,
  startZ: 5.2,   // Y = 0.0
  endZ: -0.2,    // Y = 3.8
  topY: FLOOR_HEIGHT,
};

export const ROOMS = [
  // Second Floor (checked first when player y >= 2.2)
  { id: 'upperGallery', name: '2F Mezzanine Gallery', zone: 'indoor', surface: 'wood', floor: 2, minX: -6, maxX: 6, minZ: -4.2, maxZ: 6.2 },
  { id: 'masterBedroom', name: '2F Master Gothic Bedroom', zone: 'indoor', surface: 'wood', floor: 2, minX: -18, maxX: -6, minZ: -9, maxZ: 9 },
  { id: 'infirmary', name: '2F Asylum Infirmary', zone: 'indoor', surface: 'stone', floor: 2, minX: 6, maxX: 18, minZ: -9, maxZ: 9 },

  // Ground Floor Manor Interior
  { id: 'foyer', name: 'Grand Foyer', zone: 'indoor', surface: 'stone', floor: 1, minX: -6, maxX: 6, minZ: 0, maxZ: 10 },
  { id: 'chapel', name: 'Ritual Chapel', zone: 'indoor', surface: 'stone', floor: 1, minX: -6, maxX: 6, minZ: -18, maxZ: 0 },
  { id: 'diningHall', name: 'Grand Banquet Hall', zone: 'indoor', surface: 'wood', floor: 1, minX: -18, maxX: -6, minZ: 0, maxZ: 10 },
  { id: 'kitchen', name: "Servants' Kitchen", zone: 'indoor', surface: 'stone', floor: 1, minX: -18, maxX: -6, minZ: -9, maxZ: 0 },
  { id: 'alchemyLab', name: 'Alchemy Lab & Morgue', zone: 'indoor', surface: 'stone', floor: 1, minX: -18, maxX: -6, minZ: -18, maxZ: -9 },
  { id: 'parlor', name: 'Drawing Parlor', zone: 'indoor', surface: 'wood', floor: 1, minX: 6, maxX: 18, minZ: 0, maxZ: 10 },
  { id: 'library', name: 'Grand Library', zone: 'indoor', surface: 'wood', floor: 1, minX: 6, maxX: 18, minZ: -9, maxZ: 0 },
  { id: 'wineCellar', name: 'Wine Cellar & Vault', zone: 'indoor', surface: 'stone', floor: 1, minX: 6, maxX: 18, minZ: -18, maxZ: -9 },

  // Exterior & Grounds
  { id: 'crypt', name: 'Blackwood Crypt', zone: 'crypt', surface: 'stone', floor: 1, minX: 22.2, maxX: 30.8, minZ: -14.2, maxZ: -5.8 },
  { id: 'graveyard', name: 'Old Blackwood Graveyard', zone: 'outdoor', surface: 'dirt', floor: 1, minX: 18, maxX: 35, minZ: -19, maxZ: 22 },
  { id: 'westForest', name: 'West Pine Woods', zone: 'outdoor', surface: 'dirt', floor: 1, minX: -35, maxX: -18, minZ: -19, maxZ: 22 },
  { id: 'courtyard', name: 'Estate Courtyard', zone: 'outdoor', surface: 'stone', floor: 1, minX: -18, maxX: 18, minZ: 10, maxZ: 22 },
  { id: 'southGate', name: 'South Estate Gate', zone: 'outdoor', surface: 'stone', floor: 1, minX: -22, maxX: 22, minZ: 22, maxZ: 32 },
];

export function getRoomAt(x, y, z) {
  const onSecond = y >= 2.2;
  for (const r of ROOMS) {
    if (onSecond && r.floor !== 2) continue;
    if (!onSecond && r.floor === 2) continue;
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
      return r;
    }
  }
  return { id: 'grounds', name: 'Manor Grounds', zone: 'outdoor', surface: 'dirt', floor: 1 };
}

/**
 * Computes exact walkable floor height at (x, z) given the player's current foot Y.
 * Smoothly ramps along the Grand Central Staircase and distinguishes 1F vs 2F cleanly.
 */
export function getSupportHeight(x, z, curY) {
  // On the staircase ramp X range
  if (x >= STAIR.minX - 0.1 && x <= STAIR.maxX + 0.1 && z <= STAIR.startZ + 0.2 && z >= STAIR.endZ - 0.2) {
    const t = Math.max(0, Math.min(1, (STAIR.startZ - z) / (STAIR.startZ - STAIR.endZ)));
    const rampY = t * STAIR.topY;
    if (Math.abs(curY - rampY) < 1.35 || curY >= 1.8) {
      return rampY;
    }
  }

  // Second floor walkable footprint
  if (curY >= 2.15) {
    const onNorthLanding = x >= -6.1 && x <= 6.1 && z >= -4.3 && z <= -0.1;
    const onWestWalkway = x >= -6.1 && x <= -3.7 && z >= -0.2 && z <= 6.2;
    const onEastWalkway = x >= 3.7 && x <= 6.1 && z >= -0.2 && z <= 6.2;
    const onWestWing = x >= -18.1 && x <= -5.9 && z >= -9.1 && z <= 9.1;
    const onEastWing = x >= 5.9 && x <= 18.1 && z >= -9.1 && z <= 9.1;
    if (onNorthLanding || onWestWalkway || onEastWalkway || onWestWing || onEastWing) {
      return FLOOR_HEIGHT;
    }
  }

  return 0.0;
}

// 5 Cursed Relic Keys players must find across the entire estate
export const RELIC_KEYS = [
  { id: 'key_kitchen', label: 'Iron Pantry Key', room: "Servants' Kitchen", pos: [-15.2, 0.92, -6.2] },
  { id: 'key_library', label: 'Scholar Brass Key', room: 'Grand Library', pos: [14.8, 0.92, -5.8] },
  { id: 'key_alchemy', label: 'Alchemist Relic Key', room: 'Alchemy Lab & Morgue', pos: [-14.2, 0.92, -14.8] },
  { id: 'key_master', label: 'Heirloom Suite Key', room: '2F Master Gothic Bedroom', pos: [-14.8, FLOOR_HEIGHT + 0.92, -5.8] },
  { id: 'key_crypt', label: 'Crypt Sanctum Key', room: 'Blackwood Crypt', pos: [26.5, 1.45, -9.6] },
];

export const MEDIKIT_SPAWNS = [
  { id: 'med_foyer', pos: [4.2, 0.45, 8.2] },
  { id: 'med_dining', pos: [-15.0, 0.45, 7.6] },
  { id: 'med_infirmary', pos: [13.5, FLOOR_HEIGHT + 0.45, 5.2] },
  { id: 'med_cellar', pos: [14.5, 0.45, -15.0] },
];

export const BATTERY_SPAWNS = [
  { id: 'bat_courtyard', pos: [-7.2, 0.35, 14.5] },
  { id: 'bat_parlor', pos: [15.4, 0.45, 7.8] },
  { id: 'bat_chapel', pos: [-4.2, 0.45, -13.0] },
  { id: 'bat_master', pos: [-10.0, FLOOR_HEIGHT + 0.45, 6.8] },
  { id: 'bat_graveyard', pos: [22.0, 0.35, 8.5] },
];

// Interactive Manor Doors (opened with E; swing smoothly)
export const DOORS = [
  { id: 'door_foyer_dining', x: -6, z: 5.0, y: 0, rotY: Math.PI / 2, width: 2.2, label: 'Banquet Hall Door' },
  { id: 'door_foyer_parlor', x: 6, z: 5.0, y: 0, rotY: Math.PI / 2, width: 2.2, label: 'Drawing Parlor Door' },
  { id: 'door_dining_kitchen', x: -12, z: 0, y: 0, rotY: 0, width: 2.2, label: 'Kitchen Door' },
  { id: 'door_parlor_library', x: 12, z: 0, y: 0, rotY: 0, width: 2.2, label: 'Library Door' },
  { id: 'door_kitchen_lab', x: -12, z: -9, y: 0, rotY: 0, width: 2.2, label: 'Alchemy Lab Door' },
  { id: 'door_library_cellar', x: 12, z: -9, y: 0, rotY: 0, width: 2.2, label: 'Wine Cellar Door' },
  { id: 'door_cellar_yard', x: 18, z: -13.5, y: 0, rotY: Math.PI / 2, width: 2.2, label: 'Graveyard Side Door' },
  { id: 'door_2f_master_n', x: -6, z: -2.2, y: FLOOR_HEIGHT, rotY: Math.PI / 2, width: 2.0, label: 'Master Bedroom Door' },
  { id: 'door_2f_infirmary_n', x: 6, z: -2.2, y: FLOOR_HEIGHT, rotY: Math.PI / 2, width: 2.0, label: 'Infirmary Door' },
];

// Entity Patrol Graphs (separated by wing & floor for terrifying full-estate tension)
export const ENTITY_DEFS = [
  {
    id: 'matron',
    name: 'The Matron',
    url: '/models/entities/hooded-horror-woman.glb',
    height: 1.98,
    floor: 1,
    patrolSpeed: 2.0,
    chaseSpeed: 3.7,
    detectRange: 11.5,
    damage: 55,
    tint: 0x99b3cc,
    auraColor: 0x86a8cc,
    waypoints: [
      [-3.5, 0, 7.2], [3.5, 0, 7.2], [11.5, 0, 5.0], [11.5, 0, -4.5],
      [4.0, 0, -10.5], [0, 0, -14.5], [-4.0, 0, -10.5], [-11.5, 0, 5.0],
    ],
  },
  {
    id: 'stag',
    name: 'The Hollow Stag',
    url: '/models/entities/human-deer.glb',
    height: 2.55,
    floor: 1,
    patrolSpeed: 2.35,
    chaseSpeed: 4.35,
    detectRange: 17.0,
    damage: 60,
    tint: 0xd0e2d2,
    auraColor: 0x6ea87a,
    waypoints: [
      [25.5, 0, 12.0], [28.0, 0, 2.0], [23.0, 0, -3.5], [20.5, 0, -12.5],
      [20.5, 0, 14.5], [10.0, 0, 15.8], [-10.0, 0, 15.8], [-24.0, 0, 12.0],
      [-26.0, 0, -2.0], [-22.0, 0, -12.0], [-24.0, 0, 15.0],
    ],
  },
  {
    id: 'mimic',
    name: 'The Grinning Mimic',
    url: '/models/entities/smiley-horror-monster.glb',
    height: 1.92,
    floor: 1,
    patrolSpeed: 2.2,
    chaseSpeed: 4.15,
    detectRange: 13.0,
    damage: 50,
    tint: 0xe6c8a8,
    auraColor: 0xd96643,
    waypoints: [
      [12.0, 0, -13.5], [8.5, 0, -13.5], [3.5, 0, -13.5], [-3.5, 0, -13.5],
      [-12.0, 0, -13.5], [-12.0, 0, -4.5], [-3.8, 0, -4.5], [3.8, 0, -4.5],
      [12.0, 0, -4.5],
    ],
  },
  {
    id: 'snatcher',
    name: 'The Snatcher',
    url: '/models/entities/psx-snatcher.glb',
    height: 2.02,
    floor: 2,
    patrolSpeed: 2.05,
    chaseSpeed: 3.8,
    detectRange: 11.0,
    damage: 50,
    tint: 0xc8c0d8,
    auraColor: 0x9b6fe0,
    waypoints: [
      [-12.0, FLOOR_HEIGHT, -2.2], [-12.0, FLOOR_HEIGHT, 5.2], [-5.0, FLOOR_HEIGHT, 3.2],
      [-5.0, FLOOR_HEIGHT, -2.2], [5.0, FLOOR_HEIGHT, -2.2], [12.0, FLOOR_HEIGHT, -2.2],
      [12.0, FLOOR_HEIGHT, 5.2], [5.0, FLOOR_HEIGHT, 3.2],
    ],
  },
];
