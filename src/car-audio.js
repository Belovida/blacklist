// Per-car sound: engine voice, turbo / supercharger, shifts, backfire, tyres, nitro, crashes and a horn.
// Sample and synthesized harmonics share the same RPM envelope. No runtime download.
// cyl: firing pulses per engine turn (rumble), base/top: engine pitch at idle/redline (Hz),
// tone: lowpass brightness, turbo/sc/pops: 0..1 amounts, horn: [f1, f2] in Hz
export const CAR_SOUND = {
  tuner:     { base: 46, top: 190, cyl: 4, wave: 'sawtooth', tone: 1.1, turbo: 1, sc: 0, pops: 0.6, horn: [420, 520] },
  muscle:    { base: 30, top: 120, cyl: 8, wave: 'sawtooth', tone: 0.7, turbo: 0, sc: 0.8, pops: 1, horn: [310, 390] },
  lilvee:    { base: 58, top: 230, cyl: 4, wave: 'square', tone: 1.3, turbo: 0.5, sc: 0, pops: 0.4, horn: [520, 660] },
  doc:       { base: 40, top: 160, cyl: 6, wave: 'sawtooth', tone: 0.9, turbo: 0.8, sc: 0, pops: 0.3, horn: [360, 450] },
  twins:     { base: 44, top: 185, cyl: 6, wave: 'sawtooth', tone: 1.0, turbo: 1, sc: 0, pops: 0.7, horn: [400, 500] },
  ghost:     { base: 56, top: 240, cyl: 2, wave: 'square', tone: 1.4, turbo: 0.6, sc: 0, pops: 1, horn: [480, 600] },
  viper:     { base: 36, top: 165, cyl: 10, wave: 'sawtooth', tone: 1.1, turbo: 0, sc: 0, pops: 0.5, horn: [380, 470] },
  senator:   { base: 28, top: 130, cyl: 12, wave: 'triangle', tone: 0.6, turbo: 0.3, sc: 0, pops: 0, horn: [290, 365] },
  jackal:    { base: 32, top: 125, cyl: 8, wave: 'square', tone: 0.6, turbo: 0.9, sc: 0, pops: 0.4, horn: [250, 315] },
  hollywood: { base: 34, top: 150, cyl: 8, wave: 'sawtooth', tone: 0.9, turbo: 0, sc: 1, pops: 0.8, horn: [330, 415] },
  hatch90:   { base: 60, top: 220, cyl: 4, wave: 'square', tone: 1.2, turbo: 0, sc: 0, pops: 0.2, horn: [560, 700] },
  wedge80:   { base: 42, top: 175, cyl: 6, wave: 'sawtooth', tone: 1.0, turbo: 0.7, sc: 0, pops: 0.5, horn: [440, 550] },
  rally:     { base: 50, top: 210, cyl: 4, wave: 'sawtooth', tone: 1.2, turbo: 1, sc: 0, pops: 1, horn: [460, 580] },
  pickup:    { base: 30, top: 125, cyl: 8, wave: 'sawtooth', tone: 0.7, turbo: 0, sc: 0.4, pops: 0.6, horn: [280, 350] },
  hyper:     { base: 52, top: 250, cyl: 8, wave: 'sawtooth', tone: 1.5, turbo: 1, sc: 0, pops: 0.7, horn: [500, 630], electric: 1 },
};

// The dealership uses individual variants of the same mechanical families.
for (const [id,family,base,top,tone,turbo,pops] of [
 ['hotrod','hatch90',53,208,1.26,.35,.5],['widebody','twins',41,193,1.02,.88,.82],
 ['gt2k','doc',37,170,1.02,.55,.39],['neon','tuner',48,178,1.24,.81,.48],
 ['touge','hatch90',61,233,1.38,.08,.55],['stripe','muscle',31,143,.78,0,.86],
 ['drifter','rally',44,204,1.21,.94,1],['graphite','doc',38,184,.94,.71,.4],
 ['exotic','viper',43,212,1.27,.1,.75],['gangvan','pickup',28,99,.48,.34,.09],
 ['nightsedan','senator',33,144,.75,.52,.18],['dragtruck','pickup',32,135,.93,.68,1],
 ['jade','twins',42,178,.96,.7,.64],['steelgt','viper',39,226,1.18,.37,.82],
 ['bronzefast','muscle',26,118,.63,0,.9],['timeattack','rally',49,221,1.34,1,.93]
]) CAR_SOUND[id]={...CAR_SOUND[family],base,top,tone,turbo,pops};
function noiseBuffer(ac) {
  const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}


// Crash sounds are written sample by sample once (no files): a hard transient, the chassis thud, ringing sheet-metal modes
// that bend down in pitch, crumpling grains, plastic cracks, optional glass, and settling debris, then soft-clipped.
function crashBuffer(ac, kind) {
  const sr = ac.sampleRate, len = Math.floor(sr * (kind === 'light' ? 0.7 : 1.5)), b = ac.createBuffer(1, len, sr), d = b.getChannelData(0);
  let seed = kind === 'light' ? 7 : kind === 'heavy' ? 19 : 41; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const heavy = kind !== 'light', glass = kind === 'glass';
  const grain = (t0, dur, amp, bright) => { const i0 = Math.floor(t0 * sr), n = Math.floor(dur * sr); let lp = 0;
    for (let i = 0; i < n && i0 + i < len; i++) { const w = Math.sin(Math.PI * i / n), x = rnd() * 2 - 1; lp += (x - lp) * bright; d[i0 + i] += lp * w * amp; } };
  for (let i = 0; i < len; i++) { const t = i / sr;
    d[i] += (rnd() * 2 - 1) * Math.exp(-t / 0.006) * (heavy ? 1 : 0.7);                                   // transient
    const f = 38 + 34 * Math.exp(-t / 0.08); d[i] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t / (heavy ? 0.16 : 0.09)) * (heavy ? 0.95 : 0.6); } // thud
  const modes = heavy ? 10 : 6;
  for (let m = 0; m < modes; m++) { const f0 = 170 + rnd() * (heavy ? 1500 : 1100), dec = 0.05 + rnd() * (heavy ? 0.3 : 0.15), a = (0.05 + rnd() * 0.12) * (heavy ? 1 : 0.7), bend = 0.85 + rnd() * 0.1, ph = rnd() * 6;
    for (let i = 0; i < len; i++) { const t = i / sr; if (t > dec * 6) break; const f = f0 * (bend + (1 - bend) * Math.exp(-t / 0.05)); d[i] += Math.sin(2 * Math.PI * f * t + ph) * Math.exp(-t / dec) * a; } }
  const crumple = heavy ? 70 : 26;                                                                          // crumpling metal
  for (let k = 0; k < crumple; k++) { const t0 = Math.pow(rnd(), 2.2) * (heavy ? 0.45 : 0.22); grain(t0, 0.003 + rnd() * 0.012, (0.25 + rnd() * 0.55) * (1 - t0 * 1.6), 0.25 + rnd() * 0.6); }
  for (let k = 0; k < (heavy ? 9 : 4); k++) grain(rnd() * 0.25, 0.0015 + rnd() * 0.002, 0.6 + rnd() * 0.4, 0.95); // plastic cracks
  if (glass) for (let k = 0; k < 26; k++) { const t0 = 0.03 + Math.pow(rnd(), 1.4) * 0.7, f = 2600 + rnd() * 4800, dec = 0.015 + rnd() * 0.05, a = 0.06 + rnd() * 0.1, i0 = Math.floor(t0 * sr);
    for (let i = 0; i < dec * 6 * sr && i0 + i < len; i++) { const t = i / sr; d[i0 + i] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t / dec) * a; } }
  for (let k = 0; k < (heavy ? 22 : 6); k++) grain(0.3 + rnd() * (heavy ? 1.1 : 0.35), 0.004 + rnd() * 0.01, 0.04 + rnd() * 0.08, 0.4 + rnd() * 0.5); // debris
  let peak = 0; for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(d[i]));
  for (let i = 0; i < len; i++) { d[i] = Math.tanh(1.8 * d[i] / peak) * 0.95; if (i > len - 400) d[i] *= (len - i) / 400; }
  return b;
}

export function createCarAudio(ac, dest, carId, effects=dest) {
  const P = CAR_SOUND[carId] || CAR_SOUND.tuner, NB = noiseBuffer(ac);
  const out = ac.createGain(); out.gain.value = 1; out.connect(dest);
  const CRASH = { light: crashBuffer(ac, 'light'), heavy: crashBuffer(ac, 'heavy'), glass: crashBuffer(ac, 'glass') };
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.002; comp.release.value = 0.2; comp.connect(effects);
  const g = (v = 0, to = out) => { const n = ac.createGain(); n.gain.value = v; n.connect(to); return n; };
  const osc = (type, f, to) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; };
  const loopNoise = (to) => { const s = ac.createBufferSource(); s.buffer = NB; s.loop = true; s.connect(to); s.start(); return s; };

  // engine: main + sub-octave voice through a lowpass, amplitude-modulated by the firing pulses (rumble)
  const eng = g(0), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .82; lp.connect(eng);
  const am = ac.createGain(); am.gain.value = 0.46; am.connect(lp);
  const o1 = osc(P.wave, P.base, am), sub = g(0.5, am), o2 = osc('square', P.base / 2, sub);
  const rum = ac.createGain(); rum.gain.value = 0.3; rum.connect(am.gain); const lfo = osc('sine', 10, rum);
  const idleLayer=g(0),body=ac.createBiquadFilter(),motor=ac.createBufferSource();
  body.type='lowpass';body.Q.value=.75;body.connect(idleLayer);motor.connect(body);
  if(window.ART?.['engine-wav']){
    const data=Uint8Array.from(atob(window.ART['engine-wav']),s=>s.charCodeAt(0));
    ac.decodeAudioData(data.buffer).then(b=>{motor.buffer=b;motor.loop=true;motor.start()}).catch(()=>{});
  }
  // supercharger whine and turbo whistle
  const scG = g(0), scO = osc('sine', 600, scG);
  const tbG = g(0), tbF = ac.createBiquadFilter(); tbF.type = 'bandpass'; tbF.Q.value = 18; tbF.frequency.value = 2400; tbF.connect(tbG); loopNoise(tbF);
  const tbO = osc('sine', 3000, tbG); tbO.disconnect(); const tbOG = g(0.25, tbG); tbO.connect(tbOG);
  // electric whine (hyper)
  const elG = g(0), elO = osc('triangle', 900, elG);
  // tyres: squeal (two detuned bandpasses) and rumble on high speed
  const sqG = g(0), sqF = ac.createBiquadFilter(); sqF.type = 'bandpass'; sqF.Q.value = 9; sqF.frequency.value = 1150; sqF.connect(sqG); loopNoise(sqF);
  const sqO = osc('sawtooth', 820, sqG); sqO.disconnect(); const sqOF = ac.createBiquadFilter(); sqOF.type = 'bandpass'; sqOF.frequency.value = 900; sqOF.Q.value = 6; sqO.connect(sqOF); const sqOG = g(0.08, sqG); sqOF.connect(sqOG);
  const rdG = g(0), rdF = ac.createBiquadFilter(); rdF.type = 'lowpass'; rdF.frequency.value = 380; rdF.connect(rdG); loopNoise(rdF);
  // wind
  const wdG = g(0), wdF = ac.createBiquadFilter(); wdF.type = 'bandpass'; wdF.frequency.value = 700; wdF.Q.value = 0.6; wdF.connect(wdG); loopNoise(wdF);
  // nitro hiss
  const nxG = g(0), nxF = ac.createBiquadFilter(); nxF.type = 'highpass'; nxF.frequency.value = 2500; nxF.connect(nxG); loopNoise(nxF);
  // horn
  const hnG = g(0), hnF = ac.createBiquadFilter(); hnF.type = 'lowpass'; hnF.frequency.value = 2200; hnF.connect(hnG);
  osc('square', P.horn[0], hnF); osc('square', P.horn[1], hnF);

  const burst = (dur, type, freq, vol, q = 1, delay = 0) => {
    const t = ac.currentTime + delay, s = ac.createBufferSource(); s.buffer = NB;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const e = ac.createGain(); e.gain.setValueAtTime(vol, t); e.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(e); e.connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  };
  const thump = (f0, f1, dur, vol, delay = 0, type = 'sine') => {
    const t = ac.currentTime + delay, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const e = ac.createGain(); e.gain.setValueAtTime(vol, t); e.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(e); e.connect(out); o.start(t); o.stop(t + dur + 0.05);
  };

  let gear = 1, spool = 0, lastGas = false, rpmS = 0, shiftDip = 0, nitroOn = false, popCool = 0, vol = 1;
  const S = {
    profile: P,
    setVolume(v) { vol = v; },
    // speed in game units (≈ m/s), gas: throttle held, boost: nitro, slip: 0..1 tyre slide, active: car is being driven
    update(dt, { power=0, tuning=0, view=0, surface='road', rain = false, tow = 0, speed = 0, gas = false, boost = false, slip = 0, active = true, rpmOverride = null, gearOverride = null }) {
      const now = ac.currentTime, v = Math.max(0, Math.abs(speed)), on = active && vol > 0;
      let gr = clamp(Math.floor(v / 14) + 1, 1, 6), within = clamp((v - (gr - 1) * 14) / 14, 0, 1);
      if (gearOverride) { gr = gearOverride; within = clamp(rpmOverride, 0, 1); }
      // gear change: dip, clunk, and on turbo cars a blow-off
      if (gr !== gear) {
        if(gr<gear&&on&&v>6){thump(200,78,.16,.066*vol);rpmS=Math.min(1,rpmS+.16)}
        if (gr > gear && on) { shiftDip = 0.14; thump(140, 60, 0.07, 0.12 * vol, 0, 'triangle'); if (P.turbo > 0.3 && spool > 0.4) burst(0.35, 'highpass', 2600, 0.09 * P.turbo * vol, 0.7, 0.02); if (P.pops > 0.5 && Math.random() < P.pops * 0.7) this.pop(1); }
        gear = gr;
      }
      shiftDip = Math.max(0, shiftDip - dt);
      const target = (gas ? 0.35 : 0.2) + within * 0.65 + (boost ? 0.08 : 0);
      rpmS += (target - rpmS) * Math.min(1, dt * (gas ? 6 : 3.5));
      const idle = v < 1 && !gas, rpm = idle ? 0.12 : rpmS * (1 - shiftDip * 1.6);
      const limit=within>.988&&gas?1-.056*(1+Math.sin(now*79)):1;
      const f = (P.base + (P.top - P.base) * clamp(rpm, 0.05, 1.1) * (0.75 + gr * 0.05))*limit*(1+.012*power);
      motor.playbackRate.setTargetAtTime(Math.min(3.8,.32+f/76),now,.045);
      const perspective=[1,.76,.86,.91,1.07][view]||1;
      idleLayer.gain.setTargetAtTime(on&&!P.electric?(.082+(gas?.052:0)+.008*power)*vol*perspective:0,now,.062);
      body.frequency.setTargetAtTime((330+rpm*(gas?1800:920)+power*50)*P.tone,now,.075);
      o1.frequency.setTargetAtTime(f, now, 0.04); o2.frequency.setTargetAtTime(f / 2, now, 0.04);
      lfo.frequency.setTargetAtTime(f * P.cyl / 4, now, 0.04); rum.gain.setTargetAtTime(P.cyl >= 8 ? 0.45 : P.cyl <= 2 ? 0.15 : 0.3, now, 0.2);
      lp.frequency.setTargetAtTime((380 + f * 7 * (gas ? 1.25 : 0.8)) * P.tone, now, 0.08);
      eng.gain.setTargetAtTime(on ? (0.045 + (gas ? 0.03 : 0) + rpm * 0.025) * vol * (P.electric ? 0.13 : perspective*.82) : 0, now, 0.08);
      // turbo spools with throttle and revs, blows off when the gas is lifted
      spool += ((gas && rpm > 0.35 ? 1 : 0) - spool) * Math.min(1, dt * (gas ? 1.6 : 5));
      tbF.frequency.setTargetAtTime(1800 + spool * 2600, now, 0.05); tbO.frequency.setTargetAtTime(2200 + spool * 3200, now, 0.05);
      tbG.gain.setTargetAtTime(on ? (P.turbo+.12*tuning) * spool * spool * 0.026 * vol : 0, now, 0.05);
      if (lastGas && !gas && on) {
        if (P.turbo > 0.3 && spool > 0.5) burst(0.45, 'highpass', 2300, 0.1 * P.turbo * vol, 0.8);
        if (P.pops > 0 && rpm > 0.55 && v > 8) this.pop(Math.round(1 + P.pops * 3));
      }
      lastGas = gas;
      popCool -= dt; if (!gas && on && P.pops > 0.6 && rpm > 0.5 && v > 15 && popCool <= 0 && Math.random() < dt * 2.5 * P.pops) { this.pop(1); popCool = 0.25; }
      scO.frequency.setTargetAtTime(f * 7.5, now, 0.04); scG.gain.setTargetAtTime(on ? P.sc * rpm * (gas ? 0.018 : 0.006) * vol : 0, now, 0.06);
      elO.frequency.setTargetAtTime(300 + v * 38, now, 0.05); elG.gain.setTargetAtTime(on && P.electric ? (0.004 + v * 0.00022) * vol : 0, now, 0.08);
      // tyres, road and wind
      const sq = on ? clamp(slip, 0, 1) : 0;
      sqF.frequency.setTargetAtTime(1000 + Math.sin(now * 23) * 120 + sq * 250, now, 0.02); sqO.frequency.setTargetAtTime(760 + Math.sin(now * 17) * 60, now, 0.02);
      sqG.gain.setTargetAtTime(sq * sq * 0.09 * vol, now, 0.05);
      const terrain={road:380,stone:560,dirt:850,grass:480,steel:1030}[surface]||380;
      rdF.frequency.setTargetAtTime(rain?Math.max(1240,terrain):terrain,now,.16);
      rdG.gain.setTargetAtTime(on ? clamp(v / 60, 0, 1) * (rain?.068:surface==='road'?.05:.076)*(surface==='stone'?1+.32*Math.sin(now*v*3):1)*vol : 0, now, 0.15);
      wdF.frequency.setTargetAtTime((500 + v * 14)*(1-.32*tow), now, 0.2); wdG.gain.setTargetAtTime(on ? Math.pow(clamp(v / 80, 0, 1), 2) * .05 * (1-.5*tow) * vol : 0, now, 0.2);
      // nitro: whoosh when it fires, hiss while it burns
      if (boost && !nitroOn && on) { burst(0.9, 'bandpass', 1200, 0.16 * vol, 0.6); thump(90, 40, 0.4, 0.15 * vol); }
      nitroOn = boost; nxG.gain.setTargetAtTime(on && boost ? 0.035 * vol : 0, now, 0.08);
    },
    // exhaust backfire: short low cracks
    pop(n = 1) {
      for (let i = 0; i < n; i++) { const d = i * (0.06 + Math.random() * 0.07); burst(0.09, 'lowpass', 700 + Math.random() * 900, 0.19 * vol, 1.5, d); thump(120 + Math.random() * 60, 40, 0.08, 0.12 * vol, d); }
    },
    // impact: power 0..1 — pre-rendered crash (light / heavy / heavy with glass), varied in pitch and level
    crash(power = 1) {
      const p = clamp(power, 0.15, 1), buf = p > 0.75 ? CRASH.glass : p > 0.4 ? CRASH.heavy : CRASH.light, src = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
      src.buffer = buf; src.playbackRate.value = 0.86 + Math.random() * 0.24; f.type = 'lowpass'; f.frequency.value = 3500 + p * 7000; g.gain.value = (0.22 + p * 0.46);
      src.connect(f); f.connect(g); g.connect(comp); src.start();
    },
    // grinding along a wall: harsh band-passed noise with crackle
    scrape(power = 0.5) { const p = clamp(power, 0.1, 1) * vol; burst(0.22, 'bandpass', 1900 + Math.random() * 1400, 0.11 * p, 5); burst(0.18, 'bandpass', 420 + Math.random() * 200, 0.08 * p, 2); for (let i = 0; i < 3; i++) burst(0.02, 'highpass', 3500, 0.05 * p, 1, Math.random() * 0.18); },
    horn(onH) { hnG.gain.setTargetAtTime(onH && vol > 0 ? 0.07 * vol : 0, ac.currentTime, 0.015); },
    mute() { out.gain.setTargetAtTime(0, ac.currentTime, 0.05); },
    unmute() { out.gain.setTargetAtTime(1, ac.currentTime, 0.05); },
  };
  return S;
}
function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
