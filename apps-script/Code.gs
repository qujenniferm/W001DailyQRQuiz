// W001 only. Keep in a private standalone Apps Script project.
// Set the BANK_ID script property in your private project. Run setup from the editor.
function bankId_() {
  return properties_().getProperty("BANK_ID");
}
function properties_() {
  return PropertiesService.getScriptProperties();
}
function setup() {
  const props = properties_();
  if (
    !bankId_() ||
    !SpreadsheetApp.openById(bankId_()).getSheetByName("W001_Hub_bank.csv")
  )
    throw Error("Set BANK_ID to the W001 source workbook ID.");
  if (!props.getProperty("book")) {
    const book = SpreadsheetApp.create("W001 Daily Review • PRIVATE results");
    book.setSpreadsheetTimeZone("Asia/Qatar");
    const sheet = book.getSheets()[0];
    sheet.setName("Classes");
    sheet.appendRow(["Class", "Created in Doha", "Status"]);
    sheet.setFrozenRows(1);
    sheet
      .getRange("A1:C1")
      .setBackground("#336862")
      .setFontColor("#ffffff")
      .setFontWeight("bold");
    sheet.setColumnWidths(1, 3, 190);
    props.setProperties({
      book: book.getId(),
      pepper: Utilities.getUuid() + Utilities.getUuid(),
      setupCode: Utilities.getUuid().slice(0, 13),
    });
  }
  console.log(
    "Private workbook: https://docs.google.com/spreadsheets/d/" +
      props.getProperty("book") +
      "/edit",
  );
  console.log(
    "Teacher setup code (keep private): " + props.getProperty("setupCode"),
  );
}
function digest_(s) {
  return Utilities.base64EncodeWebSafe(
    Utilities.computeHmacSha256Signature(
      s,
      properties_().getProperty("pepper"),
    ),
  );
}
function need_(test, message) {
  if (!test)
    throw {
      publicMessage: message || "Please check the information and try again.",
    };
}
function lock_(fn) {
  const lock = LockService.getScriptLock();
  need_(lock.tryLock(20000), "Busy right now. Please try again.");
  try {
    return fn();
  } finally {
    SpreadsheetApp.flush();
    lock.releaseLock();
  }
}
function doPost(e) {
  let result;
  try {
    need_(e.postData.contents.length < 35000);
    const d = JSON.parse(e.postData.contents);
    result = { ok: true, ...handle_(d) };
  } catch (err) {
    result = {
      ok: false,
      message:
        err.publicMessage ||
        "The reporting service is unavailable. Please try again.",
    };
  }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
function handle_(d) {
  const code = d.code,
    props = properties_(),
    cache = CacheService.getScriptCache(),
    act = d.action;
  need_(
    props.getProperty("book") &&
      typeof code === "string" &&
      /^[A-Z0-9]{3,10}$/.test(code),
    "Check your class code.",
  );
  const key = "class_" + code,
    book = () => SpreadsheetApp.openById(props.getProperty("book")),
    tab = "C_" + code;
  const hashed = props.getProperty(key);
  if (act === "create" || act === "auth") {
    need_(
      typeof d.pin === "string" && /^\d{6,10}$/.test(d.pin),
      "Use a PIN with 6 to 10 digits.",
    );
    const hash = digest_(code + "|" + d.pin);
    if (act === "create") {
      need_(
        d.invite === props.getProperty("setupCode") && !!d.invite,
        "Check the teacher setup code.",
      );
      lock_(() => {
        need_(!props.getProperty(key), "This class code is already in use.");
        const b = book(),
          s = b.insertSheet(tab);
        s.appendRow([
          "Submission",
          "Received (Doha)",
          "Quiz",
          "Student name",
          "Correct",
          "Questions",
          "Bank version",
          "Responses and checks (JSON)",
        ]);
        s.setFrozenRows(1);
        s.getRange("A1:H1")
          .setBackground("#336862")
          .setFontColor("#ffffff")
          .setFontWeight("bold");
        s.setColumnWidths(1, 8, 160);
        s.getRange("A:A").setNumberFormat("@");
        s.getRange("G:H").setNumberFormat("@");
        b.getSheetByName("Classes").appendRow([tab, new Date(), "Created"]);
        props.setProperty(key, hash);
      });
    } else {
      const fail = "fail_" + code;
      need_(
        Number(cache.get(fail)) < 6,
        "Wait ten minutes before trying again.",
      );
      if (!hashed || hashed !== hash) {
        lock_(() => cache.put(fail, String(Number(cache.get(fail)) + 1), 600));
        need_(false, "Check the class code and PIN.");
      }
      cache.remove(fail);
    }
    const token = Utilities.getUuid() + Utilities.getUuid();
    cache.put("session_" + token, code, 3600);
    return { token };
  }
  if (act === "report" || act === "logout") {
    const session = "session_" + d.token;
    need_(hashed && cache.get(session) === code, "Please sign in again.");
    if (act === "logout") {
      cache.remove(session);
      return {};
    }
    const s = book().getSheetByName(tab),
      last = s.getLastRow();
    const rows = last > 1 ? s.getRange(2, 1, last - 1, 8).getValues() : [];
    return {
      attempts: rows.map((r) => ({
        quiz: r[2],
        name: r[3],
        score: r[4],
        total: r[5],
        version: String(r[6]),
        ...(r[2] === d.quiz ? JSON.parse(r[7]) : {}),
      })),
    };
  }
  need_(hashed, "We cannot find that class. Check the code.");
  if (act === "join") return {};
  need_(
    act === "submit" &&
      typeof d.name === "string" &&
      /^[A-Za-z][A-Za-z .’'-]{0,63}$/.test(d.name) &&
      typeof d.id === "string" &&
      /^[a-f0-9]{32}$/.test(d.id),
  );
  const name = d.name.trim().replace(/\s+/g, " "),
    quiz = bankQuiz_(d.quiz);
  need_(
    scheduled(quiz) && d.version === edition(quiz),
    "This quiz has changed. Ask your teacher before trying again.",
  );
  need_(Array.isArray(d.answers) && d.answers.length === quiz.questions.length);
  const checks = quiz.questions.map((q, i) => {
    const a = d.answers[i];
    if (isChoice(q))
      need_(Number.isInteger(a) && a >= 0 && a < q.options.length);
    else if (q.type === "gap")
      need_(typeof a === "string" && a.trim() && a.length <= 180);
    else if (q.type === "identify")
      need_(
        Array.isArray(a) &&
          a.length &&
          new Set(a).size === a.length &&
          a.every((j) => Number.isInteger(j) && j >= 0 && j < q.tokens.length),
      );
    else if (q.type === "reorder")
      need_(
        Array.isArray(a) &&
          JSON.stringify(a.slice().sort()) ===
            JSON.stringify(q.answer.slice().sort()),
      );
    else if (q.type === "sort")
      need_(
        a &&
          typeof a === "object" &&
          Object.keys(a).length === q.items.length &&
          q.items.every((it) => q.categories.includes(a[it.text])),
      );
    else need_(false);
    return isCorrect(q, a);
  });
  const detail = JSON.stringify({ answers: d.answers, checks });
  const s = book().getSheetByName(tab);
  return lock_(() => {
    const existing = s
      .getRange(1, 1, s.getLastRow(), 1)
      .createTextFinder(d.id)
      .matchEntireCell(true)
      .findNext();
    if (!existing)
      s.appendRow([
        d.id,
        new Date(),
        d.quiz,
        name,
        checks.filter(Boolean).length,
        checks.length,
        d.version,
        detail,
      ]);
    else {
      const row = s.getRange(existing.getRow(), 1, 1, 8).getValues()[0];
      need_(row[2] === d.quiz && row[3] === name && row[7] === detail);
    }
    return { id: d.id };
  });
}
function bankQuiz_(id) {
  need_(
    typeof id === "string" &&
      Object.prototype.hasOwnProperty.call(positions_, id),
  );
  const cache = CacheService.getScriptCache(),
    key = "bank_" + id,
    cached = cache.get(key);
  if (cached) return JSON.parse(cached);
  const s =
    SpreadsheetApp.openById(bankId_()).getSheetByName("W001_Hub_bank.csv");
  const [start, n] = positions_[id],
    head = s.getRange(1, 1, 1, 25).getDisplayValues()[0];
  let rows = s.getRange(start, 1, n, 25).getDisplayValues();
  if (!rows.every((r) => r[0] === id))
    rows = s
      .getRange(2, 1, s.getLastRow() - 1, 25)
      .getDisplayValues()
      .filter((r) => r[0] === id);
  need_(rows.length === n);
  rows.sort((a, b) => Number(a[8]) - Number(b[8]));
  const questions = rows.map((r, i) => {
    need_(Number(r[8]) === i + 1);
    const q = rowToQuestion(
      Object.fromEntries(head.map((h, j) => [h.trim(), r[j]])),
    );
    need_(valid(q));
    return q;
  });
  const quiz = { id, questions, week: Number(rows[0][2]), day: rows[0][3] };
  cache.put(key, JSON.stringify(quiz), 180);
  return quiz;
}

const positions_ = {
  "c1-w2-sun": [2, 20],
  "c1-w2-mon": [22, 20],
  "c1-w2-tue": [42, 20],
  "c1-w2-wed": [62, 20],
  "c1-w2-thu": [82, 20],
  "c1-w3-sun": [102, 20],
  "c1-w3-mon": [122, 20],
  "c1-w3-tue": [142, 20],
  "c1-w3-wed": [162, 20],
  "c1-w3-thu": [182, 20],
  "u2-w4-sun": [202, 20],
  "u2-w4-mon": [222, 20],
  "u2-w4-tue": [242, 20],
  "u2-w4-wed": [262, 20],
  "u2-w4-thu": [282, 20],
  "u2-w5-sun": [302, 20],
  "u2-w5-mon": [322, 20],
  "u2-w5-tue": [342, 20],
  "u2-w5-wed": [362, 20],
  "u2-w5-thu": [382, 20],
  "u3-w6-sun": [402, 20],
  "u3-w6-mon": [422, 20],
  "u3-w6-tue": [442, 20],
  "u3-w6-wed": [462, 20],
  "u3-w6-thu": [482, 20],
  "u7-w7-sun": [502, 20],
  "u7-w7-mon": [522, 20],
  "u7-w7-tue": [542, 20],
  "u7-w7-wed": [562, 20],
  "u7-w7-thu": [582, 20],
  "u4-w8-sun": [602, 20],
  "u4-w8-mon": [622, 20],
  "u4-w8-tue": [642, 20],
  "u4-w8-wed": [662, 20],
  "u4-w8-thu": [682, 20],
  "u4-w9-sun": [702, 20],
  "u4-w9-mon": [722, 20],
  "u4-w9-tue": [742, 20],
  "u4-w9-wed": [762, 20],
  "u4-w9-thu": [782, 20],
  "u5-w10-sun": [802, 20],
  "u5-w10-mon": [822, 20],
  "u5-w10-tue": [842, 20],
  "u5-w10-wed": [862, 20],
  "u5-w10-thu": [882, 20],
  "u5-w11-sun": [902, 20],
  "u5-w11-mon": [922, 20],
  "u5-w11-tue": [942, 20],
  "u5-w11-wed": [962, 20],
  "u5-w11-thu": [982, 20],
  "u6-w12-sun": [1002, 20],
  "u6-w12-mon": [1022, 20],
  "u6-w12-tue": [1042, 20],
  "u6-w12-wed": [1062, 20],
  "u6-w12-thu": [1082, 20],
  "u6-w13-sun": [1102, 20],
  "u6-w13-mon": [1122, 20],
  "u6-w13-tue": [1142, 20],
  "u6-w13-wed": [1162, 20],
  "u6-w13-thu": [1182, 20],
  "u14-w14-sun": [1202, 20],
  "u14-w14-mon": [1222, 20],
  "u14-w14-tue": [1242, 20],
  "u14-w14-wed": [1262, 20],
  "u14-w14-thu": [1282, 20],
  "launch-w1-mon": [1302, 6],
  "launch-w1-tue": [1308, 6],
  "launch-w1-wed": [1314, 6],
  "launch-w1-thu": [1320, 6],
  "launch-w1-sun": [1326, 5],
};
const num = (s) =>
  /^\d+$/.test(String(s).trim()) ? Number(s) : String(s).trim();
const shuffle = (a) => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

function rowToQuestion(r) {
  const t = r.type.trim();
  const q = { type: t, prompt: r.prompt, explanation: r.explanation || "" };
  if (r.cat) q.cat = r.cat.trim();
  if (r.qunit !== undefined && r.qunit !== "") q.unit = num(r.qunit);
  if (t === "mcq" || t === "error") {
    q.options = [r.a, r.b, r.c, r.d].filter((x) => x !== undefined && x !== "");
    q.answer = "ABCD".indexOf(r.answer.trim().toUpperCase());
  } else if (t === "gap") {
    q.answers = r.answers
      .split(" | ")
      .map((x) => x.trim())
      .filter(Boolean);
    q.displayAnswer = r.display || q.answers[0];
  } else if (t === "reorder") {
    q.answer = r.answers.split(" || ").map((x) => x.trim());
    q.items = shuffle(q.answer);
  } else if (t === "sort") {
    q.categories = r.categories.split(" | ").map((x) => x.trim());
    q.items = r.items.split(" || ").map((x) => {
      const p = x.lastIndexOf(" > ");
      return { text: x.slice(0, p).trim(), category: x.slice(p + 3).trim() };
    });
  } else if (t === "identify") {
    q.mode = (r.mode || "words").trim();
    q.tokens =
      q.mode === "sentences"
        ? r.tokens.split(" || ").map((x) => x.trim())
        : r.tokens.split(" ").filter(Boolean);
    q.answer = r.answer
      .split(/[,;]/)
      .map((x) => Number(x.trim()) - 1)
      .filter((x) => x >= 0);
  }
  return q;
}

function valid(q) {
  if (q.type === "mcq" || q.type === "error")
    return (
      q.options.length >= 2 && q.answer >= 0 && q.answer < q.options.length
    );
  if (q.type === "gap") return q.answers.length > 0;
  if (q.type === "reorder") return q.answer.length >= 2;
  if (q.type === "sort")
    return (
      q.categories.length >= 2 &&
      q.items.length >= 2 &&
      q.items.every((i) => q.categories.includes(i.category))
    );
  if (q.type === "identify")
    return (
      q.tokens.length > 0 &&
      q.answer.length > 0 &&
      q.answer.every((i) => i < q.tokens.length)
    );
  return false;
}
function ccqWeek(w) {
  return (w >= 2 && w <= 6) || (w >= 8 && w <= 12);
}
function scheduled(q) {
  return !(ccqWeek(q.week) && q.day === "Thursday");
}
function responseText(q, a) {
  if (isChoice(q)) return q.options[a];
  if (q.type === "identify") return a.map((i) => q.tokens[i]).join(" / ");
  if (q.type === "reorder") return a.join(" → ");
  if (q.type === "sort")
    return q.items.map((it) => it.text + " → " + a[it.text]).join(" • ");
  return a;
}
function edition(q) {
  const s = JSON.stringify(q.questions, (key, val) =>
    key === "items" && Array.isArray(val) && typeof val[0] === "string"
      ? undefined
      : val,
  );
  let h = 2166136261;
  for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}
const norm = (s) =>
  String(s || "")
    .trim()
    .toLowerCase()
    .replace(/[\u2019]/g, "'")
    .replace(/[.?!,]+$/, "")
    .replace(/\s+/g, " ");
const shuffled = (a) => a.slice().sort(() => Math.random() - 0.5);
const isChoice = (q) => q.type === "mcq" || q.type === "error";

function answerText(q) {
  if (isChoice(q)) return q.options[q.answer];
  if (q.type === "gap") return q.displayAnswer || q.answers[0];
  if (q.type === "reorder") return q.answer.join(" \u2192 ");
  if (q.type === "sort")
    return q.items
      .map((i) => i.text + " \u2192 " + i.category)
      .join(" \u00b7 ");
  if (q.type === "identify")
    return q.answer
      .map((i) => q.tokens[i])
      .join(q.mode === "sentences" ? "  " : " ");
  return "";
}
function isCorrect(q, a) {
  if (isChoice(q)) return a === q.answer;
  if (q.type === "gap") return q.answers.some((x) => norm(x) === norm(a));
  if (q.type === "reorder")
    return JSON.stringify(a) === JSON.stringify(q.answer);
  if (q.type === "sort")
    return !!a && q.items.every((it) => a[it.text] === it.category);
  if (q.type === "identify")
    return (
      Array.isArray(a) &&
      a.length === q.answer.length &&
      q.answer.every((i) => a.includes(i))
    );
  return false;
}
