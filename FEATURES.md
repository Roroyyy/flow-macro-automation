# Flow Macro Automation — Features Guide

Flow Macro Automation is a Chrome/Brave extension for building website macros: a list of steps
(open a page, click, type, wait, save data to Google Sheets, and more) that run in order
when you press **Run**.

---

## 1. Install and update

**Install (first time)**

1. Keep all extension files in one folder (for example `D:\Flow Macro Automation`):
   `manifest.json`, `background.js`, `sidepanel.html`, `sidepanel.css`, `sidepanel.js`,
   and the icon files.
2. Open `brave://extensions` (or `chrome://extensions`).
3. Turn on **Developer mode** (top-right switch).
4. Click **Load unpacked** and choose the folder.
5. Click the Flow Macro Automation icon in the toolbar. It opens the full-tab dashboard.

**Update (new files arrive)**

1. Replace the changed files in the same folder. Keep the same folder and file names.
2. Go to `brave://extensions` / `chrome://extensions` and click the **refresh icon**
   on the Flow Macro Automation card.
3. Do **not** remove the extension and load it again — removing it can erase your saved
   macros and Sheets keys. Refresh keeps everything.

Everything (macros, steps, variables, Sheets keys, settings) is stored in the
extension's own local storage on your computer and saved automatically. There is no
Save button.

---

## 2. Layout

Clicking the extension icon opens Flow Macro Automation as a **full tab** (there is no side
panel anymore).

- **Top bar** — title, current **Speed**, and the **Run** / **Stop** buttons, with the
  **Advanced** menu next to them.
- **Left column** (scrolls on its own):
  - **Macro** box — choose, create, rename, delete, export, and import macros.
  - **Sheets** box — Google Sheets keys, spreadsheet link, Test connection.
  - **Log** box — timestamped notes about what the bot did; **Copy logs** and
    **Clear logs** buttons.
  - **Add step** box — one button per step type; click to add that step.
- **Right column** (scrolls on its own) — the steps of the current macro, one card per
  step, in running order, with **Collapse all / Expand all** at the top.
- **Advanced menu** (button next to Run/Stop) — Speed choices (Slow / Medium / Fast),
  auto-run pattern, schedule minutes, **Record actions / Stop recording**, and the
  monitor selector.

The Macro, Sheets, and Log boxes can be collapsed by clicking their titles; the
collapsed state is remembered.

**Step cards.** Each card shows its number, icon, and name. You can:

- Click the empty part of the title row (or the arrow) to collapse/expand the card.
- Click the pencil to rename the step.
- Click **Test** to run only that one step.
- Click the copy icon to duplicate the step below itself.
- Click ✕ to delete the step.
- Drag the ☰ grip up/down to reorder steps (see Drag reorder below).
- Set **Retry on failure (times)** on every step (see Retry below).

A failed step shows a red **Failed** badge and is scrolled into view. While running,
the active card is highlighted; finished cards turn green, failed cards red.

---

## 3. Running a macro

- **Run** runs all steps in order. **Stop** asks the bot to stop; it finishes the
  current small action first, then stops.
- The bot locks onto its own **work tab**. You can switch to other tabs and keep
  working while it runs in the background. Only an **Open website** step moves the bot
  to a new tab.
- Timing is human-like: pauses between actions are randomized, typing is
  letter-by-letter with varying speed, and clicks land slightly off-center.
- **Speed** (Advanced menu): Slow, Medium, or Fast. Base pause is about 900 ms /
  450 ms / 180 ms, plus a random extra of up to 80%.
- **Retry:** each step has "Retry on failure (times)". If the step fails, the bot tries
  again that many times before giving up and stopping the macro.
- Errors are written in plain language in the Log (target not found, tab closed,
  browser-internal page, timeout, and so on). The bot never clicks blindly: if it
  cannot find a target, it stops and says so.

---

## 4. Step types

Add steps from the **Add step** box in the left column.

### 4.1 Open website
- **Website address** — the URL. Variables work here, e.g. `https://example.com/?q={judul}`.
- **Open where** — *New tab* (bot moves to a new tab) or *Use existing tab* (reuse the
  current work tab; if none exists yet, a new tab is opened).
- Example: address `https://www.youtube.com`, New tab.

### 4.2 Wait
- **Wait for** — one of:
  - *A number of seconds* — **Wait how many seconds**.
  - *Page finished loading* — waits until the work tab finishes loading.
  - *Target appears on page* — **Element selector** and/or **marker text**, plus a
    **Wait limit (seconds)** (default 30). Continues as soon as the target appears;
    fails if the limit runs out.
- Example: Wait for target text "Login", limit 30.

### 4.3 Click
- **Element selector** (can be empty) and/or **button text** — or use **Pick target on
  website** (recommended; see Target picker).
- **Or click this color (hex)** — optional; see Color click.
- **Paste element HTML** — optional; see Paste element HTML.
- If element clues fail and a target image was captured by the picker, the bot tries
  image matching (see Image click).
- Example: button text `Login`.

### 4.4 Type
- **Text box selector** — or pick the target on the website.
- **Text to type** — typed letter by letter. Variables work, e.g. `hello {nama}`.
- Example: selector `input[name='q']`, text `breakbeat mandarin`.

### 4.5 Press key
- **Record key from keyboard** — click it, then press the real key or combination.
- **Or build manually** — tick Ctrl/Alt/Shift, type the key (e.g. `W` or `F5`), click
  **Use**. Manual building is needed for combinations the browser intercepts before
  the page can see them, like Ctrl+W and Ctrl+T.
- Example: Ctrl + A (select all), then Enter.
- See Keyboard shortcuts for the full list and the two impossible ones.

### 4.6 Scroll
- **Scroll where** — Down one screen, Up one screen, To the very bottom, To the very
  top, or To the selected target (selector and/or target text; pick target works).
- Example: To the very bottom, to load more comments.

### 4.7 Get text
- **Element selector** and/or **marker text** — or pick the target.
- **Word inside it (optional)** — the "contains" search: pick a big area, then the bot
  searches *inside that area only* for the specific piece containing this word.
  Example: area = video metadata block, word inside = `views` → extracts `24K views`
  instead of the whole block.
- **Save as** — variable name, e.g. `judul`. Later steps use `{judul}`.
- If the element contains or sits next to a link, the link is also saved as
  `{name_link}` (e.g. `{judul_link}`).
- The last extracted value is shown on the card and in the Log.
- **Paste element HTML** is also accepted here.

### 4.8 Sheets
- **Action** — *Get data from spreadsheet*, *Save result as a new row*, or
  *Update a specific cell*. See Google Sheets below for setup.
- Get data: **Cell or range** (e.g. `Sheet1!A1`) and **Save as** variable name.
- Save new row: **Row values, comma-separated** (e.g. `{judul}, {channel}, {views}, {url}`)
  and **Destination tab** (e.g. `Sheet1`). Values go into columns in the order written,
  so match your spreadsheet's column order.
- Update a cell: **Cell to update** (e.g. `Sheet1!A1`) and **New value,
  comma-separated**.
- `{url}` is always available in Sheets steps: it is the work tab's current address,
  kept exactly as-is.
- Safety guard: if a variable in the values was never filled (no Get text step saved
  it), the step fails with a clear message instead of writing the literal text
  `{judul}` into your spreadsheet.
- The Log shows variable names only, not the saved contents.

### 4.9 Fill form
- **Element selector** and/or **marker text** — or pick the target.
- **Value to select** — for dropdowns, the option text/value; for checkboxes and
  radio buttons, the value that should be chosen. Variables work here.
- Example: selector `select[name='city']`, value `Jakarta`.

### 4.10 Repeat
- **Go back to step number** and **Repeat how many times**.
- When the bot reaches this step, it jumps back and runs those steps again, for the
  set number of extra rounds, then continues.
- Example: go back to step 2, repeat 3 times.

### 4.11 Run script
- **JavaScript** code box. Use `return` for the result, e.g. `return document.title;`
- **Save result as** — variable name for the returned value.
- Honest limit: some websites with strict security settings may reject script
  execution; the Log will say so.

### 4.12 Condition
- **Selector to check** and/or **a variable** like `{judul}`.
- **Must contain the word** — the text to look for.
- **If it matches, jump to step number** / **If it doesn't match, jump to step
  number** — leave empty to simply continue to the next step.
- Example: check `{judul}` contains `views`; if yes jump to step 5, if no continue.

### 4.13 Other macro (plugin)
- **Macro to run** — choose another saved macro; its steps run here as a sub-macro,
  then the current macro continues.
- This is what "plugin" means right now: running your own saved macros inside other
  macros. There is no external plugin package system yet.

---

## 5. Variables

Variables are named boxes that hold text between steps. Write them in curly braces:
`{judul}`.

- **Filled by steps:** Get text (Save as), Sheets Get data, Run script, and
  `{name_link}` from Get text.
- **Where they work:** Type text, Open website address, Sheets values, Fill form
  value, and Condition variable checks.
- **Built-ins:**
  - `{acak}` — a random 4-digit number, fresh each time it is used.
  - `{tanggal}` — today's date, like `2026-12-21`.
  - `{clipboard}` — your clipboard text, read once when the macro starts. It can be
    empty if the browser has not granted clipboard permission or the page is not
    focused.
  - `{url}` — the work tab's current address (available in Sheets steps).
- If a variable was never filled, Type/Open leave the literal `{name}` text, while
  Sheets Save fails honestly and names the missing variable.

Example flow: Get text saves `{judul}` → Sheets Save row values
`{judul}, {channel}, {views}, {url}`.

---

## 6. Target picker and clues

Click, Type, Get text, Fill form, Scroll-to-target, and Wait-for-target cards have a
**Pick target on website** button.

How to use it:

1. Open the target website in a tab and bring it to the front.
2. In Flow Macro Automation, click **Pick target on website** on the step card.
3. Switch to the website tab. A banner appears; hover highlights elements in green.
4. Click the exact part you want (the click is captured, not followed), or press
   **Esc** to cancel.
5. The step card fills in automatically and shows the site host and a clue summary.

The picker records several **clues** about the element: selector, id, name,
aria-label, placeholder, title, visible text, tag, and host. When the macro runs, the
bot tries clues in this order, from most stable to most fragile:

1. id
2. name
3. aria-label
4. placeholder
5. title
6. exact visible text
7. partial visible text
8. the recorded selector (last resort)

Only visible elements with real size count as matches. The picker deliberately does
**not** record CSS class names, because classes on sites like YouTube change often and
repeat on many elements. The picker refuses browser-internal pages
(`chrome://`, `brave://`, etc.) with a plain-language message.

For Click steps, the picker also photographs the target area as a backup image.

**Paste element HTML** (Click and Get text cards): if you copied an element's HTML
from the browser's Inspect tool, paste it into this field instead of typing a
selector. The bot derives a selector from its id/name/class/tag, and for Get text it
can also derive the "word inside" keyword (for example `views`).

---

## 7. Image click and color click

Both are fallbacks on the **Click** step, and both need the **work tab visible in
front** — the bot cannot screenshot a tab that is behind other tabs.

- **Image click:** if element clues fail, the bot screenshots the visible tab and
  looks for the picture captured by the picker, then clicks its center. The Log
  reports the similarity percentage. If nothing matches well enough, it stops instead
  of clicking blindly.
- **Color click:** fill **Or click this color (hex)**, e.g. `#ff0000`. The bot
  screenshots the visible tab, finds a close color match, and clicks it.

Limits: the page must look roughly the same as when the image was captured (same zoom,
similar layout), and color click can hit the wrong spot if the same color appears in
several places.

---

## 8. Keyboard shortcuts (Press key step)

Normal keys and combinations are sent to the page (Enter in a form submits it;
Ctrl+A/C/X/V have extra fallbacks). Some websites may ignore synthetic key events —
that is a website decision the extension cannot override.

Browser shortcuts are done through official extension APIs and keep the bot on its
work tab:

| Shortcut | What happens |
|---|---|
| Ctrl+W | Closes the most recent side tab first; otherwise closes the work tab and returns to the previous tab |
| Ctrl+T | Opens a blank tab in the background; bot stays on the work tab |
| Ctrl+R / F5 | Reloads the page |
| Ctrl+Shift+R | Reloads bypassing cache |
| Ctrl+Tab / Ctrl+Shift+Tab | Next / previous tab |
| Ctrl+PageUp / Ctrl+PageDown | Previous / next tab |
| Ctrl+1 … Ctrl+8, Ctrl+9 | Switch to tab 1–8, or the last tab |
| Alt+ArrowLeft / Alt+ArrowRight | Back / forward |
| Ctrl+N | New window in background |
| Ctrl+Shift+N | Incognito window (needs "Allow in Private" enabled for the extension) |
| Ctrl+Shift+T | Reopen last closed tab |
| Ctrl+H / Ctrl+J | History / downloads page in background |
| Ctrl+D | Bookmark the current page |
| Ctrl+`+`, Ctrl+`=`, Ctrl+`-`, Ctrl+`0` | Zoom in / out / reset |

**Impossible for any extension:**

- **Ctrl+L** (focus the address bar) — the browser does not allow extensions to do
  this. The step logs honestly that it was skipped and counts as failed in Test.
  To change address, use an Open website step.
- **Ctrl+F** (browser find box) — same situation; skipped and reported honestly.

---

## 9. Google Sheets (service account)

Flow Macro Automation talks to Google Sheets through **your own Google service account** —
not by clicking the Sheets website. A service account is like a robot Google account
with its own email address and a key file.

**Setup, once:**

1. In Google Cloud Console, create/select a project and enable the **Google Sheets
   API**.
2. Create a **service account** and download its key as a JSON file. Keep this file
   private; never paste its contents into chat.
3. Open your spreadsheet and **Share** it to the service account's email address as
   **Editor**. (Repeat for each service account you use.)
4. In Flow Macro Automation's Sheets box, click **+ Key** and choose the key JSON file
   (you can select several at once). Keys are stored only in the extension's local
   storage on your computer.
5. Paste the spreadsheet link into the Sheets box and click **Test connection**.
   The Log confirms the spreadsheet title and its tab names.

**Sticky rotation:** if you imported more than one key, the bot keeps using one
account and only switches when Google blocks it or its quota runs out — then it stays
on the new account ("sticky"). The Sheets box shows how many keys are stored.
**Delete** in the Sheets box removes all keys from the extension (after confirmation);
the original key files on your laptop are untouched.

How it works under the hood: the bot signs a JWT with the key, exchanges it for a
one-hour access token, then calls the Sheets API v4.

---

## 10. Macros: create, export, import

- **+ New** creates a macro; type its name in the name field (saved automatically).
- The dropdown switches macros. **Delete** removes the current macro after
  confirmation.
- **Export** downloads `flow-macro-automation-makro.json` containing **all** your macros.
- **Import** reads an export file (or a bare list of macros), **adds** the macros
  without overwriting existing ones, and immediately shows the first imported macro.
- Automation settings (auto-run pattern, schedule, monitor) belong to each macro and
  are shown in the Advanced menu for the currently open macro.

---

## 11. Recorder

In the Advanced menu: **Record actions**, then **Stop recording**.

1. Open a regular website tab and bring it to the front.
2. Click **Record actions** in Flow Macro Automation.
3. Go to the website and click/fill things as usual.
4. Come back and click **Stop recording**. Recorded actions become new steps at the
   end of the current macro.

What gets recorded: clicks (with a selector and text clue), form changes (dropdown,
checkbox, radio, text fields), and special keys (Enter, Tab, Escape, arrows,
Backspace, Delete, Home/End, PageUp/PageDown, F-keys) plus combinations with
Ctrl/Alt/Meta that reach the page.

**Limits:**

- **Ctrl+T cannot be recorded** — the browser intercepts it before the page ever sees
  it. The same applies to other browser-reserved shortcuts. Add those manually with a
  Press key step (build manually).
- Recording only works on regular websites, not browser-internal pages.
- Recorded selectors are simple (id/name/tag). For important steps, re-pick the target
  with the target picker to get the full clue set and backup image.

---

## 12. Auto-run, schedule, and monitor (Advanced menu)

These settings belong to the currently open macro:

- **Run automatically when the address contains** — e.g. `youtube.com`. When any tab
  finishes loading an address containing that text, the macro is queued to run.
- **Schedule every N minutes** — `0` means off. Uses Chrome alarms.
- **Monitor selector changes** — a selector whose text is checked every 5 seconds;
  when the text changes, the macro runs.

**Important limit:** all three need the **Flow Macro Automation full-tab page to be open**,
because that page is what actually runs the macro. Triggers are remembered and picked
up by the open page; if the page is closed, nothing runs until you open it again.
Auto-run does not block background running — your other tabs stay usable.

---

## 13. Drag reorder

Hold the ☰ grip on a step card and drag up or down. The card is locked to vertical
movement (sideways mouse movement is ignored), a dashed placeholder shows where it
will land, and the list auto-scrolls near the top/bottom edges. Release to drop; the
new order is saved and the Log notes the move.

---

## 14. Honest limitations

- **Ctrl+L and Ctrl+F cannot be done** by an extension (see Keyboard shortcuts).
- **Ctrl+T cannot be recorded** (see Recorder).
- **Image and color click need the work tab in front** and a page that still looks
  similar.
- **Synthetic keys can be ignored** by some websites.
- **Run script may be rejected** by websites with strict security settings.
- **Auto-run / schedule / monitor need the Flow Macro Automation tab open.**
- **`{clipboard}` may be empty** without clipboard permission/focus.
- **Incognito** needs "Allow in Private" enabled for the extension.
- **Sheets** needs the spreadsheet shared to each service-account email as Editor,
  and the Google Sheets API enabled in that Google Cloud project.
- **Host permission is broad** (`<all_urls>`) for now, because macros can run on any
  website. Narrowing it is future work.
- **Plugin = run another saved macro.** Installing external plugin packages is not
  built yet.
- The dashboard file is still named `sidepanel.html` internally, even though it opens
  as a full tab. This is cosmetic only.
- Page actions have a safety time cap (about 8 seconds) and one automatic retry on
  timeout/frame errors, on top of each step's own Retry setting.

---

## 15. Glossary (plain-language dictionary)

- **Macro** — a saved list of steps that run in order, like a recipe the bot follows.
  You can have many macros and switch between them.
- **Step** — one instruction in a macro, shown as one card (for example "Click" or
  "Wait").
- **Element** — one part of a web page: a button, a text box, a title, a price, an
  image. Everything you see on a page is made of elements.
- **Target** — the element a step should act on: the button to click, the box to type
  in, the text to read.
- **Selector** — a written "address" for an element, like `#login-button` or
  `input[name='q']`. It tells the bot exactly which element to find. You rarely need
  to write one by hand; the target picker fills it in.
- **Clues** — backup descriptions of a target (its id, name, label, placeholder,
  visible text, and so on). If one clue stops working because the website changed,
  the bot tries the next clue.
- **Id / name / aria-label / placeholder / title** — labels hidden in the page's code
  that identify an element. The picker reads them automatically.
- **Variable** — a named box that holds text between steps, written like `{judul}`.
  One step puts text in; later steps take it out.
- **Contains / "word inside it"** — search inside a bigger area for the small piece
  that contains a certain word. Example: inside the whole video info block, find the
  piece containing "views".
- **Service account** — a robot Google account with its own email and key file. BOT
  Automation uses it to read/write your spreadsheet through Google's official API.
  You share the spreadsheet to its email like sharing to a person.
- **Key (Sheets key)** — the JSON file proving the bot may act as that service
  account. Treat it like a password; it stays in the extension on your computer.
- **Sticky rotation** — with several service accounts, the bot sticks to one and only
  switches when Google blocks it or its quota runs out, then sticks to the new one.
- **Range / cell** — a spreadsheet address like `Sheet1!A1` (tab name, then column
  letter and row number). A range can cover several cells, like `Sheet1!A1:D1`.
- **Work tab** — the browser tab the bot is currently working in. It stays locked
  there even while you use other tabs.
- **Side tab** — a blank background tab opened by a Ctrl+T step. The bot does not
  move to it.
- **Recorder** — the feature that watches your clicks and typing on a website and
  turns them into steps.
- **Auto-run pattern** — text that, when it appears in a tab's address, triggers the
  macro to run by itself.
- **Monitor selector** — an element the bot keeps an eye on; if its text changes, the
  macro runs.
- **Retry** — how many extra times a step tries again after failing before the macro
  stops.
- **Hex color** — a color written as code, like `#ff0000` for red, used by color
  click.
- **HTML / element HTML** — the code behind a page element. "Paste element HTML"
  lets you paste that code (copied via Inspect) instead of typing a selector.
- **JavaScript** — the programming language websites run on. The Run script step runs
  a small piece of it inside the page.
- **Plugin (here)** — running one of your saved macros inside another macro, like a
  reusable building block.
- **Log** — the timestamped diary in the left column saying what the bot did and
  where it got stuck. Copy logs when you want to share evidence of a problem.
- **Full tab** — Flow Macro Automation opens as a normal browser tab with two columns,
  instead of a narrow side panel.
- **Advanced menu** — the slide-open menu next to Run/Stop holding Speed, auto-run,
  schedule, recorder, and monitor settings, so the left column stays tidy.
