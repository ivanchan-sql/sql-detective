/**
 * ============================================================
 * 《慈幼 SQL 偵探》輕量偵探音效引擎 (Web Audio API 零檔案合成)
 * ============================================================
 */

window.GameSFX = (function () {
  let ctx = null;
  let enabled = true;

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type = "sine", vol = 0.08, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur);
  }

  return {
    isEnabled: () => enabled,
    setEnabled: (v) => {
      enabled = !!v;
    },
    blip(speaker) {
      const base = speaker === "miuwa" ? 720 : 420;
      tone(base + Math.random() * 60, 0.035, "triangle", 0.04);
    },
    click() {
      tone(540, 0.045, "sine", 0.05);
    },
    evidence() {
      tone(523, 0.12, "triangle", 0.09, 0);
      tone(659, 0.12, "triangle", 0.09, 0.09);
      tone(784, 0.22, "triangle", 0.1, 0.18);
    },
    queryOk() {
      tone(587, 0.08, "sine", 0.07, 0);
      tone(880, 0.14, "sine", 0.07, 0.07);
    },
    error() {
      tone(210, 0.14, "sawtooth", 0.06, 0);
      tone(165, 0.18, "sawtooth", 0.06, 0.11);
    },
    accuseImpact() {
      // Heroic Conan-style electric truth chord!
      tone(330, 0.11, "sawtooth", 0.09, 0);
      tone(440, 0.12, "triangle", 0.11, 0.06);
      tone(659, 0.25, "triangle", 0.12, 0.12);
      tone(880, 0.3, "sine", 0.09, 0.18);
    },
    wrongGuess() {
      // Comic descending "wah-wah" alibi buzzer (distinct from victory!)
      tone(310, 0.16, "sawtooth", 0.07, 0);
      tone(260, 0.18, "sawtooth", 0.07, 0.14);
      tone(195, 0.28, "sawtooth", 0.08, 0.28);
    },
    victory() {
      [523, 659, 784, 1046].forEach((f, i) => {
        tone(f, i === 3 ? 0.35 : 0.13, "triangle", 0.1, i * 0.1);
      });
    },
  };
})();
