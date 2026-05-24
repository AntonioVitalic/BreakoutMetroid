// Motor de audio chiptune con Web Audio API.
// Música original inspirada en la atmósfera Metroid (NES-style) — sin samples copyright.

const Audio = (() => {
  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let musicTimer = null;
  let muted = false;
  let currentTrack = null;
  let trackStartTime = 0;

  // --- Notas (frecuencias en Hz, escala temperada) ---
  const NOTE = {};
  const NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  for (let oct = 0; oct <= 8; oct++) {
    for (let i = 0; i < 12; i++) {
      const midi = (oct + 1) * 12 + i;
      const freq = 440 * Math.pow(2, (midi - 69) / 12);
      NOTE[`${NAMES[i]}${oct}`] = freq;
    }
  }
  NOTE.REST = 0;

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.7;
    masterGain.connect(ctx.destination);

    musicGain = ctx.createGain();
    musicGain.gain.value = 0.35;
    musicGain.connect(masterGain);

    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.5;
    sfxGain.connect(masterGain);
  }

  function ensureRunning() {
    if (!ctx) init();
    if (ctx.state === 'suspended') ctx.resume();
  }

  // Toca una nota con un oscilador. Envelope ADSR simple.
  function playNote(freq, startTime, duration, type, gainNode, volume = 0.2) {
    if (freq === 0) return;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const attack = 0.005;
    const decay = 0.04;
    const sustain = volume * 0.6;
    const release = 0.05;
    env.gain.setValueAtTime(0, startTime);
    env.gain.linearRampToValueAtTime(volume, startTime + attack);
    env.gain.linearRampToValueAtTime(sustain, startTime + attack + decay);
    env.gain.setValueAtTime(sustain, startTime + duration - release);
    env.gain.linearRampToValueAtTime(0, startTime + duration);
    osc.connect(env);
    env.connect(gainNode);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  // Ruido (para drum/percusión y efectos)
  function playNoise(startTime, duration, volume = 0.2, freqFilter = 800) {
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freqFilter;
    const env = ctx.createGain();
    env.gain.setValueAtTime(volume, startTime);
    env.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    src.connect(filter);
    filter.connect(env);
    env.connect(sfxGain);
    src.start(startTime);
  }

  // --- Tracks ---
  // Cada track: { tempo (BPM), lead: [...], bass: [...], drums: [...] }
  // Cada nota: [noteName, beats]

  const TRACKS = {
    // Menú / atmósfera misteriosa de Brinstar
    menu: {
      tempo: 100,
      lead: [
        ['A3', 1], ['C4', 1], ['E4', 1], ['A4', 1],
        ['G4', 1], ['E4', 1], ['C4', 1], ['A3', 1],
        ['F3', 1], ['A3', 1], ['D4', 1], ['F4', 1],
        ['E4', 2], ['C4', 2],
        ['A3', 1], ['C4', 1], ['E4', 1], ['G4', 1],
        ['F4', 1], ['D4', 1], ['B3', 1], ['G3', 1],
        ['E3', 2], ['A3', 2],
        ['C4', 2], ['E4', 2],
      ],
      bass: [
        ['A2', 2], ['E2', 2],
        ['F2', 2], ['A2', 2],
        ['D2', 2], ['F2', 2],
        ['C2', 2], ['G2', 2],
        ['A2', 2], ['E2', 2],
        ['F2', 2], ['D2', 2],
        ['E2', 2], ['A2', 2],
        ['C2', 2], ['E2', 2],
      ],
      drums: []
    },
    // Brinstar — épica y aventurera
    brinstar: {
      tempo: 130,
      lead: [
        ['E4', 1], ['REST', 0.5], ['E4', 0.5], ['G4', 1], ['B4', 1],
        ['A4', 1], ['REST', 0.5], ['G4', 0.5], ['E4', 2],
        ['D4', 1], ['REST', 0.5], ['D4', 0.5], ['F4', 1], ['A4', 1],
        ['G4', 1], ['REST', 0.5], ['F4', 0.5], ['D4', 2],
        ['C4', 1], ['E4', 1], ['G4', 1], ['C5', 1],
        ['B4', 1], ['G4', 1], ['E4', 1], ['C4', 1],
        ['A3', 2], ['B3', 1], ['C4', 1],
        ['E4', 2], ['REST', 2],
      ],
      bass: [
        ['E2', 1], ['E3', 1], ['E2', 1], ['E3', 1],
        ['A2', 1], ['A3', 1], ['A2', 1], ['A3', 1],
        ['D2', 1], ['D3', 1], ['D2', 1], ['D3', 1],
        ['G2', 1], ['G3', 1], ['G2', 1], ['G3', 1],
        ['C2', 1], ['C3', 1], ['C2', 1], ['C3', 1],
        ['G2', 1], ['G3', 1], ['G2', 1], ['G3', 1],
        ['A2', 1], ['E3', 1], ['A2', 1], ['E3', 1],
        ['E2', 2], ['REST', 2],
      ],
      drums: 'rock'
    },
    // Norfair — tensa y caliente
    norfair: {
      tempo: 145,
      lead: [
        ['D4', 0.5], ['F4', 0.5], ['A4', 0.5], ['D5', 0.5],
        ['C5', 0.5], ['A4', 0.5], ['F4', 0.5], ['D4', 0.5],
        ['E4', 0.5], ['G4', 0.5], ['B4', 0.5], ['E5', 0.5],
        ['D5', 0.5], ['B4', 0.5], ['G4', 0.5], ['E4', 0.5],
        ['F4', 1], ['A4', 1], ['D5', 1], ['F5', 1],
        ['E5', 0.5], ['D5', 0.5], ['C5', 0.5], ['A4', 0.5], ['F4', 2],
      ],
      bass: [
        ['D2', 0.5], ['D3', 0.5], ['D2', 0.5], ['D3', 0.5],
        ['D2', 0.5], ['D3', 0.5], ['D2', 0.5], ['D3', 0.5],
        ['E2', 0.5], ['E3', 0.5], ['E2', 0.5], ['E3', 0.5],
        ['E2', 0.5], ['E3', 0.5], ['E2', 0.5], ['E3', 0.5],
        ['F2', 1], ['F3', 1], ['D2', 1], ['F3', 1],
        ['A2', 2], ['D2', 2],
      ],
      drums: 'rock'
    },
    // Victoria
    victory: {
      tempo: 120,
      lead: [
        ['C4', 0.5], ['E4', 0.5], ['G4', 0.5], ['C5', 1.5],
        ['G4', 0.5], ['C5', 0.5], ['E5', 2],
        ['D5', 0.5], ['B4', 0.5], ['G4', 1], ['C5', 2],
      ],
      bass: [
        ['C2', 1], ['G2', 1], ['C3', 2],
        ['C2', 1], ['G2', 1], ['C3', 2],
        ['G2', 1], ['D3', 1], ['G2', 2],
        ['C2', 2], ['C3', 2],
      ],
      drums: []
    },
    // Game over
    gameover: {
      tempo: 80,
      lead: [
        ['E4', 1], ['D#4', 1], ['D4', 1], ['C#4', 1],
        ['C4', 2], ['B3', 2],
        ['A#3', 2], ['A3', 4]
      ],
      bass: [
        ['A2', 2], ['G#2', 2],
        ['G2', 2], ['F#2', 2],
        ['F2', 2], ['A2', 4]
      ],
      drums: []
    }
  };

  function noteName(token) {
    if (token === 'REST') return 0;
    return NOTE[token] ?? 0;
  }

  // Calcula la duración total de un track en segundos
  function trackDuration(track) {
    const beat = 60 / track.tempo;
    let leadDur = 0, bassDur = 0;
    for (const [, b] of track.lead) leadDur += b * beat;
    for (const [, b] of track.bass) bassDur += b * beat;
    return Math.max(leadDur, bassDur);
  }

  // Agenda un loop de track a partir de `startTime`
  function scheduleTrack(track, startTime) {
    const beat = 60 / track.tempo;

    // Lead
    let t = startTime;
    for (const [n, b] of track.lead) {
      const dur = b * beat;
      const freq = noteName(n);
      if (freq) playNote(freq, t, dur * 0.95, 'square', musicGain, 0.18);
      t += dur;
    }
    // Segunda voz de lead (octava arriba más suave) para riqueza
    t = startTime;
    for (const [n, b] of track.lead) {
      const dur = b * beat;
      const freq = noteName(n);
      if (freq) playNote(freq * 2, t, dur * 0.9, 'triangle', musicGain, 0.06);
      t += dur;
    }

    // Bass
    t = startTime;
    for (const [n, b] of track.bass) {
      const dur = b * beat;
      const freq = noteName(n);
      if (freq) playNote(freq, t, dur * 0.95, 'triangle', musicGain, 0.22);
      t += dur;
    }

    // Drums (patrón básico rock)
    if (track.drums === 'rock') {
      const totalBeats = Math.floor(trackDuration(track) / beat);
      for (let i = 0; i < totalBeats; i++) {
        const dt = startTime + i * beat;
        if (i % 4 === 0 || i % 4 === 2) {
          // kick
          const osc = ctx.createOscillator();
          const env = ctx.createGain();
          osc.frequency.setValueAtTime(120, dt);
          osc.frequency.exponentialRampToValueAtTime(40, dt + 0.12);
          env.gain.setValueAtTime(0.3, dt);
          env.gain.exponentialRampToValueAtTime(0.001, dt + 0.14);
          osc.connect(env);
          env.connect(musicGain);
          osc.start(dt);
          osc.stop(dt + 0.16);
        }
        if (i % 4 === 1 || i % 4 === 3) {
          // snare/noise
          playNoise(dt, 0.08, 0.08, 2500);
        }
      }
    }
  }

  function playMusic(name) {
    ensureRunning();
    stopMusic();
    const track = TRACKS[name];
    if (!track) return;
    currentTrack = track;
    const dur = trackDuration(track);
    const start = ctx.currentTime + 0.05;
    trackStartTime = start;
    scheduleTrack(track, start);
    // Loop: re-agendar cuando esté por terminar
    musicTimer = setInterval(() => {
      if (!currentTrack) return;
      const elapsed = ctx.currentTime - trackStartTime;
      if (elapsed >= dur - 0.5) {
        trackStartTime += dur;
        scheduleTrack(currentTrack, trackStartTime);
      }
    }, 200);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
    currentTrack = null;
    // Fade out rápido para cortar notas en cola
    if (musicGain) {
      const now = ctx.currentTime;
      musicGain.gain.cancelScheduledValues(now);
      musicGain.gain.setValueAtTime(musicGain.gain.value, now);
      musicGain.gain.linearRampToValueAtTime(0, now + 0.08);
      setTimeout(() => {
        if (musicGain) musicGain.gain.value = muted ? 0 : 0.35;
      }, 100);
    }
  }

  // --- SFX ---

  function sfxBounce() {
    ensureRunning();
    const t = ctx.currentTime;
    playNote(NOTE.A5, t, 0.06, 'square', sfxGain, 0.25);
    playNote(NOTE.E6, t + 0.01, 0.05, 'square', sfxGain, 0.18);
  }

  function sfxPaddleHit() {
    ensureRunning();
    const t = ctx.currentTime;
    playNote(NOTE.C5, t, 0.08, 'square', sfxGain, 0.3);
    playNote(NOTE.G5, t + 0.02, 0.06, 'square', sfxGain, 0.2);
  }

  function sfxBrickHit() {
    ensureRunning();
    const t = ctx.currentTime;
    playNote(NOTE.D6, t, 0.05, 'square', sfxGain, 0.22);
  }

  function sfxBrickBreak() {
    ensureRunning();
    const t = ctx.currentTime;
    playNote(NOTE.G5, t, 0.06, 'square', sfxGain, 0.28);
    playNote(NOTE.C6, t + 0.03, 0.06, 'square', sfxGain, 0.22);
    playNote(NOTE.E6, t + 0.06, 0.08, 'square', sfxGain, 0.18);
    playNoise(t, 0.1, 0.15, 1200);
  }

  function sfxPowerUp() {
    ensureRunning();
    const t = ctx.currentTime;
    const notes = [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6, NOTE.E6];
    notes.forEach((f, i) => playNote(f, t + i * 0.05, 0.1, 'square', sfxGain, 0.22));
  }

  function sfxLoseLife() {
    ensureRunning();
    const t = ctx.currentTime;
    playNote(NOTE.A4, t, 0.15, 'sawtooth', sfxGain, 0.3);
    playNote(NOTE.F4, t + 0.15, 0.15, 'sawtooth', sfxGain, 0.3);
    playNote(NOTE.D4, t + 0.3, 0.25, 'sawtooth', sfxGain, 0.3);
    playNoise(t, 0.4, 0.15, 600);
  }

  function sfxLaunch() {
    ensureRunning();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(200, t);
    osc.frequency.exponentialRampToValueAtTime(900, t + 0.15);
    env.gain.setValueAtTime(0.25, t);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(env);
    env.connect(sfxGain);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  function setMuted(m) {
    muted = m;
    if (!masterGain) return;
    masterGain.gain.value = muted ? 0 : 0.7;
  }

  function toggleMute() {
    setMuted(!muted);
    return muted;
  }

  return {
    init,
    ensureRunning,
    playMusic,
    stopMusic,
    sfxBounce,
    sfxPaddleHit,
    sfxBrickHit,
    sfxBrickBreak,
    sfxPowerUp,
    sfxLoseLife,
    sfxLaunch,
    toggleMute,
    setMuted,
    isMuted: () => muted
  };
})();
