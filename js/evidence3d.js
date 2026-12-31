/**
 * ============================================================
 * 《慈幼 SQL 偵探》真 3D WebGL 證物檢視台 & 3D 榮譽勳章鑑賞引擎
 * ============================================================
 * 使用本地打包 Three.js (零外部依賴，100% 離線 & GitHub Pages 適用)
 * 1. 4 件真立體 3D 證物模型 + 各自合乎常理嘅專屬互動動畫：
 *    - usb    : 金色立體金屬 USB + 銀色插頭 + 可拔開保護蓋睇刻字
 *    - siumai : 慈幼食物部立體燒賣杯 + 3 粒立體燒賣 + 竹籤 + 可攤平摺起收據
 *    - note   : 兩塊立體撕裂皺紙（先拼合字條，再合理開紫外光顯影！）
 *    - lan    : 半透明 RJ45 水晶頭（見 8 條銅針與雙絞線）+ 灰色網線 + 黃色機房標籤
 * 2. 10 枚 3D 厚實金屬勳章硬幣 + 各自專屬材質與特效光環
 */

window.Evidence3D = (function () {
  // ===== Shared Canvas Texture Helpers =====
  function makeTextTexture(w, h, drawFn) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  // ===== Reusable 3D Orbit Viewer Instance =====
  function createViewer(containerEl) {
    const w = containerEl.clientWidth || 440;
    const h = containerEl.clientHeight || 310;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
    camera.position.set(0, 0.6, 5.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputEncoding = THREE.sRGBEncoding;
    containerEl.innerHTML = "";
    containerEl.appendChild(renderer.domElement);

    // Studio 3-point lighting
    const amb = new THREE.AmbientLight(0xdbeafe, 0.8);
    scene.add(amb);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rimLight.position.set(-5, 3, -4);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xf59e0b, 0.6, 15);
    fillLight.position.set(0, -3, 3);
    scene.add(fillLight);

    const uvLight = new THREE.PointLight(0xa855f7, 0, 12);
    uvLight.position.set(0, 1.2, 3.2);
    scene.add(uvLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Smooth orbit drag + zoom state
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let targetRotX = 0.22;
    let targetRotY = -0.35;
    let targetZoom = 5.2;
    let autoSpinSpeed = 0;
    let animId = null;
    let customTick = null;

    const dom = renderer.domElement;
    dom.style.touchAction = "none";

    dom.addEventListener("pointerdown", (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      dom.setPointerCapture && dom.setPointerCapture(e.pointerId);
    });
    dom.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetRotY += dx * 0.012;
      targetRotX = Math.max(-1.25, Math.min(1.25, targetRotX + dy * 0.011));
    });
    const stop = () => (dragging = false);
    dom.addEventListener("pointerup", stop);
    dom.addEventListener("pointercancel", stop);
    dom.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        targetZoom = Math.max(2.9, Math.min(7.5, targetZoom + e.deltaY * 0.004));
      },
      { passive: false }
    );

    const clock = new THREE.Clock();
    function loop() {
      animId = requestAnimationFrame(loop);
      const dt = Math.min(clock.getDelta(), 0.05);
      if (!dragging && autoSpinSpeed !== 0) {
        targetRotY += autoSpinSpeed * dt;
      }
      rootGroup.rotation.x += (targetRotX - rootGroup.rotation.x) * 0.14;
      rootGroup.rotation.y += (targetRotY - rootGroup.rotation.y) * 0.14;
      camera.position.z += (targetZoom - camera.position.z) * 0.12;
      if (customTick) customTick(dt, clock.elapsedTime);
      renderer.render(scene, camera);
    }
    loop();

    function resize() {
      const nw = containerEl.clientWidth || 440;
      const nh = containerEl.clientHeight || 310;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    }

    function dispose() {
      cancelAnimationFrame(animId);
      renderer.dispose();
    }

    return {
      scene,
      camera,
      renderer,
      rootGroup,
      uvLight,
      keyLight,
      setTarget(rx, ry, zoom) {
        if (rx !== undefined) targetRotX = rx;
        if (ry !== undefined) targetRotY = ry;
        if (zoom !== undefined) targetZoom = zoom;
      },
      setAutoSpin(speed) {
        autoSpinSpeed = speed;
      },
      setTick(fn) {
        customTick = fn;
      },
      resize,
      dispose,
    };
  }

  // ============================================================
  // 1. REAL 3D EVIDENCE MODELS (4 Unique Volumetric Objects)
  // ============================================================

  function buildUsbModel(payload) {
    const group = new THREE.Group();

    // Brushed gold casing texture
    const topTex = makeTextTexture(512, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#fbbf24");
      g.addColorStop(0.5, "#f59e0b");
      g.addColorStop(1, "#b45309");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      for (let i = 0; i < h; i += 6) {
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
      }
      ctx.fillStyle = "#1e293b";
      ctx.font = "900 44px Consolas, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SES 414", w / 2, 118);
      ctx.font = "bold 22px 'Noto Sans TC', sans-serif";
      ctx.fillText("INNOVATION CORNER", w / 2, 162);
    });

    const bodyMat = new THREE.MeshStandardMaterial({ map: topTex, metalness: 0.72, roughness: 0.28 });
    const sideMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.78, roughness: 0.25 });
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.42, 0.92),
      [sideMat, sideMat, bodyMat, sideMat, sideMat, sideMat]
    );
    body.position.x = -0.35;
    group.add(body);

    // Glowing emerald status LED
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.06, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 1.6 })
    );
    led.position.set(-1.1, 0.21, 0);
    group.add(led);

    // Keyring metallic loop at left end
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.045, 12, 24),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 })
    );
    ring.position.set(-1.55, 0, 0);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);

    // Silver USB-A metal connector with laser-engraved clue!
    const plugTex = makeTextTexture(256, 256, (ctx, w, h) => {
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(0, 0, w, h);
      // Two classic USB square holes
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(58, 36, 46, 46);
      ctx.fillRect(152, 36, 46, 46);
      // Engraved forensic clue on metal!
      ctx.fillStyle = "#0f172a";
      ctx.font = "900 28px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText("414-3D", w / 2, 152);
      ctx.fillStyle = "#b91c1c";
      ctx.font = "bold 22px Consolas, monospace";
      ctx.fillText("Take_USB", w / 2, 198);
    });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.88, roughness: 0.22 });
    const plugTopMat = new THREE.MeshStandardMaterial({ map: plugTex, metalness: 0.78, roughness: 0.26 });
    const plug = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.24, 0.68),
      [metalMat, metalMat, plugTopMat, plugTopMat, metalMat, metalMat]
    );
    plug.position.set(1.12, 0, 0);
    group.add(plug);

    // Blue USB 3.0 inner tongue
    const tongue = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.08, 0.56),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4 })
    );
    tongue.position.set(1.14, -0.05, 0);
    group.add(tongue);

    // Sliding Protective Gold Cap
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, 0.46, 0.98),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.76, roughness: 0.26 })
    );
    cap.position.set(1.16, 0, 0);
    group.add(cap);

    let capOpen = false;
    return {
      group,
      actions: [
        {
          id: "toggle_cap",
          label: "🔓 拔開 USB 保護蓋",
          onClick(btn, setDiscovery) {
            capOpen = !capOpen;
            btn.textContent = capOpen ? "🔒 套返 USB 保護蓋" : "🔓 拔開 USB 保護蓋";
            setDiscovery(
              capOpen
                ? `🔎 拔開保護蓋後，金屬插頭上刻有雷射字樣：「414-3D / Take_USB」！${payload.backClue || ""}`
                : "保護蓋已套返，轉動或拔開保護蓋可檢查金屬插頭刻字。"
            );
          },
        },
      ],
      tick(dt) {
        const targetX = capOpen ? 2.55 : 1.16;
        cap.position.x += (targetX - cap.position.x) * Math.min(1, dt * 8);
        cap.material.opacity = capOpen ? 0.55 : 1;
        cap.material.transparent = capOpen;
      },
    };
  }

  function buildSiumaiModel(payload) {
    const group = new THREE.Group();

    // 1. 3D Canteen Paper Cup with "慈幼食物部" Texture
    const cupTex = makeTextTexture(512, 256, (ctx, w, h) => {
      ctx.fillStyle = "#fffbeb";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(0, 26, w, 22);
      ctx.fillRect(0, 206, w, 16);
      ctx.fillStyle = "#b91c1c";
      ctx.font = "900 44px 'Noto Sans TC', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("慈幼學校食物部", w / 2, 118);
      ctx.fillStyle = "#475569";
      ctx.font = "bold 24px Consolas, sans-serif";
      ctx.fillText("SALESIAN CANTEEN", w / 2, 162);
    });
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.54, 1.25, 28, 1, false),
      new THREE.MeshStandardMaterial({ map: cupTex, roughness: 0.75 })
    );
    cup.position.set(-0.75, -0.25, 0);
    group.add(cup);

    // 2. Three 3D Golden Siu Mai Dumplings + Orange Roe Dots
    const smMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
    const roeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35 });
    [
      [-0.95, 0.42, 0.14],
      [-0.55, 0.44, 0.1],
      [-0.74, 0.48, -0.2],
    ].forEach(([x, y, z]) => {
      const sm = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.32, 16), smMat);
      sm.position.set(x, y, z);
      group.add(sm);
      const roe = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), roeMat);
      roe.position.set(x, y + 0.16, z);
      group.add(roe);
    });

    // 3. Diagonal 3D Bamboo Skewer
    const skewer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.022, 2.2, 10),
      new THREE.MeshStandardMaterial({ color: 0xd6b27c, roughness: 0.8 })
    );
    skewer.position.set(-0.62, 0.65, 0);
    skewer.rotation.z = -0.35;
    group.add(skewer);

    // 4. Hinged 3D Folded Canteen Receipt beside the cup!
    const receiptGroup = new THREE.Group();
    receiptGroup.position.set(0.95, -0.55, 0.15);
    receiptGroup.rotation.y = -0.25;

    const topRecTex = makeTextTexture(384, 256, (ctx, w, h) => {
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#0f172a";
      ctx.font = "900 28px 'Noto Sans TC', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("慈幼食物部收據", w / 2, 54);
      ctx.strokeStyle = "#94a3b8";
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(24, 78); ctx.lineTo(w - 24, 78); ctx.stroke();
      ctx.setLineDash([]);
      ctx.textAlign = "left";
      ctx.font = "bold 24px Consolas, monospace";
      ctx.fillStyle = "#1e293b";
      ctx.fillText("ITEM: SIUMAI / AUDIT", 28, 126);
      ctx.fillStyle = "#dc2626";
      ctx.font = "900 26px Consolas, monospace";
      ctx.fillText(payload.serial || "QTY >= 10", 28, 174);
      ctx.fillStyle = "#1d4ed8";
      ctx.font = "bold 22px Consolas, monospace";
      ctx.fillText("CHECK SQL LOG!", 28, 220);
    });

    const botRecTex = makeTextTexture(384, 256, (ctx, w, h) => {
      ctx.fillStyle = "#f1f5f9";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 22px 'Noto Sans TC', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("— 經手核對印章 —", w / 2, 62);
      ctx.fillStyle = "#b91c1c";
      ctx.font = "900 26px Consolas, monospace";
      ctx.fillText(payload.code || "RECEIPT", w / 2, 126);
      ctx.fillStyle = "#475569";
      ctx.font = "bold 20px 'Noto Sans TC', sans-serif";
      ctx.fillText("攤開收據查看完整線索", w / 2, 196);
    });

    const botMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.85, 0.03),
      new THREE.MeshStandardMaterial({ map: botRecTex, roughness: 0.9 })
    );
    botMesh.position.y = 0.425;
    receiptGroup.add(botMesh);

    const hinge = new THREE.Group();
    hinge.position.set(0, 0.85, 0);
    const topMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.85, 0.03),
      new THREE.MeshStandardMaterial({ map: topRecTex, roughness: 0.9 })
    );
    topMesh.position.y = 0.425;
    hinge.add(topMesh);
    hinge.rotation.x = Math.PI * 0.88; // Initially folded shut!
    receiptGroup.add(hinge);
    group.add(receiptGroup);

    let unfolded = false;
    return {
      group,
      actions: [
        {
          id: "unfold_receipt",
          label: "📄 攤平摺起嘅收據",
          onClick(btn, setDiscovery, viewer) {
            unfolded = !unfolded;
            btn.textContent = unfolded ? "📄 摺返張收據" : "📄 攤平摺起嘅收據";
            if (unfolded) viewer.setTarget(0.05, -0.1, 4.4);
            setDiscovery(
              unfolded
                ? `🧾 收據已攤平！上面清清楚楚印住線索：${payload.backClue || "請核對食物部訂單數據！"}`
                : "收據已摺起，按「攤平摺起嘅收據」睇入面印住咩數字。"
            );
          },
        },
      ],
      tick(dt) {
        const targetAngle = unfolded ? 0.04 : Math.PI * 0.88;
        hinge.rotation.x += (targetAngle - hinge.rotation.x) * Math.min(1, dt * 7);
      },
    };
  }

  function buildNoteModel(payload) {
    const group = new THREE.Group();

    function makeHalfTexture(isLeft, uvActive) {
      return makeTextTexture(320, 420, (ctx, w, h) => {
        ctx.fillStyle = uvActive ? "#1e1b4b" : "#fef9e7";
        ctx.fillRect(0, 0, w, h);
        // Ruled notebook lines
        ctx.strokeStyle = uvActive ? "rgba(168,85,247,0.28)" : "rgba(148,163,184,0.35)";
        ctx.lineWidth = 2;
        for (let y = 52; y < h; y += 36) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }
        ctx.fillStyle = uvActive ? "#38bdf8" : "#334155";
        ctx.font = "900 38px Consolas, monospace";
        if (isLeft) {
          ctx.textAlign = "right";
          ctx.fillText("SES-", w - 12, 130);
          ctx.fillText("3A /", w - 12, 204);
          if (uvActive) {
            ctx.fillStyle = "#fde047";
            ctx.font = "900 30px Consolas, monospace";
            ctx.fillText("LIKE '%", w - 10, 290);
          }
        } else {
          ctx.textAlign = "left";
          ctx.fillText("414-??", 12, 130);
          ctx.fillText("3B", 12, 204);
          if (uvActive) {
            ctx.fillStyle = "#fde047";
            ctx.font = "900 30px Consolas, monospace";
            ctx.fillText("414%'", 10, 290);
          }
        }
      });
    }

    const leftNormalTex = makeHalfTexture(true, false);
    const rightNormalTex = makeHalfTexture(false, false);
    const leftUvTex = makeHalfTexture(true, true);
    const rightUvTex = makeHalfTexture(false, true);

    const leftMat = new THREE.MeshStandardMaterial({ map: leftNormalTex, roughness: 0.85 });
    const rightMat = new THREE.MeshStandardMaterial({ map: rightNormalTex, roughness: 0.85 });

    // 3D Torn Left Half with real thickness
    const leftPaper = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.75, 0.045), leftMat);
    leftPaper.position.set(-0.98, 0.06, 0.06);
    leftPaper.rotation.z = 0.09;
    group.add(leftPaper);

    // 3D Torn Right Half
    const rightPaper = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.75, 0.045), rightMat);
    rightPaper.position.set(0.98, -0.06, -0.06);
    rightPaper.rotation.z = -0.08;
    group.add(rightPaper);

    let joined = false;
    let uvOn = false;

    return {
      group,
      actions: [
        {
          id: "join_note",
          label: "🧩 拼合撕裂字條",
          onClick(btn, setDiscovery) {
            joined = !joined;
            btn.textContent = joined ? "✂️ 分開兩塊碎紙" : "🧩 拼合撕裂字條";
            setDiscovery(
              joined
                ? "📄 兩塊撕裂字條拼合成功！拼出「SES-414-??」同「3A / 3B」——試下再用紫外光照下有冇隱形墨水！"
                : "碎紙已分開，按「拼合撕裂字條」重組完整暗號。"
            );
          },
        },
        {
          id: "uv_note",
          label: "🔦 紫外光顯影",
          onClick(btn, setDiscovery, viewer) {
            uvOn = !uvOn;
            btn.textContent = uvOn ? "💡 關閉紫外光" : "🔦 紫外光顯影";
            viewer.uvLight.intensity = uvOn ? 2.4 : 0;
            viewer.keyLight.intensity = uvOn ? 0.35 : 1.35;
            leftMat.map = uvOn ? leftUvTex : leftNormalTex;
            rightMat.map = uvOn ? rightUvTex : rightNormalTex;
            leftMat.emissive = new THREE.Color(uvOn ? 0x1e1b4b : 0x000000);
            rightMat.emissive = new THREE.Color(uvOn ? 0x1e1b4b : 0x000000);
            leftMat.needsUpdate = true;
            rightMat.needsUpdate = true;
            if (uvOn && !joined) joined = true;
            setDiscovery(
              uvOn
                ? `🔦 紫外光顯影成功！紙上浮現隱形墨水：${payload.backClue || "LIKE '%414%'"}`
                : "紫外光已關閉。"
            );
          },
        },
      ],
      tick(dt) {
        const lx = joined ? -0.59 : -0.98;
        const rx = joined ? 0.59 : 0.98;
        const lz = joined ? 0 : 0.06;
        const lrz = joined ? 0 : 0.09;
        const rrz = joined ? 0 : -0.08;
        leftPaper.position.x += (lx - leftPaper.position.x) * Math.min(1, dt * 8);
        rightPaper.position.x += (rx - rightPaper.position.x) * Math.min(1, dt * 8);
        leftPaper.position.y += ((joined ? 0 : 0.06) - leftPaper.position.y) * Math.min(1, dt * 8);
        rightPaper.position.y += ((joined ? 0 : -0.06) - rightPaper.position.y) * Math.min(1, dt * 8);
        leftPaper.position.z += (lz - leftPaper.position.z) * Math.min(1, dt * 8);
        rightPaper.position.z += (-lz - rightPaper.position.z) * Math.min(1, dt * 8);
        leftPaper.rotation.z += (lrz - leftPaper.rotation.z) * Math.min(1, dt * 8);
        rightPaper.rotation.z += (rrz - rightPaper.rotation.z) * Math.min(1, dt * 8);
      },
    };
  }

  function buildLanModel(payload) {
    const group = new THREE.Group();

    // 1. Translucent RJ45 Crystal Plug
    const plugBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.52, 0.62),
      new THREE.MeshPhysicalMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.62,
        roughness: 0.12,
        metalness: 0.1,
      })
    );
    plugBody.position.set(1.05, 0.35, 0);
    group.add(plugBody);

    // Top RJ45 locking latch tab
    const latch = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.1, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.78 })
    );
    latch.position.set(0.92, 0.65, 0);
    latch.rotation.z = 0.24;
    group.add(latch);

    // 8 Gleaming Gold Copper Pins inside RJ45 front!
    const pinMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.92, roughness: 0.18 });
    for (let i = 0; i < 8; i++) {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.036), pinMat);
      pin.position.set(1.38, 0.14, -0.22 + i * 0.063);
      group.add(pin);
    }

    // Internal colorful twisted pairs inside translucent plug
    const wireColors = [0xf97316, 0x22c55e, 0x3b82f6, 0x92400e];
    wireColors.forEach((col, i) => {
      const w = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 0.78, 8),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })
      );
      w.rotation.z = Math.PI / 2;
      w.position.set(0.95, 0.34, -0.15 + i * 0.1);
      group.add(w);
    });

    // Dark grey rubber strain-relief boot
    const boot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.24, 0.55, 16),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
    );
    boot.rotation.z = Math.PI / 2;
    boot.position.set(0.38, 0.35, 0);
    group.add(boot);

    // Curved 3D Ethernet Cable Tube
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.2, 0.35, 0),
      new THREE.Vector3(-0.6, 0.32, 0.15),
      new THREE.Vector3(-1.3, -0.15, 0.4),
      new THREE.Vector3(-1.0, -0.75, -0.1),
      new THREE.Vector3(0.2, -0.85, -0.35),
    ]);
    const cable = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 36, 0.13, 14, false),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.55, metalness: 0.15 })
    );
    group.add(cable);

    // Yellow Server-Rack Cable Tag Flag attached to cable!
    const tagTex = makeTextTexture(384, 220, (ctx, w, h) => {
      ctx.fillStyle = "#facc15";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = "#0f172a";
      ctx.font = "900 34px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText("PORT: PC-08", w / 2, 78);
      ctx.fillStyle = "#b91c1c";
      ctx.font = "900 28px Consolas, monospace";
      ctx.fillText("HOUR >= 16:00", w / 2, 132);
      ctx.fillStyle = "#1e293b";
      ctx.font = "bold 22px 'Noto Sans TC', sans-serif";
      ctx.fillText("414 創科角機櫃網線", w / 2, 184);
    });
    const tag = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.66, 0.045),
      new THREE.MeshStandardMaterial({ map: tagTex, roughness: 0.5 })
    );
    tag.position.set(-0.52, -0.25, 0.34);
    tag.rotation.y = 0.25;
    group.add(tag);

    let zoomedTag = false;
    return {
      group,
      actions: [
        {
          id: "zoom_tag",
          label: "🏷️ 近鏡查看黃色機房標籤",
          onClick(btn, setDiscovery, viewer) {
            zoomedTag = !zoomedTag;
            btn.textContent = zoomedTag ? "🔍 睇返整條網線" : "🏷️ 近鏡查看黃色機房標籤";
            if (zoomedTag) {
              viewer.setTarget(0.08, -0.25, 3.3);
            } else {
              viewer.setTarget(0.25, -0.45, 5.2);
            }
            setDiscovery(
              zoomedTag
                ? `🏷️ 黃色機房標籤印住：「PORT: PC-08 / HOUR >= 16:00」！${payload.backClue || ""}`
                : "拖曳可 360° 觀察 RJ45 水晶頭入面嘅 8 條金色銅針同網線標籤。"
            );
          },
        },
      ],
      tick: null,
    };
  }

  // 6. CASE 6: Rolled Teal Yoga Mat + Yellow Strap + Golden Tuna Bait Tin (Unrolls to reveal Yoga Pass!)
  function buildYogaMatModel(payload) {
    const group = new THREE.Group();

    // Rolled teal yoga mat cylinder
    const matBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 2.5, 32),
      new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.78, metalness: 0.05 })
    );
    matBody.rotation.z = Math.PI / 2;
    matBody.position.set(-0.25, 0.05, 0);
    group.add(matBody);

    // Spiral end-cap detail on both ends
    const spiralTex = makeTextTexture(256, 256, (ctx, w, h) => {
      ctx.fillStyle = "#0f766e";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#5eead4";
      ctx.lineWidth = 8;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 8; a += 0.12) {
        const r = 6 + a * 4.2;
        const x = w / 2 + Math.cos(a) * r;
        const y = h / 2 + Math.sin(a) * r;
        if (a === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });
    const endMat = new THREE.MeshStandardMaterial({ map: spiralTex, roughness: 0.85 });
    [-1.51, 1.01].forEach((x) => {
      const cap = new THREE.Mesh(new THREE.CircleGeometry(0.45, 28), endMat);
      cap.position.set(x, 0.05, 0);
      cap.rotation.y = x < 0 ? -Math.PI / 2 : Math.PI / 2;
      group.add(cap);
    });

    // Signature bright yellow shoulder strap rings
    const strapMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.15 });
    const strap1 = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.055, 14, 36), strapMat);
    strap1.rotation.y = Math.PI / 2;
    strap1.position.set(-0.9, 0.05, 0);
    group.add(strap1);

    const strap2 = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.055, 14, 36), strapMat);
    strap2.rotation.y = Math.PI / 2;
    strap2.position.set(0.4, 0.05, 0);
    group.add(strap2);

    // Unrolled Flat Yoga Mat Pass (hidden inside until unrolled!)
    const unrolledTex = makeTextTexture(512, 320, (ctx, w, h) => {
      ctx.fillStyle = "#115e59";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 10;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.fillStyle = "#fef08a";
      ctx.textAlign = "center";
      ctx.font = "900 34px 'Noto Sans TC', sans-serif";
      ctx.fillText("🧘 CALVIN-YOGA 貓咪減肥特訓班", w / 2, 76);
      ctx.fillStyle = "#99f6e4";
      ctx.font = "900 28px Consolas, monospace";
      ctx.fillText("PASS: YOGA-414 / VIP OWNER", w / 2, 138);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 24px 'Noto Sans TC', sans-serif";
      ctx.fillText("目標學員：Miu Wa（嚴重超重！）", w / 2, 198);
      ctx.fillStyle = "#fca5a5";
      ctx.font = "900 24px 'Noto Sans TC', sans-serif";
      ctx.fillText("⚠️ 嚴禁再偷食小食部燒賣！", w / 2, 256);
    });
    const unrolledMat = new THREE.Mesh(
      new THREE.BoxGeometry(2.7, 0.06, 1.65),
      new THREE.MeshStandardMaterial({ map: unrolledTex, roughness: 0.7 })
    );
    unrolledMat.position.set(0, -0.58, 0.25);
    unrolledMat.scale.set(1, 1, 0.01);
    unrolledMat.visible = false;
    group.add(unrolledMat);

    // Gleaming 3D Golden Tuna Bait Can beside the mat
    const tinCan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 0.42, 32),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.78, roughness: 0.24 })
    );
    tinCan.position.set(1.58, -0.22, 0.25);
    group.add(tinCan);

    const tinLid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.44, 0.04, 32),
      new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.85, roughness: 0.18 })
    );
    tinLid.position.set(1.58, 0.01, 0.25);
    group.add(tinLid);

    let unrolled = false;
    return {
      group,
      actions: [
        {
          id: "unroll_yoga",
          label: "🧘 鬆開黃色肩帶展開瑜伽墊！",
          onClick(btn, setDiscovery) {
            unrolled = !unrolled;
            unrolledMat.visible = unrolled;
            btn.textContent = unrolled ? "🔁 捲返起張瑜伽墊" : "🧘 鬆開黃色肩帶展開瑜伽墊！";
            setDiscovery(
              unrolled
                ? `🔎 展開瑜伽墊後，入面夾住張「CALVIN-YOGA 貓咪減肥特訓通行證（YOGA-414）」，仲寫住嚴禁 Miu Wa 再偷食燒賣！${payload.backClue || ""}`
                : "瑜伽墊已重新捲好，按「展開瑜伽墊」檢查夾喺入面嘅神秘證件！"
            );
          },
        },
      ],
      tick(dt) {
        const targetZScale = unrolled ? 1 : 0.01;
        unrolledMat.scale.z += (targetZScale - unrolledMat.scale.z) * Math.min(1, dt * 8);
        const targetMatY = unrolled ? 0.65 : 0.05;
        matBody.position.y += (targetMatY - matBody.position.y) * Math.min(1, dt * 7);
        strap1.position.y = matBody.position.y;
        strap2.position.y = matBody.position.y;
        const targetLidY = unrolled ? 0.48 : 0.01;
        tinLid.position.y += (targetLidY - tinLid.position.y) * Math.min(1, dt * 7);
      },
    };
  }

  function buildTunaLedgerModel(payload) {
    const group = new THREE.Group();

    // 1. Thick 3D Leather-Bound Student Council Audit Ledger Book (Left)
    const ledgerGroup = new THREE.Group();
    ledgerGroup.position.set(-0.78, -0.05, 0);
    ledgerGroup.rotation.y = 0.2;

    const coverTex = makeTextTexture(384, 512, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#7c2d12");
      g.addColorStop(1, "#451a03");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 10;
      ctx.strokeRect(20, 20, w - 40, h - 40);
      ctx.fillStyle = "#fde68a";
      ctx.textAlign = "center";
      ctx.font = "900 42px 'Noto Sans TC', sans-serif";
      ctx.fillText("學生會核數", w / 2, 175);
      ctx.fillText("消費總賬本", w / 2, 232);
      ctx.fillStyle = "#f59e0b";
      ctx.font = "bold 24px Consolas, monospace";
      ctx.fillText("Campus_Spend", w / 2, 310);
      ctx.fillStyle = "#fca5a5";
      ctx.font = "bold 22px Consolas, monospace";
      ctx.fillText("AUDIT > $250", w / 2, 390);
    });

    const pageTex = makeTextTexture(384, 512, (ctx, w, h) => {
      ctx.fillStyle = "#fffbeb";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      for (let y = 70; y < h - 40; y += 38) {
        ctx.beginPath(); ctx.moveTo(24, y); ctx.lineTo(w - 24, y); ctx.stroke();
      }
      ctx.fillStyle = "#0f172a";
      ctx.font = "900 28px 'Noto Sans TC', sans-serif";
      ctx.fillText("核數異常批註：", 30, 56);
      ctx.fillStyle = "#b91c1c";
      ctx.font = "900 26px Consolas, monospace";
      ctx.fillText("GROUP BY Class", 30, 140);
      ctx.fillText("HAVING SUM(Amount)", 30, 182);
      ctx.fillText("       > 250", 30, 224);
      ctx.fillStyle = "#1d4ed8";
      ctx.font = "bold 24px 'Noto Sans TC', sans-serif";
      ctx.fillText("可疑項目：$95 貓罐頭", 30, 310);
      ctx.fillStyle = "#dc2626";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 5;
      ctx.strokeRect(42, 360, 300, 72);
      ctx.textAlign = "center";
      ctx.font = "900 30px Consolas, monospace";
      ctx.fillText("ALERT: 3D?!", w / 2, 406);
    });

    // Back cover & stacked paper block
    const backCover = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 1.98, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x5c1d0c, roughness: 0.7 })
    );
    backCover.position.z = -0.14;
    ledgerGroup.add(backCover);

    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 1.88, 0.2),
      [
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 }),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 }),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 }),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 }),
        new THREE.MeshStandardMaterial({ map: pageTex, roughness: 0.85 }),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 }),
      ]
    );
    pages.position.z = 0;
    ledgerGroup.add(pages);

    // Hinged 3D Front Cover (pivots on left spine!)
    const coverHinge = new THREE.Group();
    coverHinge.position.set(-0.76, 0, 0.12);
    const frontCover = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 1.98, 0.07),
      [
        new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65 }),
        new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65 }),
        new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65 }),
        new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65 }),
        new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.6 }),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 }),
      ]
    );
    frontCover.position.set(0.76, 0, 0);
    coverHinge.add(frontCover);
    ledgerGroup.add(coverHinge);
    group.add(ledgerGroup);

    // 2. Gleaming 3D Deluxe Cat Tuna Can (Right)
    const canGroup = new THREE.Group();
    canGroup.position.set(1.05, -0.35, 0.25);

    const canLabelTex = makeTextTexture(512, 220, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, "#f59e0b");
      g.addColorStop(0.5, "#fde047");
      g.addColorStop(1, "#d97706");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, 18, w, 40);
      ctx.fillStyle = "#fde047";
      ctx.font = "900 26px 'Noto Sans TC', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("★ MIU WA 頂級吞拿魚罐頭 ★", w / 2, 47);
      ctx.fillStyle = "#7c2d12";
      ctx.font = "900 44px Consolas, sans-serif";
      ctx.fillText("CAT TUNA $95", w / 2, 128);
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 24px Consolas, sans-serif";
      ctx.fillText("DELUXE EDITION • FRI", w / 2, 178);
    });

    const metalCanMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.2 });
    const canBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, 0.82, 32),
      [new THREE.MeshStandardMaterial({ map: canLabelTex, metalness: 0.35, roughness: 0.35 }), metalCanMat, metalCanMat]
    );
    canGroup.add(canBody);

    // Metallic rim rings
    const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 12, 32), metalCanMat);
    topRim.rotation.x = Math.PI / 2;
    topRim.position.y = 0.41;
    canGroup.add(topRim);

    // Hinged Pull-Tab Lid (opens on click!)
    const lidHinge = new THREE.Group();
    lidHinge.position.set(-0.62, 0.43, 0);
    const lidMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.63, 0.63, 0.04, 32), metalCanMat);
    lidMesh.position.set(0.62, 0, 0);
    lidHinge.add(lidMesh);
    const pullRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.028, 10, 20), metalCanMat);
    pullRing.rotation.x = Math.PI / 2;
    pullRing.position.set(0.95, 0.04, 0);
    lidHinge.add(pullRing);
    canGroup.add(lidHinge);

    // Pink tuna meat inside can (visible when lid lifts!)
    const tunaMeat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.6, 0.1, 24),
      new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.65 })
    );
    tunaMeat.position.y = 0.36;
    canGroup.add(tunaMeat);

    group.add(canGroup);

    let bookOpen = false;
    let canOpen = false;
    return {
      group,
      actions: [
        {
          id: "open_ledger",
          label: "📖 翻開學生會核數賬本",
          onClick(btn, setDiscovery, viewer) {
            bookOpen = !bookOpen;
            btn.textContent = bookOpen ? "📕 闔埋核數賬本" : "📖 翻開學生會核數賬本";
            if (bookOpen) viewer.setTarget(0.08, -0.15, 4.5);
            setDiscovery(
              bookOpen
                ? `📖 賬本紅筆標記：「GROUP BY Class + HAVING SUM(Amount) > 250」！仲列出星期五有一筆 $95 頂級貓罐頭消費！`
                : "核數賬本已闔埋，點擊可再翻開查看紅筆核數紀錄。"
            );
          },
        },
        {
          id: "open_tuna",
          label: "🥫 拉開吞拿魚罐頭拉環",
          onClick(btn, setDiscovery) {
            canOpen = !canOpen;
            btn.textContent = canOpen ? "🥫 蓋返罐頭蓋" : "🥫 拉開吞拿魚罐頭拉環";
            setDiscovery(
              canOpen
                ? "🐱 Miu Wa 聞到香味衝過嚟：「喵！！真係 $95 頂級吞拿魚罐頭呀！快啲查下係邊個好心同學買嘅！」"
                : "罐頭已蓋好，Miu Wa 仲眼甘甘望住。"
            );
          },
        },
      ],
      tick(dt) {
        const targetBookAngle = bookOpen ? -Math.PI * 0.78 : 0;
        coverHinge.rotation.y += (targetBookAngle - coverHinge.rotation.y) * Math.min(1, dt * 7);
        const targetLidAngle = canOpen ? 0.62 : 0;
        lidHinge.rotation.z += (targetLidAngle - lidHinge.rotation.z) * Math.min(1, dt * 8);
      },
    };
  }

  // ===== Open Evidence Modal =====
  let activeEvidenceViewer = null;

  function openEvidence(evidenceType, payload) {
    const modal = document.getElementById("evidence3dModal");
    const stage = document.getElementById("ev3dWebglStage");
    const actionsEl = document.getElementById("ev3dActions");
    const discEl = document.getElementById("ev3dDiscovery");
    if (!modal || !stage) return;

    if (activeEvidenceViewer) {
      activeEvidenceViewer.dispose();
      activeEvidenceViewer = null;
    }

    document.getElementById("ev3dTitle").textContent = payload.name || "3D 證物檢視台";
    document.getElementById("ev3dCode").textContent = payload.code || "3D FORENSIC LAB";
    discEl.textContent = "👆 用滑鼠或手指拖曳可 360° 立體轉動證物（滾輪可縮放），點擊下方按鈕進行鑑證操作！";

    modal.classList.add("open");
    if (window.GameSFX) window.GameSFX.evidence();

    // Delay 1 frame so container has real dimensions
    requestAnimationFrame(() => {
      const viewer = createViewer(stage);
      activeEvidenceViewer = viewer;

      let built;
      if (evidenceType === "siumai") built = buildSiumaiModel(payload);
      else if (evidenceType === "note") built = buildNoteModel(payload);
      else if (evidenceType === "lan") built = buildLanModel(payload);
      else if (evidenceType === "tuna_ledger") built = buildTunaLedgerModel(payload);
      else if (evidenceType === "yoga_mat") built = buildYogaMatModel(payload);
      else built = buildUsbModel(payload);

      viewer.rootGroup.add(built.group);
      viewer.setTick(built.tick);

      actionsEl.innerHTML = "";
      built.actions.forEach((act) => {
        const b = document.createElement("button");
        b.className = "btn btn-gold btn-sm";
        b.textContent = act.label;
        b.addEventListener("click", () => {
          if (window.GameSFX) window.GameSFX.click();
          act.onClick(b, (msg) => {
            discEl.textContent = msg;
          }, viewer);
        });
        actionsEl.appendChild(b);
      });

      const resetBtn = document.createElement("button");
      resetBtn.className = "btn btn-ghost btn-sm";
      resetBtn.textContent = "↺ 重置視角";
      resetBtn.addEventListener("click", () => {
        if (window.GameSFX) window.GameSFX.click();
        viewer.setTarget(0.22, -0.35, 5.2);
      });
      actionsEl.appendChild(resetBtn);
    });
  }

  function closeEvidence() {
    const modal = document.getElementById("evidence3dModal");
    if (modal) modal.classList.remove("open");
    if (activeEvidenceViewer) {
      activeEvidenceViewer.dispose();
      activeEvidenceViewer = null;
    }
  }

  // ============================================================
  // 2. 3D MULTI-EFFECT HONOR MEDALLION VIEWER (10 Distinct Effects!)
  // ============================================================
  const BADGE_THEMES = {
    first_case: { metal: 0xcd7f32, ring: 0x38bdf8, glow: "#38bdf8", tier: "青銅探員章", effect: "radar" },
    s_rank: { metal: 0xfbbf24, ring: 0xfde047, glow: "#fde047", tier: "24K 純金神探章", effect: "stars" },
    hand_typed: { metal: 0x1e293b, ring: 0x06b6d4, glow: "#06b6d4", tier: "黑曜石電光代碼章", effect: "cyber" },
    story_master: { metal: 0xe2e8f0, ring: 0xf472b6, glow: "#f472b6", tier: "白金全息彩虹大勳章", effect: "rainbow" },
    random_3: { metal: 0x10b981, ring: 0x6ee7b7, glow: "#34d399", tier: "翡翠獵人勳章", effect: "orbit" },
    random_lv4: { metal: 0x9333ea, ring: 0xfbbf24, glow: "#c084fc", tier: "王者紫金雙環神探章", effect: "dual_ring" },
    group_pro: { metal: 0xf59e0b, ring: 0xfb923c, glow: "#fb923c", tier: "琥珀數據脈衝章", effect: "pulse" },
    like_pro: { metal: 0x818cf8, ring: 0xc084fc, glow: "#a855f7", tier: "紫外密鑰銀幣章", effect: "uv_spark" },
    seed_player: { metal: 0xef4444, ring: 0xfca5a5, glow: "#f87171", tier: "赤紅競速戰章", effect: "fast_spin" },
    no_hint: { metal: 0x38bdf8, ring: 0xe0f2fe, glow: "#7dd3fc", tier: "冰藍鑽石智慧章", effect: "diamond" },
  };

  let activeBadgeViewer = null;

  // ============================================================
  // 2. 10 CUSTOM-SHAPED 3D TROPHY / EMBLEM SCULPTURES (NOT Round Coins!)
  // ============================================================
  function buildCustomBadge3D(badgeId, theme) {
    const g = new THREE.Group();
    const primaryMat = new THREE.MeshStandardMaterial({
      color: theme.metal,
      metalness: 0.85,
      roughness: 0.22,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: theme.ring,
      metalness: 0.78,
      roughness: 0.18,
      emissive: theme.ring,
      emissiveIntensity: 0.28,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.5, roughness: 0.4 });

    switch (badgeId) {
      case "first_case": {
        // 3D Sculpted Magnifying Glass!
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.14, 18, 40), primaryMat);
        rim.position.set(-0.22, 0.32, 0);
        g.add(rim);
        const lens = new THREE.Mesh(
          new THREE.CylinderGeometry(0.8, 0.8, 0.08, 32),
          new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.55, roughness: 0.08 })
        );
        lens.rotation.x = Math.PI / 2;
        lens.position.set(-0.22, 0.32, 0);
        g.add(lens);
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.24, 16), accentMat);
        collar.position.set(0.42, -0.32, 0);
        collar.rotation.z = Math.PI / 4;
        g.add(collar);
        const handle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.19, 1.35, 18),
          new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.5, metalness: 0.2 })
        );
        handle.position.set(0.92, -0.82, 0);
        handle.rotation.z = Math.PI / 4;
        g.add(handle);
        break;
      }

      case "s_rank": {
        // 3D Extruded Beveled 5-Point 24K Gold Star!
        const shape = new THREE.Shape();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 1.45 : 0.62;
          const a = (Math.PI / 5) * i + Math.PI / 2;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r;
          if (i === 0) shape.moveTo(x, y);
          else shape.lineTo(x, y);
        }
        shape.closePath();
        const starGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 4 });
        starGeo.center();
        const star = new THREE.Mesh(starGeo, primaryMat);
        g.add(star);
        break;
      }

      case "hand_typed": {
        // 3D Mechanical RGB Keyboard Trophy!
        const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.34, 1.25), darkMat);
        base.rotation.x = 0.22;
        g.add(base);
        const glowBar = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.08, 1.28), accentMat);
        glowBar.position.y = -0.14;
        glowBar.rotation.x = 0.22;
        g.add(glowBar);
        const keyGroup = new THREE.Group();
        keyGroup.rotation.x = 0.22;
        const keyMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.35 });
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 6; c++) {
            const k = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.24), (r === 1 && (c === 1 || c === 2 || c === 3)) ? accentMat : keyMat);
            k.position.set(-0.92 + c * 0.365, 0.23, -0.34 + r * 0.31);
            keyGroup.add(k);
          }
        }
        const spacebar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 0.22), accentMat);
        spacebar.position.set(0, 0.23, 0.46);
        keyGroup.add(spacebar);
        g.add(keyGroup);
        break;
      }

      case "story_master": {
        // 3D Graduation Mortarboard Cap with Hanging Gold Tassel!
        const capBase = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.84, 0.65, 24), darkMat);
        capBase.position.y = -0.22;
        g.add(capBase);
        const board = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.1, 2.05), primaryMat);
        board.position.y = 0.18;
        board.rotation.y = Math.PI / 4;
        g.add(board);
        const button = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 16), accentMat);
        button.position.y = 0.26;
        g.add(button);
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.05, 8), accentMat);
        cord.position.set(0.5, 0.26, 0.2);
        cord.rotation.z = Math.PI / 2;
        g.add(cord);
        const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 12), accentMat);
        tassel.position.set(1.02, -0.18, 0.2);
        g.add(tassel);
        break;
      }

      case "random_3": {
        // 3D Top-Secret Detective Case Folder!
        const backFlap = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.45, 0.12), primaryMat);
        backFlap.position.z = -0.14;
        g.add(backFlap);
        const tab = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.26, 0.12), accentMat);
        tab.position.set(-0.62, 0.82, -0.14);
        g.add(tab);
        const paperSheet = new THREE.Mesh(
          new THREE.BoxGeometry(1.78, 1.32, 0.08),
          new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.8 })
        );
        paperSheet.position.set(0.04, 0.08, 0);
        g.add(paperSheet);
        const frontTex = makeTextTexture(384, 256, (ctx, w, h) => {
          ctx.fillStyle = "#065f46";
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = "#34d399";
          ctx.lineWidth = 10;
          ctx.strokeRect(12, 12, w - 24, h - 24);
          ctx.fillStyle = "#fde047";
          ctx.font = "900 44px Consolas, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("CASE FILE", w / 2, 120);
          ctx.fillStyle = "#fca5a5";
          ctx.font = "900 28px Consolas, sans-serif";
          ctx.fillText("TOP SECRET", w / 2, 178);
        });
        const frontFlap = new THREE.Mesh(
          new THREE.BoxGeometry(2.0, 1.36, 0.1),
          new THREE.MeshStandardMaterial({ map: frontTex, metalness: 0.3, roughness: 0.4 })
        );
        frontFlap.position.set(0, -0.04, 0.16);
        frontFlap.rotation.x = 0.14;
        g.add(frontFlap);
        break;
      }

      case "random_lv4": {
        // 3D Sculpted Royal Crown with Glowing Gems!
        const band = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 0.92, 0.55, 24, 1, true), primaryMat);
        band.material.side = THREE.DoubleSide;
        band.position.y = -0.3;
        g.add(band);
        const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.1, 12, 32), accentMat);
        baseRing.rotation.x = Math.PI / 2;
        baseRing.position.y = -0.56;
        g.add(baseRing);
        const gemMat = new THREE.MeshStandardMaterial({ color: 0xe879f9, emissive: 0xc026d3, emissiveIntensity: 0.85, roughness: 0.1, metalness: 0.2 });
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 6), accentMat);
          spike.position.set(Math.cos(a) * 0.96, 0.32, Math.sin(a) * 0.96);
          g.add(spike);
          const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), gemMat);
          orb.position.set(Math.cos(a) * 0.96, 0.84, Math.sin(a) * 0.96);
          g.add(orb);
        }
        break;
      }

      case "group_pro": {
        // 3D Rising Data Bar Chart Trophy!
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.24, 0.95), darkMat);
        plinth.position.y = -0.82;
        g.add(plinth);
        const heights = [0.75, 1.35, 1.95];
        heights.forEach((h, i) => {
          const bar = new THREE.Mesh(
            new THREE.BoxGeometry(0.46, h, 0.46),
            i === 2 ? accentMat : primaryMat
          );
          bar.position.set(-0.68 + i * 0.68, -0.7 + h / 2, 0);
          g.add(bar);
        });
        break;
      }

      case "like_pro": {
        // 3D Sculpted Golden Cipher Key!
        const bow = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.13, 14, 32), primaryMat);
        bow.position.set(-0.85, 0, 0);
        g.add(bow);
        const innerBow = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.06, 10, 20), accentMat);
        innerBow.position.set(-0.85, 0, 0);
        g.add(innerBow);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.95, 16), primaryMat);
        shaft.rotation.z = Math.PI / 2;
        shaft.position.set(0.48, 0, 0);
        g.add(shaft);
        const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.48, 0.14), accentMat);
        tooth1.position.set(0.92, -0.26, 0);
        g.add(tooth1);
        const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, 0.14), accentMat);
        tooth2.position.set(1.26, -0.19, 0);
        g.add(tooth2);
        break;
      }

      case "seed_player": {
        // 3D Checkered Racing Flag Trophy!
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.075, 2.35, 14),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.18 })
        );
        pole.position.set(-0.75, 0, 0);
        g.add(pole);
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), accentMat);
        finial.position.set(-0.75, 1.2, 0);
        g.add(finial);
        const flagTex = makeTextTexture(256, 160, (ctx, w, h) => {
          const sq = 32;
          for (let y = 0; y < h; y += sq) {
            for (let x = 0; x < w; x += sq) {
              ctx.fillStyle = ((x / sq + y / sq) % 2 === 0) ? "#ef4444" : "#f8fafc";
              ctx.fillRect(x, y, sq, sq);
            }
          }
        });
        const flagGeo = new THREE.BoxGeometry(1.65, 1.05, 0.08, 12, 1, 1);
        const pos = flagGeo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          pos.setZ(i, pos.getZ(i) + Math.sin((x + 0.82) * 3.2) * 0.14);
        }
        flagGeo.computeVertexNormals();
        const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.4 }));
        flag.position.set(0.08, 0.56, 0);
        g.add(flag);
        break;
      }

      default: {
        // no_hint: 3D Glowing Crystal Lightbulb Trophy!
        const glass = new THREE.Mesh(
          new THREE.SphereGeometry(0.84, 28, 28),
          new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.62, roughness: 0.08, metalness: 0.1 })
        );
        glass.position.y = 0.32;
        g.add(glass);
        const filament = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.32),
          new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 2.0 })
        );
        filament.position.y = 0.32;
        g.add(filament);
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.36, 0.42, 20), primaryMat);
        neck.position.y = -0.52;
        g.add(neck);
        for (let i = 0; i < 3; i++) {
          const thread = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 10, 24), accentMat);
          thread.rotation.x = Math.PI / 2;
          thread.position.y = -0.78 - i * 0.14;
          g.add(thread);
        }
        break;
      }
    }
    return g;
  }

  function openBadgeShowcase(badgeObj) {
    const modal = document.getElementById("badge3dModal");
    const stage = document.getElementById("badge3dStage");
    if (!modal || !stage) return;

    if (activeBadgeViewer) {
      activeBadgeViewer.dispose();
      activeBadgeViewer = null;
    }

    const theme = BADGE_THEMES[badgeObj.id] || BADGE_THEMES.s_rank;
    document.getElementById("badge3dName").textContent = badgeObj.name;
    document.getElementById("badge3dTier").textContent = `✨ ${theme.tier}`;
    document.getElementById("badge3dDesc").textContent = badgeObj.desc;

    modal.classList.add("open");
    if (window.GameSFX) window.GameSFX.victory();

    requestAnimationFrame(() => {
      const viewer = createViewer(stage);
      activeBadgeViewer = viewer;
      viewer.setTarget(0.16, -0.25, 4.7);
      viewer.setAutoSpin(theme.effect === "fast_spin" ? 1.35 : 0.72);

      // Custom-shaped 3D trophy sculpture matching this badge's real icon!
      const trophy = buildCustomBadge3D(badgeObj.id, theme);
      viewer.rootGroup.add(trophy);

      // Unique 3D Orbital / Particle Effect per Badge!
      const orbitRing1 = new THREE.Mesh(
        new THREE.TorusGeometry(1.78, 0.03, 12, 64),
        new THREE.MeshStandardMaterial({ color: theme.ring, emissive: theme.ring, emissiveIntensity: 0.9, transparent: true, opacity: 0.75 })
      );
      viewer.rootGroup.add(orbitRing1);

      let orbitRing2 = null;
      if (theme.effect === "dual_ring" || theme.effect === "rainbow" || theme.effect === "diamond") {
        orbitRing2 = new THREE.Mesh(
          new THREE.TorusGeometry(2.0, 0.025, 12, 64),
          new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfbbf24, emissiveIntensity: 0.8, transparent: true, opacity: 0.65 })
        );
        orbitRing2.rotation.x = Math.PI / 3;
        viewer.rootGroup.add(orbitRing2);
      }

      const sparkGroup = new THREE.Group();
      const sparkGeo = theme.effect === "diamond" ? new THREE.OctahedronGeometry(0.085) : new THREE.SphereGeometry(0.055, 8, 8);
      const sparkMat = new THREE.MeshStandardMaterial({ color: theme.ring, emissive: theme.ring, emissiveIntensity: 1.4 });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const orb = new THREE.Mesh(sparkGeo, sparkMat);
        orb.position.set(Math.cos(a) * 1.88, Math.sin(a) * 1.88, (i % 2 === 0 ? 1 : -1) * 0.28);
        sparkGroup.add(orb);
      }
      viewer.rootGroup.add(sparkGroup);

      viewer.setTick((dt, elapsed) => {
        trophy.position.y = Math.sin(elapsed * 2.2) * 0.08;
        orbitRing1.rotation.x = Math.sin(elapsed * 1.4) * 0.55;
        orbitRing1.rotation.y += dt * 1.1;
        if (orbitRing2) {
          orbitRing2.rotation.y -= dt * 1.4;
          orbitRing2.rotation.z += dt * 0.9;
        }
        sparkGroup.rotation.z += dt * (theme.effect === "fast_spin" ? 2.4 : 0.8);
        if (theme.effect === "rainbow") {
          const hue = (elapsed * 0.22) % 1;
          orbitRing1.material.color.setHSL(hue, 0.95, 0.65);
          orbitRing1.material.emissive.setHSL(hue, 0.95, 0.55);
          sparkMat.color.setHSL((hue + 0.3) % 1, 0.95, 0.7);
          sparkMat.emissive.setHSL((hue + 0.3) % 1, 0.95, 0.6);
        } else if (theme.effect === "pulse") {
          const s = 1 + Math.sin(elapsed * 4) * 0.08;
          orbitRing1.scale.set(s, s, s);
        }
      });
    });
  }

  function closeBadgeShowcase() {
    const modal = document.getElementById("badge3dModal");
    if (modal) modal.classList.remove("open");
    if (activeBadgeViewer) {
      activeBadgeViewer.dispose();
      activeBadgeViewer = null;
    }
  }

  return {
    openEvidence,
    closeEvidence,
    openBadgeShowcase,
    closeBadgeShowcase,
    BADGE_THEMES,
  };
})();
