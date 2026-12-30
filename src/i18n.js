// Song ngữ VI/EN cho Simulation World.
export const STRINGS = {
  vi: { level: 'Cấp', chapter: 'Theme', score: 'Điểm', claim: 'Nhận quà', claimed: 'Đã nhận hôm nay',
    streak: 'Chuỗi {n} ngày', shop: 'Cửa hàng', album: 'Album', daily: 'Hằng ngày',
    missions: 'Nhiệm vụ', music: 'Nhạc', sfx: 'Hiệu ứng', guest: 'Khách', linked: 'Đã liên kết email',
    invalidEmail: 'Email chưa đúng', bugQueued: 'Đã xếp hàng báo lỗi (gửi khi có mạng)',
    paywallUnavailable: 'Thanh toán thật chưa bật — mua ở đây là sandbox thử nghiệm, không trừ tiền.',
    offline: 'Ngoại tuyến — đã lưu trên máy', feed:'Cho ăn dế', mist:'Phun sương', bask:'Bật đèn sưởi', clean:'Dọn chuồng', collect:'Thu thập da lột', catchCricket:'🎯 Bắt dế', tapHint:'Chạm vào bé bò sát để vuốt ve · hint: giữ no/vui/khỏe trên 50 để lớn nhanh', hint: 'Gợi ý: giữ no/vui/khỏe trên 50, thu thập khi trưởng thành ≥30',
    synced: '☁ Đã đồng bộ', missionDone: '✅ Nhiệm vụ xong +{n}', comboBonus: 'Combo thưởng +{n}🪙',
    entSandbox: '⭐ Đang có quyền sandbox: {what} · {n} biên lai sandbox', 'entSandbox.one': '⭐ Đang có quyền sandbox: {what} · {n} biên lai sandbox', 'entSandbox.other': '⭐ Đang có quyền sandbox: {what} · {n} biên lai sandbox', noAds: 'Tắt quảng cáo',
    bestValue: 'TIẾT KIỆM NHẤT', trialDays: 'DÙNG THỬ {n} NGÀY', buySandbox: 'Mua sandbox',
    confirmSandbox: 'Xác nhận sandbox {price}? (không trừ tiền)', sandboxArm: 'Sandbox {name}: bấm Xác nhận để thử, không trừ tiền', restoreChecking: 'Đang kiểm tra giao dịch…', sandboxDone: 'Sandbox: {name} (không trừ tiền thật)',
    rewardedTitle: '📺 Quảng cáo thưởng TEST', rewardedToday: '{n}/{cap} lượt hôm nay · +100🪙 +5 thức ăn/lượt',
    watchRewarded: 'Xem quảng cáo TEST', rewardedEmpty: 'Đã hết lượt quảng cáo thưởng hôm nay',
    rewardedDone: 'Quảng cáo TEST ({id}): +100🪙 +5 thức ăn',
    restoreTitle: '↩ Khôi phục mua', restoreNote: 'Chỉ tin quyền từ máy chủ; biên lai sandbox không mở quyền thật.',
    restoreBtn: 'Khôi phục từ máy chủ', msRestore: 'Khôi phục mua Microsoft', msCheckPrice: 'xem giá trên Microsoft Store', restored: 'Đã khôi phục quyền từ máy chủ',
    noEntitlement: 'Chưa có quyền mua trên máy chủ (sandbox không mở quyền)',
    coins: '{n} xu', 'coins.one': '{n} xu', 'coins.other': '{n} xu', starterSpecies: 'Loài khởi đầu', adopt: 'Đón về', owned: 'Đã có', decorate: 'Trang trí',
    albumHint: 'Mở khóa tranh khi nâng cấp nơi ở / thu thập', visit: 'Ghé thăm',
    visitDone: 'Ghé thăm {name}: +10 xu giao lưu', refreshed: 'Đã làm mới trạng thái',
    collection3d: '🧊 Bộ sưu tập 3D', allStatsGreat: 'Mọi chỉ số đều tốt',
    weakest: 'Yếu nhất: {stat} {value}/100 — hãy chăm sóc ngay', collectPct: 'Thu thập {n}%' },
  en: { level: 'Level', chapter: 'Theme', score: 'Score', claim: 'Claim gift', claimed: 'Claimed today',
    streak: '{n}-day streak', shop: 'Shop', album: 'Album', daily: 'Daily',
    missions: 'Missions', music: 'Music', sfx: 'Sound FX', guest: 'Guest', linked: 'Email linked',
    invalidEmail: 'Invalid email', bugQueued: 'Bug report queued (sends when online)',
    paywallUnavailable: 'Real payments are off — purchases here are sandbox tests, no charge.',
    offline: 'Offline — saved on this device', feed:'Feed crickets', mist:'Mist', bask:'Basking lamp', clean:'Clean terrarium', collect:'Collect shed skin', catchCricket:'🎯 Catch crickets', tapHint:'Tap your reptile to pet it · hint: keep hunger/happy/health above 50 to grow fast', hint: 'Hint: keep hunger/happy/health above 50, collect at growth ≥30',
    synced: '☁ Synced', missionDone: '✅ Mission done +{n}', comboBonus: 'Combo bonus +{n}🪙',
    entSandbox: '⭐ Sandbox entitlement active: {what} · {n} sandbox receipts', 'entSandbox.one': '⭐ Sandbox entitlement active: {what} · {n} sandbox receipt', 'entSandbox.other': '⭐ Sandbox entitlement active: {what} · {n} sandbox receipts', noAds: 'No ads',
    bestValue: 'BEST VALUE', trialDays: '{n}-DAY TRIAL', buySandbox: 'Buy sandbox',
    confirmSandbox: 'Confirm sandbox {price}? (no charge)', sandboxArm: 'Sandbox {name}: tap Confirm to try, no charge', restoreChecking: 'Checking purchases…', sandboxDone: 'Sandbox: {name} (no real charge)',
    rewardedTitle: '📺 Rewarded ad TEST', rewardedToday: '{n}/{cap} today · +100🪙 +5 food each',
    watchRewarded: 'Watch rewarded TEST', rewardedEmpty: 'No rewarded ads left today',
    rewardedDone: 'Rewarded TEST ({id}): +100🪙 +5 food',
    restoreTitle: '↩ Restore purchases', restoreNote: 'Only server entitlements count; sandbox receipts unlock nothing real.',
    restoreBtn: 'Restore from server', msRestore: 'Restore Microsoft purchases', msCheckPrice: 'see price on Microsoft Store', restored: 'Entitlement restored from server',
    noEntitlement: 'No purchase entitlement on server (sandbox unlocks nothing)',
    coins: '{n} coins', 'coins.one': '{n} coin', 'coins.other': '{n} coins', starterSpecies: 'Starter species', adopt: 'Adopt', owned: 'Owned', decorate: 'Decorate',
    albumHint: 'Unlock art by upgrading the habitat / collecting', visit: 'Visit',
    visitDone: 'Visited {name}: +10 social coins', refreshed: 'State refreshed',
    collection3d: '🧊 3D collection', allStatsGreat: 'All stats look great',
    weakest: 'Weakest: {stat} {value}/100 — care for it now', collectPct: 'Collect {n}%' },
};
/** BCP-47 → 'vi'|'en' by primary subtag ('en-US'→en, 'vi-VN'→vi). */
export function normalizeLang(value, fallback = 'vi') {
  const primary = String(value ?? '').toLowerCase().split(/[-_]/)[0];
  return primary === 'en' || primary === 'vi' ? primary : fallback;
}
export const localeTag = (lang) => (normalizeLang(lang) === 'vi' ? 'vi-VN' : 'en-US');
export function formatNumber(lang, value, options) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return new Intl.NumberFormat(localeTag(lang), options).format(n);
}
/** 'YYYY-MM-DD' or Date → localized date; impossible/malformed → '—'. */
export function formatDate(lang, value) {
  let date;
  if (value instanceof Date) date = value;
  else {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? ''));
    if (!m) return '—';
    date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (date.getFullYear() !== Number(m[1]) || date.getMonth() !== Number(m[2]) - 1 || date.getDate() !== Number(m[3])) return '—';
  }
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(localeTag(lang), { weekday: 'short', month: 'short', day: 'numeric' }).format(date);
}
export function t(lang, key, vars = {}) {
  const loc = normalizeLang(lang);
  let s = STRINGS[loc][key] || key;
  for (const [k, v] of Object.entries(vars))
    s = s.split('{' + k + '}').join(typeof v === 'number' ? formatNumber(loc, v) : String(v));
  return s;
}

/** Plural-aware t(): key.one/key.other via Intl.PluralRules (EN 1 coin/receipt). */
export function tn(lang, key, n, vars = {}) {
  const loc = normalizeLang(lang);
  const cat = new Intl.PluralRules(localeTag(loc)).select(Number(n));
  const k = STRINGS[loc][key + '.' + cat] ? key + '.' + cat : key;
  return t(loc, k, { n, ...vars });
}
