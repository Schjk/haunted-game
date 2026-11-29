import * as THREE from 'three';

export class Lighting {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'Apartment_Lighting';
    this.scene.add(this.group);

    // Track room light groups for interactive light switches
    this.roomLights = {};
    this.roomStates = {};
    this.flickerLights = [];

    this.buildLights();
  }

  buildLights() {
    // 1. GLOBAL AMBIENT & HEMISPHERIC ILLUMINATION
    // Carefully calibrated: eliminates pitch-black pitch without destroying horror mood
    const hemi = new THREE.HemisphereLight(0x283244, 0x181512, 0.3);
    this.group.add(hemi);

    const ambient = new THREE.AmbientLight(0x1e2430, 0.22);
    this.group.add(ambient);

    // 2. EXTERIOR MOONLIGHT
    // Cool eerie blue moonlight filtering through balcony and windows
    const moon = new THREE.DirectionalLight(0x40608a, 0.75);
    moon.position.set(12, 14, 18);
    moon.target.position.set(4, 1, 5);
    moon.castShadow = true;
    moon.shadow.mapSize.set(1024, 1024);
    moon.shadow.bias = -0.0005;
    moon.shadow.camera.near = 0.5;
    moon.shadow.camera.far = 40;
    moon.shadow.camera.left = -15;
    moon.shadow.camera.right = 15;
    moon.shadow.camera.top = 15;
    moon.shadow.camera.bottom = -15;
    this.group.add(moon);
    this.group.add(moon.target);

    // 3. LIVING ROOM: Weak warm ceiling fixture + TV screen glow
    const livingLights = [];
    const lrCeiling = new THREE.PointLight(0xe5be85, 0.85, 13.0, 1.35);
    lrCeiling.position.set(4.25, 2.2, 4.0);
    this.group.add(lrCeiling);
    livingLights.push(lrCeiling);

    // Subtle TV glow
    const tvLight = new THREE.PointLight(0x356895, 0.35, 5.0, 1.6);
    tvLight.position.set(4.25, 0.95, 0.7);
    this.group.add(tvLight);
    this.tvLight = tvLight;

    this.registerRoom('livingRoom', livingLights, true);

    // 4. KITCHEN: Weak overhead fluorescent ceiling light with subtle horror flicker
    const kitchenLights = [];
    const kitchenLight = new THREE.PointLight(0xb8d0bc, 0.75, 12.0, 1.35);
    kitchenLight.position.set(4.2, 2.7, -3.5);
    this.group.add(kitchenLight);
    kitchenLights.push(kitchenLight);
    this.kitchenLight = kitchenLight;

    this.flickerLights.push({
      light: kitchenLight,
      baseIntensity: 0.75,
    });
    this.registerRoom('kitchen', kitchenLights, true);

    // 5. MAIN HALLWAY: Dim vintage corridor bulbs
    const hallwayLights = [];
    const h1 = new THREE.PointLight(0xd49658, 0.6, 8.0, 1.4);
    h1.position.set(-1.5, 2.5, -4.5);
    const h2 = new THREE.PointLight(0xd49658, 0.6, 8.0, 1.4);
    h2.position.set(-1.5, 2.5, 0.0);
    const h3 = new THREE.PointLight(0xd49658, 0.6, 8.0, 1.4);
    h3.position.set(-1.5, 2.5, 4.5);
    this.group.add(h1, h2, h3);
    hallwayLights.push(h1, h2, h3);
    this.registerRoom('hallway', hallwayLights, true);

    // 6. MASTER BEDROOM: Dim warm ceiling light & bedside lamp
    const masterLights = [];
    const mCeiling = new THREE.PointLight(0xd29d66, 0.65, 11.0, 1.4);
    mCeiling.position.set(-2.0, 2.5, -10.5);
    const mLamp = new THREE.PointLight(0xc48045, 0.5, 6.0, 1.4);
    mLamp.position.set(-0.6, 1.1, -13.0);
    this.group.add(mCeiling, mLamp);
    masterLights.push(mCeiling, mLamp);
    this.registerRoom('masterBedroom', masterLights, true);

    // 7. SECOND BEDROOM: Low-intensity slightly colder lighting
    const bed2Lights = [];
    const b2Ceiling = new THREE.PointLight(0xb8c5ce, 0.6, 10.0, 1.4);
    b2Ceiling.position.set(-5.0, 2.5, 3.5);
    const b2Desk = new THREE.PointLight(0xbca065, 0.45, 5.0, 1.4);
    b2Desk.position.set(-5.6, 1.1, 1.3);
    this.group.add(b2Ceiling, b2Desk);
    bed2Lights.push(b2Ceiling, b2Desk);
    this.registerRoom('secondBedroom', bed2Lights, true);

    // 8. BATHROOM: Cool, dim, sterile greenish-blue light
    const bathLights = [];
    const bathLight = new THREE.PointLight(0x78a5bd, 0.7, 9.0, 1.35);
    bathLight.position.set(-5.2, 2.5, -1.2);
    this.group.add(bathLight);
    bathLights.push(bathLight);
    this.registerRoom('bathroom', bathLights, true);

    // 9. STORAGE ROOM: Very limited eerie dim bulb
    const storageLights = [];
    const storageLight = new THREE.PointLight(0x9a3d2e, 0.55, 7.5, 1.45);
    storageLight.position.set(-5.2, 2.2, -5.0);
    this.group.add(storageLight);
    storageLights.push(storageLight);
    this.storageLight = storageLight;
    this.registerRoom('storageRoom', storageLights, true);

    // 10. BALCONY: Dark exterior night lighting
    const balconyLight = new THREE.PointLight(0x355075, 0.6, 9.0, 1.25);
    balconyLight.position.set(4.5, 2.0, 9.8);
    this.group.add(balconyLight);
    this.balconyLight = balconyLight;
  }

  registerRoom(name, lights, defaultState = true) {
    this.roomLights[name] = lights;
    this.roomStates[name] = defaultState;
  }

  // Toggle room light on/off from interactive light switch
  toggleRoomLight(name) {
    if (!this.roomLights[name]) return false;
    const newState = !this.roomStates[name];
    this.setRoomLight(name, newState);
    return newState;
  }

  setRoomLight(name, on) {
    if (!this.roomLights[name]) return;
    this.roomStates[name] = on;
    const lights = this.roomLights[name];
    for (const light of lights) {
      light.visible = on;
    }
  }

  isRoomLightOn(name) {
    return !!this.roomStates[name];
  }

  // Animation update for subtle flickering lights and horror ambiance
  update(time) {
    // Fluorescent flicker in Kitchen (if on)
    if (this.kitchenLight && this.roomStates['kitchen']) {
      const noise = Math.sin(time * 14) * Math.cos(time * 22);
      if (Math.random() < 0.02) {
        this.kitchenLight.intensity = 0.2;
      } else {
        this.kitchenLight.intensity = 0.75 + noise * 0.08;
      }
    }

    // TV screen static fluctuation (if on)
    if (this.tvLight && this.tvLight.visible) {
      this.tvLight.intensity = 0.35 + Math.sin(time * 6.0) * 0.08 + (Math.random() - 0.5) * 0.04;
    }

    // Storage room creepy faint pulse
    if (this.storageLight && this.roomStates['storageRoom']) {
      this.storageLight.intensity = 0.55 + Math.sin(time * 2.0) * 0.06;
    }
  }
}
