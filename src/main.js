// Entry point for FRACTURE — Between Two Worlds.
import { FractureGame } from './game/game.js';

function boot() {
  const canvas = document.getElementById('game-canvas');
  const errEl = document.getElementById('boot-error');
  try {
    const game = new FractureGame(canvas);
    game.start();
  } catch (err) {
    console.error('FRACTURE boot failure:', err);
    if (errEl) {
      errEl.style.display = 'flex';
      errEl.textContent = `FRACTURE failed to initialize WebGL 2: ${err.message || err}`;
    }
  }
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
