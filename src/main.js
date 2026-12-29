import { Game } from './game.js';

const loadingScreen = document.getElementById('loading-screen');
const startScreen = document.getElementById('start-screen');
const errorScreen = document.getElementById('error-screen');
const bar = document.getElementById('loading-bar');
const text = document.getElementById('loading-text');
const canvas = document.getElementById('game-canvas');
const startBtn = document.getElementById('start-button');

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

async function boot() {
  if (!hasWebGL()) {
    loadingScreen.classList.add('hidden');
    errorScreen.classList.remove('hidden');
    return;
  }

  const game = new Game(canvas);
  await game.init((pct, msg) => {
    if (bar) bar.style.width = `${Math.round(pct * 100)}%`;
    if (text) text.textContent = msg;
  });

  loadingScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');

  startBtn?.addEventListener('click', () => {
    game.start();
  });
}

boot();
