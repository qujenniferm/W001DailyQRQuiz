// Synthetic attempts only. No student information or network calls.

window.W001_DEMO = true;
window.W001_CONFIG = { REPORT_URL: "demo", SHEET_CSV_URL: "" };
window.callHub = async function (d) {
  if (d.action !== "report") return { token: "offline" };
  const qs = W001_QUIZZES.quizzes.filter(scheduled),
    quiz = qs.find((q) => q.id === d.quiz);
  const attempts = [];
  for (let student = 0; student < 18; student++) {
    const name = "Example " + String(student + 1).padStart(2, "0");
    for (const q of qs) {
      const n = q.questions.length;
      if (q.id !== quiz.id && (student + q.week) % 3 !== 0) continue;
      for (let turn = 0; turn < 1 + Number(student % 4 === 0); turn++) {
        const answers = q.questions.map((x, i) => {
          const right =
            (student * 7 + i * 13) % 18 < ((i * 7 + 4) % 15) + 3 + turn * 5;
          if (isChoice(x))
            return right
              ? x.answer
              : (x.answer + 1 + (student % (x.options.length - 1))) %
                  x.options.length;
          if (x.type === "gap") return right ? x.answers[0] : "—";
          if (x.type === "sort")
            return Object.fromEntries(
              x.items.map((it) => [
                it.text,
                right
                  ? it.category
                  : x.categories.find((c) => c !== it.category),
              ]),
            );
          if (x.type === "reorder")
            return right ? x.answer : [...x.answer].reverse();
          return right ? x.answer : [(x.answer[0] + 1) % x.tokens.length];
        });
        const checks = answers.map((a, i) => isCorrect(q.questions[i], a));
        attempts.push({
          name,
          quiz: q.id,
          version: edition(q),
          answers,
          checks,
          score: checks.filter(Boolean).length,
          total: n,
        });
      }
    }
  }
  return { attempts };
};
window.W001_QUIZZES.quizzes = [
  {
    id: "sample-a",
    week: 2,
    day: "Sunday",
    title: "A morning on campus",
    questions: [
      {
        type: "mcq",
        cat: "G",
        prompt: "Noura ___ to campus by bus every morning.",
        options: ["come", "comes", "coming", "to come"],
        answer: 1,
        explanation: "Use comes with she in the present simple.",
      },
      {
        type: "gap",
        cat: "V",
        prompt:
          "Complete the word. I borrow books from the lib___. Type the whole word.",
        answers: ["library"],
        displayAnswer: "library",
        explanation: "A library is a place where you can borrow books.",
      },
      {
        type: "identify",
        cat: "K",
        prompt: "Select the topic sentence.",
        tokens: [
          "I have a quiet place to study on campus.",
          "It has a desk by a window.",
          "Few people walk past it.",
        ],
        mode: "sentences",
        answer: [0],
        explanation:
          "The first sentence introduces the place. The next two give details.",
      },
      {
        type: "sort",
        cat: "S",
        prompt: "Which words are places? Which are things?",
        categories: ["Place", "Thing"],
        items: [
          { text: "notebook", category: "Thing" },
          { text: "cafeteria", category: "Place" },
          { text: "pen", category: "Thing" },
          { text: "classroom", category: "Place" },
        ],
        explanation: "A classroom and a cafeteria are places on campus.",
      },
      {
        type: "error",
        cat: "G",
        prompt:
          "Find the mistake in this sentence. My classes starts at eight.",
        options: ["My", "classes", "starts", "at eight"],
        answer: 2,
        explanation: "Classes is plural. Write “My classes start at eight.”",
      },
    ],
  },
  {
    id: "sample-b",
    week: 2,
    day: "Monday",
    title: "Student routines",
    questions: [
      {
        type: "reorder",
        cat: "S",
        prompt: "Put the steps in time order.",
        answer: [
          "First, I open my notebook.",
          "Next, I write the date.",
          "Finally, I start my paragraph.",
        ],
        items: [
          "Finally, I start my paragraph.",
          "First, I open my notebook.",
          "Next, I write the date.",
        ],
        explanation: "First, next and finally show the order.",
      },
      {
        type: "mcq",
        cat: "G",
        prompt: "My friends and I ___ lunch together.",
        options: ["eat", "eats", "eating"],
        answer: 0,
        explanation: "My friends and I means we. Use eat with we.",
      },
      {
        type: "mcq",
        cat: "K",
        prompt: "Which detail supports “Our library is quiet”?",
        options: [
          "The chairs are blue.",
          "Students speak softly.",
          "The doors are brown.",
        ],
        answer: 1,
        explanation: "Speaking softly helps keep a place quiet.",
      },
    ],
  },
];
