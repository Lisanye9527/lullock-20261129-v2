// Lullock rendering: everything is drawn on one canvas, in soft colours,
// with no flashing and no sudden jumps. The night darkens by a smooth
// overlay whose alpha grows as rings settle; stars breathe almost
// imperceptibly; the breathing close is one circle, slowly growing and
// shrinking, with two words beneath it.

import { COLORS, DIM_PER_RING } from './config.js';

// A tiny seeded random, so a screenshot seed always draws the same sky.
export function seededRandom(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makeStars(random, width, height) {
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({
      x: random() * width,
      y: random() * height * 0.7,
      radius: 0.6 + random() * 1.5,
      phase: random() * Math.PI * 2,
      speed: 0.15 + random() * 0.25,
    });
  }
  return stars;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let stars = [];
  let starSeed = 1;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(canvas.clientWidth * ratio);
    canvas.height = Math.floor(canvas.clientHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    stars = makeStars(seededRandom(starSeed), canvas.clientWidth, canvas.clientHeight);
  }

  function setSeed(seed) {
    starSeed = seed;
    resize();
  }

  function drawSky(width, height, timeSec) {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, COLORS.skyTop);
    gradient.addColorStop(1, COLORS.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    for (const star of stars) {
      // Slow shimmer only: nothing blinks, nothing flashes.
      const alpha = 0.35 + 0.3 * Math.sin(timeSec * star.speed + star.phase);
      ctx.globalAlpha = Math.max(0.08, alpha);
      ctx.fillStyle = COLORS.star;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMoon(width, height, timeSec) {
    const x = width * 0.82;
    const y = height * 0.16;
    const radius = Math.min(width, height) * 0.055;
    const glow = ctx.createRadialGradient(x, y, radius * 0.4, x, y, radius * 3.2);
    glow.addColorStop(0, COLORS.moonGlow);
    glow.addColorStop(1, 'rgba(246, 231, 193, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius * 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.moon;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    // The moon's dark bite, drifting a hair with time: a crescent, not a disc.
    ctx.fillStyle = COLORS.skyTop;
    ctx.beginPath();
    ctx.arc(x + radius * 0.45, y - radius * 0.12, radius * 0.92, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRing(centreX, centreY, radius, gapAngleDeg, settled, active, timeSec) {
    const gap = (gapAngleDeg * Math.PI) / 180;
    const gapHalf = 0.16;
    ctx.lineWidth = settled ? 15 : 11;
    ctx.strokeStyle = settled ? COLORS.ringSettled : COLORS.ring;
    ctx.globalAlpha = settled ? 0.95 : active ? 0.9 : 0.55;
    ctx.beginPath();
    ctx.arc(centreX, centreY, radius, gap + gapHalf, gap + Math.PI * 2 - gapHalf);
    ctx.stroke();
    if (settled) {
      // A settled ring keeps a soft band of light, not a filled disc: the
      // gap stays open as a quiet notch in the ring.
      ctx.globalAlpha = 0.3;
      ctx.strokeStyle = COLORS.moon;
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.arc(centreX, centreY, radius, gap + gapHalf, gap + Math.PI * 2 - gapHalf);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawPiece(centreX, centreY, radius, pieceAngleDeg, ready, timeSec) {
    // Canvas angles: 0 is east, growing clockwise — the same convention the
    // gaps use, so a piece that reads as aligned is aligned.
    const angle = (pieceAngleDeg * Math.PI) / 180;
    const x = centreX + Math.cos(angle) * radius;
    const y = centreY + Math.sin(angle) * radius;
    const pulse = ready ? 1 + 0.12 * Math.sin(timeSec * 2.2) : 1;
    const size = 17 * pulse;
    const glow = ctx.createRadialGradient(x, y, size * 0.3, x, y, size * 2.6);
    glow.addColorStop(0, ready ? 'rgba(255, 243, 196, 0.85)' : 'rgba(255, 233, 168, 0.5)');
    glow.addColorStop(1, 'rgba(255, 233, 168, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, size * 2.6, 0, Math.PI * 2);
    ctx.fill();
    // A small crescent, its open side facing the ring's centre.
    ctx.fillStyle = ready ? COLORS.pieceReady : COLORS.piece;
    ctx.beginPath();
    ctx.arc(x, y, size, angle - 1.1, angle + 1.1);
    ctx.arc(x - Math.cos(angle) * size * 0.45, y - Math.sin(angle) * size * 0.45, size * 0.85, angle + 1.1, angle - 1.1, true);
    ctx.closePath();
    ctx.fill();
  }

  function drawText(text, x, y, size, color, weight = '400') {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }

  return {
    resize,
    setSeed,
    draw(state) {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const { puzzle, phase, timeSec, breath, settledCount } = state;
      const centreX = width / 2;
      const centreY = height * 0.46;
      const baseRadius = Math.min(width, height) * 0.17;

      drawSky(width, height, timeSec);
      drawMoon(width, height, timeSec);

      if (phase === 'title') {
        drawText('Lullock', centreX, height * 0.3, Math.min(64, width * 0.09), COLORS.text, '300');
        drawText('a bedtime puzzle that dims you to sleep', centreX, height * 0.3 + 52, 19, COLORS.textSoft);
        drawText('Turn the glowing crescent into each ring’s gap.', centreX, height * 0.62, 18, COLORS.hint);
        drawText('Drag, or use ← →. Settle with Space, Enter, or a click.', centreX, height * 0.62 + 30, 18, COLORS.hint);
        drawText('No score. No timer. Nothing to lose.', centreX, height * 0.62 + 60, 18, COLORS.hint);
        drawText('Click anywhere, or press any key, to begin', centreX, height * 0.8, 18, COLORS.text);
      } else if (phase === 'playing') {
        for (let i = 0; i < puzzle.rings.length; i += 1) {
          const ring = puzzle.rings[i];
          drawRing(centreX, centreY, baseRadius + i * baseRadius * 0.62, ring.gapAngle, ring.settled, i === puzzle.activeRing, timeSec);
        }
        if (!puzzle.done) {
          drawPiece(centreX, centreY, baseRadius + puzzle.activeRing * baseRadius * 0.62, puzzle.pieceAngle, puzzle.aligned, timeSec);
        }
        const words = ['first ring', 'second ring', 'third ring'];
        drawText(
          puzzle.aligned ? 'There. Settle it, gently.' : `Turn the crescent into the gap — ${words[puzzle.activeRing]}.`,
          centreX,
          height * 0.86,
          19,
          puzzle.aligned ? COLORS.pieceReady : COLORS.hint,
        );
        drawText('Drag · ← → to turn · Space to settle · M to mute', centreX, height * 0.9, 15, COLORS.textSoft);
      } else if (phase === 'breathing') {
        const radius = baseRadius * (0.55 + breath.scale * 0.75);
        const glow = ctx.createRadialGradient(centreX, centreY, radius * 0.3, centreX, centreY, radius * 1.6);
        glow.addColorStop(0, 'rgba(246, 231, 193, 0.35)');
        glow.addColorStop(1, 'rgba(246, 231, 193, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(centreX, centreY, radius * 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = COLORS.moon;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(centreX, centreY, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        drawText(breath.inhale ? 'breathe in…' : 'breathe out…', centreX, centreY, 26, COLORS.text, '300');
        drawText(`breath ${breath.round} of ${breath.total}`, centreX, centreY + radius + 44, 16, COLORS.textSoft);
      } else if (phase === 'goodnight') {
        drawText('Good night.', centreX, height * 0.4, Math.min(56, width * 0.08), COLORS.text, '300');
        drawText('The rings are settled. The room is dark and quiet.', centreX, height * 0.4 + 52, 19, COLORS.textSoft);
        drawText('Sleep well.', centreX, height * 0.4 + 84, 19, COLORS.textSoft);
        drawText('Press R to drift again, whenever you like.', centreX, height * 0.78, 16, COLORS.hint);
      }

      // The night itself: a smooth dark veil that deepens with each ring.
      const dim = settledCount * DIM_PER_RING + (phase === 'breathing' ? 0.08 : 0) + (phase === 'goodnight' ? 0.14 : 0);
      if (dim > 0) {
        ctx.fillStyle = `rgba(5, 8, 18, ${Math.min(dim, 0.55)})`;
        ctx.fillRect(0, 0, width, height);
      }
    },
  };
}
