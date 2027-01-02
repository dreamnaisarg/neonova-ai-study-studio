import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  BannerAdOptions,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  MaxAdContentRating
} from '@capacitor-community/admob';

export const ADMOB_APP_ID = 'ca-app-pub-2809682199317733~4754878358';
export const ADMOB_AD_UNIT_ID = 'ca-app-pub-2809682199317733/2891132346';

let isInitialized = false;
let initPromise: Promise<boolean> | null = null;
let listenersAttached = false;
let isBannerCreated = false;
let isBannerVisible = false;

async function attachBannerListeners(): Promise<void> {
  if (listenersAttached) return;
  listenersAttached = true;

  try {
    await AdMob.addListener(BannerAdPluginEvents.FailedToLoad, (error) => {
      isBannerCreated = false;
      isBannerVisible = false;
      console.warn('AdMob banner failed to load:', error?.code, error?.message);
    });
    await AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
      isBannerCreated = true;
    });
  } catch (err) {
    listenersAttached = false;
    console.warn('AdMob listener setup skipped:', err);
  }
}

export async function initializeAdMob(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  if (isInitialized) return true;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      await AdMob.initialize({
        initializeForTesting: false,
        tagForChildDirectedTreatment: true,
        maxAdContentRating: MaxAdContentRating.General
      });
      await attachBannerListeners();
      isInitialized = true;
      return true;
    } catch (err) {
      console.warn('AdMob initialization skipped:', err);
      return false;
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
}

export async function showAdMobBanner(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const ready = await initializeAdMob();
  if (!ready) return;

  try {
    if (isBannerCreated) {
      if (!isBannerVisible) {
        await AdMob.resumeBanner();
        isBannerVisible = true;
      }
      return;
    }

    const options: BannerAdOptions = {
      adId: ADMOB_AD_UNIT_ID,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 62,
      isTesting: false
    };

    await AdMob.showBanner(options);
    isBannerCreated = true;
    isBannerVisible = true;
  } catch (err) {
    isBannerCreated = false;
    isBannerVisible = false;
    console.warn('AdMob banner display skipped:', err);
  }
}

export async function hideAdMobBanner(): Promise<void> {
  if (!Capacitor.isNativePlatform() || !isBannerCreated || !isBannerVisible) return;
  try {
    await AdMob.hideBanner();
    isBannerVisible = false;
  } catch (err) {
    console.warn('AdMob banner hide skipped:', err);
  }
}
