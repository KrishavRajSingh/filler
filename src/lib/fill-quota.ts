// Free fills: the first 20, then 5 a week. The Filler Pass (a Polar license key)
// removes the limit until it expires. Everything lives in chrome.storage.local.
export const FREE_START_FILLS = 20
export const FREE_WEEKLY_FILLS = 5
export const QUOTA_KEY = "fillQuota"
export const PASS_KEY = "fillerPass"

const WEEK_MS = 7 * 86_400_000
const POLAR_VALIDATE_URL =
  "https://api.polar.sh/v1/customer-portal/license-keys/validate"
// Public id of the Polar organization that sells the pass, not a secret.
const POLAR_ORGANIZATION_ID = "2c629405-a774-4bd7-a350-be5f2d536608"

export type FillQuota = { used: number; weekStart?: number; weekUsed: number }
export type FillerPass = { expiresAt: number; key: string }
export type FillAllowance = {
  left: number
  passUntil?: number
  resetsAt?: number
  weekly: boolean
}

const EMPTY_QUOTA: FillQuota = { used: 0, weekUsed: 0 }

function currentWeek(quota: FillQuota, now: number): FillQuota {
  return quota.weekStart !== undefined && now - quota.weekStart < WEEK_MS
    ? quota
    : { used: quota.used, weekUsed: 0 }
}

export function allowanceFor(
  quota: FillQuota = EMPTY_QUOTA,
  pass?: FillerPass,
  now = Date.now()
): FillAllowance {
  if (pass && pass.expiresAt > now) {
    return { left: Infinity, passUntil: pass.expiresAt, weekly: false }
  }
  if (quota.used < FREE_START_FILLS) {
    return { left: FREE_START_FILLS - quota.used, weekly: false }
  }
  const week = currentWeek(quota, now)
  return {
    left: Math.max(0, FREE_WEEKLY_FILLS - week.weekUsed),
    resetsAt: week.weekStart === undefined ? undefined : week.weekStart + WEEK_MS,
    weekly: true
  }
}

export function quotaAfterFill(
  quota: FillQuota = EMPTY_QUOTA,
  now = Date.now()
): FillQuota {
  if (quota.used < FREE_START_FILLS) return { ...quota, used: quota.used + 1 }
  const week = currentWeek(quota, now)
  return {
    used: quota.used + 1,
    weekStart: week.weekStart ?? now,
    weekUsed: week.weekUsed + 1
  }
}

export async function getFillAllowance(): Promise<FillAllowance> {
  const stored = await chrome.storage.local.get([QUOTA_KEY, PASS_KEY])
  return allowanceFor(stored[QUOTA_KEY], stored[PASS_KEY])
}

export async function recordQuotaFill(): Promise<void> {
  const stored = await chrome.storage.local.get([QUOTA_KEY, PASS_KEY])
  // Fills made with a pass don't use up free ones.
  if (allowanceFor(stored[QUOTA_KEY], stored[PASS_KEY]).passUntil) return
  await chrome.storage.local.set({ [QUOTA_KEY]: quotaAfterFill(stored[QUOTA_KEY]) })
}

function validateKey(key: string): Promise<Response> {
  return fetch(POLAR_VALIDATE_URL, {
    body: JSON.stringify({ key, organization_id: POLAR_ORGANIZATION_ID }),
    headers: { "Content-Type": "application/json" },
    method: "POST"
  })
}

export type ActivateResult = { ok: true } | { message: string; ok: false }

export async function activatePass(rawKey: string): Promise<ActivateResult> {
  const key = rawKey.trim()
  if (!key) return { message: "Paste the key from your receipt.", ok: false }

  let response: Response
  try {
    response = await validateKey(key)
    // Polar now and then answers 520; one more try usually works.
    if (response.status >= 500) response = await validateKey(key)
  } catch {
    return { message: "Could not check the key. Try again.", ok: false }
  }
  if (response.status === 404 || response.status === 422) {
    return { message: "That key was not found, or it has expired.", ok: false }
  }
  if (!response.ok) {
    return { message: "Could not check the key. Try again.", ok: false }
  }

  const body = await response.json()
  const expiresAt = Date.parse(body.expires_at ?? "")
  if (body.status !== "granted" || !(expiresAt > Date.now())) {
    return { message: "That key has expired.", ok: false }
  }
  await chrome.storage.local.set({
    [PASS_KEY]: { expiresAt, key } satisfies FillerPass
  })
  return { ok: true }
}
