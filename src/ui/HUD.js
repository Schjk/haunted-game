export class HUD {
  constructor(domElement = document.body, mobileSettings = null) {
    this.domElement = domElement;
    this.mobileSettings = mobileSettings;
    this.debugVisible = false;
    this.fpsCounter = 0;
    this.fpsTime = 0;
    this.currentFps = 60;
    this.notificationTimer = null;
    this.onResumeClick = null;
    this.onRestartClick = null;
    this.onDevSpawnGhost = null;
    this.onDevClearGhosts = null;
    this.onDevTriggerJumpscare = null;

    this.createElements();
  }

  createElements() {
    // 0. Jumpscare Flash Vignette Overlay
    this.jumpscareFlash = document.createElement('div');
    this.jumpscareFlash.id = 'hud-jumpscare-flash';
    this.jumpscareFlash.className = 'hidden';
    this.domElement.appendChild(this.jumpscareFlash);

    // 1. Crosshair Dot
    this.crosshair = document.createElement('div');
    this.crosshair.id = 'hud-crosshair';
    this.domElement.appendChild(this.crosshair);

    // 2. Contextual Interaction Prompt
    this.promptContainer = document.createElement('div');
    this.promptContainer.id = 'hud-interaction-prompt';
    this.promptContainer.className = 'hidden';
    this.domElement.appendChild(this.promptContainer);

    // 3. Notification Message Toast
    this.notification = document.createElement('div');
    this.notification.id = 'hud-notification';
    this.notification.className = 'hidden';
    this.domElement.appendChild(this.notification);

    // 4. Room & Controls Info (Bottom-left)
    this.infoBox = document.createElement('div');
    this.infoBox.id = 'hud-info-box';
    this.infoBox.innerHTML = `
      <div class="hud-room-badge" id="hud-room-badge">Location: Living Room</div>
      <div class="hud-controls-hint">WASD / Virtual Joystick: Move | Mouse / Drag: Look | E / USE: Interact | F / LIGHT: Flashlight</div>
    `;
    this.domElement.appendChild(this.infoBox);
    this.roomBadge = document.getElementById('hud-room-badge');

    // 4b. SURVIVAL STATS HUD (Top-Right) - Phase 6
    this.survivalStatsContainer = document.createElement('div');
    this.survivalStatsContainer.id = 'hud-survival-stats';
    this.survivalStatsContainer.innerHTML = `
      <div class="survival-stat health">
        <span class="stat-label">HEALTH</span>
        <div class="stat-bar-container">
          <div class="stat-bar health-bar" id="health-bar" style="width: 100%"></div>
        </div>
        <span class="stat-value" id="health-value">100</span>
      </div>
      <div class="survival-stat stamina">
        <span class="stat-label">STAMINA</span>
        <div class="stat-bar-container">
          <div class="stat-bar stamina-bar" id="stamina-bar" style="width: 100%"></div>
        </div>
        <span class="stat-value" id="stamina-value">100</span>
      </div>
      <div class="survival-stat battery">
        <span class="stat-label">LIGHT</span>
        <div class="stat-bar-container">
          <div class="stat-bar battery-bar" id="battery-bar" style="width: 100%"></div>
        </div>
        <span class="stat-value" id="battery-value">100</span>
      </div>
      <div class="survival-stat pulse">
        <span class="stat-label">PULSE</span>
        <div class="stat-bar-container">
          <div class="stat-bar pulse-bar" id="pulse-bar" style="width: 100%"></div>
        </div>
        <span class="stat-value" id="pulse-value">100</span>
      </div>
      <div class="survival-inventory">
        <div class="inventory-item"><span class="inventory-icon">+</span><span id="medikit-count">2</span> Medikit</div>
        <div class="inventory-item"><span class="inventory-icon">⚡</span><span id="battery-count">1</span> Battery</div>
      </div>
    `;
    this.domElement.appendChild(this.survivalStatsContainer);

    // 5. Pause Menu Overlay with Settings
    this.pauseOverlay = document.createElement('div');
    this.pauseOverlay.id = 'hud-pause-overlay';
    this.pauseOverlay.className = 'hidden';
    this.pauseOverlay.innerHTML = `
      <div class="pause-content">
        <h2 class="pause-title">GAME PAUSED</h2>
        <p class="pause-subtitle">THE HAUNTED APARTMENT</p>
        <button id="resume-button" class="game-btn">RESUME</button>

        <div class="pause-settings-panel">
          <p class="settings-title">TOUCH SETTINGS</p>
          <div class="setting-row">
            <label for="setting-cam-sens">Camera Sensitivity</label>
            <input type="range" id="setting-cam-sens" min="0.3" max="2.5" step="0.1" value="1.0">
          </div>
          <div class="setting-row">
            <label for="setting-joy-sens">Joystick Sensitivity</label>
            <input type="range" id="setting-joy-sens" min="0.5" max="2.0" step="0.1" value="1.0">
          </div>
          <div class="setting-row checkbox-row">
            <label for="setting-invert-y">Invert Y Axis</label>
            <input type="checkbox" id="setting-invert-y">
          </div>
        </div>

        <div class="pause-controls-guide">
          <p><strong>Desktop / Mobile Controls</strong></p>
          <p>• Move: WASD / Left Joystick</p>
          <p>• Look: Mouse / Drag right side of screen</p>
          <p>• Sprint: Shift / RUN button</p>
          <p>• Jump: Space / JUMP button</p>
          <p>• Interact: E / USE button</p>
          <p>• Flashlight: F / LIGHT button</p>
          <p>• Pause: Esc / Pause button</p>
          <p>• F3: Toggle Debug Stats</p>
        </div>
      </div>
    `;
    this.domElement.appendChild(this.pauseOverlay);

    const resumeBtn = document.getElementById('resume-button');
    if (resumeBtn) {
      resumeBtn.addEventListener('click', () => {
        if (this.onResumeClick) {
          this.onResumeClick();
        }
      });
    }

    this.initSettingsEvents();

    // 6. Death / Caught Overlay (Central failure screen)
    this.deathOverlay = document.createElement('div');
    this.deathOverlay.id = 'hud-death-overlay';
    this.deathOverlay.className = 'hidden';
    this.deathOverlay.innerHTML = `
      <div class="death-content">
        <h1 class="death-title">YOU WERE CAUGHT</h1>
        <p class="death-entity" id="death-entity-name">Claimed by the Entity</p>
        <p class="death-subtext">Your soul remains trapped in the apartment...</p>
        <button id="death-restart-btn" class="game-btn death-btn">TRY AGAIN</button>
      </div>
    `;
    this.domElement.appendChild(this.deathOverlay);

    const restartBtn = document.getElementById('death-restart-btn');
    if (restartBtn) {
      restartBtn.addEventListener('click', () => {
        if (this.onRestartClick) {
          this.onRestartClick();
        }
      });
    }

    // 7. F3 Development Debug Overlay with Ghost Controls
    this.debugOverlay = document.createElement('div');
    this.debugOverlay.id = 'hud-debug-overlay';
    this.debugOverlay.className = 'hidden';
    this.debugOverlay.innerHTML = `
      <div class="debug-title">DEVELOPMENT STATS [F3]</div>
      <div id="debug-fps">FPS: 60</div>
      <div id="debug-pos">Pos: X: 0.00 Y: 0.00 Z: 0.00</div>
      <div id="debug-grounded">Grounded: YES</div>
      <div id="debug-room">Room: Living Room</div>
      <div id="debug-target">Target: None</div>
      <div id="debug-collision">Status: Grounded</div>

      <div class="debug-ghost-section">
        <div class="debug-subtitle">SUPERNATURAL ENTITIES</div>
        <div id="debug-ghost-spawner">Spawn Timer: -- | Survival: 0s</div>
        <div id="debug-ghost-list">Active Ghosts: 0 / 2</div>
        <div class="debug-btn-row">
          <button class="debug-dev-btn" id="dev-spawn-wanderer">+ Wanderer</button>
          <button class="debug-dev-btn" id="dev-spawn-nightmare">+ Nightmare</button>
          <button class="debug-dev-btn dev-btn-jumpscare" id="dev-trigger-jumpscare">⚡ Mimic Jumpscare</button>
          <button class="debug-dev-btn dev-btn-clear" id="dev-clear-ghosts">Clear All</button>
        </div>
      </div>
    `;
    this.domElement.appendChild(this.debugOverlay);

    this.initDevButtons();
  }

  initDevButtons() {
    const bindBtn = (id, type) => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this.onDevSpawnGhost) this.onDevSpawnGhost(type);
        });
      }
    };

    bindBtn('dev-spawn-wanderer', 'wanderer');
    bindBtn('dev-spawn-nightmare', 'nightmare');

    const jumpscareBtn = document.getElementById('dev-trigger-jumpscare');
    if (jumpscareBtn) {
      jumpscareBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.onDevTriggerJumpscare) this.onDevTriggerJumpscare();
      });
    }

    const clearBtn = document.getElementById('dev-clear-ghosts');
    if (clearBtn) {
      clearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.onDevClearGhosts) this.onDevClearGhosts();
      });
    }
  }

  initSettingsEvents() {
    const camSlider = document.getElementById('setting-cam-sens');
    const joySlider = document.getElementById('setting-joy-sens');
    const invertBox = document.getElementById('setting-invert-y');

    if (this.mobileSettings) {
      if (camSlider) camSlider.value = this.mobileSettings.get('cameraSensitivity');
      if (joySlider) joySlider.value = this.mobileSettings.get('joystickSensitivity');
      if (invertBox) invertBox.checked = this.mobileSettings.get('invertY');

      if (camSlider) {
        camSlider.addEventListener('input', (e) => {
          this.mobileSettings.set('cameraSensitivity', parseFloat(e.target.value));
        });
      }
      if (joySlider) {
        joySlider.addEventListener('input', (e) => {
          this.mobileSettings.set('joystickSensitivity', parseFloat(e.target.value));
        });
      }
      if (invertBox) {
        invertBox.addEventListener('change', (e) => {
          this.mobileSettings.set('invertY', e.target.checked);
        });
      }
    }
  }

  show(visible = true) {
    const disp = visible ? 'block' : 'none';
    this.crosshair.style.display = disp;
    this.infoBox.style.display = disp;
  }

  setPrompt(text) {
    if (text) {
      this.promptContainer.textContent = text;
      this.promptContainer.classList.remove('hidden');
    } else {
      this.promptContainer.classList.add('hidden');
    }
  }

  showNotification(msg, duration = 3500) {
    if (this.notificationTimer) clearTimeout(this.notificationTimer);
    this.notification.textContent = msg;
    this.notification.classList.remove('hidden');

    this.notificationTimer = setTimeout(() => {
      this.notification.classList.add('hidden');
    }, duration);
  }

  triggerJumpscareScreenFlash(duration = 1.35) {
    if (this.jumpscareFlash) {
      this.jumpscareFlash.classList.remove('hidden');
      setTimeout(() => {
        this.jumpscareFlash.classList.add('hidden');
      }, duration * 1000);
    }
  }

  updateRoom(name) {
    if (this.roomBadge) {
      this.roomBadge.textContent = `Location: ${name}`;
    }
  }

  setPaused(paused) {
    if (paused) {
      this.pauseOverlay.classList.remove('hidden');
      this.crosshair.classList.add('hidden');
      this.promptContainer.classList.add('hidden');
    } else {
      this.pauseOverlay.classList.add('hidden');
      this.crosshair.classList.remove('hidden');
    }
  }

  showDeathScreen(ghostName) {
    const entityLabel = document.getElementById('death-entity-name');
    if (entityLabel) {
      entityLabel.textContent = `Claimed by ${ghostName}`;
    }
    this.deathOverlay.classList.remove('hidden');
    this.crosshair.classList.add('hidden');
    this.promptContainer.classList.add('hidden');
  }

  hideDeathScreen() {
    this.deathOverlay.classList.add('hidden');
    this.crosshair.classList.remove('hidden');
  }

  toggleDebug() {
    this.debugVisible = !this.debugVisible;
    if (this.debugVisible) {
      this.debugOverlay.classList.remove('hidden');
    } else {
      this.debugOverlay.classList.add('hidden');
    }
  }

  isDebugActive() {
    return this.debugVisible;
  }

  updateSurvivalStats(data) {
    if (!data) return;

    // Update Health Bar
    const healthBar = document.getElementById('health-bar');
    const healthValue = document.getElementById('health-value');
    if (healthBar) healthBar.style.width = `${data.healthPercent || 0}%`;
    if (healthValue) healthValue.textContent = Math.round(data.health || 0);

    // Update Stamina Bar
    const staminaBar = document.getElementById('stamina-bar');
    const staminaValue = document.getElementById('stamina-value');
    if (staminaBar) staminaBar.style.width = `${data.staminaPercent || 0}%`;
    if (staminaValue) staminaValue.textContent = Math.round(data.stamina || 0);

    // Update Battery Bar
    const batteryBar = document.getElementById('battery-bar');
    const batteryValue = document.getElementById('battery-value');
    if (batteryBar) batteryBar.style.width = `${data.batteryPercent || 0}%`;
    if (batteryValue) batteryValue.textContent = Math.round(data.battery || 0);

    // Update Pulse Bar
    const pulseBar = document.getElementById('pulse-bar');
    const pulseValue = document.getElementById('pulse-value');
    if (pulseBar) pulseBar.style.width = `${data.pulseChargePercent || 0}%`;
    if (pulseValue) pulseValue.textContent = Math.round(data.pulseCharge || 0);

    // Update Inventory Counts
    const medikitCount = document.getElementById('medikit-count');
    const batteryCount = document.getElementById('battery-count');
    if (medikitCount) medikitCount.textContent = data.medikitCount || 0;
    if (batteryCount) batteryCount.textContent = data.batteryCount || 0;
  }

  updateDebug(data) {
    if (!this.debugVisible) return;

    // Calculate FPS
    this.fpsCounter++;
    const now = performance.now();
    if (now - this.fpsTime >= 500) {
      this.currentFps = Math.round((this.fpsCounter * 1000) / (now - this.fpsTime));
      this.fpsCounter = 0;
      this.fpsTime = now;
      document.getElementById('debug-fps').textContent = `FPS: ${this.currentFps}`;
    }

    const pos = data.pos || { x: 0, y: 0, z: 0 };
    document.getElementById('debug-pos').textContent = `Pos: X: ${pos.x.toFixed(2)} Y: ${pos.y.toFixed(2)} Z: ${pos.z.toFixed(2)}`;
    document.getElementById('debug-grounded').textContent = `Grounded: ${data.grounded ? 'YES' : 'AIRBORNE'}`;
    document.getElementById('debug-room').textContent = `Room: ${data.room || 'Unknown'}`;
    document.getElementById('debug-target').textContent = `Aim Target: ${data.target || 'None'}`;
    document.getElementById('debug-collision').textContent = `State: ${data.colliding || 'OK'}`;

    // Ghost Debug Stats
    if (data.ghostInfo) {
      const g = data.ghostInfo;
      const spawnerEl = document.getElementById('debug-ghost-spawner');
      if (spawnerEl) {
        spawnerEl.textContent = `Next Spawn: ${g.spawnTimer}s | Survival: ${g.survivalTime}s`;
      }

      const listEl = document.getElementById('debug-ghost-list');
      if (listEl) {
        if (g.ghosts.length === 0) {
          listEl.textContent = 'Active Ghosts: 0 / 3';
        } else {
          listEl.innerHTML = `Active Ghosts (${g.ghosts.length}/3):<br>` +
            g.ghosts.map((ghost) => `• [${ghost.type.toUpperCase()}] ${ghost.state.toUpperCase()} in ${ghost.room} (${ghost.pos.x}, ${ghost.pos.z})`).join('<br>');
        }
      }
    }
  }
}
