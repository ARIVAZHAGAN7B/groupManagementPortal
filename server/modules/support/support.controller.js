const supportService = require("./support.service");

const chat = async (req, res) => {
  try {
    const { message, history } = req.body;

    if (!message || typeof message !== "string" || message.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Message is required and cannot be empty."
      });
    }

    const result = await supportService.generateResponse(req.user, message.trim(), history || []);
    return res.status(200).json(result);
  } catch (error) {
    console.error("[SupportController] Error in chat endpoint:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to process support request.",
      error: error.message
    });
  }
};

const getSuggestions = async (req, res) => {
  try {
    const [userContext, globalContext] = await Promise.all([
      supportService.getUserContext(req.user),
      supportService.getGlobalContext()
    ]);
    const suggestions = supportService.getSuggestionsForUser(userContext, globalContext);
    return res.status(200).json({
      success: true,
      suggestions,
      role: userContext.role,
      name: userContext.name
    });
  } catch (error) {
    console.error("[SupportController] Error in suggestions endpoint:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch suggestions."
    });
  }
};

const getMyTickets = async (req, res) => {
  try {
    const tickets = await supportService.getMyTickets(req.user);
    return res.status(200).json({
      success: true,
      tickets
    });
  } catch (error) {
    console.error("[SupportController] Error fetching user tickets:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch support tickets."
    });
  }
};

const listTickets = async (req, res) => {
  try {
    const { status, priority, category, targetQueue, search, limit, offset } = req.query;
    const result = await supportService.listTickets({
      status,
      priority,
      category,
      targetQueue,
      search,
      limit,
      offset
    });
    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    console.error("[SupportController] Error listing triage tickets:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to list support triage tickets."
    });
  }
};

const updateTicketStatus = async (req, res) => {
  try {
    const ticketId = Number(req.params.ticketId);
    if (!Number.isInteger(ticketId) || ticketId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid numeric ticketId is required."
      });
    }

    const { status, resolutionNote } = req.body || {};
    const ticket = await supportService.updateTicketStatus(ticketId, req.user, {
      status,
      resolutionNote
    });

    return res.status(200).json({
      success: true,
      ticket
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    if (statusCode >= 500) {
      console.error("[SupportController] Error updating triage ticket:", error);
    }
    return res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to update support triage ticket."
    });
  }
};

module.exports = {
  chat,
  getSuggestions,
  getMyTickets,
  listTickets,
  updateTicketStatus
};
