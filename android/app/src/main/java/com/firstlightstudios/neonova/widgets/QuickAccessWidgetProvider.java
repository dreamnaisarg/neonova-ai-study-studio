package com.firstlightstudios.neonova.widgets;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

import com.firstlightstudios.neonova.R;

/**
 * Widget C: Quick Access Widget
 * Provides one-tap shortcuts to AI Homework Helper, Jarvis Chat, Quiz,
 * Classic Hub, and NeoVision.
 */
public class QuickAccessWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateWidgets(context, appWidgetManager, appWidgetIds);
    }

    public static void updateWidgets(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_quick_access);

            views.setOnClickPendingIntent(
                R.id.qa_homework,
                WidgetUpdater.createRoutePendingIntent(context, "homework", 3001 + appWidgetId * 10)
            );
            views.setOnClickPendingIntent(
                R.id.qa_jarvis,
                WidgetUpdater.createRoutePendingIntent(context, "jarvis", 3002 + appWidgetId * 10)
            );
            views.setOnClickPendingIntent(
                R.id.qa_quiz,
                WidgetUpdater.createRoutePendingIntent(context, "quiz", 3003 + appWidgetId * 10)
            );
            views.setOnClickPendingIntent(
                R.id.qa_classic_hub,
                WidgetUpdater.createRoutePendingIntent(context, "classic_hub", 3004 + appWidgetId * 10)
            );
            views.setOnClickPendingIntent(
                R.id.qa_neovision,
                WidgetUpdater.createRoutePendingIntent(context, "neovision", 3005 + appWidgetId * 10)
            );

            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
    }
}
