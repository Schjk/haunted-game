import * as THREE from 'three';
import {
  FLOOR_HEIGHT,
  WALL_H,
  UPPER_WALL_H,
  STAIR,
} from './ManorConfig.js';

export class ManorBuilder {
  constructor(scene, assets, audioManager) {
    this.scene = scene;
    this.assets = assets;
    this.audio = audioManager;

    this.group = new THREE.Group();
    this.group.name = 'Blackwood_Manor';
    this.scene.add(this.group);

    this.colliders = []; // THREE.Box3[]
    this.flickerLights = [];
    this.mistSprites = [];
    this.bats = [];
    this.mixers = [];

    this.lightningLight = null;
    this.lightningTimer = 10 + Math.random() * 14;
    this.lightningFlash = 0;
    this.lightningSecond = false;
  }

  async build(onProgress = () => {}) {
    onProgress(0.08, 'Loading PBR gothic materials...');
    const mats = await this.loadMaterials();

    onProgress(0.22, 'Raising Blackwood Manor...');
    this.buildSkyAndMoon();
    this.buildLights();
    this.buildGrounds(mats);
    this.buildArchitecture(mats);
    this.buildRoofAndTowers(mats);
    this.buildDriftingMist();

    onProgress(0.45, 'Placing exterior grounds & graveyard...');
    await this.populateExterior();

    onProgress(0.72, 'Furnishing manor halls & crypt...');
    await this.populateInterior();

    onProgress(0.92, 'Awakening bats in the mist...');
    await this.spawnBats();
  }

  async loadMaterials() {
    const [
      extBrick, cryptBrick, plaster, woodPanel, planks, parquet, cobble, forest, slate, checker,
    ] = await Promise.all([
      this.assets.createPBRMaterial('castle_brick_01', { repeatX: 4, repeatY: 2, color: 0xb8bcc2, roughness: 0.92 }),
      this.assets.createPBRMaterial('castle_brick_broken_06', { repeatX: 3, repeatY: 2, color: 0x9aa0a6, roughness: 0.94 }),
      this.assets.createPBRMaterial('damaged_plaster', { repeatX: 3, repeatY: 2, color: 0xb8b0a4, roughness: 0.9 }),
      this.assets.createPBRMaterial('dark_paneled_wood', { repeatX: 2.5, repeatY: 1.5, color: 0xc2b29f, roughness: 0.78 }),
      this.assets.createPBRMaterial('dark_wooden_planks', { repeatX: 4, repeatY: 4, color: 0xb8a898, roughness: 0.82 }),
      this.assets.createPBRMaterial('diagonal_parquet', { repeatX: 3.5, repeatY: 3.5, color: 0xbda88f, roughness: 0.72 }),
      this.assets.createPBRMaterial('cobblestone_01', { repeatX: 6, repeatY: 6, color: 0xaab4c2, roughness: 0.78 }),
      this.assets.createPBRMaterial('forest_ground_04', { repeatX: 16, repeatY: 16, color: 0x8d9a84, roughness: 0.95 }),
      this.assets.createPBRMaterial('castle_wall_slates', { repeatX: 5, repeatY: 3, color: 0x7b899e, roughness: 0.72, metalness: 0.14 }),
      this.assets.createPBRMaterial('checkered_pavement_tiles', { repeatX: 4, repeatY: 4, color: 0xc8c4bc, roughness: 0.55 }),
    ]);

    return {
      extBrick,
      cryptBrick,
      plaster,
      woodPanel,
      planks,
      parquet,
      cobble,
      forest,
      slate,
      checker,
      darkTrim: new THREE.MeshStandardMaterial({ color: 0x1d1a18, roughness: 0.85, metalness: 0.12 }),
      ceiling: new THREE.MeshStandardMaterial({ color: 0x2a2522, roughness: 0.94 }),
      carpet: new THREE.MeshStandardMaterial({ color: 0x5c1818, roughness: 0.92 }),
      glowAmber: new THREE.MeshStandardMaterial({
        color: 0xffc680, emissive: 0xff8c2b, emissiveIntensity: 2.2, roughness: 0.25,
      }),
      glowMoon: new THREE.MeshStandardMaterial({
        color: 0xaed4ff, emissive: 0x5fa2e6, emissiveIntensity: 1.5, roughness: 0.25,
      }),
      ember: new THREE.MeshStandardMaterial({
        color: 0xff6222, emissive: 0xff3b0a, emissiveIntensity: 3.0, roughness: 0.6,
      }),
    };
  }

  addBox(cx, y0, cz, sx, sy, sz, mat, collide = true, castShadow = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    mesh.position.set(cx, y0 + sy / 2, cz);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    if (collide) {
      this.colliders.push(
        new THREE.Box3().setFromCenterAndSize(
          new THREE.Vector3(cx, y0 + sy / 2, cz),
          new THREE.Vector3(sx, sy, sz)
        )
      );
    }
    return mesh;
  }

  addFloorSlab(x1, x2, z1, z2, yTop, mat, thickness = 0.22) {
    const w = x2 - x1;
    const d = z2 - z1;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, thickness, d), mat);
    mesh.position.set((x1 + x2) / 2, yTop - thickness / 2, (z1 + z2) / 2);
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  // Wall along X with openings: [{ center, width, height }]
  addWallX(x1, x2, z, y0, h, mat, openings = [], thick = 0.34) {
    const sorted = [...openings].sort((a, b) => a.center - b.center);
    let cursor = x1;
    for (const op of sorted) {
      const a = op.center - op.width / 2;
      const b = op.center + op.width / 2;
      if (a > cursor + 0.02) {
        this.addBox((cursor + a) / 2, y0, z, a - cursor, h, thick, mat, true);
      }
      const oh = op.height || 2.65;
      if (h > oh + 0.05) {
        this.addBox(op.center, y0 + oh, z, op.width, h - oh, thick, mat, false);
      }
      cursor = b;
    }
    if (x2 > cursor + 0.02) {
      this.addBox((cursor + x2) / 2, y0, z, x2 - cursor, h, thick, mat, true);
    }
  }

  // Wall along Z with openings: [{ center, width, height }]
  addWallZ(z1, z2, x, y0, h, mat, openings = [], thick = 0.34) {
    const sorted = [...openings].sort((a, b) => a.center - b.center);
    let cursor = z1;
    for (const op of sorted) {
      const a = op.center - op.width / 2;
      const b = op.center + op.width / 2;
      if (a > cursor + 0.02) {
        this.addBox(x, y0, (cursor + a) / 2, thick, h, a - cursor, mat, true);
      }
      const oh = op.height || 2.65;
      if (h > oh + 0.05) {
        this.addBox(x, y0 + oh, op.center, thick, h - oh, op.width, mat, false);
      }
      cursor = b;
    }
    if (z2 > cursor + 0.02) {
      this.addBox(x, y0, (cursor + z2) / 2, thick, h, z2 - cursor, mat, true);
    }
  }

  buildSkyAndMoon() {
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(120, 28, 18),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          topColor: { value: new THREE.Color(0x0a162d) },
          horizonColor: { value: new THREE.Color(0x2b466d) },
        },
        vertexShader: `
          varying vec3 vWp;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWp = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 topColor;
          uniform vec3 horizonColor;
          varying vec3 vWp;
          void main() {
            float h = clamp(normalize(vWp).y * 1.45, 0.0, 1.0);
            gl_FragColor = vec4(mix(horizonColor, topColor, pow(h, 0.62)), 1.0);
          }
        `,
      })
    );
    this.group.add(sky);

    // Stars
    const starCount = 420;
    const pos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(0.14 + Math.random() * 0.86);
      const r = 104;
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph);
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.group.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xeaf2ff, size: 0.6, fog: false })));

    // Full Moon behind the Gothic Manor roofline
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 22, 128, 128, 124);
    g.addColorStop(0.0, 'rgba(244, 249, 255, 1)');
    g.addColorStop(0.32, 'rgba(210, 228, 255, 0.96)');
    g.addColorStop(0.55, 'rgba(130, 168, 228, 0.38)');
    g.addColorStop(1.0, 'rgba(40, 70, 120, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const moon = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false })
    );
    moon.position.set(16, 25, -42);
    moon.scale.set(28, 28, 1);
    this.group.add(moon);
  }

  buildLights() {
    // Rich readable moonlit hemisphere + ambient base (calibrated so stone & dead wood stay moody at night)
    this.group.add(new THREE.HemisphereLight(0x5b7fae, 0x221d18, 0.58));
    this.group.add(new THREE.AmbientLight(0x2d3b52, 0.32));

    // Main front-angled moonlight grazing the entire Gothic Manor facade & graveyard
    const moon = new THREE.DirectionalLight(0xa2c1eb, 1.45);
    moon.position.set(-22, 34, 38);
    moon.target.position.set(0, 2, 0);
    moon.castShadow = true;
    moon.shadow.mapSize.set(1024, 1024);
    moon.shadow.camera.near = 2;
    moon.shadow.camera.far = 110;
    moon.shadow.camera.left = -42;
    moon.shadow.camera.right = 42;
    moon.shadow.camera.top = 36;
    moon.shadow.camera.bottom = -36;
    moon.shadow.bias = -0.0005;
    this.group.add(moon, moon.target);

    // Lightning directional flash
    this.lightningLight = new THREE.DirectionalLight(0xd6ecff, 0);
    this.lightningLight.position.set(18, 30, 24);
    this.group.add(this.lightningLight);

    const addFlickerPoint = (x, y, z, color, intensity, dist, chance = 0.012, speed = 8.0) => {
      const p = new THREE.PointLight(color, intensity, dist, 1.4);
      p.position.set(x, y, z);
      this.group.add(p);
      this.flickerLights.push({ light: p, base: intensity, chance, speed });
      return p;
    };

    // Exterior Estate Lamps & Crypt Glow
    addFlickerPoint(-3.8, 3.8, 22.8, 0xffaa52, 26, 18, 0.014, 7);
    addFlickerPoint(3.8, 3.8, 22.8, 0xffaa52, 26, 18, 0.012, 8.5);
    addFlickerPoint(-8.8, 3.8, 15.8, 0xffaa52, 24, 17, 0.01, 6.2);
    addFlickerPoint(8.8, 3.8, 15.8, 0xffaa52, 24, 17, 0.015, 9.1);
    addFlickerPoint(0, 3.6, 11.4, 0xff9a3b, 28, 16, 0.018, 11.0); // Porch warm entry glow
    addFlickerPoint(22.0, 3.6, 14.5, 0x8cc4ff, 20, 16, 0.01, 5.5); // Graveyard moon lamp
    addFlickerPoint(26.5, 2.5, -10.5, 0xff6f2c, 22, 14, 0.02, 10.0); // Crypt interior eerie fire
    addFlickerPoint(-23.0, 3.2, 6.0, 0x9fc2ea, 16, 16, 0.01, 4.5); // West woods lamp

    // Ground Floor Interior Practical Lights (moody warm chandeliers & eerie room accents)
    addFlickerPoint(0, 5.8, 5.8, 0xffb86a, 34, 20, 0.008, 6.0); // Grand Foyer Chandelier
    addFlickerPoint(-12, 3.2, 5.0, 0xffaa58, 24, 16, 0.012, 7.2); // Banquet Hall
    addFlickerPoint(-12, 3.0, -4.5, 0xb8d4b4, 18, 14, 0.022, 14.0); // Kitchen flicker
    addFlickerPoint(-12, 3.0, -13.5, 0x62d99a, 18, 14, 0.018, 9.5); // Alchemy Lab sickly green
    addFlickerPoint(0, 3.2, -11.5, 0xff7e30, 26, 18, 0.014, 8.2); // Ritual Chapel
    addFlickerPoint(12, 2.6, 5.0, 0xff9c4a, 24, 16, 0.01, 6.5); // Drawing Parlor hearth
    addFlickerPoint(12, 3.1, -4.5, 0xe8b574, 22, 15, 0.012, 7.8); // Grand Library
    addFlickerPoint(12, 2.8, -13.5, 0xc26e44, 18, 14, 0.02, 12.0); // Wine Cellar

    // Second Floor Interior Lights
    addFlickerPoint(0, FLOOR_HEIGHT + 2.8, -2.2, 0xbcd4f5, 18, 14, 0.015, 9.0); // Upper Landing
    addFlickerPoint(-12, FLOOR_HEIGHT + 2.9, 0.0, 0xf2ad68, 22, 17, 0.012, 7.0); // Master Bedroom
    addFlickerPoint(12, FLOOR_HEIGHT + 2.9, 0.0, 0x89c4d9, 20, 17, 0.026, 16.0); // Asylum Infirmary flicker
  }

  buildGrounds(mats) {
    // Wide surrounding forest floor
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), mats.forest);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.04;
    ground.receiveShadow = true;
    this.group.add(ground);

    // Cobblestone road, grand courtyard & driveway leading from South Gate to Porch
    const road = new THREE.Mesh(new THREE.PlaneGeometry(14, 24), mats.cobble);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, -0.015, 22);
    road.receiveShadow = true;
    this.group.add(road);

    const yard = new THREE.Mesh(new THREE.PlaneGeometry(34, 12.4), mats.cobble);
    yard.rotation.x = -Math.PI / 2;
    yard.position.set(0, -0.01, 16.1);
    yard.receiveShadow = true;
    this.group.add(yard);

    // Graveyard winding stone walkway
    const gPath = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 26), mats.cobble);
    gPath.rotation.x = -Math.PI / 2;
    gPath.position.set(22.0, -0.01, 2.0);
    gPath.receiveShadow = true;
    this.group.add(gPath);

    // South Estate Stone Wall along Z = 22.0 (leaving wide open gate X: -3.4..+3.4!)
    this.addWallX(-35, -3.4, 22.0, 0, 2.5, mats.extBrick, [], 0.55);
    this.addWallX(3.4, 35, 22.0, 0, 2.5, mats.extBrick, [], 0.55);
    // Gate stone pillars
    this.addBox(-3.8, 0, 22.0, 1.0, 3.6, 1.0, mats.extBrick, true);
    this.addBox(3.8, 0, 22.0, 1.0, 3.6, 1.0, mats.extBrick, true);

    // Outer perimeter stone boundary walls (keeps player cleanly on massive ~70×50m estate!)
    this.addWallZ(-19, 22, -35, 0, 2.8, mats.extBrick, [], 0.6);
    this.addWallZ(-19, 22, 35, 0, 2.8, mats.extBrick, [], 0.6);
    this.addWallX(-35, 35, -19, 0, 2.8, mats.extBrick, [], 0.6);
    this.addWallX(-20, 20, 31.5, 0, 1.4, mats.darkTrim, [], 0.6); // South road guardrail
    this.addWallZ(22, 31.5, -20, 0, 1.4, mats.darkTrim, [], 0.6);
    this.addWallZ(22, 31.5, 20, 0, 1.4, mats.darkTrim, [], 0.6);

    // Enterable Stone Blackwood Crypt / Mausoleum in Graveyard (X: 22..31, Z: -14.5..-5.5)
    this.addFloorSlab(22, 31, -14.5, -5.5, 0.02, mats.checker, 0.14);
    this.addWallX(22, 31, -14.5, 0, 4.2, mats.cryptBrick, [], 0.55);
    this.addWallZ(-14.5, -5.5, 22, 0, 4.2, mats.cryptBrick, [], 0.55);
    this.addWallZ(-14.5, -5.5, 31, 0, 4.2, mats.cryptBrick, [], 0.55);
    this.addWallX(22, 31, -5.5, 0, 4.2, mats.cryptBrick, [{ center: 26.5, width: 2.8, height: 3.1 }], 0.55);
    this.addFloorSlab(21.4, 31.6, -15.1, -4.9, 4.35, mats.slate, 0.35);
    // Crypt doorway stone lintel frame trim
    this.addBox(24.95, 0, -5.2, 0.36, 3.25, 0.45, mats.extBrick, false);
    this.addBox(28.05, 0, -5.2, 0.36, 3.25, 0.45, mats.extBrick, false);
    this.addBox(26.5, 3.1, -5.2, 3.5, 0.42, 0.55, mats.extBrick, false);
    // Crypt pitched gable prism roof
    const cryptRoof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 3.0, 4), mats.slate);
    cryptRoof.position.set(26.5, 5.85, -10.0);
    cryptRoof.rotation.y = Math.PI / 4;
    cryptRoof.scale.set(1.0, 1.0, 1.0);
    cryptRoof.castShadow = true;
    this.group.add(cryptRoof);
  }

  buildArchitecture(mats) {
    // ═══ GROUND FLOOR SLABS ═══
    this.addFloorSlab(-6, 6, -18, 10, 0, mats.checker, 0.25);     // Foyer + Chapel
    this.addFloorSlab(-18, -6, 0, 10, 0, mats.parquet, 0.25);     // Dining Hall
    this.addFloorSlab(-18, -6, -9, 0, 0, mats.checker, 0.25);     // Kitchen
    this.addFloorSlab(-18, -6, -18, -9, 0, mats.cryptBrick, 0.25);// Alchemy Lab
    this.addFloorSlab(6, 18, 0, 10, 0, mats.parquet, 0.25);       // Parlor
    this.addFloorSlab(6, 18, -9, 0, 0, mats.parquet, 0.25);       // Library
    this.addFloorSlab(6, 18, -18, -9, 0, mats.cryptBrick, 0.25);  // Wine Cellar

    // Ritual Chapel red runner carpet + Foyer mat
    const runner = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 14), mats.carpet);
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(0, 0.015, -10.8);
    runner.receiveShadow = true;
    this.group.add(runner);
    const foyerMat = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2), mats.carpet);
    foyerMat.rotation.x = -Math.PI / 2;
    foyerMat.position.set(0, 0.015, 7.8);
    this.group.add(foyerMat);

    // ═══ GROUND FLOOR EXTERIOR SHELL WALLS ═══
    // South Facade (Z = 10) with grand arched double entrance at X = 0
    this.addWallX(-18, 18, 10, 0, WALL_H, mats.extBrick, [{ center: 0, width: 3.6, height: 3.2 }], 0.45);
    // North Wall (Z = -18)
    this.addWallX(-18, 18, -18, 0, WALL_H, mats.extBrick, [], 0.45);
    // West Wall (X = -18)
    this.addWallZ(-18, 10, -18, 0, WALL_H, mats.extBrick, [], 0.45);
    // East Wall (X = 18) with Graveyard Side Exit at Z = -13.5
    this.addWallZ(-18, 10, 18, 0, WALL_H, mats.extBrick, [{ center: -13.5, width: 2.3, height: 2.65 }], 0.45);

    // ═══ GROUND FLOOR INTERIOR PARTITIONS ═══
    // Foyer/Chapel West & East divider walls (X = -6 and X = +6)
    this.addWallZ(-18, 10, -6, 0, WALL_H, mats.woodPanel, [
      { center: 5.0, width: 2.3, height: 2.7 },
      { center: -4.5, width: 2.4, height: 2.7 },
      { center: -13.5, width: 2.4, height: 2.7 },
    ]);
    this.addWallZ(-18, 10, 6, 0, WALL_H, mats.woodPanel, [
      { center: 5.0, width: 2.3, height: 2.7 },
      { center: -4.5, width: 2.4, height: 2.7 },
      { center: -13.5, width: 2.4, height: 2.7 },
    ]);

    // West Wing room dividers (Z = 0 and Z = -9)
    this.addWallX(-18, -6, 0, 0, WALL_H, mats.plaster, [{ center: -12, width: 2.3, height: 2.7 }]);
    this.addWallX(-18, -6, -9, 0, WALL_H, mats.plaster, [{ center: -12, width: 2.3, height: 2.7 }]);

    // East Wing room dividers (Z = 0 and Z = -9)
    this.addWallX(6, 18, 0, 0, WALL_H, mats.woodPanel, [{ center: 12, width: 2.3, height: 2.7 }]);
    this.addWallX(6, 18, -9, 0, WALL_H, mats.cryptBrick, [{ center: 12, width: 2.3, height: 2.7 }]);

    // Central Foyer/Chapel North partition (leave wide corridors flanking staircase at X=-3.9 & X=+3.9)
    this.addWallX(-6, 6, -4.2, 0, WALL_H, mats.woodPanel, [
      { center: -3.9, width: 2.6, height: 2.85 },
      { center: 3.9, width: 2.6, height: 2.85 },
    ]);

    // ═══ GRAND CENTRAL STAIRCASE (Y = 0 at Z = 5.2 -> Y = 3.8 at Z = -0.2) ═══
    const stepCount = 19;
    const stairW = STAIR.maxX - STAIR.minX;
    const run = (STAIR.startZ - STAIR.endZ) / stepCount;
    const rise = FLOOR_HEIGHT / stepCount;
    for (let i = 0; i < stepCount; i++) {
      const z = STAIR.startZ - run * (i + 0.5);
      const yTop = rise * (i + 1);
      // Visual step (no collision — Player height snaps smoothly to STAIR ramp!)
      this.addBox(0, 0, z, stairW, yTop, run + 0.04, i % 2 === 0 ? mats.darkTrim : mats.carpet, false, true);
    }
    // Side stair guard walls / banisters (prevents falling off staircase sides)
    this.addBox(STAIR.minX - 0.14, 0, 2.5, 0.24, FLOOR_HEIGHT + 0.9, 5.5, mats.darkTrim, true);
    this.addBox(STAIR.maxX + 0.14, 0, 2.5, 0.24, FLOOR_HEIGHT + 0.9, 5.5, mats.darkTrim, true);

    // ═══ SECOND FLOOR SLABS & CEILINGS (Y = 3.8) ═══
    // Ground-floor ceilings outside Grand Foyer atrium
    this.addFloorSlab(-18, -6, -9, 9, FLOOR_HEIGHT, mats.parquet, 0.24);     // 2F Master Bedroom floor
    this.addFloorSlab(6, 18, -9, 9, FLOOR_HEIGHT, mats.planks, 0.24);        // 2F Infirmary floor
    this.addFloorSlab(-18, -6, -18, -9, FLOOR_HEIGHT, mats.ceiling, 0.24);   // Lab ceiling
    this.addFloorSlab(6, 18, -18, -9, FLOOR_HEIGHT, mats.ceiling, 0.24);     // Cellar ceiling
    this.addFloorSlab(-6, 6, -18, -4.2, FLOOR_HEIGHT, mats.ceiling, 0.24);   // Chapel ceiling

    // 2F Mezzanine Balcony walkways overlooking the Grand Foyer atrium
    this.addFloorSlab(-6, 6, -4.2, -0.2, FLOOR_HEIGHT, mats.planks, 0.24);   // North landing behind stairs
    this.addFloorSlab(-6, -3.8, -0.2, 6.2, FLOOR_HEIGHT, mats.planks, 0.24); // West balcony walkway
    this.addFloorSlab(3.8, 6, -0.2, 6.2, FLOOR_HEIGHT, mats.planks, 0.24);   // East balcony walkway

    // Mezzanine safety balustrades overlooking Grand Foyer atrium
    this.addBox(-3.8, FLOOR_HEIGHT, 3.0, 0.2, 1.15, 6.4, mats.darkTrim, true);
    this.addBox(3.8, FLOOR_HEIGHT, 3.0, 0.2, 1.15, 6.4, mats.darkTrim, true);
    this.addBox(-4.9, FLOOR_HEIGHT, 6.1, 2.2, 1.15, 0.2, mats.darkTrim, true);
    this.addBox(4.9, FLOOR_HEIGHT, 6.1, 2.2, 1.15, 0.2, mats.darkTrim, true);
    this.addBox(-2.75, FLOOR_HEIGHT, -0.2, 2.1, 1.15, 0.2, mats.darkTrim, true);
    this.addBox(2.75, FLOOR_HEIGHT, -0.2, 2.1, 1.15, 0.2, mats.darkTrim, true);

    // ═══ SECOND FLOOR WALLS (Y = 3.8 .. 7.3) ═══
    const y2 = FLOOR_HEIGHT;
    // Outer 2F facade matching manor footprint
    this.addWallX(-18, 18, 9.8, y2, UPPER_WALL_H, mats.extBrick, [], 0.42);
    this.addWallX(-18, 18, -9.0, y2, UPPER_WALL_H, mats.extBrick, [], 0.42);
    this.addWallZ(-9.0, 9.8, -18, y2, UPPER_WALL_H, mats.extBrick, [], 0.42);
    this.addWallZ(-9.0, 9.8, 18, y2, UPPER_WALL_H, mats.extBrick, [], 0.42);
    this.addWallX(-6, 6, -4.2, y2, UPPER_WALL_H, mats.woodPanel, [], 0.34);

    // Two doors per wing on 2F (creates exciting chase loops!)
    this.addWallZ(-9.0, 9.8, -6, y2, UPPER_WALL_H, mats.woodPanel, [
      { center: -2.2, width: 2.1, height: 2.6 },
      { center: 3.2, width: 2.1, height: 2.6 },
    ]);
    this.addWallZ(-9.0, 9.8, 6, y2, UPPER_WALL_H, mats.plaster, [
      { center: -2.2, width: 2.1, height: 2.6 },
      { center: 3.2, width: 2.1, height: 2.6 },
    ]);

    // Upper ceiling slab capping full second story (double-height atrium roof at Y = 7.3)
    this.addFloorSlab(-18.3, 18.3, -9.4, 10.2, y2 + UPPER_WALL_H, mats.ceiling, 0.25);

    // Glowing Gothic Exterior Facade Windows (front South face Z = 10.05)
    const addWindow = (x, y, w, h, mat) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.32, h + 0.32, 0.16), mats.darkTrim);
      frame.position.set(x, y, 10.25);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      glass.position.set(x, y, 10.35);
      this.group.add(frame, glass);
    };
    for (const wx of [-14.2, -9.8, 9.8, 14.2]) {
      addWindow(wx, 2.1, 1.5, 2.3, mats.glowAmber);
      addWindow(wx, 5.65, 1.4, 2.1, mats.glowAmber);
      // Dark gothic cross mullions
      const barV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.15, 0.08), mats.darkTrim);
      barV.position.set(wx, 5.65, 10.38);
      const barH = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.08), mats.darkTrim);
      barH.position.set(wx, 5.65, 10.38);
      this.group.add(barV, barH);
    }
    // Tall Grand Foyer cathedral window over main entrance
    addWindow(0, 5.75, 2.8, 2.6, mats.glowAmber);
    const fBarV = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.65, 0.08), mats.darkTrim);
    fBarV.position.set(0, 5.75, 10.38);
    const fBarH = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.1, 0.08), mats.darkTrim);
    fBarH.position.set(0, 5.75, 10.38);
    this.group.add(fBarV, fBarH);

    // Front stone porch deck & columns framing the grand doorway
    this.addBox(0, 0, 11.4, 6.2, 0.12, 2.8, mats.cobble, false);
    this.addBox(-2.9, 0, 12.6, 0.52, 4.1, 0.52, mats.extBrick, true);
    this.addBox(2.9, 0, 12.6, 0.52, 4.1, 0.52, mats.extBrick, true);
    this.addBox(0, 3.85, 11.4, 6.6, 0.38, 3.2, mats.slate, false);

    // Drawing Parlor fireplace hearth + glowing embers
    this.addBox(17.2, 0, 5.0, 1.2, 2.0, 2.8, mats.cryptBrick, true);
    const emberBox = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.32, 1.2), mats.ember);
    emberBox.position.set(16.65, 0.22, 5.0);
    this.group.add(emberBox);
  }

  buildRoofAndTowers(mats) {
    // Symmetrical double-pitched Gothic roof cleanly above Y = 7.35 (ZERO clipping into Foyer ceiling!)
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-18.6, 0);
    gableShape.lineTo(0, 6.2);
    gableShape.lineTo(18.6, 0);
    gableShape.closePath();

    const mainRoofGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 19.6, bevelEnabled: false });
    const mainRoof = new THREE.Mesh(mainRoofGeo, mats.slate);
    mainRoof.position.set(0, 7.35, -9.4);
    mainRoof.castShadow = true;
    mainRoof.receiveShadow = true;
    this.group.add(mainRoof);

    // Rear lower wing roof capping ground-floor North rooms (Z: -18.4 .. -9.2, Y = 3.95)
    const wingShape = new THREE.Shape();
    wingShape.moveTo(-18.4, 0);
    wingShape.lineTo(0, 3.4);
    wingShape.lineTo(18.4, 0);
    wingShape.closePath();
    const rearRoofGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 9.2, bevelEnabled: false });
    const rearRoof = new THREE.Mesh(rearRoofGeo, mats.slate);
    rearRoof.position.set(0, 3.92, -18.4);
    rearRoof.castShadow = true;
    this.group.add(rearRoof);

    // Front central entrance gable dormer facing the South Gate
    const dormerShape = new THREE.Shape();
    dormerShape.moveTo(-6.2, 0);
    dormerShape.lineTo(0, 4.4);
    dormerShape.lineTo(6.2, 0);
    dormerShape.closePath();
    const dormerGeo = new THREE.ExtrudeGeometry(dormerShape, { depth: 7.5, bevelEnabled: false });
    const dormer = new THREE.Mesh(dormerGeo, mats.slate);
    dormer.position.set(0, 7.38, 3.0);
    dormer.castShadow = true;
    this.group.add(dormer);

    // Twin towering Gothic corner turrets (West & East front corners)
    for (const tx of [-18.2, 18.2]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.8, 12.2, 10), mats.extBrick);
      tower.position.set(tx, 6.1, 9.6);
      tower.castShadow = true;
      tower.receiveShadow = true;
      this.group.add(tower);

      const spire = new THREE.Mesh(new THREE.ConeGeometry(3.15, 6.2, 10), mats.slate);
      spire.position.set(tx, 15.2, 9.6);
      spire.castShadow = true;
      this.group.add(spire);

      // Glowing turret slit window
      const slit = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.3), mats.glowAmber);
      slit.position.set(tx, 9.6, 12.22);
      this.group.add(slit);
    }

    // Tall brick chimneys
    for (const cx of [-9.5, 9.5]) {
      const ch = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.8, 1.1), mats.cryptBrick);
      ch.position.set(cx, 12.6, -2.5);
      ch.castShadow = true;
      this.group.add(ch);
    }
  }

  buildDriftingMist() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    g.addColorStop(0.0, 'rgba(130, 158, 192, 0.24)');
    g.addColorStop(0.55, 'rgba(92, 118, 148, 0.09)');
    g.addColorStop(1.0, 'rgba(55, 76, 102, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);

    for (let i = 0; i < 28; i++) {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.34 + Math.random() * 0.22 })
      );
      const bx = -28 + Math.random() * 58;
      const bz = -14 + Math.random() * 42;
      const by = 0.7 + Math.random() * 1.1;
      // Keep heavy fog lighter inside the manor center
      if (bx > -16 && bx < 16 && bz > -15 && bz < 9) continue;
      s.position.set(bx, by, bz);
      const sz = 6.5 + Math.random() * 5.5;
      s.scale.set(sz * 1.4, sz * 0.55, 1);
      this.group.add(s);
      this.mistSprites.push({ s, bx, by, bz, sp: 0.18 + Math.random() * 0.25, ph: Math.random() * 6.28 });
    }
  }

  async place(url, opts, collideRadius = 0, tintMult = 1.0) {
    const obj = await this.assets.spawn(url, opts);
    if (!obj) return null;
    if (tintMult < 0.99) {
      obj.traverse((o) => {
        if (!o.isMesh) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        o.material = mats.length === 1 ? mats[0].clone() : mats.map((m) => m.clone());
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (m?.color) m.color.multiplyScalar(tintMult);
          m.roughness = Math.max(m.roughness ?? 0.85, 0.82);
        }
      });
    }
    this.group.add(obj);
    if (collideRadius > 0) {
      const [x, y, z] = opts.pos || [0, 0, 0];
      this.colliders.push(
        new THREE.Box3().setFromCenterAndSize(
          new THREE.Vector3(x, y + 1.0, z),
          new THREE.Vector3(collideRadius * 2, 2.2, collideRadius * 2)
        )
      );
    }
    return obj;
  }

  async populateExterior() {
    const jobs = [
      // Grand Estate Gate leaves swung wide open
      this.place('/models/exterior/large_iron_gate/large_iron_gate.gltf', { size: 3.4, pos: [-3.2, 0, 22.0], rotY: -1.1 }),
      this.place('/models/exterior/large_iron_gate/large_iron_gate.gltf', { size: 3.4, pos: [3.2, 0, 22.0], rotY: Math.PI + 1.1 }),

      // Grand front entrance double doors swung open
      this.place('/models/exterior/large_castle_door/large_castle_door.gltf', { size: 3.15, pos: [-1.8, 0, 10.1], rotY: -1.25 }),
      this.place('/models/exterior/large_castle_door/large_castle_door.gltf', { size: 3.15, pos: [1.8, 0, 10.1], rotY: Math.PI + 1.25 }),

      // Custom Blender 3-Tier Gothic Courtyard Fountain & Poly Haven Gothic Statues
      this.place('/models/exterior/fountain_gothic.glb', { size: 5.0, axis: 'max', pos: [0, 0, 16.0] }, 2.15),
      this.place('/models/exterior/gothic_statue/gothic_statue.gltf', { size: 2.5, pos: [-5.4, 0, 12.6], rotY: 0.4 }, 0.55),
      this.place('/models/exterior/gothic_statue/gothic_statue.gltf', { size: 2.5, pos: [5.4, 0, 12.6], rotY: -0.4 }, 0.55),

      // Custom Blender Gothic Wrought-Iron Lantern Posts (with glowing amber leaded glass)
      this.place('/models/exterior/gothic_lantern_post.glb', { size: 4.3, pos: [-4.6, 0, 23.0] }, 0.25),
      this.place('/models/exterior/gothic_lantern_post.glb', { size: 4.3, pos: [4.6, 0, 23.0] }, 0.25),
      this.place('/models/exterior/gothic_lantern_post.glb', { size: 4.3, pos: [-9.0, 0, 16.0] }, 0.25),
      this.place('/models/exterior/gothic_lantern_post.glb', { size: 4.3, pos: [9.0, 0, 16.0] }, 0.25),
      this.place('/models/exterior/gothic_lantern_post.glb', { size: 4.0, pos: [22.0, 0, 14.5] }, 0.22),
      this.place('/models/exterior/gothic_lantern_post.glb', { size: 4.0, pos: [-23.0, 0, 6.0] }, 0.22),

      // Custom Blender gnarled Dead Manor Trees framing the estate
      this.place('/models/exterior/dead_manor_tree.glb', { size: 9.2, pos: [-15.5, 0, 18.2], rotY: 0.8 }, 0.65),
      this.place('/models/exterior/dead_manor_tree.glb', { size: 9.6, pos: [15.5, 0, 18.5], rotY: 2.5 }, 0.65),
      this.place('/models/exterior/dead_manor_tree.glb', { size: 8.6, pos: [-17.0, 0, 27.5], rotY: 1.3 }),
      this.place('/models/exterior/dead_manor_tree.glb', { size: 8.8, pos: [17.0, 0, 27.8], rotY: 3.7 }),
      this.place('/models/exterior/pine-1.glb', { size: 10.5, pos: [-21.5, 0, 25.5] }, 0, 0.52),
      this.place('/models/exterior/pine-2.glb', { size: 11.2, pos: [21.5, 0, 25.8], rotY: 1.2 }, 0, 0.52),

      // Graveyard Arch Gate & Benches
      this.place('/models/exterior/arch-gate.glb', { size: 4.2, pos: [18.4, 0, 15.0], rotY: Math.PI / 2 }),
      this.place('/models/exterior/bench-damaged.glb', { size: 0.9, pos: [-6.5, 0, 18.8], rotY: 0.2 }, 0.55),
      this.place('/models/exterior/bench-damaged.glb', { size: 0.9, pos: [24.2, 0, 6.8], rotY: -Math.PI / 2 }, 0.55),
      this.place('/models/exterior/shrine-candles.glb', { size: 1.15, pos: [-26.0, 0, 1.5], rotY: 0.8 }),
    ];

    // Graveyard Iron Fencing separating Courtyard / Graveyard
    for (const fz of [2.5, 6.0, 9.5, 19.0]) {
      jobs.push(this.place('/models/exterior/iron-fence.glb', { size: 2.1, pos: [18.4, 0, fz], rotY: Math.PI / 2 }));
    }
    jobs.push(this.place('/models/exterior/iron-fence-damaged.glb', { size: 2.1, pos: [18.4, 0, -2.0], rotY: Math.PI / 2 }));

    // Graveyard Gravestones (5 distinct free GLB designs!)
    const gTypes = [
      '/models/exterior/gravestone-cross.glb',
      '/models/exterior/gravestone-cross-large.glb',
      '/models/exterior/gravestone-broken.glb',
      '/models/exterior/gravestone-decorative.glb',
      '/models/exterior/gravestone-round.glb',
    ];
    let gi = 0;
    for (const gx of [25.0, 28.2, 31.4]) {
      for (const gz of [16.5, 12.2, 7.6, 3.0, -1.6]) {
        const url = gTypes[gi % gTypes.length];
        jobs.push(this.place(url, {
          size: gi % 3 === 0 ? 1.55 : 1.25,
          pos: [gx + (Math.random() - 0.5) * 0.5, 0, gz + (Math.random() - 0.5) * 0.5],
          rotY: -Math.PI / 2 + (Math.random() - 0.5) * 0.25,
        }, 0, 0.46));
        gi++;
      }
    }

    // West Forest & Graveyard perimeter trees / boulders
    const forestTrees = [
      [-23, 16], [-29, 14], [-25, 8], [-31, 4], [-23, -3], [-30, -9], [-24, -14],
      [31, 18], [32, -16], [20, -16],
    ];
    forestTrees.forEach(([tx, tz], i) => {
      const url = i % 3 === 0
        ? (i % 2 === 0 ? '/models/exterior/pine-1.glb' : '/models/exterior/pine-2.glb')
        : '/models/exterior/dead_manor_tree.glb';
      jobs.push(this.place(url, { size: 8.5 + (i % 3) * 1.4, pos: [tx, 0, tz], rotY: i * 1.15 }, 0.45, url.includes('pine') ? 0.48 : 1.0));
    });

    for (const [bx, bz, bs] of [[-21, 12, 1.3], [-28, -4, 1.9], [28, 18, 1.4], [-13, 12, 1.0]]) {
      jobs.push(this.place('/models/exterior/boulder_01/boulder_01.gltf', { size: bs, pos: [bx, 0, bz], rotY: bx }));
    }

    await Promise.all(jobs);
  }

  async populateInterior() {
    const F = FLOOR_HEIGHT;
    const jobs = [
      // ── GRAND FOYER (X:-6..6, Z:0..10) ──
      this.place('/models/furniture/Chandelier_01/Chandelier_01.gltf', { size: 1.55, pos: [0, 5.2, 5.8], castShadow: false }),
      this.place('/models/furniture/vintage_grandfather_clock_01/vintage_grandfather_clock_01.gltf', { size: 2.35, pos: [-4.6, 0, 8.8], rotY: 0.4 }, 0.42),
      this.place('/models/furniture/ClassicConsole_01/ClassicConsole_01.gltf', { size: 0.88, pos: [4.2, 0, 9.0], rotY: Math.PI }, 0.45),
      this.place('/models/props/marble_bust_01/marble_bust_01.gltf', { size: 0.56, pos: [4.2, 0.88, 9.0], rotY: Math.PI }),
      this.place('/models/props/ornate_mirror_01/ornate_mirror_01.gltf', { size: 1.5, pos: [4.2, 1.55, 9.72], rotY: Math.PI }),
      this.place('/models/props/fancy_picture_frame_01/fancy_picture_frame_01.gltf', { size: 1.25, pos: [-5.78, 1.7, 2.2], rotY: Math.PI / 2 }),
      this.place('/models/props/cobweb.glb', { size: 1.15, pos: [-5.3, 3.0, 9.2], rotY: 0.8, castShadow: false }),
      this.place('/models/props/cobweb.glb', { size: 1.15, pos: [5.3, 3.0, 9.2], rotY: -0.8, castShadow: false }),

      // ── GRAND BANQUET / DINING HALL (X:-18..-6, Z:0..10) ──
      this.place('/models/furniture/dining_table/dining_table.gltf', { size: 0.82, pos: [-12.0, 0, 5.0] }, 0.9),
      this.place('/models/furniture/dining_chair_02/dining_chair_02.gltf', { size: 0.95, pos: [-13.3, 0, 4.1], rotY: Math.PI / 2 }),
      this.place('/models/furniture/dining_chair_02/dining_chair_02.gltf', { size: 0.95, pos: [-13.3, 0, 5.9], rotY: Math.PI / 2 }),
      this.place('/models/furniture/dining_chair_02/dining_chair_02.gltf', { size: 0.95, pos: [-10.7, 0, 4.1], rotY: -Math.PI / 2 }),
      this.place('/models/furniture/dining_chair_02/dining_chair_02.gltf', { size: 0.95, pos: [-10.7, 0, 5.9], rotY: -Math.PI / 2 }),
      this.place('/models/furniture/lantern_chandelier_01/lantern_chandelier_01.gltf', { size: 1.1, pos: [-12.0, 2.45, 5.0], castShadow: false }),
      this.place('/models/props/brass_candleholders/brass_candleholders.gltf', { size: 0.42, pos: [-12.0, 0.82, 5.0] }),
      this.place('/models/props/bull_head/bull_head.gltf', { size: 1.05, pos: [-17.65, 2.2, 5.0], rotY: Math.PI / 2 }),
      this.place('/models/furniture/ClassicConsole_01/ClassicConsole_01.gltf', { size: 0.88, pos: [-15.2, 0, 8.6], rotY: Math.PI }, 0.45),

      // ── SERVANTS' KITCHEN (X:-18..-6, Z:-9..0) ──
      this.place('/models/furniture/wooden_bookshelf_worn/wooden_bookshelf_worn.gltf', { size: 2.1, pos: [-16.9, 0, -4.5], rotY: Math.PI / 2 }, 0.5),
      this.place('/models/props/wine_barrel_01/wine_barrel_01.gltf', { size: 0.95, pos: [-8.2, 0, -7.2] }, 0.45),
      this.place('/models/props/wooden_crate_01/wooden_crate_01.gltf', { size: 0.72, pos: [-15.2, 0, -6.2] }, 0.45),
      this.place('/models/props/vintage_oil_lamp/vintage_oil_lamp.gltf', { size: 0.42, pos: [-15.2, 0.72, -6.2] }),
      this.place('/models/props/caged_hanging_light/caged_hanging_light.gltf', { size: 0.65, pos: [-12.0, 2.9, -4.5], castShadow: false }),
      this.place('/models/props/radio.glb', { size: 0.35, pos: [-8.2, 0.95, -7.2], rotY: 0.7 }),

      // ── ALCHEMY LAB & MORGUE (X:-18..-6, Z:-18..-9) ──
      this.place('/models/props/chemistry_set/chemistry_set.gltf', { size: 0.62, pos: [-14.2, 0.72, -14.8] }),
      this.place('/models/props/wooden_crate_01/wooden_crate_01.gltf', { size: 0.72, pos: [-14.2, 0, -14.8] }, 0.5),
      this.place('/models/furniture/old_bed_frame/old_bed_frame.gltf', { size: 1.0, pos: [-15.5, 0, -11.5], rotY: Math.PI / 2 }, 0.75),
      this.place('/models/furniture/wheelchair_01/wheelchair_01.gltf', { size: 1.05, pos: [-9.2, 0, -14.5], rotY: -0.6 }, 0.5),
      this.place('/models/props/vintage_crutches_01/vintage_crutches_01.gltf', { size: 1.25, pos: [-16.6, 0, -16.8], rotY: 0.4 }),
      this.place('/models/props/cage-small.glb', { size: 1.3, pos: [-8.2, 0, -16.4] }, 0.5),
      this.place('/models/props/chain-coil.glb', { size: 0.55, pos: [-11.5, 0, -16.2] }),
      this.place('/models/props/skull-candle.glb', { size: 0.45, pos: [-14.2, 0.72, -15.2] }),
      this.place('/models/props/caged_hanging_light/caged_hanging_light.gltf', { size: 0.65, pos: [-12.0, 2.9, -13.5], castShadow: false }),

      // ── RITUAL CHAPEL (X:-6..6, Z:-18..-4) ──
      this.place('/models/props/gothic_sarcophagus.glb', { size: 1.22, pos: [0, 0, -15.5], rotY: Math.PI / 2 }, 0.9),
      this.place('/models/props/candle-stick-stand.glb', { size: 1.48, pos: [-2.4, 0, -14.5] }),
      this.place('/models/props/candle-stick-stand.glb', { size: 1.48, pos: [2.4, 0, -14.5] }),
      this.place('/models/props/candle-stick-stand.glb', { size: 1.48, pos: [-2.4, 0, -9.8] }),
      this.place('/models/props/candle-stick-stand.glb', { size: 1.48, pos: [2.4, 0, -9.8] }),
      this.place('/models/props/ribcage.glb', { size: 0.58, pos: [0, 1.22, -15.5] }),
      this.place('/models/props/skull-candle.glb', { size: 0.45, pos: [-1.8, 0, -16.2] }),
      this.place('/models/furniture/lantern_chandelier_01/lantern_chandelier_01.gltf', { size: 1.15, pos: [0, 2.55, -11.5], castShadow: false }),
      this.place('/models/props/cobweb.glb', { size: 1.2, pos: [-5.1, 2.9, -17.1], rotY: 0.8, castShadow: false }),

      // ── DRAWING PARLOR (X:6..18, Z:0..10) ──
      this.place('/models/furniture/Sofa_01/Sofa_01.gltf', { size: 0.95, pos: [11.5, 0, 5.0], rotY: Math.PI / 2 }, 0.85),
      this.place('/models/furniture/gothic_coffee_table/gothic_coffee_table.gltf', { size: 0.56, pos: [13.8, 0, 5.0] }, 0.55),
      this.place('/models/furniture/ArmChair_01/ArmChair_01.gltf', { size: 0.92, pos: [13.8, 0, 7.6], rotY: Math.PI }, 0.55),
      this.place('/models/furniture/Rockingchair_01/Rockingchair_01.gltf', { size: 1.05, pos: [13.8, 0, 2.4], rotY: 0.3 }, 0.48),
      this.place('/models/props/mantel_clock_01/mantel_clock_01.gltf', { size: 0.42, pos: [16.9, 2.0, 5.0], rotY: -Math.PI / 2 }),
      this.place('/models/props/fancy_picture_frame_01/fancy_picture_frame_01.gltf', { size: 1.3, pos: [16.58, 2.55, 5.0], rotY: -Math.PI / 2 }),

      // ── GRAND LIBRARY (X:6..18, Z:-9..0) ──
      this.place('/models/furniture/wooden_bookshelf_worn/wooden_bookshelf_worn.gltf', { size: 2.35, pos: [10.0, 0, -2.5], rotY: Math.PI / 2 }, 0.5),
      this.place('/models/furniture/wooden_bookshelf_worn/wooden_bookshelf_worn.gltf', { size: 2.35, pos: [10.0, 0, -6.5], rotY: Math.PI / 2 }, 0.5),
      this.place('/models/furniture/wooden_bookshelf_worn/wooden_bookshelf_worn.gltf', { size: 2.35, pos: [16.8, 0, -3.5], rotY: -Math.PI / 2 }, 0.5),
      this.place('/models/furniture/GothicCabinet_01/GothicCabinet_01.gltf', { size: 2.15, pos: [16.8, 0, -6.8], rotY: -Math.PI / 2 }, 0.55),
      this.place('/models/props/wooden_crate_01/wooden_crate_01.gltf', { size: 0.72, pos: [14.8, 0, -5.8] }, 0.45),
      this.place('/models/props/book_encyclopedia_set_01/book_encyclopedia_set_01.gltf', { size: 0.34, pos: [14.8, 0.72, -5.8] }),
      this.place('/models/props/brass_candleholders/brass_candleholders.gltf', { size: 0.44, pos: [14.6, 0.72, -5.5] }),
      this.place('/models/furniture/lantern_chandelier_01/lantern_chandelier_01.gltf', { size: 1.05, pos: [12.5, 2.55, -4.5], castShadow: false }),

      // ── WINE CELLAR & VAULT (X:6..18, Z:-18..-9) ──
      this.place('/models/props/wine_barrel_01/wine_barrel_01.gltf', { size: 1.05, pos: [9.0, 0, -16.4] }, 0.45),
      this.place('/models/props/wine_barrel_01/wine_barrel_01.gltf', { size: 1.05, pos: [10.3, 0, -16.4] }, 0.45),
      this.place('/models/props/treasure_chest/treasure_chest.gltf', { size: 0.85, pos: [14.8, 0, -16.5], rotY: 0 }, 0.55),
      this.place('/models/props/wooden_crate_01/wooden_crate_01.gltf', { size: 0.78, pos: [14.5, 0, -15.0] }, 0.45),
      this.place('/models/props/bear-trap-open.glb', { size: 0.25, pos: [11.8, 0, -12.0] }),
      this.place('/models/props/skull.glb', { size: 0.32, pos: [14.8, 0.85, -16.5] }),
      this.place('/models/props/caged_hanging_light/caged_hanging_light.gltf', { size: 0.65, pos: [12.0, 2.9, -13.5], castShadow: false }),

      // ── BLACKWOOD CRYPT INTERIOR (X:22..31, Z:-14.5..-5.5) ──
      this.place('/models/props/gothic_sarcophagus.glb', { size: 1.22, pos: [26.5, 0, -11.5], rotY: Math.PI / 2 }, 0.95),
      this.place('/models/props/candle-stick-stand.glb', { size: 1.48, pos: [24.0, 0, -12.5] }),
      this.place('/models/props/candle-stick-stand.glb', { size: 1.48, pos: [29.0, 0, -12.5] }),
      this.place('/models/props/skull-candle.glb', { size: 0.46, pos: [23.8, 0, -8.8] }),
      this.place('/models/props/skull-candle.glb', { size: 0.46, pos: [29.2, 0, -8.8] }),
      this.place('/models/props/ribcage.glb', { size: 0.58, pos: [26.5, 1.22, -11.5] }),

      // ── 2F MASTER GOTHIC BEDROOM (X:-18..-6, Z:-9..9, Y=3.8) ──
      this.place('/models/furniture/GothicBed_01/GothicBed_01.gltf', { size: 2.35, pos: [-14.8, F, 0.0], rotY: Math.PI / 2 }, 1.05),
      this.place('/models/furniture/GothicCabinet_01/GothicCabinet_01.gltf', { size: 2.15, pos: [-16.6, F, -5.8], rotY: Math.PI / 2 }, 0.55),
      this.place('/models/furniture/GothicCommode_01/GothicCommode_01.gltf', { size: 1.05, pos: [-14.8, F, -5.8], rotY: 0 }, 0.5),
      this.place('/models/furniture/ClassicNightstand_01/ClassicNightstand_01.gltf', { size: 0.68, pos: [-14.8, F, 2.2] }),
      this.place('/models/furniture/Rockingchair_01/Rockingchair_01.gltf', { size: 1.02, pos: [-10.0, F, 6.2], rotY: -2.4 }, 0.45),
      this.place('/models/props/ornate_mirror_01/ornate_mirror_01.gltf', { size: 1.45, pos: [-14.8, F + 1.65, -8.72] }),
      this.place('/models/props/Lantern_01/Lantern_01.gltf', { size: 0.42, pos: [-14.8, F + 0.68, 2.2] }),

      // ── 2F ASYLUM INFIRMARY (X:6..18, Z:-9..9, Y=3.8) ──
      this.place('/models/furniture/old_bed_frame/old_bed_frame.gltf', { size: 1.0, pos: [14.5, F, -5.5], rotY: -Math.PI / 2 }, 0.75),
      this.place('/models/furniture/old_bed_frame/old_bed_frame.gltf', { size: 1.0, pos: [14.5, F, 0.2], rotY: -Math.PI / 2 }, 0.75),
      this.place('/models/furniture/old_bed_frame/old_bed_frame.gltf', { size: 1.0, pos: [14.5, F, 5.8], rotY: -Math.PI / 2 }, 0.75),
      this.place('/models/furniture/wheelchair_01/wheelchair_01.gltf', { size: 1.05, pos: [10.0, F, -3.5], rotY: 2.2 }, 0.5),
      this.place('/models/furniture/wheelchair_01/wheelchair_01.gltf', { size: 1.05, pos: [10.5, F, 5.5], rotY: -1.4 }, 0.5),
      this.place('/models/props/vintage_crutches_01/vintage_crutches_01.gltf', { size: 1.25, pos: [17.0, F, 3.0], rotY: -0.5 }),
      this.place('/models/props/caged_hanging_light/caged_hanging_light.gltf', { size: 0.65, pos: [12.0, F + 2.75, 0], castShadow: false }),
      this.place('/models/props/cobweb.glb', { size: 1.15, pos: [17.0, F + 2.7, 8.8], rotY: -0.7, castShadow: false }),

      // ── 2F MEZZANINE GALLERY DECOR ──
      this.place('/models/props/fancy_picture_frame_01/fancy_picture_frame_01.gltf', { size: 1.45, pos: [0, F + 1.8, -3.95] }),
      this.place('/models/props/candle-stick-stand.glb', { size: 1.4, pos: [-2.6, F, -3.3] }),
      this.place('/models/props/candle-stick-stand.glb', { size: 1.4, pos: [2.6, F, -3.3] }),
    ];

    await Promise.all(jobs);
  }

  async spawnBats() {
    const gltf = await this.assets.loadGLTF('/models/entities/bat.glb');
    if (!gltf) return;
    for (let i = 0; i < 6; i++) {
      const m = gltf.scene.clone(true);
      m.scale.setScalar(0.45);
      const mixer = new THREE.AnimationMixer(m);
      if (gltf.animations?.length) {
        const clip = gltf.animations.find((a) => /fly/i.test(a.name)) || gltf.animations[0];
        mixer.clipAction(clip).play();
      }
      this.mixers.push(mixer);
      this.group.add(m);
      this.bats.push({
        mesh: m,
        cx: i < 3 ? 25 : 0,
        cz: i < 3 ? -4 : 10,
        rx: 7 + (i % 3) * 3,
        rz: 6 + (i % 2) * 3,
        y: 8.5 + (i % 3) * 2.2,
        speed: 0.45 + (i % 3) * 0.14,
        phase: i * 1.15,
      });
    }
  }

  update(dt, time) {
    // Drifting ground mist
    for (const m of this.mistSprites) {
      m.s.position.x = m.bx + Math.sin(time * m.sp + m.ph) * 2.1;
      m.s.position.y = m.by + Math.cos(time * m.sp * 0.6 + m.ph) * 0.18;
      m.s.position.z = m.bz + Math.sin(time * m.sp * 0.5 + m.ph) * 1.2;
    }

    // Flickering practical lights
    for (const f of this.flickerLights) {
      if (Math.random() < f.chance) {
        f.light.intensity = f.base * (0.28 + Math.random() * 0.35);
      } else {
        f.light.intensity = f.base + Math.sin(time * f.speed) * (f.base * 0.08);
      }
    }

    // Circling animated bats
    for (const mx of this.mixers) mx.update(dt);
    for (const b of this.bats) {
      const a = time * b.speed + b.phase;
      const x = b.cx + Math.cos(a) * b.rx;
      const z = b.cz + Math.sin(a) * b.rz;
      const y = b.y + Math.sin(a * 2.2) * 0.6;
      const nx = b.cx + Math.cos(a + 0.05) * b.rx;
      const nz = b.cz + Math.sin(a + 0.05) * b.rz;
      b.mesh.position.set(x, y, z);
      b.mesh.lookAt(nx, y, nz);
    }

    // Lightning & Thunder cycle
    this.lightningTimer -= dt;
    if (this.lightningTimer <= 0) {
      this.lightningFlash = 1.0;
      this.lightningSecond = Math.random() < 0.65;
      if (this.audio) this.audio.playThunder(0.9);
      this.lightningTimer = 16 + Math.random() * 20;
    }
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.7);
      if (this.lightningSecond && this.lightningFlash < 0.3 && this.lightningFlash > 0.12) {
        this.lightningFlash = 0.85;
        this.lightningSecond = false;
      }
      this.lightningLight.intensity = this.lightningFlash * 5.0;
      this.scene.background.setRGB(
        0.047 + this.lightningFlash * 0.22,
        0.086 + this.lightningFlash * 0.25,
        0.157 + this.lightningFlash * 0.32
      );
    } else if (this.lightningLight.intensity !== 0) {
      this.lightningLight.intensity = 0;
      this.scene.background.setHex(0x0c1628);
    }
  }
}
