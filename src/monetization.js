// GENERATED from src/logic/monetization.ts by scripts/build.mjs - do not edit.
/**
 * Monetization balance rules — Reptile World (21/12/2026).
 * Core gameplay is free forever; rewarded ads are voluntary and capped;
 * interstitials never mid-level / first 10 levels / for Plus owners;
 * paywall only at value moments, at most once a day, always closable.
 * Commerce is NOT enabled yet (no store billing connected): the shop
 * runs a clearly-labelled sandbox, nothing charges real money.
 */
export const REWARDED_DAILY_CAP = 5;
export const INTERSTITIAL_EVERY_LEVELS = 3;
export const NO_ADS_FIRST_LEVELS = 10;
export const PAYWALL_MAX_AUTO_PER_DAY = 1;
export const TRIAL_DAYS = 21;
export const TRIAL_REMINDER_DAY = 18;
export const COMMERCE_ENABLED = false;

                                                                                         
export function emptyRewardedState()                { return { watchedToday: 0, credits: 0 }; }
const clampCount = (v        , max        )         =>
  Number.isFinite(v) ? Math.max(0, Math.min(max, Math.ceil(v))) : max;
export function rewardedWatchedToday(state               , todayKey        )         {
  // Corrupt counter fails closed: NaN/negative/fractional never grants
  // extra rewarded slots beyond the daily cap.
  return state.dayKey === todayKey ? clampCount(state.watchedToday, REWARDED_DAILY_CAP) : 0;
}
export function canWatchRewarded(state               , todayKey        )          {
  return rewardedWatchedToday(state, todayKey) < REWARDED_DAILY_CAP;
}
export function recordRewardedWatch(state               , todayKey        )                {
  return { dayKey: todayKey,
           watchedToday: Math.min(REWARDED_DAILY_CAP, rewardedWatchedToday(state, todayKey) + 1),
           credits: Math.min(1000000, (Number.isFinite(state.credits) ? Math.max(0, Math.floor(state.credits)) : 0) + 1) };
}
export function spendRewardedCredit(state               )                {
  return { ...state, credits: Math.max(0, (Number.isFinite(state.credits) ? Math.floor(state.credits) : 0) - 1) };
}

                                                                                               
export function shouldShowInterstitial(input   
                                                                                      
 )          {
  if (!input.adsConfigured || input.removeAds || input.plus) return false;
  if (input.state.levelsCompleted <= NO_ADS_FIRST_LEVELS) return false;
  return input.state.levelsSinceInterstitial >= INTERSTITIAL_EVERY_LEVELS;
}
export function recordLevelCompleted(state                   , shown         )                    {
  return { levelsCompleted: state.levelsCompleted + 1,
           levelsSinceInterstitial: shown ? 0 : state.levelsSinceInterstitial + 1 };
}

                                                                                  
export function shouldShowPaywall(input   
                                                                      
                                           
 )                                    {
  if (input.plus) return { show: false, reason: "plus-active" };
  if (input.trigger === "manual") return { show: true, reason: "manual" };
  if (input.isFirstDay) return { show: false, reason: "first-day" };
  if (input.state.lastAutoShownDayKey === input.todayKey)
    return { show: false, reason: "daily-cap" };
  return { show: true, reason: "value-moment" };
}
export function trialReminderDue(trialDay        , reminderShown         )          {
  return !reminderShown && trialDay >= TRIAL_REMINDER_DAY && trialDay <= TRIAL_DAYS;
}
