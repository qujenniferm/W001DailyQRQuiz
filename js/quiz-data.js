window.W001_QUIZZES = {
  course: {
    code: "W001",
    title: "Daily Review Quiz Hub",
    subtitle: "Daily review",
    unit: "All units",
    theme: {
      ink: "#26313A",
      paper: "#F3F1EC",
      understand: "#4E7B76",
      try: "#B58A3C",
      develop: "#5B6F8C",
      reflect: "#7A6A8F",
    },
    plan: [
      { unit: "Launch", name: "Launch Week", weeks: [1] },
      { unit: 1, name: "Describe a Person", weeks: [2, 3] },
      { unit: 2, name: "Describe a Place", weeks: [4, 5] },
      { unit: 3, name: "Describe an Object", weeks: [6] },
      { unit: "Typing 1", name: "Typing week and midterm", weeks: [7] },
      { unit: 4, name: "Give Your Opinion", weeks: [8, 9] },
      { unit: 5, name: "Help Me Choose", weeks: [10, 11] },
      { unit: 6, name: "Make It Work", weeks: [12, 13] },
      { unit: 7, name: "Final Review", weeks: [14] },
    ],
  },
  // The questions are loaded from the published Google Sheet (see config.js).
  quizzes: [],
};
