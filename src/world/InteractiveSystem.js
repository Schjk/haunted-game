import * as THREE from 'three';
import { DOORS, RELIC_KEYS, MEDIKIT_SPAWNS, BATTERY_SPAWNS } from './ManorConfig.js';
import { JOURNAL_NOTES, KEY_STORY_LINES, ALTAR_POS, GATE_ESCAPE_POS } from './StoryData.js';

export class InteractiveSystem {
  constructor(scene, assets, audio, colliders) {
    this.scene = scene;
    this.assets = assets;
    this.audio = audio;
    this.colliders = colliders;

    this.group = new THREE.Group();
    this.group.name = 'Interactive_Props';
    this.scene.add(this.group);

    this.doors = [];
    this.pickups = [];
    this.notes = [];
    this.escapeBeacon = null;
    this.altarBeacon = null;
    this.escapePos = new THREE.Vector3(...GATE_ESCAPE_POS);
    this.altarPos = new THREE.Vector3(...ALTAR_POS);
    this.totalKeys = RELIC_KEYS.length;
  }

  async build() {
    const woodMat = await this.assets.createPBRMaterial('dark_paneled_wood', {
      repeatX: 1, repeatY: 1, color: 0x9c7b5d, roughness: 0.72,
    });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a84f, metalness: 0.85, roughness: 0.3 });

    // 1. Hinged interactive manor doors
    for (const def of DOORS) {
      const pivot = new THREE.Group();
      pivot.position.set(def.x, def.y, def.z);
      pivot.rotation.y = def.rotY;
      const hingeOffset = new THREE.Vector3(-def.width / 2, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), def.rotY);
      pivot.position.add(hingeOffset);

      const slab = new THREE.Mesh(new THREE.BoxGeometry(def.width, 2.6, 0.14), woodMat);
      slab.position.set(def.width / 2, 1.3, 0);
      slab.castShadow = true;
      slab.receiveShadow = true;
      pivot.add(slab);

      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), brassMat);
      knob.position.set(def.width - 0.25, 1.12, 0.1);
      const knob2 = knob.clone();
      knob2.position.z = -0.1;
      pivot.add(knob, knob2);
      this.group.add(pivot);

      const box = new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(def.x, def.y + 1.3, def.z),
        def.rotY === 0 ? new THREE.Vector3(def.width, 2.6, 0.25) : new THREE.Vector3(0.25, 2.6, def.width)
      );
      this.colliders.push(box);

      this.doors.push({
        def, pivot, box, closedBox: box.clone(),
        open: false, angle: 0, targetAngle: 0, baseRotY: def.rotY,
      });
    }

    // 2. 5 glowing floating Relic Keys
    for (const k of RELIC_KEYS) {
      const model = await this.assets.spawn('/models/props/key-gold.glb', {
        size: 0.62, axis: 'max', pos: k.pos, castShadow: false,
      });
      if (model) {
        model.traverse((o) => {
          if (o.isMesh && o.material) {
            o.material = o.material.clone();
            o.material.emissive = new THREE.Color(0xffbe38);
            o.material.emissiveIntensity = 2.0;
          }
        });
      }
      const root = model || new THREE.Mesh(new THREE.OctahedronGeometry(0.26), brassMat);
      root.position.set(...k.pos);
      const light = new THREE.PointLight(0xffb844, 8.5, 8.0, 1.5);
      light.position.set(0, 0.25, 0);
      root.add(light);
      this.group.add(root);
      this.pickups.push({
        id: k.id, kind: 'key', label: `Take ${k.label}`,
        pos: new THREE.Vector3(...k.pos), baseY: k.pos[1], mesh: root, taken: false,
      });
    }

    // 3. 6 Readable Glowing Journal Lore Notes (Clara's Story!)
    const paperMat = new THREE.MeshStandardMaterial({
      color: 0xf4e4c2, emissive: 0xd9a85b, emissiveIntensity: 0.72, roughness: 0.75, side: THREE.DoubleSide,
    });
    for (const n of JOURNAL_NOTES) {
      const sheet = new THREE.Group();
      const page = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.48), paperMat);
      page.rotation.x = -0.35;
      const glow = new THREE.PointLight(0xf2cb80, 4.2, 5.5, 1.5);
      glow.position.set(0, 0.25, 0.12);
      sheet.add(page, glow);
      sheet.position.set(...n.pos);
      this.group.add(sheet);
      this.notes.push({
        data: n, pos: new THREE.Vector3(...n.pos), baseY: n.pos[1], mesh: sheet, read: false,
      });
    }

    // 4. Medikits & Batteries
    for (const m of MEDIKIT_SPAWNS) {
      const model = await this.assets.spawn('/models/props/medical_box/medical_box.gltf', { size: 0.36, pos: m.pos });
      const root = model || new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.24), new THREE.MeshStandardMaterial({ color: 0xcc3333 }));
      root.position.set(...m.pos);
      const l = new THREE.PointLight(0xff5555, 2.8, 4.2, 1.5);
      l.position.set(0, 0.25, 0);
      root.add(l);
      this.group.add(root);
      this.pickups.push({
        id: m.id, kind: 'medikit', label: 'Take Medikit (+50 HP)',
        pos: new THREE.Vector3(...m.pos), baseY: m.pos[1], mesh: root, taken: false,
      });
    }

    for (const b of BATTERY_SPAWNS) {
      const model = await this.assets.spawn('/models/props/battery-big.glb', { size: 0.28, pos: b.pos });
      const root = model || new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.22), brassMat);
      root.position.set(...b.pos);
      const l = new THREE.PointLight(0xffcc55, 2.5, 4.0, 1.5);
      l.position.set(0, 0.22, 0);
      root.add(l);
      this.group.add(root);
      this.pickups.push({
        id: b.id, kind: 'battery', label: 'Take Battery (Flashlight)',
        pos: new THREE.Vector3(...b.pos), baseY: b.pos[1], mesh: root, taken: false,
      });
    }

    // 5. Ritual Chapel Banishing Seal Ring (flares bright crimson-gold once 5/5 keys found!)
    const altarRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.07, 12, 36),
      new THREE.MeshStandardMaterial({
        color: 0x6b2828, emissive: 0xff6a2b, emissiveIntensity: 0.25, transparent: true, opacity: 0.78,
      })
    );
    altarRing.rotation.x = Math.PI / 2;
    altarRing.position.set(ALTAR_POS[0], 0.09, ALTAR_POS[2]);
    this.group.add(altarRing);
    this.altarBeacon = altarRing;

    // 6. South Estate Escape Gate Sigil (emerald-gold beacon once Ritual is complete!)
    const gateRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.2, 0.07, 12, 36),
      new THREE.MeshStandardMaterial({
        color: 0x3b485a, emissive: 0x26e09e, emissiveIntensity: 0.15, transparent: true, opacity: 0.75,
      })
    );
    gateRing.rotation.x = Math.PI / 2;
    gateRing.position.set(0, 0.08, 22.8);
    this.group.add(gateRing);
    this.escapeBeacon = gateRing;
  }

  reset() {
    for (const p of this.pickups) { p.taken = false; p.mesh.visible = true; }
    for (const n of this.notes) { n.read = false; }
    for (const d of this.doors) {
      d.open = false; d.angle = 0; d.targetAngle = 0;
      d.pivot.rotation.y = d.baseRotY;
      d.box.copy(d.closedBox);
    }
    if (this.altarBeacon) this.altarBeacon.material.emissiveIntensity = 0.25;
    if (this.escapeBeacon) this.escapeBeacon.material.emissiveIntensity = 0.15;
  }

  getObjectiveTarget(game) {
    if (!game.claraRead) {
      const n = this.notes.find((x) => x.data.id === 'note_clara');
      if (n) return { pos: n.pos, label: "Clara's Letter (Foyer)" };
    }
    if (game.keysCollected < this.totalKeys) {
      const k = this.pickups.find((p) => p.kind === 'key' && !p.taken);
      if (k) return { pos: k.pos, label: k.label.replace('Take ', '') };
    }
    if (!game.ritualDone) {
      return { pos: this.altarPos, label: 'Ritual Chapel Altar' };
    }
    return { pos: this.escapePos, label: 'South Estate Gate' };
  }

  findInteractTarget(camPos, camDir, game) {
    let best = null;
    let bestScore = Infinity;

    for (const n of this.notes) {
      const to = n.pos.clone().sub(camPos);
      const dist = to.length();
      if (dist > 3.2) continue;
      to.normalize();
      const dot = to.dot(camDir);
      if (dot < 0.7) continue;
      const score = dist * (1.2 - dot);
      if (score < bestScore) {
        bestScore = score;
        best = { type: 'note', note: n, prompt: `[E] Read "${n.data.title}"` };
      }
    }

    for (const p of this.pickups) {
      if (p.taken) continue;
      const to = p.pos.clone().sub(camPos);
      const dist = to.length();
      if (dist > 3.2) continue;
      to.normalize();
      const dot = to.dot(camDir);
      if (dot < 0.7) continue;
      const score = dist * (1.2 - dot);
      if (score < bestScore) {
        bestScore = score;
        best = { type: 'pickup', item: p, prompt: `[E] ${p.label}` };
      }
    }

    for (const d of this.doors) {
      const center = new THREE.Vector3(d.def.x, d.def.y + 1.3, d.def.z);
      const to = center.sub(camPos);
      const dist = to.length();
      if (dist > 3.5) continue;
      to.normalize();
      const dot = to.dot(camDir);
      if (dot < 0.64) continue;
      const score = dist * (1.25 - dot);
      if (score < bestScore) {
        bestScore = score;
        best = { type: 'door', door: d, prompt: `[E] ${d.open ? 'Close' : 'Open'} ${d.def.label}` };
      }
    }

    // Ritual Chapel Altar prompt
    if (camPos.distanceTo(this.altarPos) < 4.2) {
      const toA = this.altarPos.clone().sub(camPos).normalize();
      if (toA.dot(camDir) > 0.3) {
        if (game.ritualDone) {
          best = { type: 'info', prompt: 'Seal Shattered — Run to the South Estate Gate!' };
        } else if (game.keysCollected >= this.totalKeys) {
          best = { type: 'ritual', prompt: '[E] Break the Blackwood Seal (Banishing Ritual)' };
        } else {
          best = { type: 'info', prompt: `Ritual Altar — Bring ${this.totalKeys - game.keysCollected} more Relic Keys` };
        }
      }
    }

    // Escape Gate prompt
    if (camPos.distanceTo(this.escapePos) < 4.2) {
      const toG = this.escapePos.clone().sub(camPos).normalize();
      if (toG.dot(camDir) > 0.3) {
        if (game.ritualDone) {
          best = { type: 'escape', prompt: '[E] ESCAPE BLACKWOOD MANOR!' };
        } else if (game.keysCollected >= this.totalKeys) {
          best = { type: 'info', prompt: 'Gate Ward Active — Break the Seal at the Ritual Chapel Altar!' };
        } else {
          best = { type: 'info', prompt: `Estate Gate Locked — Recover ${this.totalKeys - game.keysCollected} more Relic Keys` };
        }
      }
    }

    return best;
  }

  interact(target, game) {
    if (!target) return false;

    if (target.type === 'note') {
      const n = target.note;
      n.read = true;
      game.openNote(n.data);
      return true;
    }

    if (target.type === 'pickup') {
      const p = target.item;
      if (p.taken) return false;
      p.taken = true;
      p.mesh.visible = false;
      if (p.kind === 'key') {
        game.keysCollected++;
        this.audio?.playKeyPickup();
        const storyLine = KEY_STORY_LINES[p.id] || `Recovered ${p.label.replace('Take ', '')}!`;
        game.notify(`${p.label.replace('Take ', '')} (${game.keysCollected}/${this.totalKeys}) — ${storyLine}`, 4800);
        game.entities.alertNoise(p.pos.x, p.pos.y, p.pos.z, 22, false);
        if (game.keysCollected >= this.totalKeys) {
          game.audio?.playThunder(0.95);
          game.notify('All 5 Relic Keys found! Return to the Ritual Chapel Altar to break the curse!', 5500);
        }
      } else if (p.kind === 'medikit') {
        game.medikits++;
        this.audio?.playItemPickup();
        game.notify('Picked up Medikit. Press [H] to heal.');
      } else if (p.kind === 'battery') {
        game.batteries++;
        this.audio?.playItemPickup();
        game.notify('Picked up Battery. Press [B] to recharge flashlight.');
      }
      return true;
    }

    if (target.type === 'door') {
      const d = target.door;
      d.open = !d.open;
      d.targetAngle = d.open ? Math.PI * 0.56 : 0;
      if (d.open) d.box.makeEmpty();
      else d.box.copy(d.closedBox);
      this.audio?.playDoorCreak(d.open);
      // Opening/closing doors creates real sound that nearby ghosts investigate!
      game.entities.alertNoise(d.def.x, d.def.y, d.def.z, 16, false);
      return true;
    }

    if (target.type === 'ritual' && game.keysCollected >= this.totalKeys && !game.ritualDone) {
      game.startRitual();
      return true;
    }

    if (target.type === 'escape' && game.ritualDone) {
      game.triggerWin();
      return true;
    }

    return false;
  }

  update(dt, time, game) {
    for (const p of this.pickups) {
      if (p.taken) continue;
      p.mesh.rotation.y += dt * (p.kind === 'key' ? 1.8 : 0.7);
      p.mesh.position.y = p.baseY + Math.sin(time * 2.2 + p.baseY) * (p.kind === 'key' ? 0.14 : 0.04);
    }

    for (const n of this.notes) {
      n.mesh.rotation.y += dt * 0.9;
      n.mesh.position.y = n.baseY + Math.sin(time * 2.0 + n.baseY) * 0.07;
    }

    for (const d of this.doors) {
      if (Math.abs(d.angle - d.targetAngle) > 0.005) {
        d.angle += (d.targetAngle - d.angle) * Math.min(1, dt * 6.5);
        d.pivot.rotation.y = d.baseRotY + d.angle;
      }
    }

    if (this.altarBeacon) {
      const ready = game.keysCollected >= this.totalKeys && !game.ritualDone;
      this.altarBeacon.material.emissiveIntensity = game.ritualDone
        ? 0.12
        : ready ? 2.6 + Math.sin(time * 6) * 0.9 : 0.25;
      this.altarBeacon.scale.setScalar(game.ritualActive ? 1.0 + Math.sin(time * 12) * 0.12 : 1.0);
    }

    if (this.escapeBeacon) {
      this.escapeBeacon.material.emissiveIntensity = game.ritualDone
        ? 2.8 + Math.sin(time * 5) * 1.0
        : 0.14;
    }
  }
}
