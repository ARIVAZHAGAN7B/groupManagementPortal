process.env.NODE_ENV = process.env.NODE_ENV || "test";
process.env.PORT = process.env.PORT || "5000";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-key";
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1d";
process.env.DB_HOST = process.env.DB_HOST || "127.0.0.1";
process.env.DB_PORT = process.env.DB_PORT || "3306";
process.env.DB_USER = process.env.DB_USER || "root";
process.env.DB_PASSWORD = process.env.DB_PASSWORD || "test-password";
process.env.DB_NAME = process.env.DB_NAME || "group_management_portal";
process.env.DB_WAIT_FOR_CONNECTIONS = process.env.DB_WAIT_FOR_CONNECTIONS || "true";
process.env.DB_CONNECTION_LIMIT = process.env.DB_CONNECTION_LIMIT || "10";
process.env.DB_MAX_IDLE = process.env.DB_MAX_IDLE || "10";
process.env.DB_IDLE_TIMEOUT_MS = process.env.DB_IDLE_TIMEOUT_MS || "60000";
process.env.DB_QUEUE_LIMIT = process.env.DB_QUEUE_LIMIT || "0";
process.env.DB_ENABLE_KEEPALIVE = process.env.DB_ENABLE_KEEPALIVE || "true";
process.env.DB_KEEPALIVE_INITIAL_DELAY_MS = process.env.DB_KEEPALIVE_INITIAL_DELAY_MS || "0";
process.env.COOKIE_SAME_SITE = process.env.COOKIE_SAME_SITE || "lax";
process.env.COOKIE_SECURE = process.env.COOKIE_SECURE || "false";
process.env.PHASE_FINALIZER_CRON_ENABLED = "false";
process.env.PHASE_FINALIZER_CRON = "*/15 * * * * *";
process.env.HOLIDAY_CACHE_TTL_MS = "300000";
process.env.REDIS_URL = "";

const express = require("express");
const cookieParser = require("cookie-parser");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const env = require("../config/env");
const cacheService = require("../utils/cacheService");
const {
  clearMemoryBuckets,
  createRateLimiter,
  ipKeyGenerator,
  loginKeyGenerator,
  userOrIpKeyGenerator
} = require("../middlewares/rateLimit.middleware");

describe("rateLimit.middleware", () => {
  beforeEach(() => {
    clearMemoryBuckets();
    jest.restoreAllMocks();
    env.rateLimitEnabled = true;
  });

  test("allows requests up to max, sets rate limit headers, and returns 429 once exceeded", async () => {
    const app = express();
    app.use(
      "/limited",
      createRateLimiter({
        name: "unit-basic",
        windowMs: 60000,
        max: 2,
        keyGenerator: ipKeyGenerator,
        message: "Rate limit exceeded"
      }),
      (_req, res) => res.json({ ok: true })
    );

    const first = await request(app).get("/limited");
    expect(first.status).toBe(200);
    expect(first.headers["x-ratelimit-limit"]).toBe("2");
    expect(first.headers["x-ratelimit-remaining"]).toBe("1");

    const second = await request(app).get("/limited");
    expect(second.status).toBe(200);
    expect(second.headers["x-ratelimit-remaining"]).toBe("0");

    const third = await request(app).get("/limited");
    expect(third.status).toBe(429);
    expect(third.headers["retry-after"]).toBeTruthy();
    expect(third.body).toEqual({
      success: false,
      message: "Rate limit exceeded"
    });
  });

  test("keys authenticated users separately even behind a shared IP", async () => {
    const app = express();
    app.set("trust proxy", 1);
    app.use(cookieParser());
    app.use(
      "/user-limited",
      createRateLimiter({
        name: "unit-user",
        windowMs: 60000,
        max: 1,
        keyGenerator: userOrIpKeyGenerator
      }),
      (_req, res) => res.json({ ok: true })
    );

    const cookieUser1 = `token=${jwt.sign({ userId: "U-1", role: "STUDENT" }, env.jwtSecret, { expiresIn: "1h" })}`;
    const cookieUser2 = `token=${jwt.sign({ userId: "U-2", role: "STUDENT" }, env.jwtSecret, { expiresIn: "1h" })}`;

    const u1First = await request(app)
      .get("/user-limited")
      .set("X-Forwarded-For", "198.51.100.10")
      .set("Cookie", [cookieUser1]);
    expect(u1First.status).toBe(200);

    const u1Second = await request(app)
      .get("/user-limited")
      .set("X-Forwarded-For", "198.51.100.10")
      .set("Cookie", [cookieUser1]);
    expect(u1Second.status).toBe(429);

    const u2First = await request(app)
      .get("/user-limited")
      .set("X-Forwarded-For", "198.51.100.10")
      .set("Cookie", [cookieUser2]);
    expect(u2First.status).toBe(200);
  });

  test("loginKeyGenerator isolates buckets by IP and normalized email", () => {
    const reqA = { ip: "::ffff:203.0.113.5", body: { email: "  Alice@Example.com " } };
    const reqB = { ip: "::ffff:203.0.113.5", body: { email: "bob@example.com" } };

    expect(loginKeyGenerator(reqA)).toBe("ip:203.0.113.5:email:alice@example.com");
    expect(loginKeyGenerator(reqB)).toBe("ip:203.0.113.5:email:bob@example.com");
  });

  test("uses Redis eval when Redis client is available and fails open on Redis errors", async () => {
    const mockEval = jest
      .fn()
      .mockResolvedValueOnce([1, 60000])
      .mockResolvedValueOnce([2, 59000])
      .mockRejectedValueOnce(new Error("Redis timeout"));

    jest.spyOn(cacheService, "getRedisClient").mockReturnValue({ eval: mockEval });

    const app = express();
    app.use(
      "/redis-limited",
      createRateLimiter({
        name: "unit-redis",
        windowMs: 60000,
        max: 1
      }),
      (_req, res) => res.json({ ok: true })
    );

    const allowed = await request(app).get("/redis-limited");
    expect(allowed.status).toBe(200);
    expect(mockEval).toHaveBeenCalledTimes(1);

    const blocked = await request(app).get("/redis-limited");
    expect(blocked.status).toBe(429);
    expect(mockEval).toHaveBeenCalledTimes(2);

    const failOpen = await request(app).get("/redis-limited");
    expect(failOpen.status).toBe(200);
    expect(mockEval).toHaveBeenCalledTimes(3);
  });
});
