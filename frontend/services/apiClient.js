// Supabase-ready frontend data-access adapter.
// Currently backed by EcoTrack's authenticated REST API (/api/*);
// swap implementations here when connecting directly to Supabase Client + Edge Functions.

export async function apiRequest(url, options = {}) {
  const fetchOpts = {
    method: options.method || 'GET',
    credentials: 'same-origin',
    headers: { ...(options.headers || {}) },
  };
  if (options.body !== undefined) {
    fetchOpts.headers['Content-Type'] = 'application/json';
    fetchOpts.body = JSON.stringify(options.body);
  }
  const resp = await fetch(url, fetchOpts);
  let data = {};
  try {
    data = await resp.json();
  } catch {
    data = {};
  }
  if (!resp.ok) {
    throw new Error(data.error || `Request failed (${resp.status})`);
  }
  return data;
}

export const dataClient = {
  getHealth: () => apiRequest('/api/health'),
  getMe: () => apiRequest('/api/auth/me'),
  login: (email, password) => apiRequest('/api/auth/login', { method: 'POST', body: { email, password } }),
  register: (payload) => apiRequest('/api/auth/register', { method: 'POST', body: payload }),
  logout: () => apiRequest('/api/auth/logout', { method: 'POST' }),
  updateProfile: (payload) => apiRequest('/api/profile', { method: 'PATCH', body: payload }),
  listFactors: () => apiRequest('/api/factors'),
  previewActivity: (payload) => apiRequest('/api/activities/preview', { method: 'POST', body: payload }),
  createActivity: (payload) => apiRequest('/api/activities', { method: 'POST', body: payload }),
  updateActivity: (id, payload) => apiRequest(`/api/activities/${id}`, { method: 'PATCH', body: payload }),
  listActivities: (queryString = '') => apiRequest(`/api/activities${queryString ? `?${queryString}` : ''}`),
  deleteActivity: (id) => apiRequest(`/api/activities/${id}`, { method: 'DELETE' }),
  getDashboard: (period, granularity, startDate = '', endDate = '') => {
    const params = new URLSearchParams({ period, granularity });
    if (period === 'custom') {
      if (startDate) params.set('start_date', startDate);
      if (endDate) params.set('end_date', endDate);
    }
    return apiRequest(`/api/dashboard?${params.toString()}`);
  },
  listCommunities: () => apiRequest('/api/communities'),
  joinCommunity: (community_id) => apiRequest('/api/communities/join', { method: 'POST', body: { community_id } }),
  listChallenges: () => apiRequest('/api/challenges'),
  joinChallenge: (id) => apiRequest(`/api/challenges/${id}/join`, { method: 'POST' }),
  getRewards: () => apiRequest('/api/rewards'),
  getAssistantHistory: () => apiRequest('/api/assistant/history'),
  askAssistant: (prompt) => apiRequest('/api/assistant/explain', { method: 'POST', body: { prompt } }),
  getAdminQueue: (status) => apiRequest(`/api/admin/review-queue?status=${encodeURIComponent(status)}`),
  getAdminChallenges: () => apiRequest('/api/admin/challenges'),
  getAdminAuditLogs: () => apiRequest('/api/admin/audit-logs'),
  reviewEvidence: (id, body) => apiRequest(`/api/admin/evidence/${id}/review`, { method: 'POST', body }),
  createChallenge: (body) => apiRequest('/api/admin/challenges', { method: 'POST', body }),
  toggleChallenge: (id, active) => apiRequest(`/api/admin/challenges/${id}`, { method: 'PATCH', body: { active } }),
  createCommunity: (body) => apiRequest('/api/admin/communities', { method: 'POST', body }),
};
