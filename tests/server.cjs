// Exercise the production Apps Script with in-memory substitutes for Google services.
const fs = require("fs"),
  vm = require("vm"),
  crypto = require("crypto"),
  http = require("http"),
  assert = require("assert").strict;
process.chdir(__dirname + "/..");
const read = (p) => fs.readFileSync(p, "utf8"),
  props = { BANK_ID: "TEST" },
  cache = new Map(),
  tables = {};
class Sheet {
  constructor(rows = []) {
    this.rows = rows;
  }
  getLastRow() {
    return this.rows.length;
  }
  setName() {}
  setFrozenRows() {}
  setColumnWidths() {}
  setBackground() {
    return this;
  }
  setFontColor() {
    return this;
  }
  setFontWeight() {
    return this;
  }
  setNumberFormat() {}
  appendRow(r) {
    this.rows.push(r);
  }
  getRange(a, b, c, d) {
    if (!b) return this;
    const block = this.rows
      .slice(a - 1, a - 1 + c)
      .map((r) => r.slice(b - 1, b - 1 + d));
    return {
      getValues: () => block,
      getDisplayValues: () => block,
      createTextFinder: (id) => ({
        matchEntireCell() {
          return this;
        },
        findNext() {
          const i = block.findIndex((r) => r[0] === id);
          return i < 0 ? null : { getRow: () => i + a };
        },
      }),
    };
  }
}
const book = {
  getId: () => 1,
  getSheets: () => [(tables.Classes = new Sheet())],
  setSpreadsheetTimeZone() {},
  insertSheet: (k) => (tables[k] = new Sheet()),
  getSheetByName: (k) => tables[k],
};
const ctx = {
  window: {},
  console: { log() {} },
  SpreadsheetApp: { openById: () => book, create: () => book, flush() {} },
  ContentService: {
    createTextOutput: (s) => ({ setMimeType: () => JSON.parse(s) }),
    MimeType: {},
  },
  PropertiesService: {
    getScriptProperties: () => ({
      getProperty: (k) => props[k] ?? null,
      setProperty: (k, v) => (props[k] = v),
      setProperties: (p) => Object.assign(props, p),
    }),
  },
  CacheService: {
    getScriptCache: () => ({
      get: (k) => cache.get(k) ?? null,
      put: (k, v) => cache.set(k, v),
      remove: (k) => cache.delete(k),
    }),
  },
  Utilities: {
    base64EncodeWebSafe: (b) => b.toString("base64"),
    computeHmacSha256Signature: (s, p) =>
      crypto.createHmac("sha256", p).update(s).digest(),
    getUuid: () => crypto.randomUUID(),
  },
  LockService: {
    getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }),
  },
};
vm.createContext(ctx);
for (const f of ["js/quiz-data.js", "js/loader.js", "apps-script/Code.gs"])
  vm.runInContext(read(f), ctx);
const csv = read(process.env.W001_BANK_CSV);
ctx.window.W001_ROWS = ctx.window.W001Loader.parseCSV(csv);
tables["W001_Hub_bank.csv"] = new Sheet(ctx.window.W001_ROWS);
ctx.setup();
const post = (d) => ctx.doPost({ postData: { contents: JSON.stringify(d) } }),
  teacher = {
    code: "MATH",
    pin: "482917",
    invite: props.setupCode,
    action: "create",
  };
assert(!post({ ...teacher, invite: "wrong" }).ok);
const created = post(teacher);
assert(created.ok);
assert(!post(teacher).ok);
const auth = { code: teacher.code, token: created.token, action: "report" };
assert(!post({ ...teacher, pin: "000000", action: "auth" }).ok);
assert(!post({ ...auth, token: "bogus" }).ok);
assert(post({ ...teacher, code: "GEO" }).ok);
assert(!post({ ...auth, code: "GEO" }).ok);
const qs = ctx.window.W001Loader.rowsToQuizzes(ctx.window.W001_ROWS);
const key = (q) =>
  q.type === "sort"
    ? Object.fromEntries(q.items.map((t) => [t.text, t.category]))
    : q.type === "gap"
      ? q.answers[0]
      : q.answer;
const make = (q, code = "MATH", name = "Mock Learner") => ({
  action: "submit",
  name,
  code,
  id: crypto.randomBytes(16).toString("hex"),
  quiz: q.id,
  version: ctx.edition(q),
  answers: q.questions.map(key),
});
let count = 0;
for (const q of qs) {
  const m = make(q);
  assert.equal(ctx.edition(ctx.bankQuiz_(q.id)), m.version, q.id);
  const r = post(m);
  if (!ctx.scheduled(q)) {
    assert(!r.ok);
    continue;
  }
  assert(r.ok, q.id + " " + r.message);
  assert(post(m).ok);
  assert(!post({ ...m, version: "old" }).ok);
  assert(!post({ ...m, name: "12345" }).ok);
  const rows = post({ ...auth, quiz: q.id }).attempts;
  assert.equal(rows.at(-1).score, q.questions.length);
  assert.equal(rows.at(-1).checks.length, q.questions.length);
  count += q.questions.length;
}
assert.equal(count, 1129);
assert.equal(post(auth).attempts.length, 60);
assert(post({ ...auth, action: "logout" }).ok);
assert(!post(auth).ok);
console.log(
  "PASS: 70 bank versions, all 1129 scheduled responses, 60 unique submissions, 10 exclusions, duplicates, stale versions, invalid names, class isolation, teacher setup, authentication, logout",
);
if (process.argv.includes("--serve")) {
  const s = http.createServer((req, res) => {
    if (req.url === "/bank.csv") return res.end(csv);
    if (req.url === "/report") {
      let raw = "";
      req.on("data", (x) => (raw += x));
      req.on("end", () => res.end(JSON.stringify(post(JSON.parse(raw)))));
      return;
    }
    const path =
      new URL(req.url, "http://localhost").pathname.slice(1) || "index.html";
    if (
      !/^((css|js)\/)?[A-Za-z0-9.-]+\.(html|css|js)$/.test(path) ||
      path.includes("..") ||
      !fs.existsSync(path) ||
      !fs.statSync(path).isFile()
    ) {
      res.writeHead(404);
      res.end();
      return;
    }
    if (path === "js/config.js")
      return res.end(
        'window.W001_CONFIG={REPORT_URL:"/report",SHEET_CSV_URL:"/bank.csv"}',
      );
    res.setHeader(
      "Content-Type",
      path.endsWith("html")
        ? "text/html; charset=utf-8"
        : path.endsWith("css")
          ? "text/css"
          : path.endsWith("png")
            ? "image/png"
            : "text/javascript",
    );
    res.end(fs.readFileSync(path));
  });
  s.listen(8127, "127.0.0.1", () => console.log("Listening on 8127"));
}
