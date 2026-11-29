import * as THREE from 'three';

export class Doors {
  constructor(materialLibrary, floorPlan, doorController) {
    this.mats = materialLibrary;
    this.floorPlan = floorPlan;
    this.doorController = doorController;
    this.group = new THREE.Group();
    this.group.name = 'Apartment_Doors';

    this.buildDoors();
  }

  // Helper to create a door frame trim around a doorway
  createDoorFrame(cx, cy, cz, width, height, isAlongX = true) {
    const frameMat = this.mats.get('woodDark');
    const trimT = 0.08;
    const trimD = 0.18;

    const frameGroup = new THREE.Group();

    if (isAlongX) {
      // Top header
      const topGeo = new THREE.BoxGeometry(width + trimT * 2, trimT, trimD);
      const topMesh = new THREE.Mesh(topGeo, frameMat);
      topMesh.position.set(0, height / 2 + trimT / 2, 0);
      frameGroup.add(topMesh);

      // Left post
      const postGeo = new THREE.BoxGeometry(trimT, height, trimD);
      const leftPost = new THREE.Mesh(postGeo, frameMat);
      leftPost.position.set(-width / 2 - trimT / 2, 0, 0);
      frameGroup.add(leftPost);

      // Right post
      const rightPost = new THREE.Mesh(postGeo, frameMat);
      rightPost.position.set(width / 2 + trimT / 2, 0, 0);
      frameGroup.add(rightPost);
    } else {
      // Along Z axis
      const topGeo = new THREE.BoxGeometry(trimD, trimT, width + trimT * 2);
      const topMesh = new THREE.Mesh(topGeo, frameMat);
      topMesh.position.set(0, height / 2 + trimT / 2, 0);
      frameGroup.add(topMesh);

      // Left post (lower Z)
      const postGeo = new THREE.BoxGeometry(trimD, height, trimT);
      const leftPost = new THREE.Mesh(postGeo, frameMat);
      leftPost.position.set(0, 0, -width / 2 - trimT / 2);
      frameGroup.add(leftPost);

      // Right post (higher Z)
      const rightPost = new THREE.Mesh(postGeo, frameMat);
      rightPost.position.set(0, 0, width / 2 + trimT / 2);
      frameGroup.add(rightPost);
    }

    frameGroup.position.set(cx, cy, cz);
    this.group.add(frameGroup);
    return frameGroup;
  }

  buildDoors() {
    // 1. STORAGE ROOM VISIBLY LOCKED DOOR
    // Doorway at X = -3.0, Z: -5.8 to -4.6 (width 1.2m, height 2.25m)
    const storeW = 1.2;
    const storeH = 2.25;
    const storeZ = -5.2;
    this.createDoorFrame(-3.0, storeH / 2, storeZ, storeW, storeH, false);

    const lockedDoorGeo = new THREE.BoxGeometry(0.08, storeH - 0.04, storeW - 0.04);
    const lockedDoorMat = this.mats.get('woodDark');
    const lockedDoor = new THREE.Mesh(lockedDoorGeo, lockedDoorMat);
    lockedDoor.position.set(-3.0, storeH / 2, storeZ);
    lockedDoor.castShadow = true;
    this.group.add(lockedDoor);

    // Heavy metal crossbar barricading the door
    const barMat = this.mats.get('metalDark');
    const barGeo = new THREE.BoxGeometry(0.12, 0.14, storeW + 0.3);
    const barMesh = new THREE.Mesh(barGeo, barMat);
    barMesh.position.set(-2.95, 1.2, storeZ);
    this.group.add(barMesh);

    // Heavy chain wrapping the bar
    const chainMat = this.mats.get('metalChrome');
    for (let c = -0.3; c <= 0.3; c += 0.3) {
      const ringGeo = new THREE.TorusGeometry(0.08, 0.02, 8, 16);
      const ring = new THREE.Mesh(ringGeo, chainMat);
      ring.position.set(-2.9, 1.2, storeZ + c);
      ring.rotation.y = Math.PI / 2;
      this.group.add(ring);
    }

    // Heavy brass padlock
    const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.06), this.mats.get('metalBrass'));
    lockBody.position.set(-2.88, 1.15, storeZ);
    const lockShackle = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.01, 8, 16, Math.PI), chainMat);
    lockShackle.position.set(-2.88, 1.21, storeZ);
    lockShackle.rotation.z = Math.PI;
    this.group.add(lockBody, lockShackle);

    // Warning / Locked Sign nailed to door
    const signGeo = new THREE.PlaneGeometry(0.4, 0.4);
    const signMesh = new THREE.Mesh(signGeo, this.mats.get('warningSign'));
    signMesh.rotation.y = Math.PI / 2;
    signMesh.position.set(-2.92, 1.55, storeZ);
    this.group.add(signMesh);

    // Locked door permanent collision boundary
    const lockedCollider = new THREE.Box3().setFromCenterAndSize(
      new THREE.Vector3(-3.0, storeH / 2, storeZ),
      new THREE.Vector3(0.35, storeH, storeW)
    );
    this.floorPlan.colliders.push(lockedCollider);

    if (this.doorController) {
      this.doorController.createLockedStorageDoor(lockedDoor);
    }

    // 2. BATHROOM INTERACTIVE SWINGING DOOR
    this.createDoorFrame(-3.0, storeH / 2, -1.6, 1.2, storeH, false);
    if (this.doorController) {
      const bathPivot = this.doorController.createSwingDoor({
        id: 'bathroom',
        name: 'Bathroom Door',
        pivotPos: new THREE.Vector3(-3.0, 0, -2.15),
        width: 1.12,
        height: 2.2,
        thickness: 0.05,
        closedAngle: 0,
        openAngle: -Math.PI / 2.2,
        initOpen: false,
        isAlongX: false,
        colliderCenter: new THREE.Vector3(-3.0, 1.1, -1.6),
        colliderSize: new THREE.Vector3(0.25, 2.2, 1.15),
      });
      this.group.add(bathPivot);
    }

    // 3. SECOND BEDROOM INTERACTIVE SWINGING DOOR
    this.createDoorFrame(-3.0, storeH / 2, 2.8, 1.2, storeH, false);
    if (this.doorController) {
      const bed2Pivot = this.doorController.createSwingDoor({
        id: 'secondBedroom',
        name: 'Bedroom Door',
        pivotPos: new THREE.Vector3(-3.0, 0, 2.25),
        width: 1.12,
        height: 2.2,
        thickness: 0.05,
        closedAngle: 0,
        openAngle: -Math.PI / 2.2,
        initOpen: false,
        isAlongX: false,
        colliderCenter: new THREE.Vector3(-3.0, 1.1, 2.8),
        colliderSize: new THREE.Vector3(0.25, 2.2, 1.15),
      });
      this.group.add(bed2Pivot);
    }

    // 4. MASTER BEDROOM INTERACTIVE SWINGING DOOR
    this.createDoorFrame(-1.5, 2.3 / 2, -7.0, 1.4, 2.3, true);
    if (this.doorController) {
      const masterPivot = this.doorController.createSwingDoor({
        id: 'masterBedroom',
        name: 'Master Bedroom Door',
        pivotPos: new THREE.Vector3(-2.15, 0, -7.0),
        width: 1.35,
        height: 2.25,
        thickness: 0.05,
        closedAngle: 0,
        openAngle: -Math.PI / 2.2,
        initOpen: true, // Initially ajar for cinematic invitation
        isAlongX: true,
        colliderCenter: new THREE.Vector3(-1.5, 1.125, -7.0),
        colliderSize: new THREE.Vector3(1.35, 2.25, 0.25),
      });
      this.group.add(masterPivot);
    }

    // 5. KITCHEN ARCHWAY TRIM
    this.createDoorFrame(0, 2.3 / 2, -3.6, 2.0, 2.3, false);

    // 6. LIVING ROOM DOUBLE ARCHWAY TRIM
    this.createDoorFrame(0, 2.4 / 2, 3.1, 2.6, 2.4, false);

    // 7. BALCONY SLIDING GLASS DOORWAY & INTERACTIVE SLIDING DOOR
    this.createDoorFrame(4.25, 2.4 / 2, 8.0, 3.5, 2.4, true);

    const glassMat = this.mats.get('glass');
    const metalMat = this.mats.get('metalDark');

    // Left fixed glass panel (X: 2.5 to 4.25)
    const fixedGlassGroup = new THREE.Group();
    const fixedGlass = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.3, 0.04), glassMat);
    fixedGlass.position.set(3.35, 1.15, 8.0);
    const fixedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 2.32, 0.06), metalMat);
    fixedFrame.position.set(3.35, 1.15, 8.0);
    fixedGlassGroup.add(fixedGlass, fixedFrame);
    this.group.add(fixedGlassGroup);

    // Fixed glass panel permanent collider
    const fixedGlassCollider = new THREE.Box3().setFromCenterAndSize(
      new THREE.Vector3(3.35, 1.15, 8.0),
      new THREE.Vector3(1.75, 2.3, 0.3)
    );
    this.floorPlan.colliders.push(fixedGlassCollider);

    // Right sliding door group
    const slidingGroup = new THREE.Group();
    const slidingGlass = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.3, 0.04), glassMat);
    const slidingFrame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 2.32, 0.06), metalMat);
    slidingGroup.add(slidingGlass, slidingFrame);
    slidingGroup.position.set(5.1, 1.15, 8.06);
    this.group.add(slidingGroup);

    if (this.doorController) {
      this.doorController.createSlidingBalconyDoor({
        group: slidingGroup,
        closedX: 5.1,
        openX: 3.4, // Slides behind fixed panel, opening path from X: 4.3 to 6.0!
        colliderCenter: new THREE.Vector3(5.1, 1.15, 8.0),
        colliderSize: new THREE.Vector3(1.75, 2.3, 0.3),
      });
    }
  }
}
