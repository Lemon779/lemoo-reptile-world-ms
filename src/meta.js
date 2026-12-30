import { normalizeLang } from './i18n.js';
// Meta Simulation: profile khách/email trên máy, tiến độ không tụt,
// nhiệm vụ ngày + streak, ví, paywall trung thực, kill switch, hàng đợi
// đồng bộ offline, báo lỗi. Logic thuần, storage tiêm vào.
export const DEFAULT_CONFIG = {
  killSwitch: { ads: false, paywall: false, leaderboard: true, daily: true, skills: true },
  adsEnabled: false, paywallEnabled: false, minVersion: '0.2.0', message: '',
};
export function applyRemoteConfig(local, remote) {
  if (!remote || typeof remote !== 'object') return { ...DEFAULT_CONFIG, ...local };
  return { ...DEFAULT_CONFIG, ...local, ...remote,
    killSwitch: { ...DEFAULT_CONFIG.killSwitch, ...(local?.killSwitch ?? {}), ...(remote.killSwitch ?? {}) } };
}
export const featureOn = (config, name) => config?.killSwitch?.[name] !== false;
export function newProfile(now = Date.now()) {
  return { id: 'guest-' + Math.random().toString(36).slice(2, 10), kind: 'guest',
    email: null, displayName: 'Hoa', createdAt: now, lang: 'vi', version: 2,
    progress: { level: 1, habitatLevel: 1, bestScore: 0, totalFed: 0, totalCollected: 0, visits: 0 },
    wallet: { coins: 200, gems: 5 },
    daily: { lastClaimDate: null, streak: 0, missionsDate: null, missions: [] },
    settings: { music: true, sfx: true, vibrate: true },
    syncQueue: [], bugReports: [], rewarded: { watchedToday: 0, credits: 0 },
    sandboxReceipts: [] };
}
export function linkEmail(profile, email) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email ?? '')) return { ok: false, reason: 'invalid-email' };
  profile.kind = 'email'; profile.email = email;
  if (!Array.isArray(profile.syncQueue)) profile.syncQueue = [];
  profile.syncQueue.push({ type: 'link-email', email, at: Date.now() });
  if (profile.syncQueue.length > 200) profile.syncQueue.splice(0, profile.syncQueue.length - 200);
  return { ok: true };
}
export function mergeProgress(a, b) {
  const out = {};
  const fin = v => Number.isFinite(v) && v > 0 ? v : 0;
  for (const k of ['level', 'habitatLevel', 'bestScore', 'totalFed', 'totalCollected', 'visits'])
    out[k] = Math.max(fin(a?.[k]), fin(b?.[k]));
  return out;
}
// Ngay lich LOCAL (khong UTC): nhiem vu/claim reset nua dem may nguoi choi,
// khong phai 07:00 VN nhu toISOString().slice(0,10) cu.
export const localDayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayKey = localDayKey;
export function prevDayKey(today) {
  const [y, m, dd] = today.split('-').map(Number);
  return localDayKey(new Date(y, m - 1, dd - 1));
}
export function dailyMissions(profile, today = dayKey()) {
  if (profile.daily.missionsDate === today && profile.daily.missions.length) {
    profile.daily.missions = canonicalMissions(profile.daily.missions);
    return profile.daily.missions;
  }
  profile.daily.missionsDate = today;
  profile.daily.missions = [
    { id: 'feed', target: 3, progress: 0, reward: 30, done: false },
    { id: 'collect', target: 1, progress: 0, reward: 40, done: false },
    { id: 'visit', target: 1, progress: 0, reward: 1, rewardKind: 'gems', done: false },
  ];
  return profile.daily.missions;
}
export function progressMission(profile, id, amount = 1) {
  const m = dailyMissions(profile).find(x => x.id === id);
  if (!m || m.done) return null;
  amount = Number.isFinite(amount) ? Math.max(0, Math.min(m.target, amount)) : 0;
  m.progress = Math.min(m.target, m.progress + amount);
  if (m.progress >= m.target) { m.done = true; return m; }
  return null;
}
export function claimDaily(profile, today = dayKey()) {
  const d = profile.daily;
  if (d.lastClaimDate === today) return { ok: false, reason: 'already-claimed' };
  const yesterday = prevDayKey(today);
  d.streak = d.lastClaimDate === yesterday ? d.streak + 1 : 1;
  d.lastClaimDate = today;
  return { ok: true, streak: d.streak, reward: 30 + Math.min(6, d.streak - 1) * 10 };
}
export function paywallState(config) {
  return config?.paywallEnabled && featureOn(config, 'paywall')
    ? { available: true, products: [{ id: 'pro_monthly' }, { id: 'remove_ads' }] }
    : { available: false, reason: 'store-not-connected', products: [] };
}
export function queueBugReport(profile, text, context = {}) {
  const report = { id: 'bug-' + Date.now().toString(36), text: String(text).slice(0, 1000),
    context, at: Date.now(), sent: false };
  if (!Array.isArray(profile.bugReports)) profile.bugReports = [];
  if (!Array.isArray(profile.syncQueue)) profile.syncQueue = [];
  profile.bugReports.push(report);
  if (profile.bugReports.length > 100) profile.bugReports.splice(0, profile.bugReports.length - 100);
  profile.syncQueue.push({ type: 'bug-report', id: report.id, at: report.at });
  if (profile.syncQueue.length > 200) profile.syncQueue.splice(0, profile.syncQueue.length - 200);
  return report;
}
// --- Profile validation (security round 4, 23/12/2026) ---
// loadProfile cu spread thang saved: missions reward sua tay thanh
// 1e9 xu/ngoc khi hoan thanh, rewarded.watchedToday am pha cap quang cao,
// sandboxReceipts/syncQueue/bugReports sai kieu lam crash spread/push,
// chuoi khong tran lam het quota localStorage. Dung lai profile sach:
// missions ve dung bang chuan (target/reward co dinh), so trong bien rong.
const _pnum = (v, lo, hi, dflt) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : dflt;
const _pint = (v, lo, hi, dflt) => Math.floor(_pnum(v, lo, hi, dflt));
const _pstr = (v, max, dflt) => typeof v === 'string' && v.trim()
  ? v.replace(/[<>\u0000-\u001f]/g, '').slice(0, max) || dflt : dflt;
const _dayKeyOk = v => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const [y, m, d] = v.split('-').map(Number), dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d ? v : null;
};
const MISSION_DEFS = [
  { id: 'feed', target: 3, reward: 30 },
  { id: 'collect', target: 1, reward: 40 },
  { id: 'visit', target: 1, reward: 1, rewardKind: 'gems' },
];
export function canonicalMissions(saved) {
  const byId = new Map((Array.isArray(saved) ? saved : [])
    .filter(m => m && typeof m === 'object').map(m => [m.id, m]));
  return MISSION_DEFS.map(def => {
    const m = byId.get(def.id) ?? {};
    const progress = _pint(m.progress, 0, def.target, 0);
    return { ...def, progress, done: m.done === true || progress >= def.target };
  });
}
const _objArr = (v, max) => (Array.isArray(v) ? v : [])
  .filter(x => x && typeof x === 'object' && !Array.isArray(x)).slice(-max);
export function loadProfile(storage, key, now = Date.now()) {
  try {
    const raw = storage?.getItem(key);
    if (raw && raw.length <= 2000000) {
      const saved = JSON.parse(raw), base = newProfile(now);
      if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return base;
      const email = typeof saved.email === 'string' && saved.email.length <= 254
        && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(saved.email) ? saved.email : null;
      const prog = saved.progress && typeof saved.progress === 'object' ? saved.progress : {};
      const wal = saved.wallet && typeof saved.wallet === 'object' ? saved.wallet : {};
      const dai = saved.daily && typeof saved.daily === 'object' ? saved.daily : {};
      const set = saved.settings && typeof saved.settings === 'object' ? saved.settings : {};
      const rew = saved.rewarded && typeof saved.rewarded === 'object' ? saved.rewarded : {};
      return {
        id: _pstr(saved.id, 64, base.id),
        kind: email ? 'email' : 'guest',
        email,
        displayName: _pstr(saved.displayName, 40, base.displayName),
        createdAt: _pnum(saved.createdAt, 0, now, now),
        lang: normalizeLang(saved.lang),
        version: 2,
        progress: {
          level: _pint(prog.level, 1, 999, 1),
          habitatLevel: _pint(prog.habitatLevel, 1, 999, 1),
          bestScore: _pint(prog.bestScore, 0, 1000000000, 0),
          totalFed: _pint(prog.totalFed, 0, 1000000000, 0),
          totalCollected: _pint(prog.totalCollected, 0, 1000000000, 0),
          visits: _pint(prog.visits, 0, 1000000000, 0),
        },
        wallet: { coins: _pint(wal.coins, 0, 10000000, 200),
                  gems: _pint(wal.gems, 0, 1000000, 5) },
        daily: {
          lastClaimDate: _dayKeyOk(dai.lastClaimDate),
          streak: _pint(dai.streak, 0, 10000, 0),
          missionsDate: _dayKeyOk(dai.missionsDate),
          missions: canonicalMissions(dai.missions),
        },
        settings: { music: set.music !== false, sfx: set.sfx !== false,
                    vibrate: set.vibrate !== false },
        syncQueue: _objArr(saved.syncQueue, 200),
        bugReports: _objArr(saved.bugReports, 100).map(r => ({
          id: _pstr(r.id, 64, 'bug'), text: _pstr(r.text, 1000, ''),
          context: r.context && typeof r.context === 'object' ? r.context : {},
          at: _pnum(r.at, 0, now, now), sent: r.sent === true })),
        rewarded: { dayKey: _dayKeyOk(rew.dayKey) ?? undefined,
                    watchedToday: _pint(rew.watchedToday, 0, 100, 0),
                    credits: _pint(rew.credits, 0, 1000000, 0) },
        sandboxReceipts: _objArr(saved.sandboxReceipts, 100)
          .filter(r => r.sandbox === true && typeof r.planId === 'string')
          .map(r => ({ planId: r.planId.slice(0, 64),
                       productId: _pstr(r.productId, 128, ''),
                       sandbox: true,
                       purchasedAt: _pstr(r.purchasedAt, 40, ''),
                       trialEndsAt: typeof r.trialEndsAt === 'string'
                         ? r.trialEndsAt.slice(0, 40) : null,
                       cancelled: r.cancelled === true })),
        // Quyen MS that (29/12): truoc day loadProfile lam roi msEntitlement
        // (Fish/Plant World deu giu sanitized) -> mua starter_pro/
        // unlock_lifetime xong reload la parseState cat pro/adsRemoved.
        // Chi giu boolean chuan + ownedIds chuoi cap, restore doi chieu lai.
        ...(saved.msEntitlement && typeof saved.msEntitlement === 'object'
          && !Array.isArray(saved.msEntitlement) ? {
          msEntitlement: { pro: saved.msEntitlement.pro === true,
            removeAds: saved.msEntitlement.removeAds === true,
            plus: saved.msEntitlement.plus === true,
            ownedIds: (Array.isArray(saved.msEntitlement.ownedIds)
              ? saved.msEntitlement.ownedIds
                  .filter(x => typeof x === 'string').map(x => x.slice(0, 128)).slice(0, 20)
              : []),
            verifiedAt: typeof saved.msEntitlement.verifiedAt === 'string'
              ? saved.msEntitlement.verifiedAt.slice(0, 40) : null },
        } : {}),
      };
    }
  } catch { /* save hong -> profile khach moi */ }
  return newProfile(now);
}
export function saveProfile(storage, profile, key) {
  try { storage?.setItem(key, JSON.stringify(profile)); return true; } catch { return false; }
}
