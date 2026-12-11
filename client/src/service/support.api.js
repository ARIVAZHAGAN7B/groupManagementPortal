import { api } from "../lib/api";

export async function sendSupportChatMessage(message, history = []) {
  const response = await api.post("/api/support/chat", {
    message,
    history
  });
  return response.data;
}

export async function fetchSupportSuggestions() {
  const response = await api.get("/api/support/suggestions");
  return response.data;
}

export async function fetchMySupportTickets() {
  const response = await api.get("/api/support/my-tickets");
  return response.data;
}

export async function fetchSupportTriageTickets(params = {}) {
  const response = await api.get("/api/support/tickets", { params });
  return response.data;
}

export async function updateSupportTriageTicket(ticketId, payload) {
  const response = await api.patch(`/api/support/tickets/${ticketId}`, payload);
  return response.data;
}
