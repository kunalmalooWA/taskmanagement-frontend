import { ApiError, clearStoredAuth, getStoredAuth } from "./client";

// Downloads a file from an authenticated endpoint. A plain <a href> cannot send the JWT header,
// so this mirrors api() in client.js (same token, same 401 handling) but reads a blob.
export async function downloadPdf(path, filename) {
  const stored = getStoredAuth();
  const res = await fetch(`/api${path}`, {
    headers: stored?.accessToken ? { Authorization: `Bearer ${stored.accessToken}` } : {},
  });

  if (!res.ok) {
    if (res.status === 401) {
      clearStoredAuth();
      window.dispatchEvent(new Event("auth:expired"));
    }
    const data = await res.json().catch(() => null); // ProblemDetails from GlobalExceptionHandler
    throw new ApiError(res.status, data?.detail || data?.title || `Download failed (${res.status}).`);
  }

  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
