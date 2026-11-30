const STORAGE_KEY = "tm_auth";

export class ApiError extends Error {
  constructor(status, message, fieldErrors = []) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export const getStoredAuth = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
};

export const setStoredAuth = (auth) => localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));

export const clearStoredAuth = () => localStorage.removeItem(STORAGE_KEY);

// Turns ASP.NET ProblemDetails / validation responses into one readable message.
function parseError(status, data) {
  if (data?.errors) {
    const messages = Object.values(data.errors).flat();
    return new ApiError(status, messages[0] ?? "Validation failed.", messages);
  }
  return new ApiError(status, data?.detail || data?.title || "Something went wrong.");
}

export async function api(path, { method = "GET", body, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const stored = getStoredAuth();
  if (auth && stored?.accessToken) headers.Authorization = `Bearer ${stored.accessToken}`;

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    // Expired/invalid token on a protected call: drop it and tell the app.
    if (res.status === 401 && auth) {
      clearStoredAuth();
      window.dispatchEvent(new Event("auth:expired"));
    }
    throw parseError(res.status, data);
  }
  return data;
}
