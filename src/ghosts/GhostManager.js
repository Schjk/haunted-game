import * as THREE from 'three';
import { GHOST_STATES, GHOST_TYPES } from './GhostConfig.js';
import { GHOST_EVENTS, GhostEventDispatcher } from './GhostEvents.js';
import { GhostNavigation } from './GhostNavigation.js';
import { GhostSpawner } from './GhostSpawner.js';
import { MimicJumpscare } from './MimicJumpscare.js';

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

    // Mimic scripted jumpscare entity (attached directly to player camera)
    this.mimicJumpscare = null;
    if (this.camera) {
      this.mimicJumpscare = new MimicJumpscare(this.camera, this.scene, this.events, this.hud);
    }

    this.ghosts = [];
    this.isPlayerDead = false;
    this.activeGrabber = null;

    this.initEventListeners();
  }

  setCamera(camera) {
    this.camera = camera;
    if (!this.mimicJumpscare && this.camera) {
      this.mimicJumpscare = new MimicJumpscare(this.camera, this.scene, this.events, this.hud);
    }
  }

  setHUD(hud) {
    this.hud = hud;
    if (this.mimicJumpscare) {
      this.mimicJumpscare.setHUD(hud);
    }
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

    // Future audio hook ready for Phase 7 sound integration
    this.events.on(GHOST_EVENTS.MIMIC_JUMPSCARE, (data) => {
      this.triggerSupernaturalFlicker();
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

  // Developer test trigger for The Mimic jumpscare
  triggerMimicJumpscare(forced = true) {
    if (this.mimicJumpscare) {
      const ok = this.mimicJumpscare.trigger(forced, 'manual');
      if (ok && this.hud) {
        this.hud.showNotification('[DEV] Triggered The Mimic jumpscare', 2000);
      }
      return ok;
    }
    return false;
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
    if (this.mimicJumpscare) {
      this.mimicJumpscare.end();
    }
    if (this.hud) {
      this.hud.showNotification('[DEV] Cleared all entities', 2000);
    }
  }

  update(dt, player, gameState = null) {
    if (this.isPlayerDead) return;

    this.lastPlayerPos = player.physics.position;
    this.lastPlayerRoom = this.floorPlan.getCurrentRoom(this.lastPlayerPos);

    // 1. Update The Mimic Jumpscare Entity & Camera Shake
    if (this.mimicJumpscare) {
      this.mimicJumpscare.update(dt, player);
    }

    const playerPos = this.lastPlayerPos;
    const playerRoom = this.lastPlayerRoom;

    // 2. Spawner check for roaming entities (Wanderer & Nightmare)
    const spawnRequest = this.spawner.update(dt, this.ghosts, playerPos, playerRoom);
    if (spawnRequest) {
      this.spawnGhost(spawnRequest.type, spawnRequest.spawnPos);
    }

    // 3. Update all active roaming ghosts
    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      const ghost = this.ghosts[i];

      if (ghost.state === GHOST_STATES.DORMANT) {
        ghost.destroy();
        this.ghosts.splice(i, 1);
        continue;
      }

      ghost.update(dt, playerPos, playerRoom);

      // 4. Check for Grab & Player Death
      if (ghost.state === GHOST_STATES.GRABBING) {
        const dist = ghost.position.distanceTo(playerPos);
        if (dist <= ghost.config.grabRange + 0.35 && ghost.grabTimer >= 0.4) {
          this.triggerPlayerDeath(player, ghost, gameState);
          break;
        }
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
    return {
      activeCount: this.ghosts.length,
      survivalTime: Math.round(this.spawner.survivalTime),
      spawnTimer: Math.max(0, Math.round(this.spawner.spawnTimer)),
      mimicCooldown: this.mimicJumpscare ? Math.round(this.mimicJumpscare.cooldown) : 0,
      ghosts: this.ghosts.map((g) => ({
        type: g.type,
        state: g.state,
        room: g.currentRoom,
        pos: { x: g.position.x.toFixed(1), z: g.position.z.toFixed(1) },
      })),
    };
  }
}
