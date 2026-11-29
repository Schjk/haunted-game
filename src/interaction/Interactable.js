import * as THREE from 'three';

export class Interactable {
  constructor(object3D, options = {}) {
    this.object3D = object3D;
    this.id = options.id || THREE.MathUtils.generateUUID();
    this.name = options.name || 'Object';
    this.prompt = options.prompt || '[ E ] Interact';
    this.maxDistance = options.maxDistance || 2.8;
    this.onInteract = options.onInteract || null;
    this.isTargeted = false;

    // Attach reference to object3D and its children for raycast detection
    this.attachToMesh(this.object3D);

    // Cache original materials for highlighting
    this.originalEmissives = new Map();
    this.cacheMaterials(this.object3D);
  }

  attachToMesh(obj) {
    obj.userData.interactable = this;
    if (obj.children) {
      for (const child of obj.children) {
        this.attachToMesh(child);
      }
    }
  }

  cacheMaterials(obj) {
    if (obj.material) {
      const mat = obj.material;
      if (mat.emissive) {
        this.originalEmissives.set(obj, {
          color: mat.emissive.clone(),
          intensity: mat.emissiveIntensity !== undefined ? mat.emissiveIntensity : 1.0,
        });
      }
    }
    if (obj.children) {
      for (const child of obj.children) {
        this.cacheMaterials(child);
      }
    }
  }

  setPrompt(newPrompt) {
    this.prompt = newPrompt;
  }

  getPrompt() {
    return this.prompt;
  }

  highlight(enable) {
    if (this.isTargeted === enable) return;
    this.isTargeted = enable;

    const applyHighlight = (obj) => {
      if (obj.material && obj.material.emissive) {
        if (enable) {
          // Subtle warm glow on targeted object
          obj.material.emissive.setHex(0x3a3020);
        } else {
          const cached = this.originalEmissives.get(obj);
          if (cached) {
            obj.material.emissive.copy(cached.color);
          } else {
            obj.material.emissive.setHex(0x000000);
          }
        }
      }
      if (obj.children) {
        for (const child of obj.children) {
          applyHighlight(child);
        }
      }
    };

    applyHighlight(this.object3D);
  }

  interact(player) {
    if (this.onInteract) {
      return this.onInteract(player);
    }
    return true;
  }
}
