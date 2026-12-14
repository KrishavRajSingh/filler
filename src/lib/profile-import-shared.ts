// Zod-free part of the profile import, safe for extension pages (12-14: zod in
// the options bundle left the page blank).
import type { UserProfile } from "./fill-schemas"

export const IMPORT_SOURCES = ["resume_pdf", "linkedin", "paste"] as const
export type ImportSource = (typeof IMPORT_SOURCES)[number]

export const MAX_IMPORT_TEXT = 40_000
export const MAX_IMPORT_PDF_BYTES = 3_000_000

export type ImportedField = { id: string; value: string }
export type ImportResponse = { fields: ImportedField[] }

// Fills only empty fields, so an import never overwrites what the user typed.
export function mergeImportedFields(
  profile: UserProfile,
  fields: ImportedField[]
): { profile: UserProfile; filled: number } {
  const values = new Map(fields.map((f) => [f.id, f.value]))
  let filled = 0
  const sections = profile.sections.map((section) => ({
    ...section,
    fields: section.fields.map((field) => {
      const incoming = values.get(field.id)
      if (!incoming || field.value.trim()) return field
      filled += 1
      return { ...field, value: incoming }
    })
  }))
  return { profile: { sections }, filled }
}

