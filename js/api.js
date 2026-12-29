/* API Client + ETag 304 + OCC 409 + Zero-Local-PHI Auth */
(function (global) {
  'use strict';

  const TOKEN_KEY = 'cise2027_jwt';
  const REMEMBER_USER_KEY = 'cise2027_remembered_username';
  let lastEtag = null;
  let lastSnapshot = null;

  function getToken() {
    return sessionStorage.getItem(TOKEN_KEY) || '';
  }

  function setToken(tok) {
    if (tok) {
      sessionStorage.setItem(TOKEN_KEY, tok);
    } else {
      sessionStorage.removeItem(TOKEN_KEY);
    }
  }

  function clearSession() {
    setToken('');
    lastEtag = null;
    lastSnapshot = null;
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'LOGOUT_CLEAR_CACHE' });
    }
  }

  function isStaticMode() {
    return document.documentElement.getAttribute('data-static-mode') === '1';
  }

  async function request(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    if (isStaticMode() && method !== 'GET') {
      const err = new Error('Bản công khai chỉ xem — thao tác chỉnh sửa yêu cầu máy chủ nội bộ.');
      err.status = 403;
      err.code = 'STATIC_READ_ONLY';
      throw err;
    }

    const headers = Object.assign({}, options.headers || {});
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (options.json !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (options.etag) {
      headers['If-None-Match'] = options.etag;
    }

    const res = await fetch(path, {
      method: options.method || 'GET',
      headers,
      body: options.json !== undefined ? JSON.stringify(options.json) : options.body,
    });

    if (res.status === 304 && lastSnapshot) {
      return { notModified: true, data: lastSnapshot };
    }

    const text = await res.text();
    let body = {};
    try {
      body = text ? JSON.parse(text) : {};
    } catch (_) {
      body = { error: text || `HTTP ${res.status}` };
    }

    if (!res.ok) {
      const err = new Error(body.error || `Lỗi máy chủ (${res.status})`);
      err.status = res.status;
      err.code = body.code || '';
      throw err;
    }

    return { notModified: false, data: body, etag: res.headers.get('ETag') };
  }

  async function login(username, password, rememberUser) {
    const { data } = await request('/api/auth/login', {
      method: 'POST',
      json: { username, password },
    });
    setToken(data.token);
    if (rememberUser) {
      localStorage.setItem(REMEMBER_USER_KEY, username.trim());
    } else {
      localStorage.removeItem(REMEMBER_USER_KEY);
    }
    return data;
  }

  async function fetchSnapshot(force = false) {
    if (isStaticMode()) {
      const res = await fetch('./data/public_snapshot.json', {
        cache: force ? 'no-store' : 'default',
      });
      if (!res.ok) {
        const err = new Error(`Không thể tải dữ liệu công khai (${res.status})`);
        err.status = res.status;
        throw err;
      }
      lastSnapshot = await res.json();
      return lastSnapshot;
    }
    const out = await request('/api/data', { etag: force ? '' : lastEtag });
    if (!out.notModified) {
      lastSnapshot = out.data;
      if (out.etag) lastEtag = out.etag;
    }
    return lastSnapshot;
  }

  global.CiseAPI = {
    TOKEN_KEY,
    REMEMBER_USER_KEY,
    isStaticMode,
    getToken,
    setToken,
    clearSession,
    login,
    fetchSnapshot,
    request,
    patchSpeaker: (id, json) => request(`/api/speakers/${encodeURIComponent(id)}`, { method: 'PATCH', json }),
    patchRestricted: (id, json) => request(`/api/speakers/${encodeURIComponent(id)}/restricted`, { method: 'PATCH', json }),
    patchLogistics: (id, json) => request(`/api/speakers/${encodeURIComponent(id)}/logistics`, { method: 'PATCH', json }),
    confirmSpeaker: (id) => request(`/api/speakers/${encodeURIComponent(id)}/confirm`, { method: 'POST' }),
    uploadPortrait: (id, formData) => request(`/api/speakers/${encodeURIComponent(id)}/portrait`, { method: 'POST', body: formData }),
    createSession: (json) => request('/api/sessions', { method: 'POST', json }),
    patchSession: (sid, json) => request(`/api/sessions/${encodeURIComponent(sid)}`, { method: 'PATCH', json }),
    deleteSession: (sid) => request(`/api/sessions/${encodeURIComponent(sid)}`, { method: 'DELETE' }),
    patchMilestone: (mid, json) => request(`/api/milestones/${encodeURIComponent(mid)}`, { method: 'PATCH', json }),
    createComm: (json) => request('/api/comms', { method: 'POST', json }),
  };
})(window);
