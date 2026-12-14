function safe(v) {
  return String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
function baseQuiz(id) {
  return (
    "https://qujenniferm.github.io/W001DailyQRQuiz/quiz.html?id=" +
    encodeURIComponent(id)
  );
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
async function callHub(body) {
  const url = W001_CONFIG.REPORT_URL;
  if (!url) throw Error("Class reporting is not connected yet.");
  const cancel = new AbortController(),
    timer = setTimeout(() => cancel.abort(), 35000);
  try {
    const response = await fetch(url, {
      method: "POST",
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify(body),
      signal: cancel.signal,
    });
    const data = await response.json();
    if (!response.ok || data.ok !== true) throw { reason: data.message };
    return data;
  } catch (e) {
    throw Error(
      e.reason || "We could not confirm a connection. Please try again.",
    );
  } finally {
    clearTimeout(timer);
  }
}
