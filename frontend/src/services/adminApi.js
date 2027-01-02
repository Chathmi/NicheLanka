import { getToken } from './session';

const TOKEN_KEY = 'nl_admin_token';

let BASE = import.meta.env.VITE_API_URL;
if (!BASE) {
  BASE = '';
}

export function getAdminToken() {
  let adminToken = localStorage.getItem(TOKEN_KEY);
  if (adminToken) {
    return adminToken;
  }
  return getToken();
}

export function saveAdminToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAdminToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function formatError(payload, status) {
  let message = 'Request failed (' + status + ').';
  if (payload) {
    if (payload.error) {
      message = payload.error.code + ': ' + payload.error.message;
    }
  }
  return message;
}

export async function adminRequest(path, options) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getAdminToken();
  if (token) {
    headers.Authorization = 'Bearer ' + token;
  }

  let method = 'GET';
  let body = null;
  if (options) {
    if (options.method) {
      method = options.method;
    }
    if (options.body) {
      body = JSON.stringify(options.body);
    }
  }

  const requestOptions = { method: method, headers: headers };
  if (body) {
    requestOptions.body = body;
  }

  const response = await fetch(BASE + path, requestOptions);

  let payload = null;
  try {
    payload = await response.json();
  } catch  {
    payload = null;
  }

  if (!response.ok) {
    throw new Error(formatError(payload, response.status));
  }

  return payload.data;
}

function buildQuery(params) {
  const query = new URLSearchParams();
  const keys = Object.keys(params);
  let i;

  for (i = 0; i < keys.length; i++) {
    let value = params[keys[i]];
    if (value) {
      value = String(value).trim();
      if (value.length > 0) {
        query.set(keys[i], value);
      }
    }
  }

  const text = query.toString();
  if (text.length === 0) {
    return '';
  }
  return '?' + text;
}

export function loginAdmin(email, password) {
  return adminRequest('/api/auth/login', {
    method: 'POST',
    body: { email: email, password: password }
  });
}

export function fetchCurrentAdmin() {
  return adminRequest('/api/auth/me');
}

export function listUsers(filters) {
  return adminRequest('/api/admin/users' + buildQuery(filters));
}

export function updateUserRole(userId, role) {
  return adminRequest('/api/admin/users/' + encodeURIComponent(userId) + '/role', {
    method: 'PATCH',
    body: { role: role }
  });
}

export function listContributions(filters) {
  return adminRequest('/api/admin/contributions' + buildQuery(filters));
}

export function updateContribution(id, body) {
  return adminRequest('/api/admin/contributions/' + encodeURIComponent(id), {
    method: 'PATCH',
    body: body
  });
}

export function reviewRevision(id, body) {
  return adminRequest('/api/admin/contributions/' + encodeURIComponent(id) + '/revision', {
    method: 'PATCH',
    body: body
  });
}

export function listInquiries(filters) {
  return adminRequest('/api/admin/inquiries' + buildQuery(filters));
}

export function updateInquiry(id, body) {
  return adminRequest('/api/admin/inquiries/' + encodeURIComponent(id), {
    method: 'PATCH',
    body: body
  });
}

export function listAuditLogs(filters) {
  return adminRequest('/api/admin/audit-logs' + buildQuery(filters));
}

export function listPendingAttractions() {
  return adminRequest('/api/attractions/pending');
}

export function setAttractionStatus(id, status) {
  return adminRequest('/api/attractions/' + encodeURIComponent(id) + '/status', {
    method: 'PATCH',
    body: { status: status }
  });
}
