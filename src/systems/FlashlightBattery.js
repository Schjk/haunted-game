import { SURVIVAL_CONFIG } from '../config/SurvivalConfig.js';

export class FlashlightBattery {
  constructor() {
    const config = SURVIVAL_CONFIG.flashlight;
    this.maxBattery = config.maxBattery;
    this.battery = config.startingBattery;
    this.drainRate = config.drainRate;
    this.depletedThreshold = config.depletedThreshold;
    this.flickerThreshold = config.flickerThreshold;
  }

  drain(dt) {
    this.battery = Math.max(0, this.battery - this.drainRate * dt);
  }

  recharge(amount) {
    const oldBattery = this.battery;
    this.battery = Math.min(this.maxBattery, this.battery + amount);
    return this.battery > oldBattery; // Returns true if actually recharged
  }

  isDepleted() {
    return this.battery <= this.depletedThreshold;
  }

  isFlickering() {
    return this.battery > this.depletedThreshold && this.battery <= this.flickerThreshold;
  }

  getBattery() {
    return this.battery;
  }

  getBatteryPercent() {
    return (this.battery / this.maxBattery) * 100;
  }

  reset() {
    this.battery = SURVIVAL_CONFIG.flashlight.startingBattery;
  }
}
