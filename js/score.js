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
