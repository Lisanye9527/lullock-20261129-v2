// Lullock puzzle: three slow rings, one glowing piece at a time.
//
// Each ring is a circle with one gap. The ring drifts on its own, a degree
// or two per second. The player turns the glowing crescent piece — by
// dragging around the centre, or with the arrow keys — until it sits over
// the gap, then settles it with Space, Enter, or a click. A settled ring
// stops drifting and fills with warm light. There is no wrong move: settling
// outside the gap simply does nothing, and the piece keeps turning.

import {
  PIECE_HELD_DEG_PER_SEC,
  PIECE_STEP_DEG,
  RING_COUNT,
  RING_DRIFT_DEG_PER_SEC,
  SETTLE_TOLERANCE_DEG,
} from './config.js';

function wrapDegrees(angle) {
  let wrapped = angle % 360;
  if (wrapped < 0) wrapped += 360;
  return wrapped;
}

function gapDistance(a, b) {
  const diff = Math.abs(wrapDegrees(a) - wrapDegrees(b));
  return Math.min(diff, 360 - diff);
}

export function createPuzzle(randomGap) {
  const rings = [];
  for (let i = 0; i < RING_COUNT; i += 1) {
    rings.push({
      gapAngle: randomGap(i),
      drift: RING_DRIFT_DEG_PER_SEC[i],
      settled: false,
    });
  }
  return {
    rings,
    // The piece the player turns. It starts near the first gap, but never
    // exactly on it, so the first move is the player's.
    pieceAngle: wrapDegrees(rings[0].gapAngle + 55),
    activeRing: 0,

    get settledCount() {
      return rings.filter((ring) => ring.settled).length;
    },
    get done() {
      return this.settledCount === RING_COUNT;
    },
    get activeGap() {
      return rings[this.activeRing].gapAngle;
    },
    get aligned() {
      if (this.done) return false;
      return gapDistance(this.pieceAngle, this.activeGap) <= SETTLE_TOLERANCE_DEG;
    },
    get alignmentError() {
      if (this.done) return 0;
      return gapDistance(this.pieceAngle, this.activeGap);
    },

    // The rings drift a little every frame; the active ring's gap moves.
    drift(seconds) {
      for (const ring of rings) {
        if (!ring.settled) ring.gapAngle = wrapDegrees(ring.gapAngle + ring.drift * seconds);
      }
    },

    nudgePiece(degrees) {
      this.pieceAngle = wrapDegrees(this.pieceAngle + degrees);
    },
    stepPiece(direction) {
      this.nudgePiece(direction * PIECE_STEP_DEG);
    },
    holdPiece(direction, seconds) {
      this.nudgePiece(direction * PIECE_HELD_DEG_PER_SEC * seconds);
    },

    // Point at the centre from the pointer and turn the piece to face it.
    // Canvas angles: 0 is east, growing clockwise — the same convention
    // the gaps use, so aiming at a gap puts the piece over it.
    aimPieceAt(x, y, centreX, centreY) {
      const angle = (Math.atan2(y - centreY, x - centreX) * 180) / Math.PI;
      this.pieceAngle = wrapDegrees(angle);
    },

    // Settle the piece into the gap. Returns true only when it was aligned;
    // otherwise nothing changes and the player simply keeps turning.
    settle() {
      if (this.done || !this.aligned) return false;
      rings[this.activeRing].settled = true;
      rings[this.activeRing].gapAngle = this.pieceAngle;
      const next = rings.findIndex((ring) => !ring.settled);
      this.activeRing = next === -1 ? RING_COUNT - 1 : next;
      if (!this.done) {
        this.pieceAngle = wrapDegrees(rings[this.activeRing].gapAngle + 55);
      }
      return true;
    },

    reset(randomGapAgain) {
      for (let i = 0; i < RING_COUNT; i += 1) {
        rings[i].gapAngle = randomGapAgain(i);
        rings[i].settled = false;
      }
      this.activeRing = 0;
      this.pieceAngle = wrapDegrees(rings[0].gapAngle + 55);
    },
  };
}
