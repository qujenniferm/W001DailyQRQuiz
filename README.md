# W001 Daily Review Quiz Hub

Daily writing practice with optional class reporting. These quizzes carry no marks. The existing quiz URLs still use `quiz.html?id=…`.

- [Quiz list](index.html) includes 60 starters. Choose a week, open a quiz or show the QR code. Tap a QR image to enlarge it.
- [Sample class](demo.html) uses fictional results for 18 learners. No sign-in or reporting server is required.
- [Teacher results](results.html) requires a configured reporting service. The class view opens with the least understood questions first.
- [Teacher guide](docs/REPORTING.md) covers class setup, student instructions and interpreting results.
- [Deployment and tests](apps-script/README.md) covers private storage, configuration and checks before release.

## Schedule

Week 1 has five short quizzes. Sunday has five questions and Monday through Thursday have six each. Weeks 2–14 have 20 questions per quiz. The ten Thursdays in Weeks 2–6 and 8–12 are for Blackboard concept checks. Those ten existing links still open for individual practice only. Thursdays in Weeks 1, 7, 13 and 14 remain on the list.

## Question updates

The existing published question sheet supplies the questions. Keep its access limited to designated editors. It must contain only practice items that are safe to publish. Keep graded assessment banks, credentials and student data separate.

Edit prompts and keys in place and preserve quiz IDs, row numbers and question types. Multiple choice and error items use letters A–D. Use semicolons between answer numbers in identification items. Allow time for the published CSV to refresh. If the bank is unavailable, the browser can use the most recent complete copy it loaded on that device. The loader and reporting service validate the current 70 quiz IDs and counts. When the structure changes, update the expected counts, server row positions and QR assets together. Do not change keys during an active class.

## Deployment state

An empty REPORT_URL in `js/config.js` keeps every quiz in individual practice mode. The sample class always runs locally. Deploy the backend from a separate private Google Apps Script project and verify the full flow with made-up names before enabling classroom reporting.
