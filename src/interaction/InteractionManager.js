import * as THREE from 'three';

export class InteractionManager {
  constructor(camera, hud = null) {
    this.camera = camera;
    this.hud = hud;
    this.interactables = [];
    this.raycastMeshes = [];
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 3.5;
    this.centerCoord = new THREE.Vector2(0, 0); // Screen center

    this.currentTarget = null;
    this.animatedObjects = []; // Objects needing delta-time animations (doors, drawers)
  }

  setHUD(hud) {
    this.hud = hud;
  }

  register(interactable) {
    this.interactables.push(interactable);
    this.collectRaycastMeshes(interactable.object3D);
  }

  registerAnimated(obj) {
    this.animatedObjects.push(obj);
  }

  collectRaycastMeshes(obj) {
    if (obj.isMesh) {
      this.raycastMeshes.push(obj);
    }
    if (obj.children) {
      for (const child of obj.children) {
        this.collectRaycastMeshes(child);
      }
    }
  }

  update(dt, isPaused = false) {
    // 1. Update any in-progress object animations
    for (const anim of this.animatedObjects) {
      if (anim.update) {
        anim.update(dt);
      }
    }

    if (isPaused) {
      if (this.currentTarget) {
        this.currentTarget.highlight(false);
        this.currentTarget = null;
      }
      if (this.hud) {
        this.hud.setPrompt(null);
      }
      return;
    }

    // 2. Perform Raycast from center of camera view
    this.raycaster.setFromCamera(this.centerCoord, this.camera);
    const intersects = this.raycaster.intersectObjects(this.raycastMeshes, false);

    let foundTarget = null;
    for (const hit of intersects) {
      let obj = hit.object;
      while (obj && !obj.userData.interactable) {
        obj = obj.parent;
      }

      if (obj && obj.userData.interactable) {
        const interactable = obj.userData.interactable;
        if (hit.distance <= interactable.maxDistance) {
          foundTarget = interactable;
          break;
        }
      }
    }

    // 3. Target change handling
    if (foundTarget !== this.currentTarget) {
      if (this.currentTarget) {
        this.currentTarget.highlight(false);
      }
      this.currentTarget = foundTarget;
      if (this.currentTarget) {
        this.currentTarget.highlight(true);
      }
    }

    // 4. Update HUD prompt
    if (this.hud) {
      if (this.currentTarget) {
        this.hud.setPrompt(this.currentTarget.getPrompt());
      } else {
        this.hud.setPrompt(null);
      }
    }
  }

  triggerInteract(player) {
    if (this.currentTarget) {
      this.currentTarget.interact(player);
      // Refresh prompt after interaction
      if (this.hud) {
        this.hud.setPrompt(this.currentTarget.getPrompt());
      }
      return true;
    }
    return false;
  }

  getCurrentTarget() {
    return this.currentTarget ? this.currentTarget.name : null;
  }
}
