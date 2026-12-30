// GENERATED from src/app/billing.ts by scripts/build.mjs - do not edit.
/**
 * Sandbox billing + AdMob test mode — Reptile World.
 * Google official TEST ad units only until a real AdMob account is
 * approved; initializeForTesting stays true in sandbox. Restore goes
 * through the entitlement Worker; forged/local flags stay locked.
 */
import { parseServerEntitlement, resolveAccess, DEFAULT_ENTITLEMENT_API_URL,
         BILLING_APP_SLUG } from "./billing.js";
import { msIapEnabled, openDigitalGoodsService, fetchStorePrices,
  purchaseMsProduct, restoreMsPurchases } from "./digital-goods.js";
                                                             

export const ADMOB_TEST_APP_ID = "ca-app-pub-3940256099942544~3347511713";
export const ADMOB_TEST_REWARDED_UNIT = "ca-app-pub-3940256099942544/5224354917";
export const ADMOB_TEST_INTERSTITIAL_UNIT = "ca-app-pub-3940256099942544/1033173712";
export const ADMOB_CONFIG = {
  initializeForTesting: true,
  rewardedUnitId: ADMOB_TEST_REWARDED_UNIT,
  interstitialUnitId: ADMOB_TEST_INTERSTITIAL_UNIT,
  adsEnabled: false,
};

                                 
                                                                        
                                                 
 
export function sandboxPurchase(planId        , productId        ,
                                trialDays        , now = new Date())                 {
  return { planId, productId, sandbox: true, purchasedAt: now.toISOString(),
    trialEndsAt: trialDays > 0
      ? new Date(now.getTime() + trialDays * 86400000).toISOString() : null,
    cancelled: false };
}
export function sandboxCancel(receipt                )                 {
  return { ...receipt, cancelled: true };
}
/** Restore: server entitlement only; local/sandbox flags never unlock. */
export async function restorePurchases(appUserId        ,
    fetchFn               = fetch)                             {
  try {
    const url = DEFAULT_ENTITLEMENT_API_URL + "/entitlement?app=" +
      BILLING_APP_SLUG + "&app_user_id=" + encodeURIComponent(appUserId);
    const r = await fetchFn(url);
    if (!r.ok) return resolveAccess(true, parseServerEntitlement(null));
    return resolveAccess(true, parseServerEntitlement(await r.json()));
  } catch {
    return resolveAccess(true, parseServerEntitlement(null));
  }
}

/** Microsoft Digital Goods: co tat cung thi moi duong deu unavailable. */
export async function loadMsStorePrices(env                                                               ) {
  if (!msIapEnabled(env)) return new Map();
  return fetchStorePrices(await openDigitalGoodsService());
}
// app_user_id on dinh theo install: Worker bat buoc cho receipt/grant
// (thieu la 400, reconcile khong co dong doi chieu).
export function billingAppUserId()         {
  const key = "lemoo-reptile-world-billingAppUserId";
  try {
    const saved = localStorage.getItem(key);
    if (saved && /^[a-z]{2}_[0-9a-f]{12,24}$/.test(saved)) return saved;
  } catch { /* doc loi thi tao moi */ }
  let id        ;
  try {
    const bytes = new Uint8Array(12); crypto.getRandomValues(bytes);
    id = "rw_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  } catch { id = "rw_" + Math.random().toString(16).slice(2, 14).padEnd(12, "0"); }
  try { localStorage.setItem(key, id); } catch { /* dung id phien nay */ }
  return id;
}
// Bao da cap xu/quyen de doi chieu receipt<->grant (26/12 reconcile):
// moi loai goi ke ca coins=0 + restore; chi gui hash, Worker idempotent.
export async function reportMsGrant(productId        , purchaseTokenHash        , coins        ,
    fetchFn               = fetch)                   {
  try {
    const res = await fetchFn(`${DEFAULT_ENTITLEMENT_API_URL}/microsoft/grant`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ app: "reptile-world", app_user_id: billingAppUserId(), productId, purchaseTokenHash, coins: coins || 0 }),
    });
    return res.ok;
  } catch { return false; }
}
function wrapGrant(onGrant                                             ) {
  return async (coins        , hash        , pid        ) => {
    await onGrant?.(coins, hash, pid);
    void reportMsGrant(pid, hash, coins);
  };
}
export async function sendMsReceipt(productId        , purchaseToken        ,
    fetchFn               = fetch)                   {
  try {
    const res = await fetchFn(`${DEFAULT_ENTITLEMENT_API_URL}/microsoft/receipt`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ app: "reptile-world", app_user_id: billingAppUserId(), productId, purchaseToken }),
    });
    return res.ok;
  } catch { return false; }
}
const MS_CLAIMED_KEY = "lemoo-reptile-world-ms-claimed-v1";
export function msClaimedHashes()           {
  try {
    const v = JSON.parse(localStorage.getItem(MS_CLAIMED_KEY) || "[]");
    return Array.isArray(v) ? v.filter((h         ) => typeof h === "string") : [];
  } catch { return []; }
}
export function msGrantOpts(grantCoins                         , save             ) {
  return {
    isClaimed: (hash        ) => msClaimedHashes().includes(hash),
    claimedCount: (hash        ) => msClaimedHashes().filter(h => h === hash).length,
    // Multiset (27/12): cap that (coins>0) ghi them 1 lan hash ke ca
    // trung token; ghi hash TRUOC cap xu de crash khong cap trung.
    onGrant: (coins        , hash        ) => {
      if (coins > 0 || !msClaimedHashes().includes(hash)) {
        try { localStorage.setItem(MS_CLAIMED_KEY,
          JSON.stringify([...msClaimedHashes(), hash].slice(-200))); } catch { /* loi ve khach */ }
      }
      grantCoins(coins); save?.();
    },
  };
}
export function microsoftStoreEnv(hostname         = globalThis.location?.hostname || "") {
  return hostname.toLowerCase().startsWith("lemoo-reptile-world-ms.")
    ? { VITE_STORE_TARGET: "microsoft", VITE_MS_IAP_ENABLED: "true" } : {};
}
export async function purchaseMs(env                                                                          ,
    productId        , opts                                                           = {}) {
  if (!msIapEnabled(env)) return { status: "unavailable"         , reason: "ms_iap_disabled" };
  return purchaseMsProduct(await openDigitalGoodsService(), productId,
    { sendReceipt: sendMsReceipt, onGrant: wrapGrant(opts.onGrant) });
}
// Mutex in-flight (28/12, luat skill): startup + shop-render + manual
// Restore dung chung 1 promise -> consume/grant dung 1 lan/token, khong
// race claimedCount doc truoc grant lam cap trung khi bam dong thoi.
let restoreInFlight                          = null;
export function restoreMs(env                                                               ,
    opts                                       
                                                 
                                                                   = {}) {
  if (!msIapEnabled(env)) return Promise.resolve(null);
  if (restoreInFlight) return restoreInFlight;
  const run = (async () => restoreMsPurchases(await openDigitalGoodsService(),
    { sendReceipt: sendMsReceipt, isClaimed: opts.isClaimed, claimedCount: opts.claimedCount, onGrant: wrapGrant(opts.onGrant) }))();
  restoreInFlight = run;
  const clear = () => { if (restoreInFlight === run) restoreInFlight = null; };
  run.then(clear, clear);
  return run;
}
