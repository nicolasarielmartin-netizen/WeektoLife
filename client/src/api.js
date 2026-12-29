const BASE = '/api';
const TOKEN_KEY = 'weektolife_token';

export const session = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

const parse = async (r) => {
  if (r.status === 401) {
    session.clear();
    window.dispatchEvent(new Event('auth:expired'));
  }
  if (!r.ok) {
    const body = await r.json().catch(() => ({}));
    const err = new Error(body.error ?? `Error ${r.status}`);
    err.status = r.status;
    throw err;
  }
  if (r.status === 204) return null;
  return r.json();
};


const headers = (hasBody) => {
  const h = {};
  if (hasBody) h['Content-Type'] = 'application/json';
  const token = session.get();
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
};

const send = (method) => (path, body) =>
  fetch(BASE + path, {
    method,
    headers: headers(body !== undefined),
    body: body === undefined ? undefined : JSON.stringify(body),
  }).then(parse);

export const api = {
  get: (path) => fetch(BASE + path, { headers: headers(false) }).then(parse),
  post: send('POST'),
  put: send('PUT'),
  del: (path) => fetch(BASE + path, { method: 'DELETE', headers: headers(false) }).then(parse),
};

export const add = async (activity, day, value = 1, { onSuccess, onError } = {}) => {
  try {
    await api.post('/completions', { activity, day, value });
    await onSuccess?.();
  } catch (e) {
    onError?.(e);
  }
};