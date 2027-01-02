package com.firstlightstudios.neonova.widgets;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

import androidx.core.content.ContextCompat;

import com.firstlightstudios.neonova.R;

/**
 * Widget B: Daily Challenge Widget
 * Shows today's daily challenge, completion status badge, and direct open button.
 */
public class DailyChallengeWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateWidgets(context, appWidgetManager, appWidgetIds);
    }

    public static void updateWidgets(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        String title = WidgetDataStore.getChallengeTitle(context);
        String subtitle = WidgetDataStore.getChallengeSubtitle(context);
        boolean completed = WidgetDataStore.isChallengeCompleted(context);

        for (int appWidgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_daily_challenge);
            views.setTextViewText(R.id.dc_title, title);
            views.setTextViewText(R.id.dc_subtitle, subtitle);

            if (completed) {
                views.setTextViewText(R.id.dc_status_badge, "Completed");
                views.setTextColor(R.id.dc_status_badge, ContextCompat.getColor(context, R.color.neonova_emerald));
                views.setInt(R.id.dc_status_badge, "setBackgroundResource", R.drawable.widget_chip_emerald);
                views.setTextViewText(R.id.dc_open_btn, "Review Challenge");
            } else {
                views.setTextViewText(R.id.dc_status_badge, "Pending");
                views.setTextColor(R.id.dc_status_badge, ContextCompat.getColor(context, R.color.neonova_pink));
                views.setInt(R.id.dc_status_badge, "setBackgroundResource", R.drawable.widget_chip_pink);
                views.setTextViewText(R.id.dc_open_btn, "Start Challenge");
            }

            views.setOnClickPendingIntent(
                R.id.widget_daily_challenge_root,
                WidgetUpdater.createRoutePendingIntent(context, "daily_challenge", 2001 + appWidgetId)
            );
            views.setOnClickPendingIntent(
                R.id.dc_open_btn,
                WidgetUpdater.createRoutePendingIntent(context, "daily_challenge", 2101 + appWidgetId)
            );

            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
    }
}
