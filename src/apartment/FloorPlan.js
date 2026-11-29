import * as THREE from 'three';

export class FloorPlan {
  constructor(materialLibrary) {
    this.mats = materialLibrary;
    this.group = new THREE.Group();
    this.group.name = 'Apartment_Architecture';

    // Room definitions with 3D bounds for player tracking and setup
    this.rooms = {
      livingRoom: {
        id: 'livingRoom',
        name: 'Living Room',
        bounds: { minX: 0, maxX: 8.5, minZ: 0, maxZ: 8.0 },
      },
      balcony: {
        id: 'balcony',
        name: 'Balcony',
        bounds: { minX: 1.15, maxX: 7.85, minZ: 7.95, maxZ: 12.0 },
      },
      kitchen: {
        id: 'kitchen',
        name: 'Kitchen',
        bounds: { minX: 0, maxX: 8.5, minZ: -7.0, maxZ: 0 },
      },
      hallway: {
        id: 'hallway',
        name: 'Main Hallway',
        bounds: { minX: -3.0, maxX: 0, minZ: -7.0, maxZ: 6.5 },
      },
      masterBedroom: {
        id: 'masterBedroom',
        name: 'Master Bedroom',
        bounds: { minX: -6.5, maxX: 2.5, minZ: -14.0, maxZ: -7.0 },
      },
      storageRoom: {
        id: 'storageRoom',
        name: 'Storage Room (Locked)',
        bounds: { minX: -7.5, maxX: -3.0, minZ: -7.0, maxZ: -3.2 },
      },
      bathroom: {
        id: 'bathroom',
        name: 'Bathroom',
        bounds: { minX: -7.5, maxX: -3.0, minZ: -3.2, maxZ: 0.8 },
      },
      secondBedroom: {
        id: 'secondBedroom',
        name: 'Second Bedroom',
        bounds: { minX: -7.5, maxX: -3.0, minZ: 0.8, maxZ: 6.5 },
      },
    };

    this.colliders = []; // Array of THREE.Box3 for collision check
    this.floorMeshes = []; // Array of floor meshes for ground raycasting
    this.wallHeight = 3.0;
    this.wallThickness = 0.15;

    this.buildFloors();
    this.buildCeilings();
    this.buildWalls();
  }

  // Helper to add floor
  addFloor(minX, maxX, minZ, maxZ, matName) {
    const width = maxX - minX;
    const depth = maxZ - minZ;
    const geo = new THREE.PlaneGeometry(width, depth);
    const mat = this.mats.get(matName);
    const floor = new THREE.Mesh(geo, mat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(minX + width / 2, 0, minZ + depth / 2);
    floor.receiveShadow = true;
    this.group.add(floor);
    this.floorMeshes.push(floor);
    return floor;
  }

  // Helper to add ceiling
  addCeiling(minX, maxX, minZ, maxZ) {
    const width = maxX - minX;
    const depth = maxZ - minZ;
    const geo = new THREE.PlaneGeometry(width, depth);
    const mat = this.mats.get('ceiling');
    const ceiling = new THREE.Mesh(geo, mat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(minX + width / 2, this.wallHeight, minZ + depth / 2);
    ceiling.receiveShadow = true;
    this.group.add(ceiling);
  }

  buildFloors() {
    // 1. Interior Rooms
    this.addFloor(0, 8.5, 0, 8.05, 'floorLiving'); // 8.05 ensures zero gap with balcony threshold
    this.addFloor(0, 8.5, -7.0, 0, 'floorKitchen');
    this.addFloor(-3.0, 0, -7.0, 6.5, 'floorHallway');
    this.addFloor(-6.5, 2.5, -14.0, -7.0, 'floorBedroom1');
    this.addFloor(-7.5, -3.0, -7.0, -3.2, 'floorStorage');
    this.addFloor(-7.5, -3.0, -3.2, 0.8, 'floorBathroom');
    this.addFloor(-7.5, -3.0, 0.8, 6.5, 'floorBedroom2');

    // 2. Continuous Balcony Floor Slab (Solid 3D slab, seamless with living room exit)
    const bMinX = 1.15;
    const bMaxX = 7.85;
    const bMinZ = 7.95; // Seamless bridge with living room floor (8.05)
    const bMaxZ = 12.0;
    const bWidth = bMaxX - bMinX;
    const bDepth = bMaxZ - bMinZ;

    // Visual top floor plane
    const balcFloor = this.addFloor(bMinX, bMaxX, bMinZ, bMaxZ, 'floorBalcony');

    // Solid concrete slab underneath balcony so it's a real architectural deck
    const slabGeo = new THREE.BoxGeometry(bWidth, 0.3, bDepth);
    const slabMat = this.mats.get('floorBalcony');
    const slab = new THREE.Mesh(slabGeo, slabMat);
    slab.position.set(bMinX + bWidth / 2, -0.15, bMinZ + bDepth / 2);
    slab.receiveShadow = true;
    this.group.add(slab);
    this.floorMeshes.push(slab);

    // Stone threshold plate at sliding doorway (X: 2.5 to 6.0, Z: 7.9 to 8.1)
    const threshGeo = new THREE.BoxGeometry(3.5, 0.04, 0.25);
    const threshMat = this.mats.get('woodDark');
    const thresh = new THREE.Mesh(threshGeo, threshMat);
    thresh.position.set(4.25, 0.02, 8.0);
    thresh.receiveShadow = true;
    this.group.add(thresh);
    this.floorMeshes.push(thresh);
  }

  buildCeilings() {
    this.addCeiling(0, 8.5, 0, 8.0);
    this.addCeiling(0, 8.5, -7.0, 0);
    this.addCeiling(-3.0, 0, -7.0, 6.5);
    this.addCeiling(-6.5, 2.5, -14.0, -7.0);
    this.addCeiling(-7.5, -3.0, -7.0, -3.2);
    this.addCeiling(-7.5, -3.0, -3.2, 0.8);
    this.addCeiling(-7.5, -3.0, 0.8, 6.5);

    // Balcony weathered roof overhang
    const balcCeilGeo = new THREE.BoxGeometry(6.7, 0.15, 4.1);
    const balcCeil = new THREE.Mesh(balcCeilGeo, this.mats.get('ceiling'));
    balcCeil.position.set(4.5, 3.4, 9.95);
    this.group.add(balcCeil);
  }

  // Wall builder helper creating solid box segment and registering its collider
  addWallBox(cx, cy, cz, sx, sy, sz, matName, isCollider = true) {
    const geo = new THREE.BoxGeometry(sx, sy, sz);
    const mat = this.mats.get(matName);
    const wall = new THREE.Mesh(geo, mat);
    wall.position.set(cx, cy, cz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    this.group.add(wall);

    // Add wooden architectural baseboard trim at floor junction
    if (isCollider && cy === this.wallHeight / 2 && matName !== 'wallBalconyRailing') {
      const bH = 0.12;
      const bY = bH / 2;
      const bMat = this.mats.get('baseboard');
      let baseMesh;
      if (sx >= sz) {
        baseMesh = new THREE.Mesh(new THREE.BoxGeometry(sx, bH, sz + 0.04), bMat);
      } else {
        baseMesh = new THREE.Mesh(new THREE.BoxGeometry(sx + 0.04, bH, sz), bMat);
      }
      baseMesh.position.set(cx, bY, cz);
      baseMesh.receiveShadow = true;
      this.group.add(baseMesh);
    }

    if (isCollider) {
      const box = new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(cx, cy, cz),
        new THREE.Vector3(sx, sy, sz)
      );
      this.colliders.push(box);
    }
    return wall;
  }

  // Wall on X axis with an optional doorway opening [doorMinX, doorMaxX, doorH]
  addXWall(startX, endX, z, matName, door = null) {
    const H = this.wallHeight;
    const T = this.wallThickness;
    const yCenter = H / 2;

    if (!door) {
      const len = Math.abs(endX - startX);
      const cx = (startX + endX) / 2;
      this.addWallBox(cx, yCenter, z, len, H, T, matName);
    } else {
      const dMinX = Math.min(door.minX, door.maxX);
      const dMaxX = Math.max(door.minX, door.maxX);
      const dH = door.h || 2.25;

      // Left segment
      if (dMinX > startX) {
        const len1 = dMinX - startX;
        this.addWallBox(startX + len1 / 2, yCenter, z, len1, H, T, matName);
      }
      // Right segment
      if (endX > dMaxX) {
        const len2 = endX - dMaxX;
        this.addWallBox(dMaxX + len2 / 2, yCenter, z, len2, H, T, matName);
      }
      // Lintel over door
      const lintelH = H - dH;
      const lintelY = dH + lintelH / 2;
      const doorW = dMaxX - dMinX;
      this.addWallBox(dMinX + doorW / 2, lintelY, z, doorW, lintelH, T, matName, false);
    }
  }

  // Wall on Z axis with an optional doorway opening [doorMinZ, doorMaxZ, doorH]
  addZWall(startZ, endZ, x, matName, door = null) {
    const H = this.wallHeight;
    const T = this.wallThickness;
    const yCenter = H / 2;

    if (!door) {
      const len = Math.abs(endZ - startZ);
      const cz = (startZ + endZ) / 2;
      this.addWallBox(x, yCenter, cz, T, H, len, matName);
    } else {
      const dMinZ = Math.min(door.minZ, door.maxZ);
      const dMaxZ = Math.max(door.minZ, door.maxZ);
      const dH = door.h || 2.25;

      // Lower Z segment
      if (dMinZ > startZ) {
        const len1 = dMinZ - startZ;
        this.addWallBox(x, yCenter, startZ + len1 / 2, T, H, len1, matName);
      }
      // Higher Z segment
      if (endZ > dMaxZ) {
        const len2 = endZ - dMaxZ;
        this.addWallBox(x, yCenter, dMaxZ + len2 / 2, T, H, len2, matName);
      }
      // Lintel over door
      const lintelH = H - dH;
      const lintelY = dH + lintelH / 2;
      const doorW = dMaxZ - dMinZ;
      this.addWallBox(x, lintelY, dMinZ + doorW / 2, T, lintelH, doorW, matName, false);
    }
  }

  buildWalls() {
    // 1. LIVING ROOM WALLS
    // North wall (Z = 0, X: 0 to 8.5) - between Living Room and Kitchen
    this.addXWall(0, 8.5, 0, 'wallLiving');
    // East wall (X = 8.5, Z: 0 to 8.0) - outer wall
    this.addZWall(0, 8.0, 8.5, 'wallLiving');
    // South wall (Z = 8.0, X: 0 to 8.5) with doorway to Balcony at X: 2.5 to 6.0
    this.addXWall(0, 8.5, 8.0, 'wallLiving', { minX: 2.5, maxX: 6.0, h: 2.4 });
    // West wall (X = 0, Z: 0 to 8.0) with doorway to Main Hallway at Z: 1.8 to 4.4
    this.addZWall(0, 8.0, 0, 'wallLiving', { minZ: 1.8, maxZ: 4.4, h: 2.4 });

    // 2. BALCONY VISUAL RAILINGS & IMPENETRABLE SAFETY BARRIERS
    this.buildBalconyRailings();

    // 3. KITCHEN WALLS
    this.addXWall(0, 8.5, -7.0, 'wallKitchen');
    this.addZWall(-7.0, 0, 8.5, 'wallKitchen');
    this.addZWall(-7.0, 0, 0, 'wallKitchen', { minZ: -4.6, maxZ: -2.6, h: 2.3 });

    // 4. MAIN HALLWAY WALLS
    this.addXWall(-3.0, 0, 6.5, 'wallHallway');
    this.addXWall(-3.0, 0, -7.0, 'wallHallway', { minX: -2.2, maxX: -0.8, h: 2.3 });

    // West wall of Hallway with doorway openings:
    // Storage door: -5.8 to -4.6
    this.addWallBox(-3.0, this.wallHeight / 2, -6.4, this.wallThickness, this.wallHeight, 1.2, 'wallHallway');
    this.addWallBox(-3.0, 2.25 + (this.wallHeight - 2.25) / 2, -5.2, this.wallThickness, this.wallHeight - 2.25, 1.2, 'wallHallway', false);
    // Bathroom door: -2.2 to -1.0
    this.addWallBox(-3.0, this.wallHeight / 2, -3.4, this.wallThickness, this.wallHeight, 2.4, 'wallHallway');
    this.addWallBox(-3.0, 2.25 + (this.wallHeight - 2.25) / 2, -1.6, this.wallThickness, this.wallHeight - 2.25, 1.2, 'wallHallway', false);
    // Bedroom 2 door: 2.2 to 3.4
    this.addWallBox(-3.0, this.wallHeight / 2, 0.6, this.wallThickness, this.wallHeight, 3.2, 'wallHallway');
    this.addWallBox(-3.0, 2.25 + (this.wallHeight - 2.25) / 2, 2.8, this.wallThickness, this.wallHeight - 2.25, 1.2, 'wallHallway', false);
    this.addWallBox(-3.0, this.wallHeight / 2, 4.95, this.wallThickness, this.wallHeight, 3.1, 'wallHallway');

    // 5. MASTER BEDROOM WALLS
    this.addXWall(-6.5, 2.5, -14.0, 'wallMaster');
    this.addZWall(-14.0, -7.0, -6.5, 'wallMaster');
    this.addZWall(-14.0, -7.0, 2.5, 'wallMaster');
    this.addXWall(-6.5, -3.0, -7.0, 'wallMaster');
    this.addXWall(0, 2.5, -7.0, 'wallMaster');

    // 6. STORAGE ROOM WALLS
    this.addZWall(-7.0, -3.2, -7.5, 'wallStorage');
    this.addXWall(-7.5, -3.0, -3.2, 'wallStorage');

    // 7. BATHROOM WALLS
    this.addZWall(-3.2, 0.8, -7.5, 'wallBathroom');
    this.addXWall(-7.5, -3.0, 0.8, 'wallBathroom');

    // 8. SECOND BEDROOM WALLS
    this.addZWall(0.8, 6.5, -7.5, 'wallBedroom2');
    this.addXWall(-7.5, -3.0, 6.5, 'wallBedroom2');
  }

  buildBalconyRailings() {
    const railMat = this.mats.get('wallBalconyRailing');
    const rH = 1.25;
    const rT = 0.08;

    // Helper to build a detailed wrought iron railing with vertical balusters
    const createRailingSegment = (x1, z1, x2, z2) => {
      const len = Math.hypot(x2 - x1, z2 - z1);
      const angle = Math.atan2(z2 - z1, x2 - x1);
      const cx = (x1 + x2) / 2;
      const cz = (z1 + z2) / 2;

      const railGroup = new THREE.Group();
      railGroup.position.set(cx, 0, cz);
      railGroup.rotation.y = -angle;

      // Top rail
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, rT * 1.4), railMat);
      topBar.position.set(0, rH, 0);
      railGroup.add(topBar);

      // Bottom rail
      const btmBar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, rT), railMat);
      btmBar.position.set(0, 0.12, 0);
      railGroup.add(btmBar);

      // Vertical posts every 0.35m
      const numBalusters = Math.floor(len / 0.35);
      for (let i = 0; i <= numBalusters; i++) {
        const bx = -len / 2 + (i / numBalusters) * len;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, rH, 8), railMat);
        post.position.set(bx, rH / 2, 0);
        railGroup.add(post);
      }

      this.group.add(railGroup);
    };

    // 1. Visual Railings:
    // West railing (X = 1.15, Z: 8.0 to 12.0)
    createRailingSegment(1.15, 8.0, 1.15, 12.0);
    // East railing (X = 7.85, Z: 8.0 to 12.0)
    createRailingSegment(7.85, 8.0, 7.85, 12.0);
    // South railing (Z = 12.0, X: 1.15 to 7.85)
    createRailingSegment(1.15, 12.0, 7.85, 12.0);

    // Architectural corner pillars connecting railings to the apartment building wall
    const pillarGeo = new THREE.BoxGeometry(0.25, this.wallHeight, 0.25);
    const pillarMat = this.mats.get('wallLiving');
    const pillarW = new THREE.Mesh(pillarGeo, pillarMat);
    pillarW.position.set(1.15, this.wallHeight / 2, 8.0);
    const pillarE = new THREE.Mesh(pillarGeo, pillarMat);
    pillarE.position.set(7.85, this.wallHeight / 2, 8.0);
    this.group.add(pillarW, pillarE);

    // 2. IMPENETRABLE SAFETY BARRIERS (PHYSICAL COLLIDERS)
    // Extra thick (0.4m) and tall (5.0m) collision boundaries preventing ANY jumping or clipping into void!
    const safetyH = 5.0;
    const safetyY = safetyH / 2;

    // West Safety Barrier (X = 1.05)
    const boxW = new THREE.Box3().setFromCenterAndSize(
      new THREE.Vector3(1.05, safetyY, 10.0),
      new THREE.Vector3(0.4, safetyH, 4.2)
    );
    this.colliders.push(boxW);

    // East Safety Barrier (X = 7.95)
    const boxE = new THREE.Box3().setFromCenterAndSize(
      new THREE.Vector3(7.95, safetyY, 10.0),
      new THREE.Vector3(0.4, safetyH, 4.2)
    );
    this.colliders.push(boxE);

    // South Safety Barrier (Z = 12.15)
    const boxS = new THREE.Box3().setFromCenterAndSize(
      new THREE.Vector3(4.5, safetyY, 12.15),
      new THREE.Vector3(7.2, safetyH, 0.4)
    );
    this.colliders.push(boxS);
  }

  // Check collision of an agent with radius at candidate position
  checkCollision(pos, radius = 0.35) {
    const min = new THREE.Vector3(pos.x - radius, 0.05, pos.z - radius);
    const max = new THREE.Vector3(pos.x + radius, 1.8, pos.z + radius);
    const agentBox = new THREE.Box3(min, max);

    for (let i = 0; i < this.colliders.length; i++) {
      if (this.colliders[i].intersectsBox(agentBox)) {
        return true;
      }
    }
    return false;
  }

  // Get current room name based on player position
  getCurrentRoom(pos) {
    for (const key in this.rooms) {
      const r = this.rooms[key];
      if (
        pos.x >= r.bounds.minX &&
        pos.x <= r.bounds.maxX &&
        pos.z >= r.bounds.minZ &&
        pos.z <= r.bounds.maxZ
      ) {
        return r.name;
      }
    }
    return 'Inside Apartment';
  }

  // Check if position is within any room floor
  isInsideApartment(pos) {
    for (const key in this.rooms) {
      const r = this.rooms[key];
      if (
        pos.x >= r.bounds.minX - 0.2 &&
        pos.x <= r.bounds.maxX + 0.2 &&
        pos.z >= r.bounds.minZ - 0.2 &&
        pos.z <= r.bounds.maxZ + 0.2
      ) {
        return true;
      }
    }
    return false;
  }
}
