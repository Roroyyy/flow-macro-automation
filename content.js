let lastTarget = null;
document.addEventListener("contextmenu", (event) => { lastTarget = event.target; }, true);
function selectorOf(element) {
  if (!element || element.nodeType !== 1) return "";
  const tag = element.tagName.toLowerCase();
  const esc = (value) => String(value).replace(/["\\]/g, "\\$&");
  if (element.id) return "#" + CSS.escape(element.id);
  for (const attr of ["data-testid", "data-test", "name", "aria-label", "placeholder", "title"]) {
    const value = element.getAttribute(attr);
    if (value) return tag + "[" + attr + "=\"" + esc(value) + "\"]";
  }
  const parts = [];
  let node = element;
  while (node && node.nodeType === 1 && node !== document.body) {
    let part = node.tagName.toLowerCase();
    const parent = node.parentElement;
    if (parent) {
      const same = [...parent.children].filter((child) => child.tagName === node.tagName);
      if (same.length > 1) part += ":nth-of-type(" + (same.indexOf(node) + 1) + ")";
    }
    parts.unshift(part);
    node = parent;
  }
  return parts.join(" > ");
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  const area = document.createElement("textarea");
  area.value = text; area.style.position = "fixed"; area.style.opacity = "0";
  document.body.append(area); area.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch {}
  area.remove();
  return ok;
}
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.copySelector) {
    const selector = selectorOf(lastTarget);
    if (!selector) { sendResponse({ ok: false }); return; }
    copyText(selector).then((ok) => sendResponse({ ok, selector }));
    return true;
  }
});

let recording = false;
let recorderInstalled = false;
function sendRecorded(event) {
  if (!recording) return;
  try { chrome.runtime.sendMessage({ botRecord: event }); } catch {}
}
function installRecorder() {
  if (recorderInstalled) return;
  recorderInstalled = true;
  document.addEventListener("click", (e) => {
    const el = e.target.closest("a,button,input,select,textarea,[role=button]") || e.target;
    sendRecorded({ type: "click", selector: selectorOf(el), text: (el.innerText || el.value || "").trim().slice(0, 60) });
  }, true);
  document.addEventListener("change", (e) => {
    const el = e.target;
    if (!el || !("value" in el)) return;
    sendRecorded({ type: "form", selector: selectorOf(el), text: "", formValue: el.type === "checkbox" || el.type === "radio" ? (el.checked ? "ya" : "tidak") : el.value });
  }, true);
  document.addEventListener("keydown", (e) => {
    const special = ["Enter","Tab","Escape","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Backspace","Delete","Home","End","PageUp","PageDown"].includes(e.key) || /^F\d+$/.test(e.key);
    if (special || e.ctrlKey || e.altKey || e.metaKey) {
      if (["Control","Alt","Shift","Meta"].includes(e.key)) return;
      sendRecorded({ type: "key", key: e.key.length === 1 ? e.key.toUpperCase() : e.key, mods: { ctrl: e.ctrlKey, alt: e.altKey, shift: e.shiftKey, meta: e.metaKey } });
    }
  }, true);
}
chrome.storage.local.get(["recording"]).then((data) => { recording = !!data.recording; if (recording) installRecorder(); });
chrome.storage.onChanged.addListener((changes) => {
  if (changes.recording) { recording = !!changes.recording.newValue; if (recording) installRecorder(); }
});
