import * as THREE from 'three';
import { ENTITY_DEFS, FLOOR_HEIGHT } from '../world/ManorConfig.js';
import { NAV_NODES, nearestNode, findPath, hasLineOfSight, nodePos } from '../world/ManorGraph.js';

const HOME_NODES = {
  matron: ['foyer_s', 'foyer_w', 'foyer_e', 'dining_c', 'parlor_c', 'chapel_n'],
  stag: ['grave_s', 'grave_m', 'grave_n', 'crypt_door', 'courtyard_e', 'courtyard_w', 'forest_s', 'forest_m'],
  mimic: ['library_c', 'cellar_c', 'chapel_n', 'lab_c', 'kitchen_c'],
  snatcher: ['up_north', 'up_w_n', 'up_w_s', 'up_e_n', 'up_e_s', 'master_n', 'infirm_n'],
};

function makeGlowSprite(hexColor) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const col = new THREE.Color(hexColor);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
  const gr = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  gr.addColorStop(0.0, `rgba(${r},${g},${b},0.65)`);
  gr.addColorStop(0.42, `rgba(${r},${g},${b},0.22)`);
  gr.addColorStop(1.0, `rgba(${r},${g},${b},0.0)`);
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 128, 128);
  const mat = new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(c),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.55,
  });
  return new THREE.Sprite(mat);
}

export class HorrorEntityManager {
  constructor(scene, assets, audio, colliders) {
    this.scene = scene;
    this.assets = assets;
    this.audio = audio;
    this.colliders = colliders;
    this.entities = [];
    this.group = new THREE.Group();
    this.group.name = 'Horror_Entities';
    this.scene.add(this.group);

    this.jumpscareEntity = null;
    this.jumpscareTimer = 0;
  }

  async build() {
    for (const def of ENTITY_DEFS) {
      const gltf = await this.assets.loadGLTF(def.url);
      if (!gltf) continue;

      const raw = gltf.scene.clone(true);
      raw.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(raw);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const scale = size.y > 0.001 ? def.height / size.y : 1;
      raw.scale.multiplyScalar(scale);
      raw.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

      // Make every ghost CLEARLY VISIBLE even in dark rooms via spectral rim emissive tint!
      const glowCol = new THREE.Color(def.auraColor);
      raw.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.receiveShadow = false;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        o.material = mats.length === 1 ? mats[0].clone() : mats.map((m) => m.clone());
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (!m) continue;
          if (m.color) m.color.lerp(new THREE.Color(0xffffff), 0.25);
          m.emissive = glowCol.clone();
          m.emissiveIntensity = 0.52;
        }
      });

      const root = new THREE.Group();
      root.name = `Entity_${def.id}`;
      root.add(raw);

      // Front + overhead dual aura light so silhouettes read cleanly from ANY angle
      const auraFront = new THREE.PointLight(def.auraColor, 11.0, 12.0, 1.45);
      auraFront.position.set(0, def.height * 0.72, 0.75);
      const auraTop = new THREE.PointLight(def.auraColor, 6.5, 9.5, 1.45);
      auraTop.position.set(0, def.height + 0.55, -0.2);
      root.add(auraFront, auraTop);

      // Soft ghostly additive halo sprite so entities can NEVER blend invisible into shadows
      const halo = makeGlowSprite(def.auraColor);
      halo.position.set(0, def.height * 0.58, 0);
      halo.scale.set(def.height * 1.15, def.height * 1.35, 1);
      root.add(halo);

      const homeList = HOME_NODES[def.id] || ['foyer_s'];
      const startPos = nodePos(homeList[0]);
      root.position.set(startPos.x, startPos.y, startPos.z);
      this.group.add(root);

      let mixer = null;
      let action = null;
      if (gltf.animations && gltf.animations.length > 0) {
        mixer = new THREE.AnimationMixer(raw);
        const clip = gltf.animations.find((c) => /walk|run|idle/i.test(c.name)) || gltf.animations[0];
        action = mixer.clipAction(clip);
        action.play();
        action.setEffectiveWeight(0.45);
      }

      this.entities.push({
        def,
        root,
        raw,
        auraFront,
        auraTop,
        halo,
        mixer,
        action,
        homeList,
        homeIdx: 0,
        path: [],
        state: 'guard', // 'guard' | 'roam' | 'investigate' | 'stalk' | 'chase' | 'recoil'
        stateTimer: 4 + Math.random() * 4,
        targetYaw: 0,
        bobPhase: Math.random() * 6.28,
        alertPos: null,
        ritualAggro: false,
      });
    }
  }

  // Triggered when player sprints nearby, opens doors, grabs a Relic Key, or performs the Chapel Ritual
  alertNoise(x, y, z, radius = 19, forceRitual = false) {
    const floor = y >= 2.2 ? 2 : 1;
    for (const e of this.entities) {
      if (e.def.floor !== floor && !forceRitual) continue;
      if (e.state === 'chase' || e.state === 'recoil') continue;
      const d = Math.hypot(e.root.position.x - x, e.root.position.z - z);
      if (forceRitual || d <= radius) {
        e.state = 'investigate';
        e.stateTimer = 8.0;
        e.alertPos = { x, z };
        const startId = nearestNode(e.def.floor, e.root.position.x, e.root.position.z);
        const goalId = nearestNode(e.def.floor, x, z);
        e.path = findPath(e.def.floor, startId, goalId);
        if (forceRitual) e.ritualAggro = true;
      }
    }
  }

  reset() {
    this.jumpscareEntity = null;
    this.jumpscareTimer = 0;
    for (const e of this.entities) {
      const p = nodePos(e.homeList[0]);
      e.root.position.set(p.x, p.y, p.z);
      e.homeIdx = 0;
      e.path = [];
      e.state = 'guard';
      e.stateTimer = 5 + Math.random() * 4;
      e.alertPos = null;
      e.ritualAggro = false;
      e.root.visible = true;
    }
  }

  setNextIntentionalGoal(e) {
    const curNode = nearestNode(e.def.floor, e.root.position.x, e.root.position.z);
    // 25% of the time wander unpredictably into a neighboring domain room; 75% guard own territory!
    if (Math.random() < 0.25) {
      const allSameFloor = Object.keys(NAV_NODES).filter((id) => NAV_NODES[id].floor === e.def.floor);
      const goal = allSameFloor[Math.floor(Math.random() * allSameFloor.length)];
      e.path = findPath(e.def.floor, curNode, goal);
      e.state = 'roam';
      e.stateTimer = 8 + Math.random() * 5;
    } else {
      e.homeIdx = (e.homeIdx + 1) % e.homeList.length;
      const goal = e.homeList[e.homeIdx];
      e.path = findPath(e.def.floor, curNode, goal);
      e.state = 'guard';
      e.stateTimer = 6 + Math.random() * 5;
    }
  }

  stepToward(e, tx, tz, speed, dt) {
    const pos = e.root.position;
    const vx = tx - pos.x;
    const vz = tz - pos.z;
    const d = Math.hypot(vx, vz);
    if (d < 0.08) return 0;
    const step = Math.min(d, speed * dt);
    pos.x += (vx / d) * step;
    pos.z += (vz / d) * step;
    e.targetYaw = Math.atan2(vx, vz);
    return d;
  }

  update(dt, time, player, game) {
    // Dramatic close-up face-to-face jumpscare on death
    if (this.jumpscareEntity) {
      this.jumpscareTimer -= dt;
      const e = this.jumpscareEntity;
      const fwd = new THREE.Vector3();
      player.camera.getWorldDirection(fwd);
      fwd.y = 0;
      fwd.normalize();
      e.root.position.copy(player.pos).addScaledVector(fwd, 1.45);
      e.root.position.y = player.pos.y - 0.05;
      e.root.lookAt(player.pos.x, e.root.position.y, player.pos.z);
      e.auraFront.intensity = 22 + Math.sin(time * 42) * 8;
      e.halo.material.opacity = 0.85;
      if (e.mixer) e.mixer.update(dt * 1.4);
      if (this.jumpscareTimer <= 0) {
        const killer = e.def.name;
        this.jumpscareEntity = null;
        game.finishDeath(killer);
      }
      return { nearestDist: 0, isChasing: true, nearestType: e.def.id, threatDir: null };
    }

    let nearestDist = Infinity;
    let nearestType = 'matron';
    let anyChasing = false;
    let closestThreat = null;
    const playerFloor = player.pos.y >= 2.2 ? 2 : 1;

    for (const e of this.entities) {
      if (e.mixer) e.mixer.update(dt);
      const pos = e.root.position;
      const sameFloor = e.def.floor === playerFloor;
      const dxp = player.pos.x - pos.x;
      const dzp = player.pos.z - pos.z;
      const distPlayer = Math.hypot(dxp, dzp);
      const floorY = e.def.floor === 2 ? FLOOR_HEIGHT : 0;

      if (sameFloor && distPlayer < nearestDist) {
        nearestDist = distPlayer;
        nearestType = e.def.id;
        closestThreat = e;
      }

      // Check real LINE OF SIGHT through walls (monsters NEVER see or lunge through solid walls!)
      const canSee =
        sameFloor &&
        !player.safeZone() &&
        distPlayer < (player.crouching ? e.def.detectRange * 0.65 : e.def.detectRange * 1.35) &&
        hasLineOfSight(pos.x, pos.z, player.pos.x, player.pos.z, floorY, this.colliders);

      // Update state machine
      if (e.state === 'recoil') {
        e.stateTimer -= dt;
        // Back away cleanly along valid path nodes
        if (e.path.length > 0) {
          const wp = nodePos(e.path[0]);
          if (this.stepToward(e, wp.x, wp.z, e.def.patrolSpeed * 1.15, dt) < 0.65) e.path.shift();
        }
        if (e.stateTimer <= 0) this.setNextIntentionalGoal(e);
      } else if (canSee && distPlayer < e.def.detectRange) {
        if (e.state !== 'chase') {
          e.state = 'chase';
          e.stateTimer = 4.5;
          this.audio?.playEntityVoice(e.def.id, 0.95);
          game.notifyDanger(e.def.name);
        }
      } else if (canSee && distPlayer >= e.def.detectRange) {
        e.state = 'stalk';
        e.stateTimer = 3.5;
      } else {
        e.stateTimer -= dt;
        if (e.state === 'chase' && e.stateTimer <= 0) {
          e.state = 'investigate';
          e.stateTimer = 6.0;
          const s = nearestNode(e.def.floor, pos.x, pos.z);
          const g = nearestNode(e.def.floor, player.pos.x, player.pos.z);
          e.path = findPath(e.def.floor, s, g);
        } else if (e.stateTimer <= 0) {
          this.setNextIntentionalGoal(e);
        }
      }

      // Movement execution (strictly path-guided around walls!)
      if (e.state === 'chase') {
        anyChasing = true;
        if (hasLineOfSight(pos.x, pos.z, player.pos.x, player.pos.z, floorY, this.colliders)) {
          this.stepToward(e, player.pos.x, player.pos.z, e.def.chaseSpeed, dt);
        } else {
          if (e.path.length === 0) {
            e.path = findPath(e.def.floor, nearestNode(e.def.floor, pos.x, pos.z), nearestNode(e.def.floor, player.pos.x, player.pos.z));
          }
          if (e.path.length > 0) {
            const wp = nodePos(e.path[0]);
            if (this.stepToward(e, wp.x, wp.z, e.def.chaseSpeed * 0.9, dt) < 0.7) e.path.shift();
          }
        }
        if (e.action) e.action.setEffectiveWeight(0.88);
      } else if (e.state === 'stalk') {
        // Slowly close in at eerie stalking pace so player clearly SEES the entity approaching
        if (distPlayer > 5.5) {
          this.stepToward(e, player.pos.x, player.pos.z, e.def.patrolSpeed * 0.85, dt);
        } else {
          e.targetYaw = Math.atan2(dxp, dzp);
        }
        if (e.action) e.action.setEffectiveWeight(0.45);
      } else if (e.state === 'investigate' || e.state === 'roam' || e.state === 'guard') {
        const sp = e.state === 'investigate' ? e.def.patrolSpeed * 1.15 : e.def.patrolSpeed * 0.85;
        if (e.path.length > 0) {
          const wp = nodePos(e.path[0]);
          if (this.stepToward(e, wp.x, wp.z, sp, dt) < 0.65) e.path.shift();
        } else if (e.state === 'guard') {
          // Gently scan side-to-side like watching the corridor
          e.targetYaw += Math.sin(time * 0.6 + e.bobPhase) * 0.35 * dt;
        } else {
          this.setNextIntentionalGoal(e);
        }
        if (e.action) e.action.setEffectiveWeight(e.path.length > 0 ? 0.5 : 0.25);
      }

      // Smooth yaw interpolation (no stiff snapping!)
      let diff = e.targetYaw - e.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      e.root.rotation.y += diff * Math.min(1, dt * 6.5);

      pos.y = floorY + Math.sin(time * 2.2 + e.bobPhase) * 0.045;
      const isHot = e.state === 'chase' || e.state === 'stalk';
      e.auraFront.intensity = isHot ? 18.0 + Math.sin(time * 14) * 4.0 : 10.5;
      e.halo.material.opacity = isHot ? 0.72 + Math.sin(time * 10) * 0.14 : 0.44;

      // Contact strike requires SAME FLOOR + DIRECT LINE OF SIGHT (never through walls!)
      if (
        sameFloor &&
        e.state !== 'recoil' &&
        distPlayer < 1.38 &&
        player.invuln <= 0 &&
        hasLineOfSight(pos.x, pos.z, player.pos.x, player.pos.z, floorY, this.colliders)
      ) {
        // Swing player's camera toward attacker so they ALWAYS see what hit them!
        player.lookToward(pos.x, pos.z);
        const died = game.applyDamage(e.def.damage, e.def.name);
        if (died) {
          this.jumpscareEntity = e;
          this.jumpscareTimer = 1.25;
          this.audio?.playJumpscare();
          return { nearestDist: 0, isChasing: true, nearestType: e.def.id, threatDir: 0 };
        }
        // Recoil safely along valid path away from player
        e.state = 'recoil';
        e.stateTimer = 4.0;
        const fleeNode = e.homeList[(e.homeIdx + 2) % e.homeList.length];
        e.path = findPath(e.def.floor, nearestNode(e.def.floor, pos.x, pos.z), fleeNode);
      }
    }

    // Relative bearing angle to nearest threatening entity for HUD compass warning arc
    let threatDir = null;
    if (closestThreat && nearestDist < 18) {
      const worldAng = Math.atan2(player.pos.x - closestThreat.root.position.x, player.pos.z - closestThreat.root.position.z);
      let rel = worldAng - player.yaw;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      threatDir = rel;
    }

    return { nearestDist, isChasing: anyChasing, nearestType, threatDir };
  }

  getSummary() {
    return this.entities.map((e) => {
      const p = e.root.position;
      return `${e.def.name} [${e.state.toUpperCase()}] F${e.def.floor} (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`;
    });
  }
}
