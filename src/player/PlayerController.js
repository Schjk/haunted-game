import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

export class PlayerController {
  constructor(camera, domElement, inputManager = null) {
    this.camera = camera;
    this.domElement = domElement;
    this.inputManager = inputManager;

    this.controls = new PointerLockControls(this.camera, this.domElement);
    this.isLocked = false;
    this.isPaused = false;

    // Action callbacks
    this.onJump = null;
    this.onInteract = null;
    this.onToggleFlashlight = null;
    this.onToggleDebug = null;
    this.onLockChange = null;

    this.initListeners();
  }

  initListeners() {
    // Desktop Pointer Lock events
    this.controls.addEventListener('lock', () => {
      this.isLocked = true;
      this.isPaused = false;
      if (this.inputManager) this.inputManager.setPaused(false);
      if (this.onLockChange) this.onLockChange(true);
    });

    this.controls.addEventListener('unlock', () => {
      // If we are on mobile touch, losing pointerlock shouldn't pause unless explicitly requested
      if (this.inputManager && this.inputManager.isTouchDevice()) {
        return;
      }
      this.isLocked = false;
      this.isPaused = true;
      if (this.inputManager) this.inputManager.setPaused(true);
      if (this.onLockChange) this.onLockChange(false);
    });

    // Wire unified actions from InputManager if available
    if (this.inputManager) {
      this.inputManager.onJump = () => {
        if (this.onJump && !this.isPaused && (this.isLocked || this.inputManager.isTouchDevice())) {
          this.onJump();
        }
      };

      this.inputManager.onInteract = () => {
        if (this.onInteract && !this.isPaused && (this.isLocked || this.inputManager.isTouchDevice())) {
          this.onInteract();
        }
      };

      this.inputManager.onToggleFlashlight = () => {
        if (this.onToggleFlashlight && !this.isPaused && (this.isLocked || this.inputManager.isTouchDevice())) {
          this.onToggleFlashlight();
        }
      };

      this.inputManager.onToggleDebug = () => {
        if (this.onToggleDebug) {
          this.onToggleDebug();
        }
      };

      this.inputManager.onPause = () => {
        this.togglePause();
      };
    }
  }

  lock() {
    if (this.inputManager && this.inputManager.isTouchDevice()) {
      // Mobile touch does not require browser Pointer Lock API
      this.isLocked = true;
      this.isPaused = false;
      this.inputManager.setPaused(false);
      if (this.onLockChange) this.onLockChange(true);
    } else {
      // Desktop: Request Pointer Lock
      try {
        this.controls.lock();
      } catch {
        this.isLocked = true;
        this.isPaused = false;
        if (this.onLockChange) this.onLockChange(true);
      }
    }
  }

  unlock() {
    this.isPaused = true;
    if (this.controls.isLocked) {
      this.controls.unlock();
    }
    this.isLocked = false;
    if (this.inputManager) this.inputManager.setPaused(true);
    if (this.onLockChange) this.onLockChange(false);
  }

  togglePause() {
    if (this.isPaused) {
      this.lock();
    } else {
      this.unlock();
    }
  }

  update(dt) {
    if (this.isPaused) return;

    // Mobile touch camera rotation (drag on right side of screen)
    if (this.inputManager) {
      this.inputManager.updateTouchCameraRotation(this.camera);
    }
  }

  getInputDirection() {
    if (this.isPaused) return new THREE.Vector3(0, 0, 0);

    // On desktop, require locked state; on mobile, allow touch direction
    const isTouch = this.inputManager && this.inputManager.isTouchDevice();
    if (!this.isLocked && !isTouch) {
      return new THREE.Vector3(0, 0, 0);
    }

    if (this.inputManager) {
      return this.inputManager.getMovementDirection();
    }
    return new THREE.Vector3(0, 0, 0);
  }

  isSprinting() {
    if (this.isPaused) return false;
    if (this.inputManager) {
      return this.inputManager.isSprinting();
    }
    return false;
  }

  getCameraYaw() {
    const euler = new THREE.Euler(0, 0, 0, 'YXZ');
    euler.setFromQuaternion(this.camera.quaternion);
    return euler.y;
  }
}
