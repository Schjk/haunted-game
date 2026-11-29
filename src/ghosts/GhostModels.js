import * as THREE from 'three';
import { GHOST_TYPES } from './GhostConfig.js';

// Procedural texture canvas helper
function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// 1. Wanderer Sickly Skin Texture
function createWandererSkinTexture() {
  const canvas = createCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#b6bba8';
  ctx.fillRect(0, 0, 512, 512);

  // Bruised mottling & decay
  for (let i = 0; i < 2000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 2 + Math.random() * 10;
    ctx.fillStyle = Math.random() > 0.6 ? 'rgba(70, 75, 65, 0.08)' : 'rgba(50, 40, 55, 0.06)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dark subcutaneous veins
  ctx.strokeStyle = 'rgba(40, 55, 60, 0.22)';
  ctx.lineWidth = 1.2;
  for (let v = 0; v < 8; v++) {
    ctx.beginPath();
    let vx = Math.random() * 512;
    let vy = Math.random() * 512;
    ctx.moveTo(vx, vy);
    for (let s = 0; s < 5; s++) {
      vx += (Math.random() - 0.5) * 60;
      vy += Math.random() * 50;
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// 2. Wanderer Tattered Dress Texture
function createWandererDressTexture() {
  const canvas = createCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#3a3834';
  ctx.fillRect(0, 0, 512, 512);

  // Dirty fabric weave & grime
  for (let i = 0; i < 3000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(20, 18, 15, 0.15)' : 'rgba(70, 65, 55, 0.08)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  // Stains & dried blood on hem
  for (let b = 0; b < 10; b++) {
    ctx.fillStyle = 'rgba(60, 15, 15, 0.35)';
    ctx.beginPath();
    ctx.arc(Math.random() * 512, 350 + Math.random() * 150, 25 + Math.random() * 45, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// 3. Injured Leg Bandage Texture
function createBandageTexture() {
  const canvas = createCanvas(256, 256);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#8f8877';
  ctx.fillRect(0, 0, 256, 256);

  // Bandage wrap lines
  ctx.strokeStyle = '#5c5445';
  ctx.lineWidth = 4;
  for (let y = 0; y < 256; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y + 10);
    ctx.stroke();
  }

  // Dried blood soaking through bandage
  ctx.fillStyle = 'rgba(120, 25, 25, 0.6)';
  ctx.beginPath();
  ctx.ellipse(128, 128, 60, 40, 0.3, 0, Math.PI * 2);
  ctx.fill();

  return new THREE.CanvasTexture(canvas);
}

// 4. Nightmare Shadowy Smoky Texture
function createNightmareTexture() {
  const canvas = createCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0a0b0e';
  ctx.fillRect(0, 0, 512, 512);

  // Smoky sinewy noise
  for (let i = 0; i < 2500; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(22, 25, 32, 0.2)' : 'rgba(4, 5, 6, 0.4)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }

  // Faint ember veins
  ctx.strokeStyle = 'rgba(180, 25, 25, 0.18)';
  ctx.lineWidth = 1.5;
  for (let v = 0; v < 6; v++) {
    ctx.beginPath();
    let vx = Math.random() * 512;
    let vy = Math.random() * 512;
    ctx.moveTo(vx, vy);
    for (let s = 0; s < 4; s++) {
      vx += (Math.random() - 0.5) * 80;
      vy += Math.random() * 70;
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// 5. Detailed Terrifying Female Face Texture for The Mimic Jumpscare
export function createMimicJumpscareFaceTexture() {
  const canvas = createCanvas(1024, 1024);
  const ctx = canvas.getContext('2d');

  // Deathly pale mottled skin
  ctx.fillStyle = '#c5c9ba';
  ctx.fillRect(0, 0, 1024, 1024);

  // Skin mottling & pore decay
  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(60, 65, 55, 0.08)' : 'rgba(30, 20, 35, 0.06)';
    ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 3, 3);
  }

  // Spreading facial veins
  ctx.strokeStyle = 'rgba(50, 65, 75, 0.35)';
  ctx.lineWidth = 1.8;
  for (let v = 0; v < 16; v++) {
    ctx.beginPath();
    let vx = 300 + Math.random() * 424;
    let vy = 200 + Math.random() * 600;
    ctx.moveTo(vx, vy);
    for (let s = 0; s < 6; s++) {
      vx += (Math.random() - 0.5) * 70;
      vy += (Math.random() - 0.5) * 60;
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }

  // Giant sunken black eye sockets
  for (const ex of [360, 664]) {
    const grad = ctx.createRadialGradient(ex, 420, 20, ex, 420, 110);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.98)');
    grad.addColorStop(0.7, 'rgba(25, 8, 8, 0.85)');
    grad.addColorStop(1, 'rgba(90, 80, 80, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(ex, 420, 110, 0, Math.PI * 2);
    ctx.fill();

    // Piercing bloodshot psychotic eyeball
    ctx.fillStyle = '#e8dede';
    ctx.beginPath();
    ctx.arc(ex, 420, 42, 0, Math.PI * 2);
    ctx.fill();

    // Red scleral capillaries
    ctx.strokeStyle = 'rgba(200, 20, 20, 0.65)';
    ctx.lineWidth = 1.2;
    for (let c = 0; c < 12; c++) {
      ctx.beginPath();
      ctx.moveTo(ex, 420);
      const ang = Math.random() * Math.PI * 2;
      ctx.lineTo(ex + Math.cos(ang) * 40, 420 + Math.sin(ang) * 40);
      ctx.stroke();
    }

    // Dilated black pupil
    ctx.fillStyle = '#050505';
    ctx.beginPath();
    ctx.arc(ex, 420, 16, 0, Math.PI * 2);
    ctx.fill();

    // Pupil eerie white reflection
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(ex - 5, 415, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distorted gaping mouth void with jagged teeth
  const mouthGrad = ctx.createRadialGradient(512, 720, 20, 512, 720, 140);
  mouthGrad.addColorStop(0, '#000000');
  mouthGrad.addColorStop(0.85, '#120505');
  mouthGrad.addColorStop(1, 'rgba(80, 50, 50, 0)');
  ctx.fillStyle = mouthGrad;
  ctx.beginPath();
  ctx.ellipse(512, 720, 160, 95, 0, 0, Math.PI * 2);
  ctx.fill();

  // Jagged sharp teeth
  ctx.fillStyle = '#cfc6b0';
  for (let tx = 390; tx <= 634; tx += 20) {
    // Upper teeth
    ctx.beginPath();
    ctx.moveTo(tx, 665);
    ctx.lineTo(tx + 8, 695 + (tx % 3) * 6);
    ctx.lineTo(tx + 16, 665);
    ctx.fill();

    // Lower teeth
    ctx.beginPath();
    ctx.moveTo(tx + 4, 775);
    ctx.lineTo(tx + 10, 745 - (tx % 2) * 6);
    ctx.lineTo(tx + 16, 775);
    ctx.fill();
  }

  // Bloody dripping lips & chin
  ctx.fillStyle = 'rgba(100, 15, 15, 0.55)';
  for (let d = 0; d < 8; d++) {
    const dx = 420 + Math.random() * 184;
    ctx.fillRect(dx, 750, 4, 60 + Math.random() * 80);
  }

  // Strands of greasy black hair falling across face
  ctx.strokeStyle = 'rgba(10, 12, 16, 0.85)';
  ctx.lineWidth = 3.5;
  for (let h = 0; h < 25; h++) {
    ctx.beginPath();
    let hx = 100 + Math.random() * 824;
    let hy = 0;
    ctx.moveTo(hx, hy);
    while (hy < 1024) {
      hx += (Math.random() - 0.48) * 35;
      hy += 35 + Math.random() * 40;
      ctx.lineTo(hx, hy);
    }
    ctx.stroke();
  }

  return new THREE.CanvasTexture(canvas);
}

export class GhostModelFactory {
  // Build The Wanderer: Injured Humanoid Female with Long Unkempt Hair & Limp Anatomy
  static createWandererMesh() {
    const root = new THREE.Group();
    root.name = 'GhostMesh_Wanderer';

    const skinTex = createWandererSkinTexture();
    const dressTex = createWandererDressTexture();
    const bandageTex = createBandageTexture();

    const skinMat = new THREE.MeshStandardMaterial({
      map: skinTex,
      roughness: 0.75,
      metalness: 0.05,
    });

    const dressMat = new THREE.MeshStandardMaterial({
      map: dressTex,
      roughness: 0.85,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });

    const bandageMat = new THREE.MeshStandardMaterial({
      map: bandageTex,
      roughness: 0.9,
    });

    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x111317,
      roughness: 0.95,
      metalness: 0.1,
    });

    // 1. Pelvis & Main Torso Group
    const pelvis = new THREE.Group();
    pelvis.position.y = 0.95;
    root.add(pelvis);

    const hipMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.22), dressMat);
    pelvis.add(hipMesh);

    // Spine & Upper Torso
    const spine = new THREE.Group();
    spine.position.y = 0.15;
    pelvis.add(spine);

    const chestMesh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.24), dressMat);
    chestMesh.position.y = 0.21;
    chestMesh.castShadow = true;
    spine.add(chestMesh);

    // Tattered Skirt around waist
    const skirtGeo = new THREE.CylinderGeometry(0.2, 0.42, 0.65, 12, 1, true);
    const skirt = new THREE.Mesh(skirtGeo, dressMat);
    skirt.position.y = -0.15;
    pelvis.add(skirt);

    // 2. Neck & Head
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.14, 8), skinMat);
    neck.position.y = 0.46;
    spine.add(neck);

    const head = new THREE.Group();
    head.position.y = 0.62;
    spine.add(head);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), skinMat);
    cranium.scale.set(0.85, 1.1, 0.95);
    head.add(cranium);

    // Sunken hollow eye sockets & milky-pale dead eyes
    for (const ex of [-0.065, 0.065]) {
      const socket = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshBasicMaterial({ color: 0x0a0a0a }));
      socket.position.set(ex, 0.02, 0.125);
      head.add(socket);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: 0xd8dde5 }));
      eye.position.set(ex, 0.02, 0.145);
      head.add(eye);
    }

    // Drooping, decaying jaw
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0x151212 }));
    jaw.position.set(0, -0.1, 0.11);
    head.add(jaw);

    // Long, messy, unkempt dark hair cascading over face and back
    const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), hairMat);
    hairCrown.position.set(0, 0.04, -0.02);
    head.add(hairCrown);

    // Multiple long strands hanging down
    for (let h = -0.14; h <= 0.14; h += 0.04) {
      // Front strands partially obscuring face
      const frontStrand = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.55, 6), hairMat);
      frontStrand.position.set(h, -0.18, 0.13);
      frontStrand.rotation.z = (Math.random() - 0.5) * 0.2;
      head.add(frontStrand);

      // Back strands cascading over shoulders
      const backStrand = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.75, 6), hairMat);
      backStrand.position.set(h, -0.28, -0.12);
      backStrand.rotation.x = -0.15;
      head.add(backStrand);
    }

    // 3. Arms & Hands
    // Left Arm (Normal weak hang)
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.24, 0.38, 0);
    const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.35, 8), dressMat);
    lUpper.position.y = -0.175;
    leftArm.add(lUpper);

    const lForearm = new THREE.Group();
    lForearm.position.y = -0.35;
    const lLower = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.32, 8), skinMat);
    lLower.position.y = -0.16;
    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.09, 0.025), skinMat);
    lHand.position.y = -0.35;
    lForearm.add(lLower, lHand);
    leftArm.add(lForearm);
    spine.add(leftArm);

    // Right Arm
    const rightArm = new THREE.Group();
    rightArm.position.set(0.24, 0.38, 0);
    const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.35, 8), dressMat);
    rUpper.position.y = -0.175;
    rightArm.add(rUpper);

    const rForearm = new THREE.Group();
    rForearm.position.y = -0.35;
    const rLower = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.32, 8), skinMat);
    rLower.position.y = -0.16;
    const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.09, 0.025), skinMat);
    rHand.position.y = -0.35;
    rForearm.add(rLower, rHand);
    rightArm.add(rForearm);
    spine.add(rightArm);

    // 4. Legs (Left: Healthy leg | Right: Injured, Damaged, Bandaged Leg!)
    // Left Leg (Healthy)
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.11, -0.05, 0);
    const lThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.45, 8), skinMat);
    lThigh.position.y = -0.225;
    leftLeg.add(lThigh);

    const lShinGroup = new THREE.Group();
    lShinGroup.position.y = -0.45;
    const lShin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.45, 8), skinMat);
    lShin.position.y = -0.225;
    const lFoot = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.055, 0.16), skinMat);
    lFoot.position.set(0, -0.45, 0.04);
    lShinGroup.add(lShin, lFoot);
    leftLeg.add(lShinGroup);
    pelvis.add(leftLeg);

    // Right Leg (INJURED, VISIBLY DAMAGED & BANDAGED)
    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.11, -0.05, 0);
    // Twisted angle
    rightLeg.rotation.z = -0.12;
    rightLeg.rotation.y = 0.25;

    const rThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.45, 8), skinMat);
    rThigh.position.y = -0.225;
    rightLeg.add(rThigh);

    const rShinGroup = new THREE.Group();
    rShinGroup.position.y = -0.45;
    // Knee joint twisted
    rShinGroup.rotation.z = 0.15;

    // Shin wrapped in thick blood-soaked gauze bandages
    const rShin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.052, 0.45, 8), bandageMat);
    rShin.position.y = -0.225;

    // Extra bandage wrap bulk
    const bandageWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.065, 0.18, 8), bandageMat);
    bandageWrap.position.y = -0.15;
    rShinGroup.add(rShin, bandageWrap);

    // Foot dragged at an unnatural angle
    const rFoot = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.055, 0.16), skinMat);
    rFoot.position.set(0.02, -0.45, 0.04);
    rFoot.rotation.y = 0.35; // Twisted outward
    rShinGroup.add(rFoot);

    rightLeg.add(rShinGroup);
    pelvis.add(rightLeg);

    return {
      root,
      pelvis,
      spine,
      head,
      leftArm,
      rightArm,
      lForearm,
      rForearm,
      leftLeg,
      rightLeg,
      lShinGroup,
      rShinGroup,
      skinMat,
      dressMat,
      baseOpacity: 0.95,
    };
  }

  // Build The Nightmare: Tall, Levitating Flying Shadow Entity
  static createNightmareMesh() {
    const root = new THREE.Group();
    root.name = 'GhostMesh_Nightmare';

    const shadowTex = createNightmareTexture();
    const shadowMat = new THREE.MeshStandardMaterial({
      map: shadowTex,
      roughness: 0.8,
      metalness: 0.2,
      color: 0x12141a,
    });

    const eyeMat = new THREE.MeshBasicMaterial({
      color: 0xff1111,
    });

    // Elevated Torso (floating above floor)
    const torsoGroup = new THREE.Group();
    torsoGroup.position.y = 1.35;
    root.add(torsoGroup);

    // Elongated skeletal ribcage/torso
    const torsoGeo = new THREE.CylinderGeometry(0.2, 0.14, 0.9, 10);
    const torso = new THREE.Mesh(torsoGeo, shadowMat);
    torso.position.y = 0.3;
    torso.castShadow = true;
    torsoGroup.add(torso);

    // Trailing smoky shroud / tendrils hanging below instead of normal walking legs
    const shroudGeo = new THREE.ConeGeometry(0.32, 1.0, 10, 1, true);
    const shroud = new THREE.Mesh(shroudGeo, shadowMat);
    shroud.position.y = -0.55;
    torsoGroup.add(shroud);

    // Multiple wispy smoke tendrils tapering to floor
    for (let t = 0; t < 6; t++) {
      const ang = (t / 6) * Math.PI * 2;
      const tendril = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.005, 0.7, 6), shadowMat);
      tendril.position.set(Math.cos(ang) * 0.16, -0.9, Math.sin(ang) * 0.16);
      tendril.rotation.z = Math.cos(ang) * 0.15;
      torsoGroup.add(tendril);
    }

    // Long Neck & Elongated Demonic Head
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.22, 8), shadowMat);
    neck.position.y = 0.85;
    torsoGroup.add(neck);

    const head = new THREE.Group();
    head.position.y = 1.05;
    torsoGroup.add(head);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), shadowMat);
    skull.scale.set(0.8, 1.3, 0.9);
    head.add(skull);

    // Piercing burning red eyes
    for (const ex of [-0.06, 0.06]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
      eye.position.set(ex, 0.04, 0.135);
      head.add(eye);
    }

    // Burning red point light emanating from eyes
    const eyeLight = new THREE.PointLight(0xff1111, 0.8, 4.0, 1.8);
    eyeLight.position.set(0, 0.04, 0.3);
    head.add(eyeLight);

    // Elongated demon arms reaching down past waist
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.26, 0.7, 0);
    const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.03, 0.55, 8), shadowMat);
    lUpper.position.y = -0.275;
    leftArm.add(lUpper);

    const lForearm = new THREE.Group();
    lForearm.position.y = -0.55;
    const lLower = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.024, 0.55, 8), shadowMat);
    lLower.position.y = -0.275;

    // Demonic sharp claw fingers
    const lHand = new THREE.Group();
    lHand.position.y = -0.55;
    for (let f = -0.03; f <= 0.03; f += 0.015) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.16, 6), shadowMat);
      claw.position.set(f, -0.08, 0);
      claw.rotation.x = Math.PI;
      lHand.add(claw);
    }
    lForearm.add(lLower, lHand);
    leftArm.add(lForearm);
    torsoGroup.add(leftArm);

    // Right Arm
    const rightArm = new THREE.Group();
    rightArm.position.set(0.26, 0.7, 0);
    const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.03, 0.55, 8), shadowMat);
    rUpper.position.y = -0.275;
    rightArm.add(rUpper);

    const rForearm = new THREE.Group();
    rForearm.position.y = -0.55;
    const rLower = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.024, 0.55, 8), shadowMat);
    rLower.position.y = -0.275;

    const rHand = new THREE.Group();
    rHand.position.y = -0.55;
    for (let f = -0.03; f <= 0.03; f += 0.015) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.16, 6), shadowMat);
      claw.position.set(f, -0.08, 0);
      claw.rotation.x = Math.PI;
      rHand.add(claw);
    }
    rForearm.add(rLower, rHand);
    rightArm.add(rForearm);
    torsoGroup.add(rightArm);

    root.scale.set(1.2, 1.25, 1.2);

    return {
      root,
      torsoGroup,
      head,
      leftArm,
      rightArm,
      lForearm,
      rForearm,
      shadowMat,
      eyeLight,
      baseOpacity: 1.0,
    };
  }

  // Build The Mimic: Terrifying Jumpscare Female Face Rig (Attaches directly to camera foreground)
  static createMimicJumpscareRig() {
    const root = new THREE.Group();
    root.name = 'Mimic_Jumpscare_Rig';

    const faceTex = createMimicJumpscareFaceTexture();
    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.6,
      metalness: 0.1,
    });

    const hairMat = new THREE.MeshBasicMaterial({
      color: 0x080a0e,
    });

    // 1. Face & Cranium Plane with curvature
    const headGroup = new THREE.Group();
    root.add(headGroup);

    // Front face plate with high-res texture
    const faceGeo = new THREE.PlaneGeometry(0.48, 0.56, 8, 8);
    // Subtle cylindrical curve to face
    const pos = faceGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      pos.setZ(i, -Math.pow(x, 2) * 0.8);
    }
    faceGeo.computeVertexNormals();

    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    headGroup.add(faceMesh);

    // 2. Hanging hair strands surrounding face
    for (let h = -0.26; h <= 0.26; h += 0.035) {
      const strand = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.8, 6), hairMat);
      strand.position.set(h, -0.15, (Math.random() - 0.5) * 0.06);
      strand.rotation.z = (Math.random() - 0.5) * 0.2;
      headGroup.add(strand);
    }

    // 3. Piercing supernatural eye points
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3333 });
    for (const ex of [-0.075, 0.075]) {
      const eyeDot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), eyeMat);
      eyeDot.position.set(ex, 0.05, 0.02);
      headGroup.add(eyeDot);
    }

    // Subtle red point light making the face glow terrifyingly in dark rooms
    const faceGlow = new THREE.PointLight(0xcc2222, 1.8, 2.5, 1.5);
    faceGlow.position.set(0, 0, 0.2);
    headGroup.add(faceGlow);

    // Default hidden until jumpscare triggers
    root.visible = false;

    return {
      root,
      headGroup,
      faceMesh,
      faceGlow,
    };
  }
}
