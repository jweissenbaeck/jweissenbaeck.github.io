// The sound of the way down. Six rooms, each on its own bus; the page sets how
// much of each is heard, continuously, from where the visitor is (setMix), so
// one fades into the next instead of switching. Nothing plays until sound is on.
// All of it is made here, in the browser; there are no recordings.
//   chamber  high in the tower, behind the window: the wind, and the wind
//            singing in the window like an aeolian harp
//   sky      wind and nothing else; thinner the lower you sink
//   tower    a slow, wide chord moving under the turning tower
//   cave     the hollow of the cave: its weight, its breath, a far groan of stone
//   deep     the end of the way down, in the dark: a low tone that hardly moves
//   gallery  the wooden room behind a window of the tower: only the wind, very faint

let ctx = null, master = null, hall = null, hallWet = null, cavern = null, enabled = false;
// before the page: while the visitor chooses, silence, unless they rest on
// "Enter with sound" (preview)
let prelude = false;
// for when the page is behind something (the index): the sound as if from the next room
let muffle = null, duck = null, muffled = false;
const rooms = {};
const levels = { chamber: 1, sky: 0, tower: 0, cave: 0, deep: 0, gallery: 0 };
// while the visitor rests on "Enter with sound": the first room, heard as if
// through the wall, the cave sinking under it
let preview = false;
const MUFFLED = 380;
// everything a little below full: it is there to be felt more than heard
const LEVEL = 0.85;

const rand = (a, b) => a + Math.random() * (b - a);

function impulse(seconds, decay, dark = 0) {
  const rate = ctx.sampleRate, len = Math.floor(rate * seconds);
  const buf = ctx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      // a darker room loses its highs first
      last = last + (w - last) * (1 - dark * (i / len));
      d[i] = last;
    }
  }
  return buf;
}

function noiseBuffer(seconds, brown = false) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
  }
  return buf;
}

function loopNoise(brown) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(8, brown);
  src.loop = true;
  src.start();
  return src;
}

// a sound into a room: the dry part is returned for the room's bus, the wet part
// goes to the reverb through the room's own send, so that when a room falls
// silent its echo falls silent with it
function send(r, node, dry, wet, reverb = hall) {
  const d = ctx.createGain(); d.gain.value = dry; node.connect(d);
  const w = ctx.createGain(); w.gain.value = wet; node.connect(w).connect(wetBus(r, reverb));
  return d;
}
function wetBus(r, reverb) {
  let b = r.wets.get(reverb);
  if (!b) {
    b = ctx.createGain();
    b.gain.value = r.level;
    b.connect(reverb);
    r.wets.set(reverb, b);
  }
  return b;
}

// a slow wobble on a parameter
function drift(param, rate, depth) {
  const lfo = ctx.createOscillator(), g = ctx.createGain();
  lfo.frequency.value = rate; g.gain.value = depth;
  lfo.connect(g).connect(param); lfo.start();
}

// a room: a bus with its own level, and a scheduler that only runs while heard
function room(build) {
  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.connect(master);
  const r = { bus, wets: new Map(), timer: 0, active: false, tick: null, level: 0 };
  build(r);
  return r;
}

function schedule(r, fn, min, max) {
  const go = () => {
    if (!r.active) return;
    fn();
    r.timer = setTimeout(go, rand(min, max) * 1000);
  };
  r.tick = go;
}

// ----------------------------------------------------------------- chamber
// high in the tower, behind the window: the wind outside, and the wind in the
// window singing, as it does in an aeolian harp. No instrument plays: the
// notes are the wind itself, drawn through narrow resonances on the partials of
// one low D (the 3rd, 4th, 6th, 7th, 8th, 9th and 12th), each swelling and
// fading on its own as the gusts come and go, never two alike
function buildChamber(r) {
  const out = ctx.createGain(); out.gain.value = 0.9;
  out.connect(r.bus);
  // the strength of the wind, 0..1, a slow line every voice follows
  const gust = ctx.createConstantSource(); gust.offset.value = 0.55; gust.start();
  // the wind against the stone: soft, broad, low
  const wind = loopNoise(false);
  const wlp = ctx.createBiquadFilter(); wlp.type = 'lowpass'; wlp.frequency.value = 520; wlp.Q.value = 0.3;
  const whp = ctx.createBiquadFilter(); whp.type = 'highpass'; whp.frequency.value = 90;
  const wg = ctx.createGain(); wg.gain.value = 0;
  const wamt = ctx.createGain(); wamt.gain.value = 0.05;
  gust.connect(wamt).connect(wg.gain);
  drift(wlp.frequency, 0.04, 160);
  wind.connect(wlp).connect(whp).connect(wg);
  send(r, wg, 0.8, 0.5).connect(out);
  // the singing
  const F = 73.42;
  const voices = [3, 4, 6, 7, 8, 9, 12].map((n, k) => {
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = F * n; bp.Q.value = 90 + n * 6;
    drift(bp.frequency, rand(0.05, 0.11), F * n * 0.0025);
    const g = ctx.createGain(); g.gain.value = 0;
    const pan = ctx.createStereoPanner(); pan.pan.value = ((k % 2) ? 1 : -1) * rand(0.15, 0.6);
    wind.connect(bp).connect(g).connect(pan);
    send(r, pan, 0.45, 1.3).connect(out);
    // the higher, the fainter
    return { g, amp: 3.2 / Math.sqrt(n / 3) };
  });
  // every few seconds the wind changes, and the partials answer it, each its own way
  schedule(r, () => {
    const t = ctx.currentTime + 0.05, strength = rand(0.25, 1);
    gust.offset.setTargetAtTime(strength, t, rand(1.4, 2.6));
    for (const v of voices) {
      const on = Math.random() < 0.35 + strength * 0.4 ? rand(0.3, 1) * strength : 0;
      v.g.gain.setTargetAtTime(v.amp * on, t + rand(0, 1.5), rand(1.2, 3.2));
    }
  }, 3.5, 7.5);
  // the stone of the room, a low hum under it all
  const hum = loopNoise(true);
  const hbp = ctx.createBiquadFilter(); hbp.type = 'bandpass'; hbp.frequency.value = 110; hbp.Q.value = 3;
  const hg = ctx.createGain(); hg.gain.value = 0.05;
  hum.connect(hbp).connect(hg);
  send(r, hg, 0.6, 0.6).connect(out);
}

// --------------------------------------------------------------------- sky
function buildSky(r) {
  const out = ctx.createGain(); out.gain.value = 0.48;
  out.connect(r.bus);
  // two bands of wind: a low roar and a thin whistle, each breathing on its own
  for (const [freq, q, level, rate, sweep] of [[340, 0.6, 0.055, 0.09, 150], [1500, 2.4, 0.014, 0.05, 600]]) {
    const src = loopNoise(false);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
    const g = ctx.createGain(); g.gain.value = level;
    src.connect(bp).connect(g);
    send(r, g, 0.8, 0.35).connect(out);
    drift(g.gain, rate, level * 0.8);
    drift(bp.frequency, rate * 0.73, sweep);
  }
  // gusts now and then, passing from one side to the other
  schedule(r, () => {
    const t = ctx.currentTime + 0.05, len = rand(3, 5.5);
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(len);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8;
    bp.frequency.setValueAtTime(280, t); bp.frequency.linearRampToValueAtTime(rand(800, 1300), t + len * 0.5); bp.frequency.linearRampToValueAtTime(320, t + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(rand(0.04, 0.07), t + len * 0.45); g.gain.linearRampToValueAtTime(0, t + len);
    const pan = ctx.createStereoPanner(); pan.pan.setValueAtTime(rand(-0.8, 0), t); pan.pan.linearRampToValueAtTime(rand(0, 0.8), t + len);
    src.connect(bp).connect(g).connect(pan);
    send(r, pan, 0.8, 0.45).connect(out);
    src.start(t);
  }, 5, 11);
}

// ------------------------------------------------------------------- tower
// four chords that move slowly round, strings and breath, under the turning
// tower: warm and open, in daylight (F with an added ninth, C major seventh,
// A minor seventh, G with a suspended second), never sinking
function buildTower(r) {
  const out = ctx.createGain(); out.gain.value = 0.034;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = 0.4;
  drift(lp.frequency, 0.05, 220);
  out.connect(lp);
  send(r, lp, 0.75, 0.6).connect(r.bus);
  const CHORDS = [[87.31, 174.61, 220, 261.63, 392], [65.41, 196, 246.94, 329.63, 392], [110, 164.81, 261.63, 329.63, 392], [98, 146.83, 220, 293.66, 392]];
  const VOICES = 5;
  const voices = Array.from({ length: VOICES }, () => {
    const g = ctx.createGain(); g.gain.value = 0;
    g.connect(out);
    // each voice: a saw and a triangle a hair apart, a soft section, not a shimmer
    const osc = [ctx.createOscillator(), ctx.createOscillator()];
    osc.forEach((o, k) => { o.type = k ? 'triangle' : 'sawtooth'; o.detune.value = k ? 3 : -3; o.connect(g); o.start(); });
    return { g, osc };
  });
  let i = 0;
  r.tick = () => {
    if (!r.active) return;
    const t = ctx.currentTime + 0.05, chord = CHORDS[i % CHORDS.length];
    voices.forEach((v, k) => {
      v.osc.forEach((o) => o.frequency.setTargetAtTime(chord[k], t, 1.6));
      v.g.gain.setTargetAtTime(k === 0 ? 0.32 : 0.2, t, 0.8);
    });
    i++;
    r.timer = setTimeout(r.tick, 9000);
  };
  // a breeze round the walls: soft and broad, nothing that whistles
  const src = loopNoise(false);
  const wlp = ctx.createBiquadFilter(); wlp.type = 'lowpass'; wlp.frequency.value = 420; wlp.Q.value = 0.3;
  const whp = ctx.createBiquadFilter(); whp.type = 'highpass'; whp.frequency.value = 120;
  drift(wlp.frequency, 0.04, 120);
  const wg = ctx.createGain(); wg.gain.value = 0.018;
  drift(wg.gain, 0.05, 0.007);
  src.connect(wlp).connect(whp).connect(wg);
  send(r, wg, 0.7, 0.3).connect(r.bus);
  // the further down the tower, the softer the light in it: the strings a
  // little darker, but the same notes all the way
  r.setDepth = (d) => {
    lp.frequency.setTargetAtTime(1100 * Math.pow(2, -0.5 * d), ctx.currentTime, 0.4);
  };
}

// -------------------------------------------------------------------- cave
// the cave: the weight of the rock, air moving in its passages, and now and then
// a long low groan of stone somewhere far in. No water.
function buildCave(r) {
  // the weight overhead
  const rumble = loopNoise(true);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 110;
  const g = ctx.createGain(); g.gain.value = 0.1;
  drift(g.gain, 0.03, 0.03);
  rumble.connect(lp).connect(g).connect(r.bus);
  // air in the passages: hollow, resonant, breathing
  for (const [f, q, lv, rate] of [[180, 9, 0.016, 0.035], [410, 12, 0.008, 0.05], [95, 7, 0.02, 0.025]]) {
    const src = loopNoise(false);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
    const gg = ctx.createGain(); gg.gain.value = lv;
    drift(gg.gain, rate, lv * 0.7);
    drift(bp.frequency, rate * 0.6, f * 0.08);
    src.connect(bp).connect(gg);
    send(r, gg, 0.4, 1.2, cavern).connect(r.bus);
  }
  // a groan of stone, far in
  schedule(r, () => {
    const t = ctx.currentTime + 0.05, len = rand(4, 7);
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), gg = ctx.createGain();
    const f = rand(38, 52);
    o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * rand(0.8, 0.92), t + len);
    o2.type = 'sine'; o2.frequency.setValueAtTime(f * 1.5, t); o2.frequency.linearRampToValueAtTime(f * 1.4, t + len);
    gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(rand(0.05, 0.08), t + len * 0.35); gg.gain.linearRampToValueAtTime(0, t + len);
    const pan = ctx.createStereoPanner(); pan.pan.value = rand(-0.6, 0.6);
    o.connect(gg); o2.connect(gg); gg.connect(pan);
    send(r, pan, 0.3, 1.4, cavern).connect(r.bus);
    o.start(t); o2.start(t); o.stop(t + len + 0.1); o2.stop(t + len + 0.1);
  }, 14, 26);
}

// -------------------------------------------------------------------- deep
// the end of the way down: a small fire in the dark, warm and close. Its low
// breath, flickering; a soft hiss over it; and now and then a crackle, alone
// or a few together. Only a little of the cave's echo round it.
function buildDeep(r) {
  const out = ctx.createGain(); out.gain.value = 1;
  out.connect(r.bus);
  // the breath of the flames
  const roar = loopNoise(true);
  const rlp = ctx.createBiquadFilter(); rlp.type = 'lowpass'; rlp.frequency.value = 360; rlp.Q.value = 0.4;
  const rhp = ctx.createBiquadFilter(); rhp.type = 'highpass'; rhp.frequency.value = 45;
  drift(rlp.frequency, 0.13, 110);
  const rg = ctx.createGain(); rg.gain.value = 0.06;
  drift(rg.gain, 0.31, 0.016);
  drift(rg.gain, 0.07, 0.012);
  roar.connect(rlp).connect(rhp).connect(rg);
  send(r, rg, 0.9, 0.2, cavern).connect(out);
  // the hiss
  const hiss = loopNoise(false);
  const hhp = ctx.createBiquadFilter(); hhp.type = 'highpass'; hhp.frequency.value = 2600;
  const hlp = ctx.createBiquadFilter(); hlp.type = 'lowpass'; hlp.frequency.value = 6500;
  const hg = ctx.createGain(); hg.gain.value = 0.0022;
  drift(hg.gain, 0.43, 0.0009);
  hiss.connect(hhp).connect(hlp).connect(hg);
  send(r, hg, 0.9, 0.15, cavern).connect(out);
  // the crackles: a click a few thousandths of a second long, each played a
  // little higher or lower, brighter or duller, louder or softer
  const len = Math.floor(ctx.sampleRate * 0.012);
  const click = ctx.createBuffer(1, len, ctx.sampleRate), cd = click.getChannelData(0);
  for (let i = 0; i < len; i++) cd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.12));
  const crack = ctx.createGain(); crack.gain.value = 1;
  send(r, crack, 0.85, 0.3, cavern).connect(out);
  schedule(r, () => {
    const n = Math.random() < 0.7 ? 1 : 2 + Math.floor(Math.random() * 3);
    let t = ctx.currentTime + 0.02;
    for (let k = 0; k < n; k++) {
      const s = ctx.createBufferSource(); s.buffer = click; s.playbackRate.value = rand(0.5, 1.5);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = rand(1100, 4200); bp.Q.value = 0.8;
      const g = ctx.createGain(); g.gain.value = rand(0.025, 0.09);
      const pan = ctx.createStereoPanner(); pan.pan.value = rand(-0.35, 0.35);
      s.connect(bp).connect(g).connect(pan).connect(crack);
      s.start(t);
      t += rand(0.03, 0.16);
    }
  }, 0.25, 1.6);
}

// ----------------------------------------------------------------- gallery
// the wooden room behind a window: nothing but the wind outside, very faint,
// heard through the walls
function buildGallery(r) {
  const wind = loopNoise(false);
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 260; bp.Q.value = 0.9;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600;
  const g = ctx.createGain(); g.gain.value = 0.005;
  drift(g.gain, 0.06, 0.0032);
  drift(bp.frequency, 0.04, 70);
  wind.connect(bp).connect(lp).connect(g).connect(r.bus);
}

// ---------------------------------------------------------------------------
function ensure() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0;
  muffle = ctx.createBiquadFilter();
  muffle.type = 'lowpass'; muffle.Q.value = 0.6;
  muffle.frequency.value = muffled ? 420 : 20000;
  duck = ctx.createGain();
  duck.gain.value = muffled ? 0 : 1;
  master.connect(muffle).connect(duck).connect(ctx.destination);
  hall = ctx.createConvolver();
  hall.buffer = impulse(4.2, 2.6);
  const wet = ctx.createGain(); wet.gain.value = 0.5;
  hall.connect(wet).connect(master);
  hallWet = wet;
  // the cave answers longer and darker than the church
  cavern = ctx.createConvolver();
  cavern.buffer = impulse(7, 2.2, 0.9);
  const wetC = ctx.createGain(); wetC.gain.value = 0.55;
  cavern.connect(wetC).connect(master);
  rooms.chamber = room(buildChamber);
  rooms.sky = room(buildSky);
  rooms.tower = room(buildTower);
  rooms.cave = room(buildCave);
  rooms.deep = room(buildDeep);
  rooms.gallery = room(buildGallery);
  return true;
}

// tau: how slowly the rooms move to their new levels (seconds, time constant)
function mix(tau = 0.7) {
  if (!ctx) return;
  const t = ctx.currentTime;
  for (const [name, r] of Object.entries(rooms)) {
    let target = enabled ? levels[name] : 0;
    if (!enabled && prelude) target = name === 'chamber' && previewRoom ? 1 : 0;
    if (Math.abs(target - r.level) > 0.008 || (target === 0 && r.level !== 0)) {
      r.level = target;
      for (const g of [r.bus, ...r.wets.values()]) {
        g.gain.cancelScheduledValues(t);
        g.gain.setTargetAtTime(target, t, tau);
      }
    }
    const on = target > 0.004;
    if (on && !r.active) { r.active = true; r.tick && setTimeout(r.tick, 200); }
    if (!on && r.active) { r.active = false; clearTimeout(r.timer); r.stop && r.stop(); }
  }
}

export function setEnabled(on) {
  enabled = on;
  if (on) {
    if (!ensure()) return;
    ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(LEVEL, ctx.currentTime, 0.3);
  } else if (ctx) {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
  }
  mix();
}

// how much of each room is heard, 0..1, from where the visitor is
export function setMix(next) {
  const { towerDepth, ...rest } = next;
  Object.assign(levels, rest);
  if (towerDepth !== undefined && rooms.tower) rooms.tower.setDepth(towerDepth);
  mix();
}

// under the index: the rooms go away, growing dull as they fade, until only
// the ticks of the index are heard (they do not pass through here); closed,
// the rooms come back, slowly and evenly
export function setMuffled(on) {
  muffled = on;
  if (!ctx) return;
  const t = ctx.currentTime;
  if (on) {
    muffle.frequency.cancelScheduledValues(t);
    muffle.frequency.setValueAtTime(Math.max(60, muffle.frequency.value), t);
    muffle.frequency.setTargetAtTime(420, t, 0.3);
    duck.gain.cancelScheduledValues(t);
    duck.gain.setValueAtTime(duck.gain.value, t);
    duck.gain.setTargetAtTime(0, t, 0.35);
    return;
  }
  openUp(t, 2.2);
}
// opening up again slowly and evenly: the filter climbs at an even pace in
// pitch (exponentially in hertz), the level comes back over the same time,
// both starting from wherever they are at the time
function openUp(t, D, from) {
  const f = from ?? Math.max(60, muffle.frequency.value), g = duck.gain.value;
  muffle.frequency.cancelScheduledValues(t);
  muffle.frequency.setValueAtTime(f, t);
  muffle.frequency.exponentialRampToValueAtTime(20000, t + D);
  duck.gain.cancelScheduledValues(t);
  duck.gain.setValueAtTime(g, t);
  duck.gain.linearRampToValueAtTime(1, t + D);
}

// resting on "Enter with sound": the first room comes in, dull, as if through
// the wall. Leaving it, the room stops sounding at once, but its echo goes on,
// dull and a little fuller, and dies away in the silence after.
let previewRoom = false, previewOff = 0;
export function setPreview(on) {
  if (!prelude || preview === on) return;
  preview = on;
  if (!ctx) return;
  const t = ctx.currentTime;
  clearTimeout(previewOff);
  master.gain.cancelScheduledValues(t);
  master.gain.setValueAtTime(master.gain.value, t);
  hallWet.gain.cancelScheduledValues(t);
  if (on) {
    muffle.frequency.cancelScheduledValues(t);
    muffle.frequency.setValueAtTime(MUFFLED, t);
    hallWet.gain.setTargetAtTime(0.5, t, 0.2);
    previewRoom = true;
    mix(0.28);
    master.gain.setTargetAtTime(LEVEL * 0.8, t, 0.25);
  } else {
    previewRoom = false;
    mix(0.12);
    hallWet.gain.setTargetAtTime(0.9, t, 0.08);
    // (and once the echo has gone, silence again, the echo at its usual level)
    previewOff = setTimeout(() => {
      if (preview || !prelude) return;
      const t2 = ctx.currentTime;
      master.gain.cancelScheduledValues(t2);
      master.gain.setTargetAtTime(0, t2, 0.35);
      hallWet.gain.setTargetAtTime(0.5, t2 + 1.2, 0.2);
    }, 2600);
  }
}

// the prelude: silence under the question before the page. The browser may
// refuse any sound until the visitor has clicked, tapped or pressed a key; it
// is asked again at each of those (wake), so the preview can be heard
export function startPrelude() {
  if (enabled || !ensure()) return;
  prelude = true;
  ctx.resume().catch(() => {});
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setValueAtTime(0, ctx.currentTime);
  mix(0.02);
}
export function wakePrelude() {
  if (prelude && ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
}
// the answer. With sound: the first room, at its full level, opening from dull
// into the clear (from where the preview left it, or from silence). In
// silence: nothing more is heard.
export function endPrelude(withSound) {
  if (!ctx) { if (withSound) setEnabled(true); return; }
  const heard = preview;
  prelude = false;
  preview = false;
  previewRoom = false;
  clearTimeout(previewOff);
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setValueAtTime(master.gain.value, t);
  hallWet.gain.cancelScheduledValues(t);
  hallWet.gain.setTargetAtTime(0.5, t, 0.3);
  if (withSound) {
    enabled = true;
    ctx.resume().catch(() => {});
    master.gain.setTargetAtTime(LEVEL, t, heard ? 0.4 : 0.6);
    if (!heard) { muffle.frequency.cancelScheduledValues(t); muffle.frequency.setValueAtTime(MUFFLED, t); }
    openUp(t + 0.15, 2.6, MUFFLED);
    mix(heard ? 0.5 : 0.02);
    return;
  }
  master.gain.setTargetAtTime(0, t, 0.2);
  setTimeout(() => { if (!enabled) mix(); }, 1500);
}

// The index: a small, soft tick each time another name comes onto the line,
// like the notch of a wooden dial: a dull knock, low and short, with only a
// muffled click at its start (nothing high or ringing, which tires the ear).
// It is heard as it is, not through the muffle the index lays over the rest.
const TICK = 0.05;   // its peak, about -26 dBFS
let tickBuf = null, tickOut = null, lastTick = -1;
function makeTick() {
  const rate = ctx.sampleRate, len = Math.floor(rate * 0.05);
  const buf = ctx.createBuffer(1, len, rate), d = buf.getChannelData(0);
  const a = 1 - Math.exp(-2 * Math.PI * 1800 / rate);
  let lp = 0, peak = 0;
  for (let i = 0; i < len; i++) {
    const t = i / rate;
    lp += a * ((Math.random() * 2 - 1) - lp);   // (a click with its highs taken off)
    const knock = Math.sin(2 * Math.PI * 480 * t) * Math.exp(-t / 0.011)
      + 0.22 * Math.sin(2 * Math.PI * 1130 * t) * Math.exp(-t / 0.004);
    d[i] = (knock + lp * 1.4 * Math.exp(-t / 0.0012)) * Math.min(1, t / 0.0006);
    peak = Math.max(peak, Math.abs(d[i]));
  }
  for (let i = 0; i < len; i++) d[i] /= peak;
  return buf;
}
export function tick() {
  if (!enabled || !ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  // (a fast turn: no closer than a ratchet allows, and softer)
  if (now - lastTick < 0.035) return;
  const fast = now - lastTick < 0.1;
  lastTick = now;
  if (!tickBuf) {
    tickBuf = makeTick();
    tickOut = ctx.createGain();
    tickOut.gain.value = TICK;
    tickOut.connect(ctx.destination);
  }
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = tickBuf;
  src.playbackRate.value = rand(0.97, 1.03);
  g.gain.value = fast ? 0.65 : 1;
  src.connect(g).connect(tickOut);
  src.start();
}

// Paint thrown at the words: a small, quiet, wet splash. Nothing in it holds a
// pitch (a tone, however short, makes it sound like a creature, not a liquid):
// a short wet slap as the paint lands, bright for an instant and closing at
// once; the crackle of the droplets hitting all round it, each a click of
// noise far shorter than a millisecond, thick at first, then thinning; and a
// fine, fizzing spray that fades out after them. Made anew each time, no two
// alike; k is how big the splash is (about 0.35 to 0.5 of a letter).
const SPLAT = 0.05;   // its peak, about -26 dBFS
function makeSplat(k) {
  const rate = ctx.sampleRate, len = Math.floor(rate * 0.32);
  const buf = ctx.createBuffer(1, len, rate), d = buf.getChannelData(0);
  const pole = (hz) => 1 - Math.exp(-2 * Math.PI * hz / rate);
  const noise = () => Math.random() * 2 - 1;
  // the slap: bright noise closing fast, a little weight under it
  let a1 = 0, a2 = 0, lo = 0, hpIn = 0, hpOut = 0;
  const pLo = pole(380), pHp = 1 - pole(120);
  for (let i = 0; i < len; i++) {
    const t = i / rate, n = noise(), p = pole(700 + 6500 * Math.exp(-t / 0.008));
    a1 += p * (n - a1); a2 += p * (a1 - a2);
    lo += pLo * (n - lo);
    const on = Math.min(1, t / 0.0005);
    const x = on * (a2 * 1.5 * Math.exp(-t / 0.014) + lo * 2.2 * Math.exp(-t / 0.02));
    // (no rumble under it)
    hpOut = pHp * (hpOut + x - hpIn); hpIn = x;
    d[i] = hpOut;
  }
  // the droplets: clicks of bright noise, each a fraction of a millisecond
  const drops = Math.round(60 + 90 * k);
  for (let j = 0; j < drops; j++) {
    const u = Math.random(), at = 0.002 + 0.17 * u * u;
    const i0 = Math.floor(at * rate), n0 = Math.max(4, Math.floor(rand(0.00015, 0.0007) * rate));
    const amp = rand(0.1, 0.5) * Math.exp(-at / 0.05) * (Math.random() < 0.15 ? 1.8 : 1);
    let prev = 0;
    for (let m = 0; m < n0 && i0 + m < len; m++) {
      const n = noise();
      d[i0 + m] += (n - prev) * 0.5 * amp * Math.exp(-m / (n0 * 0.35));
      prev = n;
    }
  }
  // the spray: fine high noise, fizzing (its level flickering), fading
  let fz = 0, flick = 0, prev = 0;
  const pFz = pole(9000), pFl = pole(260);
  for (let i = 0; i < len; i++) {
    const t = i / rate, n = noise(), hi = n - prev;
    prev = n;
    fz += pFz * (hi - fz);
    flick += pFl * (Math.abs(noise()) - flick);
    d[i] += fz * 0.32 * Math.min(1, t / 0.004) * Math.exp(-t / 0.055) * (0.2 + 1.6 * flick);
  }
  let peak = 0;
  for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(d[i]));
  for (let i = 0; i < len; i++) d[i] /= peak;
  return buf;
}
export function splat(k = 0.42) {
  if (!enabled || !ctx || ctx.state !== 'running') return;
  const src = ctx.createBufferSource(), out = ctx.createGain();
  src.buffer = makeSplat(k);
  out.gain.value = SPLAT * clampTo(k / 0.42, 0.85, 1.15);
  src.connect(out).connect(ctx.destination);
  src.onended = () => out.disconnect();
  src.start();
}
const clampTo = (v, a, b) => Math.min(b, Math.max(a, v));

// the browser may hold the sound back until the visitor clicks, taps or presses
// a key (coming back to the page with sound on, before any of those)
export function wake() {
  if (enabled && ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
}

export const isEnabled = () => enabled;
