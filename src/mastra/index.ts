import { Mastra } from "@mastra/core"

import { fillPlannerAgent } from "./agents/fill-planner"
import { profileImporterAgent } from "./agents/profile-importer"

export const mastra = new Mastra({
  agents: { fillPlannerAgent, profileImporterAgent }
})
