// Options-page side of the quick start: send a resume / LinkedIn text to
// /api/import-profile and get profile field values back.
import {
  MAX_IMPORT_PDF_BYTES,
  type ImportResponse,
  type ImportSource
} from "./profile-import-shared"
import { absoluteUrl } from "./site"

const importApiUrl =
  process.env.PLASMO_PUBLIC_IMPORT_API_URL ??
  (process.env.NODE_ENV === "production"
    ? absoluteUrl("/api/import-profile")
    : "http://localhost:1947/api/import-profile")

export class ImportError extends Error {}

async function post(body: object): Promise<ImportResponse> {
  let res: Response
  try {
    res = await fetch(importApiUrl, {
      body: JSON.stringify(body),
      headers: { "Content-Type": "application/json" },
      method: "POST"
    })
  } catch {
    throw new ImportError("Could not reach Filler. Check your connection and try again.")
  }
  const data = (await res.json().catch(() => ({}))) as Partial<ImportResponse> & {
    error?: string
  }
  if (!res.ok) throw new ImportError(data.error ?? "Import failed. Try again.")
  return { fields: Array.isArray(data.fields) ? data.fields : [] }
}

export async function importPdf(file: File): Promise<ImportResponse> {
  if (file.size > MAX_IMPORT_PDF_BYTES) {
    throw new ImportError("That file is over 3 MB. Paste the text instead.")
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  let binary = ""
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return post({ pdfBase64: btoa(binary), source: "resume_pdf" satisfies ImportSource })
}

export function importText(text: string): Promise<ImportResponse> {
  return post({ source: "paste" satisfies ImportSource, text })
}

export const LINKEDIN_ME_URL = "https://www.linkedin.com/in/me/"

// True when LinkedIn sent us to a login/authwall page instead of the profile.
export function isLinkedInProfileUrl(url: string | undefined): boolean {
  if (!url) return false
  try {
    const u = new URL(url)
    return /(^|\.)linkedin\.com$/.test(u.hostname) && /^\/in\/[^/]+/.test(u.pathname)
  } catch {
    return false
  }
}

function waitForTabLoad(tabId: number, timeoutMs = 25_000): Promise<chrome.tabs.Tab> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(onUpdated)
      reject(new ImportError("LinkedIn took too long to load. Try again."))
    }, timeoutMs)
    function onUpdated(id: number, info: chrome.tabs.TabChangeInfo, tab: chrome.tabs.Tab) {
      if (id !== tabId || info.status !== "complete") return
      clearTimeout(timer)
      chrome.tabs.onUpdated.removeListener(onUpdated)
      resolve(tab)
    }
    chrome.tabs.onUpdated.addListener(onUpdated)
  })
}

// Runs inside the LinkedIn tab: scroll so lazy sections load, then return the text.
async function readProfilePage(): Promise<string> {
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
  for (let i = 0; i < 10; i++) {
    window.scrollBy(0, window.innerHeight)
    await sleep(500)
  }
  await sleep(800)
  const main = document.querySelector("main") ?? document.body
  return main.innerText
}

// Opens the user's own LinkedIn profile in a background tab (their own login,
// nothing leaves the browser except the page text sent to the import API).
export async function importLinkedIn(): Promise<ImportResponse> {
  const tab = await chrome.tabs.create({ active: false, url: LINKEDIN_ME_URL })
  if (!tab.id) throw new ImportError("Could not open LinkedIn.")
  const tabId = tab.id
  try {
    const loaded = await waitForTabLoad(tabId)
    if (!isLinkedInProfileUrl(loaded.url)) {
      await chrome.tabs.update(tabId, { active: true })
      throw new ImportError(
        "Log in to LinkedIn in the tab we opened, then press Import from LinkedIn again."
      )
    }
    const [result] = await chrome.scripting.executeScript({
      func: readProfilePage,
      target: { tabId }
    })
    const text = typeof result?.result === "string" ? result.result : ""
    if (text.trim().length < 40) {
      throw new ImportError("Could not read your LinkedIn profile. Paste your resume instead.")
    }
    const response = await post({ source: "linkedin" satisfies ImportSource, text })
    chrome.tabs.remove(tabId).catch(() => undefined)
    return response
  } catch (error) {
    if (error instanceof ImportError && error.message.startsWith("Log in")) throw error
    chrome.tabs.remove(tabId).catch(() => undefined)
    throw error instanceof ImportError
      ? error
      : new ImportError("Could not read your LinkedIn profile. Paste your resume instead.")
  }
}
