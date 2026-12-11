const env = require("../../config/env");
const { broadcastAdminNotifications } = require("../../realtime/events");
const supportRepository = require("./support.repository");
const { formatDate } = require("./support.repository");
const {
  ESCALATION_RESOLUTION_TYPES,
  TICKET_STATUSES
} = require("./support.constants");
const {
  runGeminiTriage,
  classifyDeterministicTriage
} = require("./support.triage");

class SupportService {
  async getUserContext(user) {
    return supportRepository.getUserContext(user);
  }

  async getGlobalContext() {
    return supportRepository.getGlobalContext();
  }

  /**
   * Deterministic relational response generator when Gemini API is unavailable or offline.
   */
  generateDeterministicResponse(userContext, globalContext, userMessage) {
    const q = (userMessage || "").toLowerCase();
    const isStudent = userContext.role === "STUDENT";
    const phase = globalContext?.activePhase || null;
    const rules = globalContext?.systemRules || {};
    const minMembers = rules.minGroupMembers ?? 9;
    const maxMembers = rules.maxGroupMembers ?? 11;

    if (q.includes("point") || q.includes("score") || q.includes("ledger") || q.includes("balance")) {
      if (isStudent) {
        let historyText = "";
        if (userContext.recentPointsHistory && userContext.recentPointsHistory.length > 0) {
          historyText =
            "\n\n**Recent Activity:**\n" +
            userContext.recentPointsHistory
              .map((h) => `• **+${h.points} pts** — ${h.reason} (${h.date})`)
              .join("\n");
        }
        return `You currently have **${userContext.totalBasePoints || 0} Total Base Points** in your academic ledger.${historyText}\n\n*Tip: Points directly determine your individual and squad eligibility for phase multipliers!*`;
      }
      const phaseLabel = phase?.phase_name ? `**${phase.phase_name}**` : "the current active phase";
      return `Students earn base points through milestone submissions, hackathons, and peer bonuses. Check the Eligibility dashboard for tier targets in ${phaseLabel}.`;
    }

    if (q.includes("group") || q.includes("squad") || q.includes("captain") || q.includes("member") || q.includes("leader")) {
      if (isStudent) {
        if (userContext.group) {
          const g = userContext.group;
          const leadersText =
            g.leaders && g.leaders.length > 0
              ? g.leaders.map((l) => `• **${l.role.replace("_", " ")}**: ${l.name}`).join("\n")
              : "Leadership roster under configuration";

          return (
            `You are in **${g.groupName}** (\`${g.groupCode}\`) — **Tier ${g.tier}** [Status: **${g.status}**].\n\n` +
            `• **Your Assigned Role:** \`${g.myRole}\`\n` +
            `• **Active Squad Members:** ${g.activeMemberCount ?? "N/A"}/${maxMembers}\n\n` +
            `**Leadership Board:**\n${leadersText}\n\n` +
            `*Remember: Operational squads require 4 leadership roles (Captain, Vice Captain, Strategist, Manager) and ${minMembers}–${maxMembers} total members.*`
          );
        }
        return "You are currently **not enrolled in an active squad**. You can explore open groups from the [All Groups](/groups) directory or submit a join request!";
      }
      const activeGroupCount = userContext.adminSummary?.activeGroups ?? 0;
      return `All active groups in GM Portal must have between **${minMembers} and ${maxMembers} members** and fill all **4 mandatory leadership roles**: \`CAPTAIN\`, \`VICE_CAPTAIN\`, \`STRATEGIST\`, and \`MANAGER\`. Currently, there are **${activeGroupCount}** active groups.`;
    }

    if (q.includes("phase") || q.includes("date") || q.includes("sprint") || q.includes("timeline") || q.includes("change day")) {
      if (!phase) {
        return "### 📅 Phase Schedule\n\nThere is currently **no active phase** configured in the portal. Please check back once an administrator activates the next phase.";
      }
      const remaining =
        phase.days_remaining !== undefined && phase.days_remaining !== null
          ? `${phase.days_remaining} days remaining`
          : "Active Sprint";
      const durationText =
        phase.duration_days !== undefined && phase.duration_days !== null
          ? `**${phase.duration_days} days**`
          : "Configured in Phase settings";
      return (
        `### 📅 Current Phase Information\n\n` +
        `• **Active Phase:** **${phase.phase_name}**\n` +
        `• **Start Date:** \`${formatDate(phase.start_date)}\`\n` +
        `• **End Date:** \`${formatDate(phase.end_date)}\`\n` +
        `• **Sprint Duration:** ${durationText}\n` +
        `• **Change Day:** \`${formatDate(phase.change_day)}\`\n` +
        `• **Status:** ${remaining}\n\n` +
        `*Notice: Group membership transfers and roster changes follow the configured Change Day policy.*`
      );
    }

    if (q.includes("od") || q.includes("on duty") || q.includes("on-duty") || q.includes("leave") || q.includes("attendance") || q.includes("proof")) {
      if (isStudent && userContext.onDutyRequests && userContext.onDutyRequests.length > 0) {
        const odList = userContext.onDutyRequests
          .map(
            (od) =>
              `• **${od.event}** (${od.days} days: ${od.dates})\n  Faculty: \`${od.faculty}\` | HOD: \`${od.hod}\` | Admin: \`${od.admin}\``
          )
          .join("\n");
        return (
          `### 📄 Your Recent On-Duty (OD) Requests\n\n${odList}\n\n` +
          `You can submit new requests with shortlist proof via the [On-Duty Portal](/on-duty).`
        );
      }
      return (
        `### 📄 On-Duty (OD) Governance Policy\n\n` +
        `1. Students shortlisted for competitive hackathons or technical events can submit an OD application.\n` +
        `2. Multi-tier approval flow: **Faculty Advisor** ➔ **Head of Department (HOD)** ➔ **Admin Review**.\n` +
        `3. Proof of round qualification is mandatory for events requiring offline venue attendance.`
      );
    }

    if (q.includes("eligible") || q.includes("eligibility") || q.includes("multiplier") || q.includes("bonus") || q.includes("target")) {
      return (
        `### 🎯 Eligibility & Phase Multipliers\n\n` +
        `• **Individual & Group Targets:** Configured per tier and phase in the [Eligibility](/eligibility) view.\n` +
        `• **Group Tiers:** Tiers D, C, B, and A carry progressive group and individual point targets.\n` +
        `• **Phase Multipliers:** Meeting phase targets awards bonus multiplier points calculated during end-of-phase review.`
      );
    }

    if (q.includes("event") || q.includes("hackathon") || q.includes("hub") || q.includes("competition")) {
      const activeEvents = globalContext?.activeEvents || [];
      const evList =
        activeEvents.length > 0
          ? activeEvents
              .map((e) => `• **${e.event_name}** (\`${e.event_code}\`) — ${e.registration_mode} registration`)
              .join("\n")
          : "No active events are currently scheduled.";
      const hubsList =
        (globalContext?.hubs || []).length > 0
          ? globalContext.hubs.map((h) => `• ${h}`).join("\n")
          : "• Check the Technical Hubs directory for active hubs.";
      return (
        `### 🚀 Active Events & Hackathons\n\n${evList}\n\n` +
        `**Specialized Technical Hubs:**\n${hubsList}\n\n` +
        `Browse events under [Events](/events) or join your department's [Technical Hubs](/hubs)!`
      );
    }

    if (q.includes("rule") || q.includes("policy") || q.includes("requirement") || q.includes("limit")) {
      return (
        `### 📜 GM Portal Operational Policies\n\n` +
        `1. **Group Membership Limits:** Minimum ${minMembers} members, maximum ${maxMembers} members.\n` +
        `2. **4 Mandatory Leadership Roles:** Every active squad must assign a \`CAPTAIN\`, \`VICE_CAPTAIN\`, \`STRATEGIST\`, and \`MANAGER\`.\n` +
        `3. **Change Day Protocol:** ${
          rules.enforceChangeDayForLeave
            ? "Group membership leave/transfer changes are enforced on designated Change Days."
            : "Roster changes follow admin-configured operational policy."
        }\n` +
        `4. **Incubation Window:** ${rules.incubationDurationDays ?? 1} day(s).\n` +
        `5. **Single Active Group:** A student can belong to at most 1 active squad at any time.`
      );
    }

    const phaseSummaryLine = phase?.phase_name
      ? `• **Phase & Timeline:** ${phase.phase_name} schedule and Change Day countdown`
      : "• **Phase & Timeline:** Current phase schedule and Change Day status";
    return (
      `Hello **${userContext.name}**! I'm your GM Portal Support Assistant.\n\n` +
      `I can help you with:\n` +
      `• **Points & Ledgers:** Current base points and recent activity\n` +
      `• **Squad Status:** Your group roster, leadership board, and tier\n` +
      `${phaseSummaryLine}\n` +
      `• **On-Duty Requests:** OD application status and approval workflow\n` +
      `• **Portal Rules:** Group size constraints and leadership policies\n\n` +
      `What would you like to check?`
    );
  }

  /**
   * Persist or deduplicate an escalated support ticket and notify admins.
   */
  async persistEscalationIfNeeded({
    user,
    userContext,
    globalContext,
    userMessage,
    conversationHistory,
    triage,
    triageSource
  }) {
    if (!ESCALATION_RESOLUTION_TYPES.has(triage.resolutionType) || !user?.userId) {
      return { ticket: null, deduplicated: false };
    }

    try {
      const existing = await supportRepository.findRecentOpenTicket(user.userId, triage.category, 24);
      if (existing) {
        const updated = await supportRepository.appendTicketFollowUp(
          existing.ticketId,
          userMessage,
          triage.triageSummary,
          triage.priority
        );
        return { ticket: updated || existing, deduplicated: true };
      }

      const ticket = await supportRepository.createTicket({
        userId: user.userId,
        studentId: userContext.studentId || null,
        userRole: userContext.role || user.role || "USER",
        userName: userContext.name || user.name || null,
        userQuery: userMessage,
        conversationExcerpt: Array.isArray(conversationHistory) ? conversationHistory.slice(-6) : [],
        category: triage.category,
        priority: triage.priority,
        resolutionType: triage.resolutionType,
        targetQueue: triage.targetQueue,
        triageSummary: triage.triageSummary,
        aiConfidence: triage.confidence,
        aiDraftReply: triage.reply,
        triageSource,
        contextSnapshot: {
          user: {
            studentId: userContext.studentId || null,
            totalBasePoints: userContext.totalBasePoints ?? null,
            group: userContext.group
              ? {
                  groupCode: userContext.group.groupCode,
                  groupName: userContext.group.groupName,
                  tier: userContext.group.tier,
                  myRole: userContext.group.myRole
                }
              : null,
            recentOnDutyCount: userContext.onDutyRequests?.length ?? 0
          },
          activePhase: globalContext?.activePhase?.phase_name || null
        }
      });

      try {
        broadcastAdminNotifications({
          type: "SUPPORT_TRIAGE_ESCALATION",
          ticketId: ticket.ticketId,
          ticketCode: ticket.ticketCode,
          category: ticket.category,
          priority: ticket.priority,
          targetQueue: ticket.targetQueue,
          triageSummary: ticket.triageSummary,
          userName: ticket.userName
        });
      } catch (notifyErr) {
        console.warn("[SupportService] Admin realtime notification skipped:", notifyErr.message);
      }

      return { ticket, deduplicated: false };
    } catch (err) {
      console.error("[SupportService] Failed persisting triage ticket:", err.message);
      return { ticket: null, deduplicated: false };
    }
  }

  /**
   * Main triage + conversational interface.
   */
  async generateResponse(user, userMessage, conversationHistory = []) {
    const [userContext, globalContext] = await Promise.all([
      this.getUserContext(user),
      this.getGlobalContext()
    ]);

    const apiKey = env.geminiApiKey || process.env.GEMINI_API_KEY?.trim();
    let mode = "DATABASE_DIRECT";
    let triage;

    if (apiKey) {
      try {
        triage = await runGeminiTriage(
          apiKey,
          userContext,
          globalContext,
          userMessage,
          conversationHistory
        );
        mode = "GEMINI_TRIAGE";
      } catch (err) {
        console.warn(`[SupportService] Gemini triage failed: ${err.message}. Falling back to deterministic triage.`);
        const deterministicReply = this.generateDeterministicResponse(userContext, globalContext, userMessage);
        triage = classifyDeterministicTriage(userContext, globalContext, userMessage, deterministicReply);
        mode = "DATABASE_FALLBACK";
      }
    } else {
      const deterministicReply = this.generateDeterministicResponse(userContext, globalContext, userMessage);
      triage = classifyDeterministicTriage(userContext, globalContext, userMessage, deterministicReply);
    }

    const { ticket, deduplicated } = await this.persistEscalationIfNeeded({
      user,
      userContext,
      globalContext,
      userMessage,
      conversationHistory,
      triage,
      triageSource: mode
    });

    let finalReply = triage.reply;
    if (ticket) {
      const statusLabel = deduplicated
        ? `Added your follow-up to existing open ticket **#${ticket.ticketCode}**`
        : `Logged triage ticket **#${ticket.ticketCode}**`;
      finalReply +=
        `\n\n---\n` +
        `🎫 **Automated Triage:** ${statusLabel} · Queue: \`${ticket.targetQueue}\` · Priority: \`${ticket.priority}\``;
    }

    const suggestions = this.getSuggestionsForUser(userContext, globalContext);

    return {
      success: true,
      reply: finalReply,
      mode,
      triage: {
        category: triage.category,
        priority: triage.priority,
        resolutionType: triage.resolutionType,
        targetQueue: triage.targetQueue,
        triageSummary: triage.triageSummary,
        suggestedRoute: triage.suggestedRoute,
        confidence: triage.confidence,
        escalated: Boolean(ticket),
        deduplicated,
        ticketId: ticket?.ticketId || null,
        ticketCode: ticket?.ticketCode || null,
        ticketStatus: ticket?.status || null
      },
      suggestions,
      userRole: userContext.role
    };
  }

  getSuggestionsForUser(userContext, globalContext = {}) {
    const activePhaseName = globalContext?.activePhase?.phase_name;
    const phaseQuestion = activePhaseName
      ? `📅 When does ${activePhaseName} end?`
      : "📅 What is the current phase schedule?";
    const adminPhaseQuestion = activePhaseName
      ? `📅 Current ${activePhaseName} Details`
      : "📅 Current Phase Details";

    if (userContext.role === "STUDENT") {
      return [
        "💰 How many points do I have?",
        "🛡️ Who is in my squad?",
        phaseQuestion,
        "✅ Am I eligible for bonus?",
        "📄 Check my OD request status",
        "📜 What are the group rules?"
      ];
    }
    return [
      "📊 Portal System Overview",
      adminPhaseQuestion,
      "🛡️ Active Group Leadership Rules",
      "📄 Pending On-Duty Requests",
      "📜 Operational Policies"
    ];
  }

  async getMyTickets(user) {
    if (!user?.userId) return [];
    return supportRepository.listTicketsByUser(user.userId);
  }

  async listTickets(filters = {}) {
    const [listResult, summary] = await Promise.all([
      supportRepository.listTickets(filters),
      supportRepository.getTicketSummaryCounts()
    ]);
    return {
      ...listResult,
      summary
    };
  }

  async updateTicketStatus(ticketId, adminUser, { status, resolutionNote }) {
    if (!TICKET_STATUSES.includes(status)) {
      const error = new Error(`Invalid ticket status. Allowed: ${TICKET_STATUSES.join(", ")}`);
      error.statusCode = 400;
      throw error;
    }

    const updated = await supportRepository.updateTicketStatus(ticketId, {
      status,
      resolutionNote: resolutionNote ? String(resolutionNote).trim() : null,
      assignedAdminUserId: adminUser?.userId || null
    });

    if (!updated) {
      const error = new Error("Support triage ticket not found.");
      error.statusCode = 404;
      throw error;
    }

    return updated;
  }
}

module.exports = new SupportService();
