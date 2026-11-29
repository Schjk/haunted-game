import * as THREE from 'three';
import { Interactable } from './Interactable.js';

export class InteractiveFurniture {
  constructor(interactionManager, materialLibrary, lighting) {
    this.interactionManager = interactionManager;
    this.mats = materialLibrary;
    this.lighting = lighting;
    this.group = new THREE.Group();
    this.group.name = 'Interactive_Furniture';
  }

  // 1. TELEVISION
  setupTelevision(tvScreenMesh, tvLight) {
    let isOn = true;

    const screenMat = tvScreenMesh.material;
    const tvObj = new Interactable(tvScreenMesh, {
      id: 'furniture_tv',
      name: 'Television',
      prompt: '[ E ] Turn Off Television',
      maxDistance: 2.7,
      onInteract: (player) => {
        isOn = !isOn;
        if (isOn) {
          screenMat.color.setHex(0x1a2e3b);
          screenMat.emissive.setHex(0x1a4565);
          if (tvLight) tvLight.visible = true;
          tvObj.setPrompt('[ E ] Turn Off Television');
          if (player && player.hud) player.hud.showNotification('The TV hisses with snowy static.');
        } else {
          screenMat.color.setHex(0x020204);
          screenMat.emissive.setHex(0x000000);
          if (tvLight) tvLight.visible = false;
          tvObj.setPrompt('[ E ] Turn On Television');
          if (player && player.hud) player.hud.showNotification('You turned off the television.');
        }
        return true;
      },
    });

    this.interactionManager.register(tvObj);
    return tvObj;
  }

  // 2. SLIDING DRAWER
  createDrawer(config) {
    const {
      id,
      name,
      pos,
      size,
      slideAxis = 'z',
      slideDist = 0.35,
      parentGroup,
    } = config;

    const drawerGroup = new THREE.Group();
    drawerGroup.position.copy(pos);

    // Drawer box
    const boxGeo = new THREE.BoxGeometry(size.x, size.y, size.z);
    const box = new THREE.Mesh(boxGeo, this.mats.get('woodMedium'));
    box.castShadow = true;
    drawerGroup.add(box);

    // Drawer brass handle
    const handleGeo = new THREE.CylinderGeometry(0.015, 0.015, size.x * 0.35, 8);
    const handle = new THREE.Mesh(handleGeo, this.mats.get('metalBrass'));
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0, 0, (slideAxis === 'z' ? size.z / 2 + 0.03 : 0));
    drawerGroup.add(handle);

    parentGroup.add(drawerGroup);

    const basePos = pos[slideAxis];
    const drawerObj = {
      isOpen: false,
      isAnimating: false,
      currentPos: basePos,
      targetPos: basePos,
      basePos,
      openPos: basePos + slideDist,
      animSpeed: 1.8,

      toggle() {
        this.isOpen = !this.isOpen;
        this.targetPos = this.isOpen ? this.openPos : this.basePos;
        this.isAnimating = true;
      },

      update(dt) {
        if (!this.isAnimating) return;
        const diff = this.targetPos - this.currentPos;
        const step = Math.sign(diff) * this.animSpeed * dt;

        if (Math.abs(diff) <= Math.abs(step)) {
          this.currentPos = this.targetPos;
          this.isAnimating = false;
        } else {
          this.currentPos += step;
        }

        drawerGroup.position[slideAxis] = this.currentPos;
      },
    };

    const interactable = new Interactable(box, {
      id: `drawer_${id}`,
      name,
      prompt: `[ E ] Open ${name}`,
      maxDistance: 2.4,
      onInteract: () => {
        drawerObj.toggle();
        interactable.setPrompt(drawerObj.isOpen ? `[ E ] Close ${name}` : `[ E ] Open ${name}`);
        return true;
      },
    });

    this.interactionManager.register(interactable);
    this.interactionManager.registerAnimated(drawerObj);
    return drawerGroup;
  }

  // 3. WARDROBE SWINGING DOOR
  createWardrobeDoor(config) {
    const {
      id,
      name,
      pivotPos,
      width,
      height,
      thickness = 0.04,
      openAngle = Math.PI / 2.2,
      parentGroup,
    } = config;

    const pivot = new THREE.Group();
    pivot.position.copy(pivotPos);

    const doorGeo = new THREE.BoxGeometry(width, height, thickness);
    const door = new THREE.Mesh(doorGeo, this.mats.get('woodAged'));
    door.position.set(width / 2, 0, 0);
    door.castShadow = true;
    pivot.add(door);

    // Handle
    const handleGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.15, 8);
    const handle = new THREE.Mesh(handleGeo, this.mats.get('metalBrass'));
    handle.position.set(width - 0.08, 0, thickness / 2 + 0.02);
    pivot.add(handle);

    parentGroup.add(pivot);

    const doorObj = {
      isOpen: false,
      isAnimating: false,
      currentAngle: 0,
      targetAngle: 0,
      openAngle,
      animSpeed: 3.0,

      toggle() {
        this.isOpen = !this.isOpen;
        this.targetAngle = this.isOpen ? this.openAngle : 0;
        this.isAnimating = true;
      },

      update(dt) {
        if (!this.isAnimating) return;
        const diff = this.targetAngle - this.currentAngle;
        const step = Math.sign(diff) * this.animSpeed * dt;

        if (Math.abs(diff) <= Math.abs(step)) {
          this.currentAngle = this.targetAngle;
          this.isAnimating = false;
        } else {
          this.currentAngle += step;
        }

        pivot.rotation.y = this.currentAngle;
      },
    };

    const interactable = new Interactable(door, {
      id: `wardrobe_${id}`,
      name,
      prompt: `[ E ] Open ${name}`,
      maxDistance: 2.5,
      onInteract: () => {
        doorObj.toggle();
        interactable.setPrompt(doorObj.isOpen ? `[ E ] Close ${name}` : `[ E ] Open ${name}`);
        return true;
      },
    });

    this.interactionManager.register(interactable);
    this.interactionManager.registerAnimated(doorObj);
    return pivot;
  }

  // 4. TELEPHONE
  setupTelephone(phoneMesh) {
    const interactable = new Interactable(phoneMesh, {
      id: 'furniture_phone',
      name: 'Rotary Telephone',
      prompt: '[ E ] Examine Telephone',
      maxDistance: 2.3,
      onInteract: (player) => {
        if (player && player.hud) {
          player.hud.showNotification('*You lift the receiver. Faint whispers and a broken dial tone echo through the line...*');
        }
        return true;
      },
    });

    this.interactionManager.register(interactable);
    return interactable;
  }
}
