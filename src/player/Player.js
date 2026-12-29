import * as THREE from 'three';
import { getSupportHeight, getRoomAt } from '../world/ManorConfig.js';

export class Player {
  constructor(camera, canvas, colliders, assets, audio) {
    this.camera = camera;
    this.canvas = canvas;
    this.colliders = colliders;
    this.assets = assets;
    this.audio = audio;

    this.pos = new THREE.Vector3(0, 0, 27.5);
    this.velX = 0;
    this.velZ = 0;
    this.velY = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.roll = 0;
    this.targetYaw = null;
    this.grounded = true;
    this.wasGrounded = true;
    this.landDip = 0;
    this.shake = 0;

    this.radius = 0.42;
    this.standEye = 1.66;
    this.crouchEye = 1.05;
    this.eyeHeight = this.standEye;

    this.keys = new Set();
    this.sensitivity = 1.0;
    this.locked = false;
    this.dragging = false;
    this.lastMouse = { x: 0, y: 0 };

    // Mobile joystick vector
    this.touchMove = { x: 0, y: 0 };
    this.touchSprint = false;

    this.sprinting = false;
    this.crouching = false;
    this.stamina = 100;
    this.battery = 100;
    this.flashlightOn = true;
    this.invuln = 0;

    this.bobTime = 0;
    this.stepTimer = 0.2;
    this.flickerClock = 0;
    this.noiseTimer = 0.5;
    this.swayX = 0;
    this.swayY = 0;

    // Handheld vintage flashlight rig
    this.viewRig = new THREE.Group();
    this.camera.add(this.viewRig);

    this.spot = new THREE.SpotLight(0xffe4b8, 13.0, 28.0, Math.PI / 4.6, 0.55, 1.3);
    this.spot.position.set(0.18, -0.14, -0.15);
    this.spotTarget = new THREE.Object3D();
    this.spotTarget.position.set(0, -0.2, -10);
    this.camera.add(this.spotTarget);
    this.spot.target = this.spotTarget;
    this.viewRig.add(this.spot);

    this.fill = new THREE.PointLight(0xffeed6, 0.42, 4.5, 1.5);
    this.fill.position.set(0, 0.08, -0.45);
    this.viewRig.add(this.fill);

    this.callbacks = {};
    this.bindEvents();
  }

  async loadFlashlightModel() {
    const model = await this.assets.spawn('/models/props/vintage_flashlight/vintage_flashlight.gltf', {
      size: 0.20, axis: 'max', pos: [0.24, -0.22, -0.38], rotY: Math.PI, castShadow: false, receiveShadow: false,
    });
    if (model) {
      model.rotation.x = 0.06;
      model.traverse((o) => {
        if (o.isMesh && o.material) {
          o.material = o.material.clone();
          if (o.material.color) o.material.color.multiplyScalar(0.55);
          o.material.roughness = Math.max(o.material.roughness ?? 0.5, 0.55);
        }
      });
      this.viewRig.add(model);
    }
  }

  setViewVisible(visible) {
    this.viewRig.visible = visible;
    if (this.spot) this.spot.visible = visible && this.flashlightOn;
    if (this.fill) this.fill.visible = visible && this.flashlightOn;
  }

  safeZone() {
    return this.pos.z > 24.5;
  }

  lookToward(tx, tz) {
    this.targetYaw = Math.atan2(this.pos.x - tx, this.pos.z - tz);
  }

  addShake(amount) {
    this.shake = Math.min(1.0, this.shake + amount);
  }

  spawn(x, y, z, yaw = 0) {
    this.pos.set(x, y, z);
    this.velX = 0;
    this.velZ = 0;
    this.velY = 0;
    this.yaw = yaw;
    this.pitch = 0;
    this.roll = 0;
    this.targetYaw = null;
    this.grounded = true;
    this.syncCamera(0);
  }

  reset() {
    this.stamina = 100;
    this.battery = 100;
    this.flashlightOn = true;
    this.crouching = false;
    this.sprinting = false;
    this.invuln = 0;
    this.stepTimer = 0.2;
    this.shake = 0;
    this.spawn(0, 0, 27.5, 0);
  }

  requestLock() {
    if (document.pointerLockElement === this.canvas) return;
    try {
      const p = this.canvas.requestPointerLock?.();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {
      // Automatic drag-to-look fallback stays active silently
    }
  }

  bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      this.keys.add(e.code);
      if (e.repeat) return;

      if (e.code === 'KeyE') this.callbacks.onInteract?.();
      else if (e.code === 'KeyF') this.toggleFlashlight();
      else if (e.code === 'KeyC') this.crouching = !this.crouching;
      else if (e.code === 'KeyH') this.callbacks.onMedikit?.();
      else if (e.code === 'KeyB') this.callbacks.onBattery?.();
      else if (e.code === 'KeyJ') this.callbacks.onToggleJournal?.();
      else if (e.code === 'F3') { e.preventDefault(); this.callbacks.onToggleDebug?.(); }
      else if (e.code === 'Escape') this.callbacks.onPauseToggle?.();
      else if (e.code === 'Space' && this.grounded && this.callbacks.isPlaying?.()) {
        this.velY = 5.4;
        this.grounded = false;
      }
    });

    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.dragging = false; });

    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.callbacks.isPlaying?.()) return;
      if (this.locked) {
        this.applyLookDelta(e.movementX, e.movementY);
      } else if (this.dragging) {
        const dx = e.clientX - this.lastMouse.x;
        const dy = e.clientY - this.lastMouse.y;
        this.lastMouse = { x: e.clientX, y: e.clientY };
        this.applyLookDelta(dx, dy);
      }
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.callbacks.isPlaying?.()) return;
      this.audio?.unlock();
      this.dragging = true;
      this.lastMouse = { x: e.clientX, y: e.clientY };
      if (!this.locked) this.requestLock();
    });

    window.addEventListener('mouseup', () => { this.dragging = false; });

    // Mobile touch look (right half of screen)
    let lookTouchId = null;
    let lastTouch = { x: 0, y: 0 };
    this.canvas.addEventListener('touchstart', (e) => {
      if (!this.callbacks.isPlaying?.()) return;
      this.audio?.unlock();
      for (const t of e.changedTouches) {
        if (t.clientX > window.innerWidth * 0.42 && lookTouchId === null) {
          lookTouchId = t.identifier;
          lastTouch = { x: t.clientX, y: t.clientY };
        }
      }
    }, { passive: true });

    this.canvas.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === lookTouchId) {
          this.applyLookDelta((t.clientX - lastTouch.x) * 1.45, (t.clientY - lastTouch.y) * 1.45);
          lastTouch = { x: t.clientX, y: t.clientY };
        }
      }
    }, { passive: true });

    window.addEventListener('touchend', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === lookTouchId) lookTouchId = null;
      }
    });
  }

  applyLookDelta(dx, dy) {
    this.targetYaw = null;
    const s = 0.0024 * this.sensitivity;
    this.yaw -= dx * s;
    this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch - dy * s));
    this.swayX = Math.max(-0.045, Math.min(0.045, this.swayX - dx * 0.0005));
    this.swayY = Math.max(-0.035, Math.min(0.035, this.swayY + dy * 0.0004));
  }

  toggleFlashlight() {
    if (!this.flashlightOn && this.battery <= 0.1) {
      this.callbacks.onNotify?.('Flashlight battery dead! Press [B] to replace.');
      return;
    }
    this.flashlightOn = !this.flashlightOn;
    this.audio?.playFlashlightClick(this.flashlightOn);
  }

  collidesAt(x, y, z) {
    const playerBox = new THREE.Box3(
      new THREE.Vector3(x - this.radius, y + 0.25, z - this.radius),
      new THREE.Vector3(x + this.radius, y + (this.crouching ? 1.05 : 1.72), z + this.radius)
    );
    for (const c of this.colliders) {
      if (c.isEmpty()) continue;
      if (c.intersectsBox(playerBox)) return true;
    }
    return false;
  }

  syncCamera(bobOffset) {
    const shX = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 0.14 : 0;
    const shY = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 0.14 : 0;
    this.camera.position.set(this.pos.x + shX, this.pos.y + this.eyeHeight + bobOffset + this.landDip + shY, this.pos.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.pitch + shY * 0.35, this.yaw + shX * 0.25, this.roll);
  }

  update(dt, onNoise = null) {
    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - dt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.8);

    // Smooth camera snap-back toward attacker when struck so player sees the ghost!
    if (this.targetYaw !== null) {
      let diff = this.targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 10);
      if (Math.abs(diff) < 0.04) this.targetYaw = null;
    }

    // Arrow key turning
    if (this.keys.has('ArrowLeft')) this.yaw += 1.9 * dt;
    if (this.keys.has('ArrowRight')) this.yaw -= 1.9 * dt;

    let fwd = 0;
    let strafe = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1;
    if (this.keys.has('KeyD')) strafe += 1;
    if (this.keys.has('KeyA')) strafe -= 1;
    fwd -= this.touchMove.y;
    strafe += this.touchMove.x;

    const moving = Math.hypot(fwd, strafe) > 0.05;
    const wantsSprint = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint) && !this.crouching;

    if (moving && wantsSprint && this.stamina > 2) {
      this.sprinting = true;
      this.stamina = Math.max(0, this.stamina - 20 * dt);
    } else {
      this.sprinting = false;
      this.stamina = Math.min(100, this.stamina + (moving ? 10 : 20) * dt);
    }

    // Smooth velocity damping for fluid, non-stiff movement feel
    const speed = this.crouching ? 2.3 : this.sprinting ? 6.2 : 4.05;
    let tvx = 0;
    let tvz = 0;
    if (moving) {
      const n = Math.hypot(fwd, strafe);
      const nf = fwd / Math.max(1, n);
      const ns = strafe / Math.max(1, n);
      const sinY = Math.sin(this.yaw);
      const cosY = Math.cos(this.yaw);
      tvx = (-sinY * nf + cosY * ns) * speed;
      tvz = (-cosY * nf - sinY * ns) * speed;
    }
    const accel = moving ? 12.0 : 14.0;
    this.velX += (tvx - this.velX) * Math.min(1, dt * accel);
    this.velZ += (tvz - this.velZ) * Math.min(1, dt * accel);

    const mx = this.velX * dt;
    const mz = this.velZ * dt;
    if (!this.collidesAt(this.pos.x + mx, this.pos.y, this.pos.z)) this.pos.x += mx;
    else this.velX = 0;
    if (!this.collidesAt(this.pos.x, this.pos.y, this.pos.z + mz)) this.pos.z += mz;
    else this.velZ = 0;

    // Alert nearby monsters when sprinting loudly!
    if (this.sprinting && moving && onNoise) {
      this.noiseTimer -= dt;
      if (this.noiseTimer <= 0) {
        onNoise(this.pos.x, this.pos.y, this.pos.z, 18.5);
        this.noiseTimer = 0.7;
      }
    }

    // Gravity + smooth staircase / 2F floor tracking + landing dip
    const supportY = getSupportHeight(this.pos.x, this.pos.z, this.pos.y);
    this.wasGrounded = this.grounded;
    if (!this.grounded || this.pos.y > supportY + 0.25) {
      this.velY -= 15.5 * dt;
      this.pos.y += this.velY * dt;
      if (this.pos.y <= supportY) {
        this.pos.y = supportY;
        this.velY = 0;
        this.grounded = true;
        if (!this.wasGrounded) this.landDip = -0.14;
      }
    } else {
      this.pos.y += (supportY - this.pos.y) * Math.min(1, dt * 16);
      this.velY = 0;
      this.grounded = true;
    }
    this.landDip += (0 - this.landDip) * Math.min(1, dt * 10);

    // Subtle sprint FOV kick & strafe roll for tactile AAA feel
    const targetFov = this.sprinting && moving ? 79 : this.crouching ? 68 : 72;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 7);
      this.camera.updateProjectionMatrix();
    }
    const targetRoll = -strafe * 0.028;
    this.roll += (targetRoll - this.roll) * Math.min(1, dt * 8);

    // Smooth flashlight inertia lag
    this.swayX += (0 - this.swayX) * Math.min(1, dt * 8);
    this.swayY += (0 - this.swayY) * Math.min(1, dt * 8);
    this.viewRig.position.set(this.swayX, this.swayY + Math.sin(this.bobTime) * 0.008, 0);

    const targetEye = this.crouching ? this.crouchEye : this.standEye;
    this.eyeHeight += (targetEye - this.eyeHeight) * Math.min(1, dt * 10);

    // Camera head bob & surface-aware footsteps
    let bobOffset = 0;
    const room = getRoomAt(this.pos.x, this.pos.y, this.pos.z);
    this.audio?.setZone(room.zone);

    if (moving && this.grounded) {
      this.bobTime += dt * (this.sprinting ? 13 : this.crouching ? 5.5 : 8.8);
      bobOffset = Math.sin(this.bobTime) * (this.sprinting ? 0.058 : 0.03);
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.audio?.playFootstep(this.sprinting ? 'sprint' : this.crouching ? 'crouch' : 'walk', room.surface);
        this.stepTimer = this.sprinting ? 0.30 : this.crouching ? 0.65 : 0.48;
      }
    }

    // Flashlight battery drain & low-battery flicker
    let factor = 1.0;
    if (this.flashlightOn) {
      this.battery = Math.max(0, this.battery - 0.50 * dt);
      if (this.battery <= 0.05) {
        this.flashlightOn = false;
        this.audio?.playFlashlightClick(false);
        this.callbacks.onNotify?.('Flashlight died! Press [B] to replace battery.');
      } else if (this.battery < 18) {
        this.flickerClock += dt;
        factor = Math.sin(this.flickerClock * 24) * Math.cos(this.flickerClock * 11) < -0.35 ? 0.25 : 0.85;
      }
    }
    this.spot.visible = this.flashlightOn;
    this.fill.visible = this.flashlightOn;
    this.spot.intensity = 13.0 * factor;
    this.fill.intensity = 0.42 * factor;

    this.syncCamera(bobOffset);
    return room;
  }
}
