import { ITEM_CONFIG } from '../config/ItemConfig.js';

export class Inventory {
  constructor() {
    this.items = new Map();

    // Initialize with starting items
    this.items.set('medikit', 2); // Start with 2 medikits
    this.items.set('battery', 1); // Start with 1 battery
    this.items.set('pulseCharge', 0); // Start with 0 pulse charges
  }

  addItem(itemName, count = 1) {
    const config = ITEM_CONFIG[itemName];
    if (!config) {
      console.warn(`Unknown item: ${itemName}`);
      return false;
    }

    const currentCount = this.items.get(itemName) || 0;
    const newCount = Math.min(currentCount + count, config.maxStack);

    if (newCount > currentCount) {
      this.items.set(itemName, newCount);
      return true;
    }

    return false; // Couldn't add (at max stack)
  }

  useItem(itemName, player = null) {
    const count = this.items.get(itemName) || 0;
    if (count <= 0) {
      return false;
    }

    const config = ITEM_CONFIG[itemName];
    if (!config) {
      return false;
    }

    // Apply item effect based on type
    let success = false;

    if (itemName === 'medikit' && player && player.health) {
      // Only use if not at full health
      if (player.health.getHealth() < player.health.maxHealth) {
        success = player.health.heal(config.healAmount);
      }
    } else if (itemName === 'battery' && player && player.flashlightBattery) {
      // Only use if battery not full
      if (player.flashlightBattery.getBattery() < player.flashlightBattery.maxBattery) {
        success = player.flashlightBattery.recharge(config.rechargeAmount);
      }
    } else if (itemName === 'pulseCharge' && player && player.spiritPulse) {
      // Only use if pulse device not full
      if (player.spiritPulse.getCharge() < player.spiritPulse.maxCharge) {
        success = player.spiritPulse.recharge(config.rechargeAmount);
      }
    }

    if (success) {
      this.items.set(itemName, count - 1);
      return true;
    }

    return false;
  }

  getCount(itemName) {
    return this.items.get(itemName) || 0;
  }

  hasItem(itemName) {
    return this.getCount(itemName) > 0;
  }

  reset() {
    this.items.set('medikit', 2);
    this.items.set('battery', 1);
    this.items.set('pulseCharge', 0);
  }
}
