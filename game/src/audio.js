// Lullock sound: a soft WebAudio lullaby, synthesized locally, no audio
// files and no network. Two slow pad voices hold a gentle chord while a
// music-box voice picks out a few high notes, far apart. Everything runs
// through one master gain so the game can quiet the whole room in steps
// as rings are settled, and a mute switch can silence it outright.

import { QUIET_PER_RING, RING_COUNT } from './config.js';

// A slow four-chord loop, each chord held for one long breath of music.
const CHORDS = [
  [261.63, 329.63, 392.0, 493.88], // C major 7
  [220.0, 261.63, 329.63, 392.0], // A minor 7
  [174.61, 220.0, 261.63, 329.63], // F major 7
  [196.0, 246.94, 293.66, 392.0], // G 6
];
const CHORD_SECONDS = 9;

// A few high notes from the C major pentatonic, played rarely and softly.
const MUSIC_BOX_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export function createLullaby() {
  let audio = null;
  let master = null;
  let padOscillators = [];
  let muted = false;
  let settledRings = 0;
  let chordIndex = 0;
  let nextChordAt = 0;
  let nextNoteAt = 0;
  let noteStep = 0;
  let timer = null;

  function currentLevel() {
    if (muted) return 0;
    const base = 1 - settledRings * QUIET_PER_RING;
    return Math.max(0.1, base);
  }

  function startPad(chord) {
    stopPad();
    for (const frequency of chord) {
      const osc = audio.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      const voice = audio.createGain();
      voice.gain.value = 0;
      voice.gain.linearRampToValueAtTime(0.05, audio.currentTime + 2.5);
      osc.connect(voice).connect(master);
      osc.start();
      padOscillators.push({ osc, voice });
    }
  }

  function stopPad() {
    const now = audio.currentTime;
    for (const { osc, voice } of padOscillators) {
      voice.gain.cancelScheduledValues(now);
      voice.gain.setValueAtTime(voice.gain.value, now);
      voice.gain.linearRampToValueAtTime(0, now + 1.5);
      osc.stop(now + 1.6);
    }
    padOscillators = [];
  }

  function playMusicBoxNote() {
    const note = MUSIC_BOX_NOTES[noteStep % MUSIC_BOX_NOTES.length];
    noteStep += 2;
    const osc = audio.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = note;
    const voice = audio.createGain();
    const now = audio.currentTime;
    voice.gain.setValueAtTime(0, now);
    voice.gain.linearRampToValueAtTime(0.06, now + 0.05);
    voice.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);
    osc.connect(voice).connect(master);
    osc.start(now);
    osc.stop(now + 3.6);
  }

  function tick() {
    if (!audio) return;
    const now = audio.currentTime;
    if (now >= nextChordAt) {
      startPad(CHORDS[chordIndex % CHORDS.length]);
      chordIndex += 1;
      nextChordAt = now + CHORD_SECONDS;
    }
    if (now >= nextNoteAt) {
      playMusicBoxNote();
      // Notes arrive irregularly, five to nine seconds apart: unhurried.
      nextNoteAt = now + 5 + Math.random() * 4;
    }
  }

  return {
    // Must be called from a user gesture: browsers block audio before one.
    begin() {
      if (audio) {
        if (audio.state === 'suspended') void audio.resume();
        return;
      }
      audio = new AudioContext();
      master = audio.createGain();
      master.gain.value = currentLevel() * 0.5;
      master.connect(audio.destination);
      nextChordAt = audio.currentTime;
      nextNoteAt = audio.currentTime + 3;
      timer = setInterval(tick, 500);
      tick();
    },
    setSettledRings(count) {
      settledRings = Math.min(count, RING_COUNT);
      if (master && audio) {
        master.gain.linearRampToValueAtTime(
          currentLevel() * 0.5,
          audio.currentTime + 2,
        );
      }
    },
    // Fade the room almost to silence for the goodnight screen.
    fadeToSleep() {
      if (master && audio) {
        master.gain.linearRampToValueAtTime(0.03, audio.currentTime + 4);
      }
    },
    toggleMute() {
      muted = !muted;
      if (master && audio) {
        master.gain.linearRampToValueAtTime(
          currentLevel() * 0.5,
          audio.currentTime + 0.4,
        );
      }
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
