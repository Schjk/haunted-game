export const GHOST_STATES = {
  DORMANT: 'dormant',
  SPAWNING: 'spawning',
  APPEARING: 'appearing',
  IDLE: 'idle',
  WANDERING: 'wandering',
  STALKING: 'stalking',
  PURSUING: 'pursuing',
  ATTACKING: 'attacking',
  GRABBING: 'grabbing',
  DISAPPEARING: 'disappearing',
  COOLDOWN: 'cooldown',
};

export const GHOST_TYPES = {
  WANDERER: 'wanderer',
  NIGHTMARE: 'nightmare',
  MIMIC: 'mimic',
};

export const GHOST_CONFIG = {
  // Spawner Settings for Encounter Cycles (Phase 6 updated)
  spawner: {
    initialEncounterDelay: 5.0,  // First ghost appears 5 seconds after starting
    minSpawnInterval: 14.0,      // Each subsequent time cycle fires every 14-18 seconds
    maxActiveGhosts: 2,          // Maximum concurrent roaming entities (Wanderer + Nightmare)
    minSpawnDistance: 12.0,      // Minimum 12 meters from player (Phase 6 fair spawning)
    spawnWarningDuration: 2.5,   // Flicker duration before manifestation
    spawnCooldown: 3.0,          // Seconds between normal ghost spawns
  },

  // Mimic Jumpscare System Settings (Phase 6 Director)
  mimicJumpscare: {
    initialDelay: 60.0,          // 60-second safe period at game start (Phase 6)
    minCooldown: 20.0,           // Minimum 20 seconds between scares (Phase 6)
    maxCooldown: 30.0,           // Maximum 30 seconds between scares (Phase 6)
    minInterval: 30.0,           // Legacy: minimum seconds between natural jumpscares
    chanceOnObjectExamine: 0.35, // Chance when examining cursed rotary telephone
    duration: 1.35,              // jumpscare screen presence duration
    cameraShakeIntensity: 0.045, // controlled trauma shake
  },

  // Type-specific definitions
  types: {
    [GHOST_TYPES.WANDERER]: {
      name: 'The Wanderer',
      color: 0xc8cad2,
      glowColor: 0x6e7888,
      scale: 1.0,
      walkSpeed: 1.05,           // Slow, methodical injured limp walk
      pursueSpeed: 1.95,         // Frantic limping pursuit
      detectionRange: 10.5,
      detectionFov: 140,         // degrees
      grabRange: 1.35,
      weight: 50,
      minSurvivalTime: 0,        // Available immediately
      description: 'An injured female spirit with long disheveled hair and a heavily dragged right leg.',
    },

    [GHOST_TYPES.NIGHTMARE]: {
      name: 'The Nightmare',
      color: 0x16181f,
      glowColor: 0xdd1111,
      scale: 1.25,               // Tall and imposing (approx 2.3m)
      hoverHeight: 0.38,         // Floats above ground
      walkSpeed: 1.75,           // Gliding speed
      pursueSpeed: 3.0,          // Fast pursuit, escapable with sprint (5.0 m/s)
      detectionRange: 15.0,
      detectionFov: 200,
      grabRange: 1.55,
      weight: 50,
      minSurvivalTime: 0,        // Available immediately!
      description: 'A tall, levitating shadow entity with elongated limbs and burning crimson eyes.',
    },

    [GHOST_TYPES.MIMIC]: {
      name: 'The Mimic',
      description: 'A terrifying apparition that materializes directly in front of the player.',
    },
  },
};
