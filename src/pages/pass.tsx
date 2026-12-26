import { useRouter } from "next/router"

import { InstallCta } from "~components/landing/install-cta"
import { LandingBrand } from "~components/landing/landing-brand"
import { PageHead } from "~components/landing/page-head"
import { trackEvent } from "~lib/analytics"

const PASS_DESCRIPTION =
  "Filler Pass: unlimited form fills for 30 days. $9 paid once, never auto-renews. Filler is free to start: 20 fills, then 5 a week."

const CHECKOUT_URL =
  "https://buy.polar.sh/polar_cl_OrZRMW1U74xBG4wkuwt2zUFWrSJlpbiqSko2p3ohqR4"

export default function PassPage() {
  const router = useRouter()
  // Only the popup in 0.0.14+ links here with from=limit. Older versions have
  // no place to paste a key, so everyone else is sent to the free install.
  const canBuy = router.query.from === "limit"

  return (
    <>
      <PageHead description={PASS_DESCRIPTION} path="/pass" title="Filler Pass" />
      <main className="landing landing-doc">
        <article className="landing-inner">
          <nav
            aria-label="Main navigation"
            className="landing-nav landing-nav-compact">
            <LandingBrand />
          </nav>

          <header className="landing-doc-header">
            <p className="landing-section-tag">[●] Filler Pass</p>
            <h1 className="landing-doc-title">Unlimited fills for 30 days.</h1>
            <p className="landing-pass-lead">
              Filler is free for your first 20 fills, then 5 a week. If you fill
              forms all day, the pass takes the limit off.
            </p>
          </header>

          <section className="landing-doc-section">
            <h2>$9, paid once</h2>
            <p>
              It never auto-renews, so nothing charges you later. Not happy with
              it? You get a full refund.
            </p>
            {canBuy ? (
              <a
                className="landing-btn landing-pass-buy"
                href={CHECKOUT_URL}
                onClick={() => trackEvent("pass_buy_click", { from: "limit" })}>
                Get the pass for $9
              </a>
            ) : (
              <>
                <p>
                  Start with the free fills. When you run low, the Filler popup
                  shows a button to get the pass.
                </p>
                <InstallCta label="Add to Chrome" location="pass" />
              </>
            )}
          </section>

          <section className="landing-doc-section">
            <h2>How to turn it on</h2>
            <p>
              After you pay you get a key, on screen and by email. Click the
              Filler icon in Chrome, paste the key and press Use key.
            </p>
          </section>
        </article>
      </main>
    </>
  )
}
