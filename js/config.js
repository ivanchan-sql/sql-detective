/**
 * ============================================================
 * 《慈幼 SQL 偵探》角色與學校設定檔 (老師專用易改設定區)
 * ============================================================
 * 老師可以隨時喺呢度修改角色名字、稱號、班別、學會或簡介，
 * 改完儲存就會自動更新成隻遊戲（包括故事模式同隨機懸案）！
 */

window.GAME_CONFIG = {
  school: {
    name: "慈幼英文學校",
    shortName: "慈幼",
    englishName: "Salesian English School",
    gameTitle: "慈幼 SQL 偵探",
    subtitle: "F.3 數據庫破案實戰",
    version: "Ver 4.0", // 遊戲版本號（改呢度會自動同步去標題頁、頂欄同老師模式！）
    teacherPin: "414", // 老師模式密碼（預設 414 創科角，老師可隨時更改）
    rooms: {
      room414: "414 創科角",
      canteen: "慈幼學校食物部",
      frontgate: "學校正門",
    },
  },

  scenes: {
    frontgate: {
      id: "frontgate",
      name: "慈幼英文學校正門",
      image: "assets/scenes/scene_frontgate.jpg",
    },
    room414: {
      id: "room414",
      name: "414 創科角",
      image: "assets/scenes/scene_414.jpg",
    },
    canteen: {
      id: "canteen",
      name: "慈幼學校食物部",
      image: "assets/scenes/scene_canteen.jpg",
    },
    maryrock: {
      id: "maryrock",
      name: "聖母岩 (Mary Rock)",
      image: "assets/scenes/scene_maryrock.jpg",
    },
  },

  // 導師與偵探助手（全套 3 款高清 Style A 表情差分：normal / surprised / thinking）
  mentors: {
    ivansir: {
      id: "ivansir",
      name: "Ivan Sir (Slim 版)",
      title: "ICT 總探長",
      avatar: "assets/characters/char_ivansir.jpg",
      moods: {
        normal: "assets/characters/char_ivansir.jpg",
        surprised: "assets/characters/char_ivansir_surprised.jpg",
        thinking: "assets/characters/char_ivansir_thinking.jpg",
        vitasoy: "assets/characters/char_ivansir_vitasoy.jpg",
        glint: "assets/characters/char_ivansir_glint.jpg",
        sweat: "assets/characters/char_ivansir_sweat.jpg",
        thumbsup: "assets/characters/char_ivansir_thumbsup.jpg",
      },
      bio: "414 創科角負責人（Slim 型仔版），著深藍長袖恤衫專門指導中三偵探用 SQL 找出真相。",
    },
    miuwa: {
      id: "miuwa",
      name: "Miu Wa",
      title: "摺耳貓偵探助手",
      avatar: "assets/characters/char_miuwa.jpg",
      moods: {
        normal: "assets/characters/char_miuwa.jpg",
        surprised: "assets/characters/char_miuwa_surprised.jpg",
        thinking: "assets/characters/char_miuwa_thinking.jpg",
        stare: "assets/characters/char_miuwa_stare.jpg",
        sideeye: "assets/characters/char_miuwa_sideeye.jpg?v=2",
        meme: "assets/characters/char_miuwa_meme.jpg?v=2",
        hacker: "assets/characters/char_miuwa_hacker.jpg",
        happy: "assets/characters/char_miuwa_happy.jpg",
        piggy: "assets/characters/char_miuwa_piggy.jpg",
        uncle: "assets/characters/char_miuwa_uncle.jpg",
        fist: "assets/characters/char_miuwa_fist.jpg",
        surrender: "assets/characters/char_miuwa_surrender.jpg",
        seal: "assets/characters/char_miuwa_seal.jpg",
        lancatch: "assets/characters/char_miuwa_lancatch.jpg",
        wink: "assets/characters/char_miuwa_wink.jpg",
      },
      bio: "眼神犀利嘅校園摺耳貓神探，最擅長捉 SQL 語法錯誤、反白眼鄙視同埋搵小食部魚蛋。",
    },
    yiuyiu: {
      id: "yiuyiu",
      name: "Calvin",
      title: "神秘瑜伽特工 • Miu Wa 真主人",
      avatar: "assets/characters/char_yiuyiu.jpg",
      moods: {
        normal: "assets/characters/char_yiuyiu.jpg",
        smirk: "assets/characters/char_yiuyiu_smirk.jpg",
        yogacat: "assets/characters/char_yiuyiu_yogacat.jpg",
        busted: "assets/characters/char_yiuyiu_busted.jpg",
      },
      bio: "Ivan Sir 嘅親細佬兼超型 Yoga 老師，亦係肥貓 Miu Wa 現實真正嘅鏟屎官主人！成日想捉肥貓返屋企做貓式瑜伽減肥。",
    },
  },

  // 破案指證 3 款專屬柯南風高清動漫切鏡（全部啟用！）
  accuseCutins: [
    {
      id: "ivan",
      speaker: "Ivan Sir (Slim 版)",
      slogan: "兇手就係你！",
      sub: "TRUTH REVEALED • 數據唔會講大話",
      image: "assets/characters/char_ivansir.jpg",
      artPath: "assets/cutins/cutin_ivan.jpg",
    },
    {
      id: "miuwa",
      speaker: "Miu Wa",
      slogan: "真相只有一個！",
      sub: "ONE TRUTH PREVAILS • 喵星神探鎖定",
      image: "assets/characters/char_miuwa.jpg",
      artPath: "assets/cutins/cutin_miuwa.jpg",
    },
    {
      id: "duo",
      speaker: "Ivan Sir (Slim 版) & Miu Wa",
      slogan: "仲捉你唔到！",
      sub: "CASE CLOSED • 414 創科角神探拍檔",
      image: "assets/characters/char_ivansir.jpg",
      secondImage: "assets/characters/char_miuwa.jpg",
      artPath: "assets/cutins/cutin_duo.jpg",
    },
  ],

  // 學生角色清單（老師可隨時改 name / englishName / className / club / trait / bio！）
  students: [
    {
      id: "sa",
      name: "阿 Sa",
      englishName: "Sam",
      studentId: "S301",
      className: "3A",
      club: "ICT",
      glasses: "Yes",
      region: "HK",
      avatar: "assets/characters/char_sa.jpg",
      trait: "成日笑騎騎、戴黑框眼鏡",
      bio: "3A 班開心果，成日喺 414 創科角寫程式寫到唔記得食飯。",
    },
    {
      id: "hin",
      name: "阿軒",
      englishName: "Hin",
      studentId: "S302",
      className: "3B",
      club: "Library",
      glasses: "Yes",
      region: "KLN",
      avatar: "assets/characters/char_hin.jpg",
      trait: "文質彬彬、鍾意睇書、戴銀框眼鏡",
      bio: "3B 班書卷氣代表，熟悉學校所有借書紀錄同歷史檔案。",
    },
    {
      id: "long",
      name: "阿朗",
      englishName: "Long",
      studentId: "S303",
      className: "3A",
      club: "Robotics",
      glasses: "Yes",
      region: "NT",
      avatar: "assets/characters/char_long.jpg",
      trait: "標誌性微鬈髮、鍾意舉 V 字手勢",
      bio: "3A 班創科機械人發燒友，對 414 創科角每一條線材都瞭如指掌。",
    },
    {
      id: "lok",
      name: "阿樂",
      englishName: "Lok",
      studentId: "S304",
      className: "3C",
      club: "Sports",
      glasses: "No",
      region: "HK",
      avatar: "assets/characters/char_lok.jpg",
      trait: "陽光運動型、冇戴眼鏡、跑得最快",
      bio: "3C 班田徑兼食物部常客，每次小息第一個衝落食物部買燒賣。",
    },
    {
      id: "kit",
      name: "阿傑",
      englishName: "Kit",
      studentId: "S305",
      className: "3B",
      club: "ICT",
      glasses: "Yes",
      region: "KLN",
      avatar: "assets/characters/char_kit.jpg",
      trait: "成日拎住 iPad、戴方框眼鏡",
      bio: "3B 班數碼管理員，負責協助點算 414 創科角平板電腦與配件。",
    },
    {
      id: "him",
      name: "阿謙",
      englishName: "Him",
      studentId: "S306",
      className: "3D",
      club: "Robotics",
      glasses: "Yes",
      region: "NT",
      avatar: "assets/characters/char_him.jpg",
      trait: "冷靜觀察力強、常著校隊毛衣背心",
      bio: "3D 班數據高手，表面低調但總能留意到其他人忽略嘅細節。",
    },
  ],

  evidence: {
    usb: { name: "金色神秘 USB", image: "assets/evidence/ev_usb.jpg" },
    siumai: { name: "燒賣竹籤與收據", image: "assets/evidence/ev_siumai.jpg" },
    note: { name: "撕裂的暗號字條", image: "assets/evidence/ev_note.jpg" },
    lan: { name: "被拔出的 LAN 線", image: "assets/evidence/ev_lan.jpg" },
    tuna_ledger: { name: "豪華吞拿魚罐頭與核數賬本", image: "assets/evidence/ev_tuna.jpg" },
    yoga_mat: { name: "神秘瑜伽墊與金罐頭誘餌", image: "assets/evidence/ev_yoga_mat.jpg" },
  },

  ranks: [
    { minXp: 0, title: "見習探員", icon: "🔍" },
    { minXp: 150, title: "創科角實習偵探", icon: "💻" },
    { minXp: 350, title: "SQL 數據分析師", icon: "📊" },
    { minXp: 650, title: "慈幼首席神探", icon: "🕵️" },
    { minXp: 1000, title: "傳奇 SQL 總探長", icon: "🏆" },
  ],

  badges: [
    { id: "first_case", name: "初出茅廬", desc: "首次成功破案", icon: "🔍" },
    { id: "s_rank", name: "一擊即中", desc: "以 S 級評價完成任意案件", icon: "⭐" },
    { id: "hand_typed", name: "純手打高手", desc: "使用「自由手打模式」成功破案", icon: "⌨" },
    { id: "story_master", name: "中三全通關", desc: "完成全部 5 章主線教學案件", icon: "🎓" },
    { id: "random_3", name: "懸案獵人", desc: "破解 3 宗以上隨機懸案", icon: "📁" },
    { id: "random_lv4", name: "終極神探", desc: "成功破解 Lv.4 傳奇難度隨機懸案", icon: "👑" },
    { id: "group_pro", name: "統計大師", desc: "使用 GROUP BY 查詢並成功破案", icon: "📊" },
    { id: "like_pro", name: "暗號破譯者", desc: "使用 LIKE 查詢並成功破案", icon: "🔑" },
    { id: "seed_player", name: "課堂競賽員", desc: "輸入課堂種子碼並完成一宗懸案", icon: "🏁" },
    { id: "no_hint", name: "零提示神探", desc: "喺唔開任何提示下完成案件", icon: "💡" },
  ],
};
