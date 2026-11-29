import { Game } from './game.js';
import { LoadingManager } from './systems/LoadingManager.js';
import { GameState, STATES } from './systems/GameState.js';

const state = new GameState();
const loader = new LoadingManager();

const loadingScreen = document.getElementById('loading-screen');
const startScreen = document.getElementById('start-screen');
const errorScreen = document.getElementById('error-screen');
const canvas = document.getElementById('game-canvas');
const startButton = document.getElementById('start-button');

function checkWebGL() {
  try {
    const testCanvas = document.createElement('canvas');
    const ok =
      !!testCanvas.getContext('webgl2') ||
      !!testCanvas.getContext('webgl');
    return ok;
  } catch {
    return false;
  }
}

async function boot() {
  if (!checkWebGL()) {
    loadingScreen.classList.add('hidden');
    errorScreen.classList.remove('hidden');
    return;
  }

  const game = new Game(canvas);
  game.state = state;
  game.init();

  await loader.simulateLoading();

  state.set(STATES.START_SCREEN);
  loadingScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');

  startButton.addEventListener('click', () => {
    state.set(STATES.PLAYING);
    startScreen.classList.add('hidden');
    game.start();
  });
}

boot();
