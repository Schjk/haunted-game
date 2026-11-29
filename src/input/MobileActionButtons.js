export class MobileActionButtons {
  constructor(container, settings) {
    this.container = container;
    this.settings = settings;

    // States
    this.sprintActive = false;

    // Callbacks
    this.onJump = null;
    this.onInteract = null;
    this.onToggleFlashlight = null;
    this.onPause = null;
    this.onSprintChange = null;

    // Future system action hooks (registered without inactive clutter)
    this.registeredActions = new Map();

    this.createElement();
    this.initEvents();

    this.settings.onChange(() => {
      this.updateStyles();
    });
  }

  createElement() {
    this.panel = document.createElement('div');
    this.panel.className = 'touch-action-panel';
    this.container.appendChild(this.panel);

    // 1. SPRINT BUTTON (Toggle)
    this.btnSprint = this.createButton({
      id: 'btn-sprint',
      label: 'RUN',
      icon: '⚡',
      type: 'toggle',
      className: 'action-btn-sprint',
    });

    // 2. JUMP BUTTON
    this.btnJump = this.createButton({
      id: 'btn-jump',
      label: 'JUMP',
      icon: '▲',
      type: 'tap',
      className: 'action-btn-jump',
    });

    // 3. INTERACT BUTTON (Primary large action button)
    this.btnInteract = this.createButton({
      id: 'btn-interact',
      label: 'USE',
      icon: '✋',
      type: 'tap',
      className: 'action-btn-interact',
    });

    // 4. FLASHLIGHT BUTTON
    this.btnFlashlight = this.createButton({
      id: 'btn-flashlight',
      label: 'LIGHT',
      icon: '🔦',
      type: 'tap',
      className: 'action-btn-flashlight',
    });

    // 5. PAUSE BUTTON (Positioned in top-right safe area)
    this.btnPause = document.createElement('button');
    this.btnPause.id = 'touch-btn-pause';
    this.btnPause.className = 'touch-btn-top action-btn-pause';
    this.btnPause.innerHTML = '<span>⏸</span>';
    this.btnPause.setAttribute('aria-label', 'Pause Game');
    this.container.appendChild(this.btnPause);

    this.updateStyles();
  }

  createButton(config) {
    const btn = document.createElement('button');
    btn.id = config.id;
    btn.className = `touch-action-btn ${config.className}`;
    btn.innerHTML = `
      <span class="btn-icon">${config.icon}</span>
      <span class="btn-label">${config.label}</span>
    `;
    btn.setAttribute('aria-label', config.label);
    this.panel.appendChild(btn);
    return btn;
  }

  updateStyles() {
    const size = this.settings.get('buttonSize') || 58;
    const opacity = this.settings.get('buttonOpacity') || 0.75;

    const btns = this.panel.querySelectorAll('.touch-action-btn');
    for (const b of btns) {
      b.style.width = `${size}px`;
      b.style.height = `${size}px`;
      b.style.opacity = opacity;
    }

    // Interact button is slightly larger for tactile dominance
    if (this.btnInteract) {
      this.btnInteract.style.width = `${Math.round(size * 1.18)}px`;
      this.btnInteract.style.height = `${Math.round(size * 1.18)}px`;
    }
  }

  vibrate(ms = 20) {
    try {
      if (navigator.vibrate) {
        navigator.vibrate(ms);
      }
    } catch {
      // Ignore
    }
  }

  initEvents() {
    const attachPointerHandler = (elem, onAction, isToggle = false) => {
      elem.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.vibrate(20);

        if (isToggle) {
          elem.classList.toggle('active');
          const active = elem.classList.contains('active');
          onAction(active);
        } else {
          elem.classList.add('active');
          onAction();
        }
      });

      if (!isToggle) {
        const onEnd = (e) => {
          e.preventDefault();
          e.stopPropagation();
          elem.classList.remove('active');
        };
        elem.addEventListener('pointerup', onEnd);
        elem.addEventListener('pointercancel', onEnd);
      }
    };

    // Sprint toggle
    attachPointerHandler(
      this.btnSprint,
      (active) => {
        this.sprintActive = active;
        if (this.onSprintChange) this.onSprintChange(active);
      },
      true
    );

    // Jump tap
    attachPointerHandler(this.btnJump, () => {
      if (this.onJump) this.onJump();
    });

    // Interact tap
    attachPointerHandler(this.btnInteract, () => {
      if (this.onInteract) this.onInteract();
    });

    // Flashlight tap
    attachPointerHandler(this.btnFlashlight, () => {
      if (this.onToggleFlashlight) this.onToggleFlashlight();
    });

    // Pause tap
    attachPointerHandler(this.btnPause, () => {
      if (this.onPause) this.onPause();
    });
  }

  isSprinting() {
    return this.sprintActive;
  }

  setSprint(active) {
    this.sprintActive = active;
    if (this.btnSprint) {
      if (active) this.btnSprint.classList.add('active');
      else this.btnSprint.classList.remove('active');
    }
  }

  // Future action hook registry
  registerFutureAction(actionName, handler) {
    this.registeredActions.set(actionName, handler);
  }

  setVisible(visible) {
    this.panel.style.display = visible ? 'flex' : 'none';
    this.btnPause.style.display = visible ? 'flex' : 'none';
    if (!visible) {
      this.setSprint(false);
    }
  }
}
