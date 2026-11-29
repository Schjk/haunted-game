import * as THREE from 'three';
import { Apartment } from './apartment/Apartment.js';
import { Player } from './player/Player.js';
import { InteractionManager } from './interaction/InteractionManager.js';
import { HUD } from './ui/HUD.js';
import { InputManager } from './input/InputManager.js';
import { GhostManager } from './ghosts/GhostManager.js';
import { GHOST_TYPES } from './ghosts/GhostConfig.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.apartment = null;
    this.player = null;
    this.interactionManager = null;
    this.inputManager = null;
    this.ghostManager = null;
    this.hud = null;
    this.clock = new THREE.Clock();
    this.running = false;
    this.flashlightOn = true;
  }

  init() {
    this.scene = new THREE.Scene();
    // Balanced cinematic horror atmosphere
    this.scene.background = new THREE.Color(0x07080e);
    this.scene.fog = new THREE.FogExp2(0x07080e, 0.022);

    this.camera = new THREE.PerspectiveCamera(
      74,
      window.innerWidth / window.innerHeight,
      0.1,
      60
    );

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    // Calibrated cinematic exposure: dim, atmospheric, but clearly readable
    this.renderer.toneMappingExposure = 1.1;

    // 1. Initialize Unified Input System (Desktop & Mobile Touch)
    this.inputManager = new InputManager(document.body);

    // 2. Initialize UI & HUD with mobile settings integration
    this.hud = new HUD(document.body, this.inputManager.settings);

    // 3. Initialize Interaction System (Raycaster from center of camera)
    this.interactionManager = new InteractionManager(this.camera, this.hud);

    // 4. Build the 8-Room Apartment Environment with interactive doors, switches & furniture
    this.apartment = new Apartment(this.scene, this.interactionManager);

    // 5. Setup Player Flashlight
    this.setupFlashlight();

    // 6. Initialize Ghost AI & Supernatural Encounter System
    this.ghostManager = new GhostManager(
      this.scene,
      this.apartment.floorPlan,
      this.apartment.doorController,
      this.apartment.lighting,
      this.hud,
      this.camera
    );

    // 7. Initialize Full First-Person Player System (Controls, Physics, View Model, Ghost Link)
    this.player = new Player(
      this.camera,
      this.canvas,
      this.apartment.floorPlan,
      this.apartment.getCollisions(),
      this.interactionManager,
      this.hud,
      this.inputManager,
      this.ghostManager
    );

    // Wire resume button from pause overlay
    this.hud.onResumeClick = () => {
      if (this.player && this.player.controller) {
        this.player.controller.lock();
      }
    };

    // Wire restart button from death screen
    this.hud.onRestartClick = () => {
      if (this.ghostManager && this.player) {
        this.ghostManager.reset(this.player);
      }
    };

    // Wire developer manual spawn buttons
    this.hud.onDevSpawnGhost = (type) => {
      if (this.ghostManager) {
        this.ghostManager.spawnGhost(type);
      }
    };

    this.hud.onDevTriggerJumpscare = () => {
      if (this.ghostManager) {
        this.ghostManager.triggerMimicJumpscare(true);
      }
    };

    this.hud.onDevClearGhosts = () => {
      if (this.ghostManager) {
        this.ghostManager.clearAllGhosts();
      }
    };

    // Wire flashlight toggle
    this.player.controller.onToggleFlashlight = () => {
      this.toggleFlashlight();
    };

    window.addEventListener('resize', () => this.onResize());
  }

  setupFlashlight() {
    this.flashlightGroup = new THREE.Group();
    this.camera.add(this.flashlightGroup);

    // Focused flashlight beam
    this.spotlight = new THREE.SpotLight(0xffeed6, 1.8, 20.0, Math.PI / 5.2, 0.6, 1.2);
    this.spotlight.position.set(0.18, -0.15, 0.1);
    this.spotlightTarget = new THREE.Object3D();
    this.spotlightTarget.position.set(0, 0, -8);
    this.camera.add(this.spotlightTarget);
    this.spotlight.target = this.spotlightTarget;
    this.flashlightGroup.add(this.spotlight);

    // Soft player foot fill light
    this.playerFill = new THREE.PointLight(0xffeecc, 0.45, 4.5, 1.3);
    this.playerFill.position.set(0, 0, 0.2);
    this.flashlightGroup.add(this.playerFill);

    this.scene.add(this.camera);
  }

  toggleFlashlight() {
    this.flashlightOn = !this.flashlightOn;
    this.flashlightGroup.visible = this.flashlightOn;
    if (this.hud) {
      this.hud.showNotification(`Flashlight [${this.flashlightOn ? 'ON' : 'OFF'}]`);
    }
    return this.flashlightOn;
  }

  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  start() {
    this.running = true;
    this.clock.start();
    if (this.hud) {
      this.hud.show(true);
    }
    if (this.inputManager) {
      this.inputManager.updateVisibility(true);
    }
    if (this.player && this.player.controller) {
      this.player.controller.lock();
    }
    this.animate();
  }

  animate() {
    if (!this.running) return;
    requestAnimationFrame(() => this.animate());

    const dt = Math.min(this.clock.getDelta(), 0.08);
    const time = this.clock.getElapsedTime();

    if (this.player) {
      this.player.update(dt);
    }

    if (this.apartment) {
      this.apartment.update(time);
    }

    if (this.ghostManager) {
      this.ghostManager.update(dt, this.player, this.state);
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.running = false;
    this.renderer.dispose();
  }
}
