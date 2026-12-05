// Random install id, so fills and the uninstall page can be joined in Umami.
// It is never tied to profile data and lives only in chrome.storage.local.
export const ANON_ID_KEY = "anonId"

export async function getAnonId(): Promise<string> {
  const stored = await chrome.storage.local.get(ANON_ID_KEY)
  const existing = stored[ANON_ID_KEY]
  if (typeof existing === "string" && existing) return existing

  const id = crypto.randomUUID()
  await chrome.storage.local.set({ [ANON_ID_KEY]: id })
  return id
}
