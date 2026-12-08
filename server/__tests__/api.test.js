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

const signCookie = (payload, options = { expiresIn: "1h" }) => {
  const token = jwt.sign(payload, env.jwtSecret, options);
  return `token=${token}`;
};

describe("GM Portal REST API (Jest + Supertest)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    db.query.mockResolvedValue([[]]);
  });

  test("returns 404 JSON payload for unknown routes", async () => {
    const res = await request(app).get("/api/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      success: false,
      message: "Route not found",
      method: "GET",
      path: "/api/does-not-exist"
    });
  });

  test("rejects unauthenticated requests to protected endpoints with 401", async () => {
    const [meRes, groupsRes, supportRes] = await Promise.all([
      request(app).get("/api/auth/me"),
      request(app).get("/api/groups"),
      request(app).get("/api/support/suggestions")
    ]);

    expect(meRes.status).toBe(401);
    expect(groupsRes.status).toBe(401);
    expect(supportRes.status).toBe(401);
  });

  test("rejects invalid JWT cookies with 403", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Cookie", ["token=invalid.jwt.token"]);

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ message: "Invalid or expired token" });
  });

  test("returns authenticated session details on GET /api/auth/me", async () => {
    const cookie = signCookie({
      userId: "USR-101",
      role: "STUDENT",
      name: "Test Student"
    });

    const res = await request(app)
      .get("/api/auth/me")
      .set("Cookie", [cookie]);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      userId: "USR-101",
      role: "STUDENT",
      name: "Test Student"
    });
    expect(res.body.sessionExpiresAt).toBeTruthy();
  });

  test("enforces RBAC on admin-only routes", async () => {
    const studentCookie = signCookie({
      userId: "USR-102",
      role: "STUDENT",
      name: "Regular Student"
    });

    const res = await request(app)
      .get("/api/system-metrics/summary")
      .set("Cookie", [studentCookie]);

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ message: "Access denied" });
  });

  test("validates POST /api/support/chat requires a non-empty message", async () => {
    const cookie = signCookie({
      userId: "USR-103",
      role: "STUDENT",
      name: "Support User"
    });

    const res = await request(app)
      .post("/api/support/chat")
      .set("Cookie", [cookie])
      .send({ message: "   " });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test("handles POST /api/support/chat via deterministic database fallback when GEMINI_API_KEY is unset", async () => {
    const cookie = signCookie({
      userId: "USR-104",
      role: "ADMIN",
      name: "Portal Admin"
    });

    db.query.mockImplementation(async (sql) => {
      const queryText = String(sql);
      if (queryText.includes("totalUsers")) {
        return [[{ totalUsers: 500 }]];
      }
      if (queryText.includes("totalGroups")) {
        return [[{ totalGroups: 80 }]];
      }
      if (queryText.includes("pendingOD")) {
        return [[{ pendingOD: 2 }]];
      }
      if (queryText.includes("pendingJoin")) {
        return [[{ pendingJoin: 5 }]];
      }
      if (queryText.includes("FROM phases")) {
        return [[{
          phase_id: "PH-6",
          phase_name: "Phase 6",
          start_date: "2026-09-01",
          end_date: "2026-09-14",
          change_day: "2026-09-07",
          duration_days: 14,
          days_remaining: 5
        }]];
      }
      return [[]];
    });

    const res = await request(app)
      .post("/api/support/chat")
      .set("Cookie", [cookie])
      .send({ message: "What are the portal rules?" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      mode: "DATABASE_DIRECT",
      userRole: "ADMIN"
    });
    expect(typeof res.body.reply).toBe("string");
    expect(res.body.reply).toContain("GM Portal Operational Policies");
    expect(Array.isArray(res.body.suggestions)).toBe(true);
  });
});
