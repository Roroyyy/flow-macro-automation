




const stepsEl = document.getElementById("steps");
const logEl = document.getElementById("log");
const speedEl = document.getElementById("speed");
const speedLabel = document.getElementById("speedLabel");
const runBtn = document.getElementById("runBtn");
const stopBtn = document.getElementById("stopBtn");

let steps = [];
let macros = {};        
let currentMacroId = null;
let running = false;
let stopRequested = false;
let currentTabId = null;
let tabStack = []; 
let sideTabs = []; 
let vars = {}; 
let sheetsKeys = {}; 
let sheetsActive = ""; 
const sheetsKey = () => sheetsKeys[sheetsActive] || null;
let sheetsRotate = 0; 



const ICON_PATHS = {
  play: '<polygon points="6 3 20 12 6 21 6 3"/>',
  stop: '<rect x="4" y="4" width="16" height="16" rx="2"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  click: '<path d="m9 9 5 12 1.8-5.2L21 14Z"/><path d="M7.2 2.2 8 5.1"/><path d="M5.1 8 2.2 7.2"/><path d="M14 4.1 12 6"/><path d="m6 12-1.9 2"/>',
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  enter: '<polyline points="9 10 4 15 9 20"/><path d="M20 4v7a4 4 0 0 1-4 4H4"/>',
  crosshair: '<circle cx="12" cy="12" r="10"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/>',
  record: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
  scroll: '<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
};
const STEP_ICONS = { open: "globe", wait: "clock", click: "click", type: "keyboard", key: "enter", scroll: "scroll", extract: "copy", sheets: "scroll", form: "keyboard", loop: "scroll", script: "keyboard", condition: "crosshair", plugin: "copy" };
function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ""}</svg>`;
}

const TITLES = {
  open: "Open website",
  wait: "Wait",
  click: "Click",
  type: "Type",
  key: "Press key",
  scroll: "Scroll",
  extract: "Get text",
  sheets: "Sheets",
  form: "Fill form",
  loop: "Repeat",
  script: "Run script",
  condition: "Condition",
  plugin: "Other macro",
};
for (const [id, name] of [["exportMacro","download"],["importMacro","upload"],["copyLog","copy"],["clearLog","trash"]]) {
  const btn = document.getElementById(id);
  if (btn) btn.innerHTML = icon(name) + " " + btn.textContent.replace(/^[▶■⬇⬆🧹]\s*/, "");
}
const SPEED_NAMES = { 1: "slow", 2: "medium", 3: "fast" };

const SPEED_DELAY = { 1: 900, 2: 450, 3: 180 };

document.getElementById("clearLog").onclick = () => { logEl.textContent = ""; };
document.getElementById("copyLog").onclick = async () => {
  const btn = document.getElementById("copyLog");
  const textValue = [...logEl.querySelectorAll(".log-line")].map((line) => line.querySelector(".log-time").textContent + " " + line.querySelector(".log-msg").textContent).join("\n").trim();
  if (!textValue) return;
  try {
    await navigator.clipboard.writeText(textValue);
  } catch {
    const area = document.createElement("textarea");
    area.value = textValue;
    document.body.append(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  const originValue = btn.innerHTML;
  btn.textContent = "Copied";
  setTimeout(() => { btn.innerHTML = originValue; }, 1200);
};


for (const [btnId, boxId, key] of [["foldMacro", "macroBox", "foldMacro"], ["foldLog", "logBox", "foldLog"]]) {
  document.getElementById(btnId).onclick = async () => {
    const box = document.getElementById(boxId);
    box.classList.toggle("collapsed");
    await chrome.storage.local.set({ [key]: box.classList.contains("collapsed") });
  };
}

function log(message) {
  const time = new Date().toLocaleTimeString("en-GB");
  const line = document.createElement("div");
  line.className = "log-line";
  const timeEl = document.createElement("span");
  timeEl.className = "log-time";
  timeEl.textContent = `[${time}]`;
  const msgEl = document.createElement("span");
  msgEl.className = "log-msg";
  msgEl.textContent = message;
  line.append(timeEl, msgEl);
  logEl.append(line);
  logEl.scrollTop = logEl.scrollHeight;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}


async function sleepStopable(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (stopRequested) throw new Error("Stopped by user.");
    await sleep(Math.min(100, end - Date.now()));
  }
}

function humanDelay() {
  const base = SPEED_DELAY[speedEl.value] || 450;
  return base + Math.floor(Math.random() * base * 0.8);
}

function fillVariables(textValue) {
  vars.randomValue = String(Math.floor(1000 + Math.random() * 9000));
  vars.dateValue = new Date().toISOString().slice(0, 10);
  return String(textValue || "").replace(/\{(\w+)\}/g, (whole, nameValue) =>
    nameValue in vars ? vars[nameValue] : whole);
}

async function save() {
  if (currentMacroId && macros[currentMacroId]) {
    macros[currentMacroId].steps = steps;
  }
  await chrome.storage.local.set({ macros, currentMacroId, steps, speed: speedEl.value, vars });
}

function renderMacros() {
  const cellValue = document.getElementById("macroSelect");
  const nameInput = document.getElementById("macroName");
  cellValue.innerHTML = "";
  for (const [id, macro] of Object.entries(macros)) {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = macro.name || "Untitled";
    if (id === currentMacroId) opt.selected = true;
    cellValue.append(opt);
  }
  nameInput.value = macros[currentMacroId]?.name || "";
  const activeMacro = macros[currentMacroId] || {};
  document.getElementById("autoPattern").value = activeMacro.autoPattern || "";
  document.getElementById("autoMinutes").value = activeMacro.autoMinutes || "";
  document.getElementById("monitorSelector").value = activeMacro.monitorSelector || "";
  document.getElementById("macroHeadName").textContent = macros[currentMacroId]?.name || "";
}

async function load() {
  const data = await chrome.storage.local.get(["macros", "currentMacroId", "steps", "speed", "foldMacro", "foldLog", "vars", "sheetsKey", "sheetsKeys", "sheetsActive", "sheetsRotate", "sheetsLink", "foldSheets"]);
  macros = data.macros && typeof data.macros === "object" ? data.macros : {};
  currentMacroId = data.currentMacroId;
  if (!currentMacroId || !macros[currentMacroId]) {
    
    currentMacroId = "m" + Date.now();
    macros[currentMacroId] = {
      name: "First macro",
      steps: Array.isArray(data.steps) ? data.steps : [],
    };
  }
  const legacyModes = { detik: "seconds", halaman: "page", ambil: "get", simpan: "save", ubah: "update" };
  for (const macro of Object.values(macros)) for (const step of macro.steps || []) {
    if (legacyModes[step.waitMode]) step.waitMode = legacyModes[step.waitMode];
    if (legacyModes[step.sheetsMode]) step.sheetsMode = legacyModes[step.sheetsMode];
  }
  steps = macros[currentMacroId].steps || [];
  vars = data.vars && typeof data.vars === "object" ? data.vars : {};
  if (data.speed) speedEl.value = data.speed;
  speedLabel.textContent = SPEED_NAMES[speedEl.value];
  if (data.foldMacro) document.getElementById("macroBox").classList.add("collapsed");
  if (data.foldLog) document.getElementById("logBox").classList.add("collapsed");
  if (data.foldSheets) document.getElementById("sheetsBox").classList.add("collapsed");
  sheetsKeys = data.sheetsKeys && typeof data.sheetsKeys === "object" ? data.sheetsKeys : {};
  if (data.sheetsKey?.client_email && !sheetsKeys[data.sheetsKey.client_email])
    sheetsKeys[data.sheetsKey.client_email] = data.sheetsKey; 
  sheetsActive = data.sheetsActive && sheetsKeys[data.sheetsActive]
    ? data.sheetsActive : (Object.keys(sheetsKeys)[0] || "");
  sheetsRotate = Number(data.sheetsRotate) || 0;
  document.getElementById("sheetsLink").value = data.sheetsLink || "";
  showSheetsStatus();
  renderMacros();
  render();
  await save();
}


document.getElementById("macroSelect").onchange = async (e) => {
  await save();
  currentMacroId = e.target.value;
  steps = macros[currentMacroId].steps || [];
  renderMacros();
  render();
  await save();
  log(`Macro opened: ${macros[currentMacroId].name}`);
};
document.getElementById("newMacro").onclick = async () => {
  await save();
  currentMacroId = "m" + Date.now();
  macros[currentMacroId] = { name: `Macro ${Object.keys(macros).length + 1}`, steps: [] };
  steps = macros[currentMacroId].steps;
  renderMacros();
  render();
  await save();
  document.getElementById("macroName").focus();
  document.getElementById("macroName").select();
  log("New macro created. Give it a name, then add steps.");
};
document.getElementById("deleteMacro").onclick = async () => {
  const name = macros[currentMacroId]?.name || "this macro";
  if (!confirm(`Delete macro "${name}"? The steps inside it will be deleted too.`)) return;
  delete macros[currentMacroId];
  const ids = Object.keys(macros);
  if (ids.length === 0) {
    currentMacroId = "m" + Date.now();
    macros[currentMacroId] = { name: "First macro", steps: [] };
  } else {
    currentMacroId = ids[0];
  }
  steps = macros[currentMacroId].steps || [];
  renderMacros();
  render();
  await save();
  log(`Macro "${name}" deleted.`);
};

document.getElementById("exportMacro").onclick = async () => {
  await save();
  const contentValue = JSON.stringify(
    { app: "Flow Macro Automation", version: 1, macros: Object.values(macros) },
    null, 2
  );
  const url = URL.createObjectURL(new Blob([contentValue], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "flow-macro-automation-macro.json";
  a.click();
  URL.revokeObjectURL(url);
  log(`Export done: ${Object.keys(macros).length} macro(s) saved to file.`);
};
document.getElementById("importMacro").onclick = () =>
  document.getElementById("importFile").click();
document.getElementById("importFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const listValue = Array.isArray(data) ? data : data.macros;
    if (!Array.isArray(listValue)) throw new Error("the file is not a Flow Macro Automation macro file");
    await save(); 
    let enterValue = 0;
    let firstId = null;
    for (const macro of listValue) {
      if (!macro || !Array.isArray(macro.steps)) continue;
      const id = "m" + Date.now() + "-" + enterValue;
      macros[id] = { name: macro.name || "Imported macro", steps: macro.steps, site: macro.site || "" };
      if (!firstId) firstId = id;
      enterValue++;
    }
    if (enterValue === 0) throw new Error("no readable macro found in that file");
    
    currentMacroId = firstId;
    steps = macros[currentMacroId].steps || [];
    renderMacros();
    render();
    await save();
    log(`Import done: ${enterValue} macro(s) added, now showing "${macros[currentMacroId].name}". Existing macros were not overwritten.`);
  } catch (error) {
    log(`Import failed: ${error.message}`);
  }
});
document.getElementById("macroName").addEventListener("input", (e) => {
  if (macros[currentMacroId]) {
    macros[currentMacroId].name = e.target.value;
    save();
    const opt = document.querySelector(`#macroSelect option[value="${currentMacroId}"]`);
    if (opt) opt.textContent = e.target.value || "Untitled";
    document.getElementById("macroHeadName").textContent = e.target.value;
  }
});

function field(label, value, placeholder, onInput, type = "text") {
  const wrap = document.createElement("div");
  const lab = document.createElement("label");
  lab.textContent = label;
  const input = document.createElement("input");
  input.type = type;
  input.value = value || "";
  input.placeholder = placeholder;
  input.addEventListener("input", () => {
    onInput(input.value);
    save();
  });
  wrap.append(lab, input);
  return wrap;
}

function render() {
  document.getElementById("stepCount").textContent = `Steps (${steps.length})`;
  document.getElementById("foldAll").textContent =
    steps.length && steps.every((st) => st._collapsed) ? "Expand all" : "Collapse all";
  stepsEl.innerHTML = "";
  if (steps.length === 0) {
    stepsEl.innerHTML =
      '<div class="empty">No steps yet.<br>Add a step using the buttons below.</div>';
    return;
  }

  steps.forEach((step, index) => {
    const card = document.createElement("section");
    card.className = `step step-${step.type}` + (step._collapsed ? " collapsed" : ""); if (step.enabled === false) card.classList.add("disabled-step");
    card.dataset.index = index;

    const head = document.createElement("div");
    head.className = "step-head";
    const fold = document.createElement("button");
    fold.textContent = step._collapsed ? "▸" : "▾";
    fold.title = "Collapse / expand this step";
    const foldValue = () => { step._collapsed = !step._collapsed; save(); render(); };
    fold.onclick = foldValue;
    head.onclick = (e) => { if (!e.target.closest("button,input,select,textarea,.drag-grip")) foldValue(); };
    head.style.cursor = "pointer";
    const title = document.createElement("span");
    title.className = "step-title";
    const displayName = step.customName || TITLES[step.type];
    title.innerHTML = `${index + 1}. ${icon(STEP_ICONS[step.type])} `;
    const elementName = document.createElement("span");
    elementName.textContent = displayName;
    title.append(elementName);
    const rename = document.createElement("button");
    rename.className = "rename-btn";
    rename.innerHTML = icon("pencil");
    rename.title = "Rename this step";
    rename.onclick = () => {
      const input = document.createElement("input");
      input.className = "rename-input";
      input.value = step.customName || "";
      input.placeholder = TITLES[step.type];
      elementName.replaceWith(input);
      rename.style.display = "none";
      input.focus();
      input.select();
      let doneEditing = false;
      const saveValue = () => {
        if (doneEditing) return;
        doneEditing = true;
        step.customName = input.value.trim();
        save();
        render();
      };
      input.addEventListener("blur", saveValue);
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") input.blur();
        if (e.key === "Escape") { doneEditing = true; render(); }
      });
    };
    title.append(rename);
    const failBadge = document.createElement("span");
    failBadge.className = "fail-badge";
    failBadge.textContent = "Failed";
    failBadge.hidden = true;
    title.append(failBadge);

    const actions = document.createElement("span");
    actions.className = "step-actions";
    const testValue = document.createElement("button");
    testValue.textContent = "Test";
    testValue.className = "test-btn";
    testValue.title = "Run only this step to test it";
    testValue.onclick = async () => {
      if (running) { log("Already running, wait for it to finish."); return; }
      running = true;
      stopRequested = false;
      runBtn.disabled = true;
      stopBtn.disabled = false;
      card.classList.remove("done", "error");
      card.querySelector(".fail-badge").hidden = true;
      card.classList.add("running");
      log(`Test step ${index + 1}: ${TITLES[step.type]}...`);
      try {
        if (step.type !== "open") { currentTabId = null; tabStack = []; sideTabs = []; } 
        const testResult = await runStep(step);
        if (testResult === "skipped") {
          card.classList.replace("running", "error");
          card.querySelector(".fail-badge").hidden = false;
          log(`Test step ${index + 1} failed: the step was skipped, see the log above.`);
        } else {
          card.classList.replace("running", "done");
          log(`Test step ${index + 1} succeeded, working normally.`);
        }
      } catch (error) {
        card.classList.replace("running", "error");
        card.querySelector(".fail-badge").hidden = false;
        card.scrollIntoView({ block: "nearest", behavior: "smooth" });
        log(`Test step ${index + 1} failed: ${errorMessage(error)}`);
      } finally {
        running = false;
        runBtn.disabled = false;
        stopBtn.disabled = true;
      }
    };
    const toggle = document.createElement("button");
    toggle.className = "toggle-btn" + (step.enabled === false ? " off" : " on");
    toggle.textContent = step.enabled === false ? "Off" : "On";
    toggle.title = step.enabled === false ? "Step is off, click to enable" : "Step is on, click to disable";
    toggle.onclick = () => { step.enabled = step.enabled === false ? true : false; save(); render(); log(`Step ${index + 1} ${step.enabled ? "enabled" : "disabled, it will be skipped"}.`); };
    const copy = document.createElement("button");
    copy.textContent = "⧉";
    copy.title = "Copy this step below";
    copy.onclick = () => {
      steps.splice(index + 1, 0, JSON.parse(JSON.stringify(step)));
      save();
      render();
      log(`Step ${index + 1} copied below.`);
    };
    const del = document.createElement("button");
    del.textContent = "✕";
    del.title = "Delete step";
    del.onclick = () => {
      steps.splice(index, 1);
      save();
      render();
    };
    actions.append(testValue, toggle, copy, del);
    const grip = document.createElement("span");
    grip.className = "drag-grip";
    grip.textContent = "☰";
    grip.title = "Hold and drag to reorder steps";
    grip.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const rect = card.getBoundingClientRect();
      const listRect = stepsEl.getBoundingClientRect();
      const startY = e.clientY;
      const startTop = rect.top - listRect.top + stepsEl.scrollTop;
      
      const spaceValue = document.createElement("div");
      spaceValue.className = "drag-space";
      spaceValue.style.height = rect.height + "px";
      card.after(spaceValue);
      card.classList.add("dragging");
      card.style.width = rect.width + "px";
      card.style.left = (rect.left - listRect.left) + "px";
      card.style.top = startTop + "px";
      stepsEl.classList.add("dragging-now");

      const moveSpace = (target) => {
        if (spaceValue === target || spaceValue.nextSibling === target) return;
        if (target) stepsEl.insertBefore(spaceValue, target);
        else stepsEl.append(spaceValue);
      };

      const onMove = (ev) => {
        card.style.top = (startTop + ev.clientY - startY) + "px";
        
        const containerValue = document.querySelector(".right-col") || stepsEl;
        const lr = containerValue.getBoundingClientRect();
        if (ev.clientY < lr.top + 36) containerValue.scrollTop -= 8;
        else if (ev.clientY > lr.bottom - 36) containerValue.scrollTop += 8;
        let target = null;
        for (const c of stepsEl.querySelectorAll(".step:not(.dragging)")) {
          const r = c.getBoundingClientRect();
          if (ev.clientY < r.top + r.height / 2) { target = c; break; }
        }
        moveSpace(target);
      };

      const onUp = () => {
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onUp);
        
        const spaceRect = spaceValue.getBoundingClientRect();
        const lr = stepsEl.getBoundingClientRect();
        card.style.transition = "top 0.18s ease, left 0.18s ease";
        card.style.top = (spaceRect.top - lr.top + stepsEl.scrollTop) + "px";
        card.style.left = (spaceRect.left - lr.left) + "px";
        setTimeout(() => {
          const urutanBaru = [...stepsEl.children]
            .filter((el) => el !== card)
            .map((el) => el === spaceValue ? index : Number(el.dataset.index));
          steps = urutanBaru.map((i) => steps[i]);
          const goalValue = urutanBaru.indexOf(index);
          save();
          render();
          if (goalValue !== index) log(`Step ${index + 1} moved to position ${goalValue + 1}.`);
        }, 190);
      };
      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
    });
    head.append(fold, title, actions, grip);
    card.append(head);

    if (step.type === "open") {
      const lab = document.createElement("label");
      lab.textContent = "Open where";
      const cellValue = document.createElement("select");
      for (const [value, label] of [
        ["new", "New tab"],
        ["existing", "Use existing tab"],
      ]) {
        const opt = document.createElement("option");
        opt.value = value;
        opt.textContent = label;
        cellValue.append(opt);
      }
      cellValue.value = step.openMode || "new";
      cellValue.onchange = () => { step.openMode = cellValue.value; save(); };
      card.append(
        field("Website address", step.url, "https://example.com", (v) => (step.url = v)),
        lab, cellValue
      );
    } else if (step.type === "wait") {
      const lab = document.createElement("label");
      lab.textContent = "Wait for";
      const cellValue = document.createElement("select");
      for (const [value, label] of [
        ["seconds", "A number of seconds"],
        ["page", "Page finished loading"],
        ["target", "Target appears on page"],
      ]) {
        const opt = document.createElement("option");
        opt.value = value;
        opt.textContent = label;
        cellValue.append(opt);
      }
      cellValue.value = step.waitMode || "seconds";
      cellValue.onchange = () => { step.waitMode = cellValue.value; save(); render(); };
      card.append(lab, cellValue);
      if ((step.waitMode || "seconds") === "seconds") {
        card.append(field("Wait how many seconds", step.seconds, "2", (v) => (step.seconds = v), "number"));
      } else if (step.waitMode === "target") {
        card.append(
          field("Element selector (can be empty)", step.selector, "#login-button", (v) => (step.selector = v)),
          field("Or its marker text", step.text, "Login", (v) => (step.text = v)),
          field("Wait limit (seconds)", step.seconds || "30", "30", (v) => (step.seconds = v), "number")
        );
      }
    } else if (step.type === "click") {
      card.append(
        field("Element selector (can be empty)", step.selector, "#login-button", (v) => (step.selector = v)),
        field("Or the button text", step.text, "Login", (v) => (step.text = v))
      );
    } else if (step.type === "type") {
      card.append(
        field("Text box selector", step.selector, "input[name='q']", (v) => (step.selector = v)),
        field("Text to type", step.text, "hello world", (v) => (step.text = v))
      );
    } else if (step.type === "extract") {
      card.append(
        field("Element selector (can be empty)", step.selector, ".price", (v) => (step.selector = v)),
        field("Or its marker text", step.text, "Rp", (v) => (step.text = v)),
        field("Word inside it (optional)", step.contains || "", "views", (v) => (step.contains = v)),
        field("Save as", step.varName || "text", "priceValue", (v) => (step.varName = v.trim() || "text"))
      );
      if (step.lastValue) {
        const resultValue = document.createElement("div");
        resultValue.className = "extract-result";
        resultValue.textContent = `{${step.varName || "text"}} = ${step.lastValue}`;
        card.append(resultValue);
      }
    } else if (step.type === "sheets") {
      const lab = document.createElement("label");
      lab.textContent = "Action";
      const cellValue = document.createElement("select");
      for (const [value, label] of [
        ["get", "Get data from spreadsheet"],
        ["save", "Save result as a new row"],
        ["update", "Update a specific cell"],
      ]) {
        const opt = document.createElement("option");
        opt.value = value;
        opt.textContent = label;
        cellValue.append(opt);
      }
      cellValue.value = step.sheetsMode || "get";
      cellValue.onchange = () => { step.sheetsMode = cellValue.value; save(); render(); };
      card.append(lab, cellValue);
      if ((step.sheetsMode || "get") === "get") {
        card.append(
          field("Cell or range", step.range || "Sheet1!A1", "Sheet1!A1", (v) => (step.range = v)),
          field("Save as", step.varName || "data", "data", (v) => (step.varName = v.trim() || "data"))
        );
        if (step.lastValue) {
          const resultValue = document.createElement("div");
          resultValue.className = "extract-result";
          resultValue.textContent = `{${step.varName || "data"}} = ${step.lastValue}`;
          card.append(resultValue);
        }
      } else if (step.sheetsMode === "update") {
        card.append(
          field("Cell to update", step.range || "Sheet1!A1", "Sheet1!A1", (v) => (step.range = v)),
          field("New value, comma-separated", step.values || "", "{title}", (v) => (step.values = v))
        );
      } else {
        card.append(
          field("Row values, comma-separated", step.values || "", "{title}, {price}", (v) => (step.values = v)),
          field("Destination tab", step.sheetName || "Sheet1", "Sheet1", (v) => (step.sheetName = v))
        );
      }
  } else if (step.type === "scroll") {
      const lab = document.createElement("label");
      lab.textContent = "Scroll where";
      const cellValue = document.createElement("select");
      for (const [value, label] of [
        ["down", "Down one screen"],
        ["up", "Up one screen"],
        ["bottom", "To the very bottom"],
        ["top", "To the very top"],
        ["target", "To the selected target"],
      ]) {
        const opt = document.createElement("option");
        opt.value = value;
        opt.textContent = label;
        cellValue.append(opt);
      }
      cellValue.value = step.scrollMode || "down";
      cellValue.onchange = () => { step.scrollMode = cellValue.value; save(); render(); };
      card.append(lab, cellValue);
      if ((step.scrollMode || "down") === "target") {
        card.append(
          field("Target selector (can be empty)", step.selector, "#product", (v) => (step.selector = v)),
          field("Or the target text", step.text, "Buy now", (v) => (step.text = v))
        );
      }
    }

    if (step.type === "key") {
      const combo = document.createElement("div");
      combo.className = "target-label";
      const mods = step.mods || {};
      combo.textContent = "Current key: " +
        [mods.ctrl && "Ctrl", mods.alt && "Alt", mods.shift && "Shift", mods.meta && "Meta",
         (step.key || "Enter") === " " ? "Space" : step.key || "Enter"].filter(Boolean).join(" + ");
      const rec = document.createElement("button");
      rec.className = "pick-btn";
      rec.innerHTML = icon("record") + " Record key from keyboard";
      rec.onclick = () => {
        rec.textContent = "Press the key now...";
        let pendingModifier = null;
        const finish = () => {
          document.removeEventListener("keydown", onKey, true);
          document.removeEventListener("keyup", onUp, true);
        };
        const onUp = (e) => {
          if (pendingModifier && e.key === pendingModifier) {
            finish();
            step.key = pendingModifier;
            step.mods = null;
            save(); render();
            log(`Key recorded: ${pendingModifier}`);
          }
        };
        const onKey = (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (["Control", "Alt", "Shift", "Meta"].includes(e.key)) { pendingModifier = e.key; return; }
          finish();
          step.key = e.key;
          step.mods = { ctrl: e.ctrlKey, alt: e.altKey, shift: e.shiftKey, meta: e.metaKey };
          save();
          render();
          log(`Key recorded: ${[step.mods.ctrl && "Ctrl", step.mods.alt && "Alt", step.mods.shift && "Shift", step.mods.meta && "Meta", e.key].filter(Boolean).join(" + ")}`);
        };
        document.addEventListener("keydown", onKey, true);
        document.addEventListener("keyup", onUp, true);
      };
      card.append(combo, rec);
      const manualLab = document.createElement("label");
      manualLab.textContent = "Or build manually (for Ctrl+W, Ctrl+T which Chrome intercepts)";
      const row = document.createElement("div");
      row.className = "combo-row";
      const checks = {};
      for (const [name, label] of [["ctrl", "Ctrl"], ["alt", "Alt"], ["shift", "Shift"]]) {
        const wrap = document.createElement("label");
        wrap.className = "combo-check";
        const box = document.createElement("input");
        box.type = "checkbox";
        box.checked = !!(step.mods && step.mods[name]);
        checks[name] = box;
        wrap.append(box, document.createTextNode(label));
        row.append(wrap);
      }
      const keyInput = document.createElement("input");
      keyInput.className = "combo-key";
      keyInput.placeholder = "W";
      keyInput.maxLength = 12;
      keyInput.value = step.key && step.key.length <= 12 ? step.key : "";
      const apply = document.createElement("button");
      apply.textContent = "Use";
      apply.onclick = () => {
        const k = keyInput.value.trim();
        if (!k) { log("Enter the key first, e.g. W or F5."); return; }
        step.key = k.length === 1 ? k.toLowerCase() : k;
        step.mods = { ctrl: checks.ctrl.checked, alt: checks.alt.checked, shift: checks.shift.checked, meta: false };
        save(); render();
        log(`Key built: ${[step.mods.ctrl && "Ctrl", step.mods.alt && "Alt", step.mods.shift && "Shift", step.key].filter(Boolean).join(" + ")}`);
      };
      row.append(keyInput, apply);
      card.append(manualLab, row);
    }

    if (step.type === "click" || step.type === "type" || step.type === "extract" || step.type === "form" || (step.type === "scroll" && (step.scrollMode || "down") === "target") || (step.type === "wait" && step.waitMode === "target")) {
      const pick = document.createElement("button");
      pick.className = "pick-btn";
      pick.innerHTML = icon("crosshair") + " Pick target on website";
      pick.onclick = () => pickTarget(step);
      card.append(pick);
      if (step.type === "click" && step.image) {
        const img = document.createElement("img");
        img.className = "target-img";
        img.src = step.image;
        img.alt = "Target image";
        card.append(img);
      }
      if (step.host) {
        const label = document.createElement("div");
        label.className = "target-label";
        const clue = step.clues || {};
        label.textContent = `${step.host}${clue.text || clue.placeholder || clue.aria ? " — " + (clue.text || clue.placeholder || clue.aria) : ""}`;
        card.append(label);
      }
    }

    if (step.type === "form") {
      card.append(
        field("Element selector (can be empty)", step.selector, "select[name='city']", (v) => (step.selector = v)),
        field("Or its marker text", step.text, "City", (v) => (step.text = v)),
        field("Value to select", step.formValue || "", "Jakarta", (v) => (step.formValue = v))
      );
    } else if (step.type === "loop") {
      card.append(
        field("Go back to step number", step.loopTo || "1", "1", (v) => (step.loopTo = v), "number"),
        field("Repeat how many times", step.loopCount || "3", "3", (v) => (step.loopCount = v), "number")
      );
    } else if (step.type === "script") {
      const lab = document.createElement("label"); lab.textContent = "JavaScript (use return for the result)";
      const area = document.createElement("textarea"); area.className = "script-area";
      area.value = step.code || "return document.title;"; area.placeholder = "return document.title;";
      area.oninput = () => { step.code = area.value; save(); };
      card.append(lab, area, field("Save result as", step.varName || "resultValue", "resultValue", (v) => (step.varName = v.trim() || "resultValue")));
    } else if (step.type === "condition") {
      card.append(
        field("Selector to check (can be empty)", step.selector, "#button", (v) => (step.selector = v)),
        field("Or a variable, e.g. {title}", step.condVar || "", "{title}", (v) => (step.condVar = v)),
        field("Must contain the word", step.condText || "", "views", (v) => (step.condText = v)),
        field("If it matches, jump to step number (empty = continue)", step.condJump || "", "5", (v) => (step.condJump = v), "number"),
        field("If it doesn't match, jump to step number (empty = continue)", step.condJumpNo || "", "8", (v) => (step.condJumpNo = v), "number")
      );
    } else if (step.type === "plugin") {
      const lab = document.createElement("label"); lab.textContent = "Macro to run";
      const cellValue = document.createElement("select");
      for (const [id, m] of Object.entries(macros)) {
        if (id === currentMacroId) continue;
        const opt = document.createElement("option"); opt.value = id; opt.textContent = m.name; cellValue.append(opt);
      }
      cellValue.value = step.pluginMacroId || cellValue.value; step.pluginMacroId = cellValue.value;
      cellValue.onchange = () => { step.pluginMacroId = cellValue.value; save(); };
      card.append(lab, cellValue);
    }
    if (step.type === "click") {
      card.append(
        field("Or click this color (hex, empty = off)", step.color || "", "#ff0000", (v) => (step.color = v.trim())),
        field("Paste element HTML (optional)", step.pasteElement || "", "<button id=...>", (v) => (step.pasteElement = v))
      );
    }
    if (step.type === "extract") {
      card.append(field("Paste element HTML (optional)", step.pasteElement || "", "<span ...>24K views</span>", (v) => (step.pasteElement = v)));
    }
    card.append(field("Retry on failure (times)", step.retry || "0", "0", (v) => (step.retry = v), "number"));
    stepsEl.append(card);
  });
}

document.getElementById("foldAll").onclick = () => {
  const foldValue = !steps.every((st) => st._collapsed);
  for (const st of steps) st._collapsed = foldValue;
  save();
  render();
};

function move(index, direction) {
  const target = index + direction;
  if (target < 0 || target >= steps.length) return;
  [steps[index], steps[target]] = [steps[target], steps[index]];
  save();
  render();
}

function addStep(type) {
  const blank = { type, url: "", seconds: "2", selector: "", text: "", key: "Enter", scrollMode: "down" };
  steps.push(blank);
  save();
  render();
}


for (const suffix of ["", "2"]) {
  const btn = document.getElementById("addStepBtn" + suffix);
  const cellValue = document.getElementById("addStepSelect" + suffix);
  if (btn && cellValue) btn.onclick = () => addStep(cellValue.value);
}
speedEl.addEventListener("input", () => {
  speedLabel.textContent = SPEED_NAMES[speedEl.value];
  save();
});
stopBtn.onclick = () => {
  stopRequested = true;
  log("Stop pressed, waiting for the current step to finish...");
};




async function pageClick(clues, delayMs) {


function findByClues(clues) {
  const visible = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && style.visibility !== "hidden" && style.display !== "none";
  };
  const q = (cellValue) => {
    try { return [...document.querySelectorAll(cellValue)].find(visible) || null; }
    catch { return null; }
  };
  const esc = (v) => String(v).replace(/["\\]/g, "\\$&");
  if (clues.id) { const el = q("#" + CSS.escape(clues.id)); if (el) return el; }
  if (clues.name) { const el = q("[name=\"" + esc(clues.name) + "\"]"); if (el) return el; }
  if (clues.aria) { const el = q("[aria-label=\"" + esc(clues.aria) + "\"]"); if (el) return el; }
  if (clues.placeholder) { const el = q("[placeholder=\"" + esc(clues.placeholder) + "\"]"); if (el) return el; }
  if (clues.title) { const el = q("[title=\"" + esc(clues.title) + "\"]"); if (el) return el; }
  if (clues.text) {
    const wanted = clues.text.trim().toLowerCase();
    const pool = document.querySelectorAll(
      "button, a, input, textarea, select, [role='button'], [role='link']"
    );
    const el = [...pool].find((c) =>
      visible(c) &&
      (c.innerText || c.value || c.placeholder || "").trim().toLowerCase() === wanted
    ) || [...pool].find((c) =>
      visible(c) &&
      (c.innerText || c.value || c.placeholder || "").trim().toLowerCase().includes(wanted)
    );
    if (el) return el;
  }
  if (clues.selector) { const el = q(clues.selector); if (el) return el; }
  return null;
}

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const el = findByClues(clues);
  if (!el) return { ok: false, error: "Click target not found from any clue, stopping. No blind clicking." };
  el.scrollIntoView({ block: "center" });
  const rect = el.getBoundingClientRect();
  
  const x = rect.left + rect.width * (0.35 + Math.random() * 0.3);
  const y = rect.top + rect.height * (0.35 + Math.random() * 0.3);
  for (const type of ["mousedown", "mouseup", "click"]) {
    el.dispatchEvent(
      new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y })
    );
  }
  return { ok: true };
}

async function pageType(clues, text, startValue, hingga) {


function findByClues(clues) {
  const visible = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && style.visibility !== "hidden" && style.display !== "none";
  };
  const q = (cellValue) => {
    try { return [...document.querySelectorAll(cellValue)].find(visible) || null; }
    catch { return null; }
  };
  const esc = (v) => String(v).replace(/["\\]/g, "\\$&");
  if (clues.id) { const el = q("#" + CSS.escape(clues.id)); if (el) return el; }
  if (clues.name) { const el = q("[name=\"" + esc(clues.name) + "\"]"); if (el) return el; }
  if (clues.aria) { const el = q("[aria-label=\"" + esc(clues.aria) + "\"]"); if (el) return el; }
  if (clues.placeholder) { const el = q("[placeholder=\"" + esc(clues.placeholder) + "\"]"); if (el) return el; }
  if (clues.title) { const el = q("[title=\"" + esc(clues.title) + "\"]"); if (el) return el; }
  if (clues.text) {
    const wanted = clues.text.trim().toLowerCase();
    const pool = document.querySelectorAll(
      "button, a, input, textarea, select, [role='button'], [role='link']"
    );
    const el = [...pool].find((c) =>
      visible(c) &&
      (c.innerText || c.value || c.placeholder || "").trim().toLowerCase() === wanted
    ) || [...pool].find((c) =>
      visible(c) &&
      (c.innerText || c.value || c.placeholder || "").trim().toLowerCase().includes(wanted)
    );
    if (el) return el;
  }
  if (clues.selector) { const el = q(clues.selector); if (el) return el; }
  return null;
}

  const el = findByClues(clues) || document.activeElement;
  if (!el || el === document.body) return { ok: false, error: "Text box not found from any clue, stopping." };
  el.scrollIntoView({ block: "center" });
  el.focus();
  if (hingga === 0) return { ok: true, startValue: "value" in el ? el.value : "" };
  const contentValue = startValue + text.slice(0, hingga);
  if ("value" in el) {
    el.value = contentValue;
  } else {
    document.execCommand("selectAll");
    document.execCommand("insertText", false, contentValue);
  }
  el.dispatchEvent(new InputEvent("input", { bubbles: true, data: text[hingga - 1] || "" }));
  if (hingga >= text.length) el.dispatchEvent(new Event("change", { bubbles: true }));
  return { ok: true };
}





async function pageScroll(mode, clues) {
  function findByClues(clues) {
    const visible = (el) => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && style.visibility !== "hidden" && style.display !== "none";
    };
    const q = (cellValue) => {
      try { const el = document.querySelector(cellValue); return visible(el) ? el : null; }
      catch { return null; }
    };
    const esc = (v) => String(v).replace(/["\\]/g, "\\$&");
    if (clues.id) { const el = q("#" + CSS.escape(clues.id)); if (el) return el; }
    if (clues.name) { const el = q("[name=\"" + esc(clues.name) + "\"]"); if (el) return el; }
    if (clues.aria) { const el = q("[aria-label=\"" + esc(clues.aria) + "\"]"); if (el) return el; }
    if (clues.placeholder) { const el = q("[placeholder=\"" + esc(clues.placeholder) + "\"]"); if (el) return el; }
    if (clues.title) { const el = q("[title=\"" + esc(clues.title) + "\"]"); if (el) return el; }
    if (clues.text) {
      const wanted = clues.text.trim().toLowerCase();
      const pool = document.querySelectorAll(
        "button, a, input, textarea, select, [role='button'], [role='link']"
      );
      const el = [...pool].find((c) =>
        visible(c) &&
        (c.innerText || c.value || c.placeholder || "").trim().toLowerCase() === wanted
      ) || [...pool].find((c) =>
        visible(c) &&
        (c.innerText || c.value || c.placeholder || "").trim().toLowerCase().includes(wanted)
      );
      if (el) return el;
    }
    if (clues.selector) { const el = q(clues.selector); if (el) return el; }
    return null;
  }

  if (mode === "to") { window.scrollTo(0, clues); return { ok: true }; }
  const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  let goalValue;
  if (mode === "down") goalValue = Math.min(maxY, window.scrollY + window.innerHeight * 0.9);
  else if (mode === "up") goalValue = Math.max(0, window.scrollY - window.innerHeight * 0.9);
  else if (mode === "bottom") goalValue = maxY;
  else if (mode === "top") goalValue = 0;
  else {
    const el = findByClues(clues);
    if (!el) return { ok: false, error: "Scroll target not found from any clue, stopping." };
    const r = el.getBoundingClientRect();
    goalValue = Math.max(0, Math.min(maxY, window.scrollY + r.top - window.innerHeight / 2 + r.height / 2));
  }
  return { ok: true, startValue: window.scrollY, goalValue };
}


async function pageKey(key, mods) {
  const el = document.activeElement || document.body;
  const codes = { Enter: 13, Tab: 9, Escape: 27, Backspace: 8, Delete: 46, " ": 32,
    ArrowDown: 40, ArrowUp: 38, ArrowLeft: 37, ArrowRight: 39 };
  for (const type of ["keydown", "keypress", "keyup"]) {
    el.dispatchEvent(new KeyboardEvent(type, {
      key, code: key === " " ? "Space" : key,
      keyCode: codes[key] || 0, which: codes[key] || 0,
      bubbles: true, cancelable: true,
      ctrlKey: !!(mods && mods.ctrl), altKey: !!(mods && mods.alt),
      shiftKey: !!(mods && mods.shift), metaKey: !!(mods && mods.meta),
    }));
  }
  if (mods && mods.ctrl && !mods.alt) {
    const k = key.toLowerCase();
    if (k === "a") document.execCommand("selectAll");
    if (k === "c") document.execCommand("copy");
    if (k === "x") document.execCommand("cut");
    if (k === "v") document.execCommand("paste");
  }
  
  if (key === "Enter" && el.form) {
    const form = el.form;
    setTimeout(() => { try { form.requestSubmit(); } catch { form.submit(); } }, 30);
  }
  return { ok: true };
}



async function pageForm(clues, pilihan) {
  const el = (() => { try { return document.querySelector(clues.selector); } catch { return null; } })()
    || [...document.querySelectorAll("select,input")].find((c) =>
        (c.name || c.id || c.getAttribute("aria-label") || "").toLowerCase().includes((clues.text || "").toLowerCase()) && clues.text);
  if (!el) return { ok: false, error: "Form element not found. Pick the target again." };
  const mau = String(pilihan || "").trim().toLowerCase();
  if (el.tagName === "SELECT") {
    const opt = [...el.options].find((o) => o.text.trim().toLowerCase() === mau || o.value.toLowerCase() === mau)
      || [...el.options].find((o) => o.text.trim().toLowerCase().includes(mau));
    if (!opt) return { ok: false, error: `Option "${pilihan}" is not in that dropdown.` };
    el.value = opt.value;
  } else if (el.type === "checkbox" || el.type === "radio") {
    el.checked = !["tidak","off","0",""].includes(mau);
  } else { el.value = pilihan; }
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
  return { ok: true };
}
async function pageExtract(clues) {


function findByClues(clues) {
  const visible = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && style.visibility !== "hidden" && style.display !== "none";
  };
  const q = (cellValue) => {
    try { return [...document.querySelectorAll(cellValue)].find(visible) || null; }
    catch { return null; }
  };
  const esc = (v) => String(v).replace(/["\\]/g, "\\$&");
  if (clues.id) { const el = q("#" + CSS.escape(clues.id)); if (el) return el; }
  if (clues.name) { const el = q("[name=\"" + esc(clues.name) + "\"]"); if (el) return el; }
  if (clues.aria) { const el = q("[aria-label=\"" + esc(clues.aria) + "\"]"); if (el) return el; }
  if (clues.placeholder) { const el = q("[placeholder=\"" + esc(clues.placeholder) + "\"]"); if (el) return el; }
  if (clues.title) { const el = q("[title=\"" + esc(clues.title) + "\"]"); if (el) return el; }
  if (clues.text) {
    const wanted = clues.text.trim().toLowerCase();
    const pool = document.querySelectorAll(
      "button, a, input, textarea, select, [role='button'], [role='link']"
    );
    const el = [...pool].find((c) =>
      visible(c) &&
      (c.innerText || c.value || c.placeholder || "").trim().toLowerCase() === wanted
    ) || [...pool].find((c) =>
      visible(c) &&
      (c.innerText || c.value || c.placeholder || "").trim().toLowerCase().includes(wanted)
    );
    if (el) return el;
  }
  if (clues.selector) { const el = q(clues.selector); if (el) return el; }
  return null;
}

  let el = findByClues(clues);
  if (!el) return { ok: false, error: "Get-text target not found from any clue, stopping." };
  if (clues.contains) {
    
    
    const wordValue = clues.contains.toLowerCase();
    const calon = [...el.querySelectorAll("*")]
      .map((c) => ({ c, t: (c.innerText || c.textContent || "").trim().replace(/\s+/g, " ") }))
      .filter(({ c, t }) => t.toLowerCase().includes(wordValue) && t.length <= 120 && c.getBoundingClientRect().width > 0)
      .sort((a, b) => a.t.length - b.t.length);
    if (!calon.length)
      return { ok: false, error: `Inside that area there is no text containing "${clues.contains}".` };
    el = calon[0].c;
    var containsValue = calon[0].t;
    const viewsPattern = containsValue.match(/[\d.,]+\s*[KMB]?\s*views/i);
    if (viewsPattern) containsValue = viewsPattern[0].replace(/\s+/g, " ");
  }
  const valueData = (typeof containsValue !== "undefined" && containsValue
    ? containsValue
    : ("value" in el && el.value ? el.value : el.innerText || el.textContent || ""))
    .trim().replace(/\s+/g, " ");
  if (!valueData) return { ok: false, error: "Target found, but its text is empty." };
  const linkValue = (el.closest ? el.closest("a[href]") : null)
    || (el.querySelector ? el.querySelector("a[href]") : null);
  return { ok: true, valueData, link: linkValue ? linkValue.href : "" };
}



async function pageCheckTarget(clues) {


function findByClues(clues) {
  const visible = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && style.visibility !== "hidden" && style.display !== "none";
  };
  const q = (cellValue) => {
    try { return [...document.querySelectorAll(cellValue)].find(visible) || null; }
    catch { return null; }
  };
  const esc = (v) => String(v).replace(/["\\]/g, "\\$&");
  if (clues.id) { const el = q("#" + CSS.escape(clues.id)); if (el) return el; }
  if (clues.name) { const el = q("[name=\"" + esc(clues.name) + "\"]"); if (el) return el; }
  if (clues.aria) { const el = q("[aria-label=\"" + esc(clues.aria) + "\"]"); if (el) return el; }
  if (clues.placeholder) { const el = q("[placeholder=\"" + esc(clues.placeholder) + "\"]"); if (el) return el; }
  if (clues.title) { const el = q("[title=\"" + esc(clues.title) + "\"]"); if (el) return el; }
  if (clues.text) {
    const wanted = clues.text.trim().toLowerCase();
    const pool = document.querySelectorAll(
      "button, a, input, textarea, select, [role='button'], [role='link']"
    );
    const el = [...pool].find((c) =>
      visible(c) &&
      (c.innerText || c.value || c.placeholder || "").trim().toLowerCase() === wanted
    ) || [...pool].find((c) =>
      visible(c) &&
      (c.innerText || c.value || c.placeholder || "").trim().toLowerCase().includes(wanted)
    );
    if (el) return el;
  }
  if (clues.selector) { const el = q(clues.selector); if (el) return el; }
  return null;
}

  return { ok: !!findByClues(clues) };
}


function pagePickTarget() {
  return new Promise((resolve) => {
    const banner = document.createElement("div");
    banner.textContent = "Click the part you want to pick. Press Esc to cancel.";
    banner.style.cssText =
      "position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483647;" +
      "background:#111;color:#fff;padding:10px 16px;border-radius:999px;" +
      "font:600 14px system-ui,sans-serif;box-shadow:0 4px 20px rgba(0,0,0,.35)";
    document.body.append(banner);
    let hovered = null;
    const outlined = new Map();

    function selectorOf(el) {
      const tag = el.tagName.toLowerCase();
      
      const name = el.getAttribute("name");
      if (name) return tag + "[name='" + CSS.escape(name) + "']";
      const testid = el.getAttribute("data-testid") || el.getAttribute("data-test");
      if (testid) return tag + "[data-testid='" + CSS.escape(testid) + "']";
      const aria = el.getAttribute("aria-label");
      if (aria) return tag + "[aria-label='" + CSS.escape(aria) + "']";
      if (el.placeholder) return tag + "[placeholder='" + CSS.escape(el.placeholder) + "']";
      if (el.id) return "#" + CSS.escape(el.id);
      const parts = [];
      let node = el;
      while (node && node !== document.body && parts.length < 5) {
        let part = node.tagName.toLowerCase();
        const parent = node.parentElement;
        if (parent) {
          const same = [...parent.children].filter((c) => c.tagName === node.tagName);
          if (same.length > 1) part += ":nth-of-type(" + (same.indexOf(node) + 1) + ")";
        }
        parts.unshift(part);
        node = parent;
      }
      return parts.join(" > ");
    }

    function cleanup() {
      banner.remove();
      for (const [el, old] of outlined) el.style.outline = old;
      outlined.clear();
      document.removeEventListener("mousemove", onMove, true);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("keydown", onKey, true);
    }
    function onMove(e) {
      if (hovered && hovered !== e.target && outlined.has(hovered)) {
        hovered.style.outline = outlined.get(hovered);
        outlined.delete(hovered);
      }
      hovered = e.target;
      if (!outlined.has(hovered)) outlined.set(hovered, hovered.style.outline);
      hovered.style.outline = "3px solid #22c55e";
      hovered.style.outlineOffset = "2px";
    }
    function onClick(e) {
      e.preventDefault();
      e.stopPropagation();
      const el = e.target;
      const result = {
        selector: selectorOf(el),
        id: el.id || "",
        name: el.getAttribute("name") || "",
        aria: el.getAttribute("aria-label") || "",
        placeholder: el.placeholder || "",
        title: el.title || "",
        text: (el.innerText || el.value || "").trim().slice(0, 80),
        tag: el.tagName.toLowerCase(),
        host: location.hostname,
        rect: (() => { const r = el.getBoundingClientRect();
          return { x: r.left, y: r.top, w: r.width, h: r.height }; })(),
        dpr: window.devicePixelRatio || 1,
      };
      cleanup();
      resolve(result);
    }
    function onKey(e) {
      if (e.key === "Escape") {
        cleanup();
        resolve(null);
      }
    }
    document.addEventListener("mousemove", onMove, true);
    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKey, true);
  });
}

async function pickTarget(step) {
  try {
    
    const botTab = await chrome.tabs.getCurrent();
    const allTabs = await chrome.tabs.query({ currentWindow: true });
    const tab = allTabs
      .filter((t) => /^(https?|file):/i.test(t.url || ""))
      .sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0))[0];
    if (!tab) throw new Error("No website tab open. Open the website in another tab first, then click Pick target again.");
    await chrome.tabs.update(tab.id, { active: true });
    currentTabId = tab.id;
    const tabId = tab.id;
    log("Target picker is on. Click the part of the website.");
    const [result] = await chrome.scripting.executeScript({
      target: { tabId },
      func: pagePickTarget,
    });
    const picked = result.result;
    if (!picked) {
      log("Target picking cancelled.");
      if (botTab?.id) await chrome.tabs.update(botTab.id, { active: true }).catch(() => {});
      return;
    }
    step.selector = picked.selector;
    step.host = picked.host;
    step.clues = picked;
    if ((step.type === "click" || step.type === "extract") && picked.text && !step.text) step.text = picked.text;
    if (step.type === "click" && picked.rect && picked.rect.w > 4 && picked.rect.h > 4) {
      try {
        await sleep(150); 
        step.image = await imageCrop(tab.windowId, picked.rect, picked.dpr || 1);
        log("Target image also captured, as a backup if element clues fail.");
      } catch {  }
    }
    await save();
    render();
    if (botTab?.id) await chrome.tabs.update(botTab.id, { active: true }).catch(() => {});
    log(`Target picked on ${picked.host}. Clues recorded: ${[picked.id && "id", picked.name && "name", picked.aria && "label", picked.placeholder && "placeholder", picked.text && "text", "selector"].filter(Boolean).join(", ")}.`);
  } catch (error) {
    log(`Failed to pick target: ${errorMessage(error)}`);
  }
}



async function imageCrop(windowId, rect, dpr) {
  const shot = await chrome.tabs.captureVisibleTab(windowId, { format: "png" });
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = shot; });
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(rect.w * dpr));
  c.height = Math.max(1, Math.round(rect.h * dpr));
  c.getContext("2d").drawImage(img, rect.x * dpr, rect.y * dpr, c.width, c.height, 0, 0, c.width, c.height);
  return c.toDataURL("image/png");
}


async function findImage(tabId, templateUrl) {
  const tab = await chrome.tabs.get(tabId);
  const [activeValue] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!activeValue || activeValue.id !== tabId)
    throw new Error("Element target not found, and the image backup needs the work tab open in front. Open that tab, then run again.");
  const shot = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
  const muat = (src) => new Promise((res, rej) => {
    const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src;
  });
  const [imgShot, imgTpl] = await Promise.all([muat(shot), muat(templateUrl)]);
  const scaleValue = 0.5;
  const buat = (img) => {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.width * scaleValue));
    c.height = Math.max(1, Math.round(img.height * scaleValue));
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return { data: ctx.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
  };
  const S = buat(imgShot), T = buat(imgTpl);
  if (T.w > S.w || T.h > S.h) return null;
  let terbaik = null;
  for (let y = 0; y <= S.h - T.h; y += 3) {
    for (let x = 0; x <= S.w - T.w; x += 3) {
      let beda = 0, n = 0;
      for (let ty = 0; ty < T.h; ty += 3) {
        for (let tx = 0; tx < T.w; tx += 3) {
          const si = ((y + ty) * S.w + (x + tx)) * 4;
          const ti = (ty * T.w + tx) * 4;
          beda += Math.abs(S.data[si] - T.data[ti]) + Math.abs(S.data[si + 1] - T.data[ti + 1]) + Math.abs(S.data[si + 2] - T.data[ti + 2]);
          n++;
        }
      }
      const evenValue = beda / (n * 3);
      if (!terbaik || evenValue < terbaik.evenValue) terbaik = { x, y, evenValue };
      if (evenValue < 6) { y = S.h; break; }
    }
  }
  if (!terbaik || terbaik.evenValue > 28) return null;
  const pxPerCss = imgShot.width / (tab.width || imgShot.width);
  return {
    x: ((terbaik.x + T.w / 2) / scaleValue) / pxPerCss,
    y: ((terbaik.y + T.h / 2) / scaleValue) / pxPerCss,
    mirip: Math.max(0, Math.round(100 - terbaik.evenValue * 2)),
  };
}


function pageClickAt(x, y) {
  const el = document.elementFromPoint(x, y);
  if (!el) return { ok: false, error: "Target image point is empty, nothing to click." };
  for (const type of ["mousedown", "mouseup", "click"]) {
    el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y }));
  }
  return { ok: true };
}




function showSheetsStatus() {
  const emails = Object.keys(sheetsKeys);
  const head = document.getElementById("sheetsHeadStatus");
  if (head && !head.dataset.title)
    head.textContent = emails.length ? `${emails.length} key(s), auto-rotate` : "not connected";
}

async function saveSheetsKeys() {
  await chrome.storage.local.set({ sheetsKeys, sheetsActive });
  showSheetsStatus();
}


document.getElementById("deleteKey").onclick = async () => {
  const emails = Object.keys(sheetsKeys);
  if (!emails.length) return;
  if (!confirm(`Delete all ${emails.length} service account key(s) from the extension? The original files on your laptop won't be deleted.`)) return;
  sheetsKeys = {}; sheetsActive = ""; sheetsRotate = 0;
  await chrome.storage.local.set({ sheetsKeys, sheetsActive, sheetsRotate });
  showSheetsStatus();
  log("All service account keys deleted from the extension.");
};

document.getElementById("foldSheets").onclick = () => {
  const box = document.getElementById("sheetsBox");
  box.classList.toggle("collapsed");
  chrome.storage.local.set({ foldSheets: box.classList.contains("collapsed") });
};

document.getElementById("importKey").onclick = () => document.getElementById("keyFile").click();
document.getElementById("keyFile").onchange = async (e) => {
  const files = [...e.target.files];
  e.target.value = "";
  if (!files.length) return;
  let enterValue = 0;
  for (const file of files) {
    try {
      const contentValue = JSON.parse(await file.text());
      if (!contentValue.client_email || !contentValue.private_key)
        throw new Error("not a service account key, no client_email/private_key in it");
      sheetsKeys[contentValue.client_email] = { client_email: contentValue.client_email, private_key: contentValue.private_key };
      sheetsActive = contentValue.client_email;
      enterValue++;
      log(`Key saved: ${contentValue.client_email}`);
    } catch (error) {
      log(`Failed to import ${file.name}: ${errorMessage(error)}`);
    }
  }
  if (enterValue) {
    await saveSheetsKeys();
    log(`Total ${Object.keys(sheetsKeys).length} service account(s), used in automatic rotation. Share the spreadsheet to those emails as Editor.`);
  }
};

document.getElementById("sheetsLink").onchange = (e) =>
  chrome.storage.local.set({ sheetsLink: e.target.value.trim() });

function spreadsheetId(textValue) {
  const cocok = String(textValue || "").match(/\/spreadsheets\/d\/([\w-]+)/);
  if (cocok) return cocok[1];
  const bersih = String(textValue || "").trim();
  return /^[\w-]{20,}$/.test(bersih) ? bersih : "";
}

const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)))
  .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function sheetsToken(email) {
  const accountValue = sheetsKeys[email];
  if (!accountValue) throw new Error("No service account key imported yet. Click + Key first.");
  const nowValue = Math.floor(Date.now() / 1000);
  const headValue = b64url(new TextEncoder().encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
  const contentValue = b64url(new TextEncoder().encode(JSON.stringify({
    iss: accountValue.client_email,
    scope: "https://www.googleapis.com/auth/spreadsheets",
    aud: "https://oauth2.googleapis.com/token",
    iat: nowValue, exp: nowValue + 3600,
  })));
  const pem = accountValue.private_key.replace(/-----[^-]+-----/g, "").replace(/\s/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const keyValue = await crypto.subtle.importKey("pkcs8", der,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const markValue = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", keyValue,
    new TextEncoder().encode(`${headValue}.${contentValue}`));
  const jwt = `${headValue}.${contentValue}.${b64url(markValue)}`;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token)
    throw new Error(`Google rejected the key: ${data.error_description || data.error || res.status}. Check the key file.`);
  return data.access_token;
}

async function sheetsApi(path, pilihan = {}) {
  const emails = Object.keys(sheetsKeys);
  if (!emails.length)
    throw new Error("No service account key imported yet. Click + Key in the Sheets box first.");
  let lastError = null;
  for (let coba = 0; coba < emails.length; coba++) {
    const email = emails[(Math.max(0, emails.indexOf(sheetsActive)) + coba) % emails.length];
    try {
      const token = await sheetsToken(email);
      const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${path}`, {
        ...pilihan,
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(pilihan.headers || {}) },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const messageValue = data.error?.message || `HTTP ${res.status}`;
        if (res.status === 404)
          throw new Error(`Spreadsheet not found (${messageValue}). Check the link.`);
        
        lastError = new Error(
          res.status === 403
            ? `no service account could get in (${messageValue}). Has the spreadsheet been shared to one of the key emails as Editor?`
            : `Sheets API failed: ${messageValue}`);
        continue;
      }
      if (coba > 0) log(`Previous service account blocked/out of quota, switched to ${email}.`);
      sheetsActive = email;
      chrome.storage.local.set({ sheetsRotate, sheetsActive });
      showSheetsStatus();
      return data;
    } catch (error) {
      if (/tidak ketemu/.test(error.message)) throw error;
      lastError = error;
    }
  }
  throw lastError || new Error("Sheets API failed, all service accounts were tried.");
}

document.getElementById("testSheets").onclick = async () => {
  const id = spreadsheetId(document.getElementById("sheetsLink").value);
  if (!id) { log("The spreadsheet link isn't right yet. Paste the Google Sheets link first."); return; }
  log("Test connection Sheets...");
  try {
    const data = await sheetsApi(`${id}?fields=properties.title,sheets.properties.title`);
    const tab = (data.sheets || []).map((sh) => sh.properties.title).join(", ");
    document.getElementById("sheetsHeadStatus").textContent = data.properties.title;
    log(`Sheets connection succeeded. Spreadsheet title: "${data.properties.title}". Tabs inside: ${tab}.`);
  } catch (error) {
    log(`Test connection Sheets failed: ${errorMessage(error)}`);
  }
};



async function activeTabId() {
  if (currentTabId) {
    try {
      const existing = await chrome.tabs.get(currentTabId);
      if (/^(https?|file):/i.test(existing.url || "")) return currentTabId;
      currentTabId = null;
    } catch {
      currentTabId = null;
    }
  }
  const allTabs = await chrome.tabs.query({ currentWindow: true });
  const tab = allTabs
    .filter((t) => /^(https?|file):/i.test(t.url || ""))
    .sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0))[0];
  if (!tab) throw new Error("No website tab open. Open the website in another tab first.");
  currentTabId = tab.id;
  return tab.id;
}

function waitTabLoaded(tabId) {
  return new Promise((resolve) => {
    const check = async () => {
      try {
        const tab = await chrome.tabs.get(tabId);
        if (tab.status === "complete") return resolve();
      } catch {
        return resolve();
      }
      if (stopRequested) return resolve();
      setTimeout(check, 300);
    };
    check();
    setTimeout(resolve, 20000); 
  });
}


function errorMessage(error) {
  const m = String(error?.message || error || "");
  if (/frame with id|frame.*removed|no frame|tab.*closed|no tab/i.test(m))
    return "the tab is closed or the page has moved, so the target can't be reached. Check the previous steps, one may have closed the tab or navigated away.";
  if (/chrome:\/\//i.test(m))
    return "is on a built-in Chrome page, the bot can't run there. Open a regular website first, e.g. google.com.";
  if (/cannot access|host permission|missing host/i.test(m))
    return "the bot isn't allowed into this page. Try another regular website.";
  if (/tidak ketemu/i.test(m))
    return "the selector or target wasn't found on this page. Try picking the target again with the Pick target button.";
  if (/timeValue habis/i.test(m)) return m;
  return m;
}


async function runInPage(tabId, func, args) {
  await waitTabLoaded(tabId);
  for (let coba = 0; coba < 2; coba++) {
    try {
      const resultValue = await Promise.race([
        chrome.scripting.executeScript({ target: { tabId }, func, args }),
        sleep(8000).then(() => {
          throw new Error("timed out, the page didn't respond within 8 seconds. The page may be navigating or the tab may be closed.");
        }),
      ]);
      return resultValue[0].result;
    } catch (error) {
      const canRetry = /timeValue habis|frame|removed/i.test(error.message);
      if (!canRetry || coba === 1) throw error;
      await waitTabLoaded(tabId);
      await sleep(500);
    }
  }
}


function applyPaste(step) {
  const htmlPaste = (step.pasteElement || "").trim();
  if (!htmlPaste.startsWith("<")) return;
  const doc = new DOMParser().parseFromString(htmlPaste, "text/html");
  const el = doc.body.firstElementChild;
  if (!el) return;
  const tag = el.tagName.toLowerCase();
  if (el.id) step.selector = "#" + CSS.escape(el.id);
  else if (el.getAttribute("name")) step.selector = `${tag}[name='${el.getAttribute("name")}']`;
  else if (el.className && typeof el.className === "string")
    step.selector = tag + "." + el.className.trim().split(/\s+/).map((c) => CSS.escape(c)).join(".");
  else step.selector = tag;
  const textValue = (el.textContent || "").trim().replace(/\s+/g, " ");
  if (textValue && step.type === "extract" && !step.contains) {
    const wordValue = textValue.match(/views|subscribers|Rp[\d.,]+/i);
    if (wordValue) step.contains = wordValue[0].replace(/[\d.,\s]/g, "") || wordValue[0];
  }
  if (textValue && step.type === "click" && !step.text) step.text = textValue.slice(0, 80);
}
async function clickColor(tabId, hex) {
  const tab = await chrome.tabs.get(tabId);
  const [activeValue] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!activeValue || activeValue.id !== tabId) throw new Error("Color click needs the work tab in front so the screen can be captured.");
  const shot = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
  const img = new Image(); img.src = shot; await img.decode();
  const canvas = document.createElement("canvas"); canvas.width = img.width; canvas.height = img.height;
  const ctx = canvas.getContext("2d"); ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const m = hex.replace("#", ""); const tr = parseInt(m.slice(0,2),16), tg = parseInt(m.slice(2,4),16), tb = parseInt(m.slice(4,6),16);
  let best = null;
  for (let y = 0; y < canvas.height; y += 3) for (let x = 0; x < canvas.width; x += 3) {
    const i = (y * canvas.width + x) * 4;
    const d = Math.abs(data[i]-tr) + Math.abs(data[i+1]-tg) + Math.abs(data[i+2]-tb);
    if (d < 60 && (!best || d < best.d)) best = { x, y, d };
  }
  if (!best) throw new Error(`Warna ${hex} not found on screen.`);
  const scaleValue = tab.width / canvas.width;
  return runInPage(tabId, pageClickAt, [best.x * scaleValue, best.y * scaleValue]);
}
function pageScript(code) {
  try {
    const resultValue = new Function(code)();
    return { ok: true, valueData: resultValue === undefined ? "" : String(typeof resultValue === "object" ? JSON.stringify(resultValue) : resultValue) };
  } catch (e) { return { ok: false, error: "Script error: " + e.message }; }
}

async function runStep(step) {
  if (step.type === "open") {
    if (!step.url) throw new Error("Website address is still empty.");
    const addressValue = fillVariables(step.url);
    const url = /^https?:\/\//i.test(addressValue) ? addressValue : "https://" + addressValue;
    if (currentTabId) tabStack.push(currentTabId);
    if ((step.openMode || "new") === "existing") {
      const host = new URL(url).hostname.replace(/^www\./, "");
      const tabs = await chrome.tabs.query({});
      const ketemu = tabs.find((t) => {
        try { return new URL(t.url).hostname.replace(/^www\./, "") === host; }
        catch { return false; }
      });
      if (ketemu) {
        currentTabId = ketemu.id;
        await chrome.tabs.update(ketemu.id, { url });
        await waitTabLoaded(ketemu.id);
        log(`Use existing tab: ${url}`);
        return;
      }
      log("That website tab doesn't exist yet, opening a new tab.");
    }
    const tab = await chrome.tabs.create({ url, active: false });
    currentTabId = tab.id;
    await waitTabLoaded(tab.id);
    log(`Website opened: ${url}`);
  } else if (step.type === "wait") {
    const mode = step.waitMode || "seconds";
    if (mode === "page") {
      const tabId = await activeTabId();
      log("Waiting for the page to finish loading...");
      await waitTabLoaded(tabId);
      log("Page finished loading, lanjut.");
    } else if (mode === "target") {
      if (!step.selector && !step.text)
        throw new Error("Pick the target to wait for first, or fill in its selector/marker text.");
      const tabId = await activeTabId();
      const limitValue = Math.max(1, Number(step.seconds) || 30) * 1000;
      const mulai = Date.now();
      log("Waiting for the target to appear on the page...");
      while (true) {
        if (stopRequested) throw new Error("Stopped by user.");
        const r = await runInPage(tabId, pageCheckTarget,
          [{ ...(step.clues || {}), selector: step.selector || "",
         text: step.contains ? "" : (step.text || (step.clues || {}).text || ""),
         contains: (step.contains || "").trim() }]);
        if (r.ok) break;
        if (Date.now() - mulai > limitValue)
          throw new Error(`Target didn't appear within ${Math.round(limitValue / 1000)} seconds, stopping.`);
        await sleep(500);
      }
      log(`Target appeared after ${((Date.now() - mulai) / 1000).toFixed(1)} seconds, continuing.`);
    } else {
      const seconds = Math.max(0, Number(step.seconds) || 0);
      log(`Waiting ${seconds} seconds...`);
      await sleepStopable(seconds * 1000);
    }
  } else if (step.type === "click") {
    applyPaste(step);
    if (step.color) {
      const colorTabId = await activeTabId();
      const colorRect = await clickColor(colorTabId, step.color);
      if (!colorRect.ok) throw new Error(colorRect.error || "Color click failed.");
      log(`Color click ${step.color} succeeded.`);
      return;
    }
    if (!step.selector && !step.text && !step.image)
      throw new Error("Fill in the selector or button text first, or pick a target so its image is captured.");
    const tabId = await activeTabId();
    await sleep(humanDelay());
    let result = { ok: false };
    if (step.selector || step.text) {
      result = await runInPage(tabId, pageClick,
        [{ ...(step.clues || {}), selector: step.selector || "", text: step.text || (step.clues || {}).text || "" }, 0]);
    }
    if (!result.ok && step.image) {
      log("Element clues failed, trying the target image...");
      const pointValue = await findImage(tabId, step.image);
      if (!pointValue) throw new Error("Target not found, and its image doesn't match anything on screen. Stopping, no blind clicking.");
      result = await runInPage(tabId, pageClickAt, [pointValue.x, pointValue.y]);
      if (result.ok) { log(`Image click succeeded, similarity ${pointValue.mirip}%.`); result = { ok: true, imageData: true }; }
    }
    if (!result.ok) throw new Error(result.error || "Click target not found, stopping.");
    if (!result.imageData) log("Click succeeded.");
  } else if (step.type === "type") {
    if (!step.text) throw new Error("Text to type is still empty.");
    const tabId = await activeTabId();
    const typeClues = { ...(step.clues || {}), selector: step.selector || "" };
    const typeText = fillVariables(step.text);
    const typeDelay = humanDelay();
    await sleep(typeDelay);
    const mulai = await runInPage(tabId, pageType, [typeClues, typeText, "", 0]);
    if (!mulai.ok) throw new Error(mulai.error);
    for (let i = 1; i <= typeText.length; i++) {
      if (stopRequested) throw new Error("Stopped while typing.");
      const r = await runInPage(tabId, pageType, [typeClues, typeText, mulai.startValue || "", i]);
      if (!r.ok) throw new Error(r.error);
      await sleep(typeDelay / 6 + Math.random() * (typeDelay / 5));
    }
    log("Ketik succeeded.");
  } else if (step.type === "key") {
    const tabId = await activeTabId();
    const key = step.key || "Enter";
    const mods = step.mods || {};
    if (mods.ctrl && !mods.alt && !mods.shift) {
      const k = key.toLowerCase();
      if (k === "w") {
        
        let closeId = null;
        while (sideTabs.length) {
          const id = sideTabs.pop();
          try { await chrome.tabs.get(id); closeId = id; break; } catch {}
        }
        if (closeId) {
          await chrome.tabs.remove(closeId);
          log("Pressed Ctrl + W, side tab closed, bot stays on the work tab.");
          return;
        }
        await chrome.tabs.remove(tabId);
        currentTabId = null;
        while (tabStack.length) {
          const prev = tabStack.pop();
          try { await chrome.tabs.get(prev); currentTabId = prev; break; } catch {}
        }
        log(currentTabId ? "Pressed Ctrl + W, work tab closed, back to the previous tab." : "Pressed Ctrl + W, tab closed.");
        return;
      }
      if (k === "t") { const t = await chrome.tabs.create({ active: false }); sideTabs.push(t.id); log("Pressed Ctrl + T, blank tab opened in background, bot stays on the work tab."); return; }
      if (k === "r") { await chrome.tabs.reload(tabId); await waitTabLoaded(tabId); log("Pressed Ctrl + R, page reloaded."); return; }
      if (k === "tab" || k === "pagedown" || k === "pageup") {
        const tabs = await chrome.tabs.query({ currentWindow: true });
        const i = tabs.findIndex((t) => t.id === tabId);
        const arah = k === "pageup" ? -1 : 1;
        const next = tabs[(i + arah + tabs.length) % tabs.length];
        await chrome.tabs.update(next.id, { active: true });
        currentTabId = next.id;
        log(`Pressed Ctrl + ${key}, switched to the ${arah > 0 ? "next" : "previous"}.`);
        return;
      }
      if (/^[1-9]$/.test(k)) {
        const tabs = await chrome.tabs.query({ currentWindow: true });
        const goalValue = k === "9" ? tabs[tabs.length - 1] : tabs[Number(k) - 1];
        if (!goalValue) { log(`Pressed Ctrl + ${k}, but tab ${k} doesn't exist.`); return; }
        await chrome.tabs.update(goalValue.id, { active: true });
        currentTabId = goalValue.id;
        log(`Pressed Ctrl + ${k}, switched to ${k === "9" ? "the last tab" : "tab " + k}.`);
        return;
      }
    }
    if (mods.ctrl && mods.shift && key === "Tab") {
      const tabs = await chrome.tabs.query({ currentWindow: true });
      const i = tabs.findIndex((t) => t.id === tabId);
      const prev = tabs[(i - 1 + tabs.length) % tabs.length];
      await chrome.tabs.update(prev.id, { active: true });
      currentTabId = prev.id;
      log("Pressed Ctrl + Shift + Tab, switched to the previous tab.");
      return;
    }
    if (key === "F5" || (mods.ctrl && mods.shift && key.toLowerCase() === "r")) {
      await sleep(humanDelay());
      await chrome.tabs.reload(tabId, { bypassCache: mods.shift || mods.ctrl });
      await waitTabLoaded(tabId);
      log(`Pressed ${key === "F5" ? "F5" : "Ctrl + Shift + R"}, page reloaded.`);
      return;
    }
    
    const kl = key.toLowerCase();
    if (mods.ctrl && !mods.shift && kl === "n") {
      const win = await chrome.windows.create({ focused: false });
      const t = win.tabs && win.tabs[0];
      if (t) { sideTabs.push(t.id); }
      log("Pressed Ctrl + N, new window opened in background, bot stays on the work tab.");
      return;
    }
    if (mods.ctrl && mods.shift && kl === "n") {
      try {
        const win = await chrome.windows.create({ incognito: true, focused: false });
        const t = win.tabs && win.tabs[0];
        if (t) sideTabs.push(t.id);
        log("Pressed Ctrl + Shift + N, incognito window opened, bot stays on the work tab.");
      } catch {
        log("Pressed Ctrl + Shift + N, but the extension isn't allowed in incognito mode yet. Enable 'Allow in Private' on the Extensions page first.");
      }
      return;
    }
    if (mods.ctrl && mods.shift && kl === "t") {
      try {
        const sessionValue = await chrome.sessions.restore();
        const t = sessionValue && sessionValue.tab;
        if (t) sideTabs.push(t.id);
        log("Pressed Ctrl + Shift + T, the last closed tab reopened.");
      } catch {
        log("Pressed Ctrl + Shift + T, but there is no closed tab to reopen.");
      }
      return;
    }
    if (mods.ctrl && !mods.shift && (kl === "h" || kl === "j")) {
      const url = kl === "h" ? "chrome://history" : "chrome://downloads";
      const t = await chrome.tabs.create({ url, active: false });
      sideTabs.push(t.id);
      log(`Pressed Ctrl + ${kl.toUpperCase()}, ${kl === "h" ? "history" : "downloads"} page opened in background.`);
      return;
    }
    if (mods.ctrl && !mods.shift && kl === "d") {
      const tab = await chrome.tabs.get(tabId);
      await chrome.bookmarks.create({ title: tab.title || tab.url, url: tab.url });
      log(`Pressed Ctrl + D, this page was bookmarked: ${tab.title || tab.url}`);
      return;
    }
    if (mods.ctrl && (key === "+" || key === "=" || key === "-" || key === "0")) {
      const nowValue = await chrome.tabs.getZoom(tabId);
      const newValue = key === "0" ? 1 : Math.min(3, Math.max(0.25, nowValue + (key === "-" ? -0.1 : 0.1)));
      await chrome.tabs.setZoom(tabId, newValue);
      log(`Pressed Ctrl + ${key}, page zoom is now ${Math.round(newValue * 100)}%.`);
      return;
    }
    if (mods.ctrl && !mods.shift && kl === "l") {
      log("Pressed Ctrl + L: focusing the address bar can't be done by an extension, skipped. To change address, use an Open website step.");
      return "skipped";
    }
    if (mods.ctrl && !mods.shift && kl === "f") {
      log("Pressed Ctrl + F: the browser's built-in find box can't be opened by an extension, skipped.");
      return "skipped";
    }
    
    
    if (mods.alt && !mods.ctrl && (key === "ArrowLeft" || key === "ArrowRight")) {
      await sleep(humanDelay());
      try {
        if (key === "ArrowLeft") await chrome.tabs.goBack(tabId);
        else await chrome.tabs.goForward(tabId);
        await waitTabLoaded(tabId);
        log(`Pressed Alt + ${key}, ${key === "ArrowLeft" ? "went back" : "went forward"}.`);
      } catch {
        log(`Pressed Alt + ${key}, but there is no ${key === "ArrowLeft" ? "previous" : "next"} page to go to.`);
      }
      return;
    }
    await sleep(humanDelay());
    try {
      await Promise.race([
        chrome.scripting.executeScript({
          target: { tabId },
          func: pageKey,
          args: [key, step.mods || null],
        }),
        sleep(4000),
      ]);
    } catch (error) {
      
      if (!/frame|removed|navigat/i.test(error.message)) throw error;
    }
    await waitTabLoaded(tabId);
    log(`Pressed ${[(step.mods||{}).ctrl && "Ctrl", (step.mods||{}).alt && "Alt", (step.mods||{}).shift && "Shift", key === " " ? "Space" : key].filter(Boolean).join(" + ")}.`);
  } else if (step.type === "extract") {
    applyPaste(step);
    if (!step.selector && !step.text && !step.contains)
      throw new Error("Pick the get-text target first, or fill in its selector/marker text.");
    const tabId = await activeTabId();
    await sleep(humanDelay());
    const result = await runInPage(tabId, pageExtract,
      [{ ...(step.clues || {}), selector: step.selector || "", text: step.contains ? "" : (step.text || (step.clues || {}).text || ""), contains: (step.contains || "").trim() }]);
    if (!result.ok) throw new Error(result.error);
    const nameValue = (step.varName || "text").trim() || "text";
    vars[nameValue] = result.valueData;
    if (result.link) vars[nameValue + "_link"] = result.link;
    step.lastValue = result.valueData;
    await save();
    const cardValue = stepsEl.querySelectorAll(".step")[steps.indexOf(step)];
    if (cardValue) {
      let resultValue = cardValue.querySelector(".extract-result");
      if (!resultValue) {
        resultValue = document.createElement("div");
        resultValue.className = "extract-result";
        cardValue.append(resultValue);
      }
      resultValue.textContent = `{${nameValue}} = ${result.valueData}`;
    }
    log(`Get text succeeded, {${nameValue}} = "${result.valueData}"${result.link ? `, its link is {${nameValue}_link}` : ""}`);
  } else if (step.type === "form") {
    const tabId = await activeTabId();
    await sleep(humanDelay());
    const result = await runInPage(tabId, pageForm,
      [{ selector: step.selector || (step.clues || {}).selector || "", text: step.text || "" }, fillVariables(step.formValue || "")]);
    if (!result.ok) throw new Error(result.error);
    log(`Fill form succeeded: ${step.formValue || ""}.`);
  } else if (step.type === "loop") {
    log("Repeat: back to the target step.");
  } else if (step.type === "sheets") {
    if (currentTabId) {
      const workTab = await chrome.tabs.get(currentTabId).catch(() => null);
      if (workTab?.url) vars.url = workTab.url;
    }
    const id = spreadsheetId(document.getElementById("sheetsLink").value);
    if (!id) throw new Error("The spreadsheet link in the Sheets box isn't right yet.");
    if ((step.sheetsMode || "get") === "get") {
      const range = (step.range || "Sheet1!A1").trim();
      const data = await sheetsApi(`${id}/values/${encodeURIComponent(range)}`);
      const baris = data.values || [];
      const valueData = baris.map((r) => r.join(" | ")).join("\n");
      if (!valueData) throw new Error(`Sel ${range} is empty in the spreadsheet.`);
      const nameValue = (step.varName || "data").trim() || "data";
      vars[nameValue] = valueData;
      step.lastValue = valueData;
      await save();
      log(`Sheets get data succeeded, {${nameValue}} = "${valueData}"`);
    } else if (step.sheetsMode === "update") {
      const range = (step.range || "Sheet1!A1").trim();
      const contentValue = fillVariables(step.values || "").split(",").map((v) => v.trim());
      await sheetsApi(`${id}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`,
        { method: "PUT", body: JSON.stringify({ values: [contentValue] }) });
      log(`Sheets cell update succeeded ${step.values || ""} di ${range}.`);
    } else {
      const mentah = step.values || "";
      const notYet = [...mentah.matchAll(/\{(\w+)\}/g)]
        .map((m) => m[1]).filter((nameValue) => !(nameValue in vars));
      if (notYet.length)
        throw new Error(`Saved value {${notYet[0]}} has no value yet. Add a Get text step saving as "${notYet[0]}" before this Sheets step.`);
      const contentValue = fillVariables(mentah)
        .split(",").map((v) => v.trim());
      if (!contentValue.length || contentValue.every((v) => !v))
        throw new Error("Row values are still empty.");
      const tab = (step.sheetName || "Sheet1").trim() || "Sheet1";
      const data = await sheetsApi(
        `${id}/values/${encodeURIComponent(tab)}:append?valueInputOption=USER_ENTERED`,
        { method: "POST", body: JSON.stringify({ values: [contentValue] }) });
      log(`Sheets save succeeded ${step.values || ""}, new row at ${data.updates?.updatedRange || tab}.`);
    }
    } else if (step.type === "script") {
    const tabId = await activeTabId();
    const result = await runInPage(tabId, pageScript, [step.code || "return document.title;"]);
    if (!result.ok) throw new Error(result.error);
    const nameValue = (step.varName || "resultValue").trim() || "resultValue";
    vars[nameValue] = result.valueData; step.lastValue = result.valueData; await save();
    log(`Script succeeded, {${nameValue}} = "${result.valueData}"`);
  } else if (step.type === "condition") {
    let cocok = false;
    if (step.condVar) {
      cocok = fillVariables(step.condVar).toLowerCase().includes((step.condText || "").toLowerCase());
    } else if (step.selector) {
      const tabId = await activeTabId();
      const r = await runInPage(tabId, pageCheckTarget, [{ selector: step.selector, text: step.condText || "" }]);
      cocok = !!r.ok;
    }
    log(`Condition ${cocok ? "matched" : "did not match"}.`);
    const goalValue = Number(cocok ? step.condJump : step.condJumpNo) || 0;
    if (goalValue > 0) return { jump: goalValue };
  } else if (step.type === "plugin") {
    const target = macros[step.pluginMacroId];
    if (!target) throw new Error("Plugin macro not selected yet or already deleted.");
    log(`Running other macro: ${target.name}`);
    for (const sub of target.steps || []) {
      if (sub.enabled === false) continue;
      if (stopRequested) throw new Error("Stopped by user.");
      await runStep(sub);
      await sleepStopable(humanDelay());
    }
    log(`Macro ${target.name} finished.`);
  } else if (step.type === "scroll") {
    const mode = step.scrollMode || "down";
    if (mode === "target" && !step.selector && !step.text)
      throw new Error("Pick the scroll target first, or fill in its selector/text.");
    const tabId = await activeTabId();
    const scrollDelay = humanDelay();
    const result = await runInPage(tabId, pageScroll,
      [mode, { ...(step.clues || {}), selector: step.selector || "", text: step.text || (step.clues || {}).text || "" }]);
    if (!result.ok) throw new Error(result.error);
    const distanceValue = result.goalValue - result.startValue;
    if (Math.abs(distanceValue) >= 4) {
      const step = Math.max(8, Math.min(40, Math.round(Math.abs(distanceValue) / 60)));
      for (let i = 1; i <= step; i++) {
        const t = i / step;
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        await runInPage(tabId, pageScroll, ["to", result.startValue + distanceValue * eased]);
        await sleep(scrollDelay / step + Math.random() * 10);
      }
    }
    await sleep(scrollDelay / 2);
    const label = { down: "down one screen", up: "up one screen", bottom: "to the very bottom", top: "to the very top", target: "to target" }[mode];
    log(`Scroll ${label} succeeded.`);
  }
}



runBtn.onclick = async () => {
  if (running) return;
  if (steps.length === 0) {
    log("No steps yet. Add one first.");
    return;
  }
  running = true;
  stopRequested = false;
  runBtn.disabled = true;
  stopBtn.disabled = false;
  log("Starting...");
  if (steps[0].type !== "open") {
    currentTabId = null; tabStack = []; sideTabs = []; 
    const tabId = await activeTabId();
    const tab = await chrome.tabs.get(tabId).catch(() => null);
    log(`Macro running in tab: ${tab?.title || tab?.url || tabId}. You're free to switch tabs.`);
  }

  const cards = stepsEl.querySelectorAll(".step");
  cards.forEach((c) => {
    c.classList.remove("running", "done", "error");
    const b = c.querySelector(".fail-badge");
    if (b) b.hidden = true;
  });

  try {
    vars.clipboard = await navigator.clipboard.readText().catch(() => vars.clipboard || "");
    const remainingRepeats = {};
    for (let i = 0; i < steps.length; i++) {
      if (stopRequested) throw new Error("Stopped by user.");
      if (steps[i].enabled === false) { log(`Step ${i + 1}: ${TITLES[steps[i].type]} (off, skipped)`); continue; }
      cards[i]?.classList.add("running");
      log(`Step ${i + 1}: ${TITLES[steps[i].type]}`);
      const retryAgain = Math.max(0, Number(steps[i].retry) || 0);
      let stepResult = null;
      for (let attempt = 0; ; attempt++) {
        try { stepResult = await runStep(steps[i]); break; }
        catch (e) {
          if (attempt >= retryAgain || stopRequested) throw e;
          log(`Step ${i + 1} failed, retrying (${attempt + 1}/${retryAgain})...`);
          await sleepStopable(humanDelay());
        }
      }
      cards[i]?.classList.replace("running", "done");
      if (stepResult?.jump) { i = Math.min(Math.max(1, stepResult.jump), steps.length) - 2; continue; }
      if (steps[i].type === "loop") {
        if (remainingRepeats[i] === undefined) remainingRepeats[i] = Math.max(0, (Number(steps[i].loopCount) || 1) - 1);
        if (remainingRepeats[i] > 0) {
          remainingRepeats[i]--;
          const goalValue = Math.min(Math.max(1, Number(steps[i].loopTo) || 1), i + 1);
          log(`Repeat: back to step ${goalValue}, remaining ${remainingRepeats[i] + 1} more round(s).`);
          i = goalValue - 2;
        }
      }
      await sleepStopable(humanDelay());
    }
    log("All steps finished. 🎉");
  } catch (error) {
    const runningCard = stepsEl.querySelector(".step.running");
    runningCard?.classList.replace("running", "error");
    const badge = runningCard?.querySelector(".fail-badge");
    if (badge) badge.hidden = false;
    runningCard?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const numberValue = runningCard ? Number(runningCard.dataset.index) + 1 : null;
    log(numberValue ? `Stopped at step ${numberValue}: ${errorMessage(error)}` : `Stopped: ${errorMessage(error)}`);
  } finally {
    running = false;
    runBtn.disabled = false;
    stopBtn.disabled = true;
  }
};


for (const [id, key] of [["autoPattern","autoPattern"],["autoMinutes","autoMinutes"],["monitorSelector","monitorSelector"]]) {
  document.getElementById(id).addEventListener("input", async (e) => {
    if (!macros[currentMacroId]) return;
    macros[currentMacroId][key] = e.target.value;
    await save();
    if (key === "autoMinutes") {
      const minuteValue = Number(e.target.value) || 0;
      await chrome.alarms.clear("schedule-" + currentMacroId).catch(() => {});
      if (minuteValue > 0) chrome.alarms.create("schedule-" + currentMacroId, { periodInMinutes: minuteValue });
      log(minuteValue > 0 ? `This macro is scheduled every ${minuteValue} minute(s).` : "This macro's schedule is off.");
    }
  });
}
function pageRecorder() {
  if (window.__botRecorder) return { ok: true };
  window.__botRecorder = true;
  const kirim = (ev) => { try { chrome.runtime.sendMessage({ botRecord: ev }); } catch {} };
  document.addEventListener("click", (e) => {
    const el = e.target.closest("a,button,input,select,textarea,[role=button]") || e.target;
    kirim({ type: "click", selector: el.id ? "#" + el.id : (el.getAttribute && el.getAttribute("name") ? el.tagName.toLowerCase() + "[name='" + el.getAttribute("name") + "']" : el.tagName.toLowerCase()),
      text: (el.innerText || el.value || "").trim().slice(0, 60) });
  }, true);
  document.addEventListener("change", (e) => {
    const el = e.target;
    kirim({ type: "form", selector: el.id ? "#" + el.id : (el.name ? el.tagName.toLowerCase() + "[name='" + el.name + "']" : el.tagName.toLowerCase()),
      text: "", formValue: el.type === "checkbox" || el.type === "radio" ? (el.checked ? "ya" : "tidak") : el.value });
  }, true);
  document.addEventListener("keydown", (e) => {
    const spesial = ["Enter","Tab","Escape","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Backspace","Delete","Home","End","PageUp","PageDown"].includes(e.key) || /^F\d+$/.test(e.key);
    if (spesial || e.ctrlKey || e.altKey || e.metaKey) {
      if (["Control","Alt","Shift","Meta"].includes(e.key)) return;
      kirim({ type: "key", key: e.key.length === 1 ? e.key.toUpperCase() : e.key,
        mods: { ctrl: e.ctrlKey, alt: e.altKey, shift: e.shiftKey, meta: e.metaKey } });
    }
  }, true);
  return { ok: true };
}
let merekam = false;
document.getElementById("recordBtn").onclick = async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || /^(chrome|brave|edge|about):/.test(tab.url || "")) { log("Record actions: open a regular website first, then press Record."); return; }
  await chrome.storage.local.set({ recordedEvents: [] });
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: pageRecorder });
  merekam = true;
  document.getElementById("recordBtn").disabled = true;
  document.getElementById("stopRecordBtn").disabled = false;
  log("Recording actions in this tab. Click and fill as usual, then press Stop recording.");
};
document.getElementById("stopRecordBtn").onclick = async () => {
  merekam = false;
  document.getElementById("recordBtn").disabled = false;
  document.getElementById("stopRecordBtn").disabled = true;
  const data = await chrome.storage.local.get(["recordedEvents"]);
  const evs = data.recordedEvents || [];
  for (const ev of evs) steps.push({ url: "", seconds: "2", selector: "", text: "", key: "Enter", scrollMode: "down", ...ev });
  await save(); render();
  log(evs.length ? `Recording done: ${evs.length} step(s) added.` : "Recording is empty, no actions recorded yet.");
};

let lastMonitor = "";
setInterval(async () => {
  if (running) return;
  const data = await chrome.storage.local.get(["pendingRun"]);
  if (data.pendingRun && macros[data.pendingRun]) {
    await chrome.storage.local.remove("pendingRun");
    if (data.pendingRun !== currentMacroId) {
      currentMacroId = data.pendingRun;
      steps = macros[currentMacroId].steps || [];
      renderMacros(); render();
    }
    log("Macro auto-ran from its trigger.");
    runBtn.click();
    return;
  }
  const m = macros[currentMacroId];
  if (m?.monitorSelector && currentTabId) {
    try {
      const r = await runInPage(currentTabId, pageExtract, [{ selector: m.monitorSelector, text: "" }]);
      if (r.ok && lastMonitor && r.valueData !== lastMonitor) {
        log(`Monitor: content of ${m.monitorSelector} changed to "${r.valueData}", macro running.`);
        lastMonitor = r.valueData;
        runBtn.click();
      } else if (r.ok) lastMonitor = r.valueData;
    } catch {}
  }
}, 5000);

document.getElementById("fullTabBtn") && (document.getElementById("fullTabBtn").onclick = () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("sidepanel.html?full=1") });
});
if (new URLSearchParams(location.search).get("full")) document.body.classList.add("full-tab");
function markSpeed() {
  document.querySelectorAll(".speed-btn").forEach((b) =>
    b.classList.toggle("active", b.dataset.speed === String(speedEl.value)));
}
document.querySelectorAll(".speed-btn").forEach((b) => {
  b.onclick = () => { speedEl.value = b.dataset.speed; speedLabel.textContent = SPEED_NAMES[b.dataset.speed]; markSpeed(); save(); };
});
const fabPopup = document.getElementById("fabPopup");
for (const [type, label] of Object.entries(TITLES)) {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = label;
  b.onclick = () => { addStep(type); log(`Step ${label} added.`); };
  fabPopup.append(b);
}
document.getElementById("fabBtn").onclick = (e) => { e.stopPropagation(); fabPopup.hidden = !fabPopup.hidden; };
document.addEventListener("click", (e) => {
  if (!fabPopup.hidden && !fabPopup.contains(e.target) && e.target.id !== "fabBtn") fabPopup.hidden = true;
});
setTimeout(markSpeed, 300);
load();
log("Flow Macro Automation ready v0.2.1. Add steps, then press Run.");
