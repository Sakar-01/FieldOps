import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { POST as login } from "@/app/api/auth/login/route";
import { enforceRateLimit } from "@/lib/http/rate-limit";
import { request } from "../helpers/api";

describe("rate limiting", () => {
  // Limits apply only in production.
  beforeAll(() => {
    vi.stubEnv("NODE_ENV", "production");
  });
  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it("returns 429 on the 6th login attempt in a minute", async () => {
    const attempt = () =>
      login(
        request("/api/auth/login", {
          method: "POST",
          body: { email: "nobody@example.com", password: "wrong-password" },
          headers: { "x-forwarded-for": "203.0.113.7" },
        }),
        undefined,
      );

    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await attempt()).status);
    expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
    expect((await (await attempt()).json()).error.code).toBe("RATE_LIMITED");
  });

  it("counts each IP and email separately", async () => {
    for (let i = 0; i < 5; i++) await enforceRateLimit("login", "198.51.100.1:a@example.com");
    await expect(enforceRateLimit("login", "198.51.100.1:a@example.com")).rejects.toMatchObject({
      status: 429,
    });
    await expect(enforceRateLimit("login", "198.51.100.1:b@example.com")).resolves.toBeUndefined();
  });
});
