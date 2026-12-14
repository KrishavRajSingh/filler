// Server side of the quick start (12-14): most uninstalls left within minutes with 0 fills, at the
// empty 35-field profile. Import a resume or LinkedIn profile instead, so the
// first fill can happen right away.
import { z } from "zod"

import {
  IMPORT_SOURCES,
  MAX_IMPORT_PDF_BYTES,
  MAX_IMPORT_TEXT,
  type ImportSource
} from "./profile-import-shared"
import { createStarterProfile } from "./profile-storage"


export const importRequestSchema = z
  .object({
    source: z.enum(IMPORT_SOURCES),
    text: z.string().max(MAX_IMPORT_TEXT * 2).optional(),
    pdfBase64: z
      .string()
      .max(Math.ceil((MAX_IMPORT_PDF_BYTES * 4) / 3) + 8)
      .optional()
  })
  .refine((r) => Boolean(r.text?.trim()) !== Boolean(r.pdfBase64), {
    message: "Send text or a PDF"
  })
export type ImportRequest = z.infer<typeof importRequestSchema>

// Starter field ids the importer may fill (see createStarterProfile).
export const IMPORTABLE_FIELD_IDS = createStarterProfile()
  .sections.filter((s) => s.id !== "startup")
  .flatMap((s) => s.fields.map((f) => ({ id: f.id, label: `${s.title} > ${f.label}` })))

export const importResponseSchema = z.object({
  fields: z.array(
    z.object({
      id: z.string(),
      value: z.string()
    })
  )
})
export type ImportResponse = z.infer<typeof importResponseSchema>

const allowedIds = new Set(IMPORTABLE_FIELD_IDS.map((f) => f.id))

export function cleanImportResponse(value: unknown): ImportResponse {
  const parsed = importResponseSchema.safeParse(value)
  if (!parsed.success) return { fields: [] }
  const seen = new Set<string>()
  return {
    fields: parsed.data.fields
      .map((f) => ({ id: f.id, value: f.value.trim().slice(0, 4000) }))
      .filter((f) => {
        if (!allowedIds.has(f.id) || !f.value || seen.has(f.id)) return false
        seen.add(f.id)
        return true
      })
  }
}

// Clip text before it goes to the model; trims LinkedIn page chrome too.
export function prepareImportText(text: string): string {
  return text
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_IMPORT_TEXT)
}

export function buildImportPrompt(source: ImportSource, text: string): string {
  const what =
    source === "linkedin"
      ? "the visible text of the user's own LinkedIn profile page (ignore menus, ads, 'People also viewed' and other people's names)"
      : "the user's resume"
  return `Below is ${what}. Fill the profile fields from it.

Return {"fields":[{"id","value"}]} using only these ids:
${IMPORTABLE_FIELD_IDS.map((f) => `- ${f.id}: ${f.label}`).join("\n")}

Rules:
- Copy facts exactly as written. Never invent or guess. Leave out any field the text does not state.
- Current role/company = the most recent position marked current or "Present".
- Previous companies/roles: comma-separated, newest first.
- Skills, technologies: comma-separated.
- Years of experience only when stated or clear from dated positions; a number like "5".
- LinkedIn/GitHub/Website: full URLs when present.
- Project descriptions: one short line per project.
- Other facts: certifications, languages, awards, in one short line each.

Text:
"""
${text}
"""`
}

export { mergeImportedFields } from "./profile-import-shared"
