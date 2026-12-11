// Tiny fetch wrapper. Every call returns parsed JSON or throws Error(message).
export async function api(method, path, body) {
  const init = { method, headers: {} };
  if (body !== undefined) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(path, init);
  } catch {
    throw new Error("Cannot reach the server. Is it still running?");
  }
  const data = await res.json().catch(() => ({}));
  if (data.offline) {
    // The service worker answers this when the phone cannot reach the laptop.
    const err = new Error("You are offline. This will work again when you reconnect to the class Wi-Fi.");
    err.offline = true;
    throw err;
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const get = (p) => api("GET", p);
export const post = (p, b) => api("POST", p, b ?? {});
export const put = (p, b) => api("PUT", p, b);
export const del = (p) => api("DELETE", p);

/** Redirect to the login page unless the session has the wanted role. */
export async function requireRole(role) {
  let s;
  try {
    s = await get("/api/auth/session");
  } catch (err) {
    if (err.offline) return { role, offline: true }; // keep the cached app usable offline
    throw err;
  }
  if (s.role !== role) {
    location.replace("/");
    throw new Error("redirecting");
  }
  return s;
}

export async function logout() {
  await post("/api/auth/logout");
  location.replace("/");
}
