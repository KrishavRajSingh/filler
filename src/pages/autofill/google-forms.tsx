import type { ReactNode } from "react"

import { InstallCta } from "~components/landing/install-cta"
import { LandingBrand } from "~components/landing/landing-brand"
import { PageHead } from "~components/landing/page-head"
import { absoluteUrl, DEFAULT_SITE_URL } from "~lib/site"

const PATH = "/autofill/google-forms"
const TITLE = "How to autofill Google Forms in Chrome (tested on 3 real forms)"
const DESCRIPTION =
  "Autofill Google Forms from a profile you save once. We tested Filler on three public Google Forms: see what it filled, what it left blank, and the free ways to do it without an extension."
const TESTED = "2026-12-27"

const RESULTS = [
  {
    filled: 11,
    guesses: 2,
    form: "Conference vendor form, first page",
    left: "Address line 2 and one yes/no question",
    worked: "Split one saved address into street, city, state, zip and country"
  },
  {
    filled: 8,
    guesses: 3,
    form: "Volunteer group sign-up",
    left: "Program choices, dates and the payment question",
    worked: "Picked the group type and filled the leader's contact details"
  },
  {
    filled: 4,
    guesses: 0,
    form: "Conference registration in English and Spanish",
    left: "Role, transport, diet, emergency contact and age",
    worked: "Split the full name into first and last name"
  }
] as const

const FAQS = [
  {
    question: "Why doesn't Chrome autofill work on many Google Forms?",
    answer:
      "Chrome's autofill mostly relies on how a page labels its boxes in code. Google Forms questions are written by whoever made the form, so a box can be called \"Vendor Representative (First and Last Name)\" and Chrome may offer nothing. Filler reads the question text instead."
  },
  {
    question: "Can Filler fill multiple choice and checkboxes?",
    answer:
      "Yes, when your profile answers the question. It leaves choices only you can make, such as dates, programs or yes/no agreements."
  },
  {
    question: "Can it send the same Google Form hundreds of times, or fill it from a spreadsheet?",
    answer:
      "No. Filler fills the form you have open, once per click, and never presses Submit. It isn't a bot for bulk responses."
  },
  {
    question: "Does it work on iPhone or Android?",
    answer: "No. Filler is an extension for Chrome on a computer."
  },
  {
    question: "Is it free?",
    answer:
      "The first 20 fills are free, then 5 a week, with no account. Unlimited fills are $9 for 30 days, paid once."
  }
] as const

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      headline: TITLE,
      description: DESCRIPTION,
      url: absoluteUrl(PATH),
      datePublished: TESTED,
      dateModified: TESTED,
      image: absoluteUrl("/demo/google-forms-filled.png"),
      publisher: { "@type": "Organization", name: "Filler", url: DEFAULT_SITE_URL }
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer }
      }))
    }
  ]
}

export default function GoogleFormsAutofillPage() {
  return (
    <>
      <PageHead description={DESCRIPTION} jsonLd={JSON_LD} path={PATH} title={TITLE} />
      <main className="landing landing-doc">
        <article className="landing-inner landing-guide">
          <nav aria-label="Main navigation" className="landing-nav landing-nav-compact">
            <LandingBrand />
          </nav>

          <header className="landing-doc-header">
            <h1 className="landing-doc-title">How to autofill Google Forms</h1>
            <p className="landing-doc-updated">Tested on 3 public Google Forms: December 27, 2026</p>
          </header>

          <div className="landing-doc-section">
            <p>
              Save your details once in Filler, open the Google Form, and click{" "}
              <strong>Fill this form</strong>. It reads each question and fills what
              it knows. You check the answers and press Submit yourself.
            </p>
          </div>

          <aside className="landing-doc-section landing-guide-cta">
            <h2>Fill your next Google Form in one click</h2>
            <p>You check every answer and submit it yourself.</p>
            <InstallCta
              className="landing-btn"
              location="ats-guide"
              showMeta
              trackData={{ page: "google-forms" }}
            />
          </aside>

          <Section title="What it filled on three real forms">
            <p>
              We ran Filler with a made-up person on three public forms we didn&apos;t
              write. Nothing was submitted.
            </p>
            <ul className="landing-guide-list">
              {RESULTS.map((row) => (
                <li key={row.form}>
                  <strong>
                    {row.form}: {row.filled} filled, {row.guesses} of them
                    guesses to check.
                  </strong>{" "}
                  {row.worked}. Left for you: {row.left}.
                </li>
              ))}
            </ul>
            <img
              alt="A Google Form with street, city, state and zip code filled in by Filler, and the country outlined in orange with the tag Guess: check this"
              height={898}
              loading="lazy"
              src="/demo/google-forms-filled.png"
              style={{ height: "auto", marginTop: 20, maxWidth: 520, width: "100%" }}
              width={654}
            />
            <p>
              Orange means a guess. The saved address had no country, so Filler put
              United States and marked it. Check those before you submit.
            </p>
          </Section>

          <Section title="How to set it up">
            <ol className="landing-guide-list">
              <li>Add Filler to Chrome. The setup page opens.</li>
              <li>Upload your resume, or type your name, email, phone, address and school or work.</li>
              <li>Open the Google Form, click the Filler icon, then Fill this form.</li>
              <li>Check the answers, add what&apos;s missing, and submit.</li>
              <li>If the form has more pages, click Next and fill again.</li>
            </ol>
          </Section>

          <Section title="Ways to do it without an extension">
            <ul className="landing-guide-list">
              <li>
                <strong>Chrome&apos;s own autofill.</strong> Save your address in Chrome
                settings under Autofill and passwords. It&apos;s enough for a simple name
                and email form.
              </li>
              <li>
                <strong>A pre-filled link, if you own the form.</strong> In the form
                editor open the three-dot menu, choose Get pre-filled link, type the
                answers and share that link. People open the form with those answers
                already in.
              </li>
            </ul>
          </Section>

          <Section title="Questions">
            {FAQS.map((faq) => (
              <details key={faq.question}>
                <summary>
                  <strong>{faq.question}</strong>
                </summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </Section>

          <Section title="Other forms">
            <ul className="landing-guide-list">
              <li>
                <a href="/job-application-autofill">Job application autofill</a>
              </li>
              <li>
                <a href="/blog/how-to-fill-forms-faster">How to fill forms faster</a>
              </li>
            </ul>
            <p>Filler is not affiliated with Google.</p>
          </Section>
        </article>
      </main>
    </>
  )
}

function Section({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section className="landing-doc-section">
      <h2>{title}</h2>
      {children}
    </section>
  )
}
