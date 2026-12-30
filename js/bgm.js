/**
 * ============================================================
 * 《慈幼 SQL 偵探》3 首專屬偵探背景音樂合成引擎 (Web Audio API)
 * ============================================================
 * 100% 離線零外部 MP3 負擔，溫暖柔和樂器音色（電鋼琴 + 爵士低音 + 輕爵士鼓）
 * - Track 1 (jazz)        : 🎷 深夜偵探事務所（輕鬆爵士，標題／手冊）
 * - Track 2 (investigate) : 🔍 414 推理解謎節奏（冷靜思考，查案寫 SQL）
 * - Track 3 (confront)    : ⚡ 嫌疑人對質高潮（緊張追擊，指證真兇）
 */

window.GameBGM = (function () {
  let ctx = null;
  let masterGain = null;
  let timerId = null;
  let currentTrack = null;
  let stepIdx = 0;
  let enabled = false; // Browser autoplay policy: starts when user enables or clicks audition!
  let volume = 0.28;

  const TRACKS = {
    jazz: {
      id: "jazz",
      name: "🎷 深夜偵探爵士",
      desc: "標題畫面／偵探手冊 — 輕鬆深夜 Lo-Fi 爵士電鋼琴",
      bpm: 84,
      chords: [
        [293.66, 349.23, 440.0, 523.25, 659.25], // Dm9
        [196.0, 293.66, 349.23, 493.88, 659.25], // G13
        [261.63, 329.63, 392.0, 493.88, 587.33], // Cmaj9
        [220.0, 277.18, 392.0, 493.88, 523.25],  // A7alt
      ],
      bass: [146.83, 164.81, 174.61, 185.0, 196.0, 174.61, 164.81, 146.83, 130.81, 146.83, 164.81, 196.0, 110.0, 130.81, 138.59, 146.83],
      melody: [659.25, 0, 587.33, 523.25, 0, 493.88, 587.33, 0, 523.25, 0, 493.88, 440.0, 0, 523.25, 587.33, 0],
    },
    investigate: {
      id: "investigate",
      name: "🔍 414 推理解謎節奏",
      desc: "現場查案／寫 SQL — 似偵探動畫嘅冷靜思考律動",
      bpm: 108,
      chords: [
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [146.83, 220.0, 261.63, 349.23], // Dm7
        [164.81, 246.94, 293.66, 392.0], // Em7
      ],
      bass: [110.0, 0, 110.0, 130.81, 87.31, 0, 87.31, 110.0, 73.42, 0, 73.42, 87.31, 82.41, 0, 98.0, 103.83],
      melody: [440.0, 523.25, 659.25, 523.25, 440.0, 523.25, 587.33, 523.25, 349.23, 440.0, 587.33, 440.0, 329.63, 493.88, 587.33, 659.25],
    },
    confront: {
      id: "confront",
      name: "⚡ 嫌疑人對質！緊張高潮",
      desc: "指證真兇／極速限時 — 緊湊熱血追擊鼓點",
      bpm: 132,
      chords: [
        [220.0, 261.63, 329.63], // Am
        [196.0, 246.94, 293.66], // G
        [174.61, 220.0, 261.63], // F
        [164.81, 207.65, 246.94], // E
      ],
      bass: [110.0, 110.0, 130.81, 110.0, 98.0, 98.0, 110.0, 98.0, 87.31, 87.31, 110.0, 87.31, 82.41, 98.0, 103.83, 123.47],
      melody: [659.25, 659.25, 783.99, 659.25, 587.33, 0, 659.25, 587.33, 523.25, 587.33, 659.25, 523.25, 493.88, 659.25, 783.99, 880.0],
    },
  };

  function ensureAudio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = volume;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return true;
  }

  function playRhodes(freq, dur, vol, time) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, time);
    filt.type = "lowpass";
    filt.frequency.setValueAtTime(1400, time);
    filt.frequency.exponentialRampToValueAtTime(520, time + dur);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(filt);
    filt.connect(g);
    g.connect(masterGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  function playBass(freq, dur, vol, time, punchy) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    osc.type = punchy ? "sawtooth" : "sine";
    osc.frequency.setValueAtTime(freq, time);
    filt.type = "lowpass";
    filt.frequency.setValueAtTime(punchy ? 420 : 300, time);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(filt);
    filt.connect(g);
    g.connect(masterGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  function playHat(vol, time, open) {
    const bufSize = Math.floor(ctx.sampleRate * (open ? 0.1 : 0.04));
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 6500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + (open ? 0.09 : 0.035));
    src.connect(hp);
    hp.connect(g);
    g.connect(masterGain);
    src.start(time);
  }

  function playKick(vol, time) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.frequency.setValueAtTime(125, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(time);
    osc.stop(time + 0.15);
  }

  function tick() {
    if (!enabled || !currentTrack || !ctx) return;
    const tr = TRACKS[currentTrack];
    if (!tr) return;
    const stepDur = 60 / tr.bpm / 2; // 8th-note steps
    const now = ctx.currentTime + 0.02;
    const s = stepIdx % 16;

    // Chord on beat 0, 4, 8, 12
    if (s % 4 === 0) {
      const chord = tr.chords[Math.floor(s / 4) % tr.chords.length];
      chord.forEach((f) => playRhodes(f, stepDur * 3.6, tr.id === "confront" ? 0.075 : 0.06, now));
    }

    // Bassline
    const bFreq = tr.bass[s];
    if (bFreq > 0) {
      playBass(bFreq, stepDur * 0.9, tr.id === "confront" ? 0.24 : 0.2, now, tr.id === "confront");
    }

    // Melody pluck
    const mFreq = tr.melody[s];
    if (mFreq > 0) {
      playRhodes(mFreq, stepDur * (tr.id === "jazz" ? 1.8 : 0.85), tr.id === "jazz" ? 0.085 : 0.075, now);
    }

    // Percussion groove
    if (tr.id === "jazz") {
      if (s % 2 === 0) playHat(0.032, now, s % 4 === 2);
      if (s % 8 === 0) playKick(0.14, now);
    } else if (tr.id === "investigate") {
      playHat(s % 2 === 0 ? 0.04 : 0.02, now, false);
      if (s === 0 || s === 6 || s === 8) playKick(0.18, now);
    } else {
      // Confrontation pursuit beat!
      playHat(0.05, now, s % 4 === 2);
      if (s % 4 === 0 || s === 10 || s === 14) playKick(0.28, now);
    }

    stepIdx++;
  }

  function startLoop(trackId) {
    if (!TRACKS[trackId]) return;
    if (!ensureAudio()) return;
    if (currentTrack === trackId && timerId) return;
    stopLoop();
    currentTrack = trackId;
    stepIdx = 0;
    const stepMs = (60 / TRACKS[trackId].bpm / 2) * 1000;
    tick();
    timerId = setInterval(tick, stepMs);
  }

  function stopLoop() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  return {
    TRACKS,
    isEnabled: () => enabled,
    getCurrentTrack: () => currentTrack,
    getVolume: () => volume,
    setVolume(v) {
      volume = Math.max(0, Math.min(0.8, Number(v)));
      if (masterGain && ctx) masterGain.gain.setValueAtTime(volume, ctx.currentTime);
    },
    play(trackId, forceEnable = false) {
      if (forceEnable) enabled = true;
      currentTrack = trackId;
      if (enabled) startLoop(trackId);
    },
    toggle(defaultTrack = "jazz") {
      enabled = !enabled;
      if (enabled) startLoop(currentTrack || defaultTrack);
      else stopLoop();
      return enabled;
    },
    stop() {
      enabled = false;
      stopLoop();
    },
  };
})();
