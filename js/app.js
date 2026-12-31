/**
 * ============================================================
 * 《慈幼 SQL 偵探》v2 主遊戲控制器 (AVG 偵探體驗 + Guided SQL Builder)
 * ============================================================
 */

(function () {
  const cfg = window.GAME_CONFIG;
  let state = window.GameStorage.load();

  // Active Case Session
  let currentCase = null;
  let vnIndex = 0;
  let typeTimer = null;
  let isTyping = false;
  let queryCount = 0;
  let usedHint = false;
  let hintStep = 0;
  let usedHandTyped = false;
  let usedCustomSeed = false;
  let selectedSuspectId = null;
  let lastExecutedSql = "";
  let sessionFeatures = new Set();
  let selectedRandomLevel = 1;
  let pendingRouteAfterOnboarding = null;

  // Guided SQL Builder State (Starts BLANK so students actively pick SELECT -> Fields -> FROM -> Table!)
  let builderState = {
    hasSelect: false,
    selectAll: false,
    selectedCols: [],
    distinct: false,
    hasFrom: false,
    selectedTable: "",
    whereConds: [], // { logic: "AND"|"OR", col, op, val, val2 }
    useGroup: false,
    groupCol: "",
    aggFn: "SUM",
    aggCol: "",
    useHaving: false,
    havingOp: ">",
    havingVal: "",
    useOrder: false,
    orderCol: "",
    orderDir: "DESC",
  };

  // AAA Session State: HP, Hotspots, Time Attack, Pending Victory
  let detectiveHp = 5;
  let foundHotspots = new Set();
  let hotspotsBonusClaimed = false;
  let timeAttackActive = false;
  let timeAttackRemaining = 180;
  let timeAttackTimer = null;
  let timeAttackCombo = 0;
  let pendingBreakdownData = null;
  let storyTourMode = false; // Hidden VIP Guest/Family Story Tour Mode (?mode=story) — students never see it!
  let usedAutoTour = false;
  let endingCgTimers = [];

  // ===== Initialization =====
  function init() {
    checkUrlSaveImport();
    applyTheme(state.theme || "dark");
    window.GameSFX.setEnabled(state.sfx !== false);
    updateSfxButton();
    updateBgmHudButton();
    bindGlobalEvents();
    if (window.GameFX3D) window.GameFX3D.initAll();
    renderHudAndTitle();
    renderStoryList();
    renderCampusMap();
    renderRandomBoard();
  }

  function checkUrlSaveImport() {
    if (window.location.hash && window.location.hash.startsWith("#save=")) {
      const code = decodeURIComponent(window.location.hash.slice(6));
      try {
        state = window.GameStorage.decodeSaveCode(code);
        history.replaceState(null, "", window.location.pathname + window.location.search);
        alert(`🎉 已還原「${state.profile.name} (${state.profile.className})」嘅偵探進度！`);
      } catch (e) {
        console.warn("Invalid URL save:", e);
      }
    }
  }

  // ===== Theme & Audio =====
  function applyTheme(theme) {
    state.theme = theme;
    document.body.classList.toggle("theme-paper", theme === "paper");
    document.getElementById("hudThemeBtn").textContent = theme === "paper" ? "☀️ 暖紙" : "🌙 深色";
    window.GameStorage.save(state);
  }

  function updateSfxButton() {
    const on = window.GameSFX.isEnabled();
    document.getElementById("hudSfxBtn").textContent = on ? "🔊" : "🔇";
  }

  function updateBgmHudButton() {
    if (!window.GameBGM) return;
    const on = window.GameBGM.isEnabled();
    const tr = window.GameBGM.getCurrentTrack();
    document.getElementById("hudBgmBtn").textContent = on ? `🎵 ${tr === "confront" ? "對質" : tr === "investigate" ? "推理" : "爵士"}` : "🎵 BGM";
  }

  function syncBgmForView(viewName) {
    if (!window.GameBGM || !window.GameBGM.isEnabled()) return;
    if (viewName === "title" || viewName === "handbook" || viewName === "story" || viewName === "random") {
      window.GameBGM.play("jazz");
    } else if (viewName === "vn" || viewName === "investigate") {
      window.GameBGM.play(timeAttackActive ? "confront" : "investigate");
    } else if (viewName === "accuse") {
      window.GameBGM.play("confront");
    }
    updateBgmHudButton();
  }

  function renderBgmModal() {
    if (!window.GameBGM) return;
    const list = document.getElementById("bgmTracksList");
    const cur = window.GameBGM.getCurrentTrack();
    const on = window.GameBGM.isEnabled();
    list.innerHTML = Object.values(window.GameBGM.TRACKS)
      .map((tr) => {
        const isPlaying = on && cur === tr.id;
        return `
          <div class="bgm-track-card ${isPlaying ? "playing" : ""}">
            <div>
              <div style="font-weight:900;font-size:0.94rem;">${tr.name}</div>
              <div style="font-size:0.76rem;color:var(--text-muted);">${tr.desc}</div>
            </div>
            <button class="btn ${isPlaying ? "btn-gold" : "btn-cyan"} btn-sm" data-play-bgm="${tr.id}">
              ${isPlaying ? "🔊 播放中" : "▶ 試聽"}
            </button>
          </div>`;
      })
      .join("");

    list.querySelectorAll("[data-play-bgm]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.GameBGM.play(btn.dataset.playBgm, true);
        updateBgmHudButton();
        renderBgmModal();
      });
    });
  }

  function renderHpBar() {
    const wrap = document.getElementById("invHpSegs");
    if (!wrap) return;
    wrap.innerHTML = Array.from({ length: 5 }, (_, i) => `<span class="hp-seg ${i >= detectiveHp ? "lost" : ""}"></span>`).join("");
  }

  function stopTimeAttack() {
    timeAttackActive = false;
    clearInterval(timeAttackTimer);
    timeAttackTimer = null;
    const pill = document.getElementById("invTimeAttackPill");
    if (pill) pill.style.display = "none";
  }

  function startTimeAttackMode() {
    stopTimeAttack();
    timeAttackActive = true;
    timeAttackRemaining = 180;
    timeAttackCombo = 0;
    const updatePill = () => {
      const m = String(Math.floor(timeAttackRemaining / 60)).padStart(2, "0");
      const s = String(timeAttackRemaining % 60).padStart(2, "0");
      const pill = document.getElementById("invTimeAttackPill");
      if (pill) {
        pill.style.display = "inline-flex";
        pill.textContent = `⏱️ ${m}:${s} • 🔥 連勝 ×${timeAttackCombo}`;
      }
    };
    updatePill();
    timeAttackTimer = setInterval(() => {
      timeAttackRemaining--;
      updatePill();
      if (timeAttackRemaining <= 0) {
        stopTimeAttack();
        window.GameSFX.victory();
        alert(`⏱️ 3 分鐘極速挑戰結束！你總共連破 ${timeAttackCombo} 宗懸案！`);
        switchView("random");
      }
    }, 1000);
    const c = window.RandomCaseGenerator.generateCase(selectedRandomLevel, null);
    startCaseStoryPhase(c, false, true);
  }

  // Isometric-Style Salesian Campus Floor Map
  function renderCampusMap() {
    const wrap = document.getElementById("campusMapWrap");
    if (!wrap) return;
    const renderBtn = (caseId) => {
      const c = window.STORY_CASES.find((x) => x.id === caseId);
      if (!c) return "";
      const prog = state.storyProgress[c.id];
      return `
        <button type="button" class="map-room-btn" data-map-case="${c.id}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <span class="tag-chip">${c.lessonTag.split("｜")[0]}</span>
            <span style="font-size:0.78rem;font-weight:900;color:${prog ? "#34d399" : "#fbbf24"};">${prog ? `✅ ${prog.rank} 級` : "❗ 待破案"}</span>
          </div>
          <div style="font-weight:900;font-size:0.94rem;margin-top:5px;">${c.title}</div>
          <div style="font-size:0.74rem;color:var(--text-muted);margin-top:2px;">${c.targetSkills.join(" • ")}</div>
        </button>`;
    };

    wrap.innerHTML = `
      <div class="campus-floor">
        <div class="floor-badge"><span>4/F</span><small>創科樓層</small></div>
        <div class="floor-rooms">
          ${renderBtn("story-1")}
          ${renderBtn("story-4")}
          ${renderBtn("story-6")}
        </div>
      </div>
      <div class="campus-floor">
        <div class="floor-badge"><span>3/F</span><small>即將開放</small></div>
        <div class="floor-rooms">
          <div class="map-room-btn coming"><strong>🚨 303 訓導室（梁 Sir）</strong><div style="font-size:0.74rem;color:var(--text-muted);">第二季校園特別案・籌備中</div></div>
          <div class="map-room-btn coming"><strong>🎵 音樂室 / 科學室 / 生物實驗室</strong><div style="font-size:0.74rem;color:var(--text-muted);">Ms. Chau・鄭 Sir・梁 Sir・籌備中</div></div>
        </div>
      </div>
      <div class="campus-floor">
        <div class="floor-badge"><span>G/F</span><small>食物部</small></div>
        <div class="floor-rooms">
          ${renderBtn("story-2")}
          ${renderBtn("story-5")}
        </div>
      </div>
      <div class="campus-floor">
        <div class="floor-badge"><span>正門</span><small>天橋入口</small></div>
        <div class="floor-rooms">
          ${renderBtn("story-3")}
        </div>
      </div>`;

    wrap.querySelectorAll("[data-map-case]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.GameSFX.click();
        const c = window.STORY_CASES.find((x) => x.id === btn.dataset.mapCase);
        if (c) startCaseStoryPhase(c, false);
      });
    });
  }

  // ===== Helper: Safe Mentor Mood Image (auto-fallback until upgraded PNGs arrive) =====
  function setMentorPortrait(imgEl, speakerId, mood = "normal") {
    const mentor = cfg.mentors[speakerId] || cfg.mentors.ivansir;
    const moodUrl = (mentor.moods && mentor.moods[mood]) || mentor.avatar;
    imgEl.onerror = () => {
      imgEl.onerror = null;
      imgEl.src = mentor.avatar;
    };
    imgEl.src = moodUrl;
  }

  // ===== View Switching =====
  function switchView(viewName) {
    clearInterval(typeTimer);
    document.querySelectorAll(".view-section").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `view-${viewName}`);
    });
    if (viewName === "title") { stopTimeAttack(); renderHudAndTitle(); }
    if (viewName === "story") { stopTimeAttack(); renderStoryList(); renderCampusMap(); }
    if (viewName === "random") stopTimeAttack();
    if (viewName === "handbook") { stopTimeAttack(); renderHandbook(); }
    syncBgmForView(viewName);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ===== HUD & Title Screen =====
  function renderHudAndTitle() {
    const ver = (cfg.school && cfg.school.version) || "Ver 3.4";
    document.querySelectorAll(".js-ver-tag").forEach((el) => {
      el.textContent = ver;
    });

    const { current } = window.GameStorage.getRankInfo(state.xp);
    document.getElementById("hudRankBtn").textContent = `${current.icon} ${current.title} • ${state.xp} XP`;

    const storySolved = Object.keys(state.storyProgress).length;
    const randomSolved = state.randomHistory.length;
    const startBtn = document.getElementById("btnTitleStory");
    startBtn.textContent =
      storySolved > 0 ? `▶ 繼續查案（已完成 ${storySolved}/${window.STORY_CASES.length} 案）` : `▶ 開始查案（主線＋番外 ${window.STORY_CASES.length} 案）`;

    const footer = document.getElementById("titleFooterStat");
    if (state.onboarded) {
      footer.textContent = `探員：${state.profile.name} (${state.profile.className}) ｜ 故事 ${storySolved}/${window.STORY_CASES.length} ｜ 隨機懸案 ${randomSolved} 宗 ｜ 徽章 ${state.badges.length}/${cfg.badges.length}`;
    } else {
      footer.textContent = "點擊「開始查案」領取慈幼見習探員證 • 進度自動儲存";
    }
  }

  function syncStoryTourUi() {
    const hudPill = document.getElementById("hudStoryTourPill");
    const autoBtn = document.getElementById("btnMiuwaAutoSql");
    const teacherBtn = document.getElementById("btnTeacherStoryTour");
    if (hudPill) hudPill.style.display = storyTourMode ? "inline-flex" : "none";
    if (autoBtn) autoBtn.style.display = storyTourMode ? "inline-flex" : "none";
    if (teacherBtn) teacherBtn.textContent = storyTourMode ? "🐱 關閉親友觀光模式" : "🐱 開啟親友觀光模式";
  }

  function requireOnboardingThen(targetView) {
    if (state.onboarded || storyTourMode) {
      if (storyTourMode && !state.onboarded) {
        state.profile.name = "親友嘉賓";
        state.profile.className = "VIP";
        state.onboarded = true;
        renderHudAndTitle();
      }
      switchView(targetView);
      return;
    }
    pendingRouteAfterOnboarding = targetView;
    document.getElementById("obName").value = state.profile.name === "見習探員" ? "" : state.profile.name;
    document.getElementById("obClass").value = state.profile.className || "3A";
    document.getElementById("obNo").value = state.profile.studentNo || "";
    document.getElementById("onboardingModal").classList.add("open");
  }

  // ===== Render Story List =====
  function renderStoryList() {
    const grid = document.getElementById("storyCasesGrid");
    grid.innerHTML = window.STORY_CASES.map((c) => {
      const prog = state.storyProgress[c.id];
      const sc = cfg.scenes[c.scene] || cfg.scenes.room414;
      return `
        <article class="case-card">
          <div class="case-thumb">
            <img src="${sc.image}" alt="${c.title}" />
            <span class="case-badge">${c.lessonTag}</span>
            ${prog ? `<span class="rank-stamp rank-${prog.rank}">${prog.rank}</span>` : ""}
          </div>
          <div class="case-body">
            <h3>第 ${c.chapter} 案｜${c.title}</h3>
            <p>${c.subtitle}</p>
            <div class="skill-row">
              ${c.targetSkills.map((sk) => `<span class="tag-chip">${sk}</span>`).join("")}
            </div>
            <button class="btn ${prog ? "btn-cyan" : "btn-gold"}" data-start-story="${c.id}">
              ${prog ? `🔄 重溫／重玩刷 S 級（現時 ${prog.rank} 級）` : "🔍 進入案件劇情"}
            </button>
          </div>
        </article>`;
    }).join("");

    grid.querySelectorAll("[data-start-story]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.GameSFX.click();
        const c = window.STORY_CASES.find((x) => x.id === btn.dataset.startStory);
        if (c) startCaseStoryPhase(c, false);
      });
    });
  }

  // ===== Render Random Board =====
  function renderRandomBoard() {
    const preview = document.getElementById("randomTemplatesPreview");
    preview.innerHTML = window.RandomCaseGenerator.TEMPLATES.map((t) => {
      const sc = cfg.scenes[t.scene] || cfg.scenes.room414;
      return `
        <div class="case-card">
          <div class="case-thumb" style="height:108px;">
            <img src="${sc.image}" alt="${t.title}" />
            <span class="case-badge">${t.tableName}</span>
          </div>
          <div class="case-body" style="padding:11px 13px;">
            <h3 style="font-size:0.9rem;">${t.title}</h3>
            <p style="font-size:0.77rem;margin:0;">${t.intro}</p>
          </div>
        </div>`;
    }).join("");
  }

  // ============================================================
  // PHASE 1: FULL-SCREEN VISUAL NOVEL STORY STAGE
  // ============================================================
  function startCaseStoryPhase(caseObj, isCustomSeed, skipIntro = false) {
    currentCase = caseObj;
    vnIndex = 0;
    queryCount = 0;
    detectiveHp = 5;
    foundHotspots = new Set();
    hotspotsBonusClaimed = false;
    usedHint = false;
    usedAutoTour = false;
    hintStep = 0;
    usedHandTyped = state.preferredMode === "code";
    usedCustomSeed = !!isCustomSeed;
    selectedSuspectId = null;
    lastExecutedSql = "";
    sessionFeatures = new Set();

    initGuidedBuilderForCase(caseObj);
    prepareInvestigationDom(caseObj);
    renderHpBar();
    updateHotspotButtonLabel();

    if (skipIntro || !window.GameAAA) {
      if (timeAttackActive) enterInvestigationPhase();
      else openVnFullScreen(0);
    } else {
      window.GameAAA.showCaseIntro(caseObj, () => {
        openVnFullScreen(0);
      });
    }
  }

  function updateHotspotButtonLabel() {
    const btn = document.getElementById("btnOpenHotspots");
    if (!btn || !currentCase) return;
    const total = ((window.GameAAA && window.GameAAA.SCENE_HOTSPOTS[currentCase.scene]) || []).length || 3;
    btn.textContent = `🔎 現場搜證 (${foundHotspots.size}/${total})`;
  }

  function openHotspotModal() {
    if (!currentCase || !window.GameAAA) return;
    const sc = cfg.scenes[currentCase.scene] || cfg.scenes.room414;
    const pins = window.GameAAA.SCENE_HOTSPOTS[currentCase.scene] || [];
    document.getElementById("hotspotSceneImg").src = sc.image;
    document.getElementById("hotspotProgressTag").textContent = `🔎 實景搜證：已搵到 ${foundHotspots.size} / ${pins.length} 個線索點`;

    const stage = document.getElementById("hotspotStage");
    stage.querySelectorAll(".hotspot-pin").forEach((p) => p.remove());
    pins.forEach((p, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `hotspot-pin ${foundHotspots.has(p.id) ? "found" : ""}`;
      btn.style.left = `${p.x}%`;
      btn.style.top = `${p.y}%`;
      btn.title = p.label;
      btn.textContent = foundHotspots.has(p.id) ? "✓" : "?";
      btn.addEventListener("click", () => {
        window.GameSFX.evidence();
        foundHotspots.add(p.id);
        btn.classList.add("found");
        btn.textContent = "✓";
        document.getElementById("hotspotProgressTag").textContent = `🔎 實景搜證：已搵到 ${foundHotspots.size} / ${pins.length} 個線索點`;
        updateHotspotButtonLabel();
        let msg = `📍【${p.label}】${p.note}`;
        if (foundHotspots.size >= pins.length && !hotspotsBonusClaimed) {
          hotspotsBonusClaimed = true;
          state.xp += 30;
          window.GameStorage.save(state);
          renderHudAndTitle();
          msg += " 🎉 搜證完成！獲得 +30 XP 搜證獎勵！";
        }
        document.getElementById("hotspotNoteBox").textContent = msg;
      });
      stage.appendChild(btn);
    });
    document.getElementById("hotspotModal").classList.add("open");
  }

  function openTestimonyModal() {
    if (!currentCase) return;
    const list = document.getElementById("testimonyList");
    const customT = currentCase.testimonies || {};
    list.innerHTML = getCaseSuspects(currentCase)
      .map((st) => {
        const quote =
          customT[st.id] ||
          (st.id === currentCase.culpritId
            ? `我發誓今次事件絕對唔關我事！我喺 ${Object.keys(currentCase.tables)[0]} 入面根本冇異常紀錄！`
            : `我只係正常經過學校做自己嘢，你可以去查 ${Object.keys(currentCase.tables)[0]} 幫我做證！`);
        return `
          <div style="display:flex;gap:10px;align-items:center;background:var(--bg-surface-2);border:1px solid var(--border-subtle);border-radius:11px;padding:10px;">
            <img src="${st.avatar}" alt="${st.name}" style="width:48px;height:48px;border-radius:50%;border:2px solid var(--gold);object-fit:cover;flex-shrink:0;" />
            <div>
              <strong style="font-size:0.88rem;">${st.name}（${st.englishName} • ${st.className}）</strong>
              <div style="font-size:0.82rem;color:var(--text-muted);margin-top:2px;">「${escapeHtml(quote)}」</div>
            </div>
          </div>`;
      })
      .join("");
    document.getElementById("testimonyModal").classList.add("open");
  }

  function openVnFullScreen(startIdx = 0) {
    if (!currentCase) return;
    vnIndex = startIdx;
    const sc = cfg.scenes[currentCase.scene] || cfg.scenes.room414;
    const ev = cfg.evidence[currentCase.evidenceId] || cfg.evidence.usb;

    document.getElementById("vnBgImg").src = sc.image;
    document.getElementById("vnLessonTag").textContent = currentCase.lessonTag;
    document.getElementById("vnCaseTitle").textContent = currentCase.title;
    document.getElementById("vnEvidenceImg").src = ev.image;
    document.getElementById("vnEvidenceName").textContent = ev.name;

    switchView("vn");
    renderVnLine();
  }

  function renderVnLine() {
    if (!currentCase) return;
    const lines = currentCase.briefing;
    const line = lines[vnIndex] || lines[0];
    const mentor = cfg.mentors[line.speaker] || cfg.mentors.ivansir;

    const stage = document.getElementById("vnFullscreenStage");
    stage.classList.remove("shake");
    if (line.shake) {
      void stage.offsetWidth;
      stage.classList.add("shake");
    }

    // Super Robot Wars Dual-Portrait Mode (Left: Ivan Sir, Right: Miu Wa OR Special Guest e.g. YiuYiu!)
    const leftSlot = document.getElementById("vnSlotLeft");
    const rightSlot = document.getElementById("vnSlotRight");
    const leftImg = document.getElementById("vnLeftImg");
    const rightImg = document.getElementById("vnRightImg");
    const leftMood = document.getElementById("vnLeftMood");
    const rightMood = document.getElementById("vnRightMood");

    const isLeftSpeaking = line.speaker === "ivansir";
    const rightSpeakerId = !isLeftSpeaking && cfg.mentors[line.speaker] ? line.speaker : "miuwa";
    leftSlot.classList.toggle("is-speaking", isLeftSpeaking);
    leftSlot.classList.toggle("is-dimmed", !isLeftSpeaking);
    rightSlot.classList.toggle("is-speaking", !isLeftSpeaking);
    rightSlot.classList.toggle("is-dimmed", isLeftSpeaking);

    setMentorPortrait(leftImg, "ivansir", isLeftSpeaking ? (line.mood || "normal") : "normal");
    setMentorPortrait(rightImg, rightSpeakerId, !isLeftSpeaking ? (line.mood || "normal") : "normal");

    leftMood.className = "vn-mood-badge";
    rightMood.className = "vn-mood-badge";
    const activeMoodEl = isLeftSpeaking ? leftMood : rightMood;
    if (line.mood === "surprised") {
      activeMoodEl.classList.add("mood-surprised");
      activeMoodEl.textContent = "!";
    } else if (line.mood === "thinking") {
      activeMoodEl.classList.add("mood-thinking");
      activeMoodEl.textContent = "?";
    }

    const evPop = document.getElementById("vnEvidencePop");
    if (line.showEvidence) {
      evPop.classList.add("show");
      window.GameSFX.evidence();
    } else {
      evPop.classList.remove("show");
    }

    document.getElementById("vnSpeakerName").textContent = `${mentor.name}（${mentor.title}）`;

    // Progress dots
    document.getElementById("vnDots").innerHTML = lines
      .map((_, i) => `<span class="vn-dot ${i === vnIndex ? "active" : ""}"></span>`)
      .join("");

    document.getElementById("btnVnPrev").disabled = vnIndex === 0;
    const isLast = vnIndex >= lines.length - 1;
    document.getElementById("btnVnNext").textContent = isLast ? "🔍 展開現場調查！" : "下一句 ▶";

    // Typewriter effect
    clearInterval(typeTimer);
    const textEl = document.getElementById("vnDialogText");
    const fullText = line.text;
    let charIdx = 0;
    isTyping = true;
    textEl.textContent = "";

    typeTimer = setInterval(() => {
      charIdx += 2;
      if (charIdx >= fullText.length) {
        textEl.textContent = fullText;
        clearInterval(typeTimer);
        isTyping = false;
      } else {
        textEl.textContent = fullText.slice(0, charIdx);
        if (charIdx % 6 === 0) window.GameSFX.blip(line.speaker);
      }
    }, 24);
  }

  function advanceVn() {
    if (!currentCase) return;
    const line = currentCase.briefing[vnIndex];
    if (isTyping) {
      clearInterval(typeTimer);
      document.getElementById("vnDialogText").textContent = line.text;
      isTyping = false;
      return;
    }
    window.GameSFX.click();
    if (vnIndex < currentCase.briefing.length - 1) {
      vnIndex++;
      renderVnLine();
    } else {
      enterInvestigationPhase();
    }
  }

  // ============================================================
  // PHASE 2: INVESTIGATION WORKBENCH & GUIDED SQL CLAUSE BUILDER
  // ============================================================
  function prepareInvestigationDom(caseObj) {
    const sc = cfg.scenes[caseObj.scene] || cfg.scenes.room414;
    const ev = cfg.evidence[caseObj.evidenceId] || cfg.evidence.usb;
    const tableName = Object.keys(caseObj.tables)[0];
    const cols = caseObj.tables[tableName].columns;

    document.getElementById("invLessonTag").textContent = caseObj.lessonTag;
    document.getElementById("invCaseTitle").textContent = caseObj.title;
    document.getElementById("invQueryCounter").textContent = `已查詢：0 次（S 級目標 ≤ ${caseObj.idealQueries} 次）`;
    document.getElementById("btnNewSameLevel").style.display = caseObj.isRandom ? "inline-flex" : "none";

    document.getElementById("invMiniSceneImg").src = sc.image;
    document.getElementById("invScenePill").textContent = `📍 ${sc.name}`;

    document.getElementById("invEvidenceImg").src = ev.image;
    document.getElementById("invEvidenceName").textContent = ev.name;
    document.getElementById("invTableTag").textContent = `數據表：${tableName}`;

    document.getElementById("invClueList").innerHTML = caseObj.clues.map((cl) => `<li>${escapeHtml(cl)}</li>`).join("");
    document.getElementById("invHintBox").style.display = "none";
    document.getElementById("invHintBox").innerHTML = "";
    document.getElementById("btnRevealHint").textContent = "💡 睇提示";

    // Free code mode quick-insert keywords & column pills (starts BLANK!)
    document.getElementById("codeColQuickInsert").innerHTML =
      ["SELECT ", "FROM ", "WHERE ", tableName].map((k) => `<button type="button" class="col-pill on" data-code-ins="${escapeAttr(k)}">${k.trim()}</button>`).join("") +
      cols.map((c) => `<button type="button" class="col-pill" data-code-ins="${escapeAttr(c)}">${c}</button>`).join("");

    document.getElementById("miuwaBar").style.display = "none";
    document.getElementById("resultTableWrap").style.display = "none";
    document.getElementById("resultMeta").style.display = "none";
    document.getElementById("sqlCodeInput").value = "";
  }

  function enterInvestigationPhase() {
    applyInputMode(state.preferredMode || "guided");
    renderGuidedBuilder();
    switchView("investigate");
  }

  function initGuidedBuilderForCase(caseObj) {
    const tableName = Object.keys(caseObj.tables)[0];
    const cols = caseObj.tables[tableName].columns;
    const numericCol = cols.find((c) => ["Amount", "Score", "Qty", "Price", "GramsUsed", "Cups", "DataMB", "PassCount", "DaysKept", "PowerUnits", "AccessLevel", "TunaCans", "VisitHour"].includes(c)) || cols[cols.length - 1];
    const groupCandidate = cols.includes("Class") ? "Class" : cols[1] || cols[0];

    builderState = {
      hasSelect: false,
      selectAll: false,
      selectedCols: [],
      distinct: false,
      hasFrom: false,
      selectedTable: "",
      whereConds: [],
      useGroup: false,
      groupCol: groupCandidate,
      aggFn: "SUM",
      aggCol: numericCol,
      useHaving: false,
      havingOp: ">",
      havingVal: "",
      useOrder: false,
      orderCol: numericCol,
      orderDir: "DESC",
    };
  }

  function renderGuidedBuilder() {
    if (!currentCase) return;
    const caps = currentCase.builderCaps || { distinct: true, where: true, group: true, order: true };
    const tableName = Object.keys(currentCase.tables)[0];
    const cols = currentCase.tables[tableName].columns;

    // 1. SELECT Step (starts blank until student clicks + SELECT)
    const btnAddSelect = document.getElementById("btnAddSelect");
    const selectHint = document.getElementById("selectStepHint");
    const selWrap = document.getElementById("guidedSelectCols");
    btnAddSelect.style.display = builderState.hasSelect ? "none" : "inline-flex";
    selectHint.textContent = builderState.hasSelect
      ? "請點選想顯示嘅欄位（可多選，自動加逗號）"
      : "先點擊「＋ 加入 SELECT」再揀欄位";
    document.getElementById("distinctToggleWrap").style.display =
      builderState.hasSelect && caps.distinct ? "inline-flex" : "none";
    document.getElementById("chkDistinct").checked = builderState.distinct;
    selWrap.style.display = builderState.hasSelect ? "flex" : "none";

    selWrap.innerHTML =
      `<button type="button" class="col-pill ${builderState.selectAll ? "on" : ""}" data-sel-col="*">* (全部欄位)</button>` +
      cols
        .map(
          (c) =>
            `<button type="button" class="col-pill ${!builderState.selectAll && builderState.selectedCols.includes(c) ? "on" : ""}" data-sel-col="${escapeAttr(c)}">${c}</button>`
        )
        .join("");

    // 2. FROM Step (starts blank until student clicks + FROM and chooses the table!)
    const btnAddFrom = document.getElementById("btnAddFrom");
    const fromHint = document.getElementById("fromStepHint");
    const fromTablesWrap = document.getElementById("guidedFromTables");
    btnAddFrom.style.display = builderState.hasFrom ? "none" : "inline-flex";
    fromHint.textContent = builderState.hasFrom
      ? "請點選本案要查詢嘅數據表名稱"
      : "點擊「＋ 加入 FROM」指定數據表";
    fromTablesWrap.style.display = builderState.hasFrom ? "flex" : "none";

    const distractorTables = ["Room414_Log", "Canteen_Orders", "Gate_Access", "ICT_Scores", "Campus_Spend"].filter(
      (t) => t !== tableName
    );
    const tableChoices = [tableName, distractorTables[0], distractorTables[1]].sort();
    fromTablesWrap.innerHTML = tableChoices
      .map(
        (t) =>
          `<button type="button" class="col-pill ${builderState.selectedTable === t ? "on" : ""}" data-from-tbl="${escapeAttr(t)}">${t}</button>`
      )
      .join("");

    // 2. WHERE row visibility & conditions
    const whereRow = document.getElementById("clauseWhereRow");
    whereRow.style.display = caps.where ? "block" : "none";
    const allowedOps = caps.ops || ["=", "<>", ">", ">=", "<", "<=", "LIKE", "BETWEEN", "IN"];

    const whereList = document.getElementById("whereCondList");
    if (builderState.whereConds.length === 0) {
      whereList.innerHTML = `<div style="font-size:0.78rem;color:var(--text-muted);">（未加篩選條件，按右上方「＋ 加條件」即可加入 WHERE 條件）</div>`;
    } else {
      whereList.innerHTML = builderState.whereConds
        .map((cond, idx) => {
          const isBetween = cond.op === "BETWEEN";
          const placeholder =
            cond.op === "LIKE" ? "如 %414%" : cond.op === "IN" ? "如 3A, 3B" : isBetween ? "下限" : "數值或文字";
          return `
            <div class="where-item" data-widx="${idx}">
              ${
                idx > 0
                  ? `<select class="mini-select" data-wfield="logic">
                      <option value="AND" ${cond.logic === "AND" ? "selected" : ""}>AND</option>
                      <option value="OR" ${cond.logic === "OR" ? "selected" : ""}>OR</option>
                    </select>`
                  : ""
              }
              <select class="mini-select" data-wfield="col">
                ${cols.map((c) => `<option value="${escapeAttr(c)}" ${cond.col === c ? "selected" : ""}>${c}</option>`).join("")}
              </select>
              <select class="mini-select" data-wfield="op">
                ${allowedOps.map((op) => `<option value="${escapeAttr(op)}" ${cond.op === op ? "selected" : ""}>${op}</option>`).join("")}
              </select>
              <input class="mini-input" data-wfield="val" value="${escapeAttr(cond.val)}" placeholder="${placeholder}" />
              ${
                isBetween
                  ? `<span style="font-size:0.78rem;font-weight:800;color:var(--gold);">AND</span>
                     <input class="mini-input" style="width:86px;" data-wfield="val2" value="${escapeAttr(cond.val2 || "")}" placeholder="上限 (如 7)" />`
                  : ""
              }
              <button type="button" class="btn btn-ghost btn-sm" data-wdel="${idx}" title="刪除此條件">✕</button>
            </div>`;
        })
        .join("");
    }

    // Quick suggested values chips (tap to fill last WHERE condition!)
    const quickValsWrap = document.getElementById("whereQuickVals");
    const vals = currentCase.suggestedValues || [];
    if (caps.where && vals.length > 0 && builderState.whereConds.length > 0) {
      quickValsWrap.innerHTML =
        `<span style="font-size:0.72rem;color:var(--text-muted);align-self:center;">快填線索值：</span>` +
        vals.map((v) => `<button type="button" class="tag-chip" style="cursor:pointer;" data-quick-val="${escapeAttr(v)}">${escapeHtml(v)}</button>`).join("");
    } else {
      quickValsWrap.innerHTML = "";
    }

    // 3. GROUP BY row
    const grpRow = document.getElementById("clauseGroupRow");
    grpRow.style.display = caps.group ? "block" : "none";
    document.getElementById("chkUseGroup").checked = builderState.useGroup;
    document.getElementById("groupControlsWrap").style.display = builderState.useGroup ? "flex" : "none";

    const selGroupCol = document.getElementById("selGroupCol");
    selGroupCol.innerHTML = cols.map((c) => `<option value="${escapeAttr(c)}" ${builderState.groupCol === c ? "selected" : ""}>${c}</option>`).join("");
    document.getElementById("selAggFn").value = builderState.aggFn;
    const selAggCol = document.getElementById("selAggCol");
    selAggCol.innerHTML = cols.map((c) => `<option value="${escapeAttr(c)}" ${builderState.aggCol === c ? "selected" : ""}>${c}</option>`).join("");
    document.getElementById("chkUseHaving").checked = builderState.useHaving;
    document.getElementById("selHavingOp").value = builderState.havingOp;
    document.getElementById("inpHavingVal").value = builderState.havingVal;

    // 4. ORDER BY row
    const ordRow = document.getElementById("clauseOrderRow");
    ordRow.style.display = caps.order ? "block" : "none";
    document.getElementById("chkUseOrder").checked = builderState.useOrder;
    document.getElementById("orderControlsWrap").style.display = builderState.useOrder ? "flex" : "none";

    const orderChoices = builderState.useGroup
      ? [`${builderState.aggFn}(${builderState.aggCol})`, builderState.groupCol, ...cols]
      : cols;
    const uniqueOrderChoices = Array.from(new Set(orderChoices));
    if (!uniqueOrderChoices.includes(builderState.orderCol)) {
      builderState.orderCol = uniqueOrderChoices[0];
    }
    const selOrderCol = document.getElementById("selOrderCol");
    selOrderCol.innerHTML = uniqueOrderChoices
      .map((c) => `<option value="${escapeAttr(c)}" ${builderState.orderCol === c ? "selected" : ""}>${c}</option>`)
      .join("");
    document.getElementById("selOrderDir").value = builderState.orderDir;

    updateGuidedSqlPreview();
  }

  function formatSqlLiteral(raw) {
    const t = String(raw || "").trim();
    if (!t) return "''";
    if ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"'))) return t;
    if (/^-?\d+(\.\d+)?$/.test(t)) return t;
    return `'${t}'`;
  }

  function buildGuidedSql() {
    if (!currentCase) return "";
    if (!builderState.hasSelect) return "";
    const caps = currentCase.builderCaps || {};

    // SELECT clause
    let selectPart = "";
    if (caps.group && builderState.useGroup) {
      const aggExpr = `${builderState.aggFn}(${builderState.aggCol})`;
      selectPart = `${builderState.groupCol}, ${aggExpr}`;
    } else if (builderState.selectAll) {
      selectPart = "*";
    } else if (builderState.selectedCols.length > 0) {
      selectPart = builderState.selectedCols.join(", ");
    }

    const distinctKw = caps.distinct && builderState.distinct && !builderState.useGroup ? "DISTINCT " : "";
    let sql = `SELECT ${distinctKw}${selectPart || "___"}`;

    if (builderState.hasFrom) {
      sql += ` FROM ${builderState.selectedTable || "___"}`;
    }

    // WHERE clause
    if (caps.where && builderState.whereConds.length > 0) {
      const validParts = [];
      builderState.whereConds.forEach((c) => {
        if (!c.val.trim()) return;
        let expr = "";
        if (c.op === "BETWEEN") {
          const v1 = formatSqlLiteral(c.val);
          const v2 = formatSqlLiteral(c.val2 || c.val);
          expr = `${c.col} BETWEEN ${v1} AND ${v2}`;
        } else if (c.op === "IN") {
          const items = c.val
            .split(/[,\s]+/)
            .map((x) => x.trim())
            .filter(Boolean)
            .map(formatSqlLiteral);
          expr = `${c.col} IN (${items.join(", ")})`;
        } else if (c.op === "LIKE") {
          const pat = c.val.trim().replace(/^['"]|['"]$/g, "");
          expr = `${c.col} LIKE '${pat}'`;
        } else {
          expr = `${c.col} ${c.op} ${formatSqlLiteral(c.val)}`;
        }
        validParts.push((validParts.length > 0 ? `${c.logic} ` : "") + expr);
      });
      if (validParts.length > 0) {
        sql += ` WHERE ${validParts.join(" ")}`;
      }
    }

    // GROUP BY & HAVING
    if (caps.group && builderState.useGroup) {
      sql += ` GROUP BY ${builderState.groupCol}`;
      if (builderState.useHaving && builderState.havingVal.trim()) {
        sql += ` HAVING ${builderState.aggFn}(${builderState.aggCol}) ${builderState.havingOp} ${formatSqlLiteral(builderState.havingVal)}`;
      }
    }

    // ORDER BY
    if (caps.order && builderState.useOrder && builderState.orderCol) {
      sql += ` ORDER BY ${builderState.orderCol} ${builderState.orderDir}`;
    }

    return sql + ";";
  }

  function updateGuidedSqlPreview() {
    const sql = buildGuidedSql();
    document.getElementById("guidedSqlPreview").textContent =
      sql || "（請先按「＋ 加入 SELECT」→ 揀欄位 → 按「＋ 加入 FROM」→ 揀數據表！）";
    if (state.preferredMode !== "code" && sql && !sql.includes("___")) {
      document.getElementById("sqlCodeInput").value = sql;
    }
  }

  function applyInputMode(mode) {
    const normalized = mode === "code" ? "code" : "guided";
    state.preferredMode = normalized;
    window.GameStorage.save(state);
    const isGuided = normalized === "guided";
    document.getElementById("tabModeGuided").classList.toggle("active", isGuided);
    document.getElementById("tabModeCode").classList.toggle("active", !isGuided);
    document.getElementById("guidedBuilderWrap").style.display = isGuided ? "flex" : "none";
    document.getElementById("codeEditorWrap").style.display = isGuided ? "none" : "block";
    if (!isGuided) {
      usedHandTyped = true;
    } else {
      updateGuidedSqlPreview();
    }
  }

  // ===== Execute SQL =====
  function runCurrentSql(overrideSql = null) {
    if (!currentCase) return;
    const sql =
      overrideSql !== null
        ? overrideSql
        : state.preferredMode === "code"
        ? document.getElementById("sqlCodeInput").value.trim()
        : buildGuidedSql();

    const bar = document.getElementById("miuwaBar");
    const barImg = document.getElementById("miuwaBarImg");
    const barText = document.getElementById("miuwaBarText");
    const meta = document.getElementById("resultMeta");
    const wrap = document.getElementById("resultTableWrap");
    const tbl = document.getElementById("resultTable");

    try {
      const res = window.SQLEngine.execute(sql, currentCase.tables);
      queryCount++;
      lastExecutedSql = sql;
      res.featuresUsed.forEach((f) => sessionFeatures.add(f));
      document.getElementById("invQueryCounter").textContent = `已查詢：${queryCount} 次（S 級目標 ≤ ${currentCase.idealQueries} 次）`;

      window.GameSFX.queryOk();
      bar.className = "miuwa-bar ok";
      bar.style.display = "flex";
      const miuwaMood =
        res.rowCount === 0
          ? "stare"
          : res.usedDistinct && res.distinctRemoved > 0
          ? "happy"
          : "hacker";
      setMentorPortrait(barImg, "miuwa", miuwaMood);
      if (res.rowCount === 0) {
        barText.textContent = "查詢成功但得 0 行記錄！檢查下篩選條件係咪太嚴格或者字眼唔同？";
      } else if (res.usedDistinct && res.distinctRemoved > 0) {
        barText.textContent = `✨ DISTINCT 生效！成功過濾咗 ${res.distinctRemoved} 條重複記錄（由 ${res.countBeforeDistinct} 行濃縮到 ${res.rowCount} 行）！`;
      } else if (res.usedDistinct && res.distinctRemoved === 0 && (res.columns.includes("LogID") || res.columns.includes("ID") || res.columns.includes("OrderID"))) {
        barText.textContent = "喵！你揀咗 *（包含每行都獨一無二嘅編號欄位），所以 DISTINCT 唔會有分別！試下取消 *、淨係揀 Zone 或 Class 再開 DISTINCT，即刻見到濃縮效果！";
      } else {
        barText.textContent = `喵！查詢成功，搵到 ${res.rowCount} 條記錄！鎖定真兇後，撳左邊「👉 鎖定真兇 — 去指證！」啦！`;
      }

      meta.style.display = "block";
      meta.textContent = `📋 執行結果：${res.rowCount} 列 × ${res.columns.length} 欄`;

      wrap.style.display = "block";
      const thead = `<thead><tr>${res.columns.map((c) => `<th>${escapeHtml(c)}</th>`).join("")}</tr></thead>`;
      const tbody =
        res.rows.length > 0
          ? `<tbody>${res.rows
              .map(
                (r, idx) =>
                  `<tr style="animation-delay:${Math.min(idx * 35, 320)}ms">${res.columns
                    .map((c) => `<td>${escapeHtml(r[c] === null || r[c] === undefined ? "NULL" : String(r[c]))}</td>`)
                    .join("")}</tr>`
              )
              .join("")}</tbody>`
          : `<tbody><tr><td colspan="${res.columns.length}" style="text-align:center;color:var(--text-muted);padding:14px;">（無符合條件的資料記錄）</td></tr></tbody>`;
      tbl.innerHTML = thead + tbody;
    } catch (err) {
      window.GameSFX.error();
      bar.className = "miuwa-bar err";
      bar.style.display = "flex";
      setMentorPortrait(barImg, "miuwa", Math.random() < 0.5 ? "meme" : "sideeye");
      barText.textContent = `Miu Wa 除錯提示：${err.message}`;
    }
  }

  // ============================================================
  // PHASE 3: DEDICATED ACCUSATION & "係你啦！" CUT-IN
  // ============================================================
  function openAccusePhase() {
    if (!currentCase) return;
    window.GameSFX.click();
    document.getElementById("accuseCaseTag").textContent = currentCase.title;
    document.getElementById("accuseErrBox").style.display = "none";
    renderAccuseSuspects();
    switchView("accuse");
  }

  function getCaseSuspects(caseObj) {
    const extras = (caseObj && caseObj.extraSuspects) || [];
    return [...extras, ...cfg.students];
  }

  function renderAccuseSuspects() {
    const grid = document.getElementById("accuseSuspectsGrid");
    const suspects = getCaseSuspects(currentCase);
    grid.innerHTML = suspects
      .map(
        (st) => `
      <div class="suspect-card ${selectedSuspectId === st.id ? "selected" : ""}" data-suspect="${st.id}">
        <img src="${st.avatar}" alt="${st.name}" />
        <div class="sname">${st.name}</div>
        <div class="seng">${st.englishName}</div>
        <div class="smeta">${st.className} • ${st.club}</div>
      </div>`
      )
      .join("");

    grid.querySelectorAll("[data-suspect]").forEach((card) => {
      card.addEventListener("click", () => {
        window.GameSFX.click();
        selectedSuspectId = card.dataset.suspect;
        document.getElementById("accuseErrBox").style.display = "none";
        const st = suspects.find((s) => s.id === selectedSuspectId);
        if (st) {
          document.getElementById("selectedSuspectSpotlight").style.display = "block";
          document.getElementById("spotlightBio").textContent = `${st.name}（${st.englishName}，${st.className} ${st.club}）— ${st.trait}。${st.bio}`;
        }
        renderAccuseSuspects();
      });
    });
  }

  let cutinRotateIdx = 0;
  let cutinTimer = null;

  function triggerAccusation() {
    if (!currentCase) return;
    const errBox = document.getElementById("accuseErrBox");

    if (!selectedSuspectId) {
      window.GameSFX.error();
      errBox.style.display = "block";
      errBox.textContent = "請先點選一位嫌疑人，再大嗌「係你啦！」";
      return;
    }

    if (queryCount === 0) {
      window.GameSFX.error();
      errBox.style.display = "block";
      errBox.textContent = "未查過數據庫唔可以亂估呀！先返去執行最少 1 次 SQL 查詢拎證據啦！";
      return;
    }

    const chosen = getCaseSuspects(currentCase).find((s) => s.id === selectedSuspectId);
    const isCorrect = selectedSuspectId === currentCase.culpritId;
    const cutin = document.getElementById("cutinOverlay");
    const artWrap = document.getElementById("cutinArtWrap");
    const img1 = document.getElementById("cutinImg1");
    const img2 = document.getElementById("cutinImg2");
    const subEl = document.getElementById("cutinSub");
    const shoutEl = document.getElementById("cutinShout");
    const targetEl = document.getElementById("cutinTarget");

    clearTimeout(cutinTimer);
    cutin.classList.remove("cutin-correct", "cutin-wrong", "show");
    artWrap.classList.remove("full-art");

    const finishCutin = () => {
      clearTimeout(cutinTimer);
      cutin.onclick = null;
      cutin.classList.remove("show", "cutin-correct", "cutin-wrong");
      resolveAccusationResult(chosen);
    };
    cutin.onclick = finishCutin;

    if (isCorrect) {
      // CORRECT: Conan-style Electric Blue Beam + rotating 3 Heroic Slogans (holds 1.9s or tap to continue!)
      const list = cfg.accuseCutins || [];
      const pickCutin = list[cutinRotateIdx % list.length];
      cutinRotateIdx++;

      window.GameSFX.accuseImpact();
      cutin.classList.add("cutin-correct", "show");
      subEl.textContent = pickCutin ? `${pickCutin.speaker} • ${pickCutin.sub}` : "TRUTH REVEALED";
      shoutEl.textContent = pickCutin ? pickCutin.slogan : "兇手就係你！";
      targetEl.textContent = chosen ? `👉 鎖定目標：${chosen.name}（${chosen.englishName}）！（點擊畫面繼續）` : "";

      img1.onerror = () => {
        img1.onerror = null;
        artWrap.classList.remove("full-art");
        img1.src = pickCutin ? pickCutin.image : cfg.mentors.ivansir.avatar;
        if (pickCutin && pickCutin.secondImage) {
          img2.src = pickCutin.secondImage;
          img2.style.display = "block";
        } else {
          img2.style.display = "none";
        }
      };
      img2.style.display = "none";
      if (pickCutin && pickCutin.artPath) {
        artWrap.classList.add("full-art");
        img1.src = pickCutin.artPath;
      } else {
        img1.src = pickCutin ? pickCutin.image : cfg.mentors.ivansir.avatar;
      }

      cutinTimer = setTimeout(finishCutin, 1900);
    } else {
      // WRONG: Distinct Comic Warning Shake Effect with Scornful Eye-Roll (or Fist Warning if HP hits 0!)
      window.GameSFX.wrongGuess();
      cutin.classList.add("cutin-wrong", "show");
      img1.onerror = null;
      const willZeroHp = detectiveHp <= 1;
      img1.src = willZeroHp
        ? (cfg.mentors.miuwa.moods && cfg.mentors.miuwa.moods.fist) || cfg.mentors.miuwa.avatar
        : (cfg.mentors.miuwa.moods && cfg.mentors.miuwa.moods.meme) || cfg.mentors.miuwa.avatar;
      img2.style.display = "none";
      subEl.textContent = willZeroHp ? "HP DEPLETED • 唔准再亂撞呀喵！" : "ALIBI CONFIRMED • 唔對路呀喵！";
      shoutEl.textContent = willZeroHp ? "🥊 信譽清零啦喵！" : "💨 估錯咗呀！";
      targetEl.textContent = willZeroHp
        ? "唔准靠撞！返去 SQL 查詢結果核對清楚邊個真係講大話先再指證！（點擊繼續）"
        : chosen
        ? `${chosen.name} 有不在場證明！再查真啲 SQL 證據啦！（點擊任意位置關閉）`
        : "再查真啲 SQL 證據啦！（點擊任意位置關閉）";

      cutinTimer = setTimeout(finishCutin, 2800);
    }
  }

  function resolveAccusationResult(chosen) {
    const errBox = document.getElementById("accuseErrBox");
    if (selectedSuspectId !== currentCase.culpritId) {
      queryCount++;
      detectiveHp = Math.max(0, detectiveHp - 1);
      renderHpBar();
      document.getElementById("invQueryCounter").textContent = `已查詢：${queryCount} 次（S 級目標 ≤ ${currentCase.idealQueries} 次）`;
      window.GameSFX.error();
      errBox.style.display = "block";
      errBox.textContent = `❌ 唔對路！${chosen ? chosen.name : "佢"} 有完美不在場證明（信譽 -1，剩餘 ${detectiveHp}/5）！返去 SQL 終端再核對線索啦！`;
      return;
    }

    // Correct! Show Stage 2: Culprit Breakdown Protest -> Slam SQL Evidence Finisher!
    if (timeAttackActive) timeAttackCombo++;
    let rank = "B";
    if (queryCount <= currentCase.idealQueries && !usedHint && detectiveHp === 5) rank = "S";
    else if (queryCount <= currentCase.idealQueries + 2) rank = "A";

    const culprit = getCaseSuspects(currentCase).find((s) => s.id === currentCase.culpritId);
    let xpGained = 0;
    let newBadges = [];
    if (usedAutoTour) {
      rank = "TOUR";
    } else {
      const solved = window.GameStorage.recordSolve(state, {
        caseObj: currentCase,
        rank,
        queries: queryCount,
        handTyped: usedHandTyped,
        usedHint,
        featuresUsed: Array.from(sessionFeatures),
        lastSql: lastExecutedSql,
        usedCustomSeed,
        culpritDisplayName: culprit ? `${culprit.name} (${culprit.englishName})` : currentCase.culpritId,
      });
      xpGained = solved.xpGained;
      newBadges = solved.newBadges;
    }

    renderHudAndTitle();
    pendingBreakdownData = { rank, xpGained, newBadges, culprit };

    // Open dramatic Culprit Breakdown Modal before final Victory Modal
    document.getElementById("bdCulpritImg").src = culprit ? (culprit.breakdownAvatar || culprit.avatar) : cfg.mentors.miuwa.avatar;
    document.getElementById("bdCulpritName").textContent = culprit ? `${culprit.name}（${culprit.englishName}）慌張反駁：` : "嫌疑人反駁：";
    document.getElementById("bdProtestLine").textContent =
      currentCase.breakdownLine || "「點……點可能？！我根本冇做過，你有咩決定性證據證明係我？！」";
    document.getElementById("bdStudentSql").textContent = lastExecutedSql || currentCase.sampleSolution;
    document.getElementById("breakdownModal").classList.add("open");
  }

  function finishBreakdownAndCelebrate() {
    document.getElementById("breakdownModal").classList.remove("open");
    if (!pendingBreakdownData) return;
    const { rank, xpGained, newBadges, culprit } = pendingBreakdownData;
    pendingBreakdownData = null;

    window.GameSFX.victory();
    if (window.GameAAA) {
      window.GameAAA.fireConfetti();
      window.GameAAA.showTrophyToasts(newBadges);
    }
    showVictoryModal(rank, xpGained, newBadges, culprit);
  }

  function showVictoryModal(rank, xpGained, newBadges, culprit) {
    const modal = document.getElementById("victoryModal");
    const circle = document.getElementById("modalRankCircle");
    const isTour = rank === "TOUR";
    circle.textContent = isTour ? "🐱" : rank;
    circle.className = `rank-hero ${isTour ? "rank-A" : `rank-${rank}`}`;

    document.getElementById("modalTitle").textContent = isTour
      ? "🐱 親友觀光通關！欣賞完故事啦！"
      : rank === "S"
      ? "🌟 S 級神探・完美破案！"
      : rank === "A"
      ? "🎉 A 級探員・成功破案！"
      : "✅ CASE CLOSED！成功破案！";
    document.getElementById("modalXpLine").textContent = isTour
      ? "親友觀光體驗模式（純欣賞劇情與 3D 證物・不計入學生分數與證書）"
      : `獲得 +${xpGained} XP ｜ 查詢次數：${queryCount} 次${usedHandTyped ? " ｜ ⌨️ 手打加成" : ""}`;
    document.getElementById("modalCulpritImg").src = culprit ? culprit.avatar : cfg.mentors.miuwa.avatar;
    const cgWrap = document.getElementById("modalEndingCgWrap");
    const cgEl = document.getElementById("modalEndingCg");
    const cgBar = document.getElementById("modalEndingCgBar");
    const cgCap = document.getElementById("modalEndingCgCaption");
    const cgReplay = document.getElementById("btnReplayEndingCg");

    endingCgTimers.forEach((t) => clearTimeout(t));
    endingCgTimers = [];

    const playEndingSequence = (seq) => {
      endingCgTimers.forEach((t) => clearTimeout(t));
      endingCgTimers = [];
      // Preload all frames smoothly
      seq.forEach((frame) => { const im = new Image(); im.src = frame.src; });
      seq.forEach((frame, idx) => {
        const t = setTimeout(() => {
          cgEl.src = frame.src;
          if (cgCap) cgCap.textContent = frame.caption || "";
          cgEl.style.transform = idx === seq.length - 1 ? "scale(1.03)" : "scale(1.015)";
          setTimeout(() => { cgEl.style.transform = "scale(1)"; }, 220);
          if (idx > 0 && window.GameSFX) window.GameSFX.evidence();
        }, frame.delay || 0);
        endingCgTimers.push(t);
      });
    };

    if (cgWrap && cgEl) {
      if (currentCase && Array.isArray(currentCase.endingCgSequence) && currentCase.endingCgSequence.length > 0) {
        cgWrap.style.display = "block";
        if (cgBar) cgBar.style.display = "flex";
        playEndingSequence(currentCase.endingCgSequence);
        cgEl.onclick = () => playEndingSequence(currentCase.endingCgSequence);
        if (cgReplay) cgReplay.onclick = () => playEndingSequence(currentCase.endingCgSequence);
      } else if (currentCase && currentCase.endingCg) {
        cgWrap.style.display = "block";
        if (cgBar) cgBar.style.display = "none";
        cgEl.src = currentCase.endingCg;
        cgEl.onclick = null;
      } else {
        cgWrap.style.display = "none";
      }
    }
    document.getElementById("modalEndingText").textContent = currentCase.endingText;
    document.getElementById("modalSampleSql").textContent = currentCase.sampleSolution;

    const badgeBox = document.getElementById("modalNewBadges");
    if (newBadges.length > 0) {
      const names = newBadges
        .map((id) => {
          const b = cfg.badges.find((x) => x.id === id);
          return b ? `${b.icon} ${b.name}` : id;
        })
        .join("、");
      badgeBox.style.display = "block";
      badgeBox.textContent = `🏆 解鎖新榮譽徽章：${names}`;
    } else {
      badgeBox.style.display = "none";
    }

    const nextBtn = document.getElementById("modalBtnNext");
    if (currentCase.isRandom) {
      nextBtn.textContent = `🎲 接下一宗 Lv.${currentCase.difficulty} 隨機懸案`;
    } else {
      const nextChapter = window.STORY_CASES.find((c) => c.chapter === currentCase.chapter + 1);
      nextBtn.textContent = nextChapter ? `▶ 進入第 ${nextChapter.chapter} 案` : "🎲 挑戰無限隨機懸案！";
    }

    modal.classList.add("open");
  }

  let teacherModeActive = false;
  let studentStateBackup = null;

  // ============================================================
  // DETECTIVE HANDBOOK & DARK-GOLD FOIL CERTIFICATE
  // ============================================================
  async function renderHandbook() {
    document.getElementById("hbStuName").value = state.profile.name;
    document.getElementById("hbStuClass").value = state.profile.className;
    document.getElementById("hbStuNo").value = state.profile.studentNo;
    document.getElementById("hbBadgeCount").textContent = `${state.badges.length}/${cfg.badges.length}`;

    document.getElementById("teacherModePanel").style.display = teacherModeActive ? "block" : "none";
    document.getElementById("btnTeacherMode").textContent = teacherModeActive ? "🔧 老師模式（開啟中）" : "🔧 老師模式";
    if (teacherModeActive) renderTeacherPanel();
    if (window.GameAAA) window.GameAAA.renderSkillTree(document.getElementById("skillTreeWrap"), state.skillsMastered);

    const badgeGrid = document.getElementById("archiveBadgesGrid");
    badgeGrid.innerHTML = cfg.badges
      .map((b) => {
        const unlocked = state.badges.includes(b.id);
        return `
          <div class="badge-card ${unlocked ? `unlocked btheme-${b.id}` : "locked"}" data-badge-inspect="${b.id}">
            <div style="font-size:2rem;margin-bottom:4px;">${b.icon}</div>
            <div style="font-weight:900;font-size:0.9rem;">${b.name}</div>
            <div style="font-size:0.74rem;color:var(--text-muted);margin-top:3px;">${b.desc}</div>
            ${unlocked ? `<span class="badge-3d-tag">✨ 3D 立體鑑賞</span>` : `<span style="display:inline-block;margin-top:6px;font-size:0.68rem;color:#64748b;">🔒 未解鎖</span>`}
          </div>`;
      })
      .join("");

    badgeGrid.querySelectorAll("[data-badge-inspect]").forEach((card) => {
      card.addEventListener("click", () => {
        const bid = card.dataset.badgeInspect;
        const unlocked = state.badges.includes(bid);
        if (!unlocked && !teacherModeActive) return;
        const bObj = cfg.badges.find((x) => x.id === bid);
        if (bObj && window.Evidence3D) window.Evidence3D.openBadgeShowcase(bObj);
      });
    });

    const rows = [];
    window.STORY_CASES.forEach((c) => {
      const p = state.storyProgress[c.id];
      if (p) {
        rows.push({
          tag: `主線第 ${c.chapter} 案`,
          title: c.title,
          rank: p.rank,
          meta: `查詢 ${p.queries} 次 • ${p.solvedAt}`,
          sql: p.lastSql || "",
        });
      }
    });
    state.randomHistory.forEach((h) => {
      rows.push({
        tag: `隨機 Lv.${h.level} (${h.seed})`,
        title: `${h.title} — 真兇：${h.culpritName}`,
        rank: h.rank,
        meta: `查詢 ${h.queries} 次 • ${h.solvedAt}`,
        sql: h.lastSql || "",
      });
    });

    const histEl = document.getElementById("archiveHistoryList");
    if (rows.length === 0) {
      histEl.innerHTML = `<p style="color:var(--text-muted);font-size:0.88rem;">尚未有破案紀錄，快啲去破第一宗案解鎖徽章啦！</p>`;
    } else {
      histEl.innerHTML = rows
        .map(
          (r) => `
        <div class="history-row">
          <div>
            <span class="tag-chip">${escapeHtml(r.tag)}</span>
            <strong style="margin-left:6px;font-size:0.92rem;">${escapeHtml(r.title)}</strong>
            <div style="font-size:0.76rem;color:var(--text-muted);margin-top:3px;">${escapeHtml(r.meta)}</div>
            ${r.sql ? `<div style="font-family:Consolas,monospace;font-size:0.74rem;color:var(--cyan);margin-top:2px;">${escapeHtml(r.sql)}</div>` : ""}
          </div>
          <span class="rank-stamp rank-${r.rank}">${r.rank}</span>
        </div>`
        )
        .join("");
    }

    const certUrl = await window.GameStorage.generateCertificateDataUrl(state);
    document.getElementById("certPreviewImg").src = certUrl;
  }

  function renderTeacherPanel() {
    const toggleWrap = document.getElementById("teacherBadgeToggles");
    toggleWrap.innerHTML = cfg.badges
      .map((b) => {
        const on = state.badges.includes(b.id);
        return `<button type="button" class="col-pill ${on ? "on" : ""}" data-tbadge="${b.id}">${b.icon} ${b.name} ${on ? "✓" : ""}</button>`;
      })
      .join("");

    toggleWrap.querySelectorAll("[data-tbadge]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.GameSFX.click();
        const bid = btn.dataset.tbadge;
        if (state.badges.includes(bid)) {
          state.badges = state.badges.filter((x) => x !== bid);
        } else {
          state.badges.push(bid);
        }
        renderHudAndTitle();
        renderHandbook();
      });
    });

    const quickWrap = document.getElementById("teacherQuickCases");
    quickWrap.innerHTML = window.STORY_CASES.map(
      (c) => `<button type="button" class="btn btn-ghost btn-sm" data-tcase="${c.id}">📖 第 ${c.chapter} 案 (${c.evidenceId})</button>`
    ).join("");

    quickWrap.querySelectorAll("[data-tcase]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const c = window.STORY_CASES.find((x) => x.id === btn.dataset.tcase);
        if (c) startCaseStoryPhase(c, false);
      });
    });
  }

  // ===== Event Bindings =====
  function bindGlobalEvents() {
    document.getElementById("hudHomeBtn").addEventListener("click", () => switchView("title"));
    document.getElementById("hudRankBtn").addEventListener("click", () => switchView("handbook"));
    document.getElementById("hudHandbookBtn").addEventListener("click", () => switchView("handbook"));

    // BGM Audition Player bindings
    const openBgmPlayer = () => {
      renderBgmModal();
      document.getElementById("bgmModal").classList.add("open");
    };
    document.getElementById("hudBgmBtn").addEventListener("click", openBgmPlayer);
    document.getElementById("btnTitleBgm").addEventListener("click", openBgmPlayer);
    document.getElementById("btnBgmClose").addEventListener("click", () => {
      document.getElementById("bgmModal").classList.remove("open");
    });
    document.getElementById("btnBgmStop").addEventListener("click", () => {
      if (window.GameBGM) window.GameBGM.stop();
      updateBgmHudButton();
      renderBgmModal();
    });
    document.getElementById("bgmVolumeSlider").addEventListener("input", (e) => {
      if (window.GameBGM) window.GameBGM.setVolume(e.target.value);
    });

    // Story View Toggle: Campus Floor Map vs Case Cards
    document.getElementById("btnStoryViewMap").addEventListener("click", () => {
      window.GameSFX.click();
      document.getElementById("btnStoryViewMap").classList.add("active");
      document.getElementById("btnStoryViewList").classList.remove("active");
      document.getElementById("campusMapWrap").style.display = "flex";
      document.getElementById("storyCasesGrid").style.display = "none";
    });
    document.getElementById("btnStoryViewList").addEventListener("click", () => {
      window.GameSFX.click();
      document.getElementById("btnStoryViewList").classList.add("active");
      document.getElementById("btnStoryViewMap").classList.remove("active");
      document.getElementById("campusMapWrap").style.display = "none";
      document.getElementById("storyCasesGrid").style.display = "grid";
    });

    // Time Attack Mode
    document.getElementById("btnLaunchTimeAttack").addEventListener("click", () => {
      window.GameSFX.accuseImpact();
      startTimeAttackMode();
    });

    // Hotspots & Testimonies & Breakdown Finisher
    document.getElementById("btnOpenHotspots").addEventListener("click", openHotspotModal);
    document.getElementById("btnHotspotClose").addEventListener("click", () => {
      document.getElementById("hotspotModal").classList.remove("open");
    });
    document.getElementById("btnOpenTestimonies").addEventListener("click", openTestimonyModal);
    document.getElementById("btnTestimonyClose").addEventListener("click", () => {
      document.getElementById("testimonyModal").classList.remove("open");
    });
    document.getElementById("btnSlamEvidence").addEventListener("click", finishBreakdownAndCelebrate);

    document.getElementById("hudThemeBtn").addEventListener("click", () => {
      window.GameSFX.click();
      applyTheme(state.theme === "paper" ? "dark" : "paper");
    });

    document.getElementById("hudSfxBtn").addEventListener("click", () => {
      const next = !window.GameSFX.isEnabled();
      window.GameSFX.setEnabled(next);
      state.sfx = next;
      window.GameStorage.save(state);
      updateSfxButton();
      if (next) window.GameSFX.click();
    });

    document.querySelectorAll("[data-goto]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.GameSFX.click();
        switchView(btn.dataset.goto);
      });
    });

    // Title Screen 3 clean buttons
    document.getElementById("btnTitleStory").addEventListener("click", () => {
      window.GameSFX.click();
      requireOnboardingThen("story");
    });
    document.getElementById("btnTitleRandom").addEventListener("click", () => {
      window.GameSFX.click();
      requireOnboardingThen("random");
    });
    document.getElementById("btnTitleHandbook").addEventListener("click", () => {
      window.GameSFX.click();
      switchView("handbook");
    });

    // 30-Second Anime OP Player
    document.getElementById("btnTitleOp").addEventListener("click", () => {
      if (window.GameOP) window.GameOP.play();
    });
    document.getElementById("btnOpSkip").addEventListener("click", () => {
      if (window.GameOP) window.GameOP.stop(true);
    });

    // Onboarding modal
    const finishOnboarding = (saveInputs) => {
      if (saveInputs) {
        state.profile.name = document.getElementById("obName").value.trim() || "見習探員";
        state.profile.className = document.getElementById("obClass").value;
        state.profile.studentNo = document.getElementById("obNo").value.trim();
      }
      state.onboarded = true;
      window.GameStorage.save(state);
      document.getElementById("onboardingModal").classList.remove("open");
      renderHudAndTitle();
      window.GameSFX.queryOk();
      switchView(pendingRouteAfterOnboarding || "story");
    };
    document.getElementById("btnObConfirm").addEventListener("click", () => finishOnboarding(true));
    document.getElementById("btnObSkip").addEventListener("click", () => finishOnboarding(false));

    // Random board
    document.querySelectorAll("#randomLevelGrid .level-card").forEach((card) => {
      card.addEventListener("click", () => {
        window.GameSFX.click();
        selectedRandomLevel = Number(card.dataset.level) || 1;
        document.querySelectorAll("#randomLevelGrid .level-card").forEach((c) => c.classList.remove("selected"));
        card.classList.add("selected");
      });
    });

    document.getElementById("btnLaunchRandomFresh").addEventListener("click", () => {
      window.GameSFX.click();
      startCaseStoryPhase(window.RandomCaseGenerator.generateCase(selectedRandomLevel, null), false);
    });

    document.getElementById("btnLaunchRandomSeed").addEventListener("click", () => {
      const rawSeed = document.getElementById("inputSeedCode").value.trim();
      if (!rawSeed) {
        alert("請先輸入一個課堂種子碼（例如 3A01）！");
        return;
      }
      window.GameSFX.click();
      startCaseStoryPhase(window.RandomCaseGenerator.generateCase(selectedRandomLevel, rawSeed), true);
    });

    // Phase 1: VN Story controls
    document.getElementById("btnVnPrev").addEventListener("click", () => {
      if (vnIndex > 0) {
        vnIndex--;
        renderVnLine();
      }
    });
    document.getElementById("btnVnNext").addEventListener("click", advanceVn);
    document.getElementById("vnDialogBox").addEventListener("click", (e) => {
      if (!e.target.closest("button")) advanceVn();
    });
    document.getElementById("btnVnSkip").addEventListener("click", () => {
      window.GameSFX.click();
      enterInvestigationPhase();
    });
    document.getElementById("btnVnBackList").addEventListener("click", () => {
      switchView(currentCase && currentCase.isRandom ? "random" : "story");
    });

    // Phase 2: Investigation controls
    document.getElementById("btnBackFromInv").addEventListener("click", () => {
      switchView(currentCase && currentCase.isRandom ? "random" : "story");
    });
    document.getElementById("btnReplayStory").addEventListener("click", () => {
      window.GameSFX.click();
      openVnFullScreen(0);
    });
    document.getElementById("btnNewSameLevel").addEventListener("click", () => {
      if (!currentCase) return;
      startCaseStoryPhase(window.RandomCaseGenerator.generateCase(currentCase.difficulty || 1, null), false);
    });
    document.getElementById("btnGoAccuse").addEventListener("click", openAccusePhase);

    // Real 3D WebGL Evidence Inspector click trigger (Investigation card & VN evidence popup)
    const openCurrentEvidence3D = () => {
      if (!currentCase || !window.Evidence3D) return;
      const ev = cfg.evidence[currentCase.evidenceId] || cfg.evidence.usb;
      const back = currentCase.evidenceBack || {};
      window.Evidence3D.openEvidence(currentCase.evidenceId || "usb", {
        image: ev.image,
        name: ev.name,
        code: back.code || "3D FORENSIC LAB",
        backTitle: back.title || "證物鑑證紀錄",
        backClue: back.clue || "仔細檢查本案數據表嘅欄位與條件！",
        serial: back.serial || "SES-414",
      });
    };
    document.getElementById("invEvidenceCard").addEventListener("click", openCurrentEvidence3D);
    document.getElementById("vnEvidencePop").style.cursor = "pointer";
    document.getElementById("vnEvidencePop").addEventListener("click", openCurrentEvidence3D);

    document.getElementById("btnEv3dClose").addEventListener("click", () => {
      if (window.Evidence3D) window.Evidence3D.closeEvidence();
    });
    document.getElementById("evidence3dModal").addEventListener("click", (e) => {
      if (e.target.id === "evidence3dModal" && window.Evidence3D) window.Evidence3D.closeEvidence();
    });

    document.getElementById("btnBadge3dClose").addEventListener("click", () => {
      if (window.Evidence3D) window.Evidence3D.closeBadgeShowcase();
    });
    document.getElementById("badge3dModal").addEventListener("click", (e) => {
      if (e.target.id === "badge3dModal" && window.Evidence3D) window.Evidence3D.closeBadgeShowcase();
    });

    // Teacher Mode Controls (In-game PIN Modal, default: 414)
    document.getElementById("btnTeacherMode").addEventListener("click", () => {
      if (teacherModeActive) {
        document.getElementById("teacherModePanel").scrollIntoView({ behavior: "smooth" });
        return;
      }
      document.getElementById("inpTeacherPin").value = "";
      document.getElementById("teacherPinErr").style.display = "none";
      document.getElementById("teacherPinModal").classList.add("open");
      setTimeout(() => document.getElementById("inpTeacherPin").focus(), 60);
    });

    const verifyTeacherPin = () => {
      const val = document.getElementById("inpTeacherPin").value.trim();
      if (val === String(cfg.school.teacherPin || "414")) {
        studentStateBackup = JSON.parse(JSON.stringify(state));
        teacherModeActive = true;
        document.getElementById("teacherPinModal").classList.remove("open");
        window.GameSFX.queryOk();
        renderHandbook();
      } else {
        window.GameSFX.error();
        document.getElementById("teacherPinErr").style.display = "block";
      }
    };
    document.getElementById("btnTeacherPinOk").addEventListener("click", verifyTeacherPin);
    document.getElementById("inpTeacherPin").addEventListener("keydown", (e) => {
      if (e.key === "Enter") verifyTeacherPin();
    });
    document.getElementById("btnTeacherPinCancel").addEventListener("click", () => {
      document.getElementById("teacherPinModal").classList.remove("open");
    });

    document.getElementById("btnTeacherUnlockAll").addEventListener("click", () => {
      window.GameSFX.victory();
      state.badges = cfg.badges.map((b) => b.id);
      state.xp = Math.max(state.xp, 1200);
      state.skillsMastered = ["SELECT", "DISTINCT", "WHERE", "BETWEEN", "IN", "LIKE", "AND", "OR", "ORDER BY", "GROUP BY", "COUNT", "SUM", "AVG", "MAX", "MIN", "HAVING"];
      const now = new Date().toISOString().slice(0, 16).replace("T", " ");
      window.STORY_CASES.forEach((c) => {
        state.storyProgress[c.id] = {
          rank: "S",
          queries: c.idealQueries,
          handTyped: true,
          noHint: true,
          solvedAt: now,
          lastSql: c.sampleSolution,
        };
      });
      renderHudAndTitle();
      renderHandbook();
    });

    document.getElementById("btnTeacherClearBadges").addEventListener("click", () => {
      window.GameSFX.click();
      state.badges = [];
      renderHudAndTitle();
      renderHandbook();
    });

    document.getElementById("btnExitTeacher").addEventListener("click", () => {
      teacherModeActive = false;
      if (studentStateBackup) {
        state = studentStateBackup;
        studentStateBackup = null;
        window.GameStorage.save(state);
      }
      renderHudAndTitle();
      renderStoryList();
      renderHandbook();
    });

    document.getElementById("btnRevealHint").addEventListener("click", () => {
      if (!currentCase) return;
      usedHint = true;
      window.GameSFX.click();
      const box = document.getElementById("invHintBox");
      if (hintStep < currentCase.hints.length) hintStep++;
      box.style.display = "block";
      box.innerHTML = currentCase.hints.slice(0, hintStep).map((h) => `<div style="margin-bottom:4px;">🐱 ${escapeHtml(h)}</div>`).join("");
      document.getElementById("btnRevealHint").textContent =
        hintStep < currentCase.hints.length ? `💡 下一個提示 (${hintStep}/${currentCase.hints.length})` : "💡 已顯示全部提示";
    });

    // Mode switch
    document.getElementById("tabModeGuided").addEventListener("click", () => {
      window.GameSFX.click();
      applyInputMode("guided");
    });
    document.getElementById("tabModeCode").addEventListener("click", () => {
      window.GameSFX.click();
      applyInputMode("code");
    });

    // Step 1: + SELECT & Step 2: Field selection
    document.getElementById("btnAddSelect").addEventListener("click", () => {
      window.GameSFX.click();
      builderState.hasSelect = true;
      renderGuidedBuilder();
    });

    document.getElementById("guidedSelectCols").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-sel-col]");
      if (!btn) return;
      window.GameSFX.click();
      const col = btn.dataset.selCol;
      if (col === "*") {
        builderState.selectAll = !builderState.selectAll;
        if (builderState.selectAll) builderState.selectedCols = [];
      } else {
        builderState.selectAll = false;
        const i = builderState.selectedCols.indexOf(col);
        if (i >= 0) builderState.selectedCols.splice(i, 1);
        else builderState.selectedCols.push(col);
      }
      renderGuidedBuilder();
    });

    // Step 3: + FROM & Table selection
    document.getElementById("btnAddFrom").addEventListener("click", () => {
      window.GameSFX.click();
      builderState.hasFrom = true;
      renderGuidedBuilder();
    });

    document.getElementById("guidedFromTables").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-from-tbl]");
      if (!btn) return;
      window.GameSFX.click();
      builderState.selectedTable = btn.dataset.fromTbl;
      renderGuidedBuilder();
    });

    document.getElementById("chkDistinct").addEventListener("change", (e) => {
      builderState.distinct = e.target.checked;
      updateGuidedSqlPreview();
    });

    // Guided WHERE conditions
    document.getElementById("btnAddWhereCond").addEventListener("click", () => {
      if (!currentCase) return;
      window.GameSFX.click();
      const tableName = Object.keys(currentCase.tables)[0];
      const cols = currentCase.tables[tableName].columns;
      const caps = currentCase.builderCaps || {};
      const defaultOp = (caps.ops && caps.ops[0]) || "=";
      builderState.whereConds.push({
        logic: "AND",
        col: cols[1] || cols[0],
        op: defaultOp,
        val: "",
        val2: "",
      });
      renderGuidedBuilder();
    });

    document.getElementById("whereCondList").addEventListener("input", (e) => {
      const row = e.target.closest("[data-widx]");
      if (!row) return;
      const idx = Number(row.dataset.widx);
      const field = e.target.dataset.wfield;
      if (field && builderState.whereConds[idx]) {
        builderState.whereConds[idx][field] = e.target.value;
        updateGuidedSqlPreview();
      }
    });

    document.getElementById("whereCondList").addEventListener("change", (e) => {
      const row = e.target.closest("[data-widx]");
      if (!row) return;
      const idx = Number(row.dataset.widx);
      const field = e.target.dataset.wfield;
      if (field && builderState.whereConds[idx]) {
        builderState.whereConds[idx][field] = e.target.value;
        if (field === "op") renderGuidedBuilder();
        else updateGuidedSqlPreview();
      }
    });

    document.getElementById("whereCondList").addEventListener("click", (e) => {
      const del = e.target.closest("[data-wdel]");
      if (!del) return;
      window.GameSFX.click();
      builderState.whereConds.splice(Number(del.dataset.wdel), 1);
      renderGuidedBuilder();
    });

    document.getElementById("whereQuickVals").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-quick-val]");
      if (!chip || builderState.whereConds.length === 0) return;
      window.GameSFX.click();
      const last = builderState.whereConds[builderState.whereConds.length - 1];
      const v = chip.dataset.quickVal;
      if (v.includes(" AND ") && last.op === "BETWEEN") {
        const [a, b] = v.split(" AND ");
        last.val = a.trim();
        last.val2 = b.trim();
      } else {
        last.val = v;
      }
      renderGuidedBuilder();
    });

    // Guided GROUP BY & HAVING
    document.getElementById("chkUseGroup").addEventListener("change", (e) => {
      builderState.useGroup = e.target.checked;
      renderGuidedBuilder();
    });
    document.getElementById("selGroupCol").addEventListener("change", (e) => {
      builderState.groupCol = e.target.value;
      renderGuidedBuilder();
    });
    document.getElementById("selAggFn").addEventListener("change", (e) => {
      builderState.aggFn = e.target.value;
      renderGuidedBuilder();
    });
    document.getElementById("selAggCol").addEventListener("change", (e) => {
      builderState.aggCol = e.target.value;
      renderGuidedBuilder();
    });
    document.getElementById("chkUseHaving").addEventListener("change", (e) => {
      builderState.useHaving = e.target.checked;
      updateGuidedSqlPreview();
    });
    document.getElementById("selHavingOp").addEventListener("change", (e) => {
      builderState.havingOp = e.target.value;
      updateGuidedSqlPreview();
    });
    document.getElementById("inpHavingVal").addEventListener("input", (e) => {
      builderState.havingVal = e.target.value;
      updateGuidedSqlPreview();
    });

    // Guided ORDER BY
    document.getElementById("chkUseOrder").addEventListener("change", (e) => {
      builderState.useOrder = e.target.checked;
      renderGuidedBuilder();
    });
    document.getElementById("selOrderCol").addEventListener("change", (e) => {
      builderState.orderCol = e.target.value;
      updateGuidedSqlPreview();
    });
    document.getElementById("selOrderDir").addEventListener("change", (e) => {
      builderState.orderDir = e.target.value;
      updateGuidedSqlPreview();
    });

    // Code mode helpers
    document.getElementById("codeColQuickInsert").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-code-ins]");
      if (!btn) return;
      const ta = document.getElementById("sqlCodeInput");
      const tok = btn.dataset.codeIns;
      const start = ta.selectionStart || ta.value.length;
      ta.value = ta.value.slice(0, start) + tok + ta.value.slice(ta.selectionEnd || start);
      ta.focus();
    });

    document.getElementById("sqlCodeInput").addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        runCurrentSql();
      } else if (e.key.length === 1) {
        usedHandTyped = true;
      }
    });

    document.getElementById("btnRunSql").addEventListener("click", () => {
      if (state.preferredMode !== "code") {
        if (!builderState.hasSelect) {
          runCurrentSql("");
          return;
        }
        if (!builderState.useGroup && !builderState.selectAll && builderState.selectedCols.length === 0) {
          const bar = document.getElementById("miuwaBar");
          bar.className = "miuwa-bar err";
          bar.style.display = "flex";
          window.GameSFX.error();
          document.getElementById("miuwaBarText").textContent = "Miu Wa 提示：加咗 SELECT 之後，記得點選最少 1 個欄位（或者 * 全部欄位）呀！";
          return;
        }
        if (!builderState.hasFrom || !builderState.selectedTable) {
          const bar = document.getElementById("miuwaBar");
          bar.className = "miuwa-bar err";
          bar.style.display = "flex";
          window.GameSFX.error();
          document.getElementById("miuwaBarText").textContent = "Miu Wa 提示：漏咗 FROM 同數據表名！請按「＋ 加入 FROM」再揀本案嘅數據表！";
          return;
        }
      }
      runCurrentSql();
    });
    document.getElementById("btnResetQuery").addEventListener("click", () => {
      if (!currentCase) return;
      window.GameSFX.click();
      initGuidedBuilderForCase(currentCase);
      renderGuidedBuilder();
      document.getElementById("sqlCodeInput").value = "";
    });

    // Phase 3: Accusation controls
    document.getElementById("btnBackToInv").addEventListener("click", () => switchView("investigate"));
    document.getElementById("btnAccuseConfirm").addEventListener("click", triggerAccusation);

    // Victory Modal
    document.getElementById("modalBtnClose").addEventListener("click", () => {
      document.getElementById("victoryModal").classList.remove("open");
    });
    document.getElementById("modalBtnCert").addEventListener("click", () => {
      document.getElementById("victoryModal").classList.remove("open");
      switchView("handbook");
    });
    document.getElementById("modalBtnNext").addEventListener("click", () => {
      document.getElementById("victoryModal").classList.remove("open");
      if (currentCase && currentCase.isRandom) {
        startCaseStoryPhase(window.RandomCaseGenerator.generateCase(currentCase.difficulty || 1, null), false);
      } else if (currentCase) {
        const nextStory = window.STORY_CASES.find((c) => c.chapter === currentCase.chapter + 1);
        if (nextStory) startCaseStoryPhase(nextStory, false);
        else switchView("random");
      }
    });

    // Handbook profile & save actions
    const updateHbProfile = async () => {
      state.profile.name = document.getElementById("hbStuName").value.trim() || "見習探員";
      state.profile.className = document.getElementById("hbStuClass").value;
      state.profile.studentNo = document.getElementById("hbStuNo").value.trim();
      state.onboarded = true;
      window.GameStorage.save(state);
      renderHudAndTitle();
      document.getElementById("certPreviewImg").src = await window.GameStorage.generateCertificateDataUrl(state);
    };
    document.getElementById("hbStuName").addEventListener("change", updateHbProfile);
    document.getElementById("hbStuClass").addEventListener("change", updateHbProfile);
    document.getElementById("hbStuNo").addEventListener("change", updateHbProfile);

    document.getElementById("btnGenSaveCode").addEventListener("click", () => {
      const code = window.GameStorage.encodeSaveCode(state);
      const box = document.getElementById("saveCodeBox");
      box.value = code;
      box.select();
      navigator.clipboard && navigator.clipboard.writeText(code).catch(() => {});
      document.getElementById("saveStatusMsg").textContent = "✅ 已產生並複製偵探存檔碼！";
    });

    document.getElementById("btnCopySaveLink").addEventListener("click", () => {
      const code = window.GameStorage.encodeSaveCode(state);
      const url = `${window.location.origin}${window.location.pathname}#save=${encodeURIComponent(code)}`;
      document.getElementById("saveCodeBox").value = url;
      navigator.clipboard && navigator.clipboard.writeText(url).catch(() => {});
      document.getElementById("saveStatusMsg").textContent = "✅ 已複製免登入跨機連結！";
    });

    document.getElementById("btnRestoreSaveCode").addEventListener("click", () => {
      let raw = document.getElementById("saveCodeBox").value.trim();
      if (raw.includes("#save=")) raw = decodeURIComponent(raw.split("#save=")[1]);
      try {
        state = window.GameStorage.decodeSaveCode(raw);
        renderHudAndTitle();
        renderStoryList();
        renderHandbook();
        document.getElementById("saveStatusMsg").textContent = `🎉 已還原「${state.profile.name} (${state.profile.className})」進度！`;
      } catch (err) {
        document.getElementById("saveStatusMsg").textContent = `❌ 還原失敗：${err.message}`;
      }
    });

    document.getElementById("btnExportJson").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `SES_SQL_Detective_${state.profile.className}_${state.profile.name}.json`;
      a.click();
    });

    document.getElementById("inputImportJson").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          window.GameStorage.save(parsed);
          state = window.GameStorage.load();
          renderHudAndTitle();
          renderStoryList();
          renderHandbook();
          document.getElementById("saveStatusMsg").textContent = "🎉 JSON 存檔匯入成功！";
        } catch {
          document.getElementById("saveStatusMsg").textContent = "❌ 無效嘅 JSON 存檔檔！";
        }
      };
      reader.readAsText(file);
    });

    document.getElementById("btnResetAll").addEventListener("click", () => {
      if (confirm("確定要清除全部本機破案紀錄與徽章？")) {
        state = window.GameStorage.reset();
        renderHudAndTitle();
        renderStoryList();
        renderHandbook();
        document.getElementById("saveStatusMsg").textContent = "🗑️ 已重置本機進度。";
      }
    });

    document.getElementById("btnDownloadCert").addEventListener("click", async () => {
      const url = await window.GameStorage.generateCertificateDataUrl(state);
      const a = document.createElement("a");
      a.href = url;
      a.download = `慈幼SQL偵探榮譽證書_${state.profile.className}_${state.profile.name}.png`;
      a.click();
    });

    // VIP Family/Colleague Story Tour Mode (?mode=story) — completely hidden on normal student URL!
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("mode") === "story" || window.location.hash.toLowerCase() === "#story") {
      storyTourMode = true;
    }
    syncStoryTourUi();

    const hudStoryPill = document.getElementById("hudStoryTourPill");
    if (hudStoryPill) {
      hudStoryPill.addEventListener("click", () => {
        if (confirm("要退出「🐱 親友觀光模式」並返回正常中三 SQL 訓練模式嗎？")) {
          storyTourMode = false;
          syncStoryTourUi();
        }
      });
    }

    const btnAutoSql = document.getElementById("btnMiuwaAutoSql");
    if (btnAutoSql) {
      btnAutoSql.addEventListener("click", () => {
        if (!currentCase) return;
        usedAutoTour = true;
        applyInputMode("code");
        document.getElementById("sqlCodeInput").value = currentCase.sampleSolution;
        runCurrentSql(currentCase.sampleSolution);
        const barImg = document.getElementById("miuwaBarImg");
        const barText = document.getElementById("miuwaBarText");
        setMentorPortrait(barImg, "miuwa", "hacker");
        barText.textContent = "🐱 親友觀光代查完成！呢句就係破案 SQL 證據——快啲撳左邊「👉 鎖定真兇 — 去指證！」睇大結局啦喵！（觀光模式不計 S 級／徽章）";
      });
    }

    const btnTeacherTour = document.getElementById("btnTeacherStoryTour");
    if (btnTeacherTour) {
      btnTeacherTour.addEventListener("click", () => {
        window.GameSFX.click();
        storyTourMode = !storyTourMode;
        syncStoryTourUi();
      });
    }

    const btnCopyTour = document.getElementById("btnCopyStoryTourLink");
    if (btnCopyTour) {
      btnCopyTour.addEventListener("click", async () => {
        const base = window.location.origin + window.location.pathname;
        const link = `${base}?mode=story`;
        try {
          await navigator.clipboard.writeText(link);
          btnCopyTour.textContent = "✅ 已複製親友觀光連結！";
          setTimeout(() => { btnCopyTour.textContent = "📋 複製親友觀光連結 (?mode=story)"; }, 2200);
        } catch {
          window.prompt("複製以下親友觀光專用連結送畀細佬／朋友：", link);
        }
      });
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function escapeAttr(s) {
    return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  }

  document.addEventListener("DOMContentLoaded", init);
})();
