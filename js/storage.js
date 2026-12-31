/**
 * ============================================================
 * 《慈幼 SQL 偵探》進度儲存、跨裝置存檔碼與【深色燙金版】破案證書
 * ============================================================
 * - 方案 A：localStorage 自動存檔
 * - 方案 B：偵探存檔碼 (SES1-...) + JSON 匯出/匯入 + 免登入跨機連結
 * - 全新升級：1200×760 深色燙金榮譽證書，印上 Ivan Sir & Miu Wa 頭像
 *   以及完整 10 枚成就徽章牆（已解鎖閃金章 / 未解鎖暗金輪廓）！
 */

window.GameStorage = (function () {
  const STORAGE_KEY = "ses_sql_detective_save_v2";
  const LEGACY_KEY = "ses_sql_detective_save_v1";

  function createDefaultState() {
    return {
      v: 2,
      onboarded: false,
      theme: "dark", // "dark" | "paper"
      sfx: true,
      profile: {
        name: "見習探員",
        className: "3A",
        studentNo: "",
      },
      xp: 0,
      storyProgress: {},
      randomHistory: [],
      badges: [],
      skillsMastered: [],
      preferredMode: "guided", // "guided" | "code"
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return {
        ...createDefaultState(),
        ...parsed,
        profile: { ...createDefaultState().profile, ...(parsed.profile || {}) },
        storyProgress: parsed.storyProgress || {},
        randomHistory: Array.isArray(parsed.randomHistory) ? parsed.randomHistory : [],
        badges: Array.isArray(parsed.badges) ? parsed.badges : [],
        skillsMastered: Array.isArray(parsed.skillsMastered) ? parsed.skillsMastered : [],
      };
    } catch {
      return createDefaultState();
    }
  }

  function save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }

  function reset() {
    const fresh = createDefaultState();
    save(fresh);
    return fresh;
  }

  function getRankInfo(xp) {
    const ranks = window.GAME_CONFIG.ranks;
    let current = ranks[0];
    let next = null;
    for (let i = 0; i < ranks.length; i++) {
      if (xp >= ranks[i].minXp) {
        current = ranks[i];
        next = ranks[i + 1] || null;
      }
    }
    return { current, next };
  }

  function recordSolve(state, payload) {
    const {
      caseObj,
      rank,
      queries,
      handTyped,
      usedHint,
      featuresUsed,
      lastSql,
      usedCustomSeed,
      culpritDisplayName,
    } = payload;

    const now = new Date().toISOString().slice(0, 16).replace("T", " ");
    const rankWeight = { S: 3, A: 2, B: 1 };
    let xpGained = 0;

    if (caseObj.isRandom) {
      const existing = state.randomHistory.find((h) => h.id === caseObj.id);
      if (!existing) {
        xpGained = caseObj.xpReward + (rank === "S" ? 40 : rank === "A" ? 20 : 0) + (handTyped ? 25 : 0);
        state.randomHistory.unshift({
          id: caseObj.id,
          seed: caseObj.seedCode,
          level: caseObj.difficulty,
          title: caseObj.title,
          culpritName: culpritDisplayName,
          rank,
          queries,
          handTyped,
          solvedAt: now,
          lastSql,
        });
        if (state.randomHistory.length > 50) state.randomHistory.length = 50;
      } else {
        if ((rankWeight[rank] || 0) > (rankWeight[existing.rank] || 0)) {
          existing.rank = rank;
          existing.queries = queries;
          existing.solvedAt = now;
          xpGained = 25;
        } else {
          xpGained = 10;
        }
      }
    } else {
      const prev = state.storyProgress[caseObj.id];
      if (!prev) {
        xpGained = caseObj.xpReward + (rank === "S" ? 40 : rank === "A" ? 20 : 0) + (handTyped ? 25 : 0);
        state.storyProgress[caseObj.id] = {
          rank,
          queries,
          handTyped,
          noHint: !usedHint,
          solvedAt: now,
          lastSql,
        };
      } else {
        if ((rankWeight[rank] || 0) > (rankWeight[prev.rank] || 0)) {
          prev.rank = rank;
          prev.queries = Math.min(prev.queries, queries);
          prev.solvedAt = now;
          xpGained = 30;
        } else {
          xpGained = 10;
        }
        if (handTyped) prev.handTyped = true;
        if (!usedHint) prev.noHint = true;
        prev.lastSql = lastSql;
      }
    }

    state.xp += xpGained;

    const skillSet = new Set(state.skillsMastered);
    (caseObj.targetSkills || []).forEach((s) => skillSet.add(s));
    (featuresUsed || []).forEach((s) => skillSet.add(s));
    state.skillsMastered = Array.from(skillSet);

    const newBadges = [];
    const unlock = (badgeId) => {
      if (!state.badges.includes(badgeId)) {
        state.badges.push(badgeId);
        newBadges.push(badgeId);
      }
    };

    unlock("first_case");
    if (rank === "S") unlock("s_rank");
    if (handTyped) unlock("hand_typed");
    if (!usedHint) unlock("no_hint");
    const coreLessonsDone = ["story-1", "story-2", "story-3", "story-4", "story-5"].every((id) => Boolean(state.storyProgress[id]));
    if (coreLessonsDone) unlock("story_master");
    if (state.randomHistory.length >= 3) unlock("random_3");
    if (caseObj.isRandom && caseObj.difficulty >= 4) unlock("random_lv4");
    if ((featuresUsed || []).includes("GROUP BY")) unlock("group_pro");
    if ((featuresUsed || []).includes("LIKE")) unlock("like_pro");
    if (usedCustomSeed) unlock("seed_player");

    save(state);
    return { xpGained, newBadges };
  }

  function encodeSaveCode(state) {
    const compact = {
      v: 2,
      p: [state.profile.name, state.profile.className, state.profile.studentNo],
      x: state.xp,
      s: state.storyProgress,
      r: state.randomHistory.slice(0, 15).map((h) => [
        h.seed,
        h.level,
        h.title,
        h.culpritName,
        h.rank,
        h.queries,
        h.solvedAt,
      ]),
      b: state.badges,
      k: state.skillsMastered,
    };
    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    const b64 = btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return "SES1-" + b64;
  }

  function decodeSaveCode(code) {
    const clean = (code || "").trim();
    if (!clean.startsWith("SES1-")) {
      throw new Error("存檔碼格式不正確，應以 SES1- 開頭！");
    }
    const b64 = clean.slice(5).replace(/-/g, "+").replace(/_/g, "/");
    const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
    const bin = atob(b64 + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    const c = JSON.parse(json);

    const restored = createDefaultState();
    restored.onboarded = true;
    if (Array.isArray(c.p)) {
      restored.profile.name = c.p[0] || "見習探員";
      restored.profile.className = c.p[1] || "3A";
      restored.profile.studentNo = c.p[2] || "";
    }
    restored.xp = Number(c.x) || 0;
    restored.storyProgress = c.s || {};
    restored.randomHistory = Array.isArray(c.r)
      ? c.r.map((arr) => ({
          id: `random-${arr[0]}-lv${arr[1]}`,
          seed: arr[0],
          level: arr[1],
          title: arr[2],
          culpritName: arr[3],
          rank: arr[4],
          queries: arr[5],
          solvedAt: arr[6],
        }))
      : [];
    restored.badges = Array.isArray(c.b) ? c.b : [];
    restored.skillsMastered = Array.isArray(c.k) ? c.k : [];
    save(restored);
    return restored;
  }

  // Helper to safely load & cache an image for instant Canvas compositing
  const _imgCache = {};
  function loadImageSafe(src) {
    if (_imgCache[src]) return Promise.resolve(_imgCache[src]);
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        _imgCache[src] = img;
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCircularPortrait(ctx, img, cx, cy, r, ringColor) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = "#182542";
    ctx.fill();
    ctx.clip();
    if (img) {
      const size = Math.min(img.width, img.height);
      const sx = (img.width - size) / 2;
      const sy = (img.height - size) / 2;
      ctx.drawImage(img, sx, sy, size, size, cx - r, cy - r, r * 2, r * 2);
    }
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Draw custom crisp vector badge emblem (ZERO blurry/tofu emojis!)
  function drawVectorBadgeIcon(ctx, badgeId, cx, cy, unlocked) {
    ctx.save();
    ctx.translate(cx, cy);
    const strokeMain = unlocked ? "#0b1324" : "#475569";
    const fillAccent = unlocked ? "#fef08a" : "#334155";
    ctx.strokeStyle = strokeMain;
    ctx.fillStyle = strokeMain;
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    switch (badgeId) {
      case "first_case": // Magnifying glass
        ctx.beginPath();
        ctx.arc(-3, -3, 9, 0, Math.PI * 2);
        ctx.fillStyle = unlocked ? "#bae6fd" : "#1e293b";
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(4, 4);
        ctx.lineTo(12, 12);
        ctx.lineWidth = 3.6;
        ctx.stroke();
        break;
      case "s_rank": // Crisp 5-point Star
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 13 : 5.5;
          const a = (Math.PI / 5) * i - Math.PI / 2;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fillStyle = fillAccent;
        ctx.fill();
        ctx.stroke();
        break;
      case "hand_typed": // Keyboard icon
        drawRoundedRect(ctx, -14, -9, 28, 18, 3);
        ctx.fillStyle = fillAccent;
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = strokeMain;
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 4; c++) {
            ctx.fillRect(-10 + c * 5.5, -5 + r * 5, 3.5, 3);
          }
        }
        ctx.fillRect(-7, 4.5, 14, 2.5);
        break;
      case "story_master": // Graduation mortarboard
        ctx.beginPath();
        ctx.moveTo(0, -11);
        ctx.lineTo(15, -4);
        ctx.lineTo(0, 3);
        ctx.lineTo(-15, -4);
        ctx.closePath();
        ctx.fillStyle = strokeMain;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(-8, 8);
        ctx.quadraticCurveTo(0, 13, 8, 8);
        ctx.lineTo(8, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(13, -3);
        ctx.lineTo(13, 8);
        ctx.stroke();
        break;
      case "random_3": // Case folder
        ctx.beginPath();
        ctx.moveTo(-13, -9);
        ctx.lineTo(-4, -9);
        ctx.lineTo(-1, -5);
        ctx.lineTo(13, -5);
        ctx.lineTo(13, 10);
        ctx.lineTo(-13, 10);
        ctx.closePath();
        ctx.fillStyle = fillAccent;
        ctx.fill();
        ctx.stroke();
        break;
      case "random_lv4": // Royal Crown
        ctx.beginPath();
        ctx.moveTo(-13, 8);
        ctx.lineTo(-15, -6);
        ctx.lineTo(-6, 1);
        ctx.lineTo(0, -10);
        ctx.lineTo(6, 1);
        ctx.lineTo(15, -6);
        ctx.lineTo(13, 8);
        ctx.closePath();
        ctx.fillStyle = fillAccent;
        ctx.fill();
        ctx.stroke();
        break;
      case "group_pro": // Rising Bar Chart
        ctx.fillStyle = strokeMain;
        ctx.fillRect(-12, 2, 5, 9);
        ctx.fillRect(-3, -4, 5, 15);
        ctx.fillRect(6, -10, 5, 21);
        ctx.beginPath();
        ctx.moveTo(-14, 11);
        ctx.lineTo(14, 11);
        ctx.stroke();
        break;
      case "like_pro": // Cipher Key
        ctx.beginPath();
        ctx.arc(-6, 0, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = fillAccent;
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(1, 0);
        ctx.lineTo(14, 0);
        ctx.moveTo(9, 0);
        ctx.lineTo(9, 5);
        ctx.moveTo(13, 0);
        ctx.lineTo(13, 4);
        ctx.stroke();
        break;
      case "seed_player": // Flag
        ctx.beginPath();
        ctx.moveTo(-9, 12);
        ctx.lineTo(-9, -11);
        ctx.lineTo(11, -6);
        ctx.lineTo(-9, 1);
        ctx.fillStyle = fillAccent;
        ctx.fill();
        ctx.stroke();
        break;
      default: // Lightbulb (no_hint)
        ctx.beginPath();
        ctx.arc(0, -3, 8.5, Math.PI * 0.75, Math.PI * 0.25, false);
        ctx.lineTo(4, 7);
        ctx.lineTo(-4, 7);
        ctx.closePath();
        ctx.fillStyle = fillAccent;
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-4, 11);
        ctx.lineTo(4, 11);
        ctx.stroke();
        break;
    }
    ctx.restore();
  }

  // Draw custom-shaped metallic emblem frame matching each badge's own silhouette (NOT uniform circles!)
  function drawCustomShapedFrame(ctx, badgeId, cx, cy, r, unlocked) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();

    switch (badgeId) {
      case "s_rank": // 5-Point Star Crest
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 === 0 ? r + 3 : r * 0.48;
          const a = (Math.PI / 5) * i - Math.PI / 2;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        break;
      case "hand_typed": // Rounded Keycap Square
        drawRoundedRect(ctx, -r, -r * 0.85, r * 2, r * 1.7, 8);
        break;
      case "story_master": // Diamond Crest
        ctx.moveTo(0, -r - 3);
        ctx.lineTo(r + 3, 0);
        ctx.lineTo(0, r + 3);
        ctx.lineTo(-r - 3, 0);
        ctx.closePath();
        break;
      case "random_3": // Folder Silhouette
        ctx.moveTo(-r, -r * 0.8);
        ctx.lineTo(-r * 0.25, -r * 0.8);
        ctx.lineTo(0, -r * 0.45);
        ctx.lineTo(r, -r * 0.45);
        ctx.lineTo(r, r * 0.82);
        ctx.lineTo(-r, r * 0.82);
        ctx.closePath();
        break;
      case "random_lv4": // Royal Shield Crest
        ctx.moveTo(0, -r - 2);
        ctx.lineTo(r, -r * 0.6);
        ctx.lineTo(r * 0.88, r * 0.25);
        ctx.quadraticCurveTo(r * 0.5, r * 0.9, 0, r + 3);
        ctx.quadraticCurveTo(-r * 0.5, r * 0.9, -r * 0.88, r * 0.25);
        ctx.lineTo(-r, -r * 0.6);
        ctx.closePath();
        break;
      case "group_pro": // Hexagon
      case "like_pro": // Octagon
        const sides = badgeId === "group_pro" ? 6 : 8;
        for (let i = 0; i < sides; i++) {
          const a = (Math.PI * 2 / sides) * i - Math.PI / 2;
          if (i === 0) ctx.moveTo(Math.cos(a) * (r + 1), Math.sin(a) * (r + 1));
          else ctx.lineTo(Math.cos(a) * (r + 1), Math.sin(a) * (r + 1));
        }
        ctx.closePath();
        break;
      case "seed_player": // Pennant Banner
        ctx.moveTo(-r * 0.9, -r * 0.85);
        ctx.lineTo(r * 0.9, -r * 0.85);
        ctx.lineTo(r * 0.9, r * 0.45);
        ctx.lineTo(0, r + 2);
        ctx.lineTo(-r * 0.9, r * 0.45);
        ctx.closePath();
        break;
      case "no_hint": // Radiant Crystal
        ctx.moveTo(0, -r - 3);
        ctx.lineTo(r * 0.78, -r * 0.35);
        ctx.lineTo(r * 0.78, r * 0.45);
        ctx.lineTo(0, r + 3);
        ctx.lineTo(-r * 0.78, r * 0.45);
        ctx.lineTo(-r * 0.78, -r * 0.35);
        ctx.closePath();
        break;
      default: // first_case: Magnifying Scalloped Lens Frame
        const pts = 12;
        for (let i = 0; i < pts * 2; i++) {
          const rad = i % 2 === 0 ? r + 1 : r - 2.5;
          const a = (Math.PI / pts) * i;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        break;
    }

    if (unlocked) {
      const g = ctx.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, "#fef08a");
      g.addColorStop(0.45, "#f59e0b");
      g.addColorStop(1, "#b45309");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = "#fef9c3";
      ctx.lineWidth = 1.8;
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(30, 41, 59, 0.72)";
      ctx.fill();
      ctx.strokeStyle = "rgba(100, 116, 139, 0.35)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Draw ornate gold/etched metallic medallion frame (for Overall S/A/B seal)
  function drawMedallionSeal(ctx, cx, cy, r, unlocked) {
    ctx.save();
    // Outer scalloped/starburst rim
    const points = 16;
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const rad = i % 2 === 0 ? r : r - 3.2;
      const a = (Math.PI / points) * i;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    if (unlocked) {
      const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      g.addColorStop(0, "#fef08a");
      g.addColorStop(0.45, "#f59e0b");
      g.addColorStop(1, "#b45309");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = "#fef9c3";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(30, 41, 59, 0.75)";
      ctx.fill();
      ctx.strokeStyle = "rgba(100, 116, 139, 0.35)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Inner coin ring
    ctx.beginPath();
    ctx.arc(cx, cy, r - 6, 0, Math.PI * 2);
    ctx.strokeStyle = unlocked ? "rgba(255,255,255,0.65)" : "rgba(100,116,139,0.25)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  // Draw Detective Bureau Shield Crest Logo (replaces cheap flat seal)
  function drawBureauCrest(ctx, cx, cy, scale = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Laurel / Starburst backing
    const g = ctx.createLinearGradient(-46, -46, 46, 46);
    g.addColorStop(0, "#fef08a");
    g.addColorStop(0.5, "#f59e0b");
    g.addColorStop(1, "#92400e");

    // Ribbon tails
    ctx.beginPath();
    ctx.moveTo(-26, 26);
    ctx.lineTo(-42, 54);
    ctx.lineTo(-22, 48);
    ctx.lineTo(-10, 58);
    ctx.lineTo(-6, 30);
    ctx.closePath();
    ctx.fillStyle = "#b91c1c";
    ctx.fill();
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(26, 26);
    ctx.lineTo(42, 54);
    ctx.lineTo(22, 48);
    ctx.lineTo(10, 58);
    ctx.lineTo(6, 30);
    ctx.closePath();
    ctx.fillStyle = "#b91c1c";
    ctx.fill();
    ctx.stroke();

    // Outer metallic shield
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.lineTo(36, -32);
    ctx.lineTo(32, 6);
    ctx.quadraticCurveTo(24, 34, 0, 44);
    ctx.quadraticCurveTo(-24, 34, -32, 6);
    ctx.lineTo(-36, -32);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "#fef9c3";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Inner dark navy shield
    ctx.beginPath();
    ctx.moveTo(0, -35);
    ctx.lineTo(27, -25);
    ctx.lineTo(24, 4);
    ctx.quadraticCurveTo(18, 25, 0, 34);
    ctx.quadraticCurveTo(-18, 25, -24, 4);
    ctx.lineTo(-27, -25);
    ctx.closePath();
    ctx.fillStyle = "#0b1730";
    ctx.fill();
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Text inside shield
    ctx.textAlign = "center";
    ctx.fillStyle = "#fde68a";
    ctx.font = "900 13px Consolas, sans-serif";
    ctx.fillText("SES 414", 0, -10);
    ctx.fillStyle = "#38bdf8";
    ctx.font = "900 17px Consolas, sans-serif";
    ctx.fillText("SQL", 0, 9);
    ctx.fillStyle = "#fef08a";
    ctx.font = "bold 9px 'Noto Sans TC', sans-serif";
    ctx.fillText("CERTIFIED", 0, 22);

    ctx.restore();
  }

  // Async Dark-Gold Foil Honors Certificate PNG with Ivan Sir, Miu Wa, Shield Crest & ALL 10 Vector Gold Badges!
  async function generateCertificateDataUrl(state) {
    const [ivanImg, miuImg] = await Promise.all([
      loadImageSafe(window.GAME_CONFIG.mentors.ivansir.avatar),
      loadImageSafe(window.GAME_CONFIG.mentors.miuwa.avatar),
    ]);

    const W = 1200;
    const H = 780;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // 1. Rich Midnight Detective Radial Background
    const bgGrad = ctx.createRadialGradient(W / 2, 180, 80, W / 2, H / 2, 760);
    bgGrad.addColorStop(0, "#172b52");
    bgGrad.addColorStop(0.55, "#0d182e");
    bgGrad.addColorStop(1, "#070c18");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle geometric tech grid watermark
    ctx.strokeStyle = "rgba(56, 189, 248, 0.05)";
    ctx.lineWidth = 1;
    for (let x = 40; x < W; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 40; y < H; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // 2. Metallic Gold Foil Double Border + Corner Ornaments
    const goldGrad = ctx.createLinearGradient(0, 0, W, H);
    goldGrad.addColorStop(0, "#fde68a");
    goldGrad.addColorStop(0.35, "#f59e0b");
    goldGrad.addColorStop(0.65, "#fef08a");
    goldGrad.addColorStop(1, "#b45309");

    drawRoundedRect(ctx, 22, 22, W - 44, H - 44, 18);
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 5;
    ctx.stroke();

    drawRoundedRect(ctx, 36, 36, W - 72, H - 72, 12);
    ctx.strokeStyle = "rgba(251, 191, 36, 0.45)";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    const corners = [
      [48, 48, 1, 1],
      [W - 48, 48, -1, 1],
      [48, H - 48, 1, -1],
      [W - 48, H - 48, -1, -1],
    ];
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 3.5;
    corners.forEach(([cx, cy, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * 26);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * 26, cy);
      ctx.stroke();
    });

    // 3. Header with Ivan Sir (Left) & Miu Wa (Right) Medallions
    drawCircularPortrait(ctx, ivanImg, 130, 128, 52, goldGrad);
    drawCircularPortrait(ctx, miuImg, W - 130, 128, 52, goldGrad);

    ctx.textAlign = "center";
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 14px 'Noto Sans TC', 'Microsoft JhengHei', sans-serif";
    ctx.fillText(window.GAME_CONFIG.mentors.ivansir.name, 130, 200);
    ctx.fillText(window.GAME_CONFIG.mentors.miuwa.name, W - 130, 200);

    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 16px Consolas, 'Noto Sans TC', sans-serif";
    ctx.fillText("SALESIAN ENGLISH SCHOOL • 414 INNOVATION CORNER", W / 2, 86);

    ctx.fillStyle = goldGrad;
    ctx.font = "900 40px 'Noto Sans TC', 'Microsoft JhengHei', sans-serif";
    ctx.fillText("慈幼 SQL 偵探局・榮譽破案證書", W / 2, 138);

    ctx.strokeStyle = "rgba(251, 191, 36, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(220, 162);
    ctx.lineTo(W - 220, 162);
    ctx.stroke();

    // 4. Detective Identity & Overall Rank Seal
    const rankInfo = getRankInfo(state.xp);
    const storyCount = Object.keys(state.storyProgress).length;
    const randomCount = state.randomHistory.length;
    const totalCases = storyCount + randomCount;
    const sRanks =
      Object.values(state.storyProgress).filter((p) => p.rank === "S").length +
      state.randomHistory.filter((h) => h.rank === "S").length;

    const overallGrade = sRanks >= 3 || storyCount >= 5 ? "S" : totalCases >= 2 ? "A" : totalCases >= 1 ? "B" : "—";

    drawRoundedRect(ctx, 72, 218, W - 144, 126, 14);
    ctx.fillStyle = "rgba(255, 255, 255, 0.045)";
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 15px 'Noto Sans TC', sans-serif";
    ctx.fillText("特聘中三偵探", 104, 248);

    const stuLabel = `${state.profile.name || "見習探員"}`;
    const classTag = `${state.profile.className || "3A"}${state.profile.studentNo ? "  #" + state.profile.studentNo : ""}`;
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 32px 'Noto Sans TC', 'Microsoft JhengHei', sans-serif";
    ctx.fillText(stuLabel, 104, 288);

    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 20px 'Noto Sans TC', sans-serif";
    ctx.fillText(`班別：${classTag}   ｜   稱號：${rankInfo.current.title}（${state.xp} XP）`, 104, 324);

    const miniStats = [
      { l: "主線案件", v: `${storyCount}/${window.STORY_CASES.length}` },
      { l: "隨機懸案", v: `${randomCount} 宗` },
      { l: "S 級評價", v: `${sRanks} 次` },
    ];
    miniStats.forEach((ms, i) => {
      const bx = 685 + i * 110;
      drawRoundedRect(ctx, bx, 238, 98, 84, 10);
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.fill();
      ctx.strokeStyle = "rgba(251, 191, 36, 0.4)";
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#fbbf24";
      ctx.font = "900 24px 'Noto Sans TC', sans-serif";
      ctx.fillText(ms.v, bx + 49, 280);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "bold 13px 'Noto Sans TC', sans-serif";
      ctx.fillText(ms.l, bx + 49, 308);
    });

    // Overall Gold Rank Medallion
    drawMedallionSeal(ctx, 1062, 280, 44, overallGrade !== "—");
    ctx.fillStyle = overallGrade !== "—" ? "#090f1d" : "#94a3b8";
    ctx.textAlign = "center";
    ctx.font = "900 38px 'Noto Sans TC', sans-serif";
    ctx.fillText(overallGrade, 1062, 293);

    // 5. FULL 10-BADGE METALLIC VECTOR MEDALLION WALL
    ctx.textAlign = "left";
    ctx.fillStyle = "#fbbf24";
    ctx.font = "900 19px 'Noto Sans TC', sans-serif";
    ctx.fillText(`偵探榮譽勳章牆（已解鎖 ${state.badges.length} / ${window.GAME_CONFIG.badges.length} 枚）`, 76, 384);

    const allBadges = window.GAME_CONFIG.badges;
    const cols = 5;
    const cellW = (W - 144 - (cols - 1) * 14) / cols;
    const cellH = 106;

    allBadges.forEach((b, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const bx = 72 + col * (cellW + 14);
      const by = 400 + row * (cellH + 12);
      const unlocked = state.badges.includes(b.id);

      drawRoundedRect(ctx, bx, by, cellW, cellH, 12);
      if (unlocked) {
        const bGrad = ctx.createLinearGradient(bx, by, bx, by + cellH);
        bGrad.addColorStop(0, "rgba(245, 158, 11, 0.22)");
        bGrad.addColorStop(1, "rgba(180, 83, 9, 0.08)");
        ctx.fillStyle = bGrad;
        ctx.fill();
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 1.8;
        ctx.stroke();
      } else {
        ctx.fillStyle = "rgba(15, 23, 42, 0.52)";
        ctx.fill();
        ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      drawCustomShapedFrame(ctx, b.id, bx + cellW / 2, by + 40, 26, unlocked);
      drawVectorBadgeIcon(ctx, b.id, bx + cellW / 2, by + 40, unlocked);

      ctx.textAlign = "center";
      ctx.fillStyle = unlocked ? "#fef3c7" : "#64748b";
      ctx.font = "bold 14px 'Noto Sans TC', sans-serif";
      ctx.fillText(b.name, bx + cellW / 2, by + 90);
    });

    // 6. Mastered SQL Skill Chips + Ornate Shield Bureau Crest
    ctx.textAlign = "left";
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 15px 'Noto Sans TC', sans-serif";
    ctx.fillText("已實戰掌握 SQL 語法：", 76, 658);

    const skills = state.skillsMastered.length > 0 ? state.skillsMastered.slice(0, 12) : ["SELECT", "FROM"];
    let sx = 246;
    let sy = 640;
    ctx.font = "bold 13px Consolas, monospace";
    skills.forEach((sk) => {
      const tw = ctx.measureText(sk).width + 18;
      if (sx + tw > W - 210) {
        sx = 246;
        sy += 28;
      }
      drawRoundedRect(ctx, sx, sy, tw, 24, 6);
      ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#bae6fd";
      ctx.textAlign = "center";
      ctx.fillText(sk, sx + tw / 2, sy + 16);
      sx += tw + 8;
    });

    ctx.textAlign = "left";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "14px 'Noto Sans TC', sans-serif";
    ctx.fillText(`簽發單位：慈幼英文學校・414 創科角 SQL 偵探局   ｜   累計破案：${totalCases} 宗`, 76, 720);
    ctx.fillText(`驗證日期：${new Date().toLocaleString("zh-HK")}`, 76, 742);

    // Ornate Gold Shield & Crimson Ribbon Bureau Crest
    drawBureauCrest(ctx, W - 126, 682, 1.08);

    return canvas.toDataURL("image/png");
  }

  return {
    load,
    save,
    reset,
    getRankInfo,
    recordSolve,
    encodeSaveCode,
    decodeSaveCode,
    generateCertificateDataUrl,
  };
})();
