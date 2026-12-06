const ACCESS_TOKEN_KEY = "oraclys-access-token";

export function getAccessToken() {
  try {
    return localStorage.getItem(ACCESS_TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setAccessToken(token) {
  try {
    if (token) localStorage.setItem(ACCESS_TOKEN_KEY, token);
    else localStorage.removeItem(ACCESS_TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

export async function apiFetch(url, options = {}) {
  const opts = { ...options };
  const headers = new Headers(opts.headers || {});
  const token = getAccessToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
    headers.set("X-Oraclys-Token", token);
  }
  if (opts.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  opts.headers = headers;
  const res = await fetch(url, opts);
  if (res.status === 401) {
    setAccessToken("");
    const gate = document.getElementById("access-gate");
    const notice = document.getElementById("content-notice");
    const main = document.getElementById("main-app");
    if (gate) gate.hidden = false;
    if (notice) notice.hidden = true;
    if (main) main.hidden = true;
    const status = document.getElementById("access-status");
    if (status) status.textContent = "Session ended. Enter the code again.";
  }
  return res;
}

export function showAccessGate(msg) {
  const gate = document.getElementById("access-gate");
  const notice = document.getElementById("content-notice");
  const main = document.getElementById("main-app");
  if (gate) gate.hidden = false;
  if (notice) notice.hidden = true;
  if (main) main.hidden = true;
  const status = document.getElementById("access-status");
  if (status && msg) status.textContent = msg;
}

export function hideAccessGate() {
  const gate = document.getElementById("access-gate");
  if (gate) gate.hidden = true;
}

export async function verifyAccessSession() {
  const token = getAccessToken();
  if (!token) return false;
  try {
    const res = await fetch("/api/auth", {
      method: "GET",
      headers: { Authorization: `Bearer ${token}`, "X-Oraclys-Token": token },
    });
    const data = await res.json().catch(() => ({}));
    return Boolean(res.ok && data.ok);
  } catch {
    return false;
  }
}

export function bindAccessGate(NOTICE_KEY, onUnlock) {
  const form = document.getElementById("access-form");
  const status = document.getElementById("access-status");
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const password = (document.getElementById("access-password")?.value || "").trim();
    if (!password) {
      if (status) status.textContent = "Enter the session code.";
      return;
    }
    if (status) status.textContent = "Checking…";
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.token) {
        if (status) status.textContent = data.error || "Invalid session code.";
        return;
      }
      setAccessToken(data.token);
      const pw = document.getElementById("access-password");
      if (pw) pw.value = "";
      if (status) status.textContent = "";
      hideAccessGate();
      const notice = document.getElementById("content-notice");
      const main = document.getElementById("main-app");
      if (localStorage.getItem(NOTICE_KEY) === "1") {
        if (notice) notice.hidden = true;
        if (main) main.hidden = false;
      } else {
        if (notice) notice.hidden = false;
        if (main) main.hidden = true;
      }
      try {
        if (typeof onUnlock === "function") onUnlock();
      } catch (err) {
        console.warn("onUnlock", err);
      }
    } catch {
      if (status) status.textContent = "Could not reach the service.";
    }
  });
}

export async function bootAccess(NOTICE_KEY, onUnlock) {
  bindAccessGate(NOTICE_KEY, onUnlock);
  const ok = await verifyAccessSession();
  if (!ok) {
    setAccessToken("");
    showAccessGate("");
    return false;
  }
  hideAccessGate();
  return true;
}
