import * as THREE from 'three';
import { GHOST_CONFIG, GHOST_EVENTS } from './GhostConfig.js';
import { GHOST_EVENTS as GhostEvents } from './GhostEvents.js';

export class MimicDirector {
  constructor(camera, scene, events, hud = null) {
    this.camera = camera;
    this.scene = scene;
    this.events = events;
    this.hud = hud;

    const mimicConfig = GHOST_CONFIG.mimicJumpscare;
    this.initialDelay = mimicConfig.initialDelay; // 60 seconds safe period
    this.minCooldown = mimicConfig.minCooldown;   // 20 seconds minimum
    this.maxCooldown = mimicConfig.maxCooldown;   // 30 seconds maximum

    // Current state
    this.survivalTime = 0;
    this.cooldown = this.initialDelay; // Start with 60s safe period
    this.isActive = false;
    this.scareTimer = 0;
    this.scareDuration = 1.35;

    // Camera shake effect
    this.shakeIntensity = mimicConfig.cameraShakeIntensity;
    this.currentShakeOffset = new THREE.Vector3(0, 0, 0);

    // Light flicker effect
    this.lightFlickerTimer = 0;
    this.isLightFlickering = false;

    // Vignette pulse effect
    this.vignetteIntensity = 0;
  }

  setHUD(hud) {
    this.hud = hud;
  }

  // Update survival time and cooldowns
  update(dt, player, ghostManager = null) {
    this.survivalTime += dt;

    // Decrement cooldown
    if (this.cooldown > 0) {
      this.cooldown -= dt;
    }

    // Update active scare
    if (this.isActive) {
      this.scareTimer += dt;
      const progress = this.scareTimer / this.scareDuration;

      if (progress >= 1.0) {
        this.endScare();
      } else {
        this.applyScareEffects(dt, progress);
      }
    }

    // Check if we should trigger a scare (when cooldown expired)
    if (!this.isActive && this.cooldown <= 0 && this.survivalTime > this.initialDelay) {
      // Check safe moment (player not in danger state)
      if (this.isSafeMoment(player, ghostManager)) {
        this.triggerScare();
      }
    }
  }

  // Determine if it's a "safe moment" for a scare
  isSafeMoment(player, ghostManager = null) {
    const config = GHOST_CONFIG.mimicJumpscare.safetyChecks || {};

    // Don't scare if player is already being pursued
    if (config.requirePlayerNotPursued && ghostManager) {
      for (const ghost of ghostManager.ghosts) {
        if (ghost.state === GHOST_CONFIG.states.PURSUING || ghost.state === GHOST_CONFIG.states.GRABBING) {
          return false;
        }
      }
    }

    // Don't scare if game is paused
    if (config.requireGameNotPaused) {
      if (player.controller && player.controller.isPaused) {
        return false;
      }
    }

    // Minimum time since last scare check
    if (this.survivalTime < (config.minimumTimeSinceLastScare || 15.0)) {
      return false;
    }

    return true;
  }

  // Trigger a scare event
  triggerScare() {
    this.isActive = true;
    this.scareTimer = 0;
    this.isLightFlickering = true;
    this.lightFlickerTimer = 0;

    // Emit event for audio sync
    this.events.emit(GhostEvents.MIMIC_JUMPSCARE, {
      timestamp: performance.now(),
      duration: this.scareDuration,
      source: 'scare_director',
    });

    // Show screen flash on HUD
    if (this.hud) {
      this.hud.triggerJumpscareScreenFlash(this.scareDuration);
    }
  }

  // Apply scare effects
  applyScareEffects(dt, progress) {
    // Camera shake (decays over time)
    const decay = 1.0 - progress;
    const shakeMag = this.shakeIntensity * decay;
    const shakeX = (Math.random() - 0.5) * shakeMag;
    const shakeY = (Math.random() - 0.5) * shakeMag;
    this.currentShakeOffset.set(shakeX, shakeY, 0);
    this.camera.position.add(this.currentShakeOffset);

    // Light flicker
    this.lightFlickerTimer += dt;
    if (this.lightFlickerTimer > 0.05) {
      this.lightFlickerTimer = 0;
      this.isLightFlickering = Math.random() > 0.3;
    }
  }

  // End current scare and set cooldown
  endScare() {
    this.isActive = false;
    this.isLightFlickering = false;
    this.currentShakeOffset.set(0, 0, 0);
    this.camera.position.y -= this.currentShakeOffset.y; // Reset camera

    // Set random cooldown (20-30 seconds Phase 6)
    this.cooldown = this.minCooldown + Math.random() * (this.maxCooldown - this.minCooldown);

    if (this.hud) {
      this.hud.showNotification('A chilling silence returns...', 2500);
    }
  }

  // Get current state for debug
  getDebugInfo() {
    return {
      survivalTime: this.survivalTime,
      cooldown: this.cooldown,
      isActive: this.isActive,
      safePeriod: this.initialDelay - this.survivalTime,
    };
  }

  // Check if mimic can currently scare
  canScare() {
    return !this.isActive && this.cooldown <= 0 && this.survivalTime > this.initialDelay;
  }

  // Reset to initial state
  reset() {
    this.survivalTime = 0;
    this.cooldown = this.initialDelay;
    this.isActive = false;
    this.scareTimer = 0;
  }
}
