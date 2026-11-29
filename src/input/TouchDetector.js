export class TouchDetector {
  constructor() {
    this.isTouchDevice = this.detectTouchDevice();
    this.touchEnabled = this.isTouchDevice;
    this.listeners = [];

    // Auto-detect on first touch event
    this.firstTouchHandler = () => {
      if (!this.touchEnabled) {
        this.touchEnabled = true;
        this.notify();
      }
      window.removeEventListener('touchstart', this.firstTouchHandler);
    };
    window.addEventListener('touchstart', this.firstTouchHandler, { passive: true });
  }

  detectTouchDevice() {
    return (
      'ontouchstart' in window ||
      (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
      (navigator.msMaxTouchPoints && navigator.msMaxTouchPoints > 0) ||
      window.matchMedia('(pointer: coarse)').matches
    );
  }

  isTouch() {
    return this.touchEnabled;
  }

  setTouchEnabled(enabled) {
    if (this.touchEnabled !== enabled) {
      this.touchEnabled = enabled;
      this.notify();
    }
  }

  onChange(callback) {
    this.listeners.push(callback);
  }

  notify() {
    for (const cb of this.listeners) {
      cb(this.touchEnabled);
    }
  }
}
