import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  activatePass,
  allowanceFor,
  getFillAllowance,
  PASS_KEY,
  QUOTA_KEY,
  quotaAfterFill,
  recordQuotaFill,
  type FillQuota
} from "./fill-quota"

const DAY = 86_400_000
const NOW = 1_800_000_000_000

describe("free fill quota", () => {
  it("gives 20 fills, then 5 a week, then resets after 7 days", () => {
    let quota: FillQuota | undefined
    let fills = 0
    while (allowanceFor(quota, undefined, NOW).left > 0) {
      quota = quotaAfterFill(quota, NOW)
      fills++
    }
    expect(fills).toBe(25)
    expect(allowanceFor(quota, undefined, NOW + 6 * DAY).left).toBe(0)
    expect(allowanceFor(quota, undefined, NOW).resetsAt).toBe(NOW + 7 * DAY)
    expect(allowanceFor(quota, undefined, NOW + 7 * DAY).left).toBe(5)
    quota = quotaAfterFill(quota, NOW + 7 * DAY)
    expect(allowanceFor(quota, undefined, NOW + 7 * DAY).left).toBe(4)
  })

  it("has no limit with a pass until it expires", () => {
    const quota = { used: 25, weekStart: NOW, weekUsed: 5 }
    const pass = { expiresAt: NOW + DAY, key: "k" }
    expect(allowanceFor(quota, pass, NOW).left).toBe(Infinity)
    expect(allowanceFor(quota, pass, NOW + DAY).left).toBe(0)
  })
})

describe("stored quota and pass", () => {
  let store: Record<string, any>
  beforeEach(() => {
    store = {}
    vi.stubGlobal("chrome", {
      storage: {
        local: {
          get: async () => ({ ...store }),
          set: async (values: object) => void Object.assign(store, values)
        }
      }
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  function polarAnswers(status: number, body: object) {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })))
  }

  it("counts free fills but not pass fills", async () => {
    await recordQuotaFill()
    expect((await getFillAllowance()).left).toBe(19)
    store[PASS_KEY] = { expiresAt: Date.now() + DAY, key: "k" }
    await recordQuotaFill()
    expect(store[QUOTA_KEY].used).toBe(1)
  })

  it("stores a granted key", async () => {
    polarAnswers(200, {
      expires_at: new Date(Date.now() + 30 * DAY).toISOString(),
      status: "granted"
    })
    expect(await activatePass("  FILLER-1 ")).toEqual({ ok: true })
    expect(store[PASS_KEY].key).toBe("FILLER-1")
    expect((await getFillAllowance()).left).toBe(Infinity)
  })

  it("tries again after a server error", async () => {
    const granted = {
      expires_at: new Date(Date.now() + DAY).toISOString(),
      status: "granted"
    }
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(new Response("", { status: 520 }))
        .mockResolvedValueOnce(new Response(JSON.stringify(granted)))
    )
    expect((await activatePass("x")).ok).toBe(true)
  })

  it.each([
    [404, {}],
    [500, {}],
    [200, { expires_at: "2020-01-01T00:00:00Z", status: "granted" }],
    [200, { expires_at: null, status: "granted" }],
    [200, { expires_at: "2099-01-01T00:00:00Z", status: "revoked" }]
  ])("rejects a bad key (%s %j)", async (status, body) => {
    polarAnswers(status, body)
    expect((await activatePass("x")).ok).toBe(false)
    expect(store[PASS_KEY]).toBeUndefined()
  })
})
