import * as THREE from 'three';
import { PlayerController } from './PlayerController.js';
import { PlayerPhysics } from './PlayerPhysics.js';
import { FirstPersonViewModel } from './FirstPersonViewModel.js';
import { HealthSystem } from '../systems/HealthSystem.js';
import { StaminaSystem } from '../systems/StaminaSystem.js';
import { FlashlightBattery } from '../systems/FlashlightBattery.js';
import { SpiritPulseDevice } from '../systems/SpiritPulseDevice.js';
import { Inventory } from '../systems/Inventory.js';

export class Player {
  constructor(camera, domElement, floorPlan, collisionSystem, interactionManager, hud, inputManager = null, ghostManager = null) {
    this.camera = camera;
    this.domElement = domElement;
    this.floorPlan = floorPlan;
    this.collisions = collisionSystem;
    this.interactionManager = interactionManager;
    this.hud = hud;
    this.inputManager = inputManager;
    this.ghostManager = ghostManager;

    // 1. Physics Engine
    this.physics = new PlayerPhysics(this.floorPlan, this.collisions);

    // 2. Controller & Input
    this.controller = new PlayerController(this.camera, this.domElement, this.inputManager);

    // 3. First-Person View Model (Arms & Spirit Pulse Device)
    this.viewModel = new FirstPersonViewModel(this.camera);

    // 4. Survival Systems (Phase 6)
    this.health = new HealthSystem();
    this.stamina = new StaminaSystem();
    this.flashlightBattery = new FlashlightBattery();
    this.spiritPulse = new SpiritPulseDevice();
    this.inventory = new Inventory();

    // Flashlight state
    this.flashlightOn = true;

    // Safe starting spawn in the Living Room
    this.spawn(4.25, 3.2, Math.PI); // Facing interior

    this.initEvents();
  }

  initEvents() {
    this.controller.onJump = () => {
      this.physics.jump();
    };

    this.controller.onInteract = () => {
      if (this.interactionManager) {
        const target = this.interactionManager.getCurrentTarget();
        const ok = this.interactionManager.triggerInteract(this);
        // Only examine cursed items (like the rotary telephone) have a rare chance to disturb The Mimic; doors and switches NEVER trigger jumpscares
        if (ok && target && (target.toLowerCase().includes('telephone') || target.toLowerCase().includes('phone')) && this.ghostManager && this.ghostManager.mimicJumpscare) {
          this.ghostManager.mimicJumpscare.onObjectInteraction(target);
        }
      }
    };

    this.controller.onToggleDebug = () => {
      if (this.hud) {
        this.hud.toggleDebug();
      }
    };

    this.controller.onToggleFlashlight = () => {
      // Toggle flashlight and turn off if battery depleted
      this.flashlightOn = !this.flashlightOn;

      if (this.flashlightOn && this.flashlightBattery.isDepleted()) {
        // Can't turn on with no battery
        this.flashlightOn = false;
      }

      // Check if battery is depleted and turn off
      if (this.flashlightBattery.isDepleted()) {
        this.flashlightOn = false;
      }

      if (this.hud) {
        this.hud.showNotification(`Flashlight [${this.flashlightOn ? 'ON' : 'OFF'}]`);
      }
    };

    this.controller.onLockChange = (isLocked) => {
      if (this.hud) {
        this.hud.setPaused(!isLocked);
      }
    };
  }

  spawn(x, z, yaw = Math.PI) {
    this.physics.teleport(x, z);
    const eyePos = this.physics.getEyePosition();
    this.camera.position.copy(eyePos);

    // Set rotation
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(0, yaw, 0);
  }

  update(dt) {
    if (this.controller.isPaused) {
      return;
    }

    // 1. Update Controller (e.g. mobile touch camera rotation)
    this.controller.update(dt);

    const inputDir = this.controller.getInputDirection();
    let isSprinting = this.controller.isSprinting();
    const cameraYaw = this.controller.getCameraYaw();

    // Flashlight battery drain - Phase 6
    if (this.flashlightBattery && this.flashlightOn) {
      this.flashlightBattery.drain(dt);
    }

    // 2. Update Stamina System and check if can sprint
    const isMoving = inputDir.lengthSq() > 0.001;
    if (isSprinting && !this.stamina.canSprint()) {
      isSprinting = false; // Force stop sprinting if exhausted
    }
    this.stamina.update(dt, isSprinting && isMoving);

    // 3. Update Physics (movement, collision, gravity)
    this.physics.update(dt, inputDir, isSprinting, cameraYaw);

    // 4. Sync Camera Position to Physics Eye Level
    const eyePos = this.physics.getEyePosition();
    this.camera.position.x = eyePos.x;
    this.camera.position.y = eyePos.y;
    this.camera.position.z = eyePos.z;

    // 5. Update First-Person View Model bobbing and sway
    if (this.viewModel) {
      this.viewModel.update(dt, isMoving, isSprinting);
    }

    // 6. Update Spirit Pulse Device
    if (this.spiritPulse && this.ghostManager) {
      const ghosts = this.ghostManager.ghosts || [];
      this.spiritPulse.detectGhosts(this.physics.position, ghosts);
      this.spiritPulse.update(dt);
    }

    // 7. Update Interaction Raycaster
    if (this.interactionManager) {
      this.interactionManager.update(dt, this.controller.isPaused);
    }

    // 8. Update HUD Room and Debug Info
    if (this.hud) {
      const room = this.floorPlan.getCurrentRoom(this.physics.position);
      this.hud.updateRoom(room);

      // Update survival stats on HUD
      if (this.hud.updateSurvivalStats) {
        this.hud.updateSurvivalStats({
          health: this.health.getHealth(),
          healthPercent: this.health.getHealthPercent(),
          stamina: this.stamina.getStamina(),
          staminaPercent: this.stamina.getStaminaPercent(),
          battery: this.flashlightBattery.getBattery(),
          batteryPercent: this.flashlightBattery.getBatteryPercent(),
          pulseCharge: this.spiritPulse.getCharge(),
          pulseChargePercent: this.spiritPulse.getChargePercent(),
          medikitCount: this.inventory.getCount('medikit'),
          batteryCount: this.inventory.getCount('battery'),
        });
      }

      if (this.hud.isDebugActive()) {
        const targetName = this.interactionManager ? this.interactionManager.getCurrentTarget() : null;
        const ghostInfo = this.ghostManager ? this.ghostManager.getDebugInfo() : null;
        this.hud.updateDebug({
          pos: this.physics.position,
          grounded: this.physics.isGrounded,
          room,
          target: targetName,
          colliding: !this.physics.isGrounded ? 'Airborne' : 'Grounded',
          ghostInfo,
        });
      }
    }
  }
}
