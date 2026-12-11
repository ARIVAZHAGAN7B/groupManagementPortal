const crypto = require("crypto");
const db = require("../../config/db");
const systemConfigService = require("../systemConfig/systemConfig.service");

function formatDate(d) {
  if (!d) return "N/A";
  if (d instanceof Date) return d.toISOString().split("T")[0];
  const s = String(d);
  return s.includes("T") ? s.split("T")[0] : s;
}

function safeJsonParse(raw, fallback = null) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function generateTicketCode() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `SUP-${datePart}-${randPart}`;
}

function mapTicketRow(row) {
  if (!row) return null;
  return {
    ticketId: row.ticket_id,
    ticketCode: row.ticket_code,
    userId: row.user_id,
    studentId: row.student_id,
    userRole: row.user_role,
    userName: row.user_name,
    userQuery: row.user_query,
    conversationExcerpt: safeJsonParse(row.conversation_excerpt_json, []),
    category: row.category,
    priority: row.priority,
    resolutionType: row.resolution_type,
    targetQueue: row.target_queue,
    triageSummary: row.triage_summary,
    aiConfidence: row.ai_confidence !== null && row.ai_confidence !== undefined ? Number(row.ai_confidence) : null,
    aiDraftReply: row.ai_draft_reply,
    triageSource: row.triage_source,
    contextSnapshot: safeJsonParse(row.context_snapshot_json, null),
    status: row.status,
    assignedAdminUserId: row.assigned_admin_user_id,
    resolutionNote: row.resolution_note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    resolvedAt: row.resolved_at
  };
}

class SupportRepository {
  async getUserContext(user) {
    if (!user) return { role: "GUEST" };

    const context = {
      userId: user.userId,
      role: user.role,
      name: user.name || "User"
    };

    try {
      if (user.role === "STUDENT") {
        const [students] = await db.query(
          "SELECT student_id, name, email, department, year FROM students WHERE user_id = ? LIMIT 1",
          [user.userId]
        );
        if (students.length > 0) {
          const student = students[0];
          context.studentId = student.student_id;
          context.department = student.department;
          context.year = student.year;
          context.name = student.name;
          context.email = student.email;

          const [[bp], [history], [groupInfo], [hubs], [odList]] = await Promise.all([
            db.query("SELECT total_base_points FROM base_points WHERE student_id = ? LIMIT 1", [student.student_id]),
            db.query(
              "SELECT activity_date, points, reason FROM base_point_history WHERE student_id = ? ORDER BY activity_date DESC LIMIT 4",
              [student.student_id]
            ),
            db.query(
              `SELECT m.membership_id, m.role as memberRole, g.group_id, g.group_code, g.group_name, g.tier, g.status as groupStatus
               FROM memberships m
               JOIN sgroup g ON g.group_id = m.group_id
               WHERE m.student_id = ? AND m.status = 'ACTIVE'
               LIMIT 1`,
              [student.student_id]
            ),
            db.query(
              `SELECT h.hub_name, h.hub_code, hm.hub_priority
               FROM hub_membership hm
               JOIN hubs h ON h.hub_id = hm.hub_id
               WHERE hm.student_id = ? AND hm.status = 'ACTIVE'`,
              [student.student_id]
            ),
            db.query(
              `SELECT od.od_request_id, e.event_name, od.faculty_status, od.hod_status, od.admin_status,
                      od.requested_from_date, od.requested_to_date, od.requested_day_count
               FROM on_duty_requests od
               JOIN events e ON e.event_id = od.event_id
               WHERE od.requested_by_student_id = ?
               ORDER BY od.created_at DESC LIMIT 3`,
              [student.student_id]
            )
          ]);

          context.totalBasePoints = bp[0]?.total_base_points || 0;
          context.recentPointsHistory = history.map((h) => ({
            date: formatDate(h.activity_date),
            points: h.points,
            reason: h.reason
          }));

          if (groupInfo.length > 0) {
            const g = groupInfo[0];
            const [[leaders], [countRows]] = await Promise.all([
              db.query(
                `SELECT m.role, s.name, s.student_id
                 FROM memberships m
                 JOIN students s ON s.student_id = m.student_id
                 WHERE m.group_id = ? AND m.status = 'ACTIVE' AND m.role IN ('CAPTAIN', 'VICE_CAPTAIN', 'STRATEGIST', 'MANAGER')`,
                [g.group_id]
              ),
              db.query(
                "SELECT count(*) as memberCount FROM memberships WHERE group_id = ? AND status = 'ACTIVE'",
                [g.group_id]
              )
            ]);

            context.group = {
              groupId: g.group_id,
              groupCode: g.group_code,
              groupName: g.group_name,
              tier: g.tier,
              status: g.groupStatus,
              myRole: g.memberRole,
              leaders: leaders.map((l) => ({ role: l.role, name: l.name })),
              activeMemberCount: countRows?.[0]?.memberCount ?? 0
            };
          } else {
            context.group = null;
          }

          context.hubs = hubs.map((h) => `${h.hub_name} (${h.hub_priority} priority)`);
          context.onDutyRequests = odList.map((od) => ({
            event: od.event_name,
            days: od.requested_day_count,
            dates: `${formatDate(od.requested_from_date)} to ${formatDate(od.requested_to_date)}`,
            faculty: od.faculty_status,
            hod: od.hod_status,
            admin: od.admin_status
          }));
        }
      } else if (user.role === "ADMIN" || user.role === "SYSTEM_ADMIN") {
        const [[userRows], [groupRows], [odRows], [joinRows], [openTicketRows]] = await Promise.all([
          db.query("SELECT count(*) as totalUsers FROM users"),
          db.query("SELECT count(*) as totalGroups FROM sgroup WHERE status = 'ACTIVE'"),
          db.query("SELECT count(*) as pendingOD FROM on_duty_requests WHERE admin_status = 'PENDING'"),
          db.query("SELECT count(*) as pendingJoin FROM join_requests WHERE status = 'PENDING'"),
          db.query("SELECT count(*) as openTickets FROM support_triage_tickets WHERE status IN ('OPEN', 'IN_PROGRESS')")
        ]).catch(async () => {
          // Safe fallback if support_triage_tickets table does not exist yet
          const [[u], [g], [o], [j]] = await Promise.all([
            db.query("SELECT count(*) as totalUsers FROM users"),
            db.query("SELECT count(*) as totalGroups FROM sgroup WHERE status = 'ACTIVE'"),
            db.query("SELECT count(*) as pendingOD FROM on_duty_requests WHERE admin_status = 'PENDING'"),
            db.query("SELECT count(*) as pendingJoin FROM join_requests WHERE status = 'PENDING'")
          ]);
          return [[u], [g], [o], [j], [[{ openTickets: 0 }]]];
        });

        context.adminSummary = {
          totalUsers: userRows?.[0]?.totalUsers ?? 0,
          activeGroups: groupRows?.[0]?.totalGroups ?? 0,
          pendingOnDutyRequests: odRows?.[0]?.pendingOD ?? 0,
          pendingJoinRequests: joinRows?.[0]?.pendingJoin ?? 0,
          openSupportTickets: openTicketRows?.[0]?.openTickets ?? 0
        };
      }
    } catch (err) {
      console.error("Error fetching user context for support:", err.message);
    }

    return context;
  }

  async getGlobalContext() {
    const globalContext = {
      activePhase: null,
      activeEvents: [],
      hubs: [],
      systemRules: {
        minGroupMembers: 9,
        maxGroupMembers: 11,
        mandatoryLeadershipRoles: ["CAPTAIN", "VICE_CAPTAIN", "STRATEGIST", "MANAGER"],
        requireLeadershipForActivation: true,
        allowStudentGroupCreation: false,
        enforceChangeDayForLeave: true,
        incubationDurationDays: 1
      }
    };

    try {
      const [policyResult, phaseResult, eventResult, hubResult] = await Promise.allSettled([
        systemConfigService.getOperationalPolicy(),
        db.query(
          `SELECT phase_id, phase_name, start_date, end_date, change_day, total_working_days, status,
                  DATEDIFF(end_date, CURRENT_DATE()) as days_remaining,
                  DATEDIFF(end_date, start_date) as duration_days
           FROM phases
           WHERE status = 'ACTIVE'
           ORDER BY start_date DESC LIMIT 1`
        ),
        db.query(
          `SELECT event_id, event_code, event_name, registration_mode, start_date, end_date, status
           FROM events
           WHERE status = 'ACTIVE' LIMIT 5`
        ),
        db.query("SELECT hub_code, hub_name, hub_priority FROM hubs LIMIT 8")
      ]);

      if (policyResult.status === "fulfilled" && policyResult.value) {
        const policy = policyResult.value;
        globalContext.systemRules = {
          minGroupMembers: policy.min_group_members,
          maxGroupMembers: policy.max_group_members,
          mandatoryLeadershipRoles: ["CAPTAIN", "VICE_CAPTAIN", "STRATEGIST", "MANAGER"],
          requireLeadershipForActivation: policy.require_leadership_for_activation,
          allowStudentGroupCreation: policy.allow_student_group_creation,
          enforceChangeDayForLeave: policy.enforce_change_day_for_leave,
          incubationDurationDays: policy.incubation_duration_days
        };
      }

      if (phaseResult.status === "fulfilled" && phaseResult.value?.[0]?.length > 0) {
        globalContext.activePhase = phaseResult.value[0][0];
      }

      if (eventResult.status === "fulfilled" && Array.isArray(eventResult.value?.[0])) {
        globalContext.activeEvents = eventResult.value[0];
      }

      if (hubResult.status === "fulfilled" && Array.isArray(hubResult.value?.[0])) {
        globalContext.hubs = hubResult.value[0].map((h) => h.hub_name);
      }
    } catch (err) {
      console.error("Error fetching global context for support:", err.message);
    }

    return globalContext;
  }

  async findRecentOpenTicket(userId, category, windowHours = 24) {
    const [rows] = await db.query(
      `SELECT *
       FROM support_triage_tickets
       WHERE user_id = ?
         AND category = ?
         AND status IN ('OPEN', 'IN_PROGRESS')
         AND created_at >= DATE_SUB(NOW(), INTERVAL ? HOUR)
       ORDER BY created_at DESC
       LIMIT 1`,
      [userId, category, windowHours]
    );
    return mapTicketRow(rows[0]);
  }

  async createTicket({
    userId,
    studentId = null,
    userRole,
    userName = null,
    userQuery,
    conversationExcerpt = [],
    category,
    priority,
    resolutionType,
    targetQueue,
    triageSummary,
    aiConfidence = null,
    aiDraftReply = null,
    triageSource = "GEMINI_TRIAGE",
    contextSnapshot = null
  }) {
    const ticketCode = generateTicketCode();
    const [result] = await db.query(
      `INSERT INTO support_triage_tickets (
        ticket_code, user_id, student_id, user_role, user_name,
        user_query, conversation_excerpt_json, category, priority,
        resolution_type, target_queue, triage_summary, ai_confidence,
        ai_draft_reply, triage_source, context_snapshot_json, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'OPEN')`,
      [
        ticketCode,
        userId,
        studentId,
        userRole,
        userName,
        userQuery,
        JSON.stringify(conversationExcerpt || []),
        category,
        priority,
        resolutionType,
        targetQueue,
        String(triageSummary || "").slice(0, 500),
        aiConfidence,
        aiDraftReply,
        triageSource,
        contextSnapshot ? JSON.stringify(contextSnapshot) : null
      ]
    );

    const insertedId = result?.insertId;
    if (insertedId) {
      const created = await this.getTicketById(insertedId);
      if (created) return created;
    }

    return {
      ticketId: insertedId || null,
      ticketCode,
      userId,
      studentId,
      userRole,
      userName,
      userQuery,
      category,
      priority,
      resolutionType,
      targetQueue,
      triageSummary,
      aiConfidence,
      triageSource,
      status: "OPEN"
    };
  }

  async appendTicketFollowUp(ticketId, followUpText, updatedSummary, updatedPriority) {
    const existing = await this.getTicketById(ticketId);
    if (!existing) return null;

    const excerpt = Array.isArray(existing.conversationExcerpt)
      ? existing.conversationExcerpt
      : [];
    excerpt.push({
      sender: "user",
      text: followUpText,
      at: new Date().toISOString()
    });

    await db.query(
      `UPDATE support_triage_tickets
       SET conversation_excerpt_json = ?,
           triage_summary = ?,
           priority = COALESCE(?, priority)
       WHERE ticket_id = ?`,
      [
        JSON.stringify(excerpt.slice(-12)),
        String(updatedSummary || existing.triageSummary).slice(0, 500),
        updatedPriority || null,
        ticketId
      ]
    );

    return this.getTicketById(ticketId);
  }

  async getTicketById(ticketId) {
    const [rows] = await db.query(
      "SELECT * FROM support_triage_tickets WHERE ticket_id = ? LIMIT 1",
      [ticketId]
    );
    return mapTicketRow(rows[0]);
  }

  async listTicketsByUser(userId, limit = 20) {
    const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 50);
    const [rows] = await db.query(
      `SELECT *
       FROM support_triage_tickets
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT ?`,
      [userId, safeLimit]
    );
    return rows.map(mapTicketRow);
  }

  async listTickets({ status, priority, category, targetQueue, search, limit = 50, offset = 0 } = {}) {
    const conditions = [];
    const params = [];

    if (status && status !== "ALL") {
      conditions.push("status = ?");
      params.push(status);
    }
    if (priority && priority !== "ALL") {
      conditions.push("priority = ?");
      params.push(priority);
    }
    if (category && category !== "ALL") {
      conditions.push("category = ?");
      params.push(category);
    }
    if (targetQueue && targetQueue !== "ALL") {
      conditions.push("target_queue = ?");
      params.push(targetQueue);
    }
    if (search && String(search).trim()) {
      const like = `%${String(search).trim()}%`;
      conditions.push("(ticket_code LIKE ? OR user_name LIKE ? OR user_query LIKE ? OR triage_summary LIKE ?)");
      params.push(like, like, like, like);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
    const safeOffset = Math.max(Number(offset) || 0, 0);

    const [rows] = await db.query(
      `SELECT *
       FROM support_triage_tickets
       ${whereClause}
       ORDER BY
         CASE status WHEN 'OPEN' THEN 0 WHEN 'IN_PROGRESS' THEN 1 ELSE 2 END,
         CASE priority WHEN 'URGENT' THEN 0 WHEN 'HIGH' THEN 1 WHEN 'MEDIUM' THEN 2 ELSE 3 END,
         created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, safeLimit, safeOffset]
    );

    const [countRows] = await db.query(
      `SELECT COUNT(*) as total FROM support_triage_tickets ${whereClause}`,
      params
    );

    return {
      tickets: rows.map(mapTicketRow),
      total: countRows?.[0]?.total ?? 0
    };
  }

  async getTicketSummaryCounts() {
    const [rows] = await db.query(
      `SELECT
         COUNT(*) as total,
         SUM(CASE WHEN status = 'OPEN' THEN 1 ELSE 0 END) as openCount,
         SUM(CASE WHEN status = 'IN_PROGRESS' THEN 1 ELSE 0 END) as inProgressCount,
         SUM(CASE WHEN status = 'RESOLVED' THEN 1 ELSE 0 END) as resolvedCount,
         SUM(CASE WHEN priority IN ('URGENT', 'HIGH') AND status != 'RESOLVED' THEN 1 ELSE 0 END) as highPriorityOpenCount
       FROM support_triage_tickets`
    );
    const r = rows?.[0] || {};
    return {
      total: Number(r.total || 0),
      open: Number(r.openCount || 0),
      inProgress: Number(r.inProgressCount || 0),
      resolved: Number(r.resolvedCount || 0),
      highPriorityOpen: Number(r.highPriorityOpenCount || 0)
    };
  }

  async updateTicketStatus(ticketId, { status, resolutionNote = null, assignedAdminUserId = null }) {
    const resolvedAtClause = status === "RESOLVED" ? ", resolved_at = NOW()" : "";
    const [result] = await db.query(
      `UPDATE support_triage_tickets
       SET status = ?,
           resolution_note = COALESCE(?, resolution_note),
           assigned_admin_user_id = COALESCE(?, assigned_admin_user_id)
           ${resolvedAtClause}
       WHERE ticket_id = ?`,
      [status, resolutionNote, assignedAdminUserId, ticketId]
    );

    if (!result?.affectedRows) {
      return null;
    }

    return this.getTicketById(ticketId);
  }
}

module.exports = new SupportRepository();
module.exports.formatDate = formatDate;
