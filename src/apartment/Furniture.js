import * as THREE from 'three';

export class Furniture {
  constructor(materialLibrary, floorPlan, interactiveFurniture = null, lighting = null) {
    this.mats = materialLibrary;
    this.floorPlan = floorPlan;
    this.interactiveFurniture = interactiveFurniture;
    this.lighting = lighting;
    this.group = new THREE.Group();
    this.group.name = 'Apartment_Furniture';

    this.buildLivingRoom();
    this.buildMasterBedroom();
    this.buildSecondBedroom();
    this.buildKitchen();
    this.buildBathroom();
    this.buildHallway();
    this.buildStorageRoom();
    this.buildBalcony();
  }

  // Register an obstacle box with the collision system
  addCollider(cx, cy, cz, sx, sy, sz) {
    const box = new THREE.Box3().setFromCenterAndSize(
      new THREE.Vector3(cx, cy, cz),
      new THREE.Vector3(sx, sy, sz)
    );
    this.floorPlan.colliders.push(box);
  }

  // --- 1. LIVING ROOM ---
  buildLivingRoom() {
    const lrGroup = new THREE.Group();
    lrGroup.name = 'Room_LivingRoom';

    // Sofa (Facing TV at X: 4.5, Z: 5.5)
    const sofaMat = this.mats.get('fabricSofa');
    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 0.9), sofaMat);
    sofaBase.position.set(4.25, 0.225, 5.5);
    sofaBase.castShadow = true;
    sofaBase.receiveShadow = true;
    lrGroup.add(sofaBase);

    // Sofa backrest
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.65, 0.25), sofaMat);
    sofaBack.position.set(4.25, 0.65, 5.85);
    sofaBack.castShadow = true;
    lrGroup.add(sofaBack);

    // Sofa armrests
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.4, 0.9), sofaMat);
    armL.position.set(3.1, 0.5, 5.5);
    const armR = armL.clone();
    armR.position.set(5.4, 0.5, 5.5);
    lrGroup.add(armL, armR);
    this.addCollider(4.25, 0.45, 5.5, 2.6, 0.9, 1.1);

    // Throw pillows (subtle dark crimson accent)
    const pillowMat = this.mats.get('fabricRed');
    const pillow1 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.1), pillowMat);
    pillow1.position.set(3.4, 0.55, 5.65);
    pillow1.rotation.y = 0.2;
    const pillow2 = pillow1.clone();
    pillow2.position.set(5.1, 0.55, 5.65);
    pillow2.rotation.y = -0.25;
    lrGroup.add(pillow1, pillow2);

    // Coffee table in front of sofa
    const tableMat = this.mats.get('woodDark');
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.7), tableMat);
    tableTop.position.set(4.25, 0.42, 4.0);
    tableTop.castShadow = true;
    lrGroup.add(tableTop);

    // Table legs
    for (const [lx, lz] of [[-0.6, -0.28], [0.6, -0.28], [-0.6, 0.28], [0.6, 0.28]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.4), tableMat);
      leg.position.set(4.25 + lx, 0.2, 4.0 + lz);
      lrGroup.add(leg);
    }
    this.addCollider(4.25, 0.25, 4.0, 1.4, 0.5, 0.7);

    // TV Cabinet against North wall of Living Room (Z = 0.4, X = 4.25)
    const tvCabinet = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.55, 0.5), tableMat);
    tvCabinet.position.set(4.25, 0.275, 0.35);
    tvCabinet.castShadow = true;
    lrGroup.add(tvCabinet);
    this.addCollider(4.25, 0.3, 0.35, 2.0, 0.6, 0.6);

    // Old vintage TV on cabinet
    const tvBody = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.65, 0.45), this.mats.get('metalDark'));
    tvBody.position.set(4.25, 0.88, 0.35);
    tvBody.castShadow = true;
    lrGroup.add(tvBody);

    const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.48), this.mats.get('tvScreen'));
    tvScreen.position.set(4.25, 0.88, 0.58);
    lrGroup.add(tvScreen);

    if (this.interactiveFurniture) {
      this.interactiveFurniture.setupTelevision(tvScreen, this.lighting?.tvLight);
    }

    // Side table next to sofa
    const sideTable = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.55, 16), tableMat);
    sideTable.position.set(2.4, 0.275, 5.5);
    lrGroup.add(sideTable);
    this.addCollider(2.4, 0.3, 5.5, 0.65, 0.6, 0.65);

    // Rotting flower vase on side table
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.25, 12), this.mats.get('ceramicWhite'));
    vase.position.set(2.4, 0.68, 5.5);
    lrGroup.add(vase);

    // Living Room Window on East wall (X = 8.45, Z: 3.0 to 5.0, Y: 1.0 to 2.2)
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 2.0), this.mats.get('woodDark'));
    winFrame.position.set(8.46, 1.6, 4.0);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.3, 1.9), this.mats.get('glass'));
    winGlass.position.set(8.46, 1.6, 4.0);
    lrGroup.add(winFrame, winGlass);

    // Worn curtains framing window
    const curtainMat = this.mats.get('curtainFabric');
    const curtL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 0.35), curtainMat);
    curtL.position.set(8.4, 1.6, 2.8);
    const curtR = curtL.clone();
    curtR.position.set(8.4, 1.6, 5.2);
    lrGroup.add(curtL, curtR);

    // Hanging chandelier / ceiling light fixture
    const ceilingWire = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.8), this.mats.get('metalDark'));
    ceilingWire.position.set(4.25, 2.6, 4.0);
    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.25, 16, 1, true), this.mats.get('metalBrass'));
    lampShade.position.set(4.25, 2.15, 4.0);
    lrGroup.add(ceilingWire, lampShade);

    // Wall Art (Eerie framed portrait on living room wall)
    const artMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), this.mats.get('portraitArt'));
    artMesh.rotation.y = -Math.PI / 2;
    artMesh.position.set(8.44, 1.7, 1.5);
    lrGroup.add(artMesh);

    this.group.add(lrGroup);
  }

  // --- 2. MASTER BEDROOM ---
  buildMasterBedroom() {
    const mbGroup = new THREE.Group();
    mbGroup.name = 'Room_MasterBedroom';

    // Large King Bed (Center-North of room: X: -2.0, Z: -12.2)
    const bedFrameMat = this.mats.get('woodDark');
    const bedBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 2.3), bedFrameMat);
    bedBase.position.set(-2.0, 0.225, -12.2);
    bedBase.castShadow = true;
    mbGroup.add(bedBase);

    // Headboard against North wall (Z = -13.9)
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.2, 0.15), bedFrameMat);
    headboard.position.set(-2.0, 0.7, -13.35);
    headboard.castShadow = true;
    mbGroup.add(headboard);

    // Mattress & duvet
    const mattressMat = this.mats.get('fabricBedWhite');
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.35, 2.1), mattressMat);
    mattress.position.set(-2.0, 0.55, -12.25);
    mbGroup.add(mattress);

    // Pillows
    for (const px of [-0.55, 0.55]) {
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.15, 0.4), mattressMat);
      pillow.position.set(-2.0 + px, 0.78, -13.0);
      pillow.rotation.x = 0.2;
      mbGroup.add(pillow);
    }
    this.addCollider(-2.0, 0.6, -12.2, 2.4, 1.2, 2.5);

    // Bedside Nightstands (Left and Right)
    for (const [sideX, sign] of [[-3.4, -1], [-0.6, 1]]) {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.55), bedFrameMat);
      stand.position.set(sideX, 0.3, -13.1);
      stand.castShadow = true;
      mbGroup.add(stand);
      this.addCollider(sideX, 0.3, -13.1, 0.65, 0.65, 0.6);

      // Nightstand Lamp
      const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.1), this.mats.get('metalBrass'));
      lampBase.position.set(sideX, 0.65, -13.1);
      const lampRod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3), this.mats.get('metalBrass'));
      lampRod.position.set(sideX, 0.8, -13.1);
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.2, 16), this.mats.get('curtainFabric'));
      shade.position.set(sideX, 0.95, -13.1);
      mbGroup.add(lampBase, lampRod, shade);
    }

    // Tall 2-Door Wardrobe against West wall (X = -6.1, Z = -9.5)
    const wardrobeMat = this.mats.get('woodAged');
    const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.3, 1.8), wardrobeMat);
    wardrobe.position.set(-6.1, 1.15, -9.5);
    wardrobe.castShadow = true;
    mbGroup.add(wardrobe);
    this.addCollider(-6.1, 1.15, -9.5, 0.75, 2.3, 1.85);

    if (this.interactiveFurniture) {
      this.interactiveFurniture.createWardrobeDoor({
        id: 'master_wardrobe',
        name: 'Wardrobe Door',
        pivotPos: new THREE.Vector3(-5.72, 1.15, -10.35),
        width: 0.85,
        height: 2.1,
        parentGroup: mbGroup,
      });
    }

    // Dresser with Drawers against East wall (X = 2.1, Z = -9.5)
    const dresser = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.0, 1.5), wardrobeMat);
    dresser.position.set(2.1, 0.5, -9.5);
    dresser.castShadow = true;
    mbGroup.add(dresser);
    this.addCollider(2.1, 0.5, -9.5, 0.7, 1.05, 1.55);

    if (this.interactiveFurniture) {
      this.interactiveFurniture.createDrawer({
        id: 'master_dresser',
        name: 'Dresser Drawer',
        pos: new THREE.Vector3(1.95, 0.75, -9.5),
        size: new THREE.Vector3(0.5, 0.22, 1.2),
        slideAxis: 'x',
        slideDist: -0.35,
        parentGroup: mbGroup,
      });
    }

    // Oval mirror on dresser
    const mirrorGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.04, 24);
    const mirror = new THREE.Mesh(mirrorGeo, this.mats.get('mirror'));
    mirror.rotation.z = Math.PI / 2;
    mirror.position.set(2.1, 1.45, -9.5);
    mbGroup.add(mirror);

    // Master Bedroom Windows (West wall at Z = -11.5)
    const mWin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 1.8), this.mats.get('woodDark'));
    mWin.position.set(-6.46, 1.6, -11.5);
    mbGroup.add(mWin);

    this.group.add(mbGroup);
  }

  // --- 3. SECOND BEDROOM ---
  buildSecondBedroom() {
    const sbGroup = new THREE.Group();
    sbGroup.name = 'Room_SecondBedroom';

    const woodMat = this.mats.get('woodMedium');

    // Single Bed along West wall (X = -6.4, Z = 5.0)
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.45, 2.1), woodMat);
    bed.position.set(-6.4, 0.225, 5.0);
    bed.castShadow = true;
    sbGroup.add(bed);

    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.3, 2.0), this.mats.get('fabricBedWhite'));
    mattress.position.set(-6.4, 0.5, 5.0);
    sbGroup.add(mattress);
    this.addCollider(-6.4, 0.5, 5.0, 1.3, 0.9, 2.2);

    // Study Desk along North wall (Z = 1.3, X = -5.2)
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.75), woodMat);
    deskTop.position.set(-5.2, 0.75, 1.3);
    deskTop.castShadow = true;
    sbGroup.add(deskTop);

    for (const [dx, dz] of [[-0.7, -0.3], [0.7, -0.3], [-0.7, 0.3], [0.7, 0.3]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72), woodMat);
      leg.position.set(-5.2 + dx, 0.36, 1.3 + dz);
      sbGroup.add(leg);
    }
    this.addCollider(-5.2, 0.45, 1.3, 1.65, 0.85, 0.8);

    if (this.interactiveFurniture) {
      this.interactiveFurniture.createDrawer({
        id: 'desk_drawer',
        name: 'Desk Drawer',
        pos: new THREE.Vector3(-5.2, 0.65, 1.3),
        size: new THREE.Vector3(0.55, 0.14, 0.45),
        slideAxis: 'z',
        slideDist: 0.3,
        parentGroup: sbGroup,
      });
    }

    // Chair pulled up to desk
    const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.45), woodMat);
    chairSeat.position.set(-5.2, 0.45, 1.95);
    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.06), woodMat);
    chairBack.position.set(-5.2, 0.68, 2.15);
    sbGroup.add(chairSeat, chairBack);
    this.addCollider(-5.2, 0.4, 1.95, 0.5, 0.8, 0.5);

    // Desk Lamp
    const deskLamp = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.15, 12), this.mats.get('metalBrass'));
    deskLamp.position.set(-5.7, 0.9, 1.2);
    deskLamp.rotation.x = 0.3;
    sbGroup.add(deskLamp);

    // Tall Cupboard / Closet (X = -7.0, Z = 2.5)
    const cupboard = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.1, 1.2), woodMat);
    cupboard.position.set(-7.0, 1.05, 2.5);
    cupboard.castShadow = true;
    sbGroup.add(cupboard);
    this.addCollider(-7.0, 1.05, 2.5, 0.7, 2.1, 1.25);

    // Wall Bookshelves with dusty books on South wall (Z = 6.4, X = -4.5)
    for (let sy = 1.3; sy <= 1.9; sy += 0.3) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.25), woodMat);
      shelf.position.set(-4.5, sy, 6.35);
      sbGroup.add(shelf);

      // A few books
      for (let b = -0.5; b <= 0.5; b += 0.15) {
        const bookMat = (b % 0.3 === 0) ? this.mats.get('fabricRed') : this.mats.get('woodDark');
        const book = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.18), bookMat);
        book.position.set(-4.5 + b, sy + 0.11, 6.35);
        sbGroup.add(book);
      }
    }

    this.group.add(sbGroup);
  }

  // --- 4. KITCHEN ---
  buildKitchen() {
    const kGroup = new THREE.Group();
    kGroup.name = 'Room_Kitchen';

    const counterMat = this.mats.get('woodDark');
    const topMat = this.mats.get('metalDark');

    // L-Shaped Kitchen Counters along North wall (Z = -6.6, X: 3.0 to 8.0)
    const counterNorth = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.9, 0.7), counterMat);
    counterNorth.position.set(5.5, 0.45, -6.6);
    counterNorth.castShadow = true;
    const topNorth = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.06, 0.75), topMat);
    topNorth.position.set(5.5, 0.92, -6.6);
    kGroup.add(counterNorth, topNorth);
    this.addCollider(5.5, 0.5, -6.6, 5.2, 1.0, 0.8);

    // Counter along East wall (X = 8.1, Z: -6.0 to -2.0)
    const counterEast = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 4.0), counterMat);
    counterEast.position.set(8.1, 0.45, -4.0);
    const topEast = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.06, 4.1), topMat);
    topEast.position.set(8.1, 0.92, -4.0);
    kGroup.add(counterEast, topEast);
    this.addCollider(8.1, 0.5, -4.0, 0.8, 1.0, 4.2);

    // Sink basin & chrome faucet on East counter
    const sinkBasin = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.7), this.mats.get('metalChrome'));
    sinkBasin.position.set(8.05, 0.8, -4.0);
    const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.25), this.mats.get('metalChrome'));
    faucet.position.set(8.3, 1.1, -4.0);
    faucet.rotation.z = -0.3;
    kGroup.add(sinkBasin, faucet);

    // Stove with 4 burners
    const stove = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.92, 0.75), this.mats.get('metalDark'));
    stove.position.set(4.5, 0.46, -6.6);
    kGroup.add(stove);

    // Refrigerator in North-West corner of Kitchen (X = 1.0, Z = -6.5)
    const fridgeMat = this.mats.get('metalDark');
    const fridge = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.95, 0.8), fridgeMat);
    fridge.position.set(1.0, 0.975, -6.5);
    fridge.castShadow = true;
    kGroup.add(fridge);
    this.addCollider(1.0, 1.0, -6.5, 0.9, 2.0, 0.85);

    // Upper wall cabinets along North wall
    const wallCab = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.7, 0.4), counterMat);
    wallCab.position.set(5.5, 2.2, -6.75);
    kGroup.add(wallCab);

    // Kitchen Dining Table (Center-South of kitchen: X = 3.8, Z = -2.5)
    const diningMat = this.mats.get('woodMedium');
    const dTable = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 1.0), diningMat);
    dTable.position.set(3.8, 0.75, -2.5);
    dTable.castShadow = true;
    kGroup.add(dTable);

    for (const [tx, tz] of [[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]]) {
      const tleg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.72), diningMat);
      tleg.position.set(3.8 + tx, 0.36, -2.5 + tz);
      kGroup.add(tleg);
    }
    this.addCollider(3.8, 0.45, -2.5, 1.7, 0.85, 1.1);

    // 4 Dining Chairs around table
    const chairCoords = [
      [3.8, -1.7, 0], // North
      [3.8, -3.3, Math.PI], // South
      [2.8, -2.5, Math.PI / 2], // West
      [4.8, -2.5, -Math.PI / 2], // East
    ];
    for (const [cx, cz, crot] of chairCoords) {
      const cSeat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.45), diningMat);
      cSeat.position.set(cx, 0.45, cz);
      const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.05), diningMat);
      cBack.position.set(cx, 0.68, cz + (crot === 0 ? 0.2 : -0.2));
      cSeat.rotation.y = crot;
      cBack.rotation.y = crot;
      kGroup.add(cSeat, cBack);
      this.addCollider(cx, 0.4, cz, 0.5, 0.8, 0.5);
    }

    this.group.add(kGroup);
  }

  // --- 5. BATHROOM ---
  buildBathroom() {
    const bGroup = new THREE.Group();
    bGroup.name = 'Room_Bathroom';

    const ceramic = this.mats.get('ceramicWhite');
    const metal = this.mats.get('metalChrome');

    // Toilet against West wall (X = -7.0, Z = -2.5)
    const toiletBase = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.4, 0.6), ceramic);
    toiletBase.position.set(-7.0, 0.2, -2.5);
    const toiletTank = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.45, 0.55), ceramic);
    toiletTank.position.set(-7.25, 0.55, -2.5);
    bGroup.add(toiletBase, toiletTank);
    this.addCollider(-7.1, 0.4, -2.5, 0.65, 0.85, 0.7);

    // Pedestal Sink against West wall (X = -7.1, Z = -0.5)
    const sinkBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.75), ceramic);
    sinkBase.position.set(-7.0, 0.375, -0.5);
    const sinkBowl = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.15, 0.65), ceramic);
    sinkBowl.position.set(-7.0, 0.8, -0.5);
    bGroup.add(sinkBase, sinkBowl);
    this.addCollider(-7.0, 0.45, -0.5, 0.65, 0.9, 0.75);

    // Grimy Bathroom Mirror above sink
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.8), this.mats.get('mirror'));
    mirror.rotation.y = Math.PI / 2;
    mirror.position.set(-7.44, 1.45, -0.5);
    bGroup.add(mirror);

    // Medicine Cabinet next to mirror
    const medCab = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.6, 0.4), this.mats.get('woodDark'));
    medCab.position.set(-7.38, 1.45, 0.1);
    bGroup.add(medCab);

    // Shower Stall in South-West corner of bathroom (X: -7.4 to -5.5, Z: 0.1 to 0.75)
    const showerTray = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 1.2), ceramic);
    showerTray.position.set(-6.5, 0.05, 0.2);
    bGroup.add(showerTray);

    // Glass shower screen
    const glassScreen = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.0, 1.2), this.mats.get('glass'));
    glassScreen.position.set(-5.7, 1.0, 0.2);
    bGroup.add(glassScreen);
    this.addCollider(-5.7, 1.0, 0.2, 0.1, 2.0, 1.25);

    // Shower head
    const showerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04), metal);
    showerHead.position.set(-7.2, 2.2, 0.2);
    bGroup.add(showerHead);

    this.group.add(bGroup);
  }

  // --- 6. MAIN HALLWAY ---
  buildHallway() {
    const hGroup = new THREE.Group();
    hGroup.name = 'Room_Hallway';

    // Hanging hallway ceiling fixtures (3 lamps along hallway spine)
    for (const hz of [-5.0, 0.0, 4.5]) {
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.4), this.mats.get('metalDark'));
      wire.position.set(-1.5, 2.8, hz);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), this.mats.get('ceramicWhite'));
      bulb.position.set(-1.5, 2.55, hz);
      hGroup.add(wire, bulb);
    }

    // Creaky small hallway console table against South wall (Z = 6.3, X = -1.5)
    const tableMat = this.mats.get('woodDark');
    const hTable = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.35), tableMat);
    hTable.position.set(-1.5, 0.4, 6.25);
    hGroup.add(hTable);
    this.addCollider(-1.5, 0.4, 6.25, 1.25, 0.85, 0.4);

    // Old vintage wall telephone on Hallway wall (X = -0.06, Z = 0.5)
    const phone = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.18), this.mats.get('woodDark'));
    phone.position.set(-0.06, 1.5, 0.5);
    hGroup.add(phone);

    if (this.interactiveFurniture) {
      this.interactiveFurniture.setupTelephone(phone);
    }

    // Framed gloomy artwork along long hallway wall (X = -0.05, Z: -1.0)
    const art = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.1), this.mats.get('landscapeArt'));
    art.rotation.y = -Math.PI / 2;
    art.position.set(-0.06, 1.7, -1.0);
    hGroup.add(art);

    // Hallway runner rug
    const rugMat = this.mats.get('fabricRed');
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 8.0), rugMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(-1.5, 0.005, 0.5);
    hGroup.add(rug);

    this.group.add(hGroup);
  }

  // --- 7. STORAGE ROOM (VISIBLY LOCKED) ---
  buildStorageRoom() {
    const sGroup = new THREE.Group();
    sGroup.name = 'Room_StorageRoom';

    const metalMat = this.mats.get('metalDark');
    const boxMat = this.mats.get('woodMedium');

    // Industrial Shelving Unit against West wall (X = -7.1, Z = -5.0)
    const shelfFrame = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.4, 2.8), metalMat);
    shelfFrame.position.set(-7.1, 1.2, -5.0);
    sGroup.add(shelfFrame);
    this.addCollider(-7.1, 1.2, -5.0, 0.65, 2.4, 2.85);

    // Stacks of dusty cardboard boxes in corner
    for (const [bx, by, bz, rot] of [
      [-6.0, 0.3, -3.8, 0.1],
      [-5.3, 0.35, -3.8, -0.15],
      [-5.6, 0.8, -3.8, 0.05],
      [-4.0, 0.25, -6.4, 0.3],
      [-4.0, 0.65, -6.4, -0.1],
    ]) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.55), boxMat);
      box.position.set(bx, by, bz);
      box.rotation.y = rot;
      sGroup.add(box);
      this.addCollider(bx, by, bz, 0.6, 0.55, 0.6);
    }

    // Old covered furniture under dirty tarpaulin / sheet
    const tarp = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 1.2), this.mats.get('fabricBedWhite'));
    tarp.position.set(-4.5, 0.45, -4.5);
    tarp.rotation.y = 0.2;
    sGroup.add(tarp);
    this.addCollider(-4.5, 0.45, -4.5, 1.25, 0.95, 1.25);

    this.group.add(sGroup);
  }

  // --- 8. BALCONY ---
  buildBalcony() {
    const balGroup = new THREE.Group();
    balGroup.name = 'Room_Balcony';

    const ironMat = this.mats.get('wallBalconyRailing');

    // Small wrought-iron outdoor table (X = 3.2, Z = 9.8)
    const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 16), ironMat);
    tableTop.position.set(3.2, 0.75, 9.8);
    const tablePost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.73), ironMat);
    tablePost.position.set(3.2, 0.375, 9.8);
    balGroup.add(tableTop, tablePost);
    this.addCollider(3.2, 0.4, 9.8, 0.85, 0.8, 0.85);

    // 2 Wrought-iron patio chairs
    for (const [px, pz, prot] of [[2.4, 9.8, Math.PI / 2], [4.0, 9.8, -Math.PI / 2]]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.4), ironMat);
      seat.position.set(px, 0.45, pz);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.04), ironMat);
      back.position.set(px + (prot > 0 ? -0.2 : 0.2), 0.7, pz);
      balGroup.add(seat, back);
      this.addCollider(px, 0.4, pz, 0.5, 0.8, 0.5);
    }

    // Dead / dried potted plant in corner (X = 7.0, Z = 11.0)
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.18, 0.5), this.mats.get('woodDark'));
    pot.position.set(7.0, 0.25, 11.0);
    const deadPlant = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.7, 8), this.mats.get('woodAged'));
    deadPlant.position.set(7.0, 0.8, 11.0);
    balGroup.add(pot, deadPlant);
    this.addCollider(7.0, 0.35, 11.0, 0.55, 0.7, 0.55);

    // Dark exterior moonlit skyline backdrop in distance
    const skyGeo = new THREE.BoxGeometry(60, 25, 1);
    const skyMat = new THREE.MeshBasicMaterial({ color: 0x030308 });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    skyMesh.position.set(4.5, 6, 22);
    balGroup.add(skyMesh);

    // Distant fogged silhouette buildings
    for (let i = -4; i <= 4; i++) {
      const bh = 10 + Math.abs(i * 3) + Math.random() * 5;
      const bw = 4 + Math.random() * 3;
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 3), new THREE.MeshBasicMaterial({ color: 0x05060b }));
      bldg.position.set(4.5 + i * 5, bh / 2, 20);
      balGroup.add(bldg);
    }

    this.group.add(balGroup);
  }
}
