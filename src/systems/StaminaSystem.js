import { SURVIVAL_CONFIG } from '../config/SurvivalConfig.js';

export class StaminaSystem {
  constructor() {
    const config = SURVIVAL_CONFIG.stamina;
    this.maxStamina = config.maxStamina;
    this.stamina = config.startingStamina;
    this.consumptionRate = config.sprintConsumption;
    this.regenerationRate = config.regenerationRate;
    this.regenerationDelay = config.regenerationDelay;
    this.exhaustedThreshold = config.exhaustedThreshold;

    this.timeSinceLastConsumption = 0;
  }

  consume(dt) {
    this.stamina = Math.max(0, this.stamina - this.consumptionRate * dt);
    this.timeSinceLastConsumption = 0;
  }

  update(dt, isSprinting) {
    if (isSprinting) {
      this.consume(dt);
    } else {
      this.timeSinceLastConsumption += dt;

      // Start regenerating after delay
      if (this.timeSinceLastConsumption >= this.regenerationDelay) {
        this.stamina = Math.min(this.maxStamina, this.stamina + this.regenerationRate * dt);
      }
    }
  }

  canSprint() {
    return this.stamina > this.exhaustedThreshold;
  }

  getStamina() {
    return this.stamina;
  }

  getStaminaPercent() {
    return (this.stamina / this.maxStamina) * 100;
  }

  isExhausted() {
    return this.stamina <= this.exhaustedThreshold;
  }

  reset() {
    this.stamina = SURVIVAL_CONFIG.stamina.startingStamina;
    this.timeSinceLastConsumption = 0;
  }
}
