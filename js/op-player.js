/**
 * ============================================================
 * 《慈幼 SQL 偵探》完整 1 分鐘 TV 動漫片頭動畫 (OP) 演出引擎 v3.7
 * ============================================================
 * - 電腦 16:10 / 16:9：全屏沉浸綠色 SQL 滾動前奏 ＋ 6 張寬銀幕電影原畫 ＋ 3 張高亮柯南切鏡！
 * - 手機直屏（自動啟用；電腦亦可按「📱 直屏」以擬真手機框預覽）：
 *   100% 滿屏直度動漫 PV 運鏡（零縮細黑邊！）—— 每張大圖度身訂造橫向平滑搖鏡，
 *   順滑掃過 Ivan Sir → Miu Wa、黑影 → 燒賣 → USB、以及全屏特寫橫掃全部 6 位嫌疑人！
 * - 逐句鎖死 audioEl.currentTime 毫秒驅動卡拉 OK 掃金字幕！
 */

window.GameOP = (function () {
  const DEFAULT_DURATION = 61.2;
  let totalDuration = DEFAULT_DURATION;
  let audioEl = null;
  let rafId = null;
  let startTs = 0;
  let playing = false;
  let paused = false;
  let pausedElapsed = 0;
  let usingFallbackBgm = false;
  let bgmWasEnabled = false;
  let prevBgmTrack = "jazz";
  let lastShotIdx = -1;
  let lastBgSrc = "";
  let controlsBound = false;
  let layoutOverride = null; // null = auto; "portrait" | "landscape"

  // 14-shot frame-accurate storyboard with BOTH PC widescreen cam AND bespoke Mobile Vertical Pan choreography (`pCam`)!
  const SHOTS = [
    {
      // 00:00.0 – 00:07.5: Full-screen Matrix GREEN SQL terminal code on BOTH PC and Mobile!
      t0: 0.0, t1: 7.5,
      bg: "assets/scenes/scene_414.jpg",
      cam: "intro-dark",
      pCam: "intro-dark",
      isInstrumental: true,
      introSlate: {
        badge: "SALESIAN ENGLISH SCHOOL • F.3 ICT",
        title: "414 創科角解封中",
      },
      kicker: "🎸 ELECTRIC GUITAR INTRO",
      lyric: "",
      sub: "慈幼英文學校 • 中三 ICT 原創數據庫推理企劃",
      codeRain: true,
      matrixGreen: true,
    },
    {
      // 00:07.5 – 00:14.1: Full Band Rock Drop — PC widescreen glide / Mobile full-height pan Ivan Sir -> Miu Wa!
      t0: 7.5, t1: 14.1,
      bg: "assets/op/op_01_overpass.jpg",
      cam: "hero-slash",
      pCam: "p-pan-overpass",
      fullFrame: true,
      flash: true,
      isInstrumental: true,
      bottomTitle: "慈幼 SQL 偵探",
      kicker: "OPENING THEME • FULL TV SIZE",
      lyric: "",
      sub: "Starring：Ivan Sir (Slim 版) × 貓偵探 Miu Wa",
      codeRain: false,
    },
    {
      // 00:14.1 – 00:20.0: Vocals start smoothly on the SAME continuing camera glide (ZERO jump!)
      t0: 14.1, t1: 20.0,
      bg: "assets/op/op_01_overpass.jpg",
      cam: "hero-slash",
      pCam: "p-pan-overpass",
      fullFrame: true,
      keepBgMotion: true,
      kicker: "SCENE 01 • SALESIAN OVERPASS",
      lyric: "放學鐘聲響起　天橋下暗湧浮現",
      lyricStart: 14.1,
      lyricEnd: 18.6,
      sub: "黃昏嘅慈幼天橋下，邊個喺度偷偷出入？",
      codeRain: false,
    },
    {
      // 00:20.0 – 00:26.0: 414 Holographic SQL Star Map (Mobile pans Ivan Sir -> glowing SQL -> Miu Wa!)
      t0: 20.0, t1: 26.0,
      bg: "assets/op/op_02_414_holo.jpg",
      cam: "zoom-in",
      pCam: "p-pan-414",
      fullFrame: true,
      flash: true,
      kicker: "SCENE 02 • 414 INNOVATION CORNER",
      lyric: "414 創科角　數據庫藏住秘密嘅昨天",
      lyricStart: 20.0,
      lyricEnd: 25.5,
      sub: "全息 SQL 數據星圖・登入紀錄・隱藏破綻",
      codeRain: true,
    },
    {
      // 00:26.0 – 00:30.2: Evidence & Conan Shadow (Mobile pans Shadow -> Siu Mai -> UV Note -> Gold USB!)
      t0: 26.0, t1: 30.2,
      bg: "assets/op/op_03_evidence_shadow.jpg",
      cam: "zoom-out",
      pCam: "p-pan-evidence",
      fullFrame: true,
      flash: true,
      kicker: "EVIDENCE FILE • 現場關鍵證物與黑影",
      lyric: "燒賣唔見晒　字條撕開兩邊",
      lyricStart: 26.1,
      lyricEnd: 30.1,
      sub: "慈幼食物部燒賣杯 × 紫光裂紙 × 金色 USB × 神秘黑影",
      codeRain: false,
    },
    {
      // 00:30.2 – 00:37.1: Six Suspects Slash (Mobile sweeps full-height close-up across ALL 6 students left -> right!)
      t0: 30.2, t1: 37.1,
      bg: "assets/op/op_04_suspects_slash.jpg",
      cam: "pan-left",
      pCam: "p-pan-suspects",
      fullFrame: true,
      flash: true,
      speedlines: true,
      kicker: "SUSPECTS • 六大嫌疑人集結",
      lyric: "邊個喺背後偷改分數　唔好諗住瞞天過海——",
      lyricStart: 30.2,
      lyricEnd: 36.8,
      sub: "阿 Sa・阿軒・阿朗・阿樂・阿傑・阿謙　誰在說謊？",
      codeRain: false,
    },
    {
      // 00:37.1 – 00:40.6: CHORUS SELECT! (Mobile sweeps Ivan Sir -> flying Miu Wa!)
      t0: 37.1, t1: 40.6,
      bg: "assets/op/op_05_chorus_rush.jpg",
      cam: "chorus-impact",
      pCam: "p-pan-chorus",
      fullFrame: true,
      flash: true,
      speedlines: true,
      kicker: "CHORUS • LESSON 1–2",
      bigKeyword: "SELECT",
      lyric: "SELECT！搵出真相　絕對唔會逃避",
      lyricStart: 37.1,
      lyricEnd: 40.4,
      sub: "SELECT • DISTINCT • FROM — 數據風暴全面啟動！",
      codeRain: true,
    },
    {
      // 00:40.6 – 00:43.8: CHORUS WHERE!
      t0: 40.6, t1: 43.8,
      bg: "assets/op/op_02_414_holo.jpg",
      cam: "chorus-impact",
      pCam: "p-pan-414",
      fullFrame: true,
      flash: true,
      speedlines: true,
      kicker: "CHORUS • LESSON 3",
      bigKeyword: "WHERE",
      lyric: "WHERE！鎖定每條線索　捉住所有痕跡",
      lyricStart: 40.6,
      lyricEnd: 43.6,
      sub: "WHERE • LIKE • BETWEEN • IN — 精準鎖定破綻！",
      codeRain: true,
    },
    {
      // 00:43.8 – 00:46.8: CHORUS GROUP BY / ORDER BY (Mobile reverse high-speed sweep across 6 suspects!)
      t0: 43.8, t1: 46.8,
      bg: "assets/op/op_04_suspects_slash.jpg",
      cam: "zoom-in",
      pCam: "p-pan-suspects-fast",
      fullFrame: true,
      flash: true,
      speedlines: true,
      kicker: "CHORUS • LESSON 4–5",
      bigKeyword: "GROUP BY • ORDER BY",
      lyric: "GROUP BY 拆穿大話　ORDER BY 排清秘密",
      lyricStart: 43.8,
      lyricEnd: 46.6,
      sub: "SUM • COUNT • AVG • MAX • MIN • HAVING — 數據無所遁形！",
      codeRain: true,
    },
    {
      // 00:46.8 – 00:50.1: Ivan Sir & Miu Wa duo rush!
      t0: 46.8, t1: 50.1,
      bg: "assets/op/op_05_chorus_rush.jpg",
      cam: "chorus-impact",
      pCam: "p-pan-chorus",
      fullFrame: true,
      flash: true,
      speedlines: true,
      kicker: "PARTNERS IN JUSTICE",
      lyric: "跟住 Ivan Sir 同 Miu Wa 拍檔出擊",
      lyricStart: 46.8,
      lyricEnd: 49.9,
      sub: "ICT 總探長 × 摺耳貓神探　最強破案拍檔！",
      codeRain: true,
    },
    {
      // 00:50.1 – 00:53.4: All-Cast Poster Climax (Mobile sweeps across all 8 cast members!)
      t0: 50.1, t1: 53.4,
      bg: "assets/op/op_06_allcast_poster.jpg",
      cam: "zoom-out",
      pCam: "p-pan-allcast",
      fullFrame: true,
      flash: true,
      kicker: "SALESIAN SQL DETECTIVES",
      lyric: "慈幼神探齊集——",
      lyricStart: 50.1,
      lyricEnd: 53.2,
      sub: "慈幼英文學校 • 全員集結，準備好捉拿真兇未？",
      codeRain: false,
    },
    {
      // 00:53.4 – 00:55.0: Conan Cut-In 1: Miu Wa (100% BRIGHT on BOTH PC & Mobile!)
      t0: 53.4, t1: 55.0,
      bg: "assets/scenes/scene_canteen.jpg",
      cam: "conan-flash",
      pCam: "conan-flash",
      flash: true,
      speedlines: true,
      kicker: "貓偵探 MIU WA",
      lyric: "真相只有一個！！",
      lyricStart: 53.4,
      lyricEnd: 54.9,
      sub: "ONE TRUTH PREVAILS",
      cutinId: "miuwa",
      codeRain: false,
    },
    {
      // 00:55.0 – 00:58.6: Conan Cut-In 2: Ivan Sir (100% BRIGHT on BOTH PC & Mobile!)
      t0: 55.0, t1: 58.6,
      bg: "assets/scenes/scene_414.jpg",
      cam: "conan-flash",
      pCam: "conan-flash",
      flash: true,
      speedlines: true,
      kicker: "IVAN SIR (SLIM 版)",
      lyric: "兇手就係你！！",
      lyricStart: 55.0,
      lyricEnd: 57.9,
      sub: "DECISIVE SQL EVIDENCE LOCKED",
      cutinId: "ivan",
      codeRain: false,
    },
    {
      // 00:58.6 – End: Conan Cut-In 3: Duo + Finale Logo (100% BRIGHT on BOTH PC & Mobile!)
      t0: 58.6, t1: 99.0,
      bg: "assets/op/op_06_allcast_poster.jpg",
      cam: "finale",
      pCam: "p-pan-finale",
      fullFrame: true,
      flash: true,
      kicker: "慈幼 SQL 偵探 • F.3 數據庫破案實戰",
      lyric: "仲捉你唔到！！",
      lyricStart: 58.6,
      lyricEnd: 60.2,
      sub: "READY TO INVESTIGATE • 即刻展開查案！",
      cutinId: "duo",
      logoFinale: true,
      codeRain: false,
    },
  ];

  function isNaturalPortrait() {
    return window.innerHeight > window.innerWidth * 1.05;
  }

  function isPortraitMode() {
    if (layoutOverride === "portrait") return true;
    if (layoutOverride === "landscape") return false;
    return isNaturalPortrait();
  }

  function applyLayoutMode() {
    const overlay = document.getElementById("opOverlay");
    const btnMode = document.getElementById("btnOpLayoutMode");
    const portrait = isPortraitMode();
    const phoneSim = portrait && !isNaturalPortrait();
    if (overlay) {
      overlay.classList.toggle("is-portrait", portrait);
      overlay.classList.toggle("is-phone-sim", phoneSim);
    }
    if (btnMode) btnMode.textContent = portrait ? "🖥️ 寬屏" : "📱 直屏";
    updatePlayPauseBtn();
    if (playing && lastShotIdx >= 0 && SHOTS[lastShotIdx]) {
      lastBgSrc = "";
      renderShot(SHOTS[lastShotIdx], pausedElapsed);
    }
  }

  function preloadOPArt() {
    const urls = [...new Set(SHOTS.map((s) => s.bg))];
    ((window.GAME_CONFIG && window.GAME_CONFIG.accuseCutins) || []).forEach((c) => {
      if (c.artPath) urls.push(c.artPath);
    });
    urls.forEach((u) => {
      const img = new Image();
      img.src = u;
    });
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }

  function triggerAnim(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function updatePlayPauseBtn() {
    const btn = document.getElementById("btnOpPlayPause");
    const hint = document.getElementById("opAudioHint");
    const portrait = isPortraitMode();
    if (btn) btn.textContent = paused ? "▶ 繼續" : "⏸ 暫停";
    if (hint && playing) {
      if (paused) {
        hint.textContent = portrait ? "⏸ 已暫停" : "⏸ 已暫停播放（點擊「▶ 繼續」或按空白鍵恢復）";
      } else if (!usingFallbackBgm) {
        hint.textContent = portrait ? "🎤 廣東話 OP（全屏直度運鏡版）" : "🎤 熱血播放中：慈幼 SQL 偵探廣東話 OP (OP_V1.mp3)";
      } else {
        hint.textContent = portrait ? "🎹 OP 預覽" : "🎹 預覽模式（改播內置熱血配樂）";
      }
    }
  }

  function updateKaraokeProgress(shot, elapsed) {
    if (!shot || shot.isInstrumental || !shot.lyric) return;
    const span = document.getElementById("opLyricSpan");
    if (!span) return;
    const s0 = shot.lyricStart != null ? shot.lyricStart : shot.t0;
    const s1 = shot.lyricEnd != null ? shot.lyricEnd : shot.t1;
    const dur = Math.max(0.4, s1 - s0);
    const progress = Math.max(0, Math.min(1, (elapsed - s0) / dur));
    span.style.backgroundPosition = `${(100 - progress * 100).toFixed(2)}% 0`;
  }

  function renderShot(shot, elapsed) {
    const bgEl = document.getElementById("opBgImg");
    const stageEl = document.getElementById("opOverlay");
    const speedEl = document.getElementById("opSpeedlines");
    const flashEl = document.getElementById("opFlashLayer");
    const kickerEl = document.getElementById("opKicker");
    const lyricEl = document.getElementById("opLyric");
    const subEl = document.getElementById("opSub");
    const charsWrap = document.getElementById("opCharsWrap");
    const rainEl = document.getElementById("opCodeRain");
    const finaleEl = document.getElementById("opLogoBanner");
    const portrait = isPortraitMode();

    if (shot.flash && flashEl && !paused) {
      triggerAnim(flashEl, "flash-go");
    }

    const sameBgSeamless = shot.keepBgMotion && lastBgSrc === shot.bg;
    if (!sameBgSeamless) {
      bgEl.className = "op-bg";
      bgEl.src = shot.bg;
      void bgEl.offsetWidth;
      const activeCam = portrait && shot.pCam ? shot.pCam : `cam-${shot.cam}`;
      const camClass = activeCam.startsWith("p-") ? activeCam : `cam-${shot.cam}`;
      bgEl.className = `op-bg ${camClass}${shot.fullFrame ? " full-art" : ""}`;
      lastBgSrc = shot.bg;
    }

    stageEl.classList.toggle("is-conan-flash", shot.cam === "conan-flash");
    stageEl.classList.toggle("is-chorus", shot.cam === "chorus-impact");
    if (speedEl) speedEl.classList.toggle("active", Boolean(shot.speedlines));

    kickerEl.textContent = shot.kicker;
    subEl.textContent = shot.sub;

    lyricEl.className = "op-lyric";
    if (shot.bottomTitle) {
      lyricEl.style.display = "block";
      lyricEl.textContent = shot.bottomTitle;
      triggerAnim(lyricEl, "title-reveal");
    } else if (shot.lyric && !shot.isInstrumental) {
      lyricEl.style.display = "block";
      lyricEl.classList.add("has-karaoke");
      lyricEl.innerHTML = `<span class="op-lyric-span" id="opLyricSpan">${shot.lyric}</span>`;
      updateKaraokeProgress(shot, elapsed);
    } else {
      lyricEl.textContent = "";
      lyricEl.style.display = "none";
    }

    // Full-screen immersive Matrix Green SQL code on BOTH PC and Mobile during intro!
    rainEl.classList.toggle("matrix-green", Boolean(shot.matrixGreen));
    rainEl.style.opacity = shot.codeRain ? (shot.matrixGreen ? "0.86" : shot.fullFrame ? "0.24" : "0.42") : "0";

    finaleEl.style.display = shot.logoFinale ? "block" : "none";
    finaleEl.className = shot.logoFinale ? "op-logo-banner finale" : "op-logo-banner";

    let html = "";
    if (shot.introSlate) {
      html += `
        <div class="op-intro-slate">
          <div class="op-intro-slate-badge">${shot.introSlate.badge}</div>
          <h3>${shot.introSlate.title}</h3>
        </div>`;
    }
    if (shot.bigKeyword) {
      html += `<div class="op-sql-burst">${shot.bigKeyword}</div>`;
    }
    if (shot.cutinId) {
      const cObj = ((window.GAME_CONFIG && window.GAME_CONFIG.accuseCutins) || []).find((x) => x.id === shot.cutinId);
      const src = (cObj && (cObj.artPath || cObj.image)) || "assets/characters/char_ivansir.jpg";
      html += `<div class="op-cutin-hero"><img src="${src}" alt="動漫切鏡" /></div>`;
    }

    charsWrap.innerHTML = html;
  }

  function syncFrameToTime(elapsed) {
    const pct = Math.min(100, (elapsed / totalDuration) * 100);
    document.getElementById("opProgressFill").style.width = `${pct.toFixed(1)}%`;
    document.getElementById("opTimeLabel").textContent = `${formatTime(Math.min(totalDuration, elapsed))} / ${formatTime(totalDuration)}`;

    const idx = SHOTS.findIndex((s) => elapsed >= s.t0 && elapsed < s.t1);
    if (idx !== -1) {
      if (idx !== lastShotIdx) {
        lastShotIdx = idx;
        renderShot(SHOTS[idx], elapsed);
      } else {
        updateKaraokeProgress(SHOTS[idx], elapsed);
      }
    }
  }

  function togglePause() {
    if (!playing) return;
    const overlay = document.getElementById("opOverlay");
    if (!paused) {
      paused = true;
      pausedElapsed =
        !usingFallbackBgm && audioEl
          ? audioEl.currentTime
          : (performance.now() - startTs) / 1000;
      if (audioEl && !audioEl.paused) audioEl.pause();
      if (usingFallbackBgm && window.GameBGM) window.GameBGM.stop();
      if (overlay) overlay.classList.add("is-paused");
    } else {
      paused = false;
      if (overlay) overlay.classList.remove("is-paused");
      startTs = performance.now() - pausedElapsed * 1000;
      if (!usingFallbackBgm && audioEl) {
        audioEl.currentTime = pausedElapsed;
        audioEl.play().catch(() => {});
      } else if (usingFallbackBgm && window.GameBGM) {
        window.GameBGM.play("confront", true);
      }
    }
    updatePlayPauseBtn();
  }

  function bindControls() {
    if (controlsBound) return;
    controlsBound = true;

    const btnPP = document.getElementById("btnOpPlayPause");
    if (btnPP) {
      btnPP.addEventListener("click", (e) => {
        e.stopPropagation();
        togglePause();
      });
    }

    const btnMode = document.getElementById("btnOpLayoutMode");
    if (btnMode) {
      btnMode.addEventListener("click", (e) => {
        e.stopPropagation();
        layoutOverride = isPortraitMode() ? "landscape" : "portrait";
        applyLayoutMode();
      });
    }

    const track = document.querySelector(".op-progress-track");
    if (track) {
      track.title = "點擊跳播任意片頭位置（暫停時亦可逐格預覽）";
      track.addEventListener("click", (e) => {
        if (!playing) return;
        const rect = track.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(0.99, (e.clientX - rect.left) / rect.width));
        const targetSec = ratio * totalDuration;
        pausedElapsed = targetSec;
        if (audioEl && !usingFallbackBgm) {
          audioEl.currentTime = targetSec;
        } else {
          startTs = performance.now() - targetSec * 1000;
        }
        lastShotIdx = -1;
        lastBgSrc = "";
        syncFrameToTime(targetSec);
      });
    }

    window.addEventListener("resize", () => {
      if (playing && layoutOverride === null) applyLayoutMode();
    });

    document.addEventListener("keydown", (e) => {
      if (!playing) return;
      if (e.code === "Space") {
        e.preventDefault();
        togglePause();
      }
    });
  }

  function play(onFinished) {
    const overlay = document.getElementById("opOverlay");
    if (!overlay) return;
    stop(false);
    bindControls();
    preloadOPArt();

    if (window.GameBGM) {
      bgmWasEnabled = window.GameBGM.isEnabled();
      prevBgmTrack = window.GameBGM.getCurrentTrack() || "jazz";
      if (bgmWasEnabled) window.GameBGM.stop();
    }

    playing = true;
    paused = false;
    pausedElapsed = 0;
    lastShotIdx = -1;
    lastBgSrc = "";
    layoutOverride = null;
    totalDuration = DEFAULT_DURATION;
    overlay.classList.add("show");
    overlay.classList.remove("is-paused");
    applyLayoutMode();

    document.getElementById("opProgressFill").style.width = "0%";
    document.getElementById("opTimeLabel").textContent = `00:00 / ${formatTime(totalDuration)}`;
    document.getElementById("opAudioHint").textContent = "🎵 載入廣東話熱血 OP 主題曲...";

    lastShotIdx = 0;
    renderShot(SHOTS[0], 0);

    audioEl = new Audio("assets/audio/OP_V1.mp3?v=3.7");
    audioEl.volume = 0.9;
    let audioStarted = false;

    audioEl.addEventListener("loadedmetadata", () => {
      if (audioEl && isFinite(audioEl.duration) && audioEl.duration > 10) {
        totalDuration = audioEl.duration;
        document.getElementById("opTimeLabel").textContent = `${formatTime(pausedElapsed)} / ${formatTime(totalDuration)}`;
      }
    });

    const finishOP = () => {
      if (!playing) return;
      stop(true);
      if (onFinished) onFinished();
    };

    const startVisualClock = (useAudioClock) => {
      startTs = performance.now();
      const loop = () => {
        if (!playing) return;
        if (!paused) {
          const elapsed =
            useAudioClock && audioEl && !audioEl.paused
              ? audioEl.currentTime
              : (performance.now() - startTs) / 1000;
          pausedElapsed = elapsed;
          syncFrameToTime(elapsed);

          if (!useAudioClock && elapsed >= totalDuration) {
            finishOP();
            return;
          }
        }
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    };

    audioEl.addEventListener("playing", () => {
      if (audioStarted) return;
      audioStarted = true;
      usingFallbackBgm = false;
      updatePlayPauseBtn();
      startVisualClock(true);
    });

    audioEl.addEventListener("ended", () => {
      finishOP();
    });

    const fallbackToSynth = () => {
      if (audioStarted || !playing) return;
      audioStarted = true;
      usingFallbackBgm = true;
      updatePlayPauseBtn();
      if (window.GameBGM) window.GameBGM.play("confront", true);
      startVisualClock(false);
    };

    audioEl.addEventListener("error", fallbackToSynth);
    audioEl.play().catch(fallbackToSynth);
  }

  function stop(restoreBgm = true) {
    playing = false;
    paused = false;
    lastBgSrc = "";
    cancelAnimationFrame(rafId);
    if (audioEl) {
      audioEl.pause();
      audioEl.src = "";
      audioEl = null;
    }
    if (window.GameBGM) {
      if (usingFallbackBgm) {
        if (restoreBgm && bgmWasEnabled) window.GameBGM.play(prevBgmTrack, true);
        else window.GameBGM.stop();
      } else if (restoreBgm && bgmWasEnabled) {
        window.GameBGM.play(prevBgmTrack, true);
      }
    }
    usingFallbackBgm = false;
    const overlay = document.getElementById("opOverlay");
    if (overlay) overlay.classList.remove("show", "is-conan-flash", "is-chorus", "is-paused", "is-portrait", "is-phone-sim");
    const speedEl = document.getElementById("opSpeedlines");
    if (speedEl) speedEl.classList.remove("active");
  }

  return { play, stop, togglePause };
})();
