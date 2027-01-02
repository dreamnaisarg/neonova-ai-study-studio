package com.firstlightstudios.neonova.widgets;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

import com.firstlightstudios.neonova.R;

/**
 * Widget D: Study Reminder Widget
 * Displays the next scheduled study reminder, reminder time, and opens the reminder section.
 */
public class StudyReminderWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateWidgets(context, appWidgetManager, appWidgetIds);
    }

    public static void updateWidgets(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        String title = WidgetDataStore.getReminderTitle(context);
        String time = WidgetDataStore.getReminderTime(context);
        String subtitle = WidgetDataStore.getReminderSubtitle(context);

        for (int appWidgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_study_reminder);
            views.setTextViewText(R.id.sr_title, title);
            views.setTextViewText(R.id.sr_time_badge, time);
            views.setTextViewText(R.id.sr_subtitle, subtitle);

            views.setOnClickPendingIntent(
                R.id.widget_study_reminder_root,
                WidgetUpdater.createRoutePendingIntent(context, "alerts", 4001 + appWidgetId)
            );
            views.setOnClickPendingIntent(
                R.id.sr_open_btn,
                WidgetUpdater.createRoutePendingIntent(context, "alerts", 4101 + appWidgetId)
            );

            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
    }
}
