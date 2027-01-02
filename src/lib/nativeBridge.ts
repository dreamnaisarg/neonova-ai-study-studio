import { Capacitor, registerPlugin } from '@capacitor/core';

export interface NativeWidgetPayload {
  dailyGoal?: string;
  motivation?: string;
  tasksCompleted?: number;
  tasksTotal?: number;
  challengeTitle?: string;
  challengeSubtitle?: string;
  challengeCompleted?: boolean;
  reminderTitle?: string;
  reminderTime?: string;
  reminderSubtitle?: string;
}

export type NativeWidgetType = 'daily_study' | 'daily_challenge' | 'quick_access' | 'study_reminder';

interface NeoNovaNativePluginInterface {
  syncWidgetData(data: NativeWidgetPayload): Promise<{ updated: boolean }>;
  refreshAllWidgets(): Promise<{ refreshed: boolean }>;
  pinWidget(data: { widgetType: NativeWidgetType }): Promise<{ supported: boolean; requested: boolean }>;
  getPendingDeepLink(): Promise<{ route: string }>;
  clearPendingDeepLink(): Promise<{ cleared: boolean }>;
  addListener(
    eventName: 'deepLink',
    listenerFunc: (data: { route: string }) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

const NeoNovaNative = registerPlugin<NeoNovaNativePluginInterface>('NeoNovaNative');

export function isNativeAndroidPlatform(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export async function syncNativeWidgets(payload: NativeWidgetPayload): Promise<boolean> {
  if (!isNativeAndroidPlatform()) return false;
  try {
    const res = await NeoNovaNative.syncWidgetData(payload);
    return Boolean(res.updated);
  } catch {
    return false;
  }
}

export async function refreshNativeWidgets(): Promise<boolean> {
  if (!isNativeAndroidPlatform()) return false;
  try {
    const res = await NeoNovaNative.refreshAllWidgets();
    return Boolean(res.refreshed);
  } catch {
    return false;
  }
}

export async function requestPinNativeWidget(
  widgetType: NativeWidgetType
): Promise<{ supported: boolean; requested: boolean }> {
  if (!isNativeAndroidPlatform()) {
    return { supported: false, requested: false };
  }
  try {
    return await NeoNovaNative.pinWidget({ widgetType });
  } catch {
    return { supported: false, requested: false };
  }
}

export async function consumePendingDeepLink(): Promise<string | null> {
  if (!isNativeAndroidPlatform()) return null;
  try {
    const res = await NeoNovaNative.getPendingDeepLink();
    if (res.route && res.route.trim()) {
      await NeoNovaNative.clearPendingDeepLink();
      return res.route.trim().toLowerCase();
    }
    return null;
  } catch {
    return null;
  }
}

export function subscribeNativeDeepLinks(onDeepLink: (route: string) => void): () => void {
  if (!isNativeAndroidPlatform()) {
    return () => {};
  }
  let handle: { remove: () => Promise<void> } | null = null;
  let active = true;

  NeoNovaNative.addListener('deepLink', data => {
    if (active && data?.route) {
      onDeepLink(data.route.trim().toLowerCase());
    }
  }).then(h => {
    if (active) handle = h;
    else h.remove().catch(() => {});
  }).catch(() => {});

  return () => {
    active = false;
    handle?.remove().catch(() => {});
  };
}
