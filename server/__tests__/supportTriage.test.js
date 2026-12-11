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
process.env.RATE_LIMIT_ENABLED = "false";
process.env.GEMINI_API_KEY = "";

const mockGenerateContent = jest.fn();

jest.mock("@google/genai", () => ({
  GoogleGenAI: jest.fn(() => ({
    models: {
      generateContent: mockGenerateContent
    }
  })),
  Type: {
    OBJECT: "OBJECT",
    STRING: "STRING",
    NUMBER: "NUMBER"
  }
}));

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

jest.mock("../modules/systemConfig/systemConfig.service", () => ({
  getOperationalPolicy: jest.fn()
}));

jest.mock("../realtime/events", () => ({
  broadcastAdminNotifications: jest.fn(),
  broadcastAuditLogged: jest.fn()
}));

const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../app");
const db = require("../config/db");
const env = require("../config/env");
const systemConfigService = require("../modules/systemConfig/systemConfig.service");
const { broadcastAdminNotifications } = require("../realtime/events");
const { normalizeTriageResult } = require("../modules/support/support.triage");

const signCookie = (payload) => `token=${jwt.sign(payload, env.jwtSecret, { expiresIn: "1h" })}`;

describe("Support Automated Query Triage (Unit + API)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    env.geminiApiKey = "";
    process.env.GEMINI_API_KEY = "";

    systemConfigService.getOperationalPolicy.mockResolvedValue({
      min_group_members: 4,
      max_group_members: 10,
      incubation_duration_days: 5,
      allow_student_group_creation: false,
      require_leadership_for_activation: true,
      enforce_change_day_for_leave: true
    });

    db.query.mockResolvedValue([[]]);
  });

  test("downgrades low-confidence escalation to NEEDS_CLARIFICATION to prevent noisy tickets", () => {
    const normalized = normalizeTriageResult({
      category: "POINTS_DISPUTE",
      priority: "URGENT",
      resolutionType: "NEEDS_ADMIN_REVIEW",
      targetQueue: "ADMIN_POINTS",
      triageSummary: "Vague help message",
      suggestedRoute: "/eligibility",
      confidence: 0.42,
      reply: "Could you clarify which event's points are missing?"
    });

    expect(normalized.resolutionType).toBe("NEEDS_CLARIFICATION");
    expect(normalized.targetQueue).toBe("SELF_SERVICE");
    expect(normalized.priority).toBe("LOW");
  });

  test("escalates POINTS_DISPUTE from Gemini triage, persists ticket, and broadcasts admin notification", async () => {
    env.geminiApiKey = "test-key";
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        category: "POINTS_DISPUTE",
        priority: "HIGH",
        resolutionType: "NEEDS_ADMIN_REVIEW",
        targetQueue: "ADMIN_POINTS",
        triageSummary: "Student STU-101 reports missing hackathon points.",
        suggestedRoute: "/eligibility",
        confidence: 0.93,
        reply: "I checked your ledger (80 base points). I am escalating this discrepancy."
      })
    });

    db.query.mockImplementation(async (sql) => {
      if (sql.includes("FROM students")) {
        return [[{ student_id: "STU-101", name: "Ananya", email: "a@test.edu", department: "CSE", year: 3 }]];
      }
      if (sql.includes("FROM base_points")) {
        return [[{ total_base_points: 80 }]];
      }
      if (sql.includes("FROM support_triage_tickets") && sql.includes("DATE_SUB")) {
        return [[]];
      }
      if (sql.includes("INSERT INTO support_triage_tickets")) {
        return [{ insertId: 42 }];
      }
      if (sql.includes("FROM support_triage_tickets WHERE ticket_id = ?")) {
        return [[{
          ticket_id: 42,
          ticket_code: "SUP-20261211-ABC123",
          user_id: "USR-101",
          student_id: "STU-101",
          user_role: "STUDENT",
          user_name: "Ananya",
          user_query: "My hackathon points are missing",
          conversation_excerpt_json: "[]",
          category: "POINTS_DISPUTE",
          priority: "HIGH",
          resolution_type: "NEEDS_ADMIN_REVIEW",
          target_queue: "ADMIN_POINTS",
          triage_summary: "Student STU-101 reports missing hackathon points.",
          ai_confidence: 0.93,
          triage_source: "GEMINI_TRIAGE",
          status: "OPEN"
        }]];
      }
      return [[]];
    });

    const res = await request(app)
      .post("/api/support/chat")
      .set("Cookie", [signCookie({ userId: "USR-101", role: "STUDENT", name: "Ananya" })])
      .send({ message: "My hackathon points are missing from my ledger" });

    expect(res.status).toBe(200);
    expect(res.body.mode).toBe("GEMINI_TRIAGE");
    expect(res.body.triage).toMatchObject({
      category: "POINTS_DISPUTE",
      priority: "HIGH",
      resolutionType: "NEEDS_ADMIN_REVIEW",
      targetQueue: "ADMIN_POINTS",
      escalated: true,
      deduplicated: false,
      ticketId: 42,
      ticketCode: "SUP-20261211-ABC123"
    });
    expect(res.body.reply).toContain("SUP-20261211-ABC123");
    expect(broadcastAdminNotifications).toHaveBeenCalledTimes(1);
  });

  test("deduplicates follow-up escalation within 24h for the same user and category", async () => {
    db.query.mockImplementation(async (sql) => {
      if (sql.includes("FROM students")) {
        return [[{ student_id: "STU-101", name: "Ananya", email: "a@test.edu", department: "CSE", year: 3 }]];
      }
      if (sql.includes("FROM support_triage_tickets") && sql.includes("DATE_SUB")) {
        return [[{
          ticket_id: 42,
          ticket_code: "SUP-20261211-ABC123",
          user_id: "USR-101",
          category: "POINTS_DISPUTE",
          priority: "HIGH",
          resolution_type: "NEEDS_ADMIN_REVIEW",
          target_queue: "ADMIN_POINTS",
          triage_summary: "Initial missing points ticket",
          conversation_excerpt_json: "[]",
          status: "OPEN"
        }]];
      }
      if (sql.includes("FROM support_triage_tickets WHERE ticket_id = ?")) {
        return [[{
          ticket_id: 42,
          ticket_code: "SUP-20261211-ABC123",
          user_id: "USR-101",
          category: "POINTS_DISPUTE",
          priority: "HIGH",
          resolution_type: "NEEDS_ADMIN_REVIEW",
          target_queue: "ADMIN_POINTS",
          triage_summary: "Updated follow-up",
          conversation_excerpt_json: JSON.stringify([{ sender: "user", text: "Still missing points" }]),
          status: "OPEN"
        }]];
      }
      return [[]];
    });

    const res = await request(app)
      .post("/api/support/chat")
      .set("Cookie", [signCookie({ userId: "USR-101", role: "STUDENT", name: "Ananya" })])
      .send({ message: "Still missing my base points from last event" });

    expect(res.status).toBe(200);
    expect(res.body.triage.escalated).toBe(true);
    expect(res.body.triage.deduplicated).toBe(true);
    expect(res.body.triage.ticketCode).toBe("SUP-20261211-ABC123");
    expect(broadcastAdminNotifications).not.toHaveBeenCalled();
  });

  test("enforces admin authorization on /api/support/tickets and allows ADMIN list + update", async () => {
    const studentRes = await request(app)
      .get("/api/support/tickets")
      .set("Cookie", [signCookie({ userId: "USR-101", role: "STUDENT", name: "Ananya" })]);

    expect(studentRes.status).toBe(403);

    db.query.mockImplementation(async (sql) => {
      if (sql.includes("FROM support_triage_tickets") && sql.includes("ORDER BY")) {
        return [[{
          ticket_id: 42,
          ticket_code: "SUP-20261211-ABC123",
          user_id: "USR-101",
          user_role: "STUDENT",
          user_name: "Ananya",
          user_query: "Missing points",
          category: "POINTS_DISPUTE",
          priority: "HIGH",
          resolution_type: "NEEDS_ADMIN_REVIEW",
          target_queue: "ADMIN_POINTS",
          triage_summary: "Missing points dispute",
          status: "OPEN"
        }]];
      }
      if (sql.includes("SELECT COUNT(*) as total FROM support_triage_tickets")) {
        return [[{ total: 1 }]];
      }
      if (sql.includes("SUM(CASE WHEN status = 'OPEN'")) {
        return [[{ total: 1, openCount: 1, inProgressCount: 0, resolvedCount: 0, highPriorityOpenCount: 1 }]];
      }
      if (sql.includes("UPDATE support_triage_tickets")) {
        return [{ affectedRows: 1 }];
      }
      if (sql.includes("FROM support_triage_tickets WHERE ticket_id = ?")) {
        return [[{
          ticket_id: 42,
          ticket_code: "SUP-20261211-ABC123",
          status: "RESOLVED",
          resolution_note: "Points credited manually"
        }]];
      }
      return [[]];
    });

    const adminCookie = signCookie({ userId: "ADM-1", role: "ADMIN", name: "Admin" });
    const listRes = await request(app)
      .get("/api/support/tickets?status=OPEN")
      .set("Cookie", [adminCookie]);

    expect(listRes.status).toBe(200);
    expect(listRes.body.tickets).toHaveLength(1);
    expect(listRes.body.summary.open).toBe(1);

    const badPatch = await request(app)
      .patch("/api/support/tickets/42")
      .set("Cookie", [adminCookie])
      .send({ status: "INVALID_STATE" });
    expect(badPatch.status).toBe(400);

    const patchRes = await request(app)
      .patch("/api/support/tickets/42")
      .set("Cookie", [adminCookie])
      .send({ status: "RESOLVED", resolutionNote: "Points credited manually" });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.ticket.status).toBe("RESOLVED");
  });
});
