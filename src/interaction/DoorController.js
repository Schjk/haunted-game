import * as THREE from 'three';
import { Interactable } from './Interactable.js';

export class DoorController {
  constructor(interactionManager, floorPlan, materialLibrary) {
    this.interactionManager = interactionManager;
    this.floorPlan = floorPlan;
    this.mats = materialLibrary;
    this.doors = [];
  }

  // Create a swinging door on a hinge pivot
  createSwingDoor(config) {
    const {
      id,
      name,
      pivotPos, // Vector3 hinge position
      width,
      height,
      thickness = 0.05,
      closedAngle = 0,
      openAngle = -Math.PI / 2.1,
      initOpen = false,
      isAlongX = true,
      colliderCenter,
      colliderSize,
    } = config;

    // Hinge Pivot Group
    const pivot = new THREE.Group();
    pivot.position.copy(pivotPos);

    // Door Panel Mesh
    const panelGeo = new THREE.BoxGeometry(
      isAlongX ? width : thickness,
      height,
      isAlongX ? thickness : width
    );
    const panel = new THREE.Mesh(panelGeo, this.mats.get('doorWood'));
    panel.castShadow = true;
    panel.receiveShadow = true;

    // Position panel relative to hinge pivot
    if (isAlongX) {
      panel.position.set(width / 2, height / 2, 0);
    } else {
      panel.position.set(0, height / 2, width / 2);
    }
    pivot.add(panel);

    // Brass door handle
    const handleGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.12, 8);
    const handle = new THREE.Mesh(handleGeo, this.mats.get('metalBrass'));
    handle.rotation.z = Math.PI / 2;
    if (isAlongX) {
      handle.position.set(width - 0.12, height * 0.45, thickness / 2 + 0.04);
    } else {
      handle.position.set(thickness / 2 + 0.04, height * 0.45, width - 0.12);
    }
    pivot.add(handle);

    // Dynamic collision box for closed door
    const closedCollider = new THREE.Box3().setFromCenterAndSize(
      colliderCenter.clone(),
      colliderSize.clone()
    );
    this.floorPlan.colliders.push(closedCollider);

    // Door state object
    const doorObj = {
      id,
      name,
      pivot,
      isOpen: initOpen,
      isAnimating: false,
      currentAngle: initOpen ? openAngle : closedAngle,
      targetAngle: initOpen ? openAngle : closedAngle,
      closedAngle,
      openAngle,
      closedCollider,
      colliderIndex: this.floorPlan.colliders.indexOf(closedCollider),
      animSpeed: 3.5,

      toggle() {
        this.isOpen = !this.isOpen;
        this.targetAngle = this.isOpen ? this.openAngle : this.closedAngle;
        this.isAnimating = true;

        // When opening, disable closed collision so player can walk through
        if (this.isOpen) {
          const idx = this.floorPlan.colliders.indexOf(this.closedCollider);
          if (idx !== -1) {
            this.floorPlan.colliders.splice(idx, 1);
          }
        }
      },

      update(dt) {
        if (!this.isAnimating) return;

        // Smooth rotation interpolation
        const diff = this.targetAngle - this.currentAngle;
        const step = Math.sign(diff) * this.animSpeed * dt;

        if (Math.abs(diff) <= Math.abs(step)) {
          this.currentAngle = this.targetAngle;
          this.isAnimating = false;

          // When fully closed, re-enable collision box
          if (!this.isOpen) {
            if (this.floorPlan.colliders.indexOf(this.closedCollider) === -1) {
              this.floorPlan.colliders.push(this.closedCollider);
            }
          }
        } else {
          this.currentAngle += step;
        }

        this.pivot.rotation.y = this.currentAngle;
      },
    };

    doorObj.floorPlan = this.floorPlan;
    pivot.rotation.y = doorObj.currentAngle;
    if (initOpen) {
      const idx = this.floorPlan.colliders.indexOf(closedCollider);
      if (idx !== -1) this.floorPlan.colliders.splice(idx, 1);
    }

    // Register interactable
    const interactable = new Interactable(panel, {
      id: `door_${id}`,
      name,
      prompt: initOpen ? `[ E ] Close ${name}` : `[ E ] Open ${name}`,
      maxDistance: 2.7,
      onInteract: () => {
        doorObj.toggle();
        interactable.setPrompt(doorObj.isOpen ? `[ E ] Close ${name}` : `[ E ] Open ${name}`);
        return true;
      },
    });

    this.interactionManager.register(interactable);
    this.interactionManager.registerAnimated(doorObj);
    this.doors.push(doorObj);

    return pivot;
  }

  // Create sliding glass balcony door
  createSlidingBalconyDoor(config) {
    const {
      group, // Doors.js sliding panel mesh
      closedX = 4.25,
      openX = 3.35,
      colliderCenter,
      colliderSize,
    } = config;

    const closedCollider = new THREE.Box3().setFromCenterAndSize(
      colliderCenter.clone(),
      colliderSize.clone()
    );
    this.floorPlan.colliders.push(closedCollider);

    const doorObj = {
      group,
      isOpen: false,
      isAnimating: false,
      currentX: closedX,
      targetX: closedX,
      closedX,
      openX,
      closedCollider,
      floorPlan: this.floorPlan,
      animSpeed: 2.2,

      toggle() {
        this.isOpen = !this.isOpen;
        this.targetX = this.isOpen ? this.openX : this.closedX;
        this.isAnimating = true;

        if (this.isOpen) {
          const idx = this.floorPlan.colliders.indexOf(this.closedCollider);
          if (idx !== -1) this.floorPlan.colliders.splice(idx, 1);
        }
      },

      update(dt) {
        if (!this.isAnimating) return;
        const diff = this.targetX - this.currentX;
        const step = Math.sign(diff) * this.animSpeed * dt;

        if (Math.abs(diff) <= Math.abs(step)) {
          this.currentX = this.targetX;
          this.isAnimating = false;
          if (!this.isOpen) {
            if (this.floorPlan.colliders.indexOf(this.closedCollider) === -1) {
              this.floorPlan.colliders.push(this.closedCollider);
            }
          }
        } else {
          this.currentX += step;
        }

        this.group.position.x = this.currentX;
      },
    };

    const interactable = new Interactable(group, {
      id: 'door_balcony_sliding',
      name: 'Balcony Door',
      prompt: '[ E ] Open Balcony Door',
      maxDistance: 2.8,
      onInteract: () => {
        doorObj.toggle();
        interactable.setPrompt(doorObj.isOpen ? '[ E ] Close Balcony Door' : '[ E ] Open Balcony Door');
        return true;
      },
    });

    this.interactionManager.register(interactable);
    this.interactionManager.registerAnimated(doorObj);
    return doorObj;
  }

  // Create visibly locked storage door
  createLockedStorageDoor(doorMesh) {
    let rattleTime = 0;
    const originalX = doorMesh.position.x;

    const doorObj = {
      update(dt) {
        if (rattleTime > 0) {
          rattleTime -= dt;
          doorMesh.position.x = originalX + (Math.random() - 0.5) * 0.02;
          if (rattleTime <= 0) {
            doorMesh.position.x = originalX;
          }
        }
      },
    };

    const interactable = new Interactable(doorMesh, {
      id: 'door_storage_locked',
      name: 'Storage Room Door',
      prompt: '[ E ] Locked — Heavy Padlock',
      maxDistance: 2.6,
      onInteract: (player) => {
        // Rattle padlock
        rattleTime = 0.35;
        if (player && player.hud) {
          player.hud.showNotification('The heavy padlock and chains are sealed tight. A key is required.');
        }
        return false;
      },
    });

    this.interactionManager.register(interactable);
    this.interactionManager.registerAnimated(doorObj);
    return interactable;
  }
}
