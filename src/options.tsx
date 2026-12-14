import { useEffect, useRef, useState } from "react"

import { ProfileEditor } from "~components/profile-editor"
import { Onboarding } from "~components/onboarding"
import "~components/sheet.css"
import archivoUrl from "url:~assets/fonts/archivo-latin.woff2"
import type { UserProfile } from "~lib/fill-schemas"
import {
  createStarterProfile,
  getStoredProfile,
  saveStoredProfile
} from "~lib/profile-storage"

// Archivo is bundled: MV3 pages cannot load Google Fonts.
const archivo = new FontFace("Archivo", `url(${archivoUrl})`, { weight: "100 900" })
archivo.load().then((font) => document.fonts.add(font)).catch(() => undefined)

export default function OptionsPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [status, setStatus] = useState("Loading profile...")
  const [editorOpen, setEditorOpen] = useState(false)
  const saveQueueRef = useRef(Promise.resolve())

  useEffect(() => {
    getStoredProfile()
      .then((storedProfile) => {
        setProfile(storedProfile ?? createStarterProfile())
        setStatus("")
      })
      .catch(() => {
        setProfile(createStarterProfile())
        setStatus("Could not load saved profile. Started a fresh local profile.")
      })
  }, [])

  async function handleChange(nextProfile: UserProfile) {
    setProfile(nextProfile)
    setStatus("Saving...")

    const saveOperation = saveQueueRef.current.catch(() => undefined).then(async () => {
      await saveStoredProfile(nextProfile)
    })
    saveQueueRef.current = saveOperation

    try {
      await saveOperation
      setStatus("Saved locally")
    } catch {
      setStatus("Save failed. Reload the extension and try again.")
    }
  }

  if (!profile) {
    return <main style={{ padding: 24 }}>{status}</main>
  }

  return (
    <main className="sheet-page">
      {editorOpen ? (
        <div style={{ margin: "0 auto", maxWidth: 1080 }}>
          <header className="sheet-top" style={{ maxWidth: 1080 }}>
            <p className="sheet-logo">
              filler<span>.</span>
            </p>
            <button className="link" onClick={() => setEditorOpen(false)} style={{ color: "#fff" }} type="button">
              Back to your details
            </button>
          </header>
          <ProfileEditor onChange={handleChange} profile={profile} />
        </div>
      ) : (
        <Onboarding
          onChange={(p) => void handleChange(p)}
          onOpenEditor={() => setEditorOpen(true)}
          profile={profile}
        />
      )}
      {status && status !== "Saved locally" && status !== "Saving..." ? (
        <p className="status" data-kind="error" role="status" style={{ color: "#fff", margin: "16px auto", maxWidth: 720 }}>
          {status}
        </p>
      ) : null}
    </main>
  )
}
