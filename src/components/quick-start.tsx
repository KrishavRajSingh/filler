import { useRef, useState } from "react"

import { trackExtensionEvent } from "~lib/extension-analytics"
import type { UserProfile } from "~lib/fill-schemas"
import { mergeImportedFields, type ImportResponse, type ImportSource } from "~lib/profile-import-shared"
import {
  ImportError,
  importLinkedIn,
  importPdf,
  importText
} from "~lib/profile-import-client"

type Props = {
  profile: UserProfile
  onImported: (profile: UserProfile) => void
}

type State =
  | { kind: "idle" }
  | { kind: "working"; source: ImportSource }
  | { kind: "done"; filled: number }
  | { kind: "error"; message: string }

const WORKING_TEXT: Record<ImportSource, string> = {
  linkedin: "Reading your LinkedIn profile…",
  paste: "Reading your text…",
  resume_pdf: "Reading your resume…"
}

// First thing a new user sees: one step to a usable profile instead of 35 empty fields.
export function QuickStart({ profile, onImported }: Props) {
  const [state, setState] = useState<State>({ kind: "idle" })
  const [pasteOpen, setPasteOpen] = useState(false)
  const [pasted, setPasted] = useState("")
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const busy = state.kind === "working"

  async function run(source: ImportSource, job: () => Promise<ImportResponse>) {
    setState({ kind: "working", source })
    trackExtensionEvent("import_start", { source })
    try {
      const { fields } = await job()
      const merged = mergeImportedFields(profile, fields)
      if (merged.filled > 0) onImported(merged.profile)
      trackExtensionEvent("import_done", { filled: merged.filled, ok: 1, source })
      setState(
        merged.filled > 0
          ? { kind: "done", filled: merged.filled }
          : {
              kind: "error",
              message:
                fields.length > 0
                  ? "Your profile already has these details. Nothing was changed."
                  : "Found nothing to import. Try another option or type your details below."
            }
      )
      if (merged.filled > 0) setPasteOpen(false)
    } catch (error) {
      trackExtensionEvent("import_done", { filled: 0, ok: 0, source })
      setState({
        kind: "error",
        message:
          error instanceof ImportError ? error.message : "Import failed. Try again."
      })
    }
  }

  function onFile(file: File | undefined) {
    if (!file) return
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setState({ kind: "error", message: "Choose a PDF file, or paste your resume text." })
      return
    }
    void run("resume_pdf", () => importPdf(file))
  }

  return (
    <section aria-labelledby="quick-start-title" style={shell}>
      <h2 id="quick-start-title" style={{ fontSize: 22, letterSpacing: "-0.02em", margin: "0 0 4px" }}>
        Skip the typing
      </h2>
      <p style={{ color: "#6b5d50", lineHeight: 1.5, margin: "0 0 16px", maxWidth: 620 }}>
        Add your resume or LinkedIn and Filler fills in your profile. Check it below, then open any
        form and click Fill.
      </p>

      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "minmax(0, 1.4fr) minmax(0, 1fr)" }}>
        <button
          disabled={busy}
          onClick={() => fileRef.current?.click()}
          onDragLeave={() => setDragging(false)}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            if (!busy) onFile(e.dataTransfer.files[0])
          }}
          style={{
            ...dropZone,
            background: dragging ? "#f1e6d4" : "#fff",
            borderColor: dragging ? "#2c2118" : "#c9b391"
          }}
          type="button">
          <span style={{ display: "block", fontSize: 17, fontWeight: 900 }}>Upload your resume</span>
          <span style={{ color: "#6b5d50", display: "block", fontSize: 13, marginTop: 4 }}>
            PDF, or drop it here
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

        <div style={{ display: "grid", gap: 8 }}>
          <button
            disabled={busy}
            onClick={() => void run("linkedin", importLinkedIn)}
            style={linkedInButton}
            type="button">
            Import from LinkedIn
          </button>
          <button
            aria-expanded={pasteOpen}
            disabled={busy}
            onClick={() => setPasteOpen((o) => !o)}
            style={plainButton}
            type="button">
            Paste text instead
          </button>
        </div>
      </div>

      {pasteOpen ? (
        <div style={{ marginTop: 12 }}>
          <label htmlFor="quick-start-paste" style={{ display: "block", fontSize: 13, fontWeight: 800, marginBottom: 6 }}>
            Your resume or profile text
          </label>
          <textarea
            id="quick-start-paste"
            onChange={(e) => setPasted(e.target.value)}
            rows={7}
            style={textarea}
            value={pasted}
          />
          <button
            disabled={busy || pasted.trim().length < 40}
            onClick={() => void run("paste", () => importText(pasted))}
            style={{ ...plainButton, marginTop: 8, width: "auto" }}
            type="button">
            Import text
          </button>
        </div>
      ) : null}

      <p aria-live="polite" role="status" style={statusLine(state)}>
        {state.kind === "working" ? WORKING_TEXT[state.source] : null}
        {state.kind === "done"
          ? `Filled ${state.filled} field${state.filled === 1 ? "" : "s"}. Check them below, then open a form and click Fill.`
          : null}
        {state.kind === "error" ? state.message : null}
      </p>
      <p style={{ color: "#8a7a6a", fontSize: 12, margin: "6px 0 0" }}>
        LinkedIn opens in a background tab using your own login. The text is sent to Filler's AI only
        to fill your profile and isn't stored.
      </p>
    </section>
  )
}

const shell = {
  background: "#fffaf2",
  border: "1px solid #eadfce",
  borderRadius: 18,
  margin: "0 0 20px",
  padding: 20
} satisfies React.CSSProperties

const dropZone = {
  border: "2px dashed #c9b391",
  borderRadius: 14,
  color: "#2c2118",
  cursor: "pointer",
  font: "inherit",
  minHeight: 104,
  padding: 16,
  textAlign: "left"
} satisfies React.CSSProperties

const plainButton = {
  background: "#fff",
  border: "1px solid #decfba",
  borderRadius: 999,
  color: "#2c2118",
  cursor: "pointer",
  font: "inherit",
  fontWeight: 800,
  padding: "10px 14px",
  width: "100%"
} satisfies React.CSSProperties

const linkedInButton = {
  ...plainButton,
  background: "#0a66c2",
  border: "1px solid #0a66c2",
  color: "#fff"
} satisfies React.CSSProperties

const textarea = {
  border: "1px solid #decfba",
  borderRadius: 12,
  boxSizing: "border-box",
  font: "inherit",
  fontSize: 13,
  padding: 10,
  width: "100%"
} satisfies React.CSSProperties

function statusLine(state: State): React.CSSProperties {
  return {
    color: state.kind === "error" ? "#8a2f1f" : state.kind === "done" ? "#2f6b1f" : "#5f5145",
    fontSize: 14,
    fontWeight: 800,
    margin: "14px 0 0",
    minHeight: 20
  }
}
