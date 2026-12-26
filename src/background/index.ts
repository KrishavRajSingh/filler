import {
  MESSAGE_RUN_FILL,
  type RunFillMessage,
  type RunFillResponse
} from "~lib/extension-messages"
import { getFillAllowance, recordQuotaFill } from "~lib/fill-quota"
import { runFillOnActiveTab, runFillOnTab } from "./fill-runner"
import { countFill, INSTALLED_AT_KEY, updateUninstallUrl } from "./uninstall-url"

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === chrome.runtime.OnInstalledReason.INSTALL) {
    void chrome.storage.local
      .set({ [INSTALLED_AT_KEY]: Date.now() })
      .then(updateUninstallUrl)
    chrome.runtime.openOptionsPage()
    return
  }
  void updateUninstallUrl()
})

chrome.runtime.onStartup.addListener(() => {
  void updateUninstallUrl()
})

chrome.runtime.onMessage.addListener((message: RunFillMessage, _sender, sendResponse) => {
  if (message?.type !== MESSAGE_RUN_FILL) return false

  void (async () => {
    try {
      // The options page's practice fill (tabId set) is always free.
      const isPractice = typeof message.tabId === "number"
      if (!isPractice && (await getFillAllowance()).left <= 0) {
        sendResponse({
          limitReached: true,
          message: "You've used your free fills for this week.",
          ok: false
        } satisfies RunFillResponse)
        return
      }
      const response =
        typeof message.tabId === "number"
          ? await runFillOnTab(message.profile, message.tabId)
          : await runFillOnActiveTab(message.profile)
      if (response.ok) void countFill()
      if (response.ok && !isPractice && response.filled > 0) await recordQuotaFill()
      sendResponse(response)
    } catch {
      sendResponse({
        message: "Could not fill this form. Please try again.",
        ok: false
      } satisfies RunFillResponse)
    }
  })()

  return true
})

void updateUninstallUrl()

console.log("[filler] background service worker booted")

export {}
