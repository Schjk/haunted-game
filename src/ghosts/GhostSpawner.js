import * as THREE from 'three';
import { GHOST_CONFIG, GHOST_TYPES } from './GhostConfig.js';
import { WandererGhost, NightmareGhost } from './GhostTypes.js';

export class GhostSpawner {
  constructor(scene, navigation, events, floorPlan) {
    this.scene = scene;
    this.navigation = navigation;
    this.events = events;
    this.floorPlan = floorPlan;

    this.settings = GHOST_CONFIG.spawner;
    this.survivalTime = 0;
    this.spawnTimer = this.settings.initialEncounterDelay; // 5.0s initial delay
    this.cycleIndex = 0; // Alternates through all 3 ghosts across time cycles

    // Mimic Director state (Phase 6 fix)
    this.mimicSafePeriod = GHOST_CONFIG.mimicJumpscare.initialDelay; // 60s safe period
    this.mimicMinInterval = 120; // 120 seconds minimum between scares
    this.mimicNextAllowedTime = this.mimicSafePeriod; // First allowed after 60s
    this.mimicChance = 0.18; // 18% chance when opportunity exists

    // 22 distributed spawn zones covering every room in the apartment
    this.spawnZones = [
      // 1. Living Room
      { id: 'lr_east_corner', room: 'Living Room', base: new THREE.Vector3(6.5, 0, 5.5), jitter: 0.8 },
      { id: 'lr_north_tv', room: 'Living Room', base: new THREE.Vector3(2.5, 0, 2.2), jitter: 0.7 },
      { id: 'lr_south_window', room: 'Living Room', base: new THREE.Vector3(6.8, 0, 3.2), jitter: 0.8 },

      // 2. Main Hallway
      { id: 'hall_south_end', room: 'Main Hallway', base: new THREE.Vector3(-1.5, 0, 5.0), jitter: 0.6 },
      { id: 'hall_mid_arch', room: 'Main Hallway', base: new THREE.Vector3(-1.5, 0, 1.2), jitter: 0.7 },
      { id: 'hall_bath_pass', room: 'Main Hallway', base: new THREE.Vector3(-1.5, 0, -1.0), jitter: 0.6 },
      { id: 'hall_north_end', room: 'Main Hallway', base: new THREE.Vector3(-1.5, 0, -5.5), jitter: 0.6 },

      // 3. Kitchen
      { id: 'kitch_table_side', room: 'Kitchen', base: new THREE.Vector3(2.2, 0, -3.5), jitter: 0.7 },
      { id: 'kitch_center', room: 'Kitchen', base: new THREE.Vector3(5.5, 0, -3.5), jitter: 0.9 },
      { id: 'kitch_fridge_pass', room: 'Kitchen', base: new THREE.Vector3(3.2, 0, -5.5), jitter: 0.7 },

      // 4. Master Bedroom
      { id: 'master_east_wall', room: 'Master Bedroom', base: new THREE.Vector3(0.8, 0, -10.0), jitter: 0.8 },
      { id: 'master_bed_foot', room: 'Master Bedroom', base: new THREE.Vector3(-2.0, 0, -8.5), jitter: 0.8 },
      { id: 'master_west_window', room: 'Master Bedroom', base: new THREE.Vector3(-4.5, 0, -11.0), jitter: 0.8 },
      { id: 'master_entry', room: 'Master Bedroom', base: new THREE.Vector3(-1.5, 0, -8.0), jitter: 0.6 },

      // 5. Second Bedroom
      { id: 'bed2_center', room: 'Second Bedroom', base: new THREE.Vector3(-4.8, 0, 3.5), jitter: 0.8 },
      { id: 'bed2_closet_side', room: 'Second Bedroom', base: new THREE.Vector3(-4.5, 0, 2.0), jitter: 0.7 },
      { id: 'bed2_desk_side', room: 'Second Bedroom', base: new THREE.Vector3(-4.0, 0, 4.8), jitter: 0.6 },

      // 6. Bathroom
      { id: 'bath_center', room: 'Bathroom', base: new THREE.Vector3(-5.0, 0, -1.6), jitter: 0.5 },
      { id: 'bath_entry', room: 'Bathroom', base: new THREE.Vector3(-4.0, 0, -1.6), jitter: 0.4 },

      // 7. Balcony
      { id: 'balc_west_deck', room: 'Balcony', base: new THREE.Vector3(2.8, 0, 9.8), jitter: 0.7 },
      { id: 'balc_center_deck', room: 'Balcony', base: new THREE.Vector3(4.5, 0, 9.8), jitter: 0.8 },
      { id: 'balc_east_deck', room: 'Balcony', base: new THREE.Vector3(6.2, 0, 9.8), jitter: 0.7 },
    ];
  }

  createGhost(type) {
    switch (type) {
      case GHOST_TYPES.NIGHTMARE:
        return new NightmareGhost(this.scene, this.navigation, this.events, this.floorPlan);
      case GHOST_TYPES.WANDERER:
      default:
        return new WandererGhost(this.scene, this.navigation, this.events, this.floorPlan);
    }
  }

  // Find a valid, fair, and randomized spawn location across the apartment
  findValidSpawnPoint(playerPos, playerRoom, activeGhosts = []) {
    // 1. Filter zones outside the player's current room
    let eligible = this.spawnZones.filter((z) => {
      if (z.room === playerRoom) return false;
      const d = z.base.distanceTo(playerPos);
      return d >= this.settings.minSpawnDistance;
    });

    if (eligible.length === 0) {
      eligible = this.spawnZones.filter((z) => z.room !== playerRoom);
    }

    // 2. Completely shuffle eligible zones to ensure random non-repetitive spots
    const shuffled = eligible.slice().sort(() => Math.random() - 0.5);

    // 3. Try each zone with randomized local offset and collision check
    for (const zone of shuffled) {
      for (let attempt = 0; attempt < 3; attempt++) {
        const jx = (Math.random() - 0.5) * 2 * zone.jitter;
        const jz = (Math.random() - 0.5) * 2 * zone.jitter;
        const candidate = new THREE.Vector3(zone.base.x + jx, 0, zone.base.z + jz);

        // Verify obstacle clearance
        if (!this.floorPlan.checkCollision(candidate, 0.4)) {
          // Avoid spawning right on top of another active entity
          let tooClose = false;
          for (const g of activeGhosts) {
            if (g.position && g.position.distanceTo(candidate) < 2.8) {
              tooClose = true;
              break;
            }
          }

          if (!tooClose) {
            return candidate;
          }
        }
      }
    }

    // Fallback: pick any safe zone base outside player room (randomized order)
    const fallbackZones = this.spawnZones
      .filter((z) => z.room !== playerRoom)
      .sort(() => Math.random() - 0.5);

    for (const zone of fallbackZones) {
      if (!this.floorPlan.checkCollision(zone.base, 0.35)) {
        return zone.base.clone();
      }
    }

    // Final safety fallback
    return new THREE.Vector3(-1.5, 0, 4.5);
  }

  // Alternates between WANDERER and NIGHTMARE only - Mimic is controlled separately
  chooseGhostType(activeGhosts = []) {
    let type = (this.cycleIndex % 2 === 0) ? GHOST_TYPES.WANDERER : GHOST_TYPES.NIGHTMARE;
    this.cycleIndex++;

    const hasWanderer = activeGhosts.some((g) => g.type === GHOST_TYPES.WANDERER);
    const hasNightmare = activeGhosts.some((g) => g.type === GHOST_TYPES.NIGHTMARE);

    if (type === GHOST_TYPES.WANDERER && hasWanderer && !hasNightmare) {
      type = GHOST_TYPES.NIGHTMARE;
    } else if (type === GHOST_TYPES.NIGHTMARE && hasNightmare && !hasWanderer) {
      type = GHOST_TYPES.WANDERER;
    }

    return type;
  }

  update(dt, activeGhosts = [], playerPos, playerRoom) {
    this.survivalTime += dt;
    this.spawnTimer -= dt;

    // Initialize Mimic timer if not set (Phase 6 fix)
    if (this.mimicNextAllowedTime === undefined) {
      this.mimicNextAllowedTime = 60; // First allowed after 60 seconds
    }

    if (this.spawnTimer <= 0) {
      // Reset timer for next cycle (14 to 18 seconds)
      this.spawnTimer = this.settings.minSpawnInterval + Math.random() * 4.0;

      // Spawn only WANDERER or NIGHTMARE - Mimic is handled separately
      const type = this.chooseGhostType(activeGhosts);
      const roamingCount = activeGhosts.filter((g) => g.type !== GHOST_TYPES.MIMIC).length;

      if (roamingCount < this.settings.maxActiveGhosts) {
        const spawnPos = this.findValidSpawnPoint(playerPos, playerRoom, activeGhosts);
        return { type, spawnPos };
      } else {
        return null;
      }
    }

    return null;
  }

  // Check if Mimic should trigger (called by GhostManager)
  // Returns true if Mimic scare should happen, false otherwise
  shouldTriggerMimic(playerIsInDanger) {
    // Never trigger during first 60 seconds
    if (this.survivalTime < 60) {
      return false;
    }

    // Never trigger if player is in danger (being chased, grabbed, etc.)
    if (playerIsInDanger) {
      return false;
    }

    // Never trigger if cooldown hasn't passed (120 seconds minimum)
    if (this.survivalTime < this.mimicNextAllowedTime) {
      return false;
    }

    // 18% chance when conditions are right
    return Math.random() < 0.18;
  }

  // Called after a Mimic scare triggers to reset the cooldown
  onMimicTriggered() {
    // Set next allowed time to 120 seconds from now
    this.mimicNextAllowedTime = this.survivalTime + 120;
  }

  // Get debug info for Mimic
  getMimicDebugInfo() {
    return {
      survivalTime: this.survivalTime,
      nextAllowedTime: this.mimicNextAllowedTime,
      secondsUntilNext: Math.max(0, this.mimicNextAllowedTime - this.survivalTime),
    };
  }
}
