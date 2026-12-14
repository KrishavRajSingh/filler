import type { NextApiRequest, NextApiResponse } from "next"

import {
  buildImportPrompt,
  cleanImportResponse,
  importRequestSchema,
  importResponseSchema,
  prepareImportText,
  type ImportResponse
} from "~lib/profile-import"
import { mastra } from "~mastra"

export const config = {
  api: { bodyParser: { sizeLimit: "4.4mb" } },
  maxDuration: 60
}

type ImportApiError = { error: string }

async function pdfToText(base64: string): Promise<string> {
  const { extractText, getDocumentProxy } = await import("unpdf")
  const pdf = await getDocumentProxy(new Uint8Array(Buffer.from(base64, "base64")))
  const { text } = await extractText(pdf, { mergePages: true })
  return text
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ImportResponse | ImportApiError>
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST")
    res.status(405).json({ error: "Method not allowed" })
    return
  }

  const parsed = importRequestSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid import request" })
    return
  }

  let raw = parsed.data.text ?? ""
  if (parsed.data.pdfBase64) {
    try {
      raw = await pdfToText(parsed.data.pdfBase64)
    } catch {
      res.status(422).json({ error: "Could not read that PDF" })
      return
    }
  }

  const text = prepareImportText(raw)
  if (text.length < 40) {
    res.status(422).json({
      error: parsed.data.pdfBase64
        ? "That PDF has no readable text (is it a scan?). Paste the text instead."
        : "Not enough text to import"
    })
    return
  }

  try {
    const agent = mastra.getAgentById("profile-importer")
    const response = await agent.generate(buildImportPrompt(parsed.data.source, text), {
      structuredOutput: { schema: importResponseSchema }
    })
    res.status(200).json(cleanImportResponse(response.object))
  } catch (error) {
    console.error("[filler] profile import failed", error)
    res.status(500).json({ error: "Import failed" })
  }
}
