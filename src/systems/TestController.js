import * as THREE from 'three';

export class TestController {
  constructor(camera, domElement, collisionSystem, floorPlan, game = null) {
    this.camera = camera;
    this.domElement = domElement;
    this.collisions = collisionSystem;
    this.floorPlan = floorPlan;
    this.game = game;

    // Movement state
    this.keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      sprint: false,
    };

    // Rotation state
    this.pitch = 0;
    this.yaw = 0;
    this.isLocked = false;
    this.playerHeight = 1.7;
    this.playerRadius = 0.35;
    this.moveSpeed = 3.2;

    // Set starting position in Living Room
    this.camera.position.set(4.25, this.playerHeight, 3.0);
    this.yaw = Math.PI; // Face towards apartment interior
    this.camera.rotation.order = 'YXZ';
    this.updateCameraRotation();

    this.initHUD();
    this.initEvents();
  }

  initHUD() {
    this.hud = document.createElement('div');
    this.hud.id = 'inspection-hud';
    this.hud.innerHTML = `
      <div class="hud-room" id="hud-room">Location: Living Room</div>
      <div class="hud-flashlight" id="hud-flashlight">Flashlight: [ON] (Press F to toggle)</div>
      <div class="hud-controls">WASD: Walk | Shift: Run | Mouse: Look | F: Flashlight | 1-8: Jump to Room</div>
    `;
    document.body.appendChild(this.hud);
    this.roomLabel = document.getElementById('hud-room');
    this.flashlightLabel = document.getElementById('hud-flashlight');

    // Subtle center crosshair
    this.crosshair = document.createElement('div');
    this.crosshair.id = 'crosshair';
    document.body.appendChild(this.crosshair);
  }

  showHUD(visible = true) {
    if (this.hud) {
      this.hud.style.display = visible ? 'block' : 'none';
    }
    if (this.crosshair) {
      this.crosshair.style.display = visible ? 'block' : 'none';
    }
  }

  initEvents() {
    // Pointer lock on canvas click
    this.domElement.addEventListener('click', () => {
      if (!this.isLocked) {
        this.domElement.requestPointerLock();
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.isLocked = document.pointerLockElement === this.domElement;
    });

    // Mouse look
    document.addEventListener('mousemove', (e) => {
      if (!this.isLocked) return;

      const sensitivity = 0.0022;
      this.yaw -= e.movementX * sensitivity;
      this.pitch -= e.movementY * sensitivity;

      // Clamp pitch to avoid neck flip
      const maxPitch = Math.PI / 2 - 0.05;
      this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));

      this.updateCameraRotation();
    });

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          this.keys.forward = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.keys.backward = true;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.keys.left = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.keys.right = true;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          this.keys.sprint = true;
          break;

        // Flashlight toggle
        case 'KeyF':
          if (this.game) {
            const on = this.game.toggleFlashlight();
            if (this.flashlightLabel) {
              this.flashlightLabel.textContent = `Flashlight: [${on ? 'ON' : 'OFF'}] (Press F to toggle)`;
              this.flashlightLabel.style.color = on ? '#ffd977' : '#777777';
            }
          }
          break;

        // Quick inspection jumps (1-8)
        case 'Digit1':
          this.teleport(4.25, 3.5, 0); // Living Room
          break;
        case 'Digit2':
          this.teleport(-1.5, 0.0, 0); // Main Hallway
          break;
        case 'Digit3':
          this.teleport(-2.0, -10.0, 0); // Master Bedroom
          break;
        case 'Digit4':
          this.teleport(-5.0, 3.5, 0); // Second Bedroom
          break;
        case 'Digit5':
          this.teleport(3.5, -3.5, 0); // Kitchen
          break;
        case 'Digit6':
          this.teleport(-5.0, -1.5, 0); // Bathroom
          break;
        case 'Digit7':
          this.teleport(-2.2, -5.2, Math.PI / 2); // Storage Room Door
          break;
        case 'Digit8':
          this.teleport(4.5, 9.5, 0); // Balcony
          break;
      }
    });

    window.addEventListener('keyup', (e) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          this.keys.forward = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.keys.backward = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.keys.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.keys.right = false;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          this.keys.sprint = false;
          break;
      }
    });
  }

  teleport(x, z, yaw = 0) {
    this.camera.position.set(x, this.playerHeight, z);
    this.yaw = yaw;
    this.pitch = 0;
    this.updateCameraRotation();
  }

  updateCameraRotation() {
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  update(dt) {
    // Movement calculation
    const moveX = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    const moveZ = (this.keys.forward ? 1 : 0) - (this.keys.backward ? 1 : 0);

    if (moveX !== 0 || moveZ !== 0) {
      const speed = (this.keys.sprint ? this.moveSpeed * 1.8 : this.moveSpeed) * dt;

      // Transform direction by player yaw
      const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

      const dir = new THREE.Vector3();
      dir.addScaledVector(forward, moveZ);
      dir.addScaledVector(right, moveX);
      dir.normalize();

      const currentPos = this.camera.position.clone();
      const intendedPos = currentPos.clone().addScaledVector(dir, speed);

      // Slide collision response
      const resolvedPos = this.collisions.resolveMovement(
        currentPos,
        intendedPos,
        this.playerRadius
      );
      this.camera.position.x = resolvedPos.x;
      this.camera.position.z = resolvedPos.z;
    }

    // Always enforce head height
    this.camera.position.y = this.playerHeight;

    // Update Room label in HUD
    if (this.roomLabel && this.floorPlan) {
      const room = this.floorPlan.getCurrentRoom(this.camera.position);
      this.roomLabel.textContent = `Location: ${room}`;
    }
  }
}
