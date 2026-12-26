import { useEffect, useState } from "react"

import { trackExtensionEvent } from "~lib/extension-analytics"
import {
  MESSAGE_RUN_FILL,
  type RunFillResponse
} from "~lib/extension-messages"
import {
  activatePass,
  FREE_START_FILLS,
  FREE_WEEKLY_FILLS,
  getFillAllowance,
  type FillAllowance
} from "~lib/fill-quota"
import type { UserProfile } from "~lib/fill-schemas"
import {
  getStoredProfile,
  hasProfileContent,
  normalizeProfile
} from "~lib/profile-storage"
import { absoluteUrl } from "~lib/site"

type FillStatus = "loading-profile" | "ready" | "filling" | "error"

export function PopupApp() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [status, setStatus] = useState<FillStatus>("loading-profile")
  const [message, setMessage] = useState("")
  const [allowance, setAllowance] = useState<FillAllowance | null>(null)
  const [passKey, setPassKey] = useState("")
  const [keyMessage, setKeyMessage] = useState("")

  useEffect(() => {
    getStoredProfile()
      .then((storedProfile) => {
        setProfile(storedProfile)
        setStatus("ready")
      })
      .catch(() => {
        setStatus("error")
        setMessage("Could not load your local profile.")
      })
    void refreshAllowance()
  }, [])

  function refreshAllowance() {
    return getFillAllowance()
      .then(setAllowance)
      .catch(() => {
        // The background still checks the limit; the popup only shows it.
      })
  }

  function openProfileEditor() {
    chrome.runtime.openOptionsPage()
  }

  async function fillCurrentForm() {
    if (!profile || !hasProfileContent(profile)) {
      openProfileEditor()
      return
    }

    setStatus("filling")

    try {
      setMessage("Reading visible fields...")
      const response = await runFillInBackground(normalizeProfile(profile))

      setStatus(response.ok ? "ready" : "error")
      setMessage(response.message)
      void refreshAllowance()

      if (response.ok === false && response.limitReached) {
        trackExtensionEvent("limit_hit")
        trackExtensionEvent("pass_offer_shown", { trigger: "limit" })
        return
      }
      // 11-12: the pass offer was never shown in 30 days; this counts fills so we know if users fill job forms at all
      trackExtensionEvent("fill_done", {
        ok: response.ok ? 1 : 0,
        jobPage: response.ok && response.jobPage ? 1 : 0,
        longAnswers: response.ok ? response.longAnswers : 0
      })
    } catch {
      setStatus("error")
      setMessage("Could not fill this form. Please try again.")
    }
  }

  async function submitPassKey(event: React.FormEvent) {
    event.preventDefault()
    setKeyMessage("Checking...")
    const result = await activatePass(passKey)
    if (result.ok === false) {
      setKeyMessage(result.message)
      return
    }
    trackExtensionEvent("pass_activated")
    setKeyMessage("")
    setMessage("")
    setStatus("ready")
    await refreshAllowance()
  }

  function openPass() {
    trackExtensionEvent("pass_click", { location: "extension" })
    chrome.tabs.create({ url: absoluteUrl("/pass?from=limit") })
  }

  const hasProfile = profile ? hasProfileContent(profile) : false

  return (
    <main
      style={{
        background: "#f8fbf7",
        color: "#24262b",
        fontFamily:
          '"Archivo", system-ui, sans-serif',
        margin: 0,
        minWidth: 340,
        padding: 18
      }}>
      <h1
        style={{
          background: "#0e7c57",
          color: "#fff",
          fontSize: 24,
          fontWeight: 800,
          letterSpacing: "-0.02em",
          margin: "-18px -18px 14px",
          padding: "14px 18px"
        }}>
        filler<span style={{ color: "#ffc629" }}>.</span>
      </h1>
      <p style={{ color: "#4a4f57", lineHeight: 1.5, margin: "0 0 16px" }}>
        {hasProfile
          ? "Ready. Filler fills what it knows; you check it and submit."
          : "Add your resume or LinkedIn once, then fill any form."}
      </p>

      <div style={{ display: "grid", gap: 8 }}>
        <button
          disabled={status === "filling" || status === "loading-profile"}
          onClick={fillCurrentForm}
          style={allowance?.left === 0 ? secondaryButtonStyle : primaryButtonStyle}>
          {hasProfile ? "Fill this form" : "Add resume or LinkedIn"}
        </button>
        <button onClick={openProfileEditor} style={secondaryButtonStyle}>
          Edit profile
        </button>
      </div>

      {message ? (
        <p
          role="status"
          style={{
            background: status === "error" ? "#fde8eb" : "#d9f1e2",
            border: "1px solid #a9d9bf",
            borderRadius: 12,
            color: status === "error" ? "#a82a40" : "#4a4f57",
            fontSize: 13,
            lineHeight: 1.4,
            margin: "14px 0 0",
            padding: 10
          }}>
          {message}
        </p>
      ) : null}

      {hasProfile && allowance ? <AllowanceRow allowance={allowance} /> : null}

      {hasProfile && allowance && allowance.left <= 5 ? (
        <div style={passOfferStyle}>
          <p style={{ color: "#0a5c41", fontSize: 17, fontWeight: 800, margin: "0 0 4px" }}>
            Unlimited fills for 30 days, $9
          </p>
          <p style={{ color: "#4a4f57", margin: "0 0 10px" }}>
            Pay once. It never auto-renews.
          </p>
          <button onClick={openPass} style={{ ...primaryButtonStyle, width: "100%" }}>
            Get the Filler Pass
          </button>
          <form
            onSubmit={submitPassKey}
            style={{ display: "flex", gap: 6, margin: "12px 0 0" }}>
            <input
              aria-label="Pass key"
              onChange={(event) => setPassKey(event.target.value)}
              placeholder="Have a key? Paste it"
              style={{
                border: "1px solid #a9d9bf",
                borderRadius: 6,
                flex: 1,
                font: "inherit",
                minWidth: 0,
                padding: "8px 10px"
              }}
              value={passKey}
            />
            <button style={{ ...secondaryButtonStyle, padding: "8px 12px" }} type="submit">
              Use key
            </button>
          </form>
          {keyMessage ? (
            <p role="status" style={{ margin: "8px 0 0" }}>
              {keyMessage}
            </p>
          ) : null}
        </div>
      ) : null}
    </main>
  )
}

// Free fills as answer-sheet bubbles: a used one is filled in.
function AllowanceRow({ allowance }: { allowance: FillAllowance }) {
  const total = allowance.weekly ? FREE_WEEKLY_FILLS : FREE_START_FILLS
  const used = allowance.passUntil ? 0 : total - allowance.left
  return (
    <div style={{ margin: "14px 0 0" }}>
      {allowance.passUntil ? null : (
        <div
          aria-hidden="true"
          style={{ display: "grid", gap: 6, gridTemplateColumns: "repeat(10, 1fr)" }}>
          {Array.from({ length: total }, (_, index) => (
            <span
              key={index}
              style={{
                background: index < used ? "#24262b" : "#fff",
                border: `1.5px solid ${index < used ? "#24262b" : "#0e7c57"}`,
                borderRadius: "50%",
                height: 12
              }}
            />
          ))}
        </div>
      )}
      <p style={{ color: "#24262b", fontSize: 13, fontWeight: 600, margin: "8px 0 0" }}>
        {allowanceText(allowance)}
      </p>
    </div>
  )
}

export function allowanceText(allowance: FillAllowance): string {
  const day = (time: number) =>
    new Date(time).toLocaleDateString(undefined, { day: "numeric", month: "short" })
  if (allowance.passUntil) return `Unlimited fills until ${day(allowance.passUntil)}.`
  const fills = `${allowance.left} free ${allowance.left === 1 ? "fill" : "fills"} left`
  if (!allowance.weekly) return `${fills}.`
  return allowance.resetsAt
    ? `${fills} this week. 5 more on ${day(allowance.resetsAt)}.`
    : `${fills} this week.`
}

function runFillInBackground(profile: UserProfile) {
  return new Promise<RunFillResponse>((resolve, reject) => {
    chrome.runtime.sendMessage({ profile, type: MESSAGE_RUN_FILL }, (response) => {
      const error = chrome.runtime.lastError
      if (error) {
        reject(new Error(error.message))
        return
      }

      resolve(
        response ?? {
          message: "Could not fill this form. Please try again.",
          ok: false
        }
      )
    })
  })
}

const primaryButtonStyle = {
  background: "#ffc629",
  border: "1px solid #e0ad1c",
  borderRadius: 6,
  color: "#101114",
  cursor: "pointer",
  font: "inherit",
  fontWeight: 900,
  padding: "11px 14px"
} satisfies React.CSSProperties

const secondaryButtonStyle = {
  ...primaryButtonStyle,
  background: "#fff",
  border: "1px solid #a9d9bf",
  color: "#24262b"
} satisfies React.CSSProperties

const passOfferStyle = {
  background: "#d9f1e2",
  borderRadius: 8,
  fontSize: 13,
  lineHeight: 1.4,
  margin: "14px 0 0",
  padding: 14
} satisfies React.CSSProperties
