import * as THREE from 'three';

function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Generates rich hardwood floor planks with staggered joints, grain, knots, and bevels
function createHardwoodTextures(type = 'oak') {
  const w = 1024;
  const h = 1024;
  const diffCanvas = createCanvas(w, h);
  const diffCtx = diffCanvas.getContext('2d');
  const bumpCanvas = createCanvas(w, h);
  const bumpCtx = bumpCanvas.getContext('2d');

  // Palette selection
  const palettes = {
    oak: {
      base: '#6a4d33',
      planks: ['#78563a', '#6d4c31', '#856041', '#5e3f26', '#725036', '#64442a'],
      grain: 'rgba(40, 24, 12, 0.28)',
      highlight: 'rgba(210, 175, 135, 0.35)',
    },
    walnut: {
      base: '#453327',
      planks: ['#4e392b', '#412e21', '#543f30', '#3b291d', '#493527', '#3f2c20'],
      grain: 'rgba(25, 15, 8, 0.32)',
      highlight: 'rgba(165, 130, 100, 0.3)',
    },
    amber: {
      base: '#735233',
      planks: ['#805c3a', '#755332', '#8c6540', '#694729', '#7a5737', '#6e4c2c'],
      grain: 'rgba(45, 25, 10, 0.25)',
      highlight: 'rgba(225, 190, 145, 0.35)',
    },
  };

  const pal = palettes[type] || palettes.oak;

  // Background
  diffCtx.fillStyle = pal.base;
  diffCtx.fillRect(0, 0, w, h);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, w, h);

  const numRows = 10;
  const rowH = h / numRows;

  for (let r = 0; r < numRows; r++) {
    const y = r * rowH;
    // Staggered planks per row
    const numPlanks = 4;
    const offset = (r % 2) * (w / (numPlanks * 2)) + (r % 3) * 35;

    for (let p = -1; p <= numPlanks + 1; p++) {
      const plankW = w / numPlanks;
      const px = p * plankW + (offset % plankW);

      // Plank color
      const pColor = pal.planks[(r * 5 + p + 10) % pal.planks.length];
      diffCtx.fillStyle = pColor;
      diffCtx.fillRect(px + 2, y + 2, plankW - 4, rowH - 4);

      // Bump height for plank
      bumpCtx.fillStyle = '#999999';
      bumpCtx.fillRect(px + 2, y + 2, plankW - 4, rowH - 4);

      // Wood grain lines
      for (let g = 0; g < 18; g++) {
        const gy = y + 4 + Math.random() * (rowH - 8);
        diffCtx.strokeStyle = pal.grain;
        diffCtx.lineWidth = 1 + Math.random() * 2;
        diffCtx.beginPath();
        diffCtx.moveTo(px, gy);
        diffCtx.bezierCurveTo(
          px + plankW * 0.33, gy + (Math.random() - 0.5) * 6,
          px + plankW * 0.66, gy + (Math.random() - 0.5) * 6,
          px + plankW, gy
        );
        diffCtx.stroke();
      }

      // Occasional realistic wood knot
      if ((r + p) % 5 === 0) {
        const kx = px + plankW * 0.45;
        const ky = y + rowH * 0.5;
        diffCtx.fillStyle = 'rgba(30, 18, 10, 0.5)';
        diffCtx.beginPath();
        diffCtx.ellipse(kx, ky, 12, 6, 0.1, 0, Math.PI * 2);
        diffCtx.fill();

        // Knot rings
        diffCtx.strokeStyle = 'rgba(40, 22, 10, 0.35)';
        diffCtx.lineWidth = 1.5;
        diffCtx.beginPath();
        diffCtx.ellipse(kx, ky, 22, 12, 0.1, 0, Math.PI * 2);
        diffCtx.stroke();
      }

      // Plank top highlight (bevel reflection)
      diffCtx.fillStyle = pal.highlight;
      diffCtx.fillRect(px + 2, y + 2, plankW - 4, 2);
      diffCtx.fillRect(px + 2, y + 2, 2, rowH - 4);

      // Plank bottom & right dark bevel groove
      diffCtx.fillStyle = '#140c06';
      diffCtx.fillRect(px, y + rowH - 3, plankW, 3);
      diffCtx.fillRect(px + plankW - 3, y, 3, rowH);

      // Bump grooves
      bumpCtx.fillStyle = '#222222';
      bumpCtx.fillRect(px, y + rowH - 3, plankW, 3);
      bumpCtx.fillRect(px + plankW - 3, y, 3, rowH);
    }
  }

  // Seams between rows
  for (let r = 0; r <= numRows; r++) {
    const y = r * rowH;
    diffCtx.fillStyle = '#110a05';
    diffCtx.fillRect(0, y - 2, w, 4);
    bumpCtx.fillStyle = '#111111';
    bumpCtx.fillRect(0, y - 2, w, 4);
  }

  const diffTex = new THREE.CanvasTexture(diffCanvas);
  diffTex.wrapS = THREE.RepeatWrapping;
  diffTex.wrapT = THREE.RepeatWrapping;

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;

  return { diffTex, bumpTex };
}

// Generates checkered or grid tiles with bevels and crisp grout
function createTileTextures(theme = 'kitchen') {
  const w = 1024;
  const h = 1024;
  const diffCanvas = createCanvas(w, h);
  const diffCtx = diffCanvas.getContext('2d');
  const bumpCanvas = createCanvas(w, h);
  const bumpCtx = bumpCanvas.getContext('2d');

  if (theme === 'kitchen') {
    // Checkerboard slate and warm pearl ceramic
    const tileSize = 128;
    const groutColor = '#1e1e22';
    diffCtx.fillStyle = groutColor;
    diffCtx.fillRect(0, 0, w, h);
    bumpCtx.fillStyle = '#222222';
    bumpCtx.fillRect(0, 0, w, h);

    for (let x = 0; x < w; x += tileSize) {
      for (let y = 0; y < h; y += tileSize) {
        const isWhite = ((x / tileSize) + (y / tileSize)) % 2 === 0;
        const baseColor = isWhite ? '#b8b4a8' : '#33363d';
        diffCtx.fillStyle = baseColor;
        diffCtx.fillRect(x + 4, y + 4, tileSize - 8, tileSize - 8);

        bumpCtx.fillStyle = '#aaaaaa';
        bumpCtx.fillRect(x + 4, y + 4, tileSize - 8, tileSize - 8);

        // Tile bevel highlights
        diffCtx.fillStyle = isWhite ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.2)';
        diffCtx.fillRect(x + 4, y + 4, tileSize - 8, 3);
        diffCtx.fillRect(x + 4, y + 4, 3, tileSize - 8);

        // Subtle marble vein/speckle
        diffCtx.fillStyle = isWhite ? 'rgba(140,135,120,0.15)' : 'rgba(20,20,25,0.3)';
        diffCtx.fillRect(x + 15, y + 20, tileSize - 30, 4);
        diffCtx.fillRect(x + 30, y + 50, tileSize - 50, 3);
      }
    }
  } else {
    // Bathroom: Elegant clean aqua-grey glazed tiles
    const tileSize = 64;
    diffCtx.fillStyle = '#1c242a';
    diffCtx.fillRect(0, 0, w, h);
    bumpCtx.fillStyle = '#222222';
    bumpCtx.fillRect(0, 0, w, h);

    for (let x = 0; x < w; x += tileSize) {
      for (let y = 0; y < h; y += tileSize) {
        const shade = ((x + y) % (tileSize * 3) === 0) ? '#4a5d68' : '#3d4e58';
        diffCtx.fillStyle = shade;
        diffCtx.fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);

        bumpCtx.fillStyle = '#999999';
        bumpCtx.fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);

        // Glaze sheen highlight
        diffCtx.fillStyle = 'rgba(255,255,255,0.25)';
        diffCtx.fillRect(x + 2, y + 2, tileSize - 4, 2);
        diffCtx.fillRect(x + 2, y + 2, 2, tileSize - 4);
      }
    }
  }

  const diffTex = new THREE.CanvasTexture(diffCanvas);
  diffTex.wrapS = THREE.RepeatWrapping;
  diffTex.wrapT = THREE.RepeatWrapping;

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;

  return { diffTex, bumpTex };
}

// Generates stone patio paving tiles for balcony
function createStonePatioTextures() {
  const w = 1024;
  const h = 1024;
  const diffCanvas = createCanvas(w, h);
  const diffCtx = diffCanvas.getContext('2d');
  const bumpCanvas = createCanvas(w, h);
  const bumpCtx = bumpCanvas.getContext('2d');

  diffCtx.fillStyle = '#181a1e';
  diffCtx.fillRect(0, 0, w, h);
  bumpCtx.fillStyle = '#202020';
  bumpCtx.fillRect(0, 0, w, h);

  const pSize = 256;
  for (let x = 0; x < w; x += pSize) {
    for (let y = 0; y < h; y += pSize) {
      diffCtx.fillStyle = '#454952';
      diffCtx.fillRect(x + 6, y + 6, pSize - 12, pSize - 12);
      bumpCtx.fillStyle = '#888888';
      bumpCtx.fillRect(x + 6, y + 6, pSize - 12, pSize - 12);

      // Stone texture noise
      for (let i = 0; i < 400; i++) {
        diffCtx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.06)';
        diffCtx.fillRect(x + 6 + Math.random() * (pSize - 14), y + 6 + Math.random() * (pSize - 14), 4, 4);
      }

      // Stone border highlight
      diffCtx.fillStyle = 'rgba(255,255,255,0.2)';
      diffCtx.fillRect(x + 6, y + 6, pSize - 12, 3);
      diffCtx.fillRect(x + 6, y + 6, 3, pSize - 12);
    }
  }

  const diffTex = new THREE.CanvasTexture(diffCanvas);
  diffTex.wrapS = THREE.RepeatWrapping;
  diffTex.wrapT = THREE.RepeatWrapping;
  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;

  return { diffTex, bumpTex };
}

// Generates readable wallpaper / plaster for walls
function createWallTexture(baseColor, accentColor, pattern = 'striped') {
  const w = 512;
  const h = 512;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, w, h);

  if (pattern === 'striped') {
    ctx.fillStyle = accentColor;
    for (let x = 0; x < w; x += 32) {
      ctx.fillRect(x, 0, 12, h);
    }
  }

  // Subtle plaster grunge
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.02)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createWarningSignTexture() {
  const canvas = createCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#8a1c1c';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 16;
  ctx.strokeRect(10, 10, 492, 492);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 58px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KEEP OUT', 256, 170);

  ctx.fillStyle = '#ff3333';
  ctx.font = 'bold 80px sans-serif';
  ctx.fillText('LOCKED', 256, 290);

  ctx.fillStyle = '#cccccc';
  ctx.font = '28px monospace';
  ctx.fillText('DO NOT ENTER', 256, 380);

  return new THREE.CanvasTexture(canvas);
}

function createPaintingTexture(style = 'portrait') {
  const canvas = createCanvas(256, 384);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#15181f';
  ctx.fillRect(0, 0, 256, 384);

  if (style === 'portrait') {
    ctx.fillStyle = '#262330';
    ctx.beginPath();
    ctx.arc(128, 140, 60, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1c1824';
    ctx.beginPath();
    ctx.ellipse(128, 280, 80, 120, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(220, 50, 50, 0.7)';
    ctx.beginPath();
    ctx.arc(110, 135, 5, 0, Math.PI * 2);
    ctx.arc(146, 135, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#222a36';
    ctx.fillRect(0, 200, 256, 184);
    ctx.fillStyle = '#141820';
    ctx.beginPath();
    ctx.moveTo(30, 220);
    ctx.lineTo(80, 120);
    ctx.lineTo(130, 220);
    ctx.fill();
  }

  const grad = ctx.createRadialGradient(128, 192, 50, 128, 192, 190);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.85)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 384);

  return new THREE.CanvasTexture(canvas);
}

export class MaterialLibrary {
  constructor() {
    this.initTextures();
    this.initMaterials();
  }

  initTextures() {
    // 1. Upgraded floors with bump maps & rich tones
    this.livingFloorData = createHardwoodTextures('oak');
    this.livingFloorData.diffTex.repeat.set(4, 4);
    this.livingFloorData.bumpTex.repeat.set(4, 4);

    this.hallwayFloorData = createHardwoodTextures('amber');
    this.hallwayFloorData.diffTex.repeat.set(2, 6);
    this.hallwayFloorData.bumpTex.repeat.set(2, 6);

    this.masterFloorData = createHardwoodTextures('walnut');
    this.masterFloorData.diffTex.repeat.set(4, 4);
    this.masterFloorData.bumpTex.repeat.set(4, 4);

    this.bed2FloorData = createHardwoodTextures('oak');
    this.bed2FloorData.diffTex.repeat.set(3, 3);
    this.bed2FloorData.bumpTex.repeat.set(3, 3);

    this.kitchenTileData = createTileTextures('kitchen');
    this.kitchenTileData.diffTex.repeat.set(4, 4);
    this.kitchenTileData.bumpTex.repeat.set(4, 4);

    this.bathroomTileData = createTileTextures('bathroom');
    this.bathroomTileData.diffTex.repeat.set(6, 6);
    this.bathroomTileData.bumpTex.repeat.set(6, 6);

    this.balconyStoneData = createStonePatioTextures();
    this.balconyStoneData.diffTex.repeat.set(3, 3);
    this.balconyStoneData.bumpTex.repeat.set(3, 3);

    this.storageFloorData = createHardwoodTextures('walnut');
    this.storageFloorData.diffTex.repeat.set(3, 3);
    this.storageFloorData.bumpTex.repeat.set(3, 3);

    // 2. Upgraded walls with warm vintage tones & patterns
    this.livingWallTex = createWallTexture('#48443e', 'rgba(50,45,40,0.25)', 'striped');
    this.livingWallTex.repeat.set(4, 2);

    this.hallwayWallTex = createWallTexture('#45423f', 'rgba(40,35,30,0.2)', 'plain');
    this.hallwayWallTex.repeat.set(4, 2);

    this.masterWallTex = createWallTexture('#483f4d', 'rgba(35,28,40,0.25)', 'striped');
    this.masterWallTex.repeat.set(4, 2);

    this.bed2WallTex = createWallTexture('#3e4844', 'rgba(25,35,30,0.25)', 'striped');
    this.bed2WallTex.repeat.set(4, 2);

    this.warningSignTex = createWarningSignTexture();
    this.portraitTex = createPaintingTexture('portrait');
    this.landscapeTex = createPaintingTexture('landscape');
  }

  initMaterials() {
    this.materials = {
      // High-Quality Semi-Gloss Hardwood and Ceramic Floors
      floorLiving: new THREE.MeshStandardMaterial({
        map: this.livingFloorData.diffTex,
        bumpMap: this.livingFloorData.bumpTex,
        bumpScale: 0.04,
        roughness: 0.42,
        metalness: 0.08,
      }),
      floorHallway: new THREE.MeshStandardMaterial({
        map: this.hallwayFloorData.diffTex,
        bumpMap: this.hallwayFloorData.bumpTex,
        bumpScale: 0.04,
        roughness: 0.38,
        metalness: 0.1,
      }),
      floorBedroom1: new THREE.MeshStandardMaterial({
        map: this.masterFloorData.diffTex,
        bumpMap: this.masterFloorData.bumpTex,
        bumpScale: 0.04,
        roughness: 0.45,
        metalness: 0.08,
      }),
      floorBedroom2: new THREE.MeshStandardMaterial({
        map: this.bed2FloorData.diffTex,
        bumpMap: this.bed2FloorData.bumpTex,
        bumpScale: 0.04,
        roughness: 0.45,
        metalness: 0.08,
      }),
      floorKitchen: new THREE.MeshStandardMaterial({
        map: this.kitchenTileData.diffTex,
        bumpMap: this.kitchenTileData.bumpTex,
        bumpScale: 0.05,
        roughness: 0.32,
        metalness: 0.12,
      }),
      floorBathroom: new THREE.MeshStandardMaterial({
        map: this.bathroomTileData.diffTex,
        bumpMap: this.bathroomTileData.bumpTex,
        bumpScale: 0.04,
        roughness: 0.25,
        metalness: 0.15,
      }),
      floorBalcony: new THREE.MeshStandardMaterial({
        map: this.balconyStoneData.diffTex,
        bumpMap: this.balconyStoneData.bumpTex,
        bumpScale: 0.06,
        roughness: 0.75,
        metalness: 0.05,
      }),
      floorStorage: new THREE.MeshStandardMaterial({
        map: this.storageFloorData.diffTex,
        bumpMap: this.storageFloorData.bumpTex,
        bumpScale: 0.04,
        roughness: 0.6,
        metalness: 0.05,
      }),

      // Baseboards & Skirting trim
      baseboard: new THREE.MeshStandardMaterial({
        color: 0x2e241c,
        roughness: 0.6,
        metalness: 0.05,
      }),

      // Ceilings
      ceiling: new THREE.MeshStandardMaterial({
        color: 0x48484a,
        roughness: 0.85,
        metalness: 0.0,
      }),

      // Walls
      wallLiving: new THREE.MeshStandardMaterial({
        map: this.livingWallTex,
        roughness: 0.8,
        metalness: 0.02,
      }),
      wallHallway: new THREE.MeshStandardMaterial({
        map: this.hallwayWallTex,
        roughness: 0.8,
        metalness: 0.02,
      }),
      wallMaster: new THREE.MeshStandardMaterial({
        map: this.masterWallTex,
        roughness: 0.8,
        metalness: 0.02,
      }),
      wallBedroom2: new THREE.MeshStandardMaterial({
        map: this.bed2WallTex,
        roughness: 0.8,
        metalness: 0.02,
      }),
      wallKitchen: new THREE.MeshStandardMaterial({
        map: this.kitchenTileData.diffTex,
        bumpMap: this.kitchenTileData.bumpTex,
        bumpScale: 0.03,
        roughness: 0.45,
        metalness: 0.08,
      }),
      wallBathroom: new THREE.MeshStandardMaterial({
        map: this.bathroomTileData.diffTex,
        bumpMap: this.bathroomTileData.bumpTex,
        bumpScale: 0.03,
        roughness: 0.35,
        metalness: 0.12,
      }),
      wallStorage: new THREE.MeshStandardMaterial({
        color: 0x454545,
        roughness: 0.9,
        metalness: 0.05,
      }),
      wallBalconyRailing: new THREE.MeshStandardMaterial({
        color: 0x22242a,
        roughness: 0.5,
        metalness: 0.85,
      }),

      // Furniture & Architectural details
      woodDark: new THREE.MeshStandardMaterial({
        color: 0x3d2b20,
        roughness: 0.55,
        metalness: 0.08,
      }),
      woodMedium: new THREE.MeshStandardMaterial({
        color: 0x5a422e,
        roughness: 0.6,
        metalness: 0.05,
      }),
      woodAged: new THREE.MeshStandardMaterial({
        color: 0x443325,
        roughness: 0.7,
        metalness: 0.05,
      }),
      fabricSofa: new THREE.MeshStandardMaterial({
        color: 0x38393e,
        roughness: 0.85,
      }),
      fabricRed: new THREE.MeshStandardMaterial({
        color: 0x782828,
        roughness: 0.75,
      }),
      fabricBedWhite: new THREE.MeshStandardMaterial({
        color: 0x827d78,
        roughness: 0.85,
      }),
      metalDark: new THREE.MeshStandardMaterial({
        color: 0x2d3038,
        roughness: 0.45,
        metalness: 0.85,
      }),
      metalChrome: new THREE.MeshStandardMaterial({
        color: 0xb0b8c0,
        roughness: 0.15,
        metalness: 0.95,
      }),
      metalBrass: new THREE.MeshStandardMaterial({
        color: 0x8a7040,
        roughness: 0.35,
        metalness: 0.75,
      }),
      glass: new THREE.MeshStandardMaterial({
        color: 0xaaccff,
        roughness: 0.08,
        metalness: 0.1,
        transparent: true,
        opacity: 0.45,
      }),
      mirror: new THREE.MeshStandardMaterial({
        color: 0xccddee,
        roughness: 0.02,
        metalness: 0.98,
      }),
      ceramicWhite: new THREE.MeshStandardMaterial({
        color: 0xd8d8d8,
        roughness: 0.18,
        metalness: 0.05,
      }),
      tvScreen: new THREE.MeshStandardMaterial({
        color: 0x111622,
        roughness: 0.15,
        metalness: 0.6,
      }),
      curtainFabric: new THREE.MeshStandardMaterial({
        color: 0x3d2c35,
        roughness: 0.9,
        side: THREE.DoubleSide,
      }),
      doorWood: new THREE.MeshStandardMaterial({
        color: 0x4d3728,
        roughness: 0.6,
        metalness: 0.05,
      }),
      warningSign: new THREE.MeshStandardMaterial({
        map: this.warningSignTex,
        roughness: 0.45,
      }),
      portraitArt: new THREE.MeshStandardMaterial({
        map: this.portraitTex,
        roughness: 0.6,
      }),
      landscapeArt: new THREE.MeshStandardMaterial({
        map: this.landscapeTex,
        roughness: 0.6,
      }),
    };
  }

  get(name) {
    return this.materials[name] || this.materials.woodMedium;
  }
}
