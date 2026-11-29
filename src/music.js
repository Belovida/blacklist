// OWEDRIVE radio: procedural stations and a recorded hip-hop station.

const NOTE = (m) => 440 * Math.pow(2, (m - 69) / 12);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// chord progressions as scale degrees in natural minor; key root is a MIDI note
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const PROGS = [[0, 5, 2, 6], [0, 3, 5, 4], [0, 6, 5, 6], [0, 2, 5, 4], [5, 6, 0, 0], [0, 4, 5, 3]];
const deg = (root, d, oct = 0) => root + MINOR[((d % 7) + 7) % 7] + 12 * (Math.floor(d / 7) + oct);
const triad = (root, d) => [deg(root, d), deg(root, d + 2), deg(root, d + 4)];

export const STATIONS = [
  { id: 'hiphop', name: '101.7 SAN ARDO FM', genre: 'Хип-хоп', bpm: 90, swing: 0.16 },
  { id: 'rap', name: 'KRWL 94.1', genre: 'Рэп', bpm: 142, swing: 0, trim: 2 },
  { id: 'rock', name: 'ROCK 88.5', genre: 'Рок', bpm: 132, swing: 0 },
  { id: 'indie', name: 'INDIE 99.9', genre: 'Инди-рок', bpm: 118, swing: 0.05 },
  {
    id: 'nightshift',
    name: 'NIGHT SHIFT 106.3',
    genre: 'Музыка с английским вокалом',
    tracks: [
      { title: 'Leave a Legacy', file: 'music/leave-a-legacy.mp3' },
      { title: 'End of the Road', file: 'music/end-of-the-road.mp3' },
    ],
  },
];

export function createRadio(ac, out, onTrackChange) {
  const master = ac.createGain(); master.gain.value = 0;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
  master.connect(comp); comp.connect(out);

  // shared noise buffer
  const nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const noise = (t, dur) => { const s = ac.createBufferSource(); s.buffer = nb; s.start(t, rnd(0, 0.5), dur + 0.05); return s; };
  // distortion curve for guitars and 808
  const curve = (k) => { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = ((1 + k) * x) / (1 + k * Math.abs(x)); } return c; };
  const DIST_HEAVY = curve(60), DIST_SOFT = curve(6);
  // simple room reverb (generated impulse)
  const verb = ac.createConvolver(); {
    const len = ac.sampleRate * 1.6, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    verb.buffer = ir;
  }
  const verbGain = ac.createGain(); verbGain.gain.value = 0.18; verb.connect(verbGain); verbGain.connect(master);
  const bus = (g, wet = 0) => { const n = ac.createGain(); n.gain.value = g; n.connect(master); if (wet) { const w = ac.createGain(); w.gain.value = wet; n.connect(w); w.connect(verb); } return n; };
  const drums = bus(0.9, 0.15), bassBus = bus(0.8), keys = bus(0.42, 0.6), gtr = bus(0.32, 0.25);

  const env = (g, t, a, peak, d, sus = 0.0001) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(sus, 0.0001), t + a + d); };

  // ---------- instruments ----------
  function kick(t, v = 1, sub = false) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(sub ? 120 : 160, t); o.frequency.exponentialRampToValueAtTime(sub ? 38 : 48, t + 0.11);
    env(g, t, 0.003, 0.9 * v, sub ? 0.5 : 0.32); o.connect(g); g.connect(drums); o.start(t); o.stop(t + 0.6);
    const c = noise(t, 0.02), cg = ac.createGain(), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000;
    env(cg, t, 0.001, 0.25 * v, 0.015); c.connect(hp); hp.connect(cg); cg.connect(drums);
  }
  function snare(t, v = 1, tone = 190) {
    const n = noise(t, 0.25), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'highpass'; f.frequency.value = 1400;
    env(g, t, 0.002, 0.55 * v, 0.18); n.connect(f); f.connect(g); g.connect(drums);
    const o = ac.createOscillator(), og = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(tone, t); o.frequency.exponentialRampToValueAtTime(tone * 0.7, t + 0.08);
    env(og, t, 0.002, 0.4 * v, 0.09); o.connect(og); og.connect(drums); o.start(t); o.stop(t + 0.2);
  }
  function clap(t, v = 1) {
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 0.9; f.connect(drums);
    for (let i = 0; i < 3; i++) { const n = noise(t + i * 0.012, 0.2), g = ac.createGain(); env(g, t + i * 0.012, 0.001, 0.5 * v, i === 2 ? 0.16 : 0.01); n.connect(g); g.connect(f); }
  }
  function hat(t, v = 1, open = false) {
    const n = noise(t, open ? 0.35 : 0.06), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'highpass'; f.frequency.value = 7200;
    env(g, t, 0.001, 0.22 * v, open ? 0.28 : 0.035); n.connect(f); f.connect(g); g.connect(drums);
  }
  function crash(t, v = 1) {
    const n = noise(t, 1.6), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'highpass'; f.frequency.value = 4500;
    env(g, t, 0.002, 0.2 * v, 1.4); n.connect(f); f.connect(g); g.connect(drums);
  }
  function tom(t, m, v = 1) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(NOTE(m) * 1.6, t); o.frequency.exponentialRampToValueAtTime(NOTE(m), t + 0.15);
    env(g, t, 0.002, 0.6 * v, 0.3); o.connect(g); g.connect(drums); o.start(t); o.stop(t + 0.4);
  }
  function bass(t, m, dur, v = 1, type = 'triangle') {
    const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = type; o.frequency.value = NOTE(m);
    f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(260, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55 * v, t + 0.01); g.gain.setValueAtTime(0.45 * v, t + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(bassBus); o.start(t); o.stop(t + dur + 0.05);
  }
  function bass808(t, m, dur, glideFrom = null) {
    const o = ac.createOscillator(), sh = ac.createWaveShaper(), g = ac.createGain(); o.type = 'sine'; sh.curve = DIST_SOFT;
    if (glideFrom !== null) { o.frequency.setValueAtTime(NOTE(glideFrom), t); o.frequency.exponentialRampToValueAtTime(NOTE(m), t + 0.09); } else o.frequency.setValueAtTime(NOTE(m), t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(sh); sh.connect(g); g.connect(bassBus); o.start(t); o.stop(t + dur + 0.05);
  }
  function rhodes(t, notes, dur, v = 1) {
    for (const m of notes) for (const det of [-4, 4]) {
      const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), g2 = ac.createGain(), f = ac.createBiquadFilter();
      o.type = 'sine'; o2.type = 'sine'; o.frequency.value = NOTE(m); o.detune.value = det; o2.frequency.value = NOTE(m) * 3; o2.detune.value = det;
      f.type = 'lowpass'; f.frequency.value = 2400;
      env(g, t, 0.01, 0.09 * v, dur, 0.0001); env(g2, t, 0.004, 0.02 * v, 0.25);
      o.connect(g); o2.connect(g2); g.connect(f); g2.connect(f); f.connect(keys); o.start(t); o2.start(t); o.stop(t + dur + 0.1); o2.stop(t + 0.4);
    }
  }
  function pad(t, notes, dur, v = 1) {
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 2; f.connect(keys);
    for (const m of notes) for (const det of [-9, 9]) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = NOTE(m); o.detune.value = det;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.035 * v, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(f); o.start(t); o.stop(t + dur + 0.05);
    }
  }
  function bell(t, m, v = 1) {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o2.type = 'sine'; o.frequency.value = NOTE(m); o2.frequency.value = NOTE(m) * 2.76;
    env(g, t, 0.003, 0.08 * v, 0.6); o.connect(g); o2.connect(g); g.connect(keys); o.start(t); o2.start(t); o.stop(t + 0.7); o2.stop(t + 0.7);
  }
  function power(t, m, dur, mute = false, v = 1) {
    const sh = ac.createWaveShaper(), f = ac.createBiquadFilter(), g = ac.createGain(); sh.curve = DIST_HEAVY; sh.oversample = '2x';
    f.type = 'lowpass'; f.frequency.value = mute ? 1300 : 3200; f.Q.value = 1.2;
    for (const [iv, det] of [[0, -6], [0, 6], [7, -4], [12, 3]]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = NOTE(m + iv); o.detune.value = det; o.connect(sh); o.start(t); o.stop(t + dur + 0.05); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3 * v, t + 0.005); g.gain.exponentialRampToValueAtTime(mute ? 0.0001 : 0.18 * v, t + (mute ? 0.12 : 0.1)); if (!mute) g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    sh.connect(f); f.connect(g); g.connect(gtr);
  }
  function pluck(t, m, v = 1, bright = 3200) {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), sh = ac.createWaveShaper(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'triangle'; o2.type = 'square'; o.frequency.value = NOTE(m); o2.frequency.value = NOTE(m); o2.detune.value = 7; sh.curve = DIST_SOFT;
    f.type = 'lowpass'; f.frequency.setValueAtTime(bright, t); f.frequency.exponentialRampToValueAtTime(700, t + 0.3);
    const g2 = ac.createGain(); g2.gain.value = 0.35; o2.connect(g2); g2.connect(sh); o.connect(sh); sh.connect(f);
    env(g, t, 0.002, 0.22 * v, 0.45); f.connect(g); g.connect(gtr); o.start(t); o2.start(t); o.stop(t + 0.6); o2.stop(t + 0.6);
  }

  // ---------- song state ----------
  let station = null, step = 0, nextT = 0, timer = null, song = null, volume = 0.5, on = false;
  function newSong() {
    const st = station;
    const key = { hiphop: pick([45, 47, 48, 50]), rap: pick([41, 43, 44, 46]), rock: pick([40, 42, 43, 45]), indie: pick([45, 47, 50, 52]) }[st.id];
    const prog = pick(PROGS);
    return { key, prog, bars: 0, fill: false, variant: Math.floor(rnd(0, 3)), bpm: st.bpm + Math.round(rnd(-4, 4)) };
  }
  function schedule16(t, s) {
    const id = station.id, bar = Math.floor(s / 16), i = s % 16, k = song.key, chordDeg = song.prog[bar % 4];
    const sec16 = 60 / song.bpm / 4, beat = i % 4 === 0, chord = triad(k + 12, chordDeg), root = deg(k, chordDeg) - 12;
    const fillBar = (bar % 8) === 7;
    if (i === 0 && bar % 8 === 0 && bar > 0 && (id === 'rock' || id === 'indie')) crash(t, 0.8);
    if (id === 'hiphop') {
      if (i === 0 || i === 10 || (song.variant === 1 && i === 7) || (fillBar && i === 14)) kick(t, 1);
      if (i === 4 || i === 12) snare(t, 0.95, 210);
      if (i % 2 === 0) hat(t, i % 4 === 2 ? 0.6 : 0.9); else if (Math.random() < 0.25) hat(t, 0.35);
      if (i === 0 || i === 10) bass(t, root, sec16 * (i === 0 ? 6 : 5), 1, 'sine');
      if (i === 0) rhodes(t, chord, sec16 * 15, 0.9);
      if (i === 8 && Math.random() < 0.5) rhodes(t, [chord[1] + 12], sec16 * 6, 0.5);
    } else if (id === 'rap') {
      if (i === 0 || (i === 11 && song.variant !== 2) || (fillBar && i === 14)) { kick(t, 1, true); bass808(t, root, sec16 * (i === 0 ? 7 : 4), i === 11 && Math.random() < 0.5 ? root + 12 : null); }
      if (i === 8) { clap(t, 1); snare(t, 0.4, 230); }
      const roll = (fillBar || song.variant === 0) && (i === 14 || i === 15);
      hat(t, i % 4 === 0 ? 0.8 : 0.5); if (roll) { hat(t + sec16 / 3, 0.4); hat(t + sec16 * 2 / 3, 0.45); }
      if (i === 0) pad(t, chord.map((m) => m - 12), sec16 * 16, 0.9);
      if ([0, 3, 6, 10, 12].includes(i) && Math.random() < 0.7) bell(t, deg(k + 24, chordDeg + pick([0, 2, 4, 7])), 0.9);
    } else if (id === 'rock') {
      if (i === 0 || i === 8 || (i === 10 && song.variant > 0) || (fillBar && i >= 12 && i % 2 === 0)) kick(t, 1);
      if (i === 4 || i === 12) snare(t, 1, 180);
      if (fillBar && i >= 12) tom(t, [45, 43, 41, 38][(i - 12)], 0.9); else if (i % 2 === 0) hat(t, 0.6);
      if (i % 2 === 0) power(t, root + 12, sec16 * 2, i % 8 !== 0, 1);
      if (i % 2 === 0) bass(t, root, sec16 * 1.8, 0.9, 'sawtooth');
    } else {
      if (i === 0 || i === 7 || (i === 10 && song.variant === 1)) kick(t, 0.9);
      if (i === 4 || i === 12) snare(t, 0.85, 200);
      if (i % 2 === 0) hat(t, i % 4 === 0 ? 0.7 : 0.45, i === 14 && fillBar);
      if (fillBar && i === 13) tom(t, 41, 0.8);
      const arp = [0, 1, 2, 1, 2, 0, 1, 2][(i >> 1) % 8];
      if (i % 2 === 0) pluck(t, chord[arp] + 12, i % 4 === 0 ? 1 : 0.75);
      if (i === 0 || i === 6 || i === 8 || i === 14) bass(t, root, sec16 * 2.5, 0.9, 'triangle');
      if (i === 0 && bar % 2 === 0) pad(t, chord, sec16 * 30, 0.5);
    }
  }
  function tick() {
    if (!station) return;
    while (nextT < ac.currentTime + 0.15) {
      const i = step % 16, sec16 = 60 / song.bpm / 4, sw = i % 2 === 1 ? station.swing * sec16 : 0;
      schedule16(nextT + sw, step);
      step++; nextT += sec16;
      if (step % 16 === 0) { song.bars++; if (song.bars >= 32) { song = newSong(); step = 0; } }
    }
  }
  let recording = null;
  let trackIndex = 0;

  function loadTrack() {
    const { file } = station.tracks[trackIndex];
    recording.src = window.__ASSETS?.[file] || file;
  }

  function playRecording() {
    recording.play().catch((error) => {
      if (error.name !== 'AbortError') console.warn('Radio playback failed:', error);
    });
  }

  function apply() {
    master.gain.setTargetAtTime(on && station ? volume * 0.55 * (station.trim || 1) : 0, ac.currentTime, 0.25);
    if (station?.tracks && on) {
      if (!recording) {
        recording = new Audio();
        ac.createMediaElementSource(recording).connect(master);
        recording.addEventListener('ended', () => {
          if (!station?.tracks || !on) return;
          trackIndex = (trackIndex + 1) % station.tracks.length;
          loadTrack();
          playRecording();
          onTrackChange?.();
        });
        loadTrack();
      }
      if (recording.paused) playRecording();
    } else {
      recording?.pause();
    }
  }
  return {
    get station() { return station; },
    get track() { return station?.tracks?.[trackIndex]?.title; },
    setStation(i) {
      station = i === null || i === undefined ? null : STATIONS[i];
      if (station && !station.tracks) { song = newSong(); step = 0; nextT = ac.currentTime + 0.1; if (!timer) timer = setInterval(tick, 25); }
      else if (timer) { clearInterval(timer); timer = null; }
      apply();
    },
    setOn(v) { on = v; apply(); },
    setVolume(v) { volume = v; apply(); },
  };
}
