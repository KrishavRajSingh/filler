import { Agent } from "@mastra/core/agent"

// Turns a resume or the user's LinkedIn page text into profile fields.
// Same fallback list as the fill planner, so one retired model can't break setup.
export const profileImporterAgent = new Agent({
  id: "profile-importer",
  instructions: `
You copy facts from a person's resume or LinkedIn profile into profile fields.
- Only facts stated in the text. Never invent, never guess, never fill demographics.
- Return structured data matching the requested schema.
`,
  model: [
    {
      model: process.env.FILLER_MODEL ?? "openrouter/google/gemini-3.5-flash-lite",
      maxRetries: 1
    },
    { model: "openrouter/google/gemini-3.1-flash-lite", maxRetries: 1 },
    { model: "openrouter/openai/gpt-5.4-mini", maxRetries: 1 }
  ],
  name: "Profile Importer"
})
