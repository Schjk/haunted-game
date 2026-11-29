import * as THREE from 'three';
import { GHOST_CONFIG } from './GhostConfig.js';
import { GHOST_EVENTS } from './GhostEvents.js';
import { GhostModelFactory } from './GhostModels.js';

export class MimicJumpscare {
  constructor(camera, scene, events, hud = null) {
    this.camera = camera;
    this.scene = scene;
    this.events = events;
    this.hud = hud;

    this.settings = GHOST_CONFIG.mimicJumpscare || {
      minInterval: 45.0,
      duration: 1.35,
      cameraShakeIntensity: 0.04,
    };

    this.isActive = false;
    this.timer = 0;
    this.cooldown = this.settings.minInterval; // Can trigger when ready
    this.shakeIntensity = this.settings.cameraShakeIntensity;

    // Temporary shake vector (applied each frame without touching permanent yaw/pitch)
    this.currentShakeOffset = new THREE.Vector3(0, 0, 0);

    // Build the high-detail 3D jumpscare face rig
    this.rigData = GhostModelFactory.createMimicJumpscareRig();
    this.rig = this.rigData.root;

    // Position directly in front of camera
    this.baseZ = -0.42;
    this.rig.position.set(0, -0.04, this.baseZ);
    this.camera.add(this.rig);
  }

  setHUD(hud) {
    this.hud = hud;
  }

  // Trigger jumpscare sequence
  trigger(forced = false, source = 'scripted') {
    if (this.isActive) return false;
    if (!forced && this.cooldown < this.settings.minInterval) return false;

    this.isActive = true;
    this.timer = 0;
    this.cooldown = 0;
    this.rig.visible = true;

    // Emit event with timestamp for future Phase 7 custom scream audio sync
    this.events.emit(GHOST_EVENTS.MIMIC_JUMPSCARE, {
      timestamp: performance.now(),
      duration: this.settings.duration,
      source,
    });

    // Screen flash & vignette on HUD
    if (this.hud) {
      this.hud.triggerJumpscareScreenFlash(this.settings.duration);
    }

    return true;
  }

  // Trigger chance when player interacts with cursed lore objects (telephone, etc.)
  onObjectInteraction(objectName = 'object') {
    if (!objectName) return false;
    const lower = String(objectName).toLowerCase();
    // Doors, switches, TV are normal navigation and NEVER trigger jumpscares
    if (lower.includes('door') || lower.includes('switch') || lower.includes('television')) return false;

    if (this.cooldown < this.settings.minInterval) return false;
    if (Math.random() < this.settings.chanceOnObjectExamine) {
      return this.trigger(false, `interact_${objectName}`);
    }
    return false;
  }

  update(dt, player) {
    this.cooldown += dt;

    if (!this.isActive) return;

    this.timer += dt;
    const progress = this.timer / this.settings.duration;

    if (progress >= 1.0) {
      // Jumpscare finished: clean restoration
      this.end();
      return;
    }

    // 1. Terrifying Facial Animation & Jolt
    // Violent forward lunge then trembling seizure
    const lungeZ = this.baseZ + Math.sin(Math.min(progress * Math.PI, Math.PI / 2)) * 0.08;
    this.rig.position.z = lungeZ;

    // High-frequency head tremor/twitch
    const twitchX = (Math.random() - 0.5) * 0.035;
    const twitchY = (Math.random() - 0.5) * 0.035;
    const twitchRoll = (Math.random() - 0.5) * 0.08;
    this.rigData.headGroup.position.set(twitchX, twitchY, 0);
    this.rigData.headGroup.rotation.z = twitchRoll;

    // Pulsing demonic red glow
    if (this.rigData.faceGlow) {
      this.rigData.faceGlow.intensity = 2.0 + Math.sin(this.timer * 25) * 1.2;
    }

    // 2. Controlled Temporary Camera Trauma Shake
    // Decay shake intensity over duration
    const decay = 1.0 - progress;
    const shakeMag = this.shakeIntensity * decay;
    const shakeX = (Math.random() - 0.5) * shakeMag;
    const shakeY = (Math.random() - 0.5) * shakeMag;

    // Apply temporary shake to camera without corrupting authoritative yaw/pitch
    this.currentShakeOffset.set(shakeX, shakeY, 0);
    this.camera.position.add(this.currentShakeOffset);
  }

  end() {
    this.isActive = false;
    this.rig.visible = false;
    this.rig.position.set(0, -0.04, this.baseZ);
    this.rigData.headGroup.position.set(0, 0, 0);
    this.rigData.headGroup.rotation.set(0, 0, 0);
  }
}
