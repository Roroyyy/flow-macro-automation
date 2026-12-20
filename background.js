chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL("sidepanel.html?full=1") });
});
chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.botRecord) {
    chrome.storage.local.get(["recordedEvents"]).then((d) => {
      const evs = d.recordedEvents || []; evs.push(msg.botRecord);
      chrome.storage.local.set({ recordedEvents: evs });
    });
  }
});
chrome.tabs.onUpdated.addListener(async (tabId, info, tab) => {
  if (info.status !== "complete" || !tab.url) return;
  const d = await chrome.storage.local.get(["macros"]);
  for (const [id, m] of Object.entries(d.macros || {})) {
    if (m.autoPattern && tab.url.includes(m.autoPattern)) {
      await chrome.storage.local.set({ pendingRun: id });
      break;
    }
  }
});
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name.startsWith("schedule-"))
    await chrome.storage.local.set({ pendingRun: alarm.name.slice(9) });
});

chrome.contextMenus.removeAll(() => {
  chrome.contextMenus.create({ id: "copy-selector", title: "Copy selector for Flow Macro Automation", contexts: ["all"] });
});
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "copy-selector" || !tab?.id) return;
  try { await chrome.tabs.sendMessage(tab.id, { copySelector: true }); } catch {}
});
