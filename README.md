# Flow Macro Automation

A Chrome extension for recording and running website macros.

Build a flow out of steps — open a website, wait, click, type, press keys,
scroll, extract text, fill forms, repeat, run a script, branch on a
condition, or call another macro — then run it in its own tab while you keep
using the browser. Steps can be tested one by one, reordered by dragging, and
switched on or off without deleting them.

Extras: pick targets visually on the page, copy a selector with right-click,
record your actions, save results to Google Sheets with a service account,
auto-run when a URL matches, run on a schedule, and monitor a page element
for changes.

## Install (developer mode)

1. Download or clone this repository.
2. Open `chrome://extensions` (or `brave://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and choose this folder.
5. Click the extension icon to open the full-tab dashboard.

See [FEATURES.md](FEATURES.md) for the full feature list and how to use each step.

## Notes

- Macros, settings, and Google Sheets keys are stored locally in the
  extension's storage on your own machine. Nothing is sent anywhere except
  the websites your macros visit and Google Sheets when you use that step.
- Image and color finding need the target tab visible in front.
- Ctrl+L and Ctrl+F cannot be triggered by any extension.
