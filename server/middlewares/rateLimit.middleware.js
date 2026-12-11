const jwt = require("jsonwebtoken");
const env = require("../config/env");
const cacheService = require("../utils/cacheService");
const { isSessionExpired } = require("../utils/jwt");

const REDIS_FIXED_WINDOW_LUA = `
local current = redis.call("INCR", KEYS[1])
if current == 1 then
  redis.call("PEXPIRE", KEYS[1], ARGV[1])
end
local ttl = redis.call("PTTL", KEYS[1])
if ttl < 0 then
  redis.call("PEXPIRE", KEYS[1], ARGV[1])
  ttl = tonumber(ARGV[1])
end
return { current, ttl }
`;

const memoryBuckets = new Map();
const MAX_MEMORY_BUCKETS = 10000;

const pruneExpiredBuckets = (now = Date.now()) => {
  for (const [key, entry] of memoryBuckets.entries()) {
    if (now >= entry.resetAt) {
      memoryBuckets.delete(key);
    }
  }
};

const incrementMemoryBucket = (key, windowMs) => {
  const now = Date.now();
  const existing = memoryBuckets.get(key);

  if (!existing || now >= existing.resetAt) {
    if (memoryBuckets.size >= MAX_MEMORY_BUCKETS) {
      pruneExpiredBuckets(now);
      if (memoryBuckets.size >= MAX_MEMORY_BUCKETS) {
        const oldestKey = memoryBuckets.keys().next().value;
        if (oldestKey !== undefined) {
          memoryBuckets.delete(oldestKey);
        }
      }
    }

    const resetAt = now + windowMs;
    memoryBuckets.set(key, { count: 1, resetAt });
    return { count: 1, ttlMs: windowMs };
  }

  existing.count += 1;
  return { count: existing.count, ttlMs: Math.max(1, existing.resetAt - now) };
};

const incrementRedisBucket = async (redisClient, key, windowMs) => {
  const result = await redisClient.eval(REDIS_FIXED_WINDOW_LUA, {
    keys: [key],
    arguments: [String(windowMs)]
  });

  const count = Number(Array.isArray(result) ? result[0] : 1) || 1;
  const ttlMs = Math.max(1, Number(Array.isArray(result) ? result[1] : windowMs) || windowMs);
  return { count, ttlMs };
};

const getClientIp = (req) => {
  const raw = req?.ip || req?.socket?.remoteAddress || "unknown";
  return String(raw).replace(/^::ffff:/, "");
};

const getAuthenticatedUserId = (req) => {
  if (req?.user?.userId !== undefined && req?.user?.userId !== null) {
    return String(req.user.userId);
  }

  const token = req?.cookies?.token;
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    if (decoded && !isSessionExpired(decoded) && decoded.userId !== undefined && decoded.userId !== null) {
      return String(decoded.userId);
    }
  } catch (_err) {
    // Fall back to IP keying if cookie token is invalid or expired
  }

  return null;
};

const ipKeyGenerator = (req) => `ip:${getClientIp(req)}`;

const userOrIpKeyGenerator = (req) => {
  const userId = getAuthenticatedUserId(req);
  return userId ? `user:${userId}` : ipKeyGenerator(req);
};

const loginKeyGenerator = (req) => {
  const email = String(req?.body?.email || "").trim().toLowerCase() || "anonymous";
  return `ip:${getClientIp(req)}:email:${email}`;
};

/**
 * Create a distributed fixed-window rate limiter middleware backed by Redis
 * with an automatic in-memory fallback for single-node or test runs.
 */
const createRateLimiter = ({
  name = "default",
  windowMs = 60 * 1000,
  max = 60,
  keyGenerator = userOrIpKeyGenerator,
  message = "Too many requests, please try again later.",
  skip
} = {}) => {
  const safeWindowMs = Math.max(1000, Number(windowMs) || 60 * 1000);
  const safeMax = Math.max(1, Number(max) || 60);
  const safeName = String(name || "default").replace(/[^a-zA-Z0-9:_-]/g, "_");

  return async (req, res, next) => {
    if (!env.rateLimitEnabled) {
      return next();
    }

    if (typeof skip === "function" && skip(req)) {
      return next();
    }

    const keyPart = String(keyGenerator(req) || ipKeyGenerator(req));
    const bucketKey = `rl:${safeName}:${keyPart}`;

    let hit;
    try {
      const redisClient = cacheService.getRedisClient();
      if (redisClient) {
        hit = await incrementRedisBucket(redisClient, bucketKey, safeWindowMs);
      } else {
        hit = incrementMemoryBucket(bucketKey, safeWindowMs);
      }
    } catch (error) {
      console.warn(`[RateLimit:${safeName}] Store error, failing open:`, error?.message || error);
      return next();
    }

    const remaining = Math.max(0, safeMax - hit.count);
    const resetSeconds = Math.max(1, Math.ceil(hit.ttlMs / 1000));

    res.setHeader("X-RateLimit-Limit", String(safeMax));
    res.setHeader("X-RateLimit-Remaining", String(remaining));
    res.setHeader("X-RateLimit-Reset", String(resetSeconds));

    if (hit.count > safeMax) {
      res.setHeader("Retry-After", String(resetSeconds));
      return res.status(429).json({
        success: false,
        message
      });
    }

    return next();
  };
};

const clearMemoryBuckets = (prefix = "") => {
  if (!prefix) {
    memoryBuckets.clear();
    return;
  }
  const fullPrefix = prefix.startsWith("rl:") ? prefix : `rl:${prefix}`;
  for (const key of memoryBuckets.keys()) {
    if (key.startsWith(fullPrefix)) {
      memoryBuckets.delete(key);
    }
  }
};

// Shared rate limit presets for routes
const rateLimiters = {
  // Tier 1: Auth, AI, Uploads, Bulk Registration
  authLoginAccount: createRateLimiter({
    name: "auth-login-account",
    windowMs: 15 * 60 * 1000,
    max: 10,
    keyGenerator: loginKeyGenerator,
    message: "Too many login attempts for this account. Please try again in 15 minutes."
  }),
  authLoginIp: createRateLimiter({
    name: "auth-login-ip",
    windowMs: 15 * 60 * 1000,
    max: 40,
    keyGenerator: ipKeyGenerator,
    message: "Too many login attempts from this IP. Please try again later."
  }),
  authDemoAccounts: createRateLimiter({
    name: "auth-demo-accounts",
    windowMs: 60 * 1000,
    max: 30,
    keyGenerator: ipKeyGenerator,
    message: "Too many requests for demo accounts. Please slow down."
  }),
  supportChat: createRateLimiter({
    name: "support-chat",
    windowMs: 60 * 1000,
    max: 15,
    keyGenerator: userOrIpKeyGenerator,
    message: "Support AI message limit reached. Please wait a minute before sending another message."
  }),
  supportSuggestions: createRateLimiter({
    name: "support-suggestions",
    windowMs: 60 * 1000,
    max: 30,
    keyGenerator: userOrIpKeyGenerator,
    message: "Too many support suggestion requests. Please try again shortly."
  }),
  onDutyUpload: createRateLimiter({
    name: "on-duty-upload",
    windowMs: 15 * 60 * 1000,
    max: 10,
    keyGenerator: userOrIpKeyGenerator,
    message: "Too many On-Duty proof submissions. Please wait before submitting again."
  }),
  registerUser: createRateLimiter({
    name: "register-user",
    windowMs: 60 * 1000,
    max: 20,
    keyGenerator: userOrIpKeyGenerator,
    message: "Too many user registration requests. Please slow down."
  }),
  registerSeedBulk: createRateLimiter({
    name: "register-seed-bulk",
    windowMs: 15 * 60 * 1000,
    max: 5,
    keyGenerator: userOrIpKeyGenerator,
    message: "Bulk student seeding rate limit exceeded. Please wait before retrying."
  }),

  // Tier 2: Heavy Compute, Batch Ops & Expensive Dashboards
  heavyEvaluation: createRateLimiter({
    name: "heavy-evaluation",
    windowMs: 60 * 1000,
    max: 5,
    keyGenerator: userOrIpKeyGenerator,
    message: "Phase evaluation is rate-limited to prevent duplicate heavy runs. Please wait a minute."
  }),
  tierApply: createRateLimiter({
    name: "tier-apply",
    windowMs: 60 * 1000,
    max: 20,
    keyGenerator: userOrIpKeyGenerator,
    message: "Too many tier change applications. Please try again shortly."
  }),
  adminHeavyRead: createRateLimiter({
    name: "admin-heavy-read",
    windowMs: 60 * 1000,
    max: 60,
    keyGenerator: userOrIpKeyGenerator,
    message: "Too many analytics/log queries. Please wait a moment."
  }),

  // Tier 3: Student/Captain/Admin State Mutations & Request Spam Protection
  writeAction: createRateLimiter({
    name: "write-action",
    windowMs: 60 * 1000,
    max: 25,
    keyGenerator: userOrIpKeyGenerator,
    message: "Too many submission or membership actions. Please wait a moment before trying again."
  }),

  // Tier 4: Global API Safety Net
  globalApi: createRateLimiter({
    name: "global-api",
    windowMs: 60 * 1000,
    max: 300,
    keyGenerator: userOrIpKeyGenerator,
    message: "Too many API requests. Please slow down and try again shortly."
  })
};

module.exports = {
  clearMemoryBuckets,
  createRateLimiter,
  getClientIp,
  ipKeyGenerator,
  loginKeyGenerator,
  rateLimiters,
  userOrIpKeyGenerator
};
