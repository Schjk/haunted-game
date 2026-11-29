import * as THREE from 'three';

export class FirstPersonViewModel {
  constructor(camera) {
    this.camera = camera;
    this.root = new THREE.Group();
    this.root.name = 'FirstPerson_ViewModel';

    // Position in lower-right foreground, completely clear of central crosshair
    this.basePosition = new THREE.Vector3(0.2, -0.22, -0.48);
    this.baseRotation = new THREE.Euler(0.08, -0.15, 0.03);
    this.root.position.copy(this.basePosition);
    this.root.rotation.copy(this.baseRotation);

    this.animTime = 0;
    this.bobFactor = 0;

    this.buildModel();
    this.camera.add(this.root);
  }

  buildModel() {
    // 1. SPIRIT PULSE DEVICE (Handheld Paranormal Detector)
    const deviceGroup = new THREE.Group();
    deviceGroup.name = 'SpiritPulseDevice';

    // Rugged tactical housing
    const casingMat = new THREE.MeshStandardMaterial({
      color: 0x1f232b,
      roughness: 0.5,
      metalness: 0.6,
    });
    const casing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.05), casingMat);
    deviceGroup.add(casing);

    // Bezel / screen frame
    const bezelMat = new THREE.MeshStandardMaterial({
      color: 0x111317,
      roughness: 0.3,
      metalness: 0.8,
    });
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.055), bezelMat);
    bezel.position.set(0, 0.02, 0);
    deviceGroup.add(bezel);

    // Sensor screen with glowing paranormal wave readout
    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 256;
    screenCanvas.height = 256;
    const ctx = screenCanvas.getContext('2d');
    ctx.fillStyle = '#06141a';
    ctx.fillRect(0, 0, 256, 256);

    // Grid lines
    ctx.strokeStyle = '#0d323f';
    ctx.lineWidth = 1;
    for (let i = 0; i < 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0); ctx.lineTo(i, 256);
      ctx.moveTo(0, i); ctx.lineTo(256, i);
      ctx.stroke();
    }

    // Ghost frequency pulse wave
    ctx.strokeStyle = '#00ffcc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 128);
    for (let x = 0; x < 256; x += 10) {
      const y = 128 + Math.sin(x * 0.1) * 35 * Math.sin(x * 0.02);
      ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = '#00ffcc';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('EMF: 1.2 mG', 16, 36);
    ctx.font = '16px monospace';
    ctx.fillText('FREQ: 434 MHz', 16, 235);

    const screenTex = new THREE.CanvasTexture(screenCanvas);
    const screenMat = new THREE.MeshStandardMaterial({
      map: screenTex,
      roughness: 0.2,
      metalness: 0.3,
      emissive: new THREE.Color(0x00443a),
      emissiveIntensity: 0.8,
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.1), screenMat);
    screen.position.set(0, 0.02, 0.028);
    deviceGroup.add(screen);

    // Antenna & sensor coil at top
    const antennaGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.08, 8);
    const antennaMat = new THREE.MeshStandardMaterial({ color: 0x8899aa, metalness: 0.9, roughness: 0.2 });
    const antenna = new THREE.Mesh(antennaGeo, antennaMat);
    antenna.position.set(0.04, 0.14, 0);
    deviceGroup.add(antenna);

    // Blinking sensor LED diode
    const ledGeo = new THREE.SphereGeometry(0.008, 8, 8);
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0x00ff88,
      emissive: 0x00ff88,
      emissiveIntensity: 1.5,
    });
    const led = new THREE.Mesh(ledGeo, ledMat);
    led.position.set(-0.04, 0.12, 0.025);
    deviceGroup.add(led);
    this.led = led;

    this.root.add(deviceGroup);

    // 2. PROCEDURAL ARMS & HANDS
    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0x22262e,
      roughness: 0.85,
    });
    const handMat = new THREE.MeshStandardMaterial({
      color: 0xd2a88a,
      roughness: 0.65,
    });

    // Right Arm & Hand (gripping right side of device)
    const rForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.35, 10), sleeveMat);
    rForearm.position.set(0.16, -0.15, 0.15);
    rForearm.rotation.set(-Math.PI / 4, 0.2, -0.4);

    const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.04), handMat);
    rHand.position.set(0.08, -0.02, 0.01);
    rHand.rotation.z = 0.2;

    // Fingers gripping device edge
    for (let f = -0.03; f <= 0.03; f += 0.02) {
      const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.007, 0.04, 6), handMat);
      finger.position.set(0.065, f, 0.03);
      finger.rotation.z = Math.PI / 2;
      deviceGroup.add(finger);
    }
    this.root.add(rForearm, rHand);

    // Left Arm (supporting lower left)
    const lForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.35, 10), sleeveMat);
    lForearm.position.set(-0.16, -0.18, 0.12);
    lForearm.rotation.set(-Math.PI / 4, -0.2, 0.4);

    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.04), handMat);
    lHand.position.set(-0.08, -0.04, 0.01);
    lHand.rotation.z = -0.2;
    this.root.add(lForearm, lHand);
  }

  update(dt, isMoving, isSprinting) {
    this.animTime += dt;

    // Pulse the LED diode subtly
    if (this.led) {
      this.led.material.emissiveIntensity = 1.0 + Math.sin(this.animTime * 4.0) * 0.8;
    }

    // 1. Idle breathing sway
    const idleSwayX = Math.sin(this.animTime * 1.5) * 0.004;
    const idleSwayY = Math.cos(this.animTime * 2.0) * 0.005;

    // 2. Walking/Sprinting bobbing
    const targetBobFactor = isMoving ? (isSprinting ? 1.8 : 1.0) : 0.0;
    this.bobFactor += (targetBobFactor - this.bobFactor) * Math.min(dt * 8.0, 1.0);

    const bobSpeed = isSprinting ? 12.0 : 8.0;
    const walkBobX = Math.sin(this.animTime * (bobSpeed / 2)) * 0.012 * this.bobFactor;
    const walkBobY = Math.abs(Math.cos(this.animTime * bobSpeed)) * 0.016 * this.bobFactor;

    // Apply combined positions and natural sway
    this.root.position.x = this.basePosition.x + idleSwayX + walkBobX;
    this.root.position.y = this.basePosition.y + idleSwayY - walkBobY;
    this.root.position.z = this.basePosition.z;

    this.root.rotation.x = this.baseRotation.x + walkBobY * 0.8;
    this.root.rotation.y = this.baseRotation.y + walkBobX * 0.6;
  }
}
