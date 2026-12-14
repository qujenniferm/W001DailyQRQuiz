function startClass(quiz, app, begin) {
  const key = "w001.daily.student.1";
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  if (!scheduled(quiz) || !W001_CONFIG.REPORT_URL) {
    begin(null);
    app.insertAdjacentHTML(
      "afterbegin",
      '<div class="notice">Practice only. Your answers stay here.</div>',
    );
    return;
  }
  app.innerHTML = `<section class="quiz-head"><div class="eyebrow">Week ${quiz.week} · ${safe(quiz.day)} · ${quiz.questions.length} questions</div>
 <h1>${safe(quiz.title)}</h1><p>No marks. When you finish, your teacher can see your name and answers.</p>
 <form class="form" autocomplete="off"><label>Class code<input name="code" required maxlength="10" pattern="[A-Za-z0-9]{3,10}" value="${safe(saved.code)}"></label>
 <label>Your name in English<input name="student" required maxlength="64" value="${safe(saved.name)}" placeholder="Use the same name each time"></label>
 <label><input type="checkbox" name="remember" ${saved.name ? "checked" : ""}> Remember me on my own device</label>
 <div role="alert"></div><div class="actions"><button class="btn teal">Start quiz</button><button type="button" id="solo" class="btn secondary">Practise on my own</button></div>
 <small>On your own, your answers stay on this device.</small><button type="button" class="link" id="forget">Forget my details</button></form></section>`;
  const form = app.querySelector("form"),
    forget = () => {
      try {
        localStorage.removeItem(key);
      } catch {}
    };
  form.querySelector("#forget").onclick = () => {
    forget();
    form.elements.code.value = form.elements.student.value = "";
    form.elements.remember.checked = false;
  };
  form.querySelector("#solo").onclick = () => {
    if (!form.elements.remember.checked) forget();
    begin(null);
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const code = form.elements.code.value.toUpperCase().trim(),
      name = form.elements.student.value.trim().replace(/\s+/g, " "),
      msg = form.querySelector("[role=alert]");
    if (!/^[A-Za-z][A-Za-z .’'-]{0,63}$/.test(name)) {
      msg.textContent =
        "Use your name in English. Do not type your student number.";
      return;
    }
    form.querySelectorAll("button,input").forEach((b) => (b.disabled = true));
    msg.textContent = "Checking your class…";
    try {
      await callHub({ action: "join", code });
      if (form.elements.remember.checked) {
        try {
          localStorage.setItem(key, JSON.stringify({ name, code }));
        } catch {}
      } else forget();
      begin({ code, name });
    } catch (err) {
      msg.textContent = err.message;
      form
        .querySelectorAll("button,input")
        .forEach((b) => (b.disabled = false));
    }
  };
}
function sendReport(quiz, student, answers) {
  const box = document.querySelector("#receipt");
  if (!student) {
    box.textContent = "Practice only. Nothing was sent.";
    return;
  }
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
  const payload = {
    ...student,
    id,
    action: "submit",
    quiz: quiz.id,
    version: edition(quiz),
    answers,
  };
  const again = document.querySelector("#again");
  async function save() {
    again.disabled = true;
    box.textContent = "Sending your answers… Please wait.";
    try {
      const receipt = await callHub(payload);
      if (receipt.id !== id) throw Error("We could not confirm your answers.");
      box.textContent =
        "Saved for class " +
        student.code +
        ". Your teacher can see your answers.";
    } catch (err) {
      box.textContent = "Save not confirmed. " + err.message + " ";
      const retry = document.createElement("button");
      retry.className = "btn";
      retry.textContent = "Send again";
      retry.onclick = save;
      box.append(retry);
    } finally {
      again.disabled = false;
    }
  }
  save();
}
