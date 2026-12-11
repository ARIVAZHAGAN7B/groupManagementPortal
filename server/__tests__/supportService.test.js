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

jest.mock("../config/db", () => ({
  query: jest.fn(),
  execute: jest.fn(),
  getConnection: jest.fn()
}));

jest.mock("../modules/systemConfig/systemConfig.service", () => ({
  getOperationalPolicy: jest.fn()
}));

const db = require("../config/db");
const env = require("../config/env");
const systemConfigService = require("../modules/systemConfig/systemConfig.service");
const supportService = require("../modules/support/support.service");

describe("SupportService (@google/genai + Dynamic Context)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    env.geminiApiKey = "";
    env.geminiModel = "gemini-2.5-flash";
    env.geminiFallbackModel = "gemini-2.5-flash-lite";
    process.env.GEMINI_API_KEY = "";

    systemConfigService.getOperationalPolicy.mockResolvedValue({
      min_group_members: 5,
      max_group_members: 12,
      incubation_duration_days: 3,
      allow_student_group_creation: true,
      require_leadership_for_activation: true,
      enforce_change_day_for_leave: true
    });

    db.query.mockResolvedValue([[]]);
  });

  test("uses @google/genai SDK with structured JSON schema when GEMINI_API_KEY is present", async () => {
    env.geminiApiKey = "test-gemini-key";
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        category: "POINTS_DISPUTE",
        priority: "LOW",
        resolutionType: "AUTO_RESOLVED",
        targetQueue: "SELF_SERVICE",
        triageSummary: "Admin requested portal points overview.",
        suggestedRoute: "/eligibility",
        confidence: 0.94,
        reply: "### Points Summary\nYou have 120 base points."
      })
    });

    const result = await supportService.generateResponse(
      { userId: "USR-1", role: "ADMIN", name: "Admin One" },
      "Give me an overview",
      [{ sender: "user", text: "Hi" }]
    );

    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
    const callArg = mockGenerateContent.mock.calls[0][0];
    expect(callArg.model).toBe("gemini-2.5-flash");
    expect(callArg.config.responseMimeType).toBe("application/json");
    expect(callArg.config.systemInstruction).not.toContain("Phase 6");
    expect(callArg.config.systemInstruction).toContain("5-12 members");
    expect(result.mode).toBe("GEMINI_TRIAGE");
    expect(result.triage.category).toBe("POINTS_DISPUTE");
    expect(result.triage.escalated).toBe(false);
    expect(result.reply).toContain("Points Summary");
  });

  test("falls back to secondary Gemini model when primary model fails", async () => {
    env.geminiApiKey = "test-gemini-key";
    mockGenerateContent
      .mockRejectedValueOnce(new Error("Primary overloaded"))
      .mockResolvedValueOnce({
        text: JSON.stringify({
          category: "GENERAL_INQUIRY",
          priority: "LOW",
          resolutionType: "AUTO_RESOLVED",
          targetQueue: "SELF_SERVICE",
          triageSummary: "General status inquiry",
          suggestedRoute: "/support",
          confidence: 0.9,
          reply: "Recovered via fallback model."
        })
      });

    const result = await supportService.generateResponse(
      { userId: "USR-2", role: "ADMIN", name: "Admin Two" },
      "Check status"
    );

    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
    expect(mockGenerateContent.mock.calls[0][0].model).toBe("gemini-2.5-flash");
    expect(mockGenerateContent.mock.calls[1][0].model).toBe("gemini-2.5-flash-lite");
    expect(result.mode).toBe("GEMINI_TRIAGE");
    expect(result.reply).toBe("Recovered via fallback model.");
  });

  test("falls back to DATABASE_FALLBACK without hardcoded Phase 6 when all Gemini models fail", async () => {
    env.geminiApiKey = "test-gemini-key";
    mockGenerateContent.mockRejectedValue(new Error("Service unavailable"));

    const result = await supportService.generateResponse(
      { userId: "USR-3", role: "ADMIN", name: "Admin Three" },
      "What is the current phase date?"
    );

    expect(result.mode).toBe("DATABASE_FALLBACK");
    expect(result.reply).toContain("no active phase");
    expect(result.reply).not.toContain("Phase 6");
    expect(result.suggestions.join(" ")).not.toContain("Phase 6");
  });

  test("injects live activePhase name into suggestions and deterministic responses", async () => {
    db.query.mockImplementation(async (sql) => {
      if (sql.includes("FROM phases")) {
        return [[{
          phase_id: "PH-9",
          phase_name: "Phase 9",
          start_date: "2026-12-01",
          end_date: "2026-12-15",
          change_day: "2026-12-08",
          duration_days: 14,
          days_remaining: 4
        }]];
      }
      return [[]];
    });

    const result = await supportService.generateResponse(
      { userId: "USR-4", role: "ADMIN", name: "Admin Four" },
      "Tell me about the current phase"
    );

    expect(result.mode).toBe("DATABASE_DIRECT");
    expect(result.reply).toContain("Phase 9");
    expect(result.reply).not.toContain("Phase 6");
    expect(result.suggestions).toContain("📅 Current Phase 9 Details");
  });
});
