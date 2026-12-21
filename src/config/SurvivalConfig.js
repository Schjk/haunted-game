export const SURVIVAL_CONFIG = {
  // Health System
  health: {
    maxHealth: 100,
    startingHealth: 100,
    regenerationRate: 0, // No auto-regeneration; medikits only
  },

  // Stamina System
  stamina: {
    maxStamina: 100,
    startingStamina: 100,
    sprintConsumption: 0.8, // per second while sprinting
    regenerationRate: 1.5, // per second when not sprinting
    regenerationDelay: 0.5, // seconds after stopping sprint before regen starts
    exhaustedThreshold: 15, // Cannot sprint below this
  },

  // Flashlight Battery System
  flashlight: {
    maxBattery: 100,
    startingBattery: 100,
    drainRate: 0.3, // per second when flashlight is on
    depletedThreshold: 0, // Flashlight turns off when battery reaches 0
    flickerThreshold: 15, // Flashlight starts flickering below this
  },

  // Spirit Pulse Device
  spiritPulse: {
    maxCharge: 100,
    startingCharge: 100,
    activeDrainRate: 2.0, // per second when actively pulsing
    passiveRegenRate: 0.5, // per second when inactive
    detectionRadius: 20.0, // meters - detects ghosts within this range
    cooldownAfterUse: 2.0, // seconds before can pulse again
  },
};
