import Head from "next/head"
import { useState, type FormEvent } from "react"

// Practice form the extension opens after setup (12-14), so a new user sees a
// first fill within a minute. Nothing here is sent anywhere.
export default function TryPage() {
  const [sent, setSent] = useState(false)

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSent(true)
  }

  return (
    <>
      <Head>
        <title>Practice form · Filler</title>
        <meta content="noindex" name="robots" />
      </Head>
      <main className="try-page">
        <header className="try-top">
          <a className="try-logo" href="/">
            filler<span>.</span>
          </a>
          <h1>Practice application</h1>
          <p>
            A pretend job form to try Filler on. Click the Filler icon in your toolbar, then Fill
            this form. Nothing you enter here is sent.
          </p>
        </header>

        <form className="try-card" onSubmit={onSubmit}>
          <div className="try-band">
            <strong>Junior Product Designer</strong>
            <span>Tidewater Studio, Austin, TX</span>
          </div>
          <div className="try-grid">
            <Field id="full_name" label="Full name" />
            <Field id="email" label="Email" type="email" />
            <Field id="phone" label="Phone" type="tel" />
            <Field id="location" label="Where are you based?" />
            <Field id="linkedin" label="LinkedIn profile" type="url" />
            <Field id="portfolio" label="Portfolio or website" type="url" />
            <Field id="current_company" label="Where do you work now?" />
            <Field id="current_title" label="Current job title" />
            <Field id="school" label="College or university" />
            <Field id="grad_year" label="What year did you finish college?" />
            <div className="try-field">
              <label htmlFor="work_auth">Are you legally authorized to work in the US?</label>
              <select defaultValue="" id="work_auth" name="work_auth">
                <option disabled value="">
                  Select…
                </option>
                <option>Yes</option>
                <option>No</option>
              </select>
            </div>
            <Field id="skills" label="Top skills" />
            <div className="try-field try-wide">
              <label htmlFor="project">Tell us about a project you're proud of</label>
              <textarea id="project" name="project" rows={4} />
            </div>
            <div className="try-field try-wide">
              <label htmlFor="resume">Resume</label>
              <input id="resume" name="resume" type="file" />
            </div>
          </div>
          <div className="try-foot">
            <button type="submit">Submit application</button>
            <span>{sent ? "Practice only, nothing was sent." : "Filler never clicks this. You do."}</span>
          </div>
        </form>
      </main>
      <style global jsx>{`
        body { margin: 0; background: #0e7c57; }
        .try-page {
          min-height: 100vh;
          padding: 36px 20px 64px;
          font-family: var(--sheet-font), system-ui, sans-serif;
          color: #24262b;
        }
        .try-top { max-width: 820px; margin: 0 auto 20px; color: #fff; }
        .try-logo { color: #fff; font-size: 26px; font-weight: 800; text-decoration: none; letter-spacing: -0.02em; }
        .try-logo span { color: #ffc629; }
        .try-top h1 { font-size: clamp(30px, 4vw, 44px); line-height: 1.05; margin: 18px 0 8px; letter-spacing: -0.015em; }
        .try-top p { margin: 0; font-size: 17px; line-height: 1.5; color: #e9f6ee; max-width: 62ch; }
        .try-card { max-width: 820px; margin: 0 auto; background: #f8fbf7; border-radius: 10px; overflow: hidden; }
        .try-band { background: #d9f1e2; border-bottom: 2px solid #0e7c57; padding: 14px 24px; display: flex; gap: 12px; align-items: baseline; flex-wrap: wrap; }
        .try-band strong { font-size: 18px; }
        .try-band span { color: #4a4f57; font-size: 14px; }
        .try-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 22px; padding: 22px 24px; }
        .try-field label { display: block; font-size: 14px; font-weight: 600; margin-bottom: 6px; }
        .try-field input, .try-field select, .try-field textarea {
          width: 100%; box-sizing: border-box; font: inherit; font-size: 15px; color: #24262b;
          background: #fff; border: 1px solid #a9d9bf; border-radius: 5px; padding: 9px 11px;
        }
        .try-field input:focus, .try-field select:focus, .try-field textarea:focus { outline: 3px solid #ffc629; outline-offset: 1px; }
        .try-wide { grid-column: 1 / -1; }
        .try-foot { display: flex; gap: 16px; align-items: center; padding: 0 24px 24px; flex-wrap: wrap; }
        .try-foot button { font: inherit; font-weight: 700; background: #24262b; color: #fff; border: 0; border-radius: 6px; padding: 11px 16px; cursor: pointer; }
        .try-foot span { font-size: 14px; color: #4a4f57; }
        @media (max-width: 640px) { .try-grid { grid-template-columns: 1fr; } }
      `}</style>
    </>
  )
}

function Field({ id, label, type = "text" }: { id: string; label: string; type?: string }) {
  return (
    <div className="try-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} name={id} type={type} />
    </div>
  )
}
