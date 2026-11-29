import * as THREE from 'three';

export class VirtualJoystick {
  constructor(container, settings) {
    this.container = container;
    this.settings = settings;

    // Output vector: x is strafe (-1 left to +1 right), z is forward (+1 forward to -1 backward)
    this.direction = new THREE.Vector3(0, 0, 0);

    // Active touch tracking
    this.activePointerId = null;
    this.center = { x: 0, y: 0 };
    this.current = { x: 0, y: 0 };
    this.maxRadius = (this.settings.get('joystickSize') || 130) / 2;
    this.deadZone = 0.12; // 12% deadzone
    this.isActive = false;

    this.createElement();
    this.initEvents();

    // Listen to settings changes for dynamic resizing
    this.settings.onChange(() => {
      this.maxRadius = (this.settings.get('joystickSize') || 130) / 2;
      this.updateSize();
    });
  }

  createElement() {
    // Touch detection zone (covers lower-left region of screen)
    this.touchZone = document.createElement('div');
    this.touchZone.className = 'touch-joystick-zone';
    this.container.appendChild(this.touchZone);

    // Visual base circle
    this.baseElement = document.createElement('div');
    this.baseElement.className = 'joystick-base';

    // Movable thumb knob
    this.thumbElement = document.createElement('div');
    this.thumbElement.className = 'joystick-thumb';
    this.baseElement.appendChild(this.thumbElement);

    this.touchZone.appendChild(this.baseElement);
    this.updateSize();
  }

  updateSize() {
    const d = this.maxRadius * 2;
    this.baseElement.style.width = `${d}px`;
    this.baseElement.style.height = `${d}px`;
    const thumbD = Math.round(d * 0.42);
    this.thumbElement.style.width = `${thumbD}px`;
    this.thumbElement.style.height = `${thumbD}px`;
  }

  initEvents() {
    const zone = this.touchZone;

    zone.addEventListener('pointerdown', (e) => {
      if (this.activePointerId !== null) return; // Already tracking a finger
      e.preventDefault();
      e.stopPropagation();

      this.activePointerId = e.pointerId;
      try {
        zone.setPointerCapture(e.pointerId);
      } catch {
        // Fallback if not supported
      }

      this.isActive = true;
      const rect = this.baseElement.getBoundingClientRect();
      this.center.x = rect.left + rect.width / 2;
      this.center.y = rect.top + rect.height / 2;

      this.handlePointerMove(e.clientX, e.clientY);
      this.baseElement.classList.add('active');
    });

    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.activePointerId) return;
      e.preventDefault();
      e.stopPropagation();

      this.handlePointerMove(e.clientX, e.clientY);
    });

    const onPointerEnd = (e) => {
      if (e.pointerId !== this.activePointerId) return;
      e.preventDefault();
      e.stopPropagation();

      try {
        zone.releasePointerCapture(e.pointerId);
      } catch {
        // Fallback
      }

      this.reset();
    };

    zone.addEventListener('pointerup', onPointerEnd);
    zone.addEventListener('pointercancel', onPointerEnd);

    // Window blur/visibility safety to prevent stuck movement
    window.addEventListener('blur', () => this.reset());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.reset();
    });
  }

  handlePointerMove(clientX, clientY) {
    let dx = clientX - this.center.x;
    let dy = clientY - this.center.y;

    const dist = Math.hypot(dx, dy);
    const maxR = this.maxRadius;

    // Clamp thumb displacement to maxRadius
    if (dist > maxR && dist > 0) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    // Move visual thumb
    this.thumbElement.style.transform = `translate(${dx}px, ${dy}px)`;

    // Calculate normalized output direction
    const rawMagnitude = dist / maxR;
    const sens = this.settings.get('joystickSensitivity') || 1.0;

    if (rawMagnitude < this.deadZone) {
      this.direction.set(0, 0, 0);
    } else {
      // Remap from deadzone to 1.0
      const scaledMag = Math.min(((rawMagnitude - this.deadZone) / (1.0 - this.deadZone)) * sens, 1.0);
      const normX = (dx / dist) * scaledMag;
      const normY = (dy / dist) * scaledMag;

      // In Three.js first-person:
      // X is strafe (right is +1, left is -1)
      // Z is forward (+1 is forward, -1 is backward; notice dy < 0 is forward)
      this.direction.x = normX;
      this.direction.z = -normY;
    }
  }

  reset() {
    this.activePointerId = null;
    this.isActive = false;
    this.direction.set(0, 0, 0);
    this.thumbElement.style.transform = 'translate(0px, 0px)';
    this.baseElement.classList.remove('active');
  }

  getDirection() {
    return this.direction;
  }

  setVisible(visible) {
    this.touchZone.style.display = visible ? 'block' : 'none';
    if (!visible) {
      this.reset();
    }
  }
}
