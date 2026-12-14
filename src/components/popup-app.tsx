import { useEffect, useState } from "react"

import { trackExtensionEvent } from "~lib/extension-analytics"
import {
  MESSAGE_RUN_FILL,
  type RunFillResponse
} from "~lib/extension-messages"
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
  const [showPassOffer, setShowPassOffer] = useState(false)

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
  }, [])

  function openProfileEditor() {
    chrome.runtime.openOptionsPage()
  }

  async function fillCurrentForm() {
    if (!profile || !hasProfileContent(profile)) {
      openProfileEditor()
      return
    }

    setStatus("filling")
    setShowPassOffer(false)

    try {
      setMessage("Reading visible fields...")
      const response = await runFillInBackground(normalizeProfile(profile))

      setStatus(response.ok ? "ready" : "error")
      setMessage(response.message)
      // 11-12: the pass offer was never shown in 30 days; this counts fills so we know if users fill job forms at all
      trackExtensionEvent("fill_done", {
        ok: response.ok ? 1 : 0,
        jobPage: response.ok && response.jobPage ? 1 : 0,
        longAnswers: response.ok ? response.longAnswers : 0
      })

      if (response.ok && (response.jobPage || response.longAnswers > 0)) {
        setShowPassOffer(true)
        trackExtensionEvent("pass_offer_shown", {
          longAnswers: response.longAnswers,
          trigger: response.longAnswers > 0 ? "long_answer" : "job_page"
        })
      }
    } catch {
      setStatus("error")
      setMessage("Could not fill this form. Please try again.")
    }
  }

  function openJobHuntPass() {
    trackExtensionEvent("pass_click", { location: "extension" })
    chrome.tabs.create({ url: absoluteUrl("/pass?from=extension") })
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
          style={primaryButtonStyle}>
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

      {showPassOffer ? (
        <div style={passOfferStyle}>
          <p style={{ fontWeight: 900, margin: "0 0 4px" }}>
            Tailor your answers to the job post
          </p>
          <p style={{ color: "#4a4f57", margin: "0 0 10px" }}>
            Filler writes answers from your profile only. The Job Hunt Pass
            reads the job post too. $5 for 30 days, never auto-renews.
          </p>
          <button onClick={openJobHuntPass} style={secondaryButtonStyle}>
            See the Job Hunt Pass
          </button>
        </div>
      ) : null}
    </main>
  )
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
  background: "#fff",
  border: "1px solid #a9d9bf",
  borderRadius: 12,
  fontSize: 13,
  lineHeight: 1.4,
  margin: "10px 0 0",
  padding: 12
} satisfies React.CSSProperties
