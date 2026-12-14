import { describe, expect, it } from "vitest"

import {
  buildImportPrompt,
  cleanImportResponse,
  IMPORTABLE_FIELD_IDS,
  importRequestSchema,
  mergeImportedFields,
  prepareImportText
} from "./profile-import"
import { isLinkedInProfileUrl } from "./profile-import-client"
import { createStarterProfile } from "./profile-storage"

describe("profile import", () => {
  it("only offers starter fields, not the startup section", () => {
    const ids = IMPORTABLE_FIELD_IDS.map((f) => f.id)
    expect(ids).toContain("personal-info-full-name")
    expect(ids).toContain("career-current-company")
    expect(ids.some((id) => id.startsWith("startup-"))).toBe(false)
  })

  it("drops unknown ids, empty values and duplicates", () => {
    const cleaned = cleanImportResponse({
      fields: [
        { id: "personal-info-full-name", value: " Ada Lovelace " },
        { id: "personal-info-full-name", value: "Other" },
        { id: "made-up", value: "x" },
        { id: "personal-info-email", value: "  " }
      ]
    })
    expect(cleaned.fields).toEqual([{ id: "personal-info-full-name", value: "Ada Lovelace" }])
    expect(cleanImportResponse("nonsense").fields).toEqual([])
  })

  it("fills empty fields and never overwrites typed ones", () => {
    const starter = createStarterProfile()
    starter.sections[0].fields[1].value = "typed@me.com" // Email
    const { profile, filled } = mergeImportedFields(starter, [
      { id: "personal-info-full-name", value: "Ada Lovelace" },
      { id: "personal-info-email", value: "other@x.com" }
    ])
    expect(filled).toBe(1)
    const personal = profile.sections[0].fields
    expect(personal.find((f) => f.id === "personal-info-full-name")?.value).toBe("Ada Lovelace")
    expect(personal.find((f) => f.id === "personal-info-email")?.value).toBe("typed@me.com")
  })

  it("accepts text or a PDF, not both or neither", () => {
    expect(importRequestSchema.safeParse({ source: "paste", text: "hello" }).success).toBe(true)
    expect(importRequestSchema.safeParse({ pdfBase64: "AAAA", source: "resume_pdf" }).success).toBe(true)
    expect(importRequestSchema.safeParse({ source: "paste" }).success).toBe(false)
    expect(
      importRequestSchema.safeParse({ pdfBase64: "AAAA", source: "paste", text: "hi" }).success
    ).toBe(false)
  })

  it("clips and tidies text, and names the source in the prompt", () => {
    expect(prepareImportText("a  \t b\n\n\n\nc")).toBe("a b\n\nc")
    expect(prepareImportText("x".repeat(50_000)).length).toBe(40_000)
    expect(buildImportPrompt("linkedin", "t")).toContain("LinkedIn")
    expect(buildImportPrompt("resume_pdf", "t")).toContain("resume")
  })

  it("tells a LinkedIn profile from the login wall", () => {
    expect(isLinkedInProfileUrl("https://www.linkedin.com/in/ada-lovelace/")).toBe(true)
    expect(isLinkedInProfileUrl("https://www.linkedin.com/authwall?trk=x")).toBe(false)
    expect(isLinkedInProfileUrl("https://www.linkedin.com/login")).toBe(false)
    expect(isLinkedInProfileUrl("https://evil-linkedin.com/in/x")).toBe(false)
    expect(isLinkedInProfileUrl(undefined)).toBe(false)
  })
})
