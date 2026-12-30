// GENERATED from src/logic/digitalGoods.ts by scripts/build.mjs - do not edit.
/**
 * Microsoft Store in-app purchases for PWA/MSIX builds via the
 * Digital Goods API + Payment Request API (Edge 134+, PWA installed
 * from Microsoft Store on Windows). Model copied from competitors:
 * Free + consumable coins + durable Remove Ads/Pro + Premium
 * subscription, priced 30% under competitors (user order 22/12/2026).
 *
 * Honesty rules:
 * - Prices shown to the player come ONLY from getDetails() (real
 *   Partner Center add-on prices). Reference prices below are for
 *   add-on setup/checklists, never rendered as a buy price.
 * - When the API is unavailable (browser, add-ons not created yet)
 *   purchases are unavailable and no buy button is offered.
 * - Entitlement is granted from listPurchases() + backend receipt
 *   check, never from local flags.
 */
export const MS_BILLING_SERVICE = "https://store.microsoft.com/billing";
/** Cung tat toi khi co add-on Partner Center + test mua that tay user. */
export const MS_IAP_ENABLED = false;
export function msIapEnabled(env                                                               )          {
  return MS_IAP_ENABLED && env?.VITE_STORE_TARGET === "microsoft"
    && env?.VITE_MS_IAP_ENABLED === "true";
}

                                                                      
                            
                                                     
             
                      
                                                                        
                            
                                       
                 
                       
                      
                            
                                                                    
                    
                                                                        
                        
 

export const MS_PRODUCTS              = [
  { id: "coins_small", kind: "consumable", referencePriceUsd: 0.99, coins: 130 , standardRole: "coins_small", forSale: false }, // bac toi thieu MS $0.99 (khong co $0.69), xu +30%
  { id: "coins_medium", kind: "consumable", referencePriceUsd: 3.49, coins: 600 , standardRole: "coins_medium", forSale: false },
  { id: "coins_large", kind: "consumable", referencePriceUsd: 6.99, coins: 1500 , standardRole: "extra_coins", forSale: false },
  // Khop bang doi thu 25/12/2026 (competitor-tables/reptile-world-microsoft.json):
  // starter_pro neo Repting Starter $1.99, unlock_lifetime neo Desk Terrarium Unlock $9.99.
  { id: "starter_pro", kind: "durable", referencePriceUsd: 1.39, grantsPlus: true, grantsPro: true, grantsRemoveAds: true , standardRole: "starter", forSale: false },
  { id: "unlock_lifetime", kind: "durable", referencePriceUsd: 6.99, grantsPlus: true, grantsPro: true, grantsRemoveAds: true , standardRole: "remove_ads_pro", forSale: false },
];
export const MS_PRODUCT_IDS = MS_PRODUCTS.map((p) => p.id);
export const msProduct = (id        )                        => MS_PRODUCTS.find((p) => p.id === id);

/* Minimal Digital Goods API shapes (not in TS DOM lib yet). */
                              
                 
                
                      
                                             
                              
                           
 
                                 
                 
                        
 
                                      
                                                        
                                             
                                                
 
                                                                                          

export function detectDigitalGoods(win          = globalThis)                                {
  const fn = (win                                        )?.getDigitalGoodsService;
  return typeof fn === "function" ? (fn                          ).bind(win) : null;
}

export async function openDigitalGoodsService(
  getService                                = detectDigitalGoods(),
)                                      {
  if (!getService) return null;
  try {
    return await getService(MS_BILLING_SERVICE);
  } catch {
    return null; // not a Store-installed PWA / service unavailable
  }
}

/** Chi nhan detail that: goi da biet, tien te 3 chu, gia so duong. */
export function validStoreDetail(d                                )          {
  return Boolean(d && typeof d.itemId === "string" && msProduct(d.itemId)
    && d.price && /^[A-Z]{3}$/.test(String(d.price.currency || ""))
    && Number.isFinite(Number(d.price.value)) && Number(d.price.value) > 0);
}

/** Real store prices keyed by product id; empty when unavailable. */
export async function fetchStorePrices(
  service                            ,
  ids           = MS_PRODUCT_IDS,
)                                    {
  const out = new Map                     ();
  if (!service) return out;
  const add = (details               ) => {
    for (const d of details || [])
      if (validStoreDetail(d) && ids.includes(d.itemId)) out.set(d.itemId, d);
  };
  try { add(await service.getDetails(ids)); } catch { /* retry tung SKU duoi */ }
  // Batch co the bo sot/that bai khi 1 add-on chua san sang o khu vuc TK.
  for (const id of ids) {
    if (out.has(id)) continue;
    try { add(await service.getDetails([id])); } catch { /* giu thieu, UI bao ro */ }
  }
  return out;
}

                                                                                             
                                
                
               
                     
                     
                                                                                       
                                            
                        
                        
                          
                      
                               
 

/** Entitlement from real purchase records only (listPurchases). */
export function entitlementFromPurchases(purchases                  )                {
  const list = Array.isArray(purchases) ? purchases : [];
  const owned = [...new Set(list.map((p) => p?.itemId).filter((id) => id && msProduct(id)))]            ;
  const plus = owned.some((id) => msProduct(id)?.grantsPlus);
  const pro = owned.some((id) => msProduct(id)?.grantsPro || msProduct(id)?.grantsRemoveAds);
  const removeAds = plus || pro;
  const pendingConsumables = list
    .filter((x) => x && msProduct(x.itemId)?.kind === "consumable"
      && typeof x.purchaseToken === "string" && x.purchaseToken)
    .map((x) => ({ itemId: x.itemId, purchaseToken: x.purchaseToken,
                   coins: msProduct(x.itemId)?.coins ?? 0 }));
  return { plus, pro, removeAds, ownedIds: owned, pendingConsumables };
}

export async function purchaseTokenHash(token        )                  {
  try {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(token)));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch { // fallback dedupe local, khong gui di
    let h = 0x811c9dc5; const t = String(token);
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16).padStart(8, "0").repeat(8);
  }
}

                                
                                                                               
                                        
                                          
                                                                                
                                                                                     
 

/**
 * Restore + claim consumable chua consume (bai hoc Arrow 26/12: 2 giao
 * dich Approved, 0 xu). listPurchases la bang chung da tra tien; receipt
 * Worker chi ghi hash (202 verified=false) nen receipt loi KHONG chan cap.
 * Cap + save truoc consume; hash da claimed chi consume lai, khong cap trung.
 * Subscription het han: Store bo khoi listPurchases -> plus=false o day.
 */
export async function restoreMsPurchases(
  service                            ,
  opts                = {},
)                                {
  if (!service) return null;
  let ent               ;
  let purchases                  ; try { purchases = await service.listPurchases(); ent = entitlementFromPurchases(purchases); }
  catch { return null; }
  let claimedCoins = 0, claimedCount = 0, receiptPending = 0;
  // Bao grant MOI loai goi (26/12 reconcile): consumable chua claimed cap
  // xu that; durable/subscription + consumable da claimed goi onGrant(0)
  // de billing bao POST /microsoft/grant (Worker idempotent theo hash,
  // bao lai khong tang grant_count). Durable co xu (starter) chua claimed
  // thi cap xu bu o restore. Receipt gui lai moi item de reconcile co dong
  // doi chieu ke ca khi lan mua truoc receipt/grant loi.
  // Multiset claimed (27/12, port Arrow/Bee/Block): purchaseToken
  // Microsoft co the trung giua 2 lan mua cung goi; dedupe boolean
  // nuot giao dich thu 2. Entry thu n chi da claimed khi
  // claimedCount(hash) >= n.
  const occurrence = new Map                ();
  let foundCount = 0, alreadyClaimedCount = 0;
  for (const item of purchases || []) {
    const product = item && msProduct(item.itemId);
    if (!product || typeof item.purchaseToken !== "string" || !item.purchaseToken) continue;
    foundCount++;
    const hash = await purchaseTokenHash(item.purchaseToken);
    const n = (occurrence.get(hash) || 0) + 1;
    occurrence.set(hash, n);
    const consumable = product.kind === "consumable";
    const claimedBefore = typeof opts.claimedCount === "function"
      ? Number(opts.claimedCount(hash)) || 0
      : (opts.isClaimed?.(hash) ? 1 : 0);
    const alreadyClaimed = claimedBefore >= n;
    if (alreadyClaimed) alreadyClaimedCount++;
    if (typeof opts.sendReceipt === "function") {
      let ok = false;
      try { ok = await opts.sendReceipt(item.itemId, item.purchaseToken); } catch { ok = false; }
      if (!ok) receiptPending++;
    }
    const grantCoins = alreadyClaimed ? 0
      : consumable ? (product.coins || 0)
      : (typeof opts.isClaimed === "function" ? (product.coins || 0) : 0);
    try { await opts.onGrant?.(grantCoins, hash, item.itemId); }
    catch { continue; } // chua cap duoc thi khong consume, lan sau claim lai
    if (grantCoins > 0) { claimedCoins += grantCoins; claimedCount++; }
    if (consumable) {
      try { await service.consume(item.purchaseToken); } catch { /* hash da claimed, khong cap trung */ }
    }
  }
  return { ...ent, claimedCoins, claimedCount, receiptPending,
           foundCount, alreadyClaimedCount };
}

                              
                                                                            
                                                                     
                                                       
                                                      
                                                                                           

                                     
                                                                                                     
 
                                      
                        
                    
                        

                                 
                                                 
                                                                               
                                                                                     
 

/**
 * Buy one add-on. sendReceipt bat buoc truoc khi mo PaymentRequest.
 * Store da thu tien khi show() tra token: receipt loi KHONG complete
 * fail/chan xu (loi Arrow 26/12). Cap xu + ghi hash (onGrant, save ngay)
 * TRUOC consume; consume loi -> consumePending, restore claim theo hash
 * khong cap trung. getDetails thieu SKU thi thu sku-only (Store tu hien
 * gia/chan neu SKU khong ban o khu vuc tai khoan).
 */
export async function purchaseMsProduct(
  service                            ,
  productId        ,
  opts                 = {},
)                            {
  const product = msProduct(productId);
  if (!service || !product || product.forSale === false
      || typeof opts.sendReceipt !== "function")
    return { status: "unavailable", reason: "no_service" };
  const detail = (await fetchStorePrices(service, [productId])).get(productId);
  const Ctor = opts.paymentRequestCtor
    ?? ((globalThis                                           ).PaymentRequest ?? null);
  if (!Ctor) return { status: "unavailable", reason: "no_payment_request" };
  try {
    const method = [{ supportedMethods: MS_BILLING_SERVICE, data: { sku: productId } }];
    const request = detail
      ? new Ctor(method, { total: { label: detail.title,
          amount: { currency: detail.price.currency, value: detail.price.value } } })
      : new Ctor(method);
    const response = await request.show();
    const token = response.details?.purchaseToken ?? "";
    if (!token) { await response.complete("fail"); return { status: "error", reason: "no_token" }; }
    let receiptOk = false;
    try { receiptOk = await opts.sendReceipt(productId, token); } catch { receiptOk = false; }
    await response.complete("success");
    const hash = await purchaseTokenHash(token);
    let grantedAlready = false, grantPending = false;
    if (typeof opts.onGrant === "function") { // moi loai goi, ke ca coins=0 (bao grant)
      try { await opts.onGrant(product.coins ?? 0, hash, productId); grantedAlready = true; }
      catch { grantPending = true; } // khong consume: restore claim lai
    }
    let consumePending = false;
    if (product.kind === "consumable" && !grantPending) {
      try { await service.consume(token); } catch { consumePending = true; }
    } else if (product.kind === "consumable") consumePending = true;
    return { status: "purchased", purchaseToken: token, purchaseTokenHash: hash,
             coins: product.coins ?? 0, plus: Boolean(product.grantsPlus),
             pro: Boolean(product.grantsPro || product.grantsRemoveAds),
             removeAds: Boolean(product.grantsPlus || product.grantsRemoveAds),
             consumePending, receiptPending: !receiptOk, grantedAlready, grantPending };
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    return { status: name === "AbortError" ? "cancelled" : "error",
             reason: detail ? "payment_error" : "sku_not_returned_by_store",
             errorName: name || "Error" };
  }
}
