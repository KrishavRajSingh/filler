import type { ReactNode } from "react"

import { InstallCta } from "~components/landing/install-cta"
import { trackEvent } from "~lib/analytics"

const FREE_START_FILLS = 20

/** Points of a 14-tooth seal, as a CSS polygon. */
const SEAL = `polygon(${Array.from({ length: 56 }, (_, i) => {
  const angle = (i / 56) * Math.PI * 2
  const radius = 46 + 4 * Math.cos(angle * 14)
  return `${(50 + radius * Math.cos(angle)).toFixed(2)}% ${(50 + radius * Math.sin(angle)).toFixed(2)}%`
}).join(",")})`

export function Sticker({
  children,
  className,
  tone
}: {
  children: ReactNode
  className?: string
  tone: "pencil" | "eraser"
}) {
  return (
    <span
      className={`home-sticker is-${tone} ${className ?? ""}`}
      style={{ clipPath: SEAL }}>
      {children}
    </span>
  )
}

/** Scraps of three different forms, all answered from one profile. */
export function HeroCards() {
  return (
    <div aria-hidden="true" className="home-cards">
      <div className="home-scrap is-blue">
        <span>When did you finish college?</span>
        <b>2024</b>
      </div>
      <div className="home-scrap is-paper">
        <span>Current company</span>
        <b>Northwind Labs</b>
        <span>Best email to reach you</span>
        <b>jordan.reyes@example.com</b>
      </div>
      <div className="home-scrap is-pink">
        <span>Tell us about a project you&apos;re proud of</span>
        <b>I redesigned the checkout at Northwind Labs.</b>
      </div>
      <Sticker className="home-cards-sticker" tone="pencil">
        8 boxes in 3 seconds
      </Sticker>
    </div>
  )
}

const FORMS = [
  {
    answer: "Northwind Labs",
    asks: "Where do you work now?",
    form: "Job application",
    saved: "Company",
    tone: "blue"
  },
  {
    answer: "2024",
    asks: "What year did you finish college?",
    form: "Google Form",
    saved: "Graduation year",
    tone: "pink"
  },
  {
    answer: "(512) 555-0142",
    asks: "Best number to reach you on the day",
    form: "Event sign-up",
    saved: "Phone",
    tone: "yellow"
  },
  {
    answer: "linkedin.com/in/jordanreyes",
    asks: "Where can we see your work history?",
    form: "Waitlist",
    saved: "LinkedIn",
    tone: "green"
  }
] as const

export function AnyForm() {
  return (
    <section className="home-any">
      <div className="sheet-inner">
        <h2>Every form asks it differently. Filler reads the question.</h2>
        <ul className="home-any-cards">
          {FORMS.map((item) => (
            <li className={`home-any-card is-${item.tone}`} key={item.form}>
              <h3>{item.form}</h3>
              <p className="home-any-asks">{item.asks}</p>
              <p className="home-any-answer">{item.answer}</p>
              <p className="home-any-saved">
                <i aria-hidden="true" /> From {item.saved} in your profile
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function Pricing() {
  return (
    <section className="home-price" id="price">
      <div className="sheet-inner home-price-inner">
        <div>
          <h2>20 fills free. Then 5 a week.</h2>
          <div aria-hidden="true" className="home-price-bubbles">
            {Array.from({ length: FREE_START_FILLS }, (_, i) => (
              <span key={i}>{i + 1}</span>
            ))}
          </div>
          <InstallCta
            className="sheet-cta"
            label="Add to Chrome, free to start"
            location="pricing"
          />
        </div>
        <a
          className="home-ticket"
          href="/pass?from=pricing"
          onClick={() => trackEvent("pass_click", { location: "pricing" })}>
          <span className="home-ticket-name">Filler Pass</span>
          <span className="home-ticket-price">$9</span>
          <span className="home-ticket-terms">
            Unlimited fills for 30 days. Paid once, never renews.
          </span>
          <span className="home-ticket-more">See the pass</span>
        </a>
      </div>
    </section>
  )
}
