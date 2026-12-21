export const SCARE_CONFIG = {
  mimic: {
    // Timing
    initialDelay: 60.0, // 60 seconds of safety at game start
    minCooldown: 20.0, // Minimum 20 seconds between scares
    maxCooldown: 30.0, // Maximum 30 seconds between scares

    // Safe Moment Detection
    safetyChecks: {
      requirePlayerNotPursued: true, // Don't scare if already being chased
      requirePlayerNotGrabbed: true, // Don't scare if already grabbed
      requireGameNotPaused: true, // Don't scare while paused
      minimumTimeSinceLastScare: 15.0, // Extra safety buffer
    },

    // Scare Types (weighted probabilities)
    scareTypes: {
      fullJumpscare: 0.6, // 60% - Full face appearance with shake
      environmentalScare: 0.3, // 30% - Light flicker + sound cue
      subtleScare: 0.1, // 10% - Quick shadow flash
    },

    // Visual Effects
    effects: {
      cameraShakeIntensity: 0.045, // Controlled trauma shake
      lightFlickerDuration: 2.5, // seconds
      vignettePulseDuration: 1.5, // seconds
      chromaAberrationIntensity: 0.02, // Subtle color fringing
    },
  },
};
