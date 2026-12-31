/**
 * ============================================================
 * 《慈幼 SQL 偵探》AAA 級演出與互動模組
 * ============================================================
 * - 電影感開案片頭 (Case Title Card)
 * - Steam / PlayStation 風格獎盃解鎖彈窗 (Trophy Toast)
 * - 破案滿屏彩帶粒子 (Confetti Burst)
 * - 實景「點圖搜證」熱點資料 (414 創科角 / 食物部 / 學校正門)
 * - SQL 技能星座樹 (Skill Constellation)
 */

window.GameAAA = (function () {
  // ===== 1. Case Title Card Intro (1.5s Persona-style Slash) =====
  let introTimer = null;
  function showCaseIntro(caseObj, onDone) {
    const el = document.getElementById("caseIntroOverlay");
    if (!el) {
      if (onDone) onDone();
      return;
    }
    const sc = window.GAME_CONFIG.scenes[caseObj.scene] || window.GAME_CONFIG.scenes.room414;
    document.getElementById("introBgImg").src = sc.image;
    document.getElementById("introCaseCode").textContent = caseObj.isRandom
      ? `RANDOM CASE // SEED ${caseObj.seedCode} • LV.${caseObj.difficulty}`
      : `CASE 0${caseObj.chapter} // ${caseObj.lessonTag}`;
    document.getElementById("introCaseTitle").textContent = caseObj.title;
    document.getElementById("introSceneLabel").textContent = `📍 ${sc.name}`;

    clearTimeout(introTimer);
    el.classList.add("show");
    if (window.GameSFX) window.GameSFX.evidence();

    const done = () => {
      clearTimeout(introTimer);
      el.onclick = null;
      el.classList.remove("show");
      if (onDone) onDone();
    };
    el.onclick = done;
    introTimer = setTimeout(done, 1550);
  }

  // ===== 2. Steam / PlayStation Style Trophy Unlock Toast =====
  function showTrophyToasts(badgeIds) {
    const stack = document.getElementById("trophyToastStack");
    if (!stack || !badgeIds || badgeIds.length === 0) return;
    badgeIds.forEach((id, idx) => {
      const b = window.GAME_CONFIG.badges.find((x) => x.id === id);
      if (!b) return;
      setTimeout(() => {
        const toast = document.createElement("div");
        toast.className = "trophy-toast";
        toast.innerHTML = `
          <div class="trophy-icon">${b.icon}</div>
          <div>
            <div class="trophy-kicker">🏆 榮譽獎盃解鎖！</div>
            <div class="trophy-name">${b.name}</div>
            <div class="trophy-desc">${b.desc}</div>
          </div>`;
        stack.appendChild(toast);
        if (window.GameSFX) window.GameSFX.evidence();
        setTimeout(() => {
          toast.classList.add("hide");
          setTimeout(() => toast.remove(), 400);
        }, 3800);
      }, idx * 700);
    });
  }

  // ===== 3. Victory Confetti Burst (Lightweight Canvas) =====
  function fireConfetti() {
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:260;";
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    const colors = ["#fbbf24", "#38bdf8", "#f472b6", "#34d399", "#ef4444", "#ffffff"];
    const pieces = Array.from({ length: 85 }, () => ({
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * 0.32,
      vx: (Math.random() - 0.5) * 14,
      vy: -6 - Math.random() * 10,
      size: 6 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.25,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    let frame = 0;
    function step() {
      frame++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.34;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        ctx.restore();
      });
      if (frame < 110) requestAnimationFrame(step);
      else canvas.remove();
    }
    requestAnimationFrame(step);
  }

  // ===== 4. Point-and-Click Crime Scene Hotspots per Campus Scene =====
  const SCENE_HOTSPOTS = {
    room414: [
      { id: "r414_screen", x: 50, y: 44, label: "雙大螢幕終端", note: "螢幕仲停留喺數據庫介面，記低咗每個區域嘅出入紀錄！提示：留意 Zone 同 Action 欄位。" },
      { id: "r414_ceiling", x: 54, y: 20, label: "波浪紋智能燈帶", note: "414 創科角嘅智能感應器會自動記錄同學逗留時間（Hour / Time），任何改動都走唔甩！" },
      { id: "r414_desk", x: 38, y: 66, label: "創科角工作枱", note: "🐱 彩蛋發現！枱面留低咗幾條 Miu Wa 嘅貓毛，仲有一張寫住「記得試下 DISTINCT / ORDER BY DESC」嘅備忘紙！" },
    ],
    canteen: [
      { id: "cnt_sign", x: 58, y: 26, label: "慈幼食物部招牌", note: "食物部姨姨確認所有小息同午息交易都即時寫入電子落單系統，數量同金額絕對準確！" },
      { id: "cnt_fridge", x: 58, y: 54, label: "飲品與小食櫃枱", note: "櫃枱入面嘅限量燒賣盤已經空晒，收銀機列印出嘅大單金額超過普通小食好多！" },
      { id: "cnt_queue", x: 46, y: 74, label: "紅鏈排隊區地面", note: "🐱 彩蛋發現！紅鏈旁邊跌咗半張點心貼紙，提示你仔細檢查 Qty、Price 同 SUM(Amount)！" },
    ],
    frontgate: [
      { id: "fg_bridge", x: 82, y: 78, label: "青綠色行人天橋", note: "天橋扶手旁邊發現撕裂紙屑，上面隱約印有「414」字樣（好適合用 LIKE '%414%' 查！）。" },
      { id: "fg_gate", x: 56, y: 84, label: "慈幼校門拍卡位", note: "所有同學出入正門都要拍學生智能卡，Gate_Access 數據表完整記低晒 CardCode 同 AccessLevel！" },
      { id: "fg_bus", x: 18, y: 76, label: "校門外雙層巴士", note: "🐱 彩蛋發現！朝早返學人潮好急，難怪有人唔小心跌咗備忘字條喺天橋口！" },
    ],
    maryrock: [
      { id: "mr_grotto", x: 74, y: 46, label: "聖母岩光環燈", note: "夜晚嘅慈幼聖母岩寧靜莊嚴，附近庭園光線柔和，好適合靜心整理線索！" },
      { id: "mr_steps", x: 26, y: 82, label: "石階小徑", note: "石階旁邊留低咗幾片新鮮落葉同可疑腳印，似乎有人放學後行過呢度。" },
      { id: "mr_vines", x: 56, y: 20, label: "垂落花藤", note: "🐱 彩蛋發現！花藤下面竟然藏住張貓咪腳印備忘紙，Miu Wa 夜晚都鍾意嚟呢度散步喵！" },
    ],
  };

  // ===== 5. SQL Skill Constellation Nodes =====
  const SKILL_NODES = [
    { id: "L1", title: "第 1 課", label: "SELECT / DISTINCT", keys: ["SELECT", "DISTINCT"] },
    { id: "L2", title: "第 2 課", label: "WHERE / 運算子", keys: ["WHERE", ">=", "<>"] },
    { id: "L3", title: "第 3 課", label: "BETWEEN / IN / LIKE", keys: ["BETWEEN", "IN", "LIKE"] },
    { id: "L4", title: "第 4 課", label: "AND / OR / ORDER BY", keys: ["AND", "OR", "ORDER BY", "DESC"] },
    { id: "L5", title: "第 5 課", label: "GROUP BY / 聚合 / HAVING", keys: ["GROUP BY", "SUM", "COUNT", "AVG", "MAX", "MIN", "HAVING"] },
  ];

  function renderSkillTree(containerEl, masteredSkills) {
    if (!containerEl) return;
    const set = new Set(masteredSkills || []);
    containerEl.innerHTML = SKILL_NODES.map((node, idx) => {
      const litCount = node.keys.filter((k) => set.has(k)).length;
      const lit = litCount > 0;
      const full = litCount >= Math.min(2, node.keys.length);
      return `
        <div class="skill-node ${full ? "mastered" : lit ? "lit" : ""}">
          <div class="skill-orb">${idx + 1}</div>
          <div class="skill-meta">
            <small>${node.title}</small>
            <strong>${node.label}</strong>
            <span>${full ? "✨ 已精通" : lit ? "🔹 練習中" : "🔒 待解鎖"}</span>
          </div>
        </div>
        ${idx < SKILL_NODES.length - 1 ? `<div class="skill-link ${full ? "lit" : ""}"></div>` : ""}`;
    }).join("");
  }

  return {
    showCaseIntro,
    showTrophyToasts,
    fireConfetti,
    SCENE_HOTSPOTS,
    renderSkillTree,
  };
})();
