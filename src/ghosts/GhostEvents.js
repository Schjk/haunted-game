export const GHOST_EVENTS = {
  GHOST_SPAWNED: 'GHOST_SPAWNED',
  GHOST_APPEARED: 'GHOST_APPEARED',
  GHOST_DETECTED_PLAYER: 'GHOST_DETECTED_PLAYER',
  GHOST_PURSUING: 'GHOST_PURSUING',
  GHOST_GRABBING: 'GHOST_GRABBING',
  GHOST_DESPAWNED: 'GHOST_DESPAWNED',
  PLAYER_CAUGHT: 'PLAYER_CAUGHT',
  MIMIC_CUE: 'MIMIC_CUE',
  MIMIC_JUMPSCARE: 'MIMIC_JUMPSCARE',
};

export class GhostEventDispatcher {
  constructor() {
    this.listeners = new Map();
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
    return () => this.off(event, callback);
  }

  off(event, callback) {
    if (!this.listeners.has(event)) return;
    const list = this.listeners.get(event);
    const idx = list.indexOf(callback);
    if (idx !== -1) {
      list.splice(idx, 1);
    }
  }

  emit(event, data = {}) {
    if (!this.listeners.has(event)) return;
    const list = this.listeners.get(event);
    for (const cb of list) {
      try {
        cb(data);
      } catch (err) {
        console.error(`[GhostEvents] Error in listener for ${event}:`, err);
      }
    }
  }
}
