import { SURVIVAL_CONFIG } from '../config/SurvivalConfig.js';

export class SpiritPulseDevice {
  constructor() {
    const config = SURVIVAL_CONFIG.spiritPulse;
    this.maxCharge = config.maxCharge;
    this.charge = config.startingCharge;
    this.activeDrainRate = config.activeDrainRate;
    this.passiveRegenRate = config.passiveRegenRate;
    this.detectionRadius = config.detectionRadius;
    this.cooldownAfterUse = config.cooldownAfterUse;

    this.isActive = false;
    this.cooldown = 0;
    this.nearestGhostDistance = Infinity;
  }

  activate() {
    if (this.cooldown > 0 || this.charge <= 0) {
      return false;
    }

    this.isActive = true;
    this.cooldown = this.cooldownAfterUse;
    return true;
  }

  deactivate() {
    this.isActive = false;
  }

  update(dt, ghostManager = null) {
    // Update cooldown
    if (this.cooldown > 0) {
      this.cooldown = Math.max(0, this.cooldown - dt);
    }

    // Update charge
    if (this.isActive) {
      this.charge = Math.max(0, this.charge - this.activeDrainRate * dt);

      // Auto-deactivate if depleted
      if (this.charge <= 0) {
        this.deactivate();
      }
    } else {
      // Passive regeneration when not active
      this.charge = Math.min(this.maxCharge, this.charge + this.passiveRegenRate * dt);
    }

    // Detect nearby ghosts
    if (ghostManager && ghostManager.ghosts) {
      this.nearestGhostDistance = Infinity;

      for (const ghost of ghostManager.ghosts) {
        if (ghost.state !== 'dormant' && ghost.position) {
          // We need player position to calculate distance
          // This will be passed from Player.update()
        }
      }
    }
  }

  detectGhosts(playerPos, ghosts = []) {
    this.nearestGhostDistance = Infinity;
    let detectedCount = 0;

    for (const ghost of ghosts) {
      if (ghost.state !== 'dormant' && ghost.position) {
        const distance = ghost.position.distanceTo(playerPos);

        if (distance <= this.detectionRadius) {
          detectedCount++;
          this.nearestGhostDistance = Math.min(this.nearestGhostDistance, distance);
        }
      }
    }

    return {
      count: detectedCount,
      nearestDistance: this.nearestGhostDistance,
      intensity: this.getIntensity(),
    };
  }

  getIntensity() {
    if (this.nearestGhostDistance === Infinity) {
      return 0;
    }

    // Intensity from 0 to 1 based on distance
    const normalizedDistance = this.nearestGhostDistance / this.detectionRadius;
    return Math.max(0, 1.0 - normalizedDistance);
  }

  recharge(amount) {
    const oldCharge = this.charge;
    this.charge = Math.min(this.maxCharge, this.charge + amount);
    return this.charge > oldCharge;
  }

  getCharge() {
    return this.charge;
  }

  getChargePercent() {
    return (this.charge / this.maxCharge) * 100;
  }

  canUse() {
    return this.cooldown <= 0 && this.charge > 0;
  }

  reset() {
    this.charge = SURVIVAL_CONFIG.spiritPulse.startingCharge;
    this.isActive = false;
    this.cooldown = 0;
    this.nearestGhostDistance = Infinity;
  }
}
