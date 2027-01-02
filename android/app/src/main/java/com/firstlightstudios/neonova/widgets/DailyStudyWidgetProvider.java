package com.firstlightstudios.neonova.widgets;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

import com.firstlightstudios.neonova.R;

/**
 * Widget A: Daily Study Widget
 * Shows NeoNova branding, motivational study message, today's study goal,
 * completed/remaining tasks, progress bar, and button to open NeoNova.
 */
public class DailyStudyWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateWidgets(context, appWidgetManager, appWidgetIds);
    }

    public static void updateWidgets(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        String goal = WidgetDataStore.getDailyGoal(context);
        String motivation = WidgetDataStore.getMotivation(context);
        int completed = WidgetDataStore.getTasksCompleted(context);
        int total = WidgetDataStore.getTasksTotal(context);
        int remaining = Math.max(0, total - completed);
        int progress = Math.min(100, Math.round((completed * 100f) / Math.max(1, total)));

        for (int appWidgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_daily_study);
            views.setTextViewText(R.id.ds_goal, goal);
            views.setTextViewText(R.id.ds_motivation, motivation);
            views.setTextViewText(R.id.ds_task_badge, completed + "/" + total + " done");
            views.setTextViewText(R.id.ds_counts, completed + " completed • " + remaining + " remaining");
            views.setProgressBar(R.id.ds_progress, 100, progress, false);

            views.setOnClickPendingIntent(
                R.id.widget_daily_study_root,
                WidgetUpdater.createRoutePendingIntent(context, "home", 1001 + appWidgetId)
            );
            views.setOnClickPendingIntent(
                R.id.ds_open_btn,
                WidgetUpdater.createRoutePendingIntent(context, "homework", 1101 + appWidgetId)
            );

            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
    }
}
