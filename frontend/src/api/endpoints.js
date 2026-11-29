// frontend/src/api/endpoints.js — owner F1.
// Central endpoint map. Keep in sync with docs/03-api-contract-v1.md.
export const endpoints = {
  register: "/auth/register",
  login: "/auth/login",
  refresh: "/auth/token/refresh",
  me: "/auth/me",
  teams: "/teams",
  teamMe: "/teams/me",
  adminTeams: "/admin/teams",
  paymentOrders: "/payments/orders",
  paymentVerify: "/payments/verify",
  paymentMe: "/payments/me",
  currentEvent: "/events/current",
  rounds: "/events/rounds",
  adminScores: "/admin/scores",
  leaderboard: "/leaderboard",
  announcements: "/announcements",
};
