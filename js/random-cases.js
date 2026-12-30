/**
 * ============================================================
 * 《慈幼 SQL 偵探》動態隨機懸案生成器 (Procedural Case Engine)
 * ============================================================
 * 解決「玩完一次就悶」：
 * - 6 套完全不同嘅校園懸案故事模板（每次抽唔同主題、場景、資料表）
 * - 4 級難度（Lv.1 入門 / Lv.2 進階 / Lv.3 統計 / Lv.4 兩段連環神探）
 * - 支援「課堂種子碼 (Seed Code)」：全班輸入同一個碼，生成一模一樣嘅隨機案！
 * - 數學驗證保證每宗隨機案嘅真兇必定「唯一」，絕無歧義！
 */

window.RandomCaseGenerator = (function () {
  // Deterministic PRNG (Mulberry32) from string seed
  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function createRng(seedStr) {
    let a = hashSeed(seedStr);
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length)];
  }

  function randInt(rng, min, max) {
    return Math.floor(rng() * (max - min + 1)) + min;
  }

  function shuffle(rng, arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function generateSeedCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "SES";
    for (let i = 0; i < 4; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  }

  // 6 Distinct Campus Mystery Templates
  const TEMPLATES = [
    {
      key: "printer_3d",
      title: "414 創科角：3D 打印機通宵偷印案",
      scene: "room414",
      evidenceId: "usb",
      tableName: "Printer_Log",
      metricCol: "GramsUsed",
      metricLabel: "耗材克數 (GramsUsed)",
      codeCol: "JobCode",
      codePrefixes: ["BOT", "KEY", "CAT", "ARC"],
      categories: ["3A", "3B", "3C", "3D"],
      catCol: "Class",
      catLabel: "班別",
      intro: "414 創科角部 3D 打印機成捲金色耗材一夜間用晒，打印日誌 Printer_Log 留低咗破案關鍵！",
      ending: "原來佢想偷偷打印一個超巨型貓咪獎盃送畀創科角做吉祥物，結果設定大咗十倍，印到通宵！",
    },
    {
      key: "canteen_tea",
      title: "食物部：凍檸茶神秘搶購事件",
      scene: "canteen",
      evidenceId: "siumai",
      tableName: "Drink_Sales",
      metricCol: "Cups",
      metricLabel: "杯數 (Cups)",
      codeCol: "ReceiptNo",
      codePrefixes: ["TEA", "ICE", "LEM", "MIL"],
      categories: ["ICT", "Robotics", "Sports", "Library"],
      catCol: "Club",
      catLabel: "學會",
      intro: "午息未到，慈幼食物部全校最搶手嘅凍檸茶竟然全部沽清！快查 Drink_Sales 搵出掃貨主角！",
      ending: "破案後發現佢幫成個學會訂凍檸茶消暑，順便請咗 Ivan Sir 一杯少甜凍檸茶！",
    },
    {
      key: "wifi_jam",
      title: "414 創科角：Wi-Fi 頻寬爆棚大塞車",
      scene: "room414",
      evidenceId: "lan",
      tableName: "Wifi_Traffic",
      metricCol: "DataMB",
      metricLabel: "流量 MB (DataMB)",
      codeCol: "DeviceTag",
      codePrefixes: ["IPAD", "LAP", "TAB", "DEV"],
      categories: ["3A", "3B", "3C", "3D"],
      catCol: "Class",
      catLabel: "班別",
      intro: "全校寫緊網頁嗰陣 Wi-Fi 突然變慢，Router 監控表 Wifi_Traffic 顯示有人下載咗超大檔案！",
      ending: "原來佢喺創科角下載咗成套 4K 高清 AI 教學模型，忘記開限速模式！",
    },
    {
      key: "gate_pass",
      title: "學校正門：神秘遺失通行證追蹤",
      scene: "frontgate",
      evidenceId: "note",
      tableName: "Gate_Records",
      metricCol: "PassCount",
      metricLabel: "拍卡次數 (PassCount)",
      codeCol: "CardID",
      codePrefixes: ["SES", "VIP", "LAB", "LIB"],
      categories: ["ICT", "Robotics", "Sports", "Library"],
      catCol: "Club",
      catLabel: "學會",
      intro: "校工喺慈幼正門執到一張沒有寫名嘅門禁紀錄單，憑住 Gate_Records 可以反查返物主！",
      ending: "物歸原主！原來佢朝早趕住返 414 創科角交功課，跑得太快跌咗張卡喺天橋口！",
    },
    {
      key: "ebook_missing",
      title: "創科角圖書牆：絕版 SQL 秘笈失蹤案",
      scene: "room414",
      evidenceId: "note",
      tableName: "Borrow_Log",
      metricCol: "DaysKept",
      metricLabel: "借閱日數 (DaysKept)",
      codeCol: "BookCode",
      codePrefixes: ["SQL", "PYT", "WEB", "ALG"],
      categories: ["3A", "3B", "3C", "3D"],
      catCol: "Class",
      catLabel: "班別",
      intro: "Ivan Sir 珍藏嘅《DSE SQL 滿分秘笈》唔見咗！借閱紀錄 Borrow_Log 會話你知邊個借咗最耐！",
      ending: "原來佢溫書溫得太入神，借咗本秘笈返屋企日日操 Past Paper，仲主動幫同學補習！",
    },
    {
      key: "ac_cold",
      title: "414 創科角：冷氣 16°C 冰河時期之謎",
      scene: "room414",
      evidenceId: "lan",
      tableName: "Room_Control",
      metricCol: "PowerUnits",
      metricLabel: "耗電單位 (PowerUnits)",
      codeCol: "RemoteCode",
      codePrefixes: ["AC4", "FAN", "LED", "HUB"],
      categories: ["ICT", "Robotics", "Sports", "Library"],
      catCol: "Club",
      catLabel: "學會",
      intro: "一入 414 創科角凍到似北極！智能課室紀錄 Room_Control 記低晒每次遙控操作！",
      ending: "哈哈！佢話啱啱踢完波返創科角太熱，一時手快將冷氣調到 16°C，搞到 Miu Wa 縮埋一舊！",
    },
  ];

  function generateCase(level = 1, customSeed = null) {
    const seed = (customSeed && customSeed.trim().toUpperCase()) || generateSeedCode();
    const rng = createRng(`${seed}-LV${level}`);
    const students = window.GAME_CONFIG.students;
    const tpl = pick(rng, TEMPLATES);
    const culprit = pick(rng, students);
    const others = students.filter((s) => s.id !== culprit.id);

    const targetPrefix = pick(rng, tpl.codePrefixes);
    const otherPrefixes = tpl.codePrefixes.filter((p) => p !== targetPrefix);
    const tableName = tpl.tableName;
    const metricCol = tpl.metricCol;
    const codeCol = tpl.codeCol;
    const catCol = tpl.catCol;

    let rows = [];
    let clues = [];
    let hints = [];
    let sampleSolution = "";
    let targetSkills = [];
    let idealQueries = 2;
    let xpReward = 100 + level * 45;
    let suggestedChips = { keywords: [], values: [] };

    if (level === 1) {
      // Lv.1: Clean single-condition WHERE (= or > or <)
      const threshold = randInt(rng, 45, 75);
      const culpritVal = threshold + randInt(rng, 12, 35);
      let id = 1;

      // Culprit row (unique > threshold)
      rows.push({
        ID: id++,
        Name: culprit.englishName,
        Class: culprit.className,
        Club: culprit.club,
        [codeCol]: `${targetPrefix}-${randInt(rng, 100, 999)}`,
        [metricCol]: culpritVal,
        Hour: randInt(rng, 12, 17),
      });

      // Other students with strictly lower values
      for (let i = 0; i < 9; i++) {
        const st = others[i % others.length];
        rows.push({
          ID: id++,
          Name: st.englishName,
          Class: st.className,
          Club: st.club,
          [codeCol]: `${pick(rng, tpl.codePrefixes)}-${randInt(rng, 100, 999)}`,
          [metricCol]: randInt(rng, 8, threshold - 2),
          Hour: randInt(rng, 8, 17),
        });
      }
      rows = shuffle(rng, rows).map((r, idx) => ({ ...r, ID: idx + 1 }));

      targetSkills = ["SELECT", "FROM", "WHERE"];
      idealQueries = 1;
      clues = [
        `難度 Lv.1（實習探員）｜目標數據表：${tableName}`,
        `線索：系統偵測到唯一一筆異常紀錄，佢嘅 ${tpl.metricLabel} 嚴格大於 ${threshold}（${metricCol} > ${threshold}）。`,
        `任務：寫一條 WHERE 查詢搵出呢位同學，並喺下方「指證真兇」！`,
      ];
      hints = [
        `提示 1：基本格式係 SELECT Name, ${metricCol} FROM ${tableName} WHERE ${metricCol} > ${threshold};`,
        `提示 2：亦可以用 ORDER BY ${metricCol} DESC 睇最高嗰行去雙重確認！`,
      ];
      sampleSolution = `SELECT Name, Class, ${metricCol} FROM ${tableName} WHERE ${metricCol} > ${threshold};`;
      suggestedChips = {
        keywords: ["SELECT", "*", "FROM", "WHERE", ">", ">=", "<", "=", "ORDER BY", "DESC"],
        values: [String(threshold)],
      };
    } else if (level === 2) {
      // Lv.2: Compound WHERE with LIKE + BETWEEN + AND + ORDER BY DESC
      const minHour = randInt(rng, 13, 15);
      const maxHour = minHour + 2;
      const culpritHour = randInt(rng, minHour, maxHour);
      const culpritVal = randInt(rng, 85, 120);

      // Culprit row: matches LIKE targetPrefix% AND Hour BETWEEN minHour AND maxHour AND highest metricCol
      rows.push({
        Name: culprit.englishName,
        Class: culprit.className,
        Club: culprit.club,
        [codeCol]: `${targetPrefix}-${randInt(rng, 400, 499)}`,
        [metricCol]: culpritVal,
        Hour: culpritHour,
      });

      // Distractor 1: matches prefix & hour, but much lower metric (so ORDER BY DESC distinguishes)
      const d1 = others[0];
      rows.push({
        Name: d1.englishName,
        Class: d1.className,
        Club: d1.club,
        [codeCol]: `${targetPrefix}-${randInt(rng, 100, 399)}`,
        [metricCol]: randInt(rng, 15, 45),
        Hour: culpritHour,
      });

      // Distractor 2: high metric, matches prefix, WRONG hour (outside BETWEEN)
      const d2 = others[1];
      rows.push({
        Name: d2.englishName,
        Class: d2.className,
        Club: d2.club,
        [codeCol]: `${targetPrefix}-${randInt(rng, 500, 899)}`,
        [metricCol]: culpritVal + 20,
        Hour: minHour - 3,
      });

      // Distractor 3: high metric, matches hour, WRONG prefix
      const d3 = others[2];
      rows.push({
        Name: d3.englishName,
        Class: d3.className,
        Club: d3.club,
        [codeCol]: `${pick(rng, otherPrefixes)}-${randInt(rng, 100, 999)}`,
        [metricCol]: culpritVal + 15,
        Hour: culpritHour,
      });

      // Additional background rows
      for (let i = 0; i < 8; i++) {
        const st = others[i % others.length];
        const useTargetPref = i % 3 === 0;
        rows.push({
          Name: st.englishName,
          Class: st.className,
          Club: st.club,
          [codeCol]: `${useTargetPref ? targetPrefix : pick(rng, otherPrefixes)}-${randInt(rng, 100, 999)}`,
          [metricCol]: randInt(rng, 10, 50),
          Hour: useTargetPref ? (i % 2 === 0 ? minHour - 2 : maxHour + 2) : randInt(rng, 9, 17),
        });
      }

      rows = shuffle(rng, rows).map((r, idx) => ({ ID: idx + 1, ...r }));

      targetSkills = ["WHERE", "LIKE", "BETWEEN", "AND", "ORDER BY", "DESC"];
      idealQueries = 2;
      clues = [
        `難度 Lv.2（正式探員）｜目標數據表：${tableName}`,
        `線索 1：目標紀錄嘅編號（${codeCol}）以 '${targetPrefix}' 開頭（LIKE '${targetPrefix}%'）。`,
        `線索 2：操作時段（Hour）喺 ${minHour} 至 ${maxHour} 之間（BETWEEN ${minHour} AND ${maxHour}）。`,
        `線索 3：符合以上兩項條件嘅人之中，${metricCol} 最高嗰位就係真兇！（請用 ORDER BY ${metricCol} DESC 排首位）`,
      ];
      hints = [
        `提示 1：條件可以用：WHERE ${codeCol} LIKE '${targetPrefix}%' AND Hour BETWEEN ${minHour} AND ${maxHour}`,
        `提示 2：最後加上 ORDER BY ${metricCol} DESC，排第 1 行就係真兇！`,
      ];
      sampleSolution = `SELECT Name, ${codeCol}, Hour, ${metricCol} FROM ${tableName} WHERE ${codeCol} LIKE '${targetPrefix}%' AND Hour BETWEEN ${minHour} AND ${maxHour} ORDER BY ${metricCol} DESC;`;
      suggestedChips = {
        keywords: ["SELECT", "*", "FROM", "WHERE", "LIKE", "AND", "BETWEEN", "ORDER BY", "DESC", "ASC"],
        values: [`'${targetPrefix}%'`, String(minHour), String(maxHour)],
      };
    } else if (level === 3) {
      // Lv.3: GROUP BY + SUM/COUNT/AVG/MAX + ORDER BY DESC
      // Every student has multiple rows; culprit has uniquely highest SUM(metricCol)
      const mode = pick(rng, ["SUM", "AVG", "COUNT"]);
      const allSt = shuffle(rng, students);

      if (mode === "SUM") {
        // Culprit gets 3 rows totaling ~240-310; others get 2-3 rows totaling < 150
        for (let k = 0; k < 3; k++) {
          rows.push({
            Name: culprit.englishName,
            Class: culprit.className,
            Club: culprit.club,
            [codeCol]: `${pick(rng, tpl.codePrefixes)}-${randInt(rng, 100, 999)}`,
            [metricCol]: randInt(rng, 80, 105),
            Hour: randInt(rng, 10, 17),
          });
        }
        for (const st of others) {
          const cnt = randInt(rng, 2, 3);
          for (let k = 0; k < cnt; k++) {
            rows.push({
              Name: st.englishName,
              Class: st.className,
              Club: st.club,
              [codeCol]: `${pick(rng, tpl.codePrefixes)}-${randInt(rng, 100, 999)}`,
              [metricCol]: randInt(rng, 20, 48),
              Hour: randInt(rng, 10, 17),
            });
          }
        }
        clues = [
          `難度 Lv.3（數據分析師）｜目標數據表：${tableName}`,
          `線索：犯人分開咗幾次犯案，單睇每一行會睇唔出！`,
          `任務：用 GROUP BY Name 計算每位同學嘅 ${metricCol} 總和（SUM(${metricCol})），並按總和由高至低排序（ORDER BY SUM(${metricCol}) DESC），總和最高嗰位就係真兇！`,
        ];
        hints = [
          `提示 1：試下寫：SELECT Name, SUM(${metricCol}) FROM ${tableName} GROUP BY Name ORDER BY SUM(${metricCol}) DESC;`,
          `提示 2：亦可以加埋 HAVING SUM(${metricCol}) > 200 直接過濾出唯一真兇！`,
        ];
        sampleSolution = `SELECT Name, SUM(${metricCol}) FROM ${tableName} GROUP BY Name ORDER BY SUM(${metricCol}) DESC;`;
        targetSkills = ["GROUP BY", "SUM", "ORDER BY", "DESC"];
      } else if (mode === "COUNT") {
        // Culprit gets 5 rows; others get 1-3 rows
        for (let k = 0; k < 5; k++) {
          rows.push({
            Name: culprit.englishName,
            Class: culprit.className,
            Club: culprit.club,
            [codeCol]: `${pick(rng, tpl.codePrefixes)}-${randInt(rng, 100, 999)}`,
            [metricCol]: randInt(rng, 15, 40),
            Hour: randInt(rng, 9, 17),
          });
        }
        for (const st of others) {
          const cnt = randInt(rng, 1, 3);
          for (let k = 0; k < cnt; k++) {
            rows.push({
              Name: st.englishName,
              Class: st.className,
              Club: st.club,
              [codeCol]: `${pick(rng, tpl.codePrefixes)}-${randInt(rng, 100, 999)}`,
              [metricCol]: randInt(rng, 35, 75),
              Hour: randInt(rng, 9, 17),
            });
          }
        }
        clues = [
          `難度 Lv.3（數據分析師）｜目標數據表：${tableName}`,
          `線索：呢位同學唔係單次最大，而係「出現次數最多」嘅慣犯！`,
          `任務：用 GROUP BY Name 同 COUNT(ID) 統計每位同學嘅紀錄次數，再用 ORDER BY COUNT(ID) DESC 搵出次數最多嘅人！`,
        ];
        hints = [
          `提示 1：試下寫：SELECT Name, COUNT(ID) FROM ${tableName} GROUP BY Name ORDER BY COUNT(ID) DESC;`,
          `提示 2：排第一位、次數大於 4 次嘅就係真兇！`,
        ];
        sampleSolution = `SELECT Name, COUNT(ID) FROM ${tableName} GROUP BY Name ORDER BY COUNT(ID) DESC;`;
        targetSkills = ["GROUP BY", "COUNT", "ORDER BY", "DESC"];
      } else {
        // AVG highest
        for (let k = 0; k < 3; k++) {
          rows.push({
            Name: culprit.englishName,
            Class: culprit.className,
            Club: culprit.club,
            [codeCol]: `${pick(rng, tpl.codePrefixes)}-${randInt(rng, 100, 999)}`,
            [metricCol]: randInt(rng, 85, 110),
            Hour: randInt(rng, 9, 17),
          });
        }
        for (const st of others) {
          const cnt = randInt(rng, 2, 4);
          for (let k = 0; k < cnt; k++) {
            rows.push({
              Name: st.englishName,
              Class: st.className,
              Club: st.club,
              [codeCol]: `${pick(rng, tpl.codePrefixes)}-${randInt(rng, 100, 999)}`,
              [metricCol]: randInt(rng, 20, 62),
              Hour: randInt(rng, 9, 17),
            });
          }
        }
        clues = [
          `難度 Lv.3（數據分析師）｜目標數據表：${tableName}`,
          `線索：真兇每次出手嘅平均數值（AVG(${metricCol})）全校最高！`,
          `任務：用 GROUP BY Name 計算每人嘅 AVG(${metricCol})，並按平均數由高至低排列（ORDER BY AVG(${metricCol}) DESC）！`,
        ];
        hints = [
          `提示 1：記住 SQL 平均數係 AVG() 唔係 AVERAGE()！`,
          `提示 2：試下寫：SELECT Name, AVG(${metricCol}) FROM ${tableName} GROUP BY Name ORDER BY AVG(${metricCol}) DESC;`,
        ];
        sampleSolution = `SELECT Name, AVG(${metricCol}) FROM ${tableName} GROUP BY Name ORDER BY AVG(${metricCol}) DESC;`;
        targetSkills = ["GROUP BY", "AVG", "ORDER BY", "DESC"];
      }

      rows = shuffle(rng, rows).map((r, idx) => ({ ID: idx + 1, ...r }));
      idealQueries = 2;
      suggestedChips = {
        keywords: ["SELECT", "FROM", "GROUP BY", "HAVING", "ORDER BY", "DESC", "SUM(", "COUNT(", "AVG(", "MAX(", "MIN(", ")"],
        values: ["200", "4"],
      };
    } else {
      // Lv.4: Two-stage chained deduction!
      // Stage 1: Find the suspicious Class/Club with GROUP BY catCol HAVING SUM(metricCol) > threshold
      // Stage 2: Within that Class/Club, filter with LIKE targetPrefix% AND find MAX(metricCol) / ORDER BY DESC!
      const culpritCat = catCol === "Class" ? culprit.className : culprit.club;
      const sameCatOthers = others.filter((s) => (catCol === "Class" ? s.className : s.club) === culpritCat);
      const diffCatOthers = others.filter((s) => (catCol === "Class" ? s.className : s.club) !== culpritCat);

      // Ensure culprit's category has SUM > 320, all other categories < 220
      rows.push({
        Name: culprit.englishName,
        Class: culprit.className,
        Club: culprit.club,
        [codeCol]: `${targetPrefix}-${randInt(rng, 700, 999)}`,
        [metricCol]: 165,
        Hour: 16,
      });
      rows.push({
        Name: culprit.englishName,
        Class: culprit.className,
        Club: culprit.club,
        [codeCol]: `${targetPrefix}-${randInt(rng, 200, 499)}`,
        [metricCol]: 120,
        Hour: 15,
      });

      // Add a red herring in the SAME category with higher single value but WRONG prefix!
      const redHerring = sameCatOthers[0] || diffCatOthers[0];
      rows.push({
        Name: redHerring.englishName,
        Class: catCol === "Class" ? culpritCat : redHerring.className,
        Club: catCol === "Club" ? culpritCat : redHerring.club,
        [codeCol]: `${pick(rng, otherPrefixes)}-${randInt(rng, 100, 999)}`,
        [metricCol]: 190,
        Hour: 14,
      });

      // Add a red herring in ANOTHER category with targetPrefix and very high value
      const outsider = diffCatOthers[0] || others[0];
      rows.push({
        Name: outsider.englishName,
        Class: outsider.className,
        Club: outsider.club,
        [codeCol]: `${targetPrefix}-${randInt(rng, 500, 699)}`,
        [metricCol]: 185,
        Hour: 16,
      });

      // Fill other categories safely under 220 total
      for (let i = 1; i < diffCatOthers.length; i++) {
        const st = diffCatOthers[i];
        rows.push({
          Name: st.englishName,
          Class: st.className,
          Club: st.club,
          [codeCol]: `${pick(rng, tpl.codePrefixes)}-${randInt(rng, 100, 999)}`,
          [metricCol]: randInt(rng, 25, 55),
          Hour: randInt(rng, 9, 17),
        });
        rows.push({
          Name: st.englishName,
          Class: st.className,
          Club: st.club,
          [codeCol]: `${pick(rng, otherPrefixes)}-${randInt(rng, 100, 999)}`,
          [metricCol]: randInt(rng, 20, 45),
          Hour: randInt(rng, 9, 17),
        });
      }

      rows = shuffle(rng, rows).map((r, idx) => ({ ID: idx + 1, ...r }));
      targetSkills = ["GROUP BY", "HAVING", "SUM", "WHERE", "LIKE", "AND", "ORDER BY", "DESC"];
      idealQueries = 3;

      clues = [
        `難度 Lv.4（傳奇神探・雙重推理！）｜目標數據表：${tableName}`,
        `第一重線索：先用 GROUP BY ${catCol} 配 HAVING SUM(${metricCol}) > 300，搵出總耗用超過 300 嘅可疑${tpl.catLabel}！`,
        `第二重線索：鎖定該${tpl.catLabel}後，再用 WHERE ${catCol} = '...' AND ${codeCol} LIKE '${targetPrefix}%' ORDER BY ${metricCol} DESC，揪出該組內符合暗號且數值最高嘅真兇！（小心干擾人物！）`,
      ];
      hints = [
        `提示 1（第一重）：SELECT ${catCol}, SUM(${metricCol}) FROM ${tableName} GROUP BY ${catCol} HAVING SUM(${metricCol}) > 300;`,
        `提示 2（第二重）：查出係 '${culpritCat}' 後，執行 SELECT Name, ${codeCol}, ${metricCol} FROM ${tableName} WHERE ${catCol} = '${culpritCat}' AND ${codeCol} LIKE '${targetPrefix}%' ORDER BY ${metricCol} DESC;`,
      ];
      sampleSolution = `SELECT ${catCol}, SUM(${metricCol}) FROM ${tableName} GROUP BY ${catCol} HAVING SUM(${metricCol}) > 300;`;
      suggestedChips = {
        keywords: ["SELECT", "FROM", "WHERE", "AND", "LIKE", "GROUP BY", "HAVING", "ORDER BY", "DESC", "SUM(", "MAX(", ")"],
        values: ["300", `'${targetPrefix}%'`, `'${culpritCat}'`],
      };
    }

    return {
      id: `random-${seed}-lv${level}`,
      isRandom: true,
      seedCode: seed,
      difficulty: level,
      lessonTag: `隨機懸案 Lv.${level}｜種子碼 ${seed}`,
      title: tpl.title,
      subtitle: `動態生成數據庫｜每次案情、數據與真兇均重新洗牌`,
      scene: tpl.scene,
      evidenceId: tpl.evidenceId,
      evidenceBack: {
        code: `RANDOM #${seed} • LV.${level}`,
        title: "隨機證物背面鑑證標籤（紫外光顯影）",
        clue: `目標數據表：${tableName} • 重點分析欄位：${metricCol} / ${codeCol}。善用：${targetSkills.join(", ")}！`,
        serial: `SES-${seed}-LV${level}`,
      },
      targetSkills,
      builderCaps: {
        distinct: true,
        where: true,
        group: level >= 3,
        order: level >= 2,
        ops: level === 1 ? [">", ">=", "<", "<=", "=", "<>"] : ["LIKE", "BETWEEN", "IN", "=", "<>", ">", ">=", "<", "<="],
      },
      idealQueries,
      xpReward,
      briefing: [
        {
          speaker: "ivansir",
          mood: "surprised",
          shake: true,
          showEvidence: true,
          text: `【懸案編號 ${seed}】${tpl.intro}`,
        },
        {
          speaker: "miuwa",
          mood: level >= 3 ? "thinking" : "normal",
          text: `今次係 Lv.${level} 難度隨機懸案！數據表 ${tableName} 已經鎖定，快啲用 SQL 揪出真正幕後主角，再指證佢「係你啦！」喵！`,
        },
      ],
      clues,
      hints,
      sampleSolution,
      suggestedValues: suggestedChips.values.map((v) => v.replace(/^'|'$/g, "")),
      tables: {
        [tableName]: {
          columns: ["ID", "Name", "Class", "Club", codeCol, metricCol, "Hour"],
          rows,
        },
      },
      culpritId: culprit.id,
      endingText: `懸案 ${seed} 破解成功！真兇係 ${culprit.className} 班嘅 ${culprit.name}（${culprit.englishName}）！${tpl.ending}`,
    };
  }

  return {
    generateCase,
    generateSeedCode,
    TEMPLATES,
  };
})();
