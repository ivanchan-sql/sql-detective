/**
 * ============================================================
 * 《慈幼 SQL 偵探》主線教學故事模式 (5 大案件)
 * ============================================================
 * 100% 緊貼慈幼英文學校中三《數據庫結構及基本查詢(SQL)》第 1–5 課筆記
 * 每句對白支援表情差分 (mood: "normal" | "surprised" | "thinking")
 * 及證物彈出演出 (showEvidence: true) + 按課次解鎖 SQL 句式槽 (builderCaps)
 */

window.STORY_CASES = [
  // ==================== 第 1 案 ====================
  {
    id: "story-1",
    chapter: 1,
    lessonTag: "第 1 課｜SELECT & DISTINCT",
    title: "414 創科角：消失的金色 USB",
    subtitle: "學會從數據表抽絲剝繭，認識欄位、記錄與不重複查詢",
    scene: "room414",
    evidenceId: "usb",
    evidenceBack: {
      code: "EVIDENCE #01 • USB-414",
      title: "USB 背面雷射刻字（紫外光顯影）",
      clue: "刻有「ZONE: 3D_Printer」字樣！請從 Room414_Log 查出邊位同學執行過 Take_USB！",
      serial: "SES-414-USB-001",
    },
    difficulty: 1,
    targetSkills: ["SELECT", "FROM", "DISTINCT"],
    builderCaps: { distinct: true, where: false, group: false, order: false },
    idealQueries: 2,
    xpReward: 100,
    briefing: [
      {
        speaker: "ivansir",
        mood: "surprised",
        shake: true,
        text: "大件事喇！各位中三探員，頭先放喺 414 創科角 3D 打印區嘅『金色系統 USB』竟然唔見咗！入面有聽日創科比賽嘅最終程式碼呀！",
      },
      {
        speaker: "miuwa",
        mood: "surprised",
        showEvidence: true,
        text: "喵？！竟然有人喺我眼皮底下拎走證物？好彩 414 創科角嘅智能系統已經將今日所有人嘅出入操作記錄喺 Room414_Log 數據表入面！",
      },
      {
        speaker: "ivansir",
        mood: "thinking",
        text: "呢宗案正好用上第 1 課嘅 SQL 基本功：你可以先用 SELECT * FROM Room414_Log 睇晒成張紀錄表，亦可以試用 DISTINCT 睇下創科角有邊幾個區域有人活動過！",
      },
      {
        speaker: "miuwa",
        mood: "hacker",
        text: "鎖定喺 3D_Printer 區域執行過 Take_USB 嘅人之後，就撳『指證嫌疑人』大嗌一聲「係你啦！」捉佢出嚟喵！",
      },
    ],
    clues: [
      "任務 1：先查詢 Room414_Log 嘅 Zone 欄位，再試下剔選「DISTINCT」比較一下（會由 10 行濃縮到 4 個不重複區域！注意：揀 * 因為包含獨一無二嘅 LogID，DISTINCT 係唔會減少行數㗎！）。",
      "任務 2：點選 Name、Zone、Action 欄位查閱詳細操作紀錄。",
      "破案目標：找出邊位同學喺 3D_Printer 區域執行過 Take_USB！（留意數據表用英文名，可對照嫌疑人卡片如 Sam、Hin、Long…）",
    ],
    hints: [
      "提示 1：想體驗 DISTINCT 嘅威力，先唔好揀 *！試下淨係揀 Zone，先執行一次（10 行），再剔 DISTINCT 執行一次（即刻變 4 行）！",
      "提示 2：跟住揀 Name、Zone、Action（唔剔 DISTINCT）嚟查清每個同學做過咩。",
      "提示 3：留意 Action 一欄寫住 Take_USB 嘅係邊位同學！",
    ],
    sampleSolution: "SELECT Name, Zone, Action FROM Room414_Log;",
    suggestedValues: ["'3D_Printer'", "'Take_USB'"],
    tables: {
      Room414_Log: {
        columns: ["LogID", "Name", "Class", "Zone", "Action", "Time"],
        rows: [
          { LogID: 1, Name: "Sam", Class: "3A", Zone: "VR_Zone", Action: "Test_VR", Time: "12:35" },
          { LogID: 2, Name: "Lok", Class: "3C", Zone: "VR_Zone", Action: "Play_Demo", Time: "12:38" },
          { LogID: 3, Name: "Hin", Class: "3B", Zone: "VR_Zone", Action: "Watch_Demo", Time: "12:40" },
          { LogID: 4, Name: "Kit", Class: "3B", Zone: "Robotics_Bench", Action: "Charge_iPad", Time: "12:42" },
          { LogID: 5, Name: "Him", Class: "3D", Zone: "Robotics_Bench", Action: "Debug_Sensor", Time: "12:44" },
          { LogID: 6, Name: "Sam", Class: "3A", Zone: "Robotics_Bench", Action: "Check_Code", Time: "12:45" },
          { LogID: 7, Name: "MiuWa", Class: "CAT", Zone: "Snack_Corner", Action: "Nap_On_Keyboard", Time: "12:46" },
          { LogID: 8, Name: "MiuWa", Class: "CAT", Zone: "Snack_Corner", Action: "Find_Fishball", Time: "12:47" },
          { LogID: 9, Name: "Long", Class: "3A", Zone: "3D_Printer", Action: "Take_USB", Time: "12:48" },
          { LogID: 10, Name: "Kit", Class: "3B", Zone: "3D_Printer", Action: "Check_Nozzle", Time: "12:52" },
        ],
      },
    },
    culpritId: "long",
    testimonies: {
      sa: "我今日只係喺 VR_Zone 試玩同埋喺 Robotics_Bench 幫手 Check_Code，根本冇行近過 3D 打印機！",
      hin: "我今日只係喺 VR_Zone 睇同學示範（Watch_Demo），完全冇去過 3D_Printer，唔知金色 USB 去咗邊。",
      long: "下？我今日根本冇去過 3D_Printer 區域喎，連金色 USB 咩樣都未見過！",
      lok: "我淨係喺 VR_Zone 玩咗陣 VR Demo 就趕去操場練跑喇，唔關我事呀！",
      kit: "我先喺 Robotics_Bench 幫啲 iPad 叉電，之後去 3D_Printer 都只係檢查噴嘴（Check_Nozzle），絕對冇拎過金色 USB！",
      him: "我一路喺 Robotics_Bench 調緊感應器，可以問阿 Sa 做證。",
    },
    breakdownLine: "唔……唔可能！！我明明趁無人行去 3D 打印機借一借啫，點解你哋會知我喺 12:48 拎咗隻 USB？！",
    endingText:
      "真相大白！原來係阿朗（Long）喺 12:48 去 3D 打印區拎咗金色 USB 去印機械人齒輪，急住落堂唔記得放返原位。佢紅晒面即刻交返出嚟，仲話以後一定寫低借用紀錄！",
  },

  // ==================== 第 2 案 ====================
  {
    id: "story-2",
    chapter: 2,
    lessonTag: "第 2 課｜WHERE & 運算子",
    title: "食物部：秘製燒賣神隱事件",
    subtitle: "運用 WHERE 與數學運算子 (=, <, <=, >, >=, <>) 鎖定可疑訂單",
    scene: "canteen",
    evidenceId: "siumai",
    evidenceBack: {
      code: "EVIDENCE #02 • RECEIPT",
      title: "食物部收據背面印章（紫外光顯影）",
      clue: "大額特餐印章：Qty >= 10 且 Price <> 30（注意：魚蛋同燒賣價錢唔同！）。",
      serial: "SES-CANTEEN-105",
    },
    difficulty: 1,
    targetSkills: ["WHERE", ">=", "<>"],
    builderCaps: { distinct: true, where: true, group: false, order: false, ops: ["=", "<>", ">", ">=", "<", "<="] },
    idealQueries: 2,
    xpReward: 120,
    briefing: [
      {
        speaker: "miuwa",
        mood: "surprised",
        shake: true,
        text: "喵——大災難呀！！慈幼學校食物部限量 15 粒『秘製魚蛋燒賣』一轉眼俾人掃清光，連我最愛嘅嗰串都冇埋！！",
      },
      {
        speaker: "ivansir",
        mood: "thinking",
        showEvidence: true,
        text: "冷靜啲 Miu Wa！食物部姨姨畀咗張電子落單表 Canteen_Orders 我哋。佢記得掃貨嗰位同學買嘅數量（Qty）大於或等於 10，而且價錢（Price）唔等於 30 蚊！",
      },
      {
        speaker: "miuwa",
        mood: "normal",
        text: "用第 2 課嘅 WHERE 同數學運算子（>=、<>）過濾 Canteen_Orders，即刻將呢個神秘大食怪揪出嚟！",
      },
    ],
    clues: [
      "線索 1：目標數據表係 Canteen_Orders。",
      "線索 2：掃貨者一次過買咗 Qty >= 10（大於或等於 10 粒）。",
      "線索 3：同時 Price <> 30（金額唔等於 30 蚊），而且項目係 Siumai！",
    ],
    hints: [
      "提示 1：喺「篩選條件 WHERE」加一條：Qty >= 10。",
      "提示 2：想更精準可以加埋第二條條件 AND Price <> 30，即刻淨返唯一真兇！",
      "提示 3：標準寫法：SELECT Name, Class, Item, Qty, Price FROM Canteen_Orders WHERE Qty >= 10 AND Price <> 30;",
    ],
    sampleSolution: "SELECT Name, Class, Item, Qty, Price FROM Canteen_Orders WHERE Qty >= 10 AND Price <> 30;",
    suggestedValues: ["10", "30", "Siumai", "Fishball"],
    tables: {
      Canteen_Orders: {
        columns: ["OrderID", "Name", "Class", "Item", "Qty", "Price", "Time"],
        rows: [
          { OrderID: 101, Name: "Sam", Class: "3A", Item: "Siumai", Qty: 5, Price: 12, Time: "10:15" },
          { OrderID: 102, Name: "Hin", Class: "3B", Item: "LemonTea", Qty: 2, Price: 16, Time: "10:16" },
          { OrderID: 103, Name: "Kit", Class: "3B", Item: "Fishball", Qty: 10, Price: 30, Time: "10:17" },
          { OrderID: 104, Name: "Long", Class: "3A", Item: "Siumai", Qty: 6, Price: 15, Time: "10:18" },
          { OrderID: 105, Name: "Lok", Class: "3C", Item: "Siumai", Qty: 15, Price: 36, Time: "10:19" },
          { OrderID: 106, Name: "Him", Class: "3D", Item: "Sandwich", Qty: 1, Price: 14, Time: "10:20" },
          { OrderID: 107, Name: "IvanSir", Class: "STAFF", Item: "Coffee", Qty: 1, Price: 12, Time: "10:21" },
          { OrderID: 108, Name: "Sam", Class: "3A", Item: "Fishball", Qty: 4, Price: 10, Time: "10:22" },
        ],
      },
    },
    culpritId: "lok",
    testimonies: {
      sa: "我小息只係買咗 5 粒燒賣（$12），邊有掃光全場咁誇張！",
      hin: "我今日只係買咗兩盒凍檸茶，一粒燒賣都冇買過。",
      long: "我買咗 6 粒燒賣咋，走嗰陣明明仲有好多剩！",
      lok: "冤枉呀！我今日連燒賣都冇買過超過 3 粒，我點會掃晒最後嗰盤呀！",
      kit: "我係買咗 10 粒，但係魚蛋（$30）嚟㗎，唔係秘製燒賣！",
      him: "我淨係買咗份三文治，完全唔關我事。",
    },
    breakdownLine: "嚇？！食物部電子單連我買咗 15 粒燒賣、畀咗 $36 都記低埋？！好啦好啦我認……跑完步真係好肚餓嘛！",
    endingText:
      "捉到喇！係 3C 班阿樂（Lok）！佢啱啱跑完 1500 米田徑練習餓到發慌，一口氣買咗 15 粒燒賣（$36）分畀田徑隊隊友。阿樂見 Miu Wa 眼甘甘望住，即刻請返佢食兩粒魚蛋和解！",
  },

  // ==================== 第 3 案 ====================
  {
    id: "story-3",
    chapter: 3,
    lessonTag: "第 3 課｜BETWEEN, IN & LIKE",
    title: "學校正門：撕裂的暗號字條",
    subtitle: "用 BETWEEN 範圍、IN 清單與 LIKE (%) 破譯模糊線索",
    scene: "frontgate",
    evidenceId: "note",
    evidenceBack: {
      code: "EVIDENCE #03 • TORN NOTE",
      title: "撕裂字條背面壓痕（紫外光顯影）",
      clue: "卡號包含「414」(LIKE '%414%')，班別屬於 3A 或 3B，AccessLevel 介乎 4 至 7！",
      serial: "SES-GATE-414",
    },
    difficulty: 2,
    targetSkills: ["BETWEEN", "IN", "LIKE"],
    builderCaps: { distinct: true, where: true, group: false, order: false, ops: ["LIKE", "BETWEEN", "IN", "=", "<>", ">=", "<="] },
    idealQueries: 2,
    xpReward: 150,
    briefing: [
      {
        speaker: "ivansir",
        mood: "surprised",
        showEvidence: true,
        text: "今朝行過慈幼英文學校正門天橋底，執到一張撕爛咗一半嘅神秘字條，上面寫住 414 創科角伺服器密碼嘅暗號！",
      },
      {
        speaker: "miuwa",
        mood: "thinking",
        text: "等我用放大鏡睇清楚喵……字條甩晒色，淨係睇到 3 條模糊線索：佢張門禁卡號（CardCode）帶有「414」、班別係 3A 或者 3B、而且權限分數（AccessLevel）喺 4 同 7 之間！",
      },
      {
        speaker: "ivansir",
        mood: "normal",
        text: "第 3 課三個神器出場喇！用 LIKE '%414%' 搵卡號、IN ('3A', '3B') 篩班別、BETWEEN 4 AND 7 篩權限範圍，一網打盡！",
      },
    ],
    clues: [
      "線索 1：目標人物嘅 CardCode 帶有 414（使用 LIKE '%414%'）。",
      "線索 2：目標班別係 3A 或 3B（使用 IN ('3A', '3B')）。",
      "線索 3：AccessLevel 介乎 4 至 7 之間（使用 BETWEEN 4 AND 7）。",
    ],
    hints: [
      "提示 1：喺 WHERE 條件揀 CardCode → LIKE → %414%。",
      "提示 2：再按「+ 加條件」加上 Class → IN → 3A, 3B 同埋 AccessLevel → BETWEEN → 4 至 7！",
      "提示 3：標準寫法：SELECT Name, Class, CardCode, AccessLevel FROM Gate_Access WHERE CardCode LIKE '%414%' AND Class IN ('3A', '3B') AND AccessLevel BETWEEN 4 AND 7;",
    ],
    sampleSolution:
      "SELECT Name, Class, CardCode, AccessLevel FROM Gate_Access WHERE CardCode LIKE '%414%' AND Class IN ('3A', '3B') AND AccessLevel BETWEEN 4 AND 7;",
    suggestedValues: ["%414%", "3A, 3B", "4 AND 7"],
    tables: {
      Gate_Access: {
        columns: ["ID", "Name", "Class", "Club", "CardCode", "AccessLevel", "EntryTime"],
        rows: [
          { ID: 1, Name: "Sam", Class: "3A", Club: "ICT", CardCode: "SES-414-01", AccessLevel: 2, EntryTime: "07:52" },
          { ID: 2, Name: "Hin", Class: "3B", Club: "Library", CardCode: "SES-414-08", AccessLevel: 6, EntryTime: "07:45" },
          { ID: 3, Name: "Long", Class: "3A", Club: "Robotics", CardCode: "SES-202-03", AccessLevel: 5, EntryTime: "07:58" },
          { ID: 4, Name: "Lok", Class: "3C", Club: "Sports", CardCode: "SES-414-09", AccessLevel: 5, EntryTime: "07:40" },
          { ID: 5, Name: "Kit", Class: "3B", Club: "ICT", CardCode: "SES-414-02", AccessLevel: 9, EntryTime: "07:49" },
          { ID: 6, Name: "Him", Class: "3D", Club: "Robotics", CardCode: "SES-414-12", AccessLevel: 6, EntryTime: "07:55" },
          { ID: 7, Name: "MiuWa", Class: "CAT", Club: "Patrol", CardCode: "CAT-999-00", AccessLevel: 10, EntryTime: "07:30" },
        ],
      },
    },
    culpritId: "hin",
    testimonies: {
      sa: "我張門禁卡 AccessLevel 得 2 級咋，點會喺 4 至 7 之間！",
      hin: "張字條唔係我跌嘅……我係圖書館學會，邊會有關於 414 嘅門禁卡號呀？",
      long: "我張卡係 SES-202 開頭，根本冇 414 呢三個數字！",
      lok: "我係 3C 班㗎，線索唔係話 3A 或 3B 班咩？",
      kit: "我係數碼管理員，權限去到 9 級，高過 7 級好多啦！",
      him: "我係 3D 班，唔喺 3A 或 3B 班名單入面。",
    },
    breakdownLine: "哎呀！！竟然用 LIKE '%414%' 同 BETWEEN 一次過查到我張 SES-414-08（6 級權限）……原來真係我跌咗張活動備忘！",
    endingText:
      "破案！原來係 3B 班阿軒（Hin）！虛驚一場——張字條係佢幫圖書館同創科角籌備「AI 閱讀週」嘅工作備忘，行過天橋唔小心跌咗。佢多謝各位 SQL 偵探幫手搵返，冇洩露密碼！",
  },

  // ==================== 第 4 案 ====================
  {
    id: "story-4",
    chapter: 4,
    lessonTag: "第 4 課｜ORDER BY, AND & OR",
    title: "414 創科角：計分榜 999 分異常案",
    subtitle: "結合 AND / OR 複合篩選與 ORDER BY (ASC / DESC) 排序揪出異常",
    scene: "room414",
    evidenceId: "lan",
    evidenceBack: {
      code: "EVIDENCE #04 • RJ45 CABLE",
      title: "LAN 線標籤背面（紫外光顯影）",
      clue: "連接埠：PC-08 • 異常時間：Hour >= 16 • 記得用 ORDER BY Score DESC 排最高分！",
      serial: "SES-414-PC08",
    },
    difficulty: 2,
    targetSkills: ["AND", "OR", "ORDER BY", "DESC"],
    builderCaps: { distinct: true, where: true, group: false, order: true, ops: ["=", "<>", ">=", "<=", ">", "<", "IN"] },
    idealQueries: 2,
    xpReward: 180,
    briefing: [
      {
        speaker: "ivansir",
        mood: "surprised",
        shake: true,
        showEvidence: true,
        text: "出事喇！414 創科角嘅『中三編程挑戰賽』計分榜突然出現離奇 999 分，而且機櫃後面仲有條 LAN 線俾人鬆開過！",
      },
      {
        speaker: "miuwa",
        mood: "thinking",
        text: "我查到可疑改動發生喺下午 4 點或之後（Hour >= 16），而且目標屬於 ICT 學會 或者 Robotics 學會！小心喎，晏晝 1 點有條干擾紀錄唔好中伏喵！",
      },
      {
        speaker: "ivansir",
        mood: "normal",
        text: "記住第 4 課秘訣：篩選條件用 AND / OR（或者 IN）鎖定學會同時段，再加 ORDER BY Score DESC 由高至低排，第一行就係真兇！",
      },
    ],
    clues: [
      "線索 1：學會屬於 'ICT' 或 'Robotics'，並且時段 Hour >= 16。",
      "線索 2：開啟排序 ORDER BY Score DESC（降序由高至低，小心唔好寫錯 DECS！）。",
      "破案目標：找出排第一位、分數異常超高嘅同學！",
    ],
    hints: [
      "提示 1：篩選條件：Club IN ('ICT', 'Robotics') 並加上 AND Hour >= 16（手打記住括號：(Club = 'ICT' OR Club = 'Robotics') AND Hour >= 16）。",
      "提示 2：喺「排序 ORDER BY」揀 Score 同 DESC（降序）。",
      "提示 3：標準寫法：SELECT Name, Class, Club, Score, Hour FROM ICT_Scores WHERE (Club = 'ICT' OR Club = 'Robotics') AND Hour >= 16 ORDER BY Score DESC;",
    ],
    sampleSolution:
      "SELECT Name, Class, Club, Score, Hour FROM ICT_Scores WHERE (Club = 'ICT' OR Club = 'Robotics') AND Hour >= 16 ORDER BY Score DESC;",
    suggestedValues: ["ICT, Robotics", "16", "ICT", "Robotics"],
    tables: {
      ICT_Scores: {
        columns: ["ID", "Name", "Class", "Club", "Score", "Hour", "Terminal"],
        rows: [
          { ID: 1, Name: "Sam", Class: "3A", Club: "ICT", Score: 92, Hour: 16, Terminal: "PC-02" },
          { ID: 2, Name: "Hin", Class: "3B", Club: "Library", Score: 88, Hour: 16, Terminal: "PC-05" },
          { ID: 3, Name: "Long", Class: "3A", Club: "Robotics", Score: 95, Hour: 17, Terminal: "PC-04" },
          { ID: 4, Name: "Lok", Class: "3C", Club: "Sports", Score: 980, Hour: 13, Terminal: "PC-11" },
          { ID: 5, Name: "Kit", Class: "3B", Club: "ICT", Score: 999, Hour: 16, Terminal: "PC-08" },
          { ID: 6, Name: "Him", Class: "3D", Club: "Robotics", Score: 96, Hour: 15, Terminal: "PC-09" },
          { ID: 7, Name: "Sam", Class: "3A", Club: "ICT", Score: 85, Hour: 14, Terminal: "PC-02" },
          { ID: 8, Name: "Kit", Class: "3B", Club: "ICT", Score: 91, Hour: 15, Terminal: "PC-08" },
        ],
      },
    },
    culpritId: "kit",
    testimonies: {
      sa: "我下晝 4 點係喺 PC-02 交過分，但係正常 92 分，點會係 999 分！",
      hin: "我係 Library 學會，唔屬於 ICT 或者 Robotics 學會呀。",
      long: "我 5 點喺 PC-04 拎 95 分，完全係靠實力！",
      lok: "我晏晝 1 點（Hour 13）係見過系統怪怪哋，但我唔係 ICT 亦唔係放學後登入！",
      kit: "唔係我呀！我下晝 4 點只係做緊日常系統維護，點會改到 999 分咁誇張！",
      him: "我 3 點（Hour 15）就已經離開咗創科角，4 點後冇再登入過。",
    },
    breakdownLine: "大鑊！！你哋用 ORDER BY Score DESC 一排就見到我 16:00 喺 PC-08 上傳嗰個 999 測試分！對唔住 Ivan Sir，我即刻刪返！",
    endingText:
      "水落石出！係 3B 班數碼管理員阿傑（Kit）！佢下晝 4 點喺 PC-08 幫比賽計分系統做壓力測試，輸入咗 999 測試分但忘記切去測試資料庫，搞到全場以為有外星人刷新紀錄！",
  },

  // ==================== 第 5 案 ====================
  {
    id: "story-5",
    chapter: 5,
    lessonTag: "第 5 課｜GROUP BY, 聚合函數 & HAVING",
    title: "終極大案：食物部異常大單與神秘金主",
    subtitle: "綜合運用 GROUP BY、SUM、COUNT、AVG、MAX、HAVING 查出幕後主角",
    scene: "canteen",
    evidenceId: "tuna_ledger",
    evidenceBack: {
      code: "EVIDENCE #05 • AUDIT & TUNA",
      title: "學生會核數賬本與 $95 頂級貓罐頭",
      clue: "賬本紅筆圈出：先用 GROUP BY Class ＋ HAVING SUM(Amount) > 250 揪出異常班別，再鎖定該班買豪華貓罐頭嘅神秘金主！",
      serial: "SES-AUDIT-300",
    },
    difficulty: 3,
    targetSkills: ["GROUP BY", "SUM", "MAX", "COUNT", "HAVING", "ORDER BY"],
    builderCaps: { distinct: false, where: true, group: true, order: true, ops: ["=", "<>", ">", ">=", "<", "<="] },
    idealQueries: 3,
    xpReward: 250,
    briefing: [
      {
        speaker: "ivansir",
        mood: "surprised",
        text: "嚟到中三最終大案！學生會核數發現今個星期食物部出現一筆超巨額集體消費，某個班別嘅消費總和（SUM(Amount)）竟然衝破 $250！",
      },
      {
        speaker: "miuwa",
        mood: "happy",
        shake: true,
        showEvidence: true,
        text: "聽講訂單入面仲暗藏『頂級吞拿魚豪華罐頭』呀喵！！邊個咁大手筆？快啲用第 5 課嘅 GROUP BY Class 同 SUM(Amount) 配 HAVING SUM(Amount) > 250 搵出超標班別！",
      },
      {
        speaker: "ivansir",
        mood: "thinking",
        text: "搵到係邊一班之後，再用 WHERE 鎖定該班、GROUP BY Name 計算每位同學嘅 SUM(Amount) 同 MAX(Amount)，就能揪出真正嘅幕後神秘金主！",
      },
    ],
    clues: [
      "第 1 步（分班統計）：用 GROUP BY Class 計算 SUM(Amount)（可加 HAVING SUM(Amount) > 250），找出總消費最高嘅超標班別。",
      "第 2 步（鎖定人物）：再針對該班（WHERE Class = '...'）用 GROUP BY Name 統計 SUM(Amount) / MAX(Amount) 鎖定神秘金主！",
      "額外探索：亦可以加埋 COUNT(ID) 或 AVG(Amount) 比較各班平均消費！",
    ],
    hints: [
      "提示 1（搵班別）：喺「分組統計 GROUP BY」揀 Class，統計函數揀 SUM(Amount)，HAVING 設 > 250，按執行就搵到係 3D 班！",
      "提示 2（搵主角）：喺 WHERE 設 Class = 3D，GROUP BY 改揀 Name，即刻見到邊位同學消費最高！",
      "提示 3：標準寫法：SELECT Class, COUNT(ID), SUM(Amount) FROM Campus_Spend GROUP BY Class HAVING SUM(Amount) > 250 ORDER BY SUM(Amount) DESC;",
    ],
    sampleSolution:
      "SELECT Class, COUNT(ID), SUM(Amount) FROM Campus_Spend GROUP BY Class HAVING SUM(Amount) > 250 ORDER BY SUM(Amount) DESC;",
    suggestedValues: ["250", "3D", "3A", "3B", "3C"],
    tables: {
      Campus_Spend: {
        columns: ["ID", "Name", "Class", "Club", "Item", "Amount", "Day"],
        rows: [
          { ID: 1, Name: "Sam", Class: "3A", Club: "ICT", Item: "Siumai", Amount: 20, Day: "Mon" },
          { ID: 2, Name: "Long", Class: "3A", Club: "Robotics", Item: "LemonTea", Amount: 16, Day: "Tue" },
          { ID: 3, Name: "Sam", Class: "3A", Club: "ICT", Item: "Noodles", Amount: 28, Day: "Wed" },
          { ID: 4, Name: "Hin", Class: "3B", Club: "Library", Item: "Sandwich", Amount: 18, Day: "Mon" },
          { ID: 5, Name: "Kit", Class: "3B", Club: "ICT", Item: "Fishball", Amount: 24, Day: "Tue" },
          { ID: 6, Name: "Kit", Class: "3B", Club: "ICT", Item: "MilkTea", Amount: 22, Day: "Thu" },
          { ID: 7, Name: "Lok", Class: "3C", Club: "Sports", Item: "Siumai", Amount: 36, Day: "Mon" },
          { ID: 8, Name: "Lok", Class: "3C", Club: "Sports", Item: "EnergyDrink", Amount: 30, Day: "Wed" },
          { ID: 9, Name: "Him", Class: "3D", Club: "Robotics", Item: "Party_SnackBox", Amount: 140, Day: "Thu" },
          { ID: 10, Name: "Him", Class: "3D", Club: "Robotics", Item: "Cat_Tuna_Deluxe", Amount: 95, Day: "Fri" },
          { ID: 11, Name: "Him", Class: "3D", Club: "Robotics", Item: "LemonTea_Pack", Amount: 65, Day: "Fri" },
          { ID: 12, Name: "Long", Class: "3A", Club: "Robotics", Item: "Siumai", Amount: 25, Day: "Fri" },
        ],
      },
    },
    culpritId: "him",
    testimonies: {
      sa: "我哋 3A 班夾埋成個星期都唔過 $100，點會係超標班別！",
      hin: "我喺 3B 班只係買咗份 $18 三文治，慳錢到爆！",
      long: "我買咗兩次小食夾埋都唔夠 $50，邊有錢買 $95 頂級貓罐頭呀！",
      lok: "今次唔係我喇！我 3C 班夾埋都係 $66 咋，唔信你用 GROUP BY 計下！",
      kit: "3B 班總數加埋連 $70 都冇，絕對唔關我哋事！",
      him: "我平時最節儉低調，點會一星期喺食物部使成 $300 蚊呀？一定係計錯數！",
    },
    breakdownLine: "估唔到你哋連 GROUP BY Class ＋ HAVING SUM(Amount) > 250 都識用……好啦，我承認係我偷偷買 $95 頂級吞拿魚罐頭多謝 Miu Wa！",
    endingText:
      "完美破案！！3D 班總消費高達 $300，真正嘅神秘金主就係 3D 班阿謙（Him）！原來佢為咗慶祝創科隊奪獎，秘密訂咗全套派對小食請全隊食，仲專登買埋 $95 頂級吞拿魚罐頭慰勞 Miu Wa！恭喜你完成中三全部 5 課 SQL 實戰！",
  },
  {
    id: "story-6",
    chapter: 6,
    lessonTag: "番外特別篇｜SQL 綜合破案 × 瑜伽特工",
    title: "第 6 案：414 神秘「瑜伽特工」綁架 Miu Wa？！",
    scene: "room414",
    evidenceId: "yoga_mat",
    evidenceBack: {
      code: "EVIDENCE #06 • YOGA MAT",
      title: "青綠瑜伽墊與金罐頭誘餌",
      clue: "瑜伽墊入面夾住「CALVIN-YOGA 貓咪減肥特訓通行證」！用 SQL 查 Visitor_Access 邊位訪客帶住 YogaMat 又拎住 >= 3 罐金罐頭喺 414 出沒！",
      serial: "YOGA-414-CAT",
    },
    difficulty: 3,
    targetSkills: ["SELECT", "WHERE", "LIKE", "AND", "ORDER BY"],
    builderCaps: { distinct: true, where: true, group: true, order: true, ops: ["=", "<>", ">", ">=", "<", "<=", "LIKE"] },
    idealQueries: 2,
    xpReward: 300,
    extraSuspects: [
      {
        id: "yiuyiu",
        name: "Calvin",
        englishName: "Calvin (Yoga)",
        studentId: "V01",
        className: "神秘訪客",
        club: "Yoga",
        glasses: "No",
        region: "HK",
        avatar: "assets/characters/char_yiuyiu_smirk.jpg",
        breakdownAvatar: "assets/characters/char_yiuyiu_busted.jpg",
        trait: "招牌瞇眼大笑、滿手紋身、背住青綠色瑜伽墊",
        bio: "放學後神秘現身 414 創科角嘅潮男訪客，手執金色頂級吞拿魚罐頭，同肥貓 Miu Wa 似乎熟到不得了？！",
      },
    ],
    briefing: [
      {
        speaker: "ivansir",
        mood: "surprised",
        shake: true,
        text: "緊急特別事故！！各位中三神探，頭先轉個身拎部平板，我哋嘅貓偵探 Miu Wa 竟然喺 414 創科角差啲俾人拐走！！",
      },
      {
        speaker: "miuwa",
        mood: "surrender",
        shake: true,
        text: "救命呀喵！！頭先有個背住瑜伽墊嘅神秘訪客衝入嚟想捉我去拉筋！！我唔要上咩『貓式瑜伽減肥班』呀喵——！！",
      },
      {
        speaker: "miuwa",
        mood: "piggy",
        showEvidence: true,
        text: "佢走之前仲夾硬笠咗頂粉紅豬仔帽落我個頭度（生無可戀中……），現場跌低咗張青綠色瑜伽墊同金罐頭誘餌，各位同學快啲用 SQL 幫我查 Visitor_Access 訪客紀錄捉住呢個神秘瑜伽佬呀喵！",
      },
      {
        speaker: "ivansir",
        mood: "glint",
        text: "點解呢把聲同個作風咁熟口面嘅……大家快啲先睇 3D 瑜伽墊證物，再綜合運用 WHERE、LIKE '%Yoga%' 同 ORDER BY 查出 Visitor_Access 裡面邊位神秘訪客帶咗瑜伽墊上 414！",
      },
    ],
    clues: [
      "任務 1：先用「🔍 3D 檢視證物」鬆開黃色肩帶展開張 3D 瑜伽墊，睇下入面藏住咩通行證！",
      "任務 2：查詢 Visitor_Access 資料表，用 WHERE Room = '414' 同 ItemCarried LIKE '%Yoga%'（或者 TunaCans >= 3）鎖定神秘瑜伽特工！",
      "額外挑戰：試下加埋 ORDER BY TunaCans DESC 睇下邊個帶最多貓罐頭嚟「誘拐」Miu Wa！",
    ],
    hints: [
      "提示 1：喺 WHERE 條件揀 Room = 414，或者 ItemCarried LIKE '%Yoga%'（留意引號）！",
      "提示 2：亦可以用 TunaCans >= 3 並按 TunaCans 由大至小排序（DESC），即刻見到邊位訪客一口氣帶咗 5 罐金罐頭！",
      "提示 3：標準寫法：SELECT Name, Role, ItemCarried, TunaCans FROM Visitor_Access WHERE Room = '414' AND ItemCarried LIKE '%Yoga%' ORDER BY TunaCans DESC;",
    ],
    sampleSolution: "SELECT Name, Role, ItemCarried, TunaCans FROM Visitor_Access WHERE Room = '414' AND ItemCarried LIKE '%Yoga%' ORDER BY TunaCans DESC;",
    tables: {
      Visitor_Access: {
        columns: ["LogID", "Name", "Role", "ItemCarried", "Room", "VisitHour", "TunaCans"],
        rows: [
          { LogID: 1, Name: "Sam", Role: "Student", ItemCarried: "Laptop_Bag", Room: "414", VisitHour: 16, TunaCans: 0 },
          { LogID: 2, Name: "Hin", Role: "Student", ItemCarried: "SQL_Notes", Room: "Library", VisitHour: 16, TunaCans: 0 },
          { LogID: 3, Name: "Long", Role: "Student", ItemCarried: "Robot_Kit", Room: "414", VisitHour: 16, TunaCans: 1 },
          { LogID: 4, Name: "Lok", Role: "Student", ItemCarried: "Siumai_Cup", Room: "Canteen", VisitHour: 17, TunaCans: 0 },
          { LogID: 5, Name: "Calvin", Role: "Yoga_Coach", ItemCarried: "Teal_YogaMat", Room: "414", VisitHour: 17, TunaCans: 5 },
          { LogID: 6, Name: "Kit", Role: "Student", ItemCarried: "iPad_Pro", Room: "414", VisitHour: 17, TunaCans: 1 },
          { LogID: 7, Name: "Him", Role: "Student", ItemCarried: "Music_Score", Room: "Canteen", VisitHour: 17, TunaCans: 2 },
          { LogID: 8, Name: "UncleChan", Role: "Staff", ItemCarried: "Master_Keys", Room: "FrontGate", VisitHour: 18, TunaCans: 0 },
        ],
      },
    },
    culpritId: "yiuyiu",
    testimonies: {
      yiuyiu: "哈哈我路過幫隻肥貓做吓伸展咋～我冇拎好多貓罐頭呀，最多一兩罐啫！（招牌瞇眼笑）",
      sa: "我淨係帶咗手提電腦袋返 414，見有個手袖紋身、背住青綠色瑜伽墊嘅型男拎住一大袋罐頭走入嚟！",
      hin: "我放學喺圖書館溫書，完全冇去過 414！",
      long: "我帶住機械人套件喺 414，見嗰個瑜伽哥哥同 Miu Wa 熟到不得了！",
      lok: "我放學喺食物部買燒賣，根本冇上過 414 呀！",
      kit: "我拎住部 iPad 幫手點名，但冇帶瑜伽墊！",
      him: "我帶咗兩罐貓糧去食物部咋，但 17:00 有個人拎足 5 罐金罐頭直衝 414！",
    },
    breakdownLine: "「哈哈阿哥放手呀！！各位慈幼中三同學聽我解釋——我叫 Calvin，係 Ivan Sir 嘅親細佬，而且【我先係 Miu Wa 現實真正嘅主人兼 Yoga 老師呀】！！阿哥成日偷帶隻貓返 414 查案食燒賣，肥到變海豹，我只係想用 5 罐金罐頭氹佢返屋企上『貓牛式瑜伽減肥班』咋！！」",
    endingCg: "assets/scenes/cg_brothers_catfight.jpg",
    endingCgSequence: [
      { src: "assets/scenes/cg_brothers_catfight_v4.jpg", delay: 0, caption: "【1/4】兩兄弟喺 414 創科角開搶肥貓⋯⋯（拉長 1.5 倍！）" },
      { src: "assets/scenes/cg_brothers_catfight.jpg", delay: 1700, caption: "【2/4】兩邊越扯越用力，Miu Wa 變身軟綿綿麻糬⋯⋯（拉長 2 倍！！）" },
      { src: "assets/scenes/cg_brothers_catfight_v3_longcat.jpg", delay: 3400, caption: "【3/4】終極進化：2 米超長麵條貓誕生！！" },
      { src: "assets/scenes/cg_miuwa_diet_scorn_classroom.jpg", delay: 5200, caption: "【4/4】兩兄弟互窒嘈交、中三同學笑到碌地，Miu Wa 默默反白眼鄙視喵🤣🔥" },
    ],
    endingText:
      "爆笑真相大揭曉！原來神秘瑜伽特工 Calvin 竟然係 Ivan Sir 嘅親細佬兼 Miu Wa 現實真正主人！兩兄弟喺 414 創科角當場爭貓，而聽到「減肥」兩個字嘅 Miu Wa 滿臉鄙視斜眼啤住兩兄弟——恭喜你成功破解番外特別篇！🧘‍♂️🐱🎉",
  },
];
