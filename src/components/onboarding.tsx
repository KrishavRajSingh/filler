import { useEffect, useRef, useState } from "react"

import { trackExtensionEvent } from "~lib/extension-analytics"
import { MESSAGE_RUN_FILL, type RunFillResponse } from "~lib/extension-messages"
import type { UserProfile } from "~lib/fill-schemas"
import {
  mergeImportedFields,
  type ImportResponse,
  type ImportSource
} from "~lib/profile-import-shared"
import {
  ImportError,
  importLinkedIn,
  importPdf,
  importText
} from "~lib/profile-import-client"
import { hasProfileContent, normalizeProfile } from "~lib/profile-storage"
import { absoluteUrl } from "~lib/site"

type Props = {
  profile: UserProfile
  onChange: (profile: UserProfile) => void
  onOpenEditor: () => void
}

type Status =
  | { kind: "idle" }
  | { kind: "working"; text: string }
  | { kind: "error"; text: string }
  | { kind: "ok"; text: string }

const WORKING: Record<ImportSource, string> = {
  linkedin: "Reading your LinkedIn profile",
  paste: "Reading your text",
  resume_pdf: "Reading your resume"
}

const PRACTICE_URL =
  process.env.PLASMO_PUBLIC_PRACTICE_URL ?? absoluteUrl("/try?from=extension")

// First run (12-14): one action per step. Add details -> check them -> watch a fill.
export function Onboarding({ profile, onChange, onOpenEditor }: Props) {
  const [step, setStep] = useState<"add" | "review">(
    hasProfileContent(profile) ? "review" : "add"
  )
  const [imported, setImported] = useState<number | null>(null)

  return step === "add" ? (
    <AddDetails
      firstRun={!hasProfileContent(profile)}
      onDone={(next, filled) => {
        onChange(next)
        setImported(filled)
        setStep("review")
      }}
      onTypeIt={() => {
        setImported(null)
        setStep("review")
      }}
      profile={profile}
    />
  ) : (
    <Review
      imported={imported}
      onAddMore={() => setStep("add")}
      onChange={onChange}
      onOpenEditor={onOpenEditor}
      profile={profile}
    />
  )
}

function Header({ title, lead }: { title: string; lead: string }) {
  return (
    <header className="sheet-top">
      <p className="sheet-logo">
        filler<span>.</span>
      </p>
      <h1 className="sheet-title">{title}</h1>
      <p className="sheet-lead">{lead}</p>
    </header>
  )
}

function Working({ text }: { text: string }) {
  return (
    <>
      <span aria-hidden className="filling">
        <i />
        <i />
        <i />
      </span>
      {text}…
    </>
  )
}

function AddDetails({
  profile,
  firstRun,
  onDone,
  onTypeIt
}: {
  profile: UserProfile
  firstRun: boolean
  onDone: (profile: UserProfile, filled: number) => void
  onTypeIt: () => void
}) {
  const [status, setStatus] = useState<Status>({ kind: "idle" })
  const [pasteOpen, setPasteOpen] = useState(false)
  const [pasted, setPasted] = useState("")
  const [over, setOver] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const busy = status.kind === "working"

  async function run(source: ImportSource, job: () => Promise<ImportResponse>) {
    setStatus({ kind: "working", text: WORKING[source] })
    trackExtensionEvent("import_start", { source })
    try {
      const { fields } = await job()
      const merged = mergeImportedFields(profile, fields)
      trackExtensionEvent("import_done", { filled: merged.filled, ok: 1, source })
      if (merged.filled > 0) {
        onDone(merged.profile, merged.filled)
        return
      }
      setStatus({
        kind: "error",
        text:
          fields.length > 0
            ? "Your profile already has these details. Nothing changed."
            : "Found nothing to import there. Try another way, or type your details."
      })
    } catch (error) {
      trackExtensionEvent("import_done", { filled: 0, ok: 0, source })
      setStatus({
        kind: "error",
        text: error instanceof ImportError ? error.message : "Import failed. Try again."
      })
    }
  }

  function onFile(file: File | undefined) {
    if (!file || busy) return
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setStatus({ kind: "error", text: "That isn't a PDF. Choose a PDF, or paste your resume text." })
      return
    }
    void run("resume_pdf", () => importPdf(file))
  }

  return (
    <>
      <Header
        lead={
          firstRun
            ? "Filler fills forms from what it knows about you. Give it your resume and it learns it in seconds."
            : "Anything new fills only the empty fields. What you typed stays."
        }
        title={firstRun ? "Give Filler your details once." : "Add more details."}
      />
      <section aria-label="Add your details" className="sheet-card">
        <div className="sheet-body">
          <button
            className="drop"
            data-over={over}
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            onDragLeave={() => setOver(false)}
            onDragOver={(e) => {
              e.preventDefault()
              setOver(true)
            }}
            onDrop={(e) => {
              e.preventDefault()
              setOver(false)
              onFile(e.dataTransfer.files[0])
            }}
            type="button">
            <span aria-hidden className="drop-icon" />
            <span>
              <strong>Upload your resume</strong>
              <small>PDF up to 3 MB. Click, or drop it here.</small>
            </span>
          </button>
          <input
            accept="application/pdf,.pdf"
            hidden
            onChange={(e) => {
              onFile(e.target.files?.[0])
              e.target.value = ""
            }}
            ref={fileRef}
            type="file"
          />

          <div className="or-row">
            <span className="muted">No PDF handy?</span>
            <button
              className="btn btn-ghost"
              disabled={busy}
              onClick={() => void run("linkedin", importLinkedIn)}
              type="button">
              Import from LinkedIn
            </button>
            <button
              aria-expanded={pasteOpen}
              className="link"
              disabled={busy}
              onClick={() => setPasteOpen((o) => !o)}
              type="button">
              Paste text
            </button>
            <button className="link" disabled={busy} onClick={onTypeIt} type="button">
              {firstRun ? "Type it myself" : "Back to my details"}
            </button>
          </div>

          {pasteOpen ? (
            <div className="paste-box">
              <label htmlFor="paste">Your resume or profile text</label>
              <textarea
                id="paste"
                onChange={(e) => setPasted(e.target.value)}
                rows={7}
                value={pasted}
              />
              <button
                className="btn btn-ghost"
                disabled={busy || pasted.trim().length < 40}
                onClick={() => void run("paste", () => importText(pasted))}
                style={{ marginTop: 10 }}
                type="button">
                Import text
              </button>
            </div>
          ) : null}

          <p aria-live="polite" className="status" data-kind={status.kind} role="status">
            {status.kind === "working" ? <Working text={status.text} /> : null}
            {status.kind === "error" ? status.text : null}
          </p>
          <p className="fineprint">
            Your profile stays in this browser. The resume or LinkedIn text goes to Filler's AI once,
            to read it, and isn't kept. LinkedIn opens in a background tab with your own login.
          </p>
        </div>
      </section>
    </>
  )
}

function Review({
  profile,
  imported,
  onChange,
  onAddMore,
  onOpenEditor
}: {
  profile: UserProfile
  imported: number | null
  onChange: (profile: UserProfile) => void
  onAddMore: () => void
  onOpenEditor: () => void
}) {
  const [showEmpty, setShowEmpty] = useState(imported === null && !hasProfileContent(profile))
  const [tryStatus, setTryStatus] = useState<Status>({ kind: "idle" })
  const answered = profile.sections.flatMap((s) => s.fields).filter((f) => f.value.trim())
  const emptyCount = profile.sections.flatMap((s) => s.fields).filter((f) => !f.value.trim()).length

  function setValue(fieldId: string, value: string) {
    onChange({
      sections: profile.sections.map((s) => ({
        ...s,
        fields: s.fields.map((f) => (f.id === fieldId ? { ...f, value } : f))
      }))
    })
  }

  async function tryIt() {
    if (!hasProfileContent(profile)) {
      setTryStatus({ kind: "error", text: "Add your name and email first, then try it." })
      return
    }
    setTryStatus({ kind: "working", text: "Opening a practice form and filling it" })
    try {
      const response = await fillPracticeForm(profile)
      trackExtensionEvent("fill_done", {
        jobPage: response.ok && response.jobPage ? 1 : 0,
        longAnswers: response.ok ? response.longAnswers : 0,
        ok: response.ok ? 1 : 0,
        where: "practice"
      })
      setTryStatus(
        response.ok
          ? { kind: "ok", text: "Done. On a real form, click the Filler icon in your toolbar, then Fill this form." }
          : { kind: "error", text: response.message }
      )
    } catch {
      setTryStatus({ kind: "error", text: "Could not open the practice form. Try again." })
    }
  }

  const groups = profile.sections
    .map((s) => ({ ...s, fields: s.fields.filter((f) => showEmpty || f.value.trim()) }))
    .filter((s) => s.fields.length > 0)

  return (
    <>
      <Header
        lead={
          imported
            ? "Check what Filler found. Fix anything wrong right here; it saves as you type."
            : "Fill in what you'd type on most applications. It saves as you type."
        }
        title={imported ? `Filler read ${imported} answers.` : "Your details."}
      />
      <section aria-label="Your details" className="sheet-card">
        <div className="sheet-band">
          <h2>
            <span className="tally">{answered.length}</span> answers saved
          </h2>
          <button className="link" onClick={onAddMore} type="button">
            Add from resume or LinkedIn
          </button>
        </div>
        <div className="sheet-body">
          {groups.map((group) => (
            <div className="group" key={group.id}>
              <h3>{group.title}</h3>
              {group.fields.map((field) => (
                <div className="row" key={field.id}>
                  <span aria-hidden className="bubble" data-on={Boolean(field.value.trim())} />
                  <label htmlFor={`f-${field.id}`}>{field.label}</label>
                  <input
                    id={`f-${field.id}`}
                    onChange={(e) => setValue(field.id, e.target.value)}
                    value={field.value}
                  />
                </div>
              ))}
            </div>
          ))}

          <div className="or-row">
            {emptyCount > 0 ? (
              <button className="link" onClick={() => setShowEmpty((v) => !v)} type="button">
                {showEmpty ? "Hide empty fields" : `Show ${emptyCount} empty fields`}
              </button>
            ) : null}
            <button className="link" onClick={onOpenEditor} type="button">
              Add your own fields
            </button>
          </div>

          <div className="actions">
            <button
              className="btn btn-pencil"
              disabled={tryStatus.kind === "working"}
              onClick={() => void tryIt()}
              type="button">
              Try it on a practice form
            </button>
            <span className="muted" style={{ color: "var(--graphite-soft)", fontSize: 14 }}>
              Watch Filler fill a job application in a few seconds.
            </span>
          </div>
          <p aria-live="polite" className="status" data-kind={tryStatus.kind} role="status">
            {tryStatus.kind === "working" ? <Working text={tryStatus.text} /> : null}
            {tryStatus.kind === "ok" || tryStatus.kind === "error" ? tryStatus.text : null}
          </p>
        </div>
      </section>
      <FoundVia />
    </>
  )
}

const FOUND_VIA = [
  ["google", "Google"],
  ["youtube", "YouTube"],
  ["ai", "ChatGPT or another AI"],
  ["store", "Chrome Web Store"],
  ["reddit", "Reddit"],
  ["instagram", "Instagram"],
  ["friend", "A friend"],
  ["other", "Somewhere else"]
] as const

// Asked once, after the user has something to show for installing.
function FoundVia() {
  const [answered, setAnswered] = useState<boolean | null>(null)

  useEffect(() => {
    chrome.storage.local
      .get("foundVia")
      .then(({ foundVia }) => setAnswered(!!foundVia))
      .catch(() => setAnswered(true))
  }, [])

  if (answered !== false) return null

  return (
    <section aria-label="Where did you find Filler" className="sheet-card">
      <div className="sheet-body">
        <h3 style={{ fontSize: 15, margin: 0 }}>One last thing: where did you find Filler?</h3>
        <div className="chips">
          {FOUND_VIA.map(([id, label]) => (
            <button
              className="chip"
              key={id}
              onClick={() => {
                trackExtensionEvent("found_via", { source: id })
                chrome.storage.local.set({ foundVia: id }).catch(() => undefined)
                setAnswered(true)
              }}
              type="button">
              {label}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

// Opens the practice form on filler.live and runs a normal fill on it.
async function fillPracticeForm(profile: UserProfile): Promise<RunFillResponse> {
  const tab = await chrome.tabs.create({ active: true, url: PRACTICE_URL })
  if (!tab.id) throw new Error("no tab")
  const tabId = tab.id
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener)
      reject(new Error("timeout"))
    }, 20_000)
    function listener(id: number, info: chrome.tabs.TabChangeInfo) {
      if (id !== tabId || info.status !== "complete") return
      clearTimeout(timer)
      chrome.tabs.onUpdated.removeListener(listener)
      resolve()
    }
    chrome.tabs.onUpdated.addListener(listener)
  })
  await new Promise((r) => setTimeout(r, 600))
  return new Promise<RunFillResponse>((resolve, reject) => {
    chrome.runtime.sendMessage(
      { profile: normalizeProfile(profile), tabId, type: MESSAGE_RUN_FILL },
      (response) => {
        const error = chrome.runtime.lastError
        if (error) {
          reject(new Error(error.message))
          return
        }
        resolve(response ?? { message: "Could not fill the practice form.", ok: false })
      }
    )
  })
}
