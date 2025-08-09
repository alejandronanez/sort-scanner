import { enable, disable, isActive, canRun } from './sort.js'

// Listen for messages from popup to get status or toggle sorter
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      if (!message || !message.action) return;

      if (message.action === 'sorter:get') {
        const status = { ok: true, active: isActive(), canRun: canRun() };
        sendResponse(status);
        return;
      }

      if (message.action === 'sorter:set') {
        const { enabled } = message;
        const runnable = canRun();
        if (enabled) {
          if (!runnable) {
            sendResponse({ ok: false, error: 'Target table not found on this page', active: isActive(), canRun: runnable });
            return;
          }
          const ok = enable();
          sendResponse({ ok: !!ok, active: isActive(), canRun: canRun() });
          return;
        } else {
          const ok = disable();
          sendResponse({ ok: !!ok, active: isActive(), canRun: canRun() });
          return;
        }
      }
    } catch (e) {
      sendResponse({ ok: false, error: String(e), active: isActive(), canRun: canRun() });
    }
  })();
  return true; // Keep the message channel open for async response
});
