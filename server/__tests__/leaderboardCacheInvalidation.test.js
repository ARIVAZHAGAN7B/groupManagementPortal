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

const db = require("../config/db");
const cacheService = require("../utils/cacheService");
const eligibilityRepo = require("../modules/eligibility/eligibility.repository");
const eligibilityService = require("../modules/eligibility/eligibility.service");
const groupPointRepo = require("../modules/groupPoint/groupPoint.repository");
const groupPointService = require("../modules/groupPoint/groupPoint.service");
const phaseRepo = require("../modules/phase/phase.repository");
const membershipService = require("../modules/membership/membership.service");
const { completePhaseWithEvaluation } = require("../modules/phase/phase.finalization");

describe("leaderboard cache invalidation", () => {
  beforeEach(async () => {
    jest.restoreAllMocks();
    await cacheService.delPrefix("leaderboard:");
    await cacheService.delPrefix("phases:");
  });

  test("recordBasePoints invalidates leaderboard cache after commit", async () => {
    await cacheService.set('leaderboard:{"phase_id":"all"}', { cached: true }, 15);

    const mockConn = {
      beginTransaction: jest.fn().mockResolvedValue(undefined),
      commit: jest.fn().mockResolvedValue(undefined),
      rollback: jest.fn().mockResolvedValue(undefined),
      release: jest.fn()
    };
    jest.spyOn(db, "getConnection").mockResolvedValue(mockConn);
    jest.spyOn(eligibilityRepo, "getStudentById").mockResolvedValue({ student_id: "STU-1" });
    jest.spyOn(eligibilityRepo, "insertBasePointHistory").mockResolvedValue(101);
    jest.spyOn(eligibilityRepo, "upsertBasePointsTotal").mockResolvedValue(undefined);
    jest.spyOn(groupPointRepo, "findMembershipForStudentAt").mockResolvedValue({
      membership_id: 5,
      group_id: 2
    });
    jest.spyOn(groupPointRepo, "insertGroupPoint").mockResolvedValue(201);
    jest.spyOn(eligibilityRepo, "getStudentBasePoints").mockResolvedValue({
      student_id: "STU-1",
      total_base_points: 15
    });

    const delPrefixSpy = jest.spyOn(cacheService, "delPrefix");

    await eligibilityService.recordBasePoints({
      student_id: "STU-1",
      points: 15,
      reason: "Hackathon win"
    });

    expect(mockConn.commit).toHaveBeenCalledTimes(1);
    expect(delPrefixSpy).toHaveBeenCalledWith("leaderboard:");
    expect(await cacheService.get('leaderboard:{"phase_id":"all"}')).toBeNull();
  });

  test("recordGroupPoint invalidates leaderboard cache", async () => {
    await cacheService.set("leaderboard:{}", { cached: true }, 15);

    jest.spyOn(groupPointRepo, "getMembershipContext").mockResolvedValue({
      membership_id: 5,
      student_id: "STU-1",
      group_id: 2
    });
    jest.spyOn(groupPointRepo, "insertGroupPoint").mockResolvedValue(301);
    jest.spyOn(groupPointRepo, "getGroupPointById").mockResolvedValue({
      group_point_id: 301,
      student_id: "STU-1",
      group_id: 2,
      membership_id: 5,
      points: 20
    });

    const delPrefixSpy = jest.spyOn(cacheService, "delPrefix");

    await groupPointService.recordGroupPoint({
      student_id: "STU-1",
      group_id: 2,
      membership_id: 5,
      points: 20
    });

    expect(delPrefixSpy).toHaveBeenCalledWith("leaderboard:");
    expect(await cacheService.get("leaderboard:{}")).toBeNull();
  });

  test("completePhaseWithEvaluation invalidates leaderboard and phases caches", async () => {
    await cacheService.set("leaderboard:{}", { cached: true }, 15);
    await cacheService.set("phases:current", { phase_id: "P1" }, 30);

    jest.spyOn(phaseRepo, "getPhaseById").mockResolvedValue({
      phase_id: "P1",
      status: "ACTIVE"
    });
    jest.spyOn(eligibilityService, "evaluatePhaseEligibility").mockResolvedValue({
      phase_id: "P1"
    });
    jest.spyOn(phaseRepo, "updatePhaseStatus").mockResolvedValue(undefined);
    jest.spyOn(membershipService, "syncPendingGroupRankReviews").mockResolvedValue(undefined);
    jest.spyOn(phaseRepo, "completePhaseEndJobByPhaseId").mockResolvedValue(undefined);

    const delPrefixSpy = jest.spyOn(cacheService, "delPrefix");

    const result = await completePhaseWithEvaluation("P1", { broadcast: false });

    expect(result).toEqual({
      phase_id: "P1",
      completed: true,
      already_completed: false
    });
    expect(delPrefixSpy).toHaveBeenCalledWith("leaderboard:");
    expect(delPrefixSpy).toHaveBeenCalledWith("phases:");
    expect(await cacheService.get("leaderboard:{}")).toBeNull();
    expect(await cacheService.get("phases:current")).toBeNull();
  });
});
