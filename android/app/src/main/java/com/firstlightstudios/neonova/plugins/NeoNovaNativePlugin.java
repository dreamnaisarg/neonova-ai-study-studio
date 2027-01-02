package com.firstlightstudios.neonova.plugins;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;

import com.firstlightstudios.neonova.widgets.DailyChallengeWidgetProvider;
import com.firstlightstudios.neonova.widgets.DailyStudyWidgetProvider;
import com.firstlightstudios.neonova.widgets.QuickAccessWidgetProvider;
import com.firstlightstudios.neonova.widgets.StudyReminderWidgetProvider;
import com.firstlightstudios.neonova.widgets.WidgetDataStore;
import com.firstlightstudios.neonova.widgets.WidgetUpdater;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Native Capacitor bridge connecting NeoNova's UI with Android home screen
 * widgets and deep-link navigation.
 */
@CapacitorPlugin(name = "NeoNovaNative")
public class NeoNovaNativePlugin extends Plugin {
    private static NeoNovaNativePlugin activeInstance;

    @Override
    public void load() {
        super.load();
        activeInstance = this;
    }

    @Override
    protected void handleOnDestroy() {
        if (activeInstance == this) {
            activeInstance = null;
        }
        super.handleOnDestroy();
    }

    public static void emitDeepLink(String route) {
        NeoNovaNativePlugin instance = activeInstance;
        if (instance == null || route == null || route.trim().isEmpty()) {
            return;
        }
        JSObject payload = new JSObject();
        payload.put("route", WidgetDataStore.sanitizeRoute(route));
        instance.notifyListeners("deepLink", payload, true);
    }

    @PluginMethod
    public void syncWidgetData(PluginCall call) {
        Context context = getContext();
        SharedPreferences.Editor editor = WidgetDataStore.prefs(context).edit();

        if (call.hasOption("dailyGoal")) {
            editor.putString(WidgetDataStore.KEY_DAILY_GOAL, call.getString("dailyGoal", "Complete 3 Study Tasks"));
        }
        if (call.hasOption("motivation")) {
            editor.putString(WidgetDataStore.KEY_MOTIVATION, call.getString("motivation", ""));
        }
        if (call.hasOption("tasksCompleted")) {
            editor.putInt(WidgetDataStore.KEY_TASKS_COMPLETED, Math.max(0, call.getInt("tasksCompleted", 0)));
        }
        if (call.hasOption("tasksTotal")) {
            editor.putInt(WidgetDataStore.KEY_TASKS_TOTAL, Math.max(1, call.getInt("tasksTotal", 3)));
        }
        if (call.hasOption("challengeTitle")) {
            editor.putString(WidgetDataStore.KEY_CHALLENGE_TITLE, call.getString("challengeTitle", "5-Question Quick Brain Drill"));
        }
        if (call.hasOption("challengeSubtitle")) {
            editor.putString(WidgetDataStore.KEY_CHALLENGE_SUBTITLE, call.getString("challengeSubtitle", ""));
        }
        if (call.hasOption("challengeCompleted")) {
            editor.putBoolean(WidgetDataStore.KEY_CHALLENGE_COMPLETED, Boolean.TRUE.equals(call.getBoolean("challengeCompleted", false)));
        }
        if (call.hasOption("reminderTitle")) {
            editor.putString(WidgetDataStore.KEY_REMINDER_TITLE, call.getString("reminderTitle", "Daily Study Session"));
        }
        if (call.hasOption("reminderTime")) {
            editor.putString(WidgetDataStore.KEY_REMINDER_TIME, call.getString("reminderTime", "18:00"));
        }
        if (call.hasOption("reminderSubtitle")) {
            editor.putString(WidgetDataStore.KEY_REMINDER_SUBTITLE, call.getString("reminderSubtitle", "Tap to manage study reminders"));
        }

        editor.apply();
        WidgetUpdater.refreshAllWidgets(context);
        call.resolve(new JSObject().put("updated", true));
    }

    @PluginMethod
    public void refreshAllWidgets(PluginCall call) {
        WidgetUpdater.refreshAllWidgets(getContext());
        call.resolve(new JSObject().put("refreshed", true));
    }

    @PluginMethod
    public void getPendingDeepLink(PluginCall call) {
        String route = WidgetDataStore.getPendingDeepLink(getContext());
        call.resolve(new JSObject().put("route", route));
    }

    @PluginMethod
    public void pinWidget(PluginCall call) {
        Context context = getContext();
        String widgetType = call.getString("widgetType", "daily_study");
        Class<?> providerClass;
        switch (widgetType == null ? "" : widgetType.trim().toLowerCase(java.util.Locale.US)) {
            case "daily_challenge":
                providerClass = DailyChallengeWidgetProvider.class;
                break;
            case "quick_access":
                providerClass = QuickAccessWidgetProvider.class;
                break;
            case "study_reminder":
                providerClass = StudyReminderWidgetProvider.class;
                break;
            case "daily_study":
            default:
                providerClass = DailyStudyWidgetProvider.class;
                break;
        }

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            call.resolve(new JSObject().put("supported", false).put("requested", false));
            return;
        }

        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null || !manager.isRequestPinAppWidgetSupported()) {
            call.resolve(new JSObject().put("supported", false).put("requested", false));
            return;
        }

        ComponentName provider = new ComponentName(context, providerClass);
        boolean requested = manager.requestPinAppWidget(provider, null, null);
        call.resolve(new JSObject().put("supported", true).put("requested", requested));
    }

    @PluginMethod
    public void clearPendingDeepLink(PluginCall call) {
        WidgetDataStore.clearPendingDeepLink(getContext());
        call.resolve(new JSObject().put("cleared", true));
    }
}
