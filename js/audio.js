(function (global) {
  "use strict";

  const GC = (global.GalleonCarillon = global.GalleonCarillon || {});

  function createAudioEngine() {
    let ctx = null;
    let masterGain = null;
    let underwaterFilter = null;
    let ambientStarted = false;

    function ensureContext() {
      if (ctx) return ctx;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;

      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.34;

      // Subtle underwater warmth filter
      underwaterFilter = ctx.createBiquadFilter();
      underwaterFilter.type = "lowpass";
      underwaterFilter.frequency.value = 2800;
      underwaterFilter.Q.value = 0.8;

      underwaterFilter.connect(masterGain);
      masterGain.connect(ctx.destination);
      return ctx;
    }

    function startAmbientMusic() {
      const audioCtx = ensureContext();
      if (!audioCtx || ambientStarted) return;
      ambientStarted = true;

      // Deep looping underwater drone & gentle harmonic pad
      const droneFreqs = [65.41, 98.0, 146.83]; // C2, G2, D3
      const ambGain = audioCtx.createGain();
      ambGain.gain.value = 0.08;
      ambGain.connect(underwaterFilter);

      const lfo = audioCtx.createOscillator();
      const lfoGain = audioCtx.createGain();
      lfo.type = "sine";
      lfo.frequency.value = 0.12;
      lfoGain.gain.value = 0.025;
      lfo.connect(lfoGain);
      lfoGain.connect(ambGain.gain);
      lfo.start();

      for (let i = 0; i < droneFreqs.length; i += 1) {
        const osc = audioCtx.createOscillator();
        osc.type = i === 0 ? "sine" : "triangle";
        osc.frequency.value = droneFreqs[i];
        const voiceGain = audioCtx.createGain();
        voiceGain.gain.value = i === 0 ? 0.55 : 0.22;
        osc.connect(voiceGain);
        voiceGain.connect(ambGain);
        osc.start();
      }
    }

    function playCollision(intensity) {
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") return;

      const vol = Math.min(0.24, Math.max(0.04, (intensity || 0.5) * 0.2));
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const env = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.11);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(vol, now + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(env);
      env.connect(underwaterFilter);
      osc.start(now);
      osc.stop(now + 0.16);
    }

    function unlock() {
      const audioCtx = ensureContext();
      if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume().catch(function () {});
      }
      startAmbientMusic();
    }

    function playBellTone(frequency, timbre) {
      const audioCtx = ensureContext();
      if (!audioCtx) return;

      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(function () {});
      }

      const now = audioCtx.currentTime;
      const preset = timbre || {};
      const decay = preset.decay || 2.4;
      const brightness = preset.brightness || 1.0;

      // Crisp metallic striker impact transient
      const impactOsc = audioCtx.createOscillator();
      const impactGain = audioCtx.createGain();
      impactOsc.type = "triangle";
      impactOsc.frequency.setValueAtTime(frequency * 4.2, now);
      impactOsc.frequency.exponentialRampToValueAtTime(frequency * 1.8, now + 0.045);
      impactGain.gain.setValueAtTime(0.0001, now);
      impactGain.gain.exponentialRampToValueAtTime(0.32 * brightness, now + 0.004);
      impactGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      impactOsc.connect(impactGain);
      impactGain.connect(underwaterFilter);
      impactOsc.start(now);
      impactOsc.stop(now + 0.075);

      // Inharmonic carillon bell partials: fundamental, minor 3rd hum, fifth, octave, shimmer
      const partials = [
        { ratio: 0.5, gain: 0.22, dec: decay * 1.15, type: "sine" },
        { ratio: 1.0, gain: 0.55, dec: decay, type: "sine" },
        { ratio: 1.2, gain: 0.24, dec: decay * 0.78, type: "triangle" },
        { ratio: 1.5, gain: 0.18, dec: decay * 0.62, type: "sine" },
        { ratio: 2.0, gain: 0.2 * brightness, dec: decay * 0.5, type: "sine" },
        { ratio: 2.756, gain: 0.11 * brightness, dec: decay * 0.32, type: "sine" },
      ];

      for (let i = 0; i < partials.length; i += 1) {
        const p = partials[i];
        const osc = audioCtx.createOscillator();
        const env = audioCtx.createGain();

        osc.type = p.type;
        osc.frequency.setValueAtTime(frequency * p.ratio, now);

        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(p.gain, now + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, now + p.dec);

        osc.connect(env);
        env.connect(underwaterFilter);

        osc.start(now);
        osc.stop(now + p.dec + 0.04);
      }
    }

    function playGateOpen() {
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(function () {});
      }

      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const env = audioCtx.createGain();

      osc.type = "triangle";
      osc2.type = "sine";
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.55);
      osc2.frequency.setValueAtTime(240, now);
      osc2.frequency.exponentialRampToValueAtTime(640, now + 0.65);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.28, now + 0.08);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

      osc.connect(env);
      osc2.connect(env);
      env.connect(underwaterFilter);

      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.9);
      osc2.stop(now + 0.9);
    }

    function playGateClose() {
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(function () {});
      }

      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const env = audioCtx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.38);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.22, now + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

      osc.connect(env);
      env.connect(underwaterFilter);

      osc.start(now);
      osc.stop(now + 0.5);
    }

    function playGravityShift() {
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(function () {});
      }

      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const env = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.55);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.32, now + 0.06);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      osc.connect(env);
      env.connect(underwaterFilter);
      osc.start(now);
      osc.stop(now + 0.7);
    }

    function playGameOver() {
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(function () {});
      }

      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const env = audioCtx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.7);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.32, now + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
      osc.connect(env);
      env.connect(underwaterFilter);
      osc.start(now);
      osc.stop(now + 0.9);
    }

    function playLevelComplete() {
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(function () {});
      }

      const notes = [261.63, 329.63, 392.0, 523.25];
      for (let i = 0; i < notes.length; i += 1) {
        const delay = i * 0.14;
        const osc = audioCtx.createOscillator();
        const env = audioCtx.createGain();
        const t = audioCtx.currentTime + delay;

        osc.type = "triangle";
        osc.frequency.setValueAtTime(notes[i], t);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(0.28, t + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);

        osc.connect(env);
        env.connect(underwaterFilter);
        osc.start(t);
        osc.stop(t + 1.45);
      }
    }

    return {
      unlock: unlock,
      startAmbientMusic: startAmbientMusic,
      playCollision: playCollision,
      playBellTone: playBellTone,
      playGateOpen: playGateOpen,
      playGateClose: playGateClose,
      playGravityShift: playGravityShift,
      playGameOver: playGameOver,
      playLevelComplete: playLevelComplete,
    };
  }

  GC.Audio = {
    createAudioEngine: createAudioEngine,
  };
})(window);
