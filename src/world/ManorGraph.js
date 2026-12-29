import { FLOOR_HEIGHT } from './ManorConfig.js';

/**
 * Walkable room/doorway navigation graph for Blackwood Manor.
 * Guarantees monsters pathfind cleanly through REAL open doorways and corridors
 * instead of clipping blindly through solid stone/wood walls.
 */
export const NAV_NODES = {
  // ── 1F MANOR INTERIOR ──
  foyer_s:       { floor: 1, x: 0.0,   z: 8.2,   links: ['foyer_w', 'foyer_e', 'courtyard_n'] },
  foyer_w:       { floor: 1, x: -3.9,  z: 5.0,   links: ['foyer_s', 'dining_c', 'chapel_w_pass'] },
  foyer_e:       { floor: 1, x: 3.9,   z: 5.0,   links: ['foyer_s', 'parlor_c', 'chapel_e_pass'] },
  chapel_w_pass: { floor: 1, x: -3.9,  z: -4.2,  links: ['foyer_w', 'chapel_n', 'kitchen_e'] },
  chapel_e_pass: { floor: 1, x: 3.9,   z: -4.2,  links: ['foyer_e', 'chapel_n', 'library_w'] },
  chapel_n:      { floor: 1, x: 0.0,   z: -11.5, links: ['chapel_w_pass', 'chapel_e_pass', 'lab_e', 'cellar_w'] },
  dining_c:      { floor: 1, x: -12.0, z: 5.0,   links: ['foyer_w', 'kitchen_c'] },
  kitchen_c:     { floor: 1, x: -12.0, z: -4.5,  links: ['dining_c', 'kitchen_e', 'lab_c'] },
  kitchen_e:     { floor: 1, x: -6.0,  z: -4.5,  links: ['kitchen_c', 'chapel_w_pass'] },
  lab_c:         { floor: 1, x: -12.0, z: -13.5, links: ['kitchen_c', 'lab_e'] },
  lab_e:         { floor: 1, x: -6.0,  z: -13.5, links: ['lab_c', 'chapel_n'] },
  parlor_c:      { floor: 1, x: 10.2,  z: 5.0,   links: ['foyer_e', 'library_c'] },
  library_c:     { floor: 1, x: 12.2,  z: -4.5,  links: ['parlor_c', 'library_w', 'cellar_c'] },
  library_w:     { floor: 1, x: 6.0,   z: -4.5,  links: ['library_c', 'chapel_e_pass'] },
  cellar_c:      { floor: 1, x: 12.0,  z: -13.5, links: ['library_c', 'cellar_w', 'yard_side'] },
  cellar_w:      { floor: 1, x: 6.0,   z: -13.5, links: ['cellar_c', 'chapel_n'] },
  yard_side:     { floor: 1, x: 19.5,  z: -13.5, links: ['cellar_c', 'grave_n'] },

  // ── 1F EXTERIOR GROUNDS ──
  courtyard_n:   { floor: 1, x: 0.0,   z: 12.4,  links: ['foyer_s', 'courtyard_w', 'courtyard_e'] },
  courtyard_w:   { floor: 1, x: -7.5,  z: 15.8,  links: ['courtyard_n', 'courtyard_sw', 'forest_s'] },
  courtyard_e:   { floor: 1, x: 7.5,   z: 15.8,  links: ['courtyard_n', 'courtyard_se', 'grave_s'] },
  courtyard_sw:  { floor: 1, x: -5.5,  z: 20.0,  links: ['courtyard_w', 'courtyard_se'] },
  courtyard_se:  { floor: 1, x: 5.5,   z: 20.0,  links: ['courtyard_e', 'courtyard_sw', 'grave_s'] },
  forest_s:      { floor: 1, x: -21.0, z: 14.0,  links: ['courtyard_w', 'forest_m'] },
  forest_m:      { floor: 1, x: -24.5, z: 2.0,   links: ['forest_s', 'forest_n'] },
  forest_n:      { floor: 1, x: -22.5, z: -11.0, links: ['forest_m'] },
  grave_s:       { floor: 1, x: 21.5,  z: 14.5,  links: ['courtyard_e', 'courtyard_se', 'grave_m'] },
  grave_m:       { floor: 1, x: 22.0,  z: 3.5,   links: ['grave_s', 'grave_n'] },
  grave_n:       { floor: 1, x: 22.0,  z: -3.8,  links: ['grave_m', 'yard_side', 'crypt_door'] },
  crypt_door:    { floor: 1, x: 26.5,  z: -3.8,  links: ['grave_n', 'crypt_in'] },
  crypt_in:      { floor: 1, x: 26.5,  z: -8.2,  links: ['crypt_door'] },

  // ── 2F UPPER FLOOR ──
  up_north:      { floor: 2, x: 0.0,   z: -2.2,  links: ['up_w_n', 'up_e_n'] },
  up_w_n:        { floor: 2, x: -4.9,  z: -2.2,  links: ['up_north', 'up_w_s', 'master_n'] },
  up_w_s:        { floor: 2, x: -4.9,  z: 3.2,   links: ['up_w_n', 'master_s'] },
  up_e_n:        { floor: 2, x: 4.9,   z: -2.2,  links: ['up_north', 'up_e_s', 'infirm_n'] },
  up_e_s:        { floor: 2, x: 4.9,   z: 3.2,   links: ['up_e_n', 'infirm_s'] },
  master_n:      { floor: 2, x: -9.8,  z: -2.2,  links: ['up_w_n', 'master_s'] },
  master_s:      { floor: 2, x: -9.8,  z: 3.2,   links: ['up_w_s', 'master_n'] },
  infirm_n:      { floor: 2, x: 9.8,   z: -2.2,  links: ['up_e_n', 'infirm_s'] },
  infirm_s:      { floor: 2, x: 9.8,   z: 3.2,   links: ['up_e_s', 'infirm_n'] },
};

export function nodePos(id) {
  const n = NAV_NODES[id];
  return { x: n.x, y: n.floor === 2 ? FLOOR_HEIGHT : 0, z: n.z };
}

export function nearestNode(floor, x, z, allowIds = null) {
  let best = null;
  let bestD = Infinity;
  for (const [id, n] of Object.entries(NAV_NODES)) {
    if (n.floor !== floor) continue;
    if (allowIds && !allowIds.includes(id)) continue;
    const d = Math.hypot(n.x - x, n.z - z);
    if (d < bestD) {
      bestD = d;
      best = id;
    }
  }
  return best;
}

export function findPath(floor, startId, goalId) {
  if (!startId || !goalId || startId === goalId) return goalId ? [goalId] : [];
  const queue = [[startId]];
  const seen = new Set([startId]);
  while (queue.length) {
    const path = queue.shift();
    const cur = path[path.length - 1];
    const node = NAV_NODES[cur];
    if (!node) continue;
    for (const next of node.links) {
      if (seen.has(next)) continue;
      if (!NAV_NODES[next] || NAV_NODES[next].floor !== floor) continue;
      const np = [...path, next];
      if (next === goalId) return np;
      seen.add(next);
      queue.push(np);
    }
  }
  return [goalId];
}

// Fast 2D segment-AABB intersection for ghost line-of-sight checks against solid walls
export function hasLineOfSight(ax, az, bx, bz, yLevel, colliders) {
  const minY = yLevel + 0.5;
  const maxY = yLevel + 2.0;
  const dx = bx - ax;
  const dz = bz - az;
  for (const c of colliders) {
    if (c.isEmpty()) continue;
    if (c.max.y < minY || c.min.y > maxY) continue;
    // Ignore tiny floor/low furniture (< 1.45m tall) so ghosts can see over tables/sarcophagus
    if (c.max.y - c.min.y < 1.55) continue;
    let t0 = 0;
    let t1 = 1;
    // X slab
    if (Math.abs(dx) < 1e-6) {
      if (ax < c.min.x || ax > c.max.x) continue;
    } else {
      let tx1 = (c.min.x - ax) / dx;
      let tx2 = (c.max.x - ax) / dx;
      if (tx1 > tx2) [tx1, tx2] = [tx2, tx1];
      t0 = Math.max(t0, tx1);
      t1 = Math.min(t1, tx2);
      if (t0 > t1) continue;
    }
    // Z slab
    if (Math.abs(dz) < 1e-6) {
      if (az < c.min.z || az > c.max.z) continue;
    } else {
      let tz1 = (c.min.z - az) / dz;
      let tz2 = (c.max.z - az) / dz;
      if (tz1 > tz2) [tz1, tz2] = [tz2, tz1];
      t0 = Math.max(t0, tz1);
      t1 = Math.min(t1, tz2);
      if (t0 > t1) continue;
    }
    return false;
  }
  return true;
}
