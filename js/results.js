(function () {
  const el = (id) => document.getElementById(id),
    form = el("entry").querySelector("form"),
    fields = form.elements;
  let auth,
    rows = [],
    list = [],
    names = false,
    view = "focus",
    slides = [],
    at = 0,
    reveal = false,
    timeout;
  const label = (q) => "Week " + q.week + " · " + q.day + " · " + q.title;
  const pct = (a, b) => (b ? Math.round((100 * a) / b) + "%" : "—");
  const option = (id, t) =>
    '<option value="' + safe(id) + '">' + safe(t) + "</option>";
  const studentKey = (s) => s.trim().replace(/\s+/g, " ").toLowerCase();
  const cats = {
    G: "Grammar",
    K: "Writing knowledge",
    S: "Writing skills",
    V: "Vocabulary",
  };
  const selected = () => list.find((q) => q.id === el("quiz").value);
  function group() {
    const byName = new Map();
    for (const r of rows) {
      const k = studentKey(r.name);
      if (!byName.has(k)) byName.set(k, { name: r.name, quizzes: new Map() });
      const student = byName.get(k);
      if (!student.quizzes.has(r.quiz)) student.quizzes.set(r.quiz, []);
      student.quizzes.get(r.quiz).push(r);
    }
    return Array.from(byName.values());
  }
  function parts(q, r) {
    if (q.options)
      return q.options.map((v, i) => [
        v,
        r.filter((a) => a === i).length,
        i === q.answer,
      ]);
    if (q.type === "identify")
      return q.tokens.map((v, i) => [
        v,
        r.filter((a) => a.includes(i)).length,
        q.answer.includes(i),
      ]);
    if (q.type === "sort")
      return q.items.map((it) => [
        it.text,
        r.filter((a) => a[it.text] === it.category).length,
        false,
      ]);
    return [];
  }
  function question(item, show, project) {
    const { q, i, answers, correct, total } = item;
    const choices = parts(q, answers),
      isSort = q.type === "sort";
    return `<div class="eyebrow">Question ${i + 1} · ${safe(cats[q.cat] || "Review")}</div>
 <h2>${safe(q.prompt)}</h2>
 ${choices.length ? '<div class="picklist">' + choices.map(([v, count, right]) => `<div class="pick ${show && right ? "right" : ""}"><span>${show && right ? "✓ " : ""}${safe(v)}</span>${show ? "<b>" + count + (isSort ? " correct" : " picked") + "</b>" : ""}</div>`).join("") + "</div>" : ""}
 ${!show && q.type === "reorder" ? "<ol>" + q.items.map((v) => "<li>" + safe(v) + "</li>").join("") + "</ol>" : ""}
 ${!show && isSort ? "<p>" + q.categories.map(safe).join(" • ") + "</p>" : ""}
 ${show ? `<div class="solution"><strong>${correct} of ${total} correct · ${pct(correct, total)}</strong><p>${safe(answerText(q))}</p>${safe(q.explanation)}</div>` : ""}
 ${show && !project && !q.options ? texts(item) : ""}`;
  }
  function texts(item) {
    const counts = new Map();
    item.answers.forEach((a) => {
      if (!isCorrect(item.q, a)) {
        const t = responseText(item.q, a);
        counts.set(t, (counts.get(t) || 0) + 1);
      }
    });
    if (!counts.size) return "";
    return (
      "<details><summary>See incorrect responses privately</summary>" +
      [...counts]
        .sort((a, b) => b[1] - a[1])
        .map(([v, n]) => "<p>" + n + " × " + safe(v) + "</p>")
        .join("") +
      "</details>"
    );
  }
  function populate() {
    const w = Number(el("week").value);
    el("quiz").innerHTML = list
      .filter((q) => q.week === w)
      .map((q) => option(q.id, q.day + " · " + q.title))
      .join("");
  }
  function render() {
    const quiz = selected(),
      students = group(),
      all = students.map((s) => s.quizzes.get(quiz.id)?.[0]).filter(Boolean);
    const first = all.filter(
      (r) =>
        r.version === edition(quiz) &&
        r.checks?.length === quiz.questions.length,
    );
    const n = first.length,
      correct = first.reduce((v, r) => v + r.score, 0);
    el("which").textContent = "Class " + auth.code + " · No marks";
    el("focus").classList.toggle("secondary", view !== "focus");
    el("people").classList.toggle("secondary", view !== "people");
    el("project").hidden = view !== "focus" || !n;
    const metric = (v, k) => "<div><strong>" + v + "</strong>" + k + "</div>";
    el("summary").innerHTML =
      view === "focus"
        ? metric(n, "Students") +
          metric(
            pct(correct, n * quiz.questions.length),
            "First try accuracy",
          ) +
          metric(quiz.questions.length, "Questions")
        : metric(students.length, "Students in reports") +
          metric(all.length, "Tried this quiz");
    const report = el("report");
    if (view === "people") {
      report.innerHTML =
        `<div class="actions"><label><input type="checkbox" id="names" ${names ? "checked" : ""}> Show names privately</label></div>
  <p>First and best results are for the selected quiz. Open a student’s row for all quizzes.</p>` +
        students
          .map((s, i) => {
            const tries = s.quizzes.get(quiz.id) || [];
            const score = (a) =>
              a.length
                ? a[0].score +
                  "/" +
                  a[0].total +
                  " first · " +
                  pct(Math.max(...a.map((r) => r.score / r.total)), 1) +
                  " best · " +
                  a.length +
                  (a.length === 1 ? " try" : " tries")
                : "No submission";
            return (
              `<details class="panel"><summary><b>${names ? safe(s.name) : "Student " + (i + 1)}</b> · ${s.quizzes.size} quizzes <span>${score(tries)}</span></summary>` +
              list
                .filter((q) => s.quizzes.has(q.id))
                .map(
                  (q) =>
                    "<p>" +
                    safe(label(q)) +
                    " — " +
                    score(s.quizzes.get(q.id)) +
                    "</p>",
                )
                .join("") +
              (tries[0]?.checks && tries[0].version === edition(quiz)
                ? "<h3>First answers on this quiz</h3>" +
                  quiz.questions
                    .map(
                      (q, j) =>
                        "<p>" +
                        (tries[0].checks[j] ? "✓" : "✗") +
                        " " +
                        (j + 1) +
                        ". " +
                        safe(responseText(q, tries[0].answers[j])) +
                        "</p>",
                    )
                    .join("")
                : "") +
              "</details>"
            );
          })
          .join("") +
        (students.length ? "" : "<p>No submissions in this class yet.</p>");
      el("names").onchange = (e) => {
        names = e.target.checked;
        render();
      };
      return;
    }
    slides = quiz.questions
      .map((q, i) => ({
        q,
        i,
        correct: first.filter((r) => r.checks[i]).length,
        total: n,
        answers: first.map((r) => r.answers[i]),
      }))
      .sort((a, b) => a.correct - b.correct || a.i - b.i);
    const excluded = all.length - n;
    report.innerHTML =
      (excluded
        ? '<p class="notice">' +
          excluded +
          " first attempts used a different question version. They are excluded here.</p>"
        : "") +
      (n
        ? "<p>Lowest accuracy first. Select a question to see the answer and response counts.</p>" +
          slides
            .map(
              (item) => `
 <details class="panel"><summary><span class="rate ${item.correct * 2 < item.total ? "low" : ""}">${pct(item.correct, n)}</span>
 <span><small>Q${item.i + 1} · ${safe(cats[item.q.cat])}</small><br>${safe(item.q.prompt)}</span>
 <span>${n - item.correct} missed</span></summary><div class="inside">${question(item, true, false)}</div></details>`,
            )
            .join("")
        : '<div class="panel">No first attempts for this version yet. Select Refresh after students finish.</div>');
  }
  function project() {
    const dialog = el("screen");
    const item = slides[at];
    dialog.innerHTML = `<div class="actions"><button class="btn secondary" id="close">Close</button>
 <button class="btn secondary" id="prev" ${!at ? "disabled" : ""}>Previous</button>
 <button class="btn teal" id="show">${reveal ? "Hide answer" : "Show answer"}</button>
 <button class="btn" id="next" ${at === slides.length - 1 ? "disabled" : ""}>Next</button>
 <span>${at + 1} / ${slides.length}</span></div><section>${question(item, reveal, true)}</section>`;
    el("close").onclick = () => dialog.close();
    el("show").onclick = () => {
      reveal = !reveal;
      project();
      el("show").focus();
    };
    el("next").onclick = () => {
      at++;
      reveal = false;
      project();
    };
    el("prev").onclick = () => {
      at--;
      reveal = false;
      project();
    };
    dialog.scrollTop = 0;
    if (!dialog.open) dialog.showModal();
  }
  function reset() {
    const old = auth;
    auth = null;
    clearTimeout(timeout);
    rows = [];
    slides = [];
    names = false;
    view = "focus";
    form.reset();
    el("screen").close();
    el("screen").innerHTML =
      el("summary").innerHTML =
      el("report").innerHTML =
      el("status").textContent =
      el("error").textContent =
        "";
    el("dashboard").hidden = el("exit").hidden = true;
    el("entry").hidden = false;
    if (!el("extra").hidden) el("mode").click();
    if (old) callHub({ ...old, action: "logout" }).catch(() => {});
  }
  async function refresh() {
    const current = auth;
    names = false;
    rows = [];
    slides = [];
    el("report").innerHTML = el("summary").innerHTML = "";
    el("project").hidden = true;
    el("status").textContent = "Loading results…";
    el("error").textContent = "";
    el("dashboard").inert = true;
    try {
      const data = await callHub({
        ...current,
        action: "report",
        quiz: selected().id,
      });
      if (current !== auth) return;
      rows = data.attempts;
      render();
      el("status").textContent =
        "Updated " +
        new Date().toLocaleTimeString() +
        " · First attempts count once. Retries are for practice.";
    } catch (e) {
      if (current === auth) {
        el("status").textContent = "";
        el("error").textContent = e.message;
      }
    } finally {
      el("dashboard").inert = false;
    }
  }
  el("mode").onclick = () => {
    const create = el("extra").hidden;
    el("extra").hidden = !create;
    el("enter").textContent = create ? "Create class" : "See results";
    el("mode").textContent = create ? "Back to sign in" : "Set up a class";
    el("error").textContent = "";
  };
  el("exit").onclick = reset;
  el("refresh").onclick = refresh;
  el("week").onchange = () => {
    populate();
    refresh();
  };
  el("quiz").onchange = refresh;
  el("project").onclick = () => {
    at = 0;
    reveal = false;
    project();
  };
  for (const v of ["people", "focus"])
    el(v).onclick = () => {
      view = v;
      names = false;
      render();
    };
  el("enter").disabled = true;
  W001Load(() => {
    if (!W001_QUIZZES.quizzes.length) {
      el("status").textContent =
        "The quiz list could not load. Please reload the page.";
      form.hidden = true;
      return;
    }
    list = W001_QUIZZES.quizzes
      .filter(scheduled)
      .sort(
        (a, b) =>
          a.week - b.week ||
          ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"].indexOf(
            a.day,
          ) -
            ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"].indexOf(
              b.day,
            ),
      );
    el("week").innerHTML = Array.from(new Set(list.map((q) => q.week)), (w) =>
      option(w, "Week " + w),
    ).join("");
    populate();
    el("enter").disabled = false;
    if (!W001_CONFIG.REPORT_URL) {
      el("status").textContent = "Class reporting is not connected yet.";
      form.hidden = true;
      return;
    }
    form.onsubmit = async (e) => {
      e.preventDefault();
      const code = fields.code.value.trim().toUpperCase(),
        pin = fields.pin.value,
        create = !el("extra").hidden;
      el("error").textContent = "";
      if (create && pin !== fields.repeat.value) {
        el("error").textContent = "Your PINs do not match.";
        return;
      }
      el("enter").disabled = true;
      el("status").textContent = "Checking your class…";
      try {
        const data = await callHub({
          action: create ? "create" : "auth",
          code,
          pin,
          invite: fields.invite.value.trim(),
        });
        auth = { code, token: data.token };
        form.reset();
        el("dashboard").hidden = el("exit").hidden = false;
        el("entry").hidden = true;
        timeout = setTimeout(reset, 55 * 60 * 1000);
        await refresh();
      } catch (err) {
        el("error").textContent = err.message;
        el("status").textContent = "";
      } finally {
        el("enter").disabled = false;
      }
    };
    form.hidden = false;
    el("status").textContent = "";
    if (window.W001_DEMO) {
      el("week").value = "2";
      populate();
      el("exit").onclick = () => location.reload();
      fields.code.value = "DEMO";
      fields.pin.value = "000000";
      form.requestSubmit();
    }
  });
  window.addEventListener("pagehide", () => {
    if (auth) reset();
  });
})();
