export class LoadingManager {
  constructor() {
    this.bar = document.getElementById('loading-bar');
    this.text = document.getElementById('loading-text');
    this.progress = 0;
  }

  setProgress(pct, label) {
    this.progress = Math.min(pct, 100);
    this.bar.style.width = this.progress + '%';
    if (label) {
      this.text.textContent = label;
    }
  }

  async simulateLoading() {
    const steps = [
      [15, 'Initializing 3D renderer...'],
      [35, 'Generating procedural textures...'],
      [55, 'Constructing 8-room floor plan...'],
      [75, 'Placing furniture & collision boundaries...'],
      [90, 'Awakening supernatural entities & navigation...'],
      [100, 'Ready'],
    ];

    for (const [pct, label] of steps) {
      this.setProgress(pct, label);
      await this.delay(260 + Math.random() * 180);
    }
  }

  delay(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }
}
