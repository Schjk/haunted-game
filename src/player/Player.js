import * as THREE from 'three';
import { PlayerController } from './PlayerController.js';
import { PlayerPhysics } from './PlayerPhysics.js';
import { FirstPersonViewModel } from './FirstPersonViewModel.js';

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
    const isSprinting = this.controller.isSprinting();
    const cameraYaw = this.controller.getCameraYaw();

    // 2. Update Physics (movement, collision, gravity)
    this.physics.update(dt, inputDir, isSprinting, cameraYaw);

    // 3. Sync Camera Position to Physics Eye Level
    const eyePos = this.physics.getEyePosition();
    this.camera.position.x = eyePos.x;
    this.camera.position.y = eyePos.y;
    this.camera.position.z = eyePos.z;

    // 4. Update First-Person View Model bobbing and sway
    const isMoving = inputDir.lengthSq() > 0.001;
    if (this.viewModel) {
      this.viewModel.update(dt, isMoving, isSprinting);
    }

    // 5. Update Interaction Raycaster
    if (this.interactionManager) {
      this.interactionManager.update(dt, this.controller.isPaused);
    }

    // 6. Update HUD Room and Debug Info
    if (this.hud) {
      const room = this.floorPlan.getCurrentRoom(this.physics.position);
      this.hud.updateRoom(room);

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
