package com.firstlightstudios.neonova.widgets;

import android.content.Context;
import android.content.SharedPreferences;

/**
 * SharedPreferences-backed data store for NeoNova's native
 * home screen widgets and deep-link navigation.
 */
public final class WidgetDataStore {
    public static final String PREFS_NAME = "neonova_native_store";

    // Daily Study Widget keys
    public static final String KEY_DAILY_GOAL = "daily_goal";
    public static final String KEY_MOTIVATION = "motivation_message";
    public static final String KEY_TASKS_COMPLETED = "tasks_completed";
    public static final String KEY_TASKS_TOTAL = "tasks_total";

    // Daily Challenge Widget keys
    public static final String KEY_CHALLENGE_TITLE = "challenge_title";
    public static final String KEY_CHALLENGE_SUBTITLE = "challenge_subtitle";
    public static final String KEY_CHALLENGE_COMPLETED = "challenge_completed";

    // Study Reminder Widget keys
    public static final String KEY_REMINDER_TITLE = "reminder_title";
    public static final String KEY_REMINDER_TIME = "reminder_time";
    public static final String KEY_REMINDER_SUBTITLE = "reminder_subtitle";

    // Deep Link key
    public static final String KEY_PENDING_DEEP_LINK = "pending_deep_link";

    private static final String[] DEFAULT_MOTIVATIONS = new String[]{
        "Small daily progress builds big exam confidence.",
        "One focused concept today saves an hour before exams.",
        "Curiosity turns tough chapters into easy wins.",
        "Stay steady — consistency beats cramming every time.",
        "Ask one smart question today and master the topic."
    };

    private WidgetDataStore() {}

    public static SharedPreferences prefs(Context context) {
        return context.getApplicationContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    public static String getDailyGoal(Context context) {
        return prefs(context).getString(KEY_DAILY_GOAL, "Complete 3 Study Tasks");
    }

    public static String getMotivation(Context context) {
        String stored = prefs(context).getString(KEY_MOTIVATION, "");
        if (stored != null && !stored.trim().isEmpty()) {
            return stored;
        }
        int dayOfYear = java.util.Calendar.getInstance().get(java.util.Calendar.DAY_OF_YEAR);
        return DEFAULT_MOTIVATIONS[Math.abs(dayOfYear) % DEFAULT_MOTIVATIONS.length];
    }

    public static int getTasksCompleted(Context context) {
        return Math.max(0, prefs(context).getInt(KEY_TASKS_COMPLETED, 0));
    }

    public static int getTasksTotal(Context context) {
        return Math.max(1, prefs(context).getInt(KEY_TASKS_TOTAL, 3));
    }

    public static String getChallengeTitle(Context context) {
        return prefs(context).getString(KEY_CHALLENGE_TITLE, "5-Question Quick Brain Drill");
    }

    public static String getChallengeSubtitle(Context context) {
        return prefs(context).getString(KEY_CHALLENGE_SUBTITLE, "Test your recall and keep your study streak active.");
    }

    public static boolean isChallengeCompleted(Context context) {
        return prefs(context).getBoolean(KEY_CHALLENGE_COMPLETED, false);
    }

    public static String getReminderTitle(Context context) {
        return prefs(context).getString(KEY_REMINDER_TITLE, "Daily Study Session");
    }

    public static String getReminderTime(Context context) {
        return prefs(context).getString(KEY_REMINDER_TIME, "18:00");
    }

    public static String getReminderSubtitle(Context context) {
        return prefs(context).getString(KEY_REMINDER_SUBTITLE, "Tap to manage study reminders");
    }

    public static void setPendingDeepLink(Context context, String route) {
        if (route == null || route.trim().isEmpty()) return;
        prefs(context).edit().putString(KEY_PENDING_DEEP_LINK, sanitizeRoute(route)).apply();
    }

    public static String getPendingDeepLink(Context context) {
        return prefs(context).getString(KEY_PENDING_DEEP_LINK, "");
    }

    public static void clearPendingDeepLink(Context context) {
        prefs(context).edit().remove(KEY_PENDING_DEEP_LINK).apply();
    }

    public static String sanitizeRoute(String route) {
        if (route == null) return "home";
        String cleaned = route.trim().toLowerCase(java.util.Locale.US);
        switch (cleaned) {
            case "home":
            case "homework":
            case "ai_tutor":
            case "jarvis":
            case "quiz":
            case "library":
            case "classic_hub":
            case "neovision":
            case "ar_lab":
            case "alerts":
            case "reminders":
            case "daily_challenge":
            case "practice":
            case "plans":
            case "settings":
            case "human_body":
            case "neoplanner":
            case "planner":
                return cleaned;
            default:
                return "home";
        }
    }
}
