import * as THREE from 'three';
import { AssetLoader } from './assets/AssetLoader.js';
import { AudioManager } from './audio/AudioManager.js';
import { ManorBuilder } from './world/ManorBuilder.js';
import { InteractiveSystem } from './world/InteractiveSystem.js';
import { HorrorEntityManager } from './entities/HorrorEntityManager.js';
import { Player } from './player/Player.js';
import { FLOOR_HEIGHT } from './world/ManorConfig.js';
import { STORY_CHAPTERS } from './world/StoryData.js';

const STORAGE_KEY = 'blackwood_manor_settings_v1';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.mode = 'loading'; // 'loading'|'start'|'playing'|'note'|'journal'|'paused'|'dead'|'win'
    this.isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0c1628);
    this.scene.fog = new THREE.FogExp2(0x101c31, 0.012);

    this.camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 180);
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.isTouch,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.28;

    this.assets = new AssetLoader();
    this.audio = new AudioManager();
    this.manor = new ManorBuilder(this.scene, this.assets, this.audio);
    this.interact = new InteractiveSystem(this.scene, this.assets, this.audio, this.manor.colliders);
    this.entities = new HorrorEntityManager(this.scene, this.assets, this.audio, this.manor.colliders);
    this.player = new Player(this.camera, canvas, this.manor.colliders, this.assets, this.audio);

    this.health = 100;
    this.keysCollected = 0;
    this.medikits = 2;
    this.batteries = 2;
    this.elapsed = 0;
    this.claraRead = false;
    this.readNotes = [];
    this.ritualActive = false;
    this.ritualProgress = 0;
    this.ritualDone = false;

    this.currentTarget = null;
    this.notifyTimer = 0;
    this.dangerToastCooldown = 0;
    this.damageFlash = 0;
    this.debugOpen = false;
    this.fpsSmooth = 60;

    this.applyQuality(this.isTouch ? 'low' : 'balanced');
    this.clock = new THREE.Clock();
    this.bindUI();
    this.loadSettings();
    window.addEventListener('resize', () => this.onResize());
  }

  applyQuality(level) {
    if (level === 'high') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
    } else if (level === 'balanced') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      this.renderer.shadowMap.enabled = true;
    } else {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    }
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  loadSettings() {
    try {
      const s = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (typeof s.volume === 'number') {
        this.audio.setVolume(s.volume);
        const vs = document.getElementById('volume-slider');
        if (vs) vs.value = String(Math.round(s.volume * 100));
        const vl = document.getElementById('vol-label');
        if (vl) vl.textContent = `${Math.round(s.volume * 100)}%`;
      }
      if (typeof s.muted === 'boolean') {
        this.audio.setMuted(s.muted);
        const mt = document.getElementById('mute-toggle');
        if (mt) mt.checked = s.muted;
      }
      if (typeof s.sens === 'number') {
        this.player.sensitivity = s.sens;
        const ss = document.getElementById('sens-slider');
        if (ss) ss.value = String(s.sens);
        const sl = document.getElementById('sens-label');
        if (sl) sl.textContent = `${s.sens.toFixed(1)}x`;
      }
      if (s.gfx) {
        const gs = document.getElementById('gfx-select');
        if (gs) gs.value = s.gfx;
        this.applyQuality(s.gfx);
      }
    } catch {
      // Ignore storage errors
    }
  }

  saveSettings() {
    try {
      const gs = document.getElementById('gfx-select');
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        volume: this.audio.volume,
        muted: this.audio.muted,
        sens: this.player.sensitivity,
        gfx: gs ? gs.value : 'balanced',
      }));
    } catch {
      // Ignore storage errors
    }
  }

  async init(onProgress) {
    await this.manor.build(onProgress);
    onProgress(0.94, 'Placing relic keys, lore notes & doors...');
    await this.interact.build();
    onProgress(0.97, 'Awakening bound guardians...');
    await Promise.all([
      this.entities.build(),
      this.player.loadFlashlightModel(),
    ]);
    onProgress(1.0, 'Ready.');

    this.player.setViewVisible(false);
    this.mode = 'start';
    this.clock.start();
    this.loop();
  }

  bindUI() {
    this.el = {
      hud: document.getElementById('hud'),
      start: document.getElementById('start-screen'),
      pause: document.getElementById('pause-screen'),
      death: document.getElementById('death-screen'),
      win: document.getElementById('win-screen'),
      noteModal: document.getElementById('note-modal'),
      noteLoc: document.getElementById('note-loc'),
      noteTitle: document.getElementById('note-title'),
      noteBody: document.getElementById('note-body'),
      journalModal: document.getElementById('journal-modal'),
      journalList: document.getElementById('journal-list'),
      room: document.getElementById('room-name'),
      chapter: document.getElementById('chapter-label'),
      keys: document.getElementById('keys-count'),
      notesCount: document.getElementById('notes-count'),
      objText: document.getElementById('objective-text'),
      compArrow: document.getElementById('compass-arrow'),
      compLabel: document.getElementById('compass-label'),
      compDist: document.getElementById('compass-dist'),
      ritualBar: document.getElementById('ritual-bar'),
      ritualFill: document.getElementById('ritual-fill'),
      barHp: document.getElementById('bar-hp'),
      valHp: document.getElementById('val-hp'),
      barStm: document.getElementById('bar-stamina'),
      valStm: document.getElementById('val-stamina'),
      barBat: document.getElementById('bar-battery'),
      valBat: document.getElementById('val-battery'),
      barEmf: document.getElementById('bar-emf'),
      valEmf: document.getElementById('val-emf'),
      cMed: document.getElementById('count-medikit'),
      cBat: document.getElementById('count-battery'),
      prompt: document.getElementById('interact-prompt'),
      notify: document.getElementById('notification'),
      dmgVig: document.getElementById('damage-vignette'),
      dngVig: document.getElementById('danger-vignette'),
      threatArrow: document.getElementById('threat-arrow'),
      debug: document.getElementById('debug-panel'),
      debugContent: document.getElementById('debug-content'),
      touch: document.getElementById('touch-controls'),
    };

    this.player.callbacks = {
      isPlaying: () => this.mode === 'playing',
      onInteract: () => {
        if (this.mode === 'note') this.closeNote();
        else if (this.mode === 'playing') this.interact.interact(this.currentTarget, this);
      },
      onMedikit: () => this.useMedikit(),
      onBattery: () => this.useBattery(),
      onToggleJournal: () => this.toggleJournal(),
      onNotify: (m) => this.notify(m),
      onToggleDebug: () => {
        this.debugOpen = !this.debugOpen;
        this.el.debug.classList.toggle('hidden', !this.debugOpen);
      },
      onPauseToggle: () => {
        if (this.mode === 'note') this.closeNote();
        else if (this.mode === 'journal') this.toggleJournal();
        else if (this.mode === 'playing') this.setPaused(true);
        else if (this.mode === 'paused') this.setPaused(false);
      },
    };

    document.getElementById('fullscreen-btn')?.addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    });
    document.getElementById('note-close')?.addEventListener('click', () => this.closeNote());
    document.getElementById('journal-close')?.addEventListener('click', () => this.toggleJournal());
    document.getElementById('btn-medikit')?.addEventListener('click', () => this.useMedikit());
    document.getElementById('btn-battery')?.addEventListener('click', () => this.useBattery());
    document.getElementById('btn-journal')?.addEventListener('click', () => this.toggleJournal());
    document.getElementById('btn-pause')?.addEventListener('click', () => { if (this.mode === 'playing') this.setPaused(true); });
    document.getElementById('resume-button')?.addEventListener('click', () => this.setPaused(false));
    document.getElementById('pause-restart-button')?.addEventListener('click', () => this.restart());
    document.getElementById('restart-button')?.addEventListener('click', () => this.restart());
    document.getElementById('win-restart-button')?.addEventListener('click', () => this.restart());

    const volSlider = document.getElementById('volume-slider');
    const volLabel = document.getElementById('vol-label');
    volSlider?.addEventListener('input', () => {
      const v = Number(volSlider.value) / 100;
      this.audio.setVolume(v);
      volLabel.textContent = `${volSlider.value}%`;
      this.saveSettings();
    });
    const muteToggle = document.getElementById('mute-toggle');
    muteToggle?.addEventListener('change', () => { this.audio.setMuted(muteToggle.checked); this.saveSettings(); });
    const sensSlider = document.getElementById('sens-slider');
    const sensLabel = document.getElementById('sens-label');
    sensSlider?.addEventListener('input', () => {
      this.player.sensitivity = Number(sensSlider.value);
      sensLabel.textContent = `${Number(sensSlider.value).toFixed(1)}x`;
      this.saveSettings();
    });
    const gfxSelect = document.getElementById('gfx-select');
    gfxSelect?.addEventListener('change', () => { this.applyQuality(gfxSelect.value); this.saveSettings(); });

    // F3 Quick Teleports
    const tp = (x, y, z, yaw = 0) => { this.player.invuln = 2.0; this.player.spawn(x, y, z, yaw); };
    document.getElementById('dbg-courtyard')?.addEventListener('click', () => tp(4.8, 0, 19.2, 0.34));
    document.getElementById('dbg-foyer')?.addEventListener('click', () => tp(0, 0, 7.6, 0));
    document.getElementById('dbg-chapel')?.addEventListener('click', () => tp(0, 0, -9.8, 0));
    document.getElementById('dbg-upstairs')?.addEventListener('click', () => tp(0, FLOOR_HEIGHT, -1.6, Math.PI));
    document.getElementById('dbg-graveyard')?.addEventListener('click', () => tp(22.0, 0, 10.0, 0));
    document.getElementById('dbg-crypt')?.addEventListener('click', () => tp(26.5, 0, -6.2, 0));
    document.getElementById('dbg-givekey')?.addEventListener('click', () => {
      this.keysCollected = Math.min(5, this.keysCollected + 1);
      this.audio.playKeyPickup();
      this.notify(`Debug: Relic Keys ${this.keysCollected}/5`);
    });

    if (this.isTouch) this.bindTouchControls();
  }

  bindTouchControls() {
    const zone = document.getElementById('joystick-zone');
    const knob = document.getElementById('joystick-knob');
    if (!zone || !knob) return;
    let activeId = null;
    zone.addEventListener('touchstart', (e) => { activeId = e.changedTouches[0].identifier; }, { passive: true });
    zone.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== activeId) continue;
        const r = zone.getBoundingClientRect();
        const dx = Math.max(-42, Math.min(42, t.clientX - (r.left + r.width / 2)));
        const dy = Math.max(-42, Math.min(42, t.clientY - (r.top + r.height / 2)));
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        this.player.touchMove.x = dx / 42;
        this.player.touchMove.y = dy / 42;
      }
    }, { passive: true });
    const resetJoy = () => {
      activeId = null;
      knob.style.transform = '';
      this.player.touchMove.x = 0;
      this.player.touchMove.y = 0;
    };
    zone.addEventListener('touchend', resetJoy);
    zone.addEventListener('touchcancel', resetJoy);

    document.getElementById('touch-interact')?.addEventListener('touchstart', () => {
      if (this.mode === 'note') this.closeNote();
      else this.interact.interact(this.currentTarget, this);
    });
    document.getElementById('touch-flashlight')?.addEventListener('touchstart', () => this.player.toggleFlashlight());
    document.getElementById('touch-crouch')?.addEventListener('touchstart', () => { this.player.crouching = !this.player.crouching; });
    const runBtn = document.getElementById('touch-sprint');
    runBtn?.addEventListener('touchstart', () => { this.player.touchSprint = true; });
    runBtn?.addEventListener('touchend', () => { this.player.touchSprint = false; });
  }

  start() {
    this.audio.unlock();
    this.audio.playStartSting();
    this.el.start.classList.add('hidden');
    this.el.hud.classList.remove('hidden');
    if (this.isTouch) this.el.touch.classList.remove('hidden');
    this.player.reset();
    this.player.setViewVisible(true);
    this.health = 100;
    this.keysCollected = 0;
    this.medikits = 2;
    this.batteries = 2;
    this.elapsed = 0;
    this.claraRead = false;
    this.readNotes = [];
    this.ritualActive = false;
    this.ritualProgress = 0;
    this.ritualDone = false;
    this.el.ritualBar.classList.add('hidden');
    this.mode = 'playing';
    this.audio.setPaused(false);
    this.notify("Enter Blackwood Manor and find Clara's letter in the Grand Foyer.", 4800);
    this.player.requestLock();
  }

  restart() {
    this.el.pause.classList.add('hidden');
    this.el.death.classList.add('hidden');
    this.el.win.classList.add('hidden');
    this.el.noteModal.classList.add('hidden');
    this.el.journalModal.classList.add('hidden');
    this.interact.reset();
    this.entities.reset();
    this.start();
  }

  openNote(noteData) {
    if (!this.readNotes.some((n) => n.id === noteData.id)) {
      this.readNotes.push(noteData);
    }
    if (noteData.id === 'note_clara') this.claraRead = true;
    this.audio.playItemPickup();
    this.mode = 'note';
    document.exitPointerLock?.();
    this.el.noteLoc.textContent = noteData.location;
    this.el.noteTitle.textContent = noteData.title;
    this.el.noteBody.textContent = noteData.body;
    this.el.noteModal.classList.remove('hidden');
  }

  closeNote() {
    this.el.noteModal.classList.add('hidden');
    this.mode = 'playing';
    this.player.requestLock();
  }

  toggleJournal() {
    if (this.mode === 'journal') {
      this.el.journalModal.classList.add('hidden');
      this.mode = 'playing';
      this.player.requestLock();
      return;
    }
    if (this.mode !== 'playing') return;
    document.exitPointerLock?.();
    this.mode = 'journal';
    this.el.journalList.innerHTML = this.readNotes.length === 0
      ? '<p class="modal-sub">No journal pages discovered yet. Explore the manor for glowing notes.</p>'
      : this.readNotes.map((n) => `<div class="journal-entry"><h3>${n.title} <small>(${n.location})</small></h3><p>${n.body}</p></div>`).join('');
    this.el.journalModal.classList.remove('hidden');
  }

  startRitual() {
    if (this.ritualActive || this.ritualDone) return;
    this.ritualActive = true;
    this.ritualProgress = 0;
    this.el.ritualBar.classList.remove('hidden');
    this.audio.playThunder(1.0);
    this.player.addShake(0.65);
    this.entities.alertNoise(0, 0, -13.6, 50, true);
    this.notify('THE MANOR SCREAMS! Hold your ground near the altar — breaking the seal!', 3600);
  }

  setPaused(p) {
    this.mode = p ? 'paused' : 'playing';
    this.el.pause.classList.toggle('hidden', !p);
    this.audio.setPaused(p);
    if (p) document.exitPointerLock?.();
    else this.player.requestLock();
  }

  useMedikit() {
    if (this.mode !== 'playing') return;
    if (this.medikits <= 0) return this.notify('No Medikits remaining.');
    if (this.health >= 100) return this.notify('Health is already full.');
    this.medikits--;
    this.health = Math.min(100, this.health + 50);
    this.audio.playItemPickup();
    this.notify('Used Medikit (+50 HP).');
  }

  useBattery() {
    if (this.mode !== 'playing') return;
    if (this.batteries <= 0) return this.notify('No Batteries remaining.');
    if (this.player.battery >= 99) return this.notify('Flashlight battery is already full.');
    this.batteries--;
    this.player.battery = 100;
    this.player.flashlightOn = true;
    this.audio.playFlashlightClick(true);
    this.notify('Replaced Flashlight Battery (100%).');
  }

  notifyDanger(name) {
    if (this.dangerToastCooldown > 0) return;
    this.dangerToastCooldown = 5.0;
    this.player.addShake(0.28);
    this.notify(`${name} spotted you! Break line-of-sight or crouch!`, 2600);
  }

  applyDamage(amount, attackerName) {
    this.health = Math.max(0, this.health - amount);
    this.damageFlash = 1.0;
    this.player.invuln = 3.8;
    this.player.addShake(0.85);
    this.audio.playHitDamage();
    this.notify(`${attackerName} struck you! Run!`);
    return this.health <= 0;
  }

  finishDeath(killerName) {
    this.mode = 'dead';
    document.exitPointerLock?.();
    this.el.hud.classList.add('hidden');
    this.el.death.classList.remove('hidden');
    document.getElementById('death-reason').textContent = `${killerName} claimed your soul inside Blackwood Manor.`;
    document.getElementById('death-stats').innerHTML =
      `Keys Found: <strong>${this.keysCollected} / 5</strong><br/>Notes Read: <strong>${this.readNotes.length} / 6</strong><br/>Time Survived: <strong>${Math.floor(this.elapsed)}s</strong>`;
  }

  triggerWin() {
    this.mode = 'win';
    document.exitPointerLock?.();
    this.audio.playVictoryChord();
    this.el.hud.classList.add('hidden');
    this.el.win.classList.remove('hidden');
    document.getElementById('win-stats').innerHTML =
      `All <strong>5 / 5</strong> Relic Keys Recovered &amp; Ritual Complete<br/>Journal Pages Read: <strong>${this.readNotes.length} / 6</strong><br/>Escape Time: <strong>${Math.floor(this.elapsed)}s</strong><br/>Health Remaining: <strong>${Math.round(this.health)}</strong>`;
  }

  notify(msg, duration = 3200) {
    this.el.notify.textContent = msg;
    this.el.notify.classList.remove('hidden');
    this.notifyTimer = duration / 1000;
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  getActiveChapter() {
    if (this.ritualDone) return STORY_CHAPTERS[3];
    if (this.keysCollected >= 5) return STORY_CHAPTERS[2];
    if (this.claraRead || this.keysCollected > 0) return STORY_CHAPTERS[1];
    return STORY_CHAPTERS[0];
  }

  loop() {
    requestAnimationFrame(() => this.loop());
    const dt = Math.min(this.clock.getDelta(), 0.08);
    const time = this.clock.getElapsedTime();
    if (dt > 0) this.fpsSmooth = this.fpsSmooth * 0.92 + (1 / dt) * 0.08;

    this.manor.update(dt, time);

    if (this.mode === 'start') {
      const a = Math.sin(time * 0.14) * 0.28;
      this.camera.position.set(Math.sin(a) * 16.0, 6.8 + Math.sin(time * 0.25) * 0.35, 38.5 + Math.cos(a) * 2.0);
      this.camera.lookAt(0, 6.4, 8.0);
    } else if (this.mode === 'playing') {
      this.elapsed += dt;
      if (this.dangerToastCooldown > 0) this.dangerToastCooldown -= dt;

      const room = this.player.update(dt, (x, y, z, r) => this.entities.alertNoise(x, y, z, r, false));
      this.interact.update(dt, time, this);
      const threat = this.entities.update(dt, time, this.player, this);
      this.audio.update(dt, threat);

      // Update Banishing Ritual channel (3.2 seconds standing near the altar)
      if (this.ritualActive && !this.ritualDone) {
        const distAltar = Math.hypot(this.player.pos.x, this.player.pos.z + 13.6);
        if (distAltar < 6.5) {
          this.ritualProgress += dt / 3.2;
          this.el.ritualFill.style.width = `${Math.min(100, this.ritualProgress * 100)}%`;
          if (this.ritualProgress >= 1.0) {
            this.ritualActive = false;
            this.ritualDone = true;
            this.el.ritualBar.classList.add('hidden');
            this.audio.playVictoryChord();
            this.audio.playGateCreak();
            this.player.addShake(0.5);
            this.scene.background.setHex(0x1a283f);
            this.notify('THE BLACKWOOD SEAL SHATTERS! Sprint to the South Estate Gate!', 5500);
          }
        } else {
          this.ritualProgress = Math.max(0, this.ritualProgress - dt * 0.3);
          this.el.ritualFill.style.width = `${Math.min(100, this.ritualProgress * 100)}%`;
        }
      }

      // Raycast interaction prompt
      const dir = new THREE.Vector3();
      this.camera.getWorldDirection(dir);
      this.currentTarget = this.interact.findInteractTarget(this.camera.position, dir, this);
      if (this.currentTarget) {
        this.el.prompt.textContent = this.currentTarget.prompt;
        this.el.prompt.classList.remove('hidden');
      } else {
        this.el.prompt.classList.add('hidden');
      }

      // Update Story Objective Compass
      const obj = this.interact.getObjectiveTarget(this);
      if (obj) {
        const dx = obj.pos.x - this.player.pos.x;
        const dz = obj.pos.z - this.player.pos.z;
        const dist = Math.hypot(dx, dz);
        const worldAng = Math.atan2(-dx, -dz);
        let rel = worldAng - this.player.yaw;
        this.el.compArrow.style.transform = `rotate(${-rel}rad)`;
        this.el.compLabel.textContent = obj.label;
        this.el.compDist.textContent = `${Math.round(dist)}m`;
      }

      // Update Directional Threat Warning Indicator around crosshair
      if (threat.threatDir !== null && threat.nearestDist < 17) {
        this.el.threatArrow.classList.remove('hidden');
        const rx = Math.sin(-threat.threatDir) * 58;
        const ry = -Math.cos(-threat.threatDir) * 58;
        this.el.threatArrow.style.transform = `translate(${rx}px, ${ry}px) rotate(${-threat.threatDir}rad)`;
        this.el.threatArrow.style.opacity = String(Math.min(1, (1 - threat.nearestDist / 17) * 1.3));
      } else {
        this.el.threatArrow.classList.add('hidden');
      }

      // HUD numbers
      const ch = this.getActiveChapter();
      this.el.room.textContent = room.name;
      this.el.chapter.textContent = ch.label;
      this.el.objText.textContent = ch.objective;
      this.el.keys.textContent = String(this.keysCollected);
      this.el.notesCount.textContent = String(this.readNotes.length);
      this.el.barHp.style.width = `${this.health}%`;
      this.el.valHp.textContent = String(Math.round(this.health));
      this.el.barStm.style.width = `${this.player.stamina}%`;
      this.el.valStm.textContent = String(Math.round(this.player.stamina));
      this.el.barBat.style.width = `${this.player.battery}%`;
      this.el.valBat.textContent = String(Math.round(this.player.battery));
      const emf = threat.nearestDist < 22 ? Math.min(10, (1 - threat.nearestDist / 22) * 10) : 0.4;
      this.el.barEmf.style.width = `${Math.max(4, emf * 10)}%`;
      this.el.valEmf.textContent = emf.toFixed(1);
      this.el.cMed.textContent = String(this.medikits);
      this.el.cBat.textContent = String(this.batteries);

      if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 1.4);
      this.el.dmgVig.style.opacity = String(this.damageFlash);
      const dng = threat.nearestDist < 16 ? Math.min(0.85, (1 - threat.nearestDist / 16) * (0.5 + Math.sin(time * 8) * 0.2)) : 0;
      this.el.dngVig.style.opacity = String(dng);

      if (this.notifyTimer > 0) {
        this.notifyTimer -= dt;
        if (this.notifyTimer <= 0) this.el.notify.classList.add('hidden');
      }

      if (this.debugOpen) {
        const p = this.player.pos;
        const ents = this.entities.getSummary().map((s) => `• ${s}`).join('<br/>');
        this.el.debugContent.innerHTML =
          `FPS: ${Math.round(this.fpsSmooth)} | Floor: ${p.y >= 2.2 ? '2F' : '1F'}<br/>` +
          `Pos: X:${p.x.toFixed(2)} Y:${p.y.toFixed(2)} Z:${p.z.toFixed(2)}<br/>` +
          `Room: ${room.name} (${room.zone})<br/>` +
          `Keys: ${this.keysCollected}/5 | Notes: ${this.readNotes.length}/6 | Ritual: ${this.ritualDone ? 'DONE' : 'PENDING'}<br/>` +
          `${ents}`;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}
