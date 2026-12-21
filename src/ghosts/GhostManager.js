import * as THREE from 'three';
import { GHOST_STATES, GHOST_TYPES } from './GhostConfig.js';
import { GHOST_EVENTS, GhostEventDispatcher } from './GhostEvents.js';
import { GhostNavigation } from './GhostNavigation.js';
import { GhostSpawner } from './GhostSpawner.js';

export class GhostManager {
  constructor(scene, floorPlan, doorController, lighting, hud = null, camera = null) {
    this.scene = scene;
    this.floorPlan = floorPlan;
    this.doorController = doorController;
    this.lighting = lighting;
    this.hud = hud;
    this.camera = camera;

    this.events = new GhostEventDispatcher();
    this.navigation = new GhostNavigation(this.floorPlan, this.doorController);
    this.spawner = new GhostSpawner(this.scene, this.navigation, this.events, this.floorPlan);

    // Last player position tracking
    this.lastPlayerPos = new THREE.Vector3(4.25, 0, 3.2);
    this.lastPlayerRoom = 'Living Room';

    this.ghosts = [];
    this.isPlayerDead = false;
    this.activeGrabber = null;

    // Mimic scare tracking
    this.mimicLastTriggeredTime = -999; // Start negative so first scare can happen after safe period
    this.mimicCooldown = 120; // 120 seconds between scares
    this.mimicSafePeriod = 60; // First 60 seconds safe

    this.initEventListeners();
  }

  setCamera(camera) {
    this.camera = camera;
  }

  setHUD(hud) {
    this.hud = hud;
  }

  initEventListeners() {
    // Supernatural warning flicker when ghosts spawn or appear
    this.events.on(GHOST_EVENTS.GHOST_APPEARED, (data) => {
      this.triggerSupernaturalFlicker();
      if (data.text && this.hud) {
        this.hud.showNotification(data.text, 4000);
      }
    });

    this.events.on(GHOST_EVENTS.GHOST_GRABBING, (data) => {
      this.activeGrabber = data.ghost;
    });
  }

  triggerSupernaturalFlicker() {
    if (!this.lighting) return;
    let count = 0;
    const interval = setInterval(() => {
      count++;
      if (this.lighting.livingLight) {
        this.lighting.livingLight.intensity = (count % 2 === 0) ? 0.2 : 0.85;
      }
      if (this.lighting.hallLight1) {
        this.lighting.hallLight1.intensity = (count % 2 === 0) ? 0.15 : 0.6;
      }
      if (count > 5) {
        clearInterval(interval);
      }
    }, 90);
  }

  // Developer test trigger for The Mimic jumpscare - requires forced flag
  triggerMimicJumpscare(forced = false) {
    // When forced, bypass safe period and cooldown
    if (!forced) {
      // Check if Mimic can trigger naturally
      if (this.spawner.survivalTime < this.mimicSafePeriod) {
        if (this.hud) {
          this.hud.showNotification(`[DEV] Safe period active (${(this.mimicSafePeriod - this.spawner.survivalTime).toFixed(0)}s remaining)`, 2000);
        }
        return false;
      }

      const secondsUntilNext = this.mimicLastTriggeredTime + this.mimicCooldown - this.spawner.survivalTime;
      if (secondsUntilNext > 0) {
        if (this.hud) {
          this.hud.showNotification(`[DEV] Mimic cooldown active (${secondsUntilNext.toFixed(0)}s remaining)`, 2000);
        }
        return false;
      }
    }

    // Trigger the scare
    this.mimicLastTriggeredTime = this.spawner.survivalTime;

    if (this.hud) {
      this.hud.showNotification('Something is watching...', 2000);
    }

    // Apply subtle effects
    this.triggerSubtleMimicEffect();

    return true;
  }

  // Subtle Mimic effects - short, atmospheric, not overpowering
  triggerSubtleMimicEffect() {
    // Flicker lights briefly
    if (this.lighting) {
      const originalLiving = this.lighting.livingLight?.intensity;
      const originalHall = this.lighting.hallLight1?.intensity;

      let flickers = 0;
      const flickerInterval = setInterval(() => {
        if (this.lighting.livingLight) {
          this.lighting.livingLight.intensity = flickers % 2 === 0 ? 0.15 : 0.8;
        }
        if (this.lighting.hallLight1) {
          this.lighting.hallLight1.intensity = flickers % 2 === 0 ? 0.1 : 0.55;
        }
        flickers++;
        if (flickers > 3) {
          clearInterval(flickerInterval);
          if (originalLiving !== undefined && this.lighting.livingLight) {
            this.lighting.livingLight.intensity = originalLiving;
          }
          if (originalHall !== undefined && this.lighting.hallLight1) {
            this.lighting.hallLight1.intensity = originalHall;
          }
        }
      }, 150);
    }

    // Show notification
    if (this.hud) {
      this.hud.showNotification('Shadow passes by...', 2500);
    }
  }

  // Developer manual spawn command for roaming entities
  spawnGhost(type = GHOST_TYPES.WANDERER, forcedPos = null) {
    if (type === GHOST_TYPES.MIMIC) {
      return this.triggerMimicJumpscare(true);
    }

    const ghost = this.spawner.createGhost(type);
    const playerPos = this.lastPlayerPos || new THREE.Vector3(4.25, 0, 3.2);
    const playerRoom = this.lastPlayerRoom || 'Living Room';
    const spawnPos = forcedPos || this.spawner.findValidSpawnPoint(playerPos, playerRoom, this.ghosts);
    ghost.spawn(spawnPos);
    this.ghosts.push(ghost);

    this.triggerSupernaturalFlicker();
    if (this.hud) {
      this.hud.showNotification(`A cold dread fills the air... ${ghost.config.name} entered ${ghost.currentRoom}`, 3500);
    }
    return ghost;
  }

  clearAllGhosts() {
    for (const ghost of this.ghosts) {
      ghost.destroy();
    }
    this.ghosts = [];
    this.activeGrabber = null;
    if (this.hud) {
      this.hud.showNotification('[DEV] Cleared all entities', 2000);
    }
  }

  update(dt, player, gameState = null) {
    if (this.isPlayerDead) return;

    this.lastPlayerPos = player.physics.position;
    this.lastPlayerRoom = this.floorPlan.getCurrentRoom(this.lastPlayerPos);

    // Check for Mimic scare opportunity
    this.checkMimicOpportunity(player, dt);

    const playerPos = this.lastPlayerPos;
    const playerRoom = this.lastPlayerRoom;

    // Spawner check for roaming entities (Wanderer & Nightmare)
    const spawnRequest = this.spawner.update(dt, this.ghosts, playerPos, playerRoom);
    if (spawnRequest) {
      this.spawnGhost(spawnRequest.type, spawnRequest.spawnPos);
    }

    // Update all active roaming ghosts
    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      const ghost = this.ghosts[i];

      if (ghost.state === GHOST_STATES.DORMANT) {
        ghost.destroy();
        this.ghosts.splice(i, 1);
        continue;
      }

      ghost.update(dt, playerPos, playerRoom);

      // Check for Grab & Player Death
      if (ghost.state === GHOST_STATES.GRABBING) {
        const dist = ghost.position.distanceTo(playerPos);
        if (dist <= ghost.config.grabRange + 0.35 && ghost.grabTimer >= 0.4) {
          this.triggerPlayerDeath(player, ghost, gameState);
          break;
        }
      }
    }
  }

  // Check if Mimic should trigger based on timing and player state
  checkMimicOpportunity(player, dt) {
    // Skip if Mimic just triggered recently
    if (this.spawner.survivalTime < this.mimicLastTriggeredTime + 2) {
      return;
    }

    // Skip if player is in danger state
    if (player.controller.isPaused) return;

    // Check if player is being chased or grabbed
    let playerInDanger = false;
    for (const ghost of this.ghosts) {
      if (ghost.state === GHOST_STATES.PURSUING || ghost.state === GHOST_STATES.GRABBING) {
        playerInDanger = true;
        break;
      }
    }
    if (playerInDanger) return;

    // Check if safe period has passed
    if (this.spawner.survivalTime < this.mimicSafePeriod) return;

    // Check if cooldown has passed
    const secondsSinceLast = this.spawner.survivalTime - this.mimicLastTriggeredTime;
    if (secondsSinceLast < this.mimicCooldown) return;

    // 18% chance to trigger Mimic when all conditions are met
    if (Math.random() < 0.18) {
      this.mimicLastTriggeredTime = this.spawner.survivalTime;
      this.triggerSubtleMimicEffect();

      if (this.hud) {
        this.hud.showNotification('A chilling presence lingers...', 3000);
      }
    }
  }

  triggerPlayerDeath(player, ghost, gameState) {
    if (this.isPlayerDead) return;
    this.isPlayerDead = true;

    // Turn camera toward the grabbing ghost face
    const eyePos = player.physics.getEyePosition();
    const ghostHead = ghost.position.clone();
    ghostHead.y = 1.6;
    player.camera.lookAt(ghostHead);

    // Halt player movement & controls
    player.controller.isPaused = true;
    player.controller.unlock();

    // Set GameState to DEAD
    if (gameState) {
      gameState.set('dead');
    }

    // Emit event
    this.events.emit(GHOST_EVENTS.PLAYER_CAUGHT, { ghost });

    // Show death screen on HUD
    if (this.hud) {
      this.hud.showDeathScreen(ghost.config.name);
    }
  }

  reset(player) {
    this.clearAllGhosts();
    this.isPlayerDead = false;
    this.activeGrabber = null;
    this.spawner.spawnTimer = this.spawner.settings.initialEncounterDelay;

    // Reset Mimic tracking
    this.mimicLastTriggeredTime = -999;

    // Respawn player in Living Room
    if (player) {
      player.spawn(4.25, 3.2, Math.PI);
      player.controller.isPaused = false;
      player.controller.lock();
    }

    if (this.hud) {
      this.hud.hideDeathScreen();
    }
  }

  getDebugInfo() {
    const secondsSinceLast = this.spawner.survivalTime - this.mimicLastTriggeredTime;
    const secondsUntilNext = Math.max(0, this.mimicCooldown - secondsSinceLast);
    return {
      activeCount: this.ghosts.length,
      survivalTime: Math.round(this.spawner.survivalTime),
      spawnTimer: Math.max(0, Math.round(this.spawner.spawnTimer)),
      mimic: {
        lastTriggered: Math.round(this.mimicLastTriggeredTime),
        nextAllowedIn: Math.round(secondsUntilNext),
        safePeriodRemaining: Math.max(0, this.mimicSafePeriod - this.spawner.survivalTime),
      },
      ghosts: this.ghosts.map((g) => ({
        type: g.type,
        state: g.state,
        room: g.currentRoom,
        pos: { x: g.position.x.toFixed(1), z: g.position.z.toFixed(1) },
      })),
    };
  }
}
