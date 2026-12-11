const API_BASE_URL = import.meta.env?.VITE_API_URL || 'http://localhost:5000/api/v1';
const DEFAULT_TIMEOUT_MS = 25000;

class ApiClient {
  static getAuthHeader() {
    const token = localStorage.getItem('edusynk_jwt_token') || localStorage.getItem('skillnexus_jwt_token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  static async request(endpoint, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const maxAttempts = method === 'GET' && options.retry !== false ? 2 : 1;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs || DEFAULT_TIMEOUT_MS);

      try {
        const url = `${API_BASE_URL}${endpoint}`;
        const headers = this.getAuthHeader();
        const config = {
          ...options,
          signal: controller.signal,
          headers: {
            ...headers,
            ...(options.headers || {})
          }
        };

        const response = await fetch(url, config);
        const text = await response.text();
        let json = {};
        if (text) {
          try {
            json = JSON.parse(text);
          } catch {
            json = { detail: text };
          }
        }

        if (!response.ok) {
          const isTransientGateway = [502, 503, 504].includes(response.status);
          if (isTransientGateway && attempt < maxAttempts) {
            await new Promise((r) => setTimeout(r, 1200));
            continue;
          }
          const errorMessage =
            (typeof json.detail === 'string' ? json.detail : json.detail?.[0]?.msg) ||
            json.message ||
            `HTTP error ${response.status}`;
          throw new Error(errorMessage);
        }

        return json.data;
      } catch (err) {
        const reason = err.name === 'AbortError' ? 'Request timed out' : err.message;
        const canRetry = attempt < maxAttempts && (err.name === 'AbortError' || err.name === 'TypeError');
        if (canRetry) {
          await new Promise((r) => setTimeout(r, 1200));
          continue;
        }
        console.warn(`[API Client Warning] Endpoint ${endpoint} request failed: ${reason}. Using reactive local state fallback.`);
        throw new Error(reason);
      } finally {
        clearTimeout(timeoutId);
      }
    }
  }

  // Auth APIs
  static async login(email, password) {
    return await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  }

  static async register(userData) {
    return await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  }

  static async forgotPassword(email) {
    return await this.request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  }

  static async resetPassword(token, newPassword) {
    return await this.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword })
    });
  }

  // User APIs
  static async getUsers(activeUserId) {
    return await this.request('/users', { method: 'GET' }, activeUserId);
  }

  static async updateProfile(updateData, activeUserId) {
    return await this.request('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(updateData)
    }, activeUserId);
  }

  static async getSynergyScore(targetUserId, activeUserId) {
    return await this.request(`/users/${targetUserId}/synergy`, { method: 'GET' }, activeUserId);
  }

  // Skill APIs
  static async getSkills() {
    return await this.request('/skills', { method: 'GET' });
  }

  static async getSkillRequests() {
    return await this.request('/skills/requests', { method: 'GET' });
  }

  static async requestSkillTopic(skillName, category, activeUserId) {
    return await this.request('/skills/request', {
      method: 'POST',
      body: JSON.stringify({ skillName, category })
    }, activeUserId);
  }

  static async upvoteSkillTopic(requestId, activeUserId) {
    return await this.request(`/skills/request/${requestId}/upvote`, {
      method: 'POST'
    }, activeUserId);
  }

  // Exchange APIs
  static async getExchanges(activeUserId) {
    return await this.request('/exchanges', { method: 'GET' }, activeUserId);
  }

  static async createExchangeProposal(proposalData, activeUserId) {
    return await this.request('/exchanges', {
      method: 'POST',
      body: JSON.stringify(proposalData)
    }, activeUserId);
  }

  static async updateExchangeStatus(exchangeId, status, activeUserId) {
    return await this.request(`/exchanges/${exchangeId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    }, activeUserId);
  }

  static async addMilestone(exchangeId, title, activeUserId) {
    return await this.request(`/exchanges/${exchangeId}/milestones`, {
      method: 'POST',
      body: JSON.stringify({ title })
    }, activeUserId);
  }

  static async toggleMilestone(exchangeId, milestoneId, activeUserId) {
    return await this.request(`/exchanges/${exchangeId}/milestones/${milestoneId}`, {
      method: 'PATCH'
    }, activeUserId);
  }

  static async addSessionLog(exchangeId, sessionLog, activeUserId) {
    return await this.request(`/exchanges/${exchangeId}/sessions`, {
      method: 'POST',
      body: JSON.stringify(sessionLog)
    }, activeUserId);
  }

  static async submitFeedback(exchangeId, rating, comment, activeUserId) {
    return await this.request(`/exchanges/${exchangeId}/feedback`, {
      method: 'POST',
      body: JSON.stringify({ rating, comment })
    }, activeUserId);
  }

  // Message APIs
  static async getMessages(exchangeId, activeUserId) {
    return await this.request(`/messages/exchange/${exchangeId}`, { method: 'GET' }, activeUserId);
  }

  static async sendMessage(exchangeId, text, activeUserId) {
    return await this.request('/messages', {
      method: 'POST',
      body: JSON.stringify({ exchangeId, text })
    }, activeUserId);
  }

  // Moderation APIs
  static async submitSafetyReport(reportData, activeUserId) {
    return await this.request('/reports', {
      method: 'POST',
      body: JSON.stringify(reportData)
    }, activeUserId);
  }

  static async getSafetyReports(activeUserId) {
    return await this.request('/reports', { method: 'GET' }, activeUserId);
  }

  // Billing & Escrow APIs
  static async getBillingHistory() {
    return await this.request('/billing/history', { method: 'GET' });
  }

  static async createCheckoutSession(payload, idempotencyKey) {
    return await this.request('/billing/checkout-session', {
      method: 'POST',
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
      body: JSON.stringify(payload)
    });
  }

  static async releaseEscrow(paymentId) {
    return await this.request(`/billing/escrow/${paymentId}/release`, {
      method: 'POST'
    });
  }
}

export default ApiClient;
