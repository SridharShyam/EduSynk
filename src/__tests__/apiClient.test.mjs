import test from 'node:test';
import assert from 'node:assert/strict';

const storage = new Map();
globalThis.localStorage = {
  getItem: (key) => (storage.has(key) ? storage.get(key) : null),
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key),
  clear: () => storage.clear(),
};

// Minimal import.meta.env shim for Node ESM test execution
import ApiClient from '../services/apiClient.js';

test('getAuthHeader includes Bearer token when present', () => {
  localStorage.clear();
  assert.deepEqual(ApiClient.getAuthHeader(), { 'Content-Type': 'application/json' });

  localStorage.setItem('edusynk_jwt_token', 'jwt_abc_123');
  assert.deepEqual(ApiClient.getAuthHeader(), {
    'Content-Type': 'application/json',
    Authorization: 'Bearer jwt_abc_123',
  });
});

test('GET request retries once on transient 503 cold-start response', async () => {
  let calls = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    calls += 1;
    if (calls === 1) {
      return new Response(JSON.stringify({ detail: 'Service waking up' }), { status: 503 });
    }
    return new Response(JSON.stringify({ data: { ok: true } }), { status: 200 });
  };

  try {
    const data = await ApiClient.request('/health');
    assert.deepEqual(data, { ok: true });
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('POST request does not retry on 401 and surfaces server detail', async () => {
  let calls = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    calls += 1;
    return new Response(JSON.stringify({ detail: 'Invalid email or password.' }), { status: 401 });
  };

  try {
    await assert.rejects(
      () => ApiClient.request('/auth/login', { method: 'POST', body: '{}' }),
      /Invalid email or password\./
    );
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
