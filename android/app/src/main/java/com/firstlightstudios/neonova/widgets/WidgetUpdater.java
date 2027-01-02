package com.firstlightstudios.neonova.widgets;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;

import com.firstlightstudios.neonova.MainActivity;

/**
 * Helper for creating safe immutable deep-link PendingIntents and refreshing
 * every placed instance of NeoNova's four home screen widgets.
 */
public final class WidgetUpdater {
    public static final String EXTRA_NEONOVA_ROUTE = "neonova_route";

    private WidgetUpdater() {}

    public static PendingIntent createRoutePendingIntent(Context context, String route, int requestCode) {
        String safeRoute = WidgetDataStore.sanitizeRoute(route);
        Intent intent = new Intent(context, MainActivity.class);
        intent.setAction(Intent.ACTION_VIEW);
        intent.setData(Uri.parse("neonova://open/" + safeRoute));
        intent.putExtra(EXTRA_NEONOVA_ROUTE, safeRoute);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(context, requestCode, intent, flags);
    }

    public static void refreshAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null) return;

        refreshProvider(context, manager, DailyStudyWidgetProvider.class, (ctx, mgr, ids) ->
            DailyStudyWidgetProvider.updateWidgets(ctx, mgr, ids));
        refreshProvider(context, manager, DailyChallengeWidgetProvider.class, (ctx, mgr, ids) ->
            DailyChallengeWidgetProvider.updateWidgets(ctx, mgr, ids));
        refreshProvider(context, manager, QuickAccessWidgetProvider.class, (ctx, mgr, ids) ->
            QuickAccessWidgetProvider.updateWidgets(ctx, mgr, ids));
        refreshProvider(context, manager, StudyReminderWidgetProvider.class, (ctx, mgr, ids) ->
            StudyReminderWidgetProvider.updateWidgets(ctx, mgr, ids));
    }

    private interface UpdaterCallback {
        void update(Context ctx, AppWidgetManager mgr, int[] ids);
    }

    private static void refreshProvider(
        Context context,
        AppWidgetManager manager,
        Class<?> providerClass,
        UpdaterCallback callback
    ) {
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, providerClass));
        if (ids != null && ids.length > 0) {
            callback.update(context, manager, ids);
        }
    }
}
