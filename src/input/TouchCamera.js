import * as THREE from 'three';

export class TouchCamera {
  constructor(container, settings) {
    this.container = container;
    this.settings = settings;

    this.activePointerId = null;
    this.lastX = 0;
    this.lastY = 0;

    // Accumulated rotational delta (in radians)
    this.deltaYaw = 0;
    this.deltaPitch = 0;

    this.createElement();
    this.initEvents();
  }

  createElement() {
    this.touchZone = document.createElement('div');
    this.touchZone.className = 'touch-camera-zone';
    this.container.appendChild(this.touchZone);
  }

  initEvents() {
    const zone = this.touchZone;

    zone.addEventListener('pointerdown', (e) => {
      if (this.activePointerId !== null) return;
      e.preventDefault();
      e.stopPropagation();

      this.activePointerId = e.pointerId;
      this.lastX = e.clientX;
      this.lastY = e.clientY;

      try {
        zone.setPointerCapture(e.pointerId);
      } catch {
        // Fallback
      }
    });

    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.activePointerId) return;
      e.preventDefault();
      e.stopPropagation();

      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;

      const sens = (this.settings.get('cameraSensitivity') || 1.0) * 0.0035;
      const invertY = this.settings.get('invertY') ? -1 : 1;

      // Turning left/right modifies yaw, looking up/down modifies pitch
      this.deltaYaw -= dx * sens;
      this.deltaPitch -= dy * sens * invertY;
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

    window.addEventListener('blur', () => this.reset());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.reset();
    });
  }

  reset() {
    this.activePointerId = null;
  }

  // Returns and clears the accumulated rotation deltas
  consumeDelta() {
    const dYaw = this.deltaYaw;
    const dPitch = this.deltaPitch;
    this.deltaYaw = 0;
    this.deltaPitch = 0;
    return { yaw: dYaw, pitch: dPitch };
  }

  setVisible(visible) {
    this.touchZone.style.display = visible ? 'block' : 'none';
    if (!visible) {
      this.reset();
    }
  }
}
