const STORAGE_KEY = 'haunted_apartment_mobile_settings_v1';

export class MobileSettings {
  constructor() {
    this.defaults = {
      cameraSensitivity: 1.0,
      joystickSensitivity: 1.0,
      joystickSize: 130, // px diameter
      buttonSize: 58, // px diameter
      buttonOpacity: 0.75,
      invertY: false,
      touchControlsEnabled: true,
      touchLayoutPreset: 'default', // 'default' | 'compact'
    };

    this.settings = this.load();
    this.listeners = [];
  }

  load() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        return Object.assign({}, this.defaults, JSON.parse(data));
      }
    } catch {
      // Ignore storage errors (private mode)
    }
    return Object.assign({}, this.defaults);
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore storage errors
    }
    this.notify();
  }

  get(key) {
    return this.settings[key] !== undefined ? this.settings[key] : this.defaults[key];
  }

  set(key, value) {
    this.settings[key] = value;
    this.save();
  }

  reset() {
    this.settings = Object.assign({}, this.defaults);
    this.save();
  }

  onChange(cb) {
    this.listeners.push(cb);
  }

  notify() {
    for (const cb of this.listeners) {
      cb(this.settings);
    }
  }
}
