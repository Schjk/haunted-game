import * as THREE from 'three';
import { TouchDetector } from './TouchDetector.js';
import { MobileSettings } from './MobileSettings.js';
import { VirtualJoystick } from './VirtualJoystick.js';
import { TouchCamera } from './TouchCamera.js';
import { MobileActionButtons } from './MobileActionButtons.js';

export class InputManager {
  constructor(domElement = document.body) {
    this.domElement = domElement;

    // 1. Settings & Device Detection
    this.detector = new TouchDetector();
    this.settings = new MobileSettings();

    // 2. State
    this.isTouchActive = this.detector.isTouch();
    this.pitch = 0;
    this.yaw = Math.PI; // Face apartment interior initially

    // 3. Desktop Keyboard State
    this.keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      sprint: false,
    };

    // 4. Action Callbacks
    this.onJump = null;
    this.onInteract = null;
    this.onToggleFlashlight = null;
    this.onPause = null;
    this.onToggleDebug = null;

    // 5. Build Touch UI Container
    this.createTouchContainer();

    // 6. Initialize Mobile Touch Components
    this.joystick = new VirtualJoystick(this.touchContainer, this.settings);
    this.touchCamera = new TouchCamera(this.touchContainer, this.settings);
    this.actionButtons = new MobileActionButtons(this.touchContainer, this.settings);

    // 7. Wire Mobile Action Callbacks
    this.actionButtons.onJump = () => {
      if (this.onJump) this.onJump();
    };
    this.actionButtons.onInteract = () => {
      if (this.onInteract) this.onInteract();
    };
    this.actionButtons.onToggleFlashlight = () => {
      if (this.onToggleFlashlight) this.onToggleFlashlight();
    };
    this.actionButtons.onPause = () => {
      if (this.onPause) this.onPause();
    };

    // 8. Desktop Keyboard Listeners
    this.initKeyboardListeners();

    // 9. Orientation & Responsive Layout
    this.initOrientationHandler();

    // 10. Sync Initial Visibility
    this.updateVisibility();
    this.detector.onChange((isTouch) => {
      this.isTouchActive = isTouch;
      this.updateVisibility();
    });
  }

  createTouchContainer() {
    this.touchContainer = document.createElement('div');
    this.touchContainer.id = 'touch-controls-root';
    this.touchContainer.className = 'touch-controls-root';
    this.domElement.appendChild(this.touchContainer);

    // Orientation helper overlay for Portrait mode
    this.orientationNotice = document.createElement('div');
    this.orientationNotice.id = 'orientation-notice';
    this.orientationNotice.className = 'orientation-notice hidden';
    this.orientationNotice.innerHTML = `
      <div class="orientation-content">
        <div class="orientation-icon">⟳</div>
        <p>Landscape Mode Recommended</p>
        <span class="subtext">Rotate your device for the best horror experience</span>
      </div>
    `;
    this.domElement.appendChild(this.orientationNotice);
  }

  initOrientationHandler() {
    const checkOrientation = () => {
      const isPortrait = window.innerHeight > window.innerWidth && this.isTouchActive;
      if (isPortrait) {
        this.orientationNotice.classList.remove('hidden');
      } else {
        this.orientationNotice.classList.add('hidden');
      }
    };

    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    setTimeout(checkOrientation, 300);
  }

  initKeyboardListeners() {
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
        case 'Space':
          if (this.onJump) this.onJump();
          break;
        case 'KeyE':
          if (this.onInteract) this.onInteract();
          break;
        case 'KeyF':
          if (this.onToggleFlashlight) this.onToggleFlashlight();
          break;
        case 'F3':
          e.preventDefault();
          if (this.onToggleDebug) this.onToggleDebug();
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

  // Returns combined normalized movement direction Vector3(x, 0, z)
  getMovementDirection() {
    // 1. Mobile Virtual Joystick priority if active
    const joyDir = this.joystick.getDirection();
    if (joyDir.lengthSq() > 0.001) {
      return joyDir.clone();
    }

    // 2. Desktop Keyboard direction
    const dir = new THREE.Vector3(0, 0, 0);
    if (this.keys.forward) dir.z += 1;
    if (this.keys.backward) dir.z -= 1;
    if (this.keys.left) dir.x -= 1;
    if (this.keys.right) dir.x += 1;

    if (dir.lengthSq() > 0.001) {
      dir.normalize();
    }
    return dir;
  }

  isSprinting() {
    // Desktop shift OR mobile sprint toggle button
    return this.keys.sprint || this.actionButtons.isSprinting();
  }

  // Update camera rotation based on touch drag
  updateTouchCameraRotation(camera) {
    if (!this.isTouchActive) return;

    const delta = this.touchCamera.consumeDelta();
    if (delta.yaw !== 0 || delta.pitch !== 0) {
      // Read current euler
      const euler = new THREE.Euler(0, 0, 0, 'YXZ');
      euler.setFromQuaternion(camera.quaternion);

      this.yaw = euler.y + delta.yaw;
      this.pitch = euler.x + delta.pitch;

      // Clamp vertical pitch to prevent neck roll
      const maxPitch = Math.PI / 2 - 0.06;
      this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));

      euler.y = this.yaw;
      euler.x = this.pitch;
      euler.z = 0;
      camera.quaternion.setFromEuler(euler);
    }
  }

  updateVisibility(isPlaying = true) {
    const showTouch = this.isTouchActive && isPlaying;
    this.touchContainer.style.display = showTouch ? 'block' : 'none';
    this.joystick.setVisible(showTouch);
    this.touchCamera.setVisible(showTouch);
    this.actionButtons.setVisible(showTouch);
  }

  setPaused(paused) {
    if (paused) {
      this.joystick.reset();
      this.touchCamera.reset();
      this.touchContainer.style.pointerEvents = 'none';
    } else {
      this.touchContainer.style.pointerEvents = 'auto';
    }
  }

  isTouchDevice() {
    return this.isTouchActive;
  }
}
