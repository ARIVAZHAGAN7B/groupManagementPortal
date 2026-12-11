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
process.env.GEMINI_API_KEY = "";

jest.mock("uuid", () => ({
  v4: jest.fn(() => "00000000-0000-4000-8000-000000000000")
}));

jest.mock("../config/db", () => ({
  query: jest.fn(),
  execute: jest.fn(),
  getConnection: jest.fn(),
  getPoolMetrics: jest.fn(() => ({
    connection_limit: 10,
    total_connections: 0,
    active_connections: 0,
    idle_connections: 0,
    queued_requests: 0,
    wait_for_connections: true
  })),
  end: jest.fn()
}));

const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../app");
const db = require("../config/db");
const env = require("../config/env");
const { clearMemoryBuckets } = require("../middlewares/rateLimit.middleware");

const signCookie = (payload) => {
  const token = jwt.sign(payload, env.jwtSecret, { expiresIn: "1h" });
  return `token=${token}`;
};

describe("API Rate Limiting Integration", () => {
  beforeEach(() => {
    clearMemoryBuckets();
    jest.clearAllMocks();
    db.query.mockResolvedValue([[]]);
    env.rateLimitEnabled = true;
  });

  test("enforces Tier 1 login account limit (10 / 15m) on POST /api/auth/login while isolating emails", async () => {
    for (let i = 0; i < 10; i++) {
      const res = await request(app)
        .post("/api/auth/login")
        .set("X-Forwarded-For", "198.51.100.20")
        .send({ email: "student1@example.com", password: "wrong" });
      expect(res.status).toBe(401);
      expect(res.headers["x-ratelimit-limit"]).toBe("10");
    }

    const blocked = await request(app)
      .post("/api/auth/login")
      .set("X-Forwarded-For", "198.51.100.20")
      .send({ email: "student1@example.com", password: "wrong" });
    expect(blocked.status).toBe(429);
    expect(blocked.body.success).toBe(false);

    const otherEmail = await request(app)
      .post("/api/auth/login")
      .set("X-Forwarded-For", "198.51.100.20")
      .send({ email: "student2@example.com", password: "wrong" });
    expect(otherEmail.status).toBe(401);
  });

  test("enforces Tier 1 support AI chat limit (15 / min) per userId", async () => {
    const user1Cookie = signCookie({ userId: "RL-USR-1", role: "STUDENT", name: "User 1" });
    const user2Cookie = signCookie({ userId: "RL-USR-2", role: "STUDENT", name: "User 2" });

    for (let i = 0; i < 15; i++) {
      const res = await request(app)
        .post("/api/support/chat")
        .set("Cookie", [user1Cookie])
        .send({ message: "   " });
      expect(res.status).toBe(400);
      expect(res.headers["x-ratelimit-limit"]).toBe("15");
    }

    const blocked = await request(app)
      .post("/api/support/chat")
      .set("Cookie", [user1Cookie])
      .send({ message: "   " });
    expect(blocked.status).toBe(429);

    const otherUser = await request(app)
      .post("/api/support/chat")
      .set("Cookie", [user2Cookie])
      .send({ message: "   " });
    expect(otherUser.status).toBe(400);
  });

  test("enforces Tier 1 bulk seed limit (5 / 15m) on POST /api/register/seed", async () => {
    const adminCookie = signCookie({ userId: "RL-ADM-1", role: "ADMIN", name: "Admin 1" });

    for (let i = 0; i < 5; i++) {
      const res = await request(app)
        .post("/api/register/seed")
        .set("Cookie", [adminCookie])
        .send({ students: [] });
      expect(res.status).not.toBe(429);
    }

    const blocked = await request(app)
      .post("/api/register/seed")
      .set("Cookie", [adminCookie])
      .send({ students: [] });
    expect(blocked.status).toBe(429);
  });

  test("enforces Tier 2 heavy evaluation limit (5 / min) on POST /api/eligibility/phases/:phase_id/evaluate", async () => {
    const adminCookie = signCookie({ userId: "RL-ADM-EVAL", role: "ADMIN", name: "Eval Admin" });

    for (let i = 0; i < 5; i++) {
      const res = await request(app)
        .post("/api/eligibility/phases/1/evaluate")
        .set("Cookie", [adminCookie])
        .send({ invalid: true });
      expect(res.status).not.toBe(429);
      expect(res.headers["x-ratelimit-limit"]).toBe("5");
    }

    const blocked = await request(app)
      .post("/api/eligibility/phases/1/evaluate")
      .set("Cookie", [adminCookie])
      .send({ invalid: true });
    expect(blocked.status).toBe(429);
  });

  test("enforces Tier 3 write action limit (25 / min) on POST /api/join-requests/apply", async () => {
    const studentCookie = signCookie({ userId: "RL-STU-WRITE", role: "STUDENT", name: "Write Student" });

    for (let i = 0; i < 25; i++) {
      const res = await request(app)
        .post("/api/join-requests/apply")
        .set("Cookie", [studentCookie])
        .send({});
      expect(res.status).not.toBe(429);
      expect(res.headers["x-ratelimit-limit"]).toBe("25");
    }

    const blocked = await request(app)
      .post("/api/join-requests/apply")
      .set("Cookie", [studentCookie])
      .send({});
    expect(blocked.status).toBe(429);
  });

  test("applies Tier 4 global API baseline headers (300 / min) on general endpoints", async () => {
    const studentCookie = signCookie({ userId: "RL-STU-GLOBAL", role: "STUDENT", name: "Global Student" });

    const res = await request(app)
      .get("/api/auth/me")
      .set("Cookie", [studentCookie]);

    expect(res.status).toBe(200);
    expect(res.headers["x-ratelimit-limit"]).toBe("300");
    expect(res.headers["x-ratelimit-remaining"]).toBe("299");
  });
});
