# Coordinator setup

Keep the Apps Script project and its results workbook private. The source file here contains no deployment settings, PINs, setup codes or student results. Never commit credentials. Do not bind this script to the published question sheet.

1. In a standalone Google Apps Script project owned by the course coordinator, paste the contents of Code.gs. Use V8. In Project Settings, add the script property BANK_ID with the existing W001 question spreadsheet ID from the private course tracker. Use the document ID between /d/ and /edit, not the published CSV token or the sheet gid.
2. Run setup from the editor. Review the requested Google permissions. The function checks the source tab and creates a separate results workbook on first run. Confirm that the workbook is restricted and that only the intended owner has access. Read the setup code in the private execution log. Re-running setup retains the workbook and code. Share that code only with instructors.
3. Deploy as a web app running as the owner. Students need access without a Google sign-in. Only enable anonymous access if permitted for this course. Keep the project and workbook private. The web app accepts POST only. An ordinary visit to its URL does not test reporting.
4. Use the deployment URL ending in /exec as REPORT_URL in js/config.js in a test checkout. No secret belongs in that file. Serve the checkout over HTTP and test before updating the Pages branch. For later script edits use a new version of the same deployment.
5. Create two test classes. Submit the same quiz twice with a fictional name. Confirm two attempts, one first score, no cross-class results, correct choice counts and a name-free projector. Test on a second device, including a direct slide link, and with a class-sized burst of submissions. Check the workbook. Test a dropped connection and retry. Sign out. Only then publish the tested configuration and verify from GitHub Pages. Keep the setup code out of screenshots.

The server scores each response against the question sheet. It writes one row per submission in the class tab, with item details in JSON. Session tokens expire after at most an hour. Changing questions may cause older attempts to be excluded from the current item analysis. Cache refresh can take several minutes. Never sort the raw response rows, since submission order determines first attempts.

To pause reporting, disable the web deployment and return REPORT_URL to an empty string. The practice player continues to work. Restrict access to the data and use the institution's retention rules. A public submission endpoint and self-entered names do not authenticate students.

## Local checks

Set W001_BANK_CSV to the absolute path of a private CSV export of the current practice bank outside the checkout. Do not commit that file. Run `node tests/server.cjs` with Node 20 or newer for the bank, access and scoring checks. The harness uses in-memory replacements for Google services. Run `node tests/server.cjs --serve` and then `python tests/browser.py` in another terminal with Python Playwright and Chromium installed. W001_CHROME may point to a local Chromium executable. These checks do not establish Google permissions, live network delivery, classroom load or Blackboard behavior.
