import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export class AssetLoader {
  constructor() {
    this.gltfLoader = new GLTFLoader();
    this.gltfLoader.setMeshoptDecoder(MeshoptDecoder);
    this.texLoader = new THREE.TextureLoader();

    this.modelCache = new Map();
    this.texCache = new Map();
    this.matCache = new Map();
  }

  async loadGLTF(url) {
    if (this.modelCache.has(url)) {
      return this.modelCache.get(url);
    }
    const promise = new Promise((resolve, reject) => {
      this.gltfLoader.load(
        url,
        (gltf) => resolve(gltf),
        undefined,
        (err) => reject(new Error(`Failed to load ${url}: ${err?.message || err}`))
      );
    });
    this.modelCache.set(url, promise);
    try {
      return await promise;
    } catch (e) {
      this.modelCache.delete(url);
      console.warn('[AssetLoader]', e.message);
      return null;
    }
  }

  cloneScene(gltf) {
    if (!gltf?.scene) return null;
    const root = gltf.scene.clone(true);
    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return root;
  }

  /**
   * Scales an object so its bounding height equals `targetHeight` (or width/depth via axis),
   * and shifts its geometry root so its bottom sits cleanly at local Y = 0 and X/Z centered.
   */
  normalizeObject(obj, targetSize, axis = 'y', centerXZ = true) {
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const ref = axis === 'x' ? size.x : axis === 'z' ? size.z : axis === 'max' ? Math.max(size.x, size.y, size.z) : size.y;
    const s = ref > 0.0001 ? targetSize / ref : 1;

    const wrapper = new THREE.Group();
    obj.scale.multiplyScalar(s);
    obj.position.set(
      centerXZ ? -center.x * s : 0,
      -box.min.y * s,
      centerXZ ? -center.z * s : 0
    );
    wrapper.add(obj);
    return wrapper;
  }

  async spawn(url, {
    size = 1.0,
    axis = 'y',
    pos = [0, 0, 0],
    rotY = 0,
    centerXZ = true,
    castShadow = true,
    receiveShadow = true,
    doubleSide = false,
  } = {}) {
    const gltf = await this.loadGLTF(url);
    if (!gltf) return null;
    const cloned = this.cloneScene(gltf);
    cloned.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = castShadow;
      obj.receiveShadow = receiveShadow;
      if (doubleSide) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m) m.side = THREE.DoubleSide;
        }
      }
    });
    const wrap = this.normalizeObject(cloned, size, axis, centerXZ);
    wrap.position.set(pos[0], pos[1], pos[2]);
    wrap.rotation.y = rotY;
    return wrap;
  }

  async loadTexture(url, isColor = true) {
    if (this.texCache.has(url)) {
      return this.texCache.get(url);
    }
    const p = new Promise((resolve) => {
      this.texLoader.load(
        url,
        (tex) => {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.anisotropy = 4;
          if (isColor) {
            tex.colorSpace = THREE.SRGBColorSpace;
          }
          resolve(tex);
        },
        undefined,
        () => resolve(null)
      );
    });
    this.texCache.set(url, p);
    return p;
  }

  async createPBRMaterial(texId, {
    repeatX = 1,
    repeatY = 1,
    color = 0xffffff,
    roughness = 0.9,
    metalness = 0.04,
    normalScale = 1.0,
  } = {}) {
    const key = `${texId}_${repeatX}_${repeatY}_${color}_${roughness}_${metalness}`;
    if (this.matCache.has(key)) return this.matCache.get(key);

    const [diff, nor, rough] = await Promise.all([
      this.loadTexture(`/textures/${texId}/diff.jpg`, true),
      this.loadTexture(`/textures/${texId}/nor.jpg`, false),
      this.loadTexture(`/textures/${texId}/rough.jpg`, false),
    ]);

    const cloneWithRepeat = (t) => {
      if (!t) return null;
      const c = t.clone();
      c.wrapS = THREE.RepeatWrapping;
      c.wrapT = THREE.RepeatWrapping;
      c.repeat.set(repeatX, repeatY);
      c.needsUpdate = true;
      return c;
    };

    const mat = new THREE.MeshStandardMaterial({
      color,
      map: cloneWithRepeat(diff),
      normalMap: cloneWithRepeat(nor),
      normalScale: new THREE.Vector2(normalScale, normalScale),
      roughnessMap: cloneWithRepeat(rough),
      roughness,
      metalness,
    });
    this.matCache.set(key, mat);
    return mat;
  }
}
