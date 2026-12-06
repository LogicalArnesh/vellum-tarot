/**
 * Shared access gate for ORACLYS APIs.
 * Set ACCESS_PASSWORD in Vercel env (never commit it).
 * Optional ACCESS_SECRET hardens the session token.
 */
import crypto from "crypto";

export function accessConfigured() {
  return Boolean(String(process.env.ACCESS_PASSWORD || "").trim());
}

export function expectedToken() {
  const pwd = String(process.env.ACCESS_PASSWORD || "").trim();
  if (!pwd) return null;
  const salt = String(process.env.ACCESS_SECRET || process.env.ACCESS_PASSWORD || "oraclys").trim();
  return crypto.createHash("sha256").update(`oraclys-access:v1:${pwd}:${salt}`).digest("hex");
}

function timingSafeEqualStr(a, b) {
  try {
    const ba = Buffer.from(String(a || ""), "utf8");
    const bb = Buffer.from(String(b || ""), "utf8");
    if (ba.length !== bb.length) return false;
    return crypto.timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}

export function passwordMatches(input) {
  const expected = String(process.env.ACCESS_PASSWORD || "").trim();
  if (!expected) return false;
  return timingSafeEqualStr(String(input || "").trim(), expected);
}

export function readToken(req) {
  const h = req.headers || {};
  const auth = h.authorization || h.Authorization || "";
  if (typeof auth === "string" && auth.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7).trim();
  }
  const custom = h["x-oraclys-token"] || h["X-Oraclys-Token"];
  if (custom) return String(custom).trim();
  return "";
}

export function requireAccess(req) {
  if (!accessConfigured()) {
    return {
      status: 503,
      body: {
        error: "Access is locked. Set ACCESS_PASSWORD in the server environment.",
        code: "ACCESS_NOT_CONFIGURED",
      },
    };
  }
  const token = readToken(req);
  const expected = expectedToken();
  if (!token || !expected || !timingSafeEqualStr(token, expected)) {
    return {
      status: 401,
      body: { error: "Password required or session expired.", code: "UNAUTHORIZED" },
    };
  }
  return null;
}

export function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Oraclys-Token");
}
