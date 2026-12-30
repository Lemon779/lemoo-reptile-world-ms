// Backend + analytics SDK — Reptile World (Worker + D1 riêng, 0 vốn).
// Sự kiện ẩn danh {app,event,day,install_hash} gửi thật về backend;
// không dữ liệu cá nhân, không level id, không free text trong events.
// Đồng bộ profile: guest token tự tạo (lưu local), sync khi thắng màn /
// mở app; email code qua /auth/request-code (provider chưa cấu hình thì
// backend trả delivery=pending_provider trung thực, không bịa mã).
export const APP_ID = "reptile-world";
export const BACKEND_URL = "https://lemoo-reptile-world-backend.ptptptptc.workers.dev";
export const ANALYTICS_EVENTS = [
  "app_open", "first_open", "session_start", "session_end", "session_duration_0_1m", "session_duration_1_3m", "session_duration_3_10m", "session_duration_10m_plus", "return_d1", "return_d7", "rewarded_click", "rewarded_complete", "rewarded_reward", "rewarded_test_click", "package_click", "checkout_start", "level_start", "level_win", "level_fail", "booster_use",
  "rewarded_view", "paywall_view", "purchase", "bug_report",
  "order_complete", "daily_claim", "shop_view", "purchase_sandbox", "level_lose", "crash",
];
export const ANALYTICS_FUNNEL = ["app_open","first_open","session_start","level_start","level_win","level_lose","paywall_view","package_click","checkout_start","purchase"];
const HASH_KEY = "lemoo-reptile-world-install-hash";
const TOKEN_KEY = "lemoo-reptile-world-backend-token";
const VERSION_KEY = "lemoo-reptile-world-sync-version";
function store() { try { return globalThis.localStorage ?? null; } catch { return null; } }
function randomHash() {
  try {
    const b = new Uint8Array(32); crypto.getRandomValues(b);
    return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  } catch {
    let out = ""; while (out.length < 64) out += Math.random().toString(16).slice(2);
    return out.slice(0, 64);
  }
}
export function installHash() {
  const s = store(), saved = s?.getItem(HASH_KEY);
  if (saved && /^[0-9a-f]{64}$/.test(saved)) return saved;
  const hash = randomHash(); try { s?.setItem(HASH_KEY, hash); } catch {}
  return hash;
}
export function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function buildPayload(event, day = todayKey(), hash = installHash()) {
  return { app: APP_ID, event, day, install_hash: hash };
}
export function isTestTraffic() { try { const h=globalThis.location?.hostname||""; const q=globalThis.location?.search||""; return h==="localhost"||h==="127.0.0.1"||globalThis.navigator?.webdriver===true||/[?&](test|persona|bot)=1/.test(q); } catch { return false; } }
export function track(event) {
  if (!ANALYTICS_EVENTS.includes(event) || isTestTraffic()) return;
  try {
    const body = JSON.stringify(buildPayload(event));
    if (typeof navigator !== "undefined" && navigator.sendBeacon?.(
        `${BACKEND_URL}/events`, new Blob([body], { type: "text/plain" }))) return;
    void fetch(`${BACKEND_URL}/events`, { method: "POST", body, keepalive: true,
      headers: { "Content-Type": "application/json" } }).catch(() => {});
  } catch { /* đo lường không bao giờ chặn gameplay */ }
}
export async function fetchRemoteConfig() {
  if (isTestTraffic()) return null;
  try {
    const r = await fetch(`${BACKEND_URL}/config`);
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
async function api(path, { method = "GET", body, auth = false } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = store()?.getItem(TOKEN_KEY);
  // Backend token la randomHex(32)=64 hex; token sua tay khac dinh dang
  // khong duoc gui lam Bearer (va khong khoa ensureGuestToken vinh vien).
  if (auth && token && /^[0-9a-f]{64}$/.test(token)) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(`${BACKEND_URL}${path}`, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await r.json().catch(() => null);
  return { status: r.status, data };
}
export async function ensureGuestToken() {
  if (isTestTraffic()) return null;
  const s = store();
  const saved = s?.getItem(TOKEN_KEY);
  if (saved && /^[0-9a-f]{64}$/.test(saved)) return saved;
  try {
    const { status, data } = await api("/auth/guest", { method: "POST", body: {} });
    if (status === 200 && /^[0-9a-f]{64}$/.test(data?.token ?? '')) { s?.setItem(TOKEN_KEY, data.token); return data.token; }
  } catch {}
  return null;
}
export async function requestEmailCode(email) {
  return api("/auth/request-code", { method: "POST", body: { email } });
}
export async function verifyEmailCode(email, code) {
  const res = await api("/auth/verify", { method: "POST", body: { email, code } });
  if (res.status === 200 && /^[0-9a-f]{64}$/.test(res.data?.token ?? '')) store()?.setItem(TOKEN_KEY, res.data.token);
  return res;
}
export async function pullSync() { if (isTestTraffic()) return null; return api("/sync", { auth: true }); }
export async function syncProfile(profile) {
  if (!profile) return null;
  try {
    if (!(await ensureGuestToken())) return null;
    const s = store();
    let base = Number(s?.getItem(VERSION_KEY) || 0);
    if (!Number.isInteger(base) || base < 0) base = 0;
    const payload = () => ({ data: profile, base_version: base,
      client_updated_at: new Date().toISOString() });
    let res = await api("/sync", { method: "PUT", body: payload(), auth: true });
    if (res.status === 409 && Number.isInteger(res.data?.version) && res.data.version >= 0) {
      base = res.data.version;
      res = await api("/sync", { method: "PUT", body: payload(), auth: true });
    }
    if (res.status === 200 && Number.isInteger(res.data?.version) && res.data.version >= 0)
      s?.setItem(VERSION_KEY, String(res.data.version));
    return res;
  } catch { return null; }
}
let funnelStartedAt=0;
export function initFunnelSession() {
  try {
    const s=store(), today=todayKey(), firstKey=HASH_KEY+"-first-day";
    const first=s?.getItem(firstKey);
    if (!first) { s?.setItem(firstKey,today); track("first_open"); }
    else {
      const age=Math.round((Date.parse(today)-Date.parse(first))/86400000);
      if (age===1) track("return_d1"); if (age===7) track("return_d7");
    }
    funnelStartedAt=Date.now(); track("session_start");
    const end=()=>{ if(!funnelStartedAt)return; const sec=(Date.now()-funnelStartedAt)/1000; funnelStartedAt=0;
      track("session_end"); track(sec<60?"session_duration_0_1m":sec<180?"session_duration_1_3m":sec<600?"session_duration_3_10m":"session_duration_10m_plus"); };
    globalThis.addEventListener?.("pagehide",end); globalThis.document?.addEventListener?.("visibilitychange",()=>{if(globalThis.document.visibilityState==="hidden")end();});
  } catch {}
}
// Crash log (vòng 5, 26/12/2026): trước đây không bắt error/
// unhandledrejection nên crash vô hình, cột error_log backend luôn rỗng.
// Chỉ giữ kind + message đã sanitize (bỏ email/token dài/URL query),
// trần 20 mục, dedupe liên tiếp, tối đa 5 event crash/phiên tránh vòng
// lặp lỗi đốt rate-limit events. Không bao giờ ném lỗi ra gameplay.
const CRASH_KEY = "lemoo-reptile-world-crash-log";
export const CRASH_LOG_MAX = 20;
const CRASH_SEND_MAX = 5;
let crashMemory = [], crashSent = 0, crashInstalled = false;
export function sanitizeCrashMessage(raw) {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "<email>")
    .replace(/\b[0-9a-f]{32,}\b/gi, "<token>")
    .replace(/(https?:\/\/[^\s?#]+)[?#][^\s]*/g, "$1")
    .replace(/\s+/g, " ").trim().slice(0, 200);
}
export function sanitizeCrashEntry(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const kind = raw.kind === "rejection" ? "rejection" : raw.kind === "error" ? "error" : null;
  const message = sanitizeCrashMessage(raw.message);
  if (!kind || !message) return null;
  const at = Number.isFinite(raw.at) && raw.at > 0 ? Math.floor(raw.at) : 0;
  return { kind, message, at };
}
function loadCrashLog() {
  try {
    const parsed = JSON.parse(store()?.getItem(CRASH_KEY) || "[]");
    if (Array.isArray(parsed))
      return parsed.map(sanitizeCrashEntry).filter(Boolean).slice(-CRASH_LOG_MAX);
  } catch {}
  return [];
}
export function getCrashLog() {
  const merged = [...loadCrashLog()];
  for (const e of crashMemory)
    if (!merged.some((m) => m.kind === e.kind && m.message === e.message && m.at === e.at)) merged.push(e);
  return merged.slice(-CRASH_LOG_MAX);
}
export function recordCrash(kind, message, at = Date.now()) {
  try {
    const entry = sanitizeCrashEntry({ kind, message, at });
    if (!entry) return null;
    const log = getCrashLog(), last = log[log.length - 1];
    if (last && last.kind === entry.kind && last.message === entry.message) return null;
    log.push(entry);
    crashMemory = log.slice(-CRASH_LOG_MAX);
    try { store()?.setItem(CRASH_KEY, JSON.stringify(crashMemory)); } catch {}
    if (crashSent < CRASH_SEND_MAX) { crashSent++; track("crash"); }
    return entry;
  } catch { return null; }
}
export function installCrashLog(target = globalThis) {
  if (crashInstalled || typeof target?.addEventListener !== "function") return false;
  crashInstalled = true;
  target.addEventListener("error", (e) => {
    recordCrash("error", e?.error?.message || e?.message || "");
  });
  target.addEventListener("unhandledrejection", (e) => {
    recordCrash("rejection", e?.reason?.message || String(e?.reason ?? ""));
  });
  return true;
}
let inited = false;
export function initBackend(profile = null) {
  installCrashLog();
  if (inited) return; inited = true;
  track("app_open"); initFunnelSession();
  void fetchRemoteConfig();
  if (profile) void syncProfile(profile);
}
export function trackWin(profile = null) {
  track("level_win");
  if (profile) void syncProfile(profile);
}
