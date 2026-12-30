/**
 * ============================================================
 * 《慈幼 SQL 偵探》內置標準 SQL 查詢引擎 + Miu Wa 中文除錯助手
 * ============================================================
 * 100% 純前端零依賴（免 WASM / 免伺服器 / 校網零封鎖風險）
 * 完整支援中三 ICT 第 1-5 課 SQL 語法：
 * - SELECT, *, DISTINCT, AS
 * - FROM
 * - WHERE: =, <>, !=, <, <=, >, >=, BETWEEN..AND, NOT BETWEEN,
 *          IN (...), NOT IN (...), LIKE (支援 % * _), NOT LIKE,
 *          AND, OR, NOT, 括號 ()
 * - 聚合函數：COUNT(*), COUNT(col), COUNT(DISTINCT col),
 *            SUM(), AVG(), MAX(), MIN()
 * - GROUP BY (支援 SQLite 風格配對 MAX/MIN 顯示對應欄位)
 * - HAVING (支援聚合條件與 AND/OR)
 * - ORDER BY col [ASC|DESC], ... (支援多欄位及聚合排序)
 * - LIMIT n
 */

window.SQLEngine = (function () {
  // ===== 1. Tokenizer =====
  function tokenize(sql) {
    const tokens = [];
    let i = 0;
    const len = sql.length;

    while (i < len) {
      const ch = sql[i];

      // Whitespace
      if (/\s/.test(ch)) {
        i++;
        continue;
      }

      // Single-line comment --
      if (ch === "-" && sql[i + 1] === "-") {
        while (i < len && sql[i] !== "\n") i++;
        continue;
      }

      // String literal ('...' or "...")
      if (ch === "'" || ch === '"') {
        const quote = ch;
        i++;
        let val = "";
        while (i < len) {
          if (sql[i] === quote) {
            if (sql[i + 1] === quote) {
              val += quote;
              i += 2;
            } else {
              i++;
              break;
            }
          } else {
            val += sql[i++];
          }
        }
        tokens.push({ type: "STRING", value: val });
        continue;
      }

      // Numbers (including decimals)
      if (/[0-9]/.test(ch) || (ch === "-" && /[0-9]/.test(sql[i + 1] || "") && (tokens.length === 0 || ["OP", "LPAREN", "COMMA", "KEYWORD"].includes(tokens[tokens.length - 1].type)))) {
        let num = ch;
        i++;
        while (i < len && /[0-9.]/.test(sql[i])) {
          num += sql[i++];
        }
        tokens.push({ type: "NUMBER", value: parseFloat(num), raw: num });
        continue;
      }

      // Multi-char operators
      const two = sql.slice(i, i + 2);
      if (["<=", ">=", "<>", "!="].includes(two)) {
        tokens.push({ type: "OP", value: two === "!=" ? "<>" : two });
        i += 2;
        continue;
      }

      // Single-char operators & punctuation
      if (["=", "<", ">"].includes(ch)) {
        tokens.push({ type: "OP", value: ch });
        i++;
        continue;
      }
      if (ch === "*") {
        tokens.push({ type: "STAR", value: "*" });
        i++;
        continue;
      }
      if (ch === ",") {
        tokens.push({ type: "COMMA", value: "," });
        i++;
        continue;
      }
      if (ch === "(") {
        tokens.push({ type: "LPAREN", value: "(" });
        i++;
        continue;
      }
      if (ch === ")") {
        tokens.push({ type: "RPAREN", value: ")" });
        i++;
        continue;
      }
      if (ch === ";") {
        tokens.push({ type: "SEMI", value: ";" });
        i++;
        continue;
      }

      // Identifiers & Keywords
      if (/[A-Za-z_]/.test(ch)) {
        let ident = "";
        while (i < len && /[A-Za-z0-9_.]/.test(sql[i])) {
          ident += sql[i++];
        }
        const upper = ident.toUpperCase();
        const KEYWORDS = new Set([
          "SELECT", "DISTINCT", "FROM", "WHERE", "AND", "OR", "NOT",
          "BETWEEN", "IN", "LIKE", "IS", "NULL", "GROUP", "BY",
          "HAVING", "ORDER", "ASC", "DESC", "AS", "LIMIT",
          "COUNT", "SUM", "AVG", "MAX", "MIN",
        ]);
        tokens.push({
          type: KEYWORDS.has(upper) ? "KEYWORD" : "IDENT",
          value: KEYWORDS.has(upper) ? upper : ident,
          raw: ident,
        });
        continue;
      }

      // Full-width / Chinese punctuation hints
      if (/[，；（）‘’“”]/.test(ch)) {
        throw makeHintError(
          `偵測到全形中文標點符號「${ch}」！SQL 必須用英文半形標點（例如 , ; ( ) ' '）。`
        );
      }

      throw makeHintError(`無法識別字符「${ch}」，請檢查 SQL 拼寫同符號。`);
    }

    return tokens;
  }

  function makeHintError(msg) {
    const err = new Error(msg);
    err.isMiuWaHint = true;
    return err;
  }

  // ===== 2. Pre-check Friendly Cantonese Hints (Miu Wa Debugger) =====
  function preCheckCommonMistakes(rawSql, tables) {
    const trimmed = rawSql.trim();
    if (!trimmed) {
      throw makeHintError("查詢欄仲係空白喎！試下用下面啲積木卡，或者打一句 SELECT ... FROM ... 啦！");
    }

    const upper = trimmed.toUpperCase();

    if (/\bAVERAGE\s*\(/i.test(trimmed)) {
      throw makeHintError("Miu Wa 筆記提示：SQL 入面計平均數唔係寫 AVERAGE()，要簡寫做 AVG() 呀！");
    }
    if (/\bDECS\b/i.test(trimmed)) {
      throw makeHintError("Miu Wa 捉到錯字！降序排列係 DESC（Descending），唔係 DECS 呀！");
    }
    if (/\bSELECT\b/.test(upper) && !/\bFROM\b/.test(upper)) {
      const tableNames = Object.keys(tables).join(" / ");
      throw makeHintError(`你漏咗 FROM 喎！要講明從邊張數據表查資料（例如 FROM ${tableNames}）。`);
    }
    if (!/^\s*SELECT\b/i.test(trimmed)) {
      throw makeHintError("查詢語句必須以 SELECT 開頭呀！（例如：SELECT * FROM ...）");
    }

    // Check clause ordering
    const idxSelect = upper.search(/\bSELECT\b/);
    const idxFrom = upper.search(/\bFROM\b/);
    const idxWhere = upper.search(/\bWHERE\b/);
    const idxGroup = upper.search(/\bGROUP\s+BY\b/);
    const idxHaving = upper.search(/\bHAVING\b/);
    const idxOrder = upper.search(/\bORDER\s+BY\b/);

    if (idxFrom !== -1 && idxFrom < idxSelect) {
      throw makeHintError("語句順序錯咗！應該係 SELECT ... FROM ... 呀。");
    }
    if (idxWhere !== -1 && idxGroup !== -1 && idxWhere > idxGroup) {
      throw makeHintError("語句順序提示：WHERE 一定要寫喺 GROUP BY 前面！如果想篩選統計結果（例如 SUM/COUNT），就要喺 GROUP BY 後面用 HAVING。");
    }
    if (idxOrder !== -1 && idxWhere !== -1 && idxOrder < idxWhere) {
      throw makeHintError("語句順序提示：ORDER BY 應該放喺 WHERE 之後（最後排次序）！");
    }
    if (idxOrder !== -1 && idxGroup !== -1 && idxOrder < idxGroup) {
      throw makeHintError("語句順序提示：ORDER BY 應該放喺 GROUP BY 之後！");
    }
    if (idxHaving !== -1 && idxGroup === -1) {
      throw makeHintError("HAVING 通常要配合 GROUP BY 一齊用！如果你想篩選普通欄位，用 WHERE 就得。");
    }
    if (idxWhere !== -1) {
      const whereEnd = [idxGroup, idxHaving, idxOrder].filter((x) => x > idxWhere).sort((a, b) => a - b)[0] || upper.length;
      const whereSlice = upper.slice(idxWhere, whereEnd);
      if (/\b(COUNT|SUM|AVG|MAX|MIN)\s*\(/.test(whereSlice)) {
        throw makeHintError("WHERE 唔可以直接用 COUNT / SUM / AVG / MAX / MIN 聚合函數！請改用 GROUP BY 配合 HAVING。");
      }
    }
  }

  // ===== 3. Parser =====
  function parse(tokens) {
    let pos = 0;
    const peek = (offset = 0) => tokens[pos + offset] || null;
    const consume = () => tokens[pos++] || null;
    const matchKeyword = (kw) => {
      const t = peek();
      if (t && t.type === "KEYWORD" && t.value === kw) {
        pos++;
        return true;
      }
      return false;
    };

    if (!matchKeyword("SELECT")) {
      throw makeHintError("查詢語句必須以 SELECT 開頭！");
    }

    const distinct = matchKeyword("DISTINCT");

    // Parse SELECT list
    const selectItems = [];
    while (pos < tokens.length) {
      const t = peek();
      if (!t || (t.type === "KEYWORD" && t.value === "FROM")) break;

      if (t.type === "STAR") {
        consume();
        selectItems.push({ kind: "STAR", label: "*" });
      } else if (t.type === "KEYWORD" && ["COUNT", "SUM", "AVG", "MAX", "MIN"].includes(t.value)) {
        const fn = consume().value;
        if (!peek() || peek().type !== "LPAREN") {
          throw makeHintError(`函數 ${fn} 後面要加括號，例如 ${fn}(欄位名)！`);
        }
        consume(); // (
        let aggDistinct = false;
        if (matchKeyword("DISTINCT")) aggDistinct = true;
        let arg = null;
        if (peek() && peek().type === "STAR") {
          consume();
          arg = "*";
        } else if (peek() && (peek().type === "IDENT" || peek().type === "KEYWORD")) {
          arg = consume().raw || tokens[pos - 1].value;
        } else {
          throw makeHintError(`函數 ${fn}() 括號入面要寫欄位名（或 COUNT(*)）！`);
        }
        if (!peek() || peek().type !== "RPAREN") {
          throw makeHintError(`函數 ${fn}(${arg}) 漏咗右括號 ) 喎！`);
        }
        consume(); // )
        let alias = null;
        if (matchKeyword("AS")) {
          if (peek() && (peek().type === "IDENT" || peek().type === "STRING")) {
            alias = consume().value;
          }
        } else if (peek() && peek().type === "IDENT") {
          alias = consume().value;
        }
        selectItems.push({
          kind: "AGG",
          fn,
          arg,
          distinct: aggDistinct,
          alias,
          label: alias || `${fn}(${aggDistinct ? "DISTINCT " : ""}${arg})`,
        });
      } else if (t.type === "IDENT") {
        const col = consume().value;
        let alias = null;
        if (matchKeyword("AS")) {
          if (peek() && (peek().type === "IDENT" || peek().type === "STRING")) {
            alias = consume().value;
          }
        }
        selectItems.push({
          kind: "COL",
          col,
          alias,
          label: alias || col,
        });
      } else {
        throw makeHintError(`SELECT 後面遇到意外字眼「${t.value}」，請檢查欄位之間係咪用逗號 , 分隔。`);
      }

      if (peek() && peek().type === "COMMA") {
        consume();
      } else {
        break;
      }
    }

    if (selectItems.length === 0) {
      throw makeHintError("SELECT 後面要寫你想顯示嘅欄位名，或者用 * 代表全部欄位！");
    }

    // FROM
    if (!matchKeyword("FROM")) {
      throw makeHintError("漏咗 FROM 關鍵字！格式係：SELECT 欄位 FROM 數據表名");
    }
    const tableTok = consume();
    if (!tableTok || (tableTok.type !== "IDENT" && tableTok.type !== "KEYWORD")) {
      throw makeHintError("FROM 後面要寫數據表名稱！");
    }
    const fromTable = tableTok.raw || tableTok.value;

    // Expression parser for WHERE / HAVING
    function parseExpr() {
      return parseOr();
    }

    function parseOr() {
      let left = parseAnd();
      while (matchKeyword("OR")) {
        const right = parseAnd();
        left = { type: "OR", left, right };
      }
      return left;
    }

    function parseAnd() {
      let left = parseNot();
      while (matchKeyword("AND")) {
        const right = parseNot();
        left = { type: "AND", left, right };
      }
      return left;
    }

    function parseNot() {
      if (matchKeyword("NOT")) {
        return { type: "NOT", expr: parseNot() };
      }
      return parsePrimary();
    }

    function parseValueAtom() {
      const t = peek();
      if (!t) throw makeHintError("條件唔完整，漏咗比較數值！");
      if (t.type === "STRING") {
        consume();
        return { kind: "LIT", value: t.value };
      }
      if (t.type === "NUMBER") {
        consume();
        return { kind: "LIT", value: t.value };
      }
      if (t.type === "KEYWORD" && ["COUNT", "SUM", "AVG", "MAX", "MIN"].includes(t.value)) {
        const fn = consume().value;
        if (!peek() || peek().type !== "LPAREN") throw makeHintError(`${fn} 後面要加括號！`);
        consume();
        let aggDistinct = false;
        if (matchKeyword("DISTINCT")) aggDistinct = true;
        let arg = "*";
        if (peek() && peek().type === "STAR") {
          consume();
        } else if (peek()) {
          arg = consume().raw || tokens[pos - 1].value;
        }
        if (!peek() || peek().type !== "RPAREN") throw makeHintError(`${fn}(${arg}) 漏咗右括號 )！`);
        consume();
        return { kind: "AGG", fn, arg, distinct: aggDistinct };
      }
      if (t.type === "IDENT") {
        consume();
        return { kind: "IDENT", name: t.value };
      }
      throw makeHintError(`條件入面出現意外字眼「${t.value}」。`);
    }

    function parsePrimary() {
      if (peek() && peek().type === "LPAREN") {
        consume();
        const inner = parseExpr();
        if (!peek() || peek().type !== "RPAREN") {
          throw makeHintError("括號 ( 冇配對返右括號 ) 呀！");
        }
        consume();
        return inner;
      }

      const left = parseValueAtom();

      // IS [NOT] NULL
      if (matchKeyword("IS")) {
        const negated = matchKeyword("NOT");
        if (!matchKeyword("NULL")) throw makeHintError("IS 後面應該寫 NULL！");
        return { type: "IS_NULL", left, negated };
      }

      // [NOT] BETWEEN / IN / LIKE
      let negated = false;
      if (matchKeyword("NOT")) negated = true;

      if (matchKeyword("BETWEEN")) {
        const low = parseValueAtom();
        if (!matchKeyword("AND")) {
          throw makeHintError("BETWEEN 必須配 AND 一齊用！例如：WHERE Age BETWEEN 14 AND 16");
        }
        const high = parseValueAtom();
        return { type: "BETWEEN", left, low, high, negated };
      }

      if (matchKeyword("IN")) {
        if (!peek() || peek().type !== "LPAREN") {
          throw makeHintError("IN 後面要用括號包住選項！例如：WHERE Class IN ('3A', '3B')");
        }
        consume();
        const list = [];
        while (peek() && peek().type !== "RPAREN") {
          list.push(parseValueAtom());
          if (peek() && peek().type === "COMMA") consume();
          else break;
        }
        if (!peek() || peek().type !== "RPAREN") {
          throw makeHintError("IN (...) 漏咗右括號 )！");
        }
        consume();
        return { type: "IN", left, list, negated };
      }

      if (matchKeyword("LIKE")) {
        const pattern = parseValueAtom();
        if (pattern.kind !== "LIT") {
          throw makeHintError("LIKE 後面嘅格式要用引號包住！例如：LIKE 'S%' 或 LIKE '%a%'");
        }
        return { type: "LIKE", left, pattern: String(pattern.value), negated };
      }

      if (negated) {
        throw makeHintError("NOT 後面應該接 BETWEEN、IN、LIKE 或一個條件。");
      }

      // Comparison op
      const opTok = peek();
      if (opTok && opTok.type === "OP") {
        consume();
        const right = parseValueAtom();
        return { type: "CMP", op: opTok.value, left, right };
      }

      throw makeHintError(`「${left.name || left.value}」後面漏咗運算子（例如 =、>、<、LIKE、IN、BETWEEN）！`);
    }

    // WHERE
    let whereExpr = null;
    if (matchKeyword("WHERE")) {
      whereExpr = parseExpr();
    }

    // GROUP BY
    let groupBy = null;
    if (matchKeyword("GROUP")) {
      if (!matchKeyword("BY")) throw makeHintError("GROUP 後面漏咗 BY（應該係 GROUP BY 欄位名）！");
      groupBy = [];
      while (peek() && peek().type === "IDENT") {
        groupBy.push(consume().value);
        if (peek() && peek().type === "COMMA") consume();
        else break;
      }
      if (groupBy.length === 0) throw makeHintError("GROUP BY 後面要寫分組嘅欄位名！");
    }

    // HAVING
    let havingExpr = null;
    if (matchKeyword("HAVING")) {
      havingExpr = parseExpr();
    }

    // ORDER BY
    let orderBy = null;
    if (matchKeyword("ORDER")) {
      if (!matchKeyword("BY")) throw makeHintError("ORDER 後面漏咗 BY（應該係 ORDER BY 欄位名）！");
      orderBy = [];
      while (peek()) {
        const atom = parseValueAtom();
        let dir = "ASC";
        if (matchKeyword("ASC")) dir = "ASC";
        else if (matchKeyword("DESC")) dir = "DESC";
        orderBy.push({ expr: atom, dir });
        if (peek() && peek().type === "COMMA") consume();
        else break;
      }
      if (orderBy.length === 0) throw makeHintError("ORDER BY 後面要寫排序嘅欄位名！");
    }

    // LIMIT
    let limit = null;
    if (matchKeyword("LIMIT")) {
      const n = consume();
      if (!n || n.type !== "NUMBER") throw makeHintError("LIMIT 後面要寫一個數字！");
      limit = Math.max(0, Math.floor(n.value));
    }

    // Optional semicolon
    while (peek() && peek().type === "SEMI") consume();

    if (pos < tokens.length) {
      const extra = peek();
      throw makeHintError(`語句尾段出現多餘或位置錯誤嘅字眼「${extra.value}」，請檢查 SQL 結構。`);
    }

    return {
      distinct,
      selectItems,
      fromTable,
      whereExpr,
      groupBy,
      havingExpr,
      orderBy,
      limit,
    };
  }

  // ===== 4. Helpers: fuzzy match & value comparison =====
  function findClosest(target, candidates) {
    const low = target.toLowerCase();
    let best = null;
    let bestDist = Infinity;
    for (const c of candidates) {
      const d = levenshtein(low, c.toLowerCase());
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    return bestDist <= 3 ? best : null;
  }

  function levenshtein(a, b) {
    const dp = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
    for (let i = 0; i <= a.length; i++) dp[i][0] = i;
    for (let j = 0; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
      }
    }
    return dp[a.length][b.length];
  }

  function resolveColumnName(colName, colMap, allCols) {
    const clean = colName.includes(".") ? colName.split(".").pop() : colName;
    const found = colMap[clean.toLowerCase()];
    if (!found) {
      const suggestion = findClosest(clean, allCols);
      throw makeHintError(
        `數據表入面搵唔到欄位「${colName}」！` +
          (suggestion ? `你係咪想打「${suggestion}」？（可用欄位：${allCols.join(", ")}）` : `（可用欄位：${allCols.join(", ")}）`)
      );
    }
    return found;
  }

  function compareValues(a, b) {
    if (a === null || a === undefined) return b === null || b === undefined ? 0 : -1;
    if (b === null || b === undefined) return 1;
    const numA = typeof a === "number" ? a : (/^-?\d+(\.\d+)?$/.test(String(a)) ? parseFloat(a) : NaN);
    const numB = typeof b === "number" ? b : (/^-?\d+(\.\d+)?$/.test(String(b)) ? parseFloat(b) : NaN);
    if (!isNaN(numA) && !isNaN(numB) && typeof a === "number" && typeof b === "number") {
      return numA - numB;
    }
    if (!isNaN(numA) && !isNaN(numB) && (typeof a === "number" || typeof b === "number")) {
      return numA - numB;
    }
    const sa = String(a).toLowerCase();
    const sb = String(b).toLowerCase();
    if (sa < sb) return -1;
    if (sa > sb) return 1;
    return 0;
  }

  function matchLike(val, pattern) {
    if (val === null || val === undefined) return false;
    // Escape regex special chars except % * _
    let regexStr = "";
    for (const ch of pattern) {
      if (ch === "%" || ch === "*") regexStr += ".*";
      else if (ch === "_") regexStr += ".";
      else regexStr += ch.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
    }
    return new RegExp(`^${regexStr}$`, "i").test(String(val));
  }

  function computeAggregate(fn, arg, distinct, rows, colMap, allCols) {
    if (fn === "COUNT" && arg === "*") {
      return { value: rows.length, repRow: rows[0] || null };
    }
    const col = resolveColumnName(arg, colMap, allCols);
    let vals = rows.map((r) => r[col]).filter((v) => v !== null && v !== undefined);
    if (distinct) {
      vals = Array.from(new Set(vals));
    }
    if (fn === "COUNT") return { value: vals.length, repRow: rows[0] || null };
    if (vals.length === 0) return { value: null, repRow: null };

    if (fn === "SUM") {
      const sum = vals.reduce((acc, v) => acc + Number(v), 0);
      return { value: Math.round(sum * 100) / 100, repRow: rows[0] };
    }
    if (fn === "AVG") {
      const sum = vals.reduce((acc, v) => acc + Number(v), 0);
      return { value: Math.round((sum / vals.length) * 100) / 100, repRow: rows[0] };
    }
    if (fn === "MAX") {
      let bestRow = rows[0];
      let bestVal = rows[0][col];
      for (const r of rows) {
        if (compareValues(r[col], bestVal) > 0) {
          bestVal = r[col];
          bestRow = r;
        }
      }
      return { value: bestVal, repRow: bestRow };
    }
    if (fn === "MIN") {
      let bestRow = rows[0];
      let bestVal = rows[0][col];
      for (const r of rows) {
        if (compareValues(r[col], bestVal) < 0) {
          bestVal = r[col];
          bestRow = r;
        }
      }
      return { value: bestVal, repRow: bestRow };
    }
    throw makeHintError(`未知函數：${fn}`);
  }

  // ===== 5. Execution Engine =====
  function execute(rawSql, tables) {
    preCheckCommonMistakes(rawSql, tables);
    const tokens = tokenize(rawSql);
    const ast = parse(tokens);

    // Resolve table name (case-insensitive)
    const tableNames = Object.keys(tables);
    const matchedTable = tableNames.find((t) => t.toLowerCase() === ast.fromTable.toLowerCase());
    if (!matchedTable) {
      const suggestion = findClosest(ast.fromTable, tableNames);
      throw makeHintError(
        `搵唔到數據表「${ast.fromTable}」！` +
          (suggestion ? `你係咪想查「${suggestion}」？（現有數據表：${tableNames.join(", ")}）` : `（現有數據表：${tableNames.join(", ")}）`)
      );
    }

    const tableDef = tables[matchedTable];
    const allCols = tableDef.columns;
    const colMap = {};
    allCols.forEach((c) => {
      colMap[c.toLowerCase()] = c;
    });

    // Helper: evaluate expression against either a single row or a group of rows
    function evalAtom(atom, ctx) {
      if (atom.kind === "LIT") return atom.value;
      if (atom.kind === "AGG") {
        return computeAggregate(atom.fn, atom.arg, atom.distinct, ctx.groupRows, colMap, allCols).value;
      }
      if (atom.kind === "IDENT") {
        // Check alias map first (in HAVING / ORDER BY)
        if (ctx.aliases && ctx.aliases[atom.name.toLowerCase()] !== undefined) {
          return ctx.aliases[atom.name.toLowerCase()];
        }
        // Check if it's a valid column
        if (colMap[atom.name.toLowerCase()]) {
          const col = colMap[atom.name.toLowerCase()];
          return ctx.row ? ctx.row[col] : undefined;
        }
        // Common student mistake: writing WHERE Class = 3A or WHERE Region = HK without quotes!
        if (ctx.isRightSide) {
          throw makeHintError(
            `文字條件「${atom.name}」要用引號包住喎！例如寫成 '${atom.name}'。`
          );
        }
        const suggestion = findClosest(atom.name, allCols);
        throw makeHintError(
          `搵唔到欄位「${atom.name}」！` +
            (suggestion ? `你係咪想打「${suggestion}」？` : `（可用欄位：${allCols.join(", ")}）`)
        );
      }
      return null;
    }

    function evalExpr(node, ctx) {
      if (!node) return true;
      if (node.type === "AND") return evalExpr(node.left, ctx) && evalExpr(node.right, ctx);
      if (node.type === "OR") return evalExpr(node.left, ctx) || evalExpr(node.right, ctx);
      if (node.type === "NOT") return !evalExpr(node.expr, ctx);

      if (node.type === "IS_NULL") {
        const val = evalAtom(node.left, ctx);
        const isNull = val === null || val === undefined || val === "";
        return node.negated ? !isNull : isNull;
      }

      if (node.type === "BETWEEN") {
        const val = evalAtom(node.left, ctx);
        const lo = evalAtom(node.low, { ...ctx, isRightSide: true });
        const hi = evalAtom(node.high, { ...ctx, isRightSide: true });
        const ok = compareValues(val, lo) >= 0 && compareValues(val, hi) <= 0;
        return node.negated ? !ok : ok;
      }

      if (node.type === "IN") {
        const val = evalAtom(node.left, ctx);
        const ok = node.list.some((item) => {
          const iv = evalAtom(item, { ...ctx, isRightSide: true });
          return compareValues(val, iv) === 0;
        });
        return node.negated ? !ok : ok;
      }

      if (node.type === "LIKE") {
        const val = evalAtom(node.left, ctx);
        const ok = matchLike(val, node.pattern);
        return node.negated ? !ok : ok;
      }

      if (node.type === "CMP") {
        const lv = evalAtom(node.left, ctx);
        const rv = evalAtom(node.right, { ...ctx, isRightSide: true });
        const cmp = compareValues(lv, rv);
        switch (node.op) {
          case "=": return cmp === 0;
          case "<>": return cmp !== 0;
          case "<": return cmp < 0;
          case "<=": return cmp <= 0;
          case ">": return cmp > 0;
          case ">=": return cmp >= 0;
        }
      }
      return false;
    }

    // Step 1: Filter with WHERE
    const filteredRows = tableDef.rows.filter((row) =>
      evalExpr(ast.whereExpr, { row, groupRows: [row], aliases: {} })
    );

    // Determine if aggregation is involved
    const hasAgg = ast.selectItems.some((it) => it.kind === "AGG") || !!ast.groupBy || !!ast.havingExpr;

    // Step 2: Grouping / Projection
    let resultCols = [];
    let projectedEntries = []; // { outRow: {}, repRow, groupRows, aliases }

    if (hasAgg) {
      let groups = [];
      if (ast.groupBy && ast.groupBy.length > 0) {
        const gbCols = ast.groupBy.map((c) => resolveColumnName(c, colMap, allCols));
        const map = new Map();
        for (const r of filteredRows) {
          const key = gbCols.map((c) => String(r[c])).join("||");
          if (!map.has(key)) map.set(key, []);
          map.get(key).push(r);
        }
        groups = Array.from(map.values());
      } else {
        groups = filteredRows.length > 0 ? [filteredRows] : [[]];
      }

      // Build column headers
      ast.selectItems.forEach((it) => {
        if (it.kind === "STAR") {
          allCols.forEach((c) => resultCols.push(c));
        } else if (it.kind === "COL") {
          const realCol = resolveColumnName(it.col, colMap, allCols);
          resultCols.push(it.alias || realCol);
        } else if (it.kind === "AGG") {
          if (it.arg !== "*") resolveColumnName(it.arg, colMap, allCols);
          resultCols.push(it.label);
        }
      });

      for (const grp of groups) {
        if (grp.length === 0 && ast.groupBy) continue;
        // Find representative row (if MAX or MIN is selected, SQLite-style uses that row!)
        let repRow = grp[0] || {};
        const aggResults = new Map();
        ast.selectItems.forEach((it, idx) => {
          if (it.kind === "AGG") {
            const res = computeAggregate(it.fn, it.arg, it.distinct, grp, colMap, allCols);
            aggResults.set(idx, res.value);
            if ((it.fn === "MAX" || it.fn === "MIN") && res.repRow) {
              repRow = res.repRow;
            }
          }
        });

        const outRow = {};
        const aliases = {};
        ast.selectItems.forEach((it, idx) => {
          if (it.kind === "STAR") {
            allCols.forEach((c) => {
              outRow[c] = repRow[c];
            });
          } else if (it.kind === "COL") {
            const realCol = resolveColumnName(it.col, colMap, allCols);
            const lbl = it.alias || realCol;
            outRow[lbl] = repRow[realCol];
            if (it.alias) aliases[it.alias.toLowerCase()] = outRow[lbl];
          } else if (it.kind === "AGG") {
            outRow[it.label] = aggResults.get(idx);
            aliases[it.label.toLowerCase()] = aggResults.get(idx);
            if (it.alias) aliases[it.alias.toLowerCase()] = aggResults.get(idx);
          }
        });

        // HAVING filter
        if (ast.havingExpr) {
          const pass = evalExpr(ast.havingExpr, { row: repRow, groupRows: grp, aliases });
          if (!pass) continue;
        }

        projectedEntries.push({ outRow, repRow, groupRows: grp, aliases });
      }
    } else {
      // Non-aggregated SELECT
      ast.selectItems.forEach((it) => {
        if (it.kind === "STAR") {
          allCols.forEach((c) => resultCols.push(c));
        } else if (it.kind === "COL") {
          const realCol = resolveColumnName(it.col, colMap, allCols);
          resultCols.push(it.alias || realCol);
        }
      });

      for (const r of filteredRows) {
        const outRow = {};
        const aliases = {};
        ast.selectItems.forEach((it) => {
          if (it.kind === "STAR") {
            allCols.forEach((c) => (outRow[c] = r[c]));
          } else if (it.kind === "COL") {
            const realCol = resolveColumnName(it.col, colMap, allCols);
            const lbl = it.alias || realCol;
            outRow[lbl] = r[realCol];
            if (it.alias) aliases[it.alias.toLowerCase()] = r[realCol];
          }
        });
        projectedEntries.push({ outRow, repRow: r, groupRows: [r], aliases });
      }
    }

    // Deduplicate column names preserving order
    resultCols = Array.from(new Set(resultCols));

    // Step 3: DISTINCT
    const countBeforeDistinct = projectedEntries.length;
    if (ast.distinct) {
      const seen = new Set();
      projectedEntries = projectedEntries.filter((entry) => {
        const sig = resultCols.map((c) => JSON.stringify(entry.outRow[c])).join("|");
        if (seen.has(sig)) return false;
        seen.add(sig);
        return true;
      });
    }
    const distinctRemoved = ast.distinct ? countBeforeDistinct - projectedEntries.length : 0;

    // Step 4: ORDER BY
    if (ast.orderBy && ast.orderBy.length > 0) {
      projectedEntries.sort((a, b) => {
        for (const ob of ast.orderBy) {
          const va = evalAtom(ob.expr, { row: a.repRow, groupRows: a.groupRows, aliases: a.aliases });
          const vb = evalAtom(ob.expr, { row: b.repRow, groupRows: b.groupRows, aliases: b.aliases });
          const cmp = compareValues(va, vb);
          if (cmp !== 0) return ob.dir === "DESC" ? -cmp : cmp;
        }
        return 0;
      });
    }

    // Step 5: LIMIT
    if (ast.limit !== null) {
      projectedEntries = projectedEntries.slice(0, ast.limit);
    }

    // Extract SQL features used (for badges & pedagogy tracking)
    const upperSql = rawSql.toUpperCase();
    const featuresUsed = [];
    if (/\bDISTINCT\b/.test(upperSql)) featuresUsed.push("DISTINCT");
    if (/\bWHERE\b/.test(upperSql)) featuresUsed.push("WHERE");
    if (/\bBETWEEN\b/.test(upperSql)) featuresUsed.push("BETWEEN");
    if (/\bIN\s*\(/.test(upperSql)) featuresUsed.push("IN");
    if (/\bLIKE\b/.test(upperSql)) featuresUsed.push("LIKE");
    if (/\bAND\b/.test(upperSql)) featuresUsed.push("AND");
    if (/\bOR\b/.test(upperSql)) featuresUsed.push("OR");
    if (/\bORDER\s+BY\b/.test(upperSql)) featuresUsed.push("ORDER BY");
    if (/\bGROUP\s+BY\b/.test(upperSql)) featuresUsed.push("GROUP BY");
    if (/\bHAVING\b/.test(upperSql)) featuresUsed.push("HAVING");
    ["COUNT", "SUM", "AVG", "MAX", "MIN"].forEach((fn) => {
      if (new RegExp(`\\b${fn}\\s*\\(`).test(upperSql)) featuresUsed.push(fn);
    });

    return {
      columns: resultCols,
      rows: projectedEntries.map((e) => e.outRow),
      rowCount: projectedEntries.length,
      tableName: matchedTable,
      featuresUsed,
      usedDistinct: ast.distinct,
      countBeforeDistinct,
      distinctRemoved,
    };
  }

  return { execute };
})();
