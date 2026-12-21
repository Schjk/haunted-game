import { SURVIVAL_CONFIG } from '../config/SurvivalConfig.js';

export class HealthSystem {
  constructor() {
    const config = SURVIVAL_CONFIG.health;
    this.maxHealth = config.maxHealth;
    this.health = config.startingHealth;
    this.isDead = false;
  }

  takeDamage(amount) {
    if (this.isDead) return false;

    this.health = Math.max(0, this.health - amount);

    if (this.health <= 0) {
      this.isDead = true;
      return true; // Player died
    }

    return false;
  }

  heal(amount) {
    if (this.isDead) return false;

    const oldHealth = this.health;
    this.health = Math.min(this.maxHealth, this.health + amount);

    return this.health > oldHealth; // Returns true if actually healed
  }

  getHealth() {
    return this.health;
  }

  getHealthPercent() {
    return (this.health / this.maxHealth) * 100;
  }

  isAlive() {
    return !this.isDead;
  }

  reset() {
    this.health = SURVIVAL_CONFIG.health.startingHealth;
    this.isDead = false;
  }
}
