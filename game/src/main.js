// Lullock main: the session, from the title screen to goodnight.
//
// Phases: title → playing (three rings) → breathing (three slow breaths)
// → goodnight. Nothing here counts anything, times anything, or fails
// anything. The only things that change are the light, the quiet, and the
// words on the screen.
//
// Screenshots: ?shot=start shows the title, ?shot=play shows the second
// ring half-settled in a dimmed room, ?shot=end shows the last breath.
// ?seed=N fixes the sky and the gaps so a shot can be retaken exactly.

import {
  BREATH_IN_SEC,
  BREATH_OUT_SEC,
  BREATH_ROUNDS,
  RING_COUNT,
} from './config.js';
import { createLullaby } from './audio.js';
import { createPuzzle } from './puzzle.js';
import { createRenderer, seededRandom } from './render.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const muteButton = document.getElementById('mute');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 1) || 1;

const renderer = createRenderer(canvas);
renderer.setSeed(seed);
const lullaby = createLullaby();

// Gaps come from the seed so a screenshot seed replays the same puzzle.
function gapForRing(index) {
  const random = seededRandom(seed * 31 + index * 17 + 5);
  return random() * 360;
}

const puzzle = createPuzzle(gapForRing);

// A read-only handle for automated checks (and for anyone curious): the
// session's phase, where the piece sits, where the active gap sits, whether
// they line up, and how many rings are settled.
window.__lullock = {
  get phase() {
    return phase;
  },
  get pieceAngle() {
    return puzzle.pieceAngle;
  },
  get activeGap() {
    return puzzle.activeGap;
  },
  get aligned() {
    return puzzle.aligned;
  },
  get settledCount() {
    return puzzle.settledCount;
  },
};

let phase = 'title';
let breathStartMs = 0;
let dragging = false;
let dragMoved = false;
let lastFrameMs = performance.now();
const heldKeys = new Set();

function announce(words) {
  statusLine.textContent = words;
}

function setPhase(next) {
  phase = next;
  if (next === 'playing') {
    announce('Lullock has begun. Turn the glowing crescent into the first ring’s gap.');
  } else if (next === 'breathing') {
    breathStartMs = performance.now();
    announce('All three rings are settled. Now, three slow breaths.');
  } else if (next === 'goodnight') {
    lullaby.fadeToSleep();
    announce('Good night. The rings are settled and the room is dark and quiet.');
  }
}

function begin() {
  if (phase !== 'title') return;
  lullaby.begin();
  setPhase('playing');
}

function settleAttempt() {
  if (phase !== 'playing') return;
  if (puzzle.settle()) {
    lullaby.setSettledRings(puzzle.settledCount);
    const words = ['first', 'second', 'third'];
    announce(
      `The ${words[puzzle.settledCount - 1]} ring is settled. The room grows darker and quieter.`,
    );
    if (puzzle.done) setPhase('breathing');
  }
}

function restart() {
  puzzle.reset(gapForRing);
  lullaby.setSettledRings(0);
  setPhase('playing');
  announce('Lullock has begun again. Turn the glowing crescent into the first ring’s gap.');
}

function toggleMute() {
  const muted = lullaby.toggleMute();
  muteButton.textContent = muted ? '♪ muted' : '♪ sound on';
  muteButton.setAttribute('aria-label', muted ? 'Unmute the lullaby' : 'Mute the lullaby');
}

// ---- screenshot poses: jump straight to a moment of the session ----
if (shot === 'play') {
  phase = 'playing';
  puzzle.rings[0].settled = true;
  puzzle.rings[1].settled = true;
  puzzle.activeRing = 2;
  puzzle.pieceAngle = (puzzle.rings[2].gapAngle + 14) % 360;
  lullaby.setSettledRings(2);
  announce('Second ring settled. The room grows darker and quieter.');
} else if (shot === 'end') {
  phase = 'breathing';
  for (const ring of puzzle.rings) ring.settled = true;
  // Three breaths in, at the last exhale: the closing cue itself.
  breathStartMs = performance.now() - (BREATH_ROUNDS - 1) * (BREATH_IN_SEC + BREATH_OUT_SEC) * 1000 - (BREATH_IN_SEC + 3) * 1000;
  lullaby.setSettledRings(RING_COUNT);
  announce('Breathe out. Good night.');
}

// ---- input: drag, keys, click ----
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

canvas.addEventListener('pointerdown', (event) => {
  dragging = true;
  dragMoved = false;
  canvas.setPointerCapture(event.pointerId);
  if (phase === 'title') {
    begin();
    return;
  }
  if (phase === 'playing') {
    const point = canvasPoint(event);
    puzzle.aimPieceAt(point.x, point.y, canvas.clientWidth / 2, canvas.clientHeight * 0.46);
  }
});

canvas.addEventListener('pointermove', (event) => {
  if (!dragging || phase !== 'playing') return;
  dragMoved = true;
  const point = canvasPoint(event);
  puzzle.aimPieceAt(point.x, point.y, canvas.clientWidth / 2, canvas.clientHeight * 0.46);
});

canvas.addEventListener('pointerup', () => {
  if (dragging && !dragMoved && phase === 'playing') settleAttempt();
  dragging = false;
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'm' || event.key === 'M') {
    toggleMute();
    return;
  }
  if (phase === 'title') {
    begin();
    return;
  }
  if (phase === 'goodnight' && (event.key === 'r' || event.key === 'R')) {
    restart();
    return;
  }
  if (phase !== 'playing') return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    if (!event.repeat) puzzle.stepPiece(event.key === 'ArrowLeft' ? -1 : 1);
    heldKeys.add(event.key);
  } else if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault();
    settleAttempt();
  }
});

window.addEventListener('keyup', (event) => {
  heldKeys.delete(event.key);
});

muteButton.addEventListener('click', () => {
  lullaby.begin();
  toggleMute();
});

window.addEventListener('resize', () => renderer.resize());

// ---- the frame loop ----
function frame(nowMs) {
  const seconds = Math.min((nowMs - lastFrameMs) / 1000, 0.1);
  lastFrameMs = nowMs;

  if (phase === 'playing') {
    puzzle.drift(seconds);
    for (const key of heldKeys) {
      puzzle.holdPiece(key === 'ArrowLeft' ? -1 : 1, seconds);
    }
  }

  let breath = { scale: 0.5, inhale: true, round: 1, total: BREATH_ROUNDS };
  if (phase === 'breathing') {
    const elapsed = (nowMs - breathStartMs) / 1000;
    const cycle = BREATH_IN_SEC + BREATH_OUT_SEC;
    const round = Math.floor(elapsed / cycle) + 1;
    if (round > BREATH_ROUNDS) {
      setPhase('goodnight');
    } else {
      const within = elapsed % cycle;
      if (within < BREATH_IN_SEC) {
        breath = { scale: within / BREATH_IN_SEC, inhale: true, round, total: BREATH_ROUNDS };
      } else {
        breath = { scale: 1 - (within - BREATH_IN_SEC) / BREATH_OUT_SEC, inhale: false, round, total: BREATH_ROUNDS };
      }
    }
  }

  renderer.draw({
    puzzle,
    phase,
    timeSec: nowMs / 1000,
    breath,
    settledCount: puzzle.settledCount,
  });
  requestAnimationFrame(frame);
}

renderer.resize();
if (!shot) {
  announce('Lullock. A bedtime puzzle that dims you to sleep. Click anywhere, or press any key, to begin.');
}
requestAnimationFrame(frame);
