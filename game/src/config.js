// Lullock tuning: one quiet place for every number the game leans on.
// Nothing here is a score, a timer, or a fail condition — there are none.
// The three rings are the whole session; each settled ring lets the night
// grow a little darker and a little quieter.

export const RING_COUNT = 3;

// How close, in degrees, the glowing piece must sit to a ring's gap before
// it can be settled. Generous on purpose: this is a wind-down, not a test.
export const SETTLE_TOLERANCE_DEG = 9;

// The rings drift on their own, very slowly, so the scene always moves but
// never hurries. Degrees per second for each ring, alternating direction.
export const RING_DRIFT_DEG_PER_SEC = [1.6, -1.2, 1.0];

// How far the piece turns per key press, and per second while a key is held.
export const PIECE_STEP_DEG = 2.5;
export const PIECE_HELD_DEG_PER_SEC = 28;

// Darkness and quiet per settled ring. The overlay alpha and the audio gain
// move in the same steps, so dimming and quieting stay in sync.
export const DIM_PER_RING = 0.13;
export const QUIET_PER_RING = 0.22;

// Breathing close: inhale seconds, exhale seconds, number of breaths.
export const BREATH_IN_SEC = 4;
export const BREATH_OUT_SEC = 6;
export const BREATH_ROUNDS = 3;

// Palette: deep blue night, warm moonlight. Low contrast on purpose.
export const COLORS = {
  skyTop: '#1b2a4a',
  skyBottom: '#0b1226',
  star: '#dfe8ff',
  moon: '#f6e7c1',
  moonGlow: 'rgba(246, 231, 193, 0.55)',
  ring: '#8fa3c8',
  ringSettled: '#f6e7c1',
  piece: '#ffe9a8',
  pieceReady: '#fff3c4',
  text: '#e8ecf7',
  textSoft: '#aeb9d4',
  hint: '#c9d2e8',
};
