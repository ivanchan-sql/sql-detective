/**
 * ============================================================
 * 《慈幼 SQL 偵探》3D 視覺與互動特效引擎 (純 CSS3D / 60fps 零依賴)
 * ============================================================
 * 1. 3D 可旋轉／翻轉證物檢視台 (支援滑鼠拖曳 + 手指觸控 + 紫外光顯影)
 * 2. 3D 全息金屬閃卡傾角效果 (案件卡、嫌疑人卡、深色燙金證書、勳章)
 * 3. 2.5D 景深視差舞台 + 懸浮光點微塵 (標題畫面 & 全屏劇情舞台)
 */

window.GameFX3D = (function () {
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ===== 1. Holographic 3D Tilt Cards =====
  function attachHoloTilt(selector, maxDeg = 10) {
    if (reducedMotion) return;
    document.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const card = e.target.closest(selector);
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rx = (0.5 - py) * maxDeg * 2;
      const ry = (px - 0.5) * maxDeg * 2;
      card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
      card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
      card.classList.add("tilting");
    });

    document.addEventListener(
      "pointerout",
      (e) => {
        const card = e.target.closest(selector);
        if (!card) return;
        if (e.relatedTarget && card.contains(e.relatedTarget)) return;
        card.style.transform = "";
        card.classList.remove("tilting");
      },
      true
    );
  }

  // ===== 2. 2.5D Parallax Depth Stage (Title Screen & VN Stage) =====
  function initParallaxStage(containerSel, bgSel, fgSel, strength = 14) {
    if (reducedMotion) return;
    const container = document.querySelector(containerSel);
    if (!container) return;

    container.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const rect = container.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;

      const bg = container.querySelector(bgSel);
      const fg = container.querySelector(fgSel);
      if (bg) {
        bg.style.transform = `scale(1.07) translate3d(${(-nx * strength * 1.4).toFixed(1)}px, ${(-ny * strength).toFixed(1)}px, 0)`;
      }
      if (fg) {
        fg.style.transform = `translate3d(${(nx * strength * 0.7).toFixed(1)}px, ${(ny * strength * 0.45).toFixed(1)}px, 0)`;
      }
    });

    container.addEventListener("pointerleave", () => {
      const bg = container.querySelector(bgSel);
      const fg = container.querySelector(fgSel);
      if (bg) bg.style.transform = "scale(1.05) translate3d(0, 0, 0)";
      if (fg) fg.style.transform = "translate3d(0, 0, 0)";
    });
  }

  // ===== 3. Interactive 3D Evidence Inspector (360° Drag + Flip + UV Light) =====
  let rotX = -6;
  let rotY = 0;
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let uvOn = false;

  function applyEvidenceTransform(smooth = false) {
    const slab = document.getElementById("ev3dSlab");
    if (!slab) return;
    slab.style.transition = smooth ? "transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)" : "none";
    slab.style.transform = `rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg)`;
  }

  function openEvidenceInspector(payload) {
    const modal = document.getElementById("evidence3dModal");
    if (!modal) return;
    rotX = -6;
    rotY = 0;
    uvOn = false;

    document.getElementById("ev3dFrontImg").src = payload.image;
    document.getElementById("ev3dFrontName").textContent = payload.name;
    document.getElementById("ev3dFrontTag").textContent = payload.code || "EVIDENCE #414";
    document.getElementById("ev3dBackTitle").textContent = payload.backTitle || "鑑證背面隱藏紀錄";
    document.getElementById("ev3dBackClue").textContent = payload.backClue || "仔細核對數據表入面嘅關鍵欄位！";
    document.getElementById("ev3dBackSerial").textContent = payload.serial || "SES-414-FORENSIC";

    const backFace = document.getElementById("ev3dBackFace");
    backFace.classList.remove("uv-active");
    document.getElementById("btnEv3dUv").textContent = "🔦 開啟紫外光顯影";

    applyEvidenceTransform(false);
    modal.classList.add("open");
    if (window.GameSFX) window.GameSFX.evidence();
  }

  function initEvidenceInspectorEvents() {
    const stage = document.getElementById("ev3dStage");
    const modal = document.getElementById("evidence3dModal");
    if (!stage || !modal) return;

    stage.addEventListener("pointerdown", (e) => {
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
    });

    stage.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      startX = e.clientX;
      startY = e.clientY;
      rotY += dx * 0.7;
      rotX = Math.max(-55, Math.min(55, rotX - dy * 0.55));
      applyEvidenceTransform(false);
    });

    const stopDrag = () => {
      dragging = false;
    };
    stage.addEventListener("pointerup", stopDrag);
    stage.addEventListener("pointercancel", stopDrag);

    document.getElementById("btnEv3dFlip").addEventListener("click", () => {
      if (window.GameSFX) window.GameSFX.click();
      // Snap to opposite side (front <-> back)
      const mod = ((rotY % 360) + 360) % 360;
      rotY = mod > 90 && mod < 270 ? rotY + (360 - mod) : rotY + (180 - mod);
      rotX = -4;
      applyEvidenceTransform(true);
    });

    document.getElementById("btnEv3dReset").addEventListener("click", () => {
      if (window.GameSFX) window.GameSFX.click();
      rotX = -6;
      rotY = 0;
      applyEvidenceTransform(true);
    });

    document.getElementById("btnEv3dUv").addEventListener("click", () => {
      if (window.GameSFX) window.GameSFX.queryOk();
      uvOn = !uvOn;
      document.getElementById("ev3dBackFace").classList.toggle("uv-active", uvOn);
      document.getElementById("btnEv3dUv").textContent = uvOn ? "🔦 關閉紫外光" : "🔦 開啟紫外光顯影";
      // Auto flip to back if currently looking at front when turning UV on!
      const mod = ((rotY % 360) + 360) % 360;
      if (uvOn && (mod <= 90 || mod >= 270)) {
        rotY += 180 - mod;
        rotX = -4;
        applyEvidenceTransform(true);
      }
    });

    document.getElementById("btnEv3dClose").addEventListener("click", () => {
      modal.classList.remove("open");
    });

    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.remove("open");
    });
  }

  // ===== 4. Subtle Floating Atmospheric Particles (CSS Dust Motes) =====
  function spawnDustMotes(containerSel, count = 14) {
    if (reducedMotion) return;
    const el = document.querySelector(containerSel);
    if (!el) return;
    const layer = document.createElement("div");
    layer.className = "fx-dust-layer";
    for (let i = 0; i < count; i++) {
      const dot = document.createElement("span");
      dot.className = "fx-mote";
      dot.style.left = `${(i * 7.3 + Math.random() * 6) % 98}%`;
      dot.style.top = `${(i * 13.7 + Math.random() * 15) % 95}%`;
      const size = 3 + (i % 4) * 1.6;
      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;
      dot.style.animationDelay = `${(i * 0.65).toFixed(2)}s`;
      dot.style.animationDuration = `${6 + (i % 5) * 1.8}s`;
      layer.appendChild(dot);
    }
    el.appendChild(layer);
  }

  function initAll() {
    attachHoloTilt(".case-card, .suspect-card, .cert-3d-frame, .badge-card:not(.locked)", 8);
    initParallaxStage(".title-screen", ".title-bg", ".title-duo", 16);
    initParallaxStage(".vn-fullscreen", ".vn-bg", ".vn-dual-portraits", 12);
    spawnDustMotes(".title-screen", 16);
    spawnDustMotes(".vn-fullscreen", 14);
    initEvidenceInspectorEvents();
  }

  return {
    initAll,
    openEvidenceInspector,
  };
})();
