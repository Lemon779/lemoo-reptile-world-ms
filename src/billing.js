// GENERATED from src/logic/billing.ts by scripts/build.mjs - do not edit.
/**
 * Billing rules — Reptile World. Entitlement unlocks ONLY from a
 * server-verified receipt (RevenueCat + entitlement Worker); a local
 * flag is never trusted (resolveAccess ignores it). Until store
 * billing is connected the shop is an honest sandbox: prices shown,
 * purchases labelled sandbox/test, no real charge, cancel anytime
 * during trial with no charge.
 */
export const ENTITLEMENT_PLUS = "plus";
export const ENTITLEMENT_REMOVE_ADS = "remove_ads";
export const BILLING_APP_SLUG = "reptile-world";
export const DEFAULT_ENTITLEMENT_API_URL = "https://lemoo-entitlement.ptptptptc.workers.dev";

                                                                      
                                                       
                          
                                                                
                                                            
                      
                                                                       
 
export const PLAN_CATALOG                     = [
  { id: "remove-ads", productId: "reptile_remove_ads", name: "Remove Ads",
    priceUsd: 4.99, priceLabel: "$4.99", period: "lifetime", trialDays: 0,
    autoRenews: false, entitlement: ENTITLEMENT_REMOVE_ADS },
  { id: "monthly", productId: "reptile_pass_monthly", name: "Lemoo Reptile Pass Monthly",
    priceUsd: 2.49, priceLabel: "$2.49", period: "month", trialDays: 0,
    autoRenews: true, entitlement: ENTITLEMENT_PLUS },
  { id: "yearly", productId: "reptile_pass_yearly", name: "Lemoo Reptile Pass Yearly",
    priceUsd: 19.99, priceLabel: "$19.99", period: "year", trialDays: 21,
    autoRenews: true, entitlement: ENTITLEMENT_PLUS },
  { id: "lifetime", productId: "reptile_pass_lifetime", name: "Lemoo Reptile Pass Lifetime",
    priceUsd: 24.99, priceLabel: "$24.99", period: "lifetime", trialDays: 0,
    autoRenews: false, entitlement: ENTITLEMENT_PLUS },
];
export function planById(id        )          {
  const plan = PLAN_CATALOG.find((p) => p.id === id);
  if (!plan) throw new Error("Unknown plan: " + id);
  return plan;
}
                                    
                                                                               
 
const LOCKED                    = { plus: false, removeAds: false, expires_at: null, source: "none" };
export function parseServerEntitlement(payload         , now       = new Date())                    {
  if (!payload || typeof payload !== "object") return { ...LOCKED };
  const p = payload                           ;
  const plus = p.plus === true;
  const removeAds = p.remove_ads === true;
  if (!plus && !removeAds) return { ...LOCKED };
  if (typeof p.source !== "string" || p.source.trim().length === 0) return { ...LOCKED };
  const expires = p.expires_at;
  if (expires !== null && typeof expires !== "string") return { ...LOCKED };
  if (typeof expires === "string") {
    const when = Date.parse(expires);
    if (Number.isNaN(when) || when <= now.getTime()) return { ...LOCKED };
  }
  return { plus, removeAds: removeAds || plus, expires_at: expires, source: p.source };
}
/** Local flags never unlock: only the server entitlement counts. */
export function resolveAccess(localFlag         , server                   )                    {
  void localFlag;
  return server && (server.plus || server.removeAds) && server.source !== "none"
    ? server : { ...LOCKED };
}
export function paywallDisclosure(plan         )         {
  if (plan.trialDays > 0)
    return plan.priceLabel + "/year after " + plan.trialDays +
      "-day free trial; cancel anytime before trial ends, no charge.";
  if (plan.autoRenews)
    return plan.priceLabel + "/" + plan.period + ", auto-renews; cancel anytime.";
  return plan.priceLabel + " one-time, no auto-renew.";
}
