package com.udita.habittracker;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Shared storage helper backed by SharedPreferences ("HabitTrackerWidgetPrefs").
 * Holds today's tasks, monthly stats, active theme colors, and pending widget toggles.
 */
public final class WidgetPrefs {

    public static final String PREFS_NAME = "HabitTrackerWidgetPrefs";
    public static final String KEY_TODAY_TASKS = "todayTasks";
    public static final String KEY_TODAY_LABEL = "todayLabel";
    public static final String KEY_TODAY_DATE_ISO = "todayDateISO";
    public static final String KEY_TODAY_DAY_KEY = "todayDayKey";
    public static final String KEY_MONTHLY_STATS = "monthlyStats";
    public static final String KEY_PENDING_TOGGLES = "pendingWidgetToggles";

    public static final String KEY_THEME_SURFACE = "themeSurface";
    public static final String KEY_THEME_PRIMARY = "themePrimary";
    public static final String KEY_THEME_PRIMARY_SOFT = "themePrimarySoft";
    public static final String KEY_THEME_TEXT = "themeText";
    public static final String KEY_THEME_MUTED = "themeMuted";
    public static final String KEY_THEME_BORDER = "themeBorder";
    public static final String KEY_THEME_BG = "themeBg";

    public static final String DEFAULT_SURFACE = "#FFFFFF";
    public static final String DEFAULT_PRIMARY = "#2B6777";
    public static final String DEFAULT_PRIMARY_SOFT = "#52AB98";
    public static final String DEFAULT_TEXT = "#2B6777";
    public static final String DEFAULT_MUTED = "#5F808C";
    public static final String DEFAULT_BORDER = "#D2E0EA";
    public static final String DEFAULT_BG = "#F4F7FA";

    public static final class ThemeColors {
        public final int surface;
        public final int primary;
        public final int primarySoft;
        public final int text;
        public final int muted;
        public final int border;
        public final int bg;
        public final int rowBg;
        public final int rowBorder;
        public final int pillBg;
        public final int pillBorder;
        public final int pillText;
        public final int checkMark;
        public final int uncheckedStroke;
        public final int uncheckedFill;

        ThemeColors(int surface, int primary, int primarySoft, int text, int muted, int border, int bg) {
            this.surface = surface;
            this.primary = primary;
            this.primarySoft = primarySoft;
            this.text = text;
            this.muted = muted;
            this.border = border;
            this.bg = bg;

            boolean dark = isDarkColor(surface);
            this.rowBg = blendColors(surface, primarySoft, dark ? 0.30f : 0.14f);
            this.rowBorder = blendColors(surface, border, 0.65f);
            this.pillBg = primarySoft;
            this.pillBorder = blendColors(primarySoft, primary, 0.35f);
            this.pillText = pickReadableText(primary, text, this.pillBg);
            this.checkMark = contrastRatio(Color.WHITE, primary) >= contrastRatio(surface, primary)
                    ? Color.WHITE
                    : surface;
            this.uncheckedStroke = blendColors(border, muted, 0.35f);
            this.uncheckedFill = blendColors(this.rowBg, surface, 0.55f);
        }
    }

    private WidgetPrefs() {}

    public static SharedPreferences getPrefs(Context context) {
        return context.getApplicationContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    public static void saveSyncedData(
            Context context,
            String todayTasksJson,
            String todayLabel,
            String todayDateISO,
            String todayDayKey,
            String monthlyStatsJson
    ) {
        saveSyncedData(
                context,
                todayTasksJson,
                todayLabel,
                todayDateISO,
                todayDayKey,
                monthlyStatsJson,
                null,
                null,
                null,
                null,
                null,
                null,
                null
        );
    }

    public static void saveSyncedData(
            Context context,
            String todayTasksJson,
            String todayLabel,
            String todayDateISO,
            String todayDayKey,
            String monthlyStatsJson,
            String themeSurface,
            String themePrimary,
            String themePrimarySoft,
            String themeText,
            String themeMuted,
            String themeBorder,
            String themeBg
    ) {
        SharedPreferences.Editor editor = getPrefs(context).edit();
        if (todayTasksJson != null) editor.putString(KEY_TODAY_TASKS, todayTasksJson);
        if (todayLabel != null) editor.putString(KEY_TODAY_LABEL, todayLabel);
        if (todayDateISO != null) editor.putString(KEY_TODAY_DATE_ISO, todayDateISO);
        if (todayDayKey != null) editor.putString(KEY_TODAY_DAY_KEY, todayDayKey);
        if (monthlyStatsJson != null) editor.putString(KEY_MONTHLY_STATS, monthlyStatsJson);
        putNonEmptyColor(editor, KEY_THEME_SURFACE, themeSurface);
        putNonEmptyColor(editor, KEY_THEME_PRIMARY, themePrimary);
        putNonEmptyColor(editor, KEY_THEME_PRIMARY_SOFT, themePrimarySoft);
        putNonEmptyColor(editor, KEY_THEME_TEXT, themeText);
        putNonEmptyColor(editor, KEY_THEME_MUTED, themeMuted);
        putNonEmptyColor(editor, KEY_THEME_BORDER, themeBorder);
        putNonEmptyColor(editor, KEY_THEME_BG, themeBg);
        editor.apply();
    }

    public static void saveThemeColors(
            Context context,
            String themeSurface,
            String themePrimary,
            String themePrimarySoft,
            String themeText,
            String themeMuted,
            String themeBorder,
            String themeBg
    ) {
        saveSyncedData(
                context,
                null,
                null,
                null,
                null,
                null,
                themeSurface,
                themePrimary,
                themePrimarySoft,
                themeText,
                themeMuted,
                themeBorder,
                themeBg
        );
    }

    private static void putNonEmptyColor(SharedPreferences.Editor editor, String key, String hex) {
        if (hex != null && !hex.trim().isEmpty()) {
            editor.putString(key, hex.trim());
        }
    }

    public static ThemeColors getThemeColors(Context context) {
        SharedPreferences prefs = getPrefs(context);
        int surface = safeParseColor(prefs.getString(KEY_THEME_SURFACE, null), safeParseColor(DEFAULT_SURFACE, Color.WHITE));
        int primary = safeParseColor(prefs.getString(KEY_THEME_PRIMARY, null), safeParseColor(DEFAULT_PRIMARY, Color.DKGRAY));
        int primarySoft = safeParseColor(prefs.getString(KEY_THEME_PRIMARY_SOFT, null), safeParseColor(DEFAULT_PRIMARY_SOFT, Color.GRAY));
        int text = safeParseColor(prefs.getString(KEY_THEME_TEXT, null), safeParseColor(DEFAULT_TEXT, Color.BLACK));

        String mutedRaw = prefs.getString(KEY_THEME_MUTED, null);
        int muted = (mutedRaw != null && !mutedRaw.isEmpty())
                ? safeParseColor(mutedRaw, blendColors(surface, text, 0.62f))
                : blendColors(surface, text, 0.62f);

        String borderRaw = prefs.getString(KEY_THEME_BORDER, null);
        int border = (borderRaw != null && !borderRaw.isEmpty())
                ? safeParseColor(borderRaw, blendColors(surface, primarySoft, 0.45f))
                : blendColors(surface, primarySoft, 0.45f);

        String bgRaw = prefs.getString(KEY_THEME_BG, null);
        int bg = (bgRaw != null && !bgRaw.isEmpty())
                ? safeParseColor(bgRaw, surface)
                : surface;

        return new ThemeColors(surface, primary, primarySoft, text, muted, border, bg);
    }

    public static int safeParseColor(String hex, int fallback) {
        if (hex == null || hex.trim().isEmpty()) return fallback;
        try {
            return Color.parseColor(hex.trim());
        } catch (IllegalArgumentException e) {
            return fallback;
        }
    }

    public static int blendColors(int base, int overlay, float ratio) {
        float t = Math.max(0f, Math.min(1f, ratio));
        float inv = 1f - t;
        int r = Math.round(Color.red(base) * inv + Color.red(overlay) * t);
        int g = Math.round(Color.green(base) * inv + Color.green(overlay) * t);
        int b = Math.round(Color.blue(base) * inv + Color.blue(overlay) * t);
        return Color.rgb(r, g, b);
    }

    public static boolean isDarkColor(int color) {
        return relativeLuminance(color) < 0.35;
    }

    private static double relativeLuminance(int color) {
        double r = linearize(Color.red(color) / 255.0);
        double g = linearize(Color.green(color) / 255.0);
        double b = linearize(Color.blue(color) / 255.0);
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }

    private static double linearize(double channel) {
        return channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
    }

    public static double contrastRatio(int c1, int c2) {
        double l1 = relativeLuminance(c1);
        double l2 = relativeLuminance(c2);
        double lighter = Math.max(l1, l2);
        double darker = Math.min(l1, l2);
        return (lighter + 0.05) / (darker + 0.05);
    }

    public static int pickReadableText(int preferred, int fallbackText, int background) {
        return contrastRatio(preferred, background) >= 4.2 ? preferred : fallbackText;
    }

    public static Bitmap createCheckboxBitmap(float density, boolean checked, ThemeColors colors) {
        int sizePx = Math.max(24, Math.round(24f * density));
        Bitmap bitmap = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);

        float cx = sizePx / 2f;
        float cy = sizePx / 2f;
        float strokeW = Math.max(1.8f, 1.8f * density);
        float radius = (sizePx / 2f) - strokeW;

        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        if (checked) {
            paint.setStyle(Paint.Style.FILL);
            paint.setColor(colors.primary);
            canvas.drawCircle(cx, cy, sizePx / 2f - 1.5f * density, paint);

            Paint checkPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            checkPaint.setStyle(Paint.Style.STROKE);
            checkPaint.setColor(colors.checkMark);
            checkPaint.setStrokeWidth(Math.max(2f, 2.2f * density));
            checkPaint.setStrokeCap(Paint.Cap.ROUND);
            checkPaint.setStrokeJoin(Paint.Join.ROUND);

            Path path = new Path();
            path.moveTo(sizePx * 0.31f, sizePx * 0.51f);
            path.lineTo(sizePx * 0.44f, sizePx * 0.64f);
            path.lineTo(sizePx * 0.70f, sizePx * 0.38f);
            canvas.drawPath(path, checkPaint);
        } else {
            paint.setStyle(Paint.Style.FILL);
            paint.setColor(colors.uncheckedFill);
            canvas.drawCircle(cx, cy, radius, paint);

            paint.setStyle(Paint.Style.STROKE);
            paint.setStrokeWidth(strokeW);
            paint.setColor(colors.uncheckedStroke);
            canvas.drawCircle(cx, cy, radius, paint);
        }

        return bitmap;
    }

    public static JSONArray getTodayTasks(Context context) {
        String raw = getPrefs(context).getString(KEY_TODAY_TASKS, "[]");
        try {
            return new JSONArray(raw);
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    public static String getTodayLabel(Context context) {
        String stored = getPrefs(context).getString(KEY_TODAY_LABEL, "");
        if (stored != null && !stored.isEmpty()) return stored;
        return new SimpleDateFormat("EEE, MMM d", Locale.US).format(new Date());
    }

    public static JSONObject getMonthlyStats(Context context) {
        String raw = getPrefs(context).getString(KEY_MONTHLY_STATS, "{}");
        try {
            return new JSONObject(raw);
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    public static JSONArray getPendingToggles(Context context) {
        String raw = getPrefs(context).getString(KEY_PENDING_TOGGLES, "[]");
        try {
            return new JSONArray(raw);
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    public static JSONArray consumePendingToggles(Context context) {
        SharedPreferences prefs = getPrefs(context);
        JSONArray toggles = getPendingToggles(context);
        prefs.edit().putString(KEY_PENDING_TOGGLES, "[]").apply();
        return toggles;
    }

    public static void clearPendingToggles(Context context) {
        getPrefs(context).edit().putString(KEY_PENDING_TOGGLES, "[]").apply();
    }

    /**
     * Toggles a single habit directly in SharedPreferences when tapped from the widget,
     * queues the toggle in pendingWidgetToggles, and recalculates current-week monthlyStats.
     */
    public static boolean toggleTaskInWidget(Context context, String habitId) {
        if (habitId == null || habitId.isEmpty()) return false;

        SharedPreferences prefs = getPrefs(context);
        JSONArray tasks = getTodayTasks(context);
        boolean found = false;
        boolean newCompleted = false;

        int sumPercent = 0;

        for (int i = 0; i < tasks.length(); i++) {
            JSONObject task = tasks.optJSONObject(i);
            if (task == null) continue;

            if (habitId.equals(task.optString("id"))) {
                boolean wasCompleted = task.optBoolean("completed", false);
                newCompleted = !wasCompleted;
                int goal = Math.max(1, task.optInt("goal", 7));
                int completedCount = task.optInt("completedCount", 0);
                completedCount = newCompleted ? Math.min(7, completedCount + 1) : Math.max(0, completedCount - 1);
                int percent = Math.min(100, Math.round((completedCount * 100f) / goal));

                try {
                    task.put("completed", newCompleted);
                    task.put("completedCount", completedCount);
                    task.put("percent", percent);
                    found = true;
                } catch (JSONException ignored) {}
            }
            sumPercent += task.optInt("percent", 0);
        }

        if (!found) return false;

        String todayDateISO = prefs.getString(KEY_TODAY_DATE_ISO,
                new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date()));
        String todayDayKey = prefs.getString(KEY_TODAY_DAY_KEY,
                new SimpleDateFormat("EEE", Locale.US).format(new Date()));

        JSONArray pending = getPendingToggles(context);
        JSONObject toggleEntry = new JSONObject();
        try {
            toggleEntry.put("habitId", habitId);
            toggleEntry.put("dayKey", todayDayKey);
            toggleEntry.put("dateISO", todayDateISO);
            toggleEntry.put("completed", newCompleted);
            toggleEntry.put("timestamp", System.currentTimeMillis());
            pending.put(toggleEntry);
        } catch (JSONException ignored) {}

        // Also update the active week bar in monthlyStats so MonthlyGraphWidget stays current
        JSONObject monthlyStats = getMonthlyStats(context);
        if (tasks.length() > 0 && monthlyStats.has("weeks")) {
            int overallWeekPercent = Math.round((float) sumPercent / tasks.length());
            JSONArray weeks = monthlyStats.optJSONArray("weeks");
            if (weeks != null && weeks.length() > 0) {
                int totalWeekPct = 0;
                int countedWeeks = 0;
                for (int w = 0; w < weeks.length(); w++) {
                    JSONObject week = weeks.optJSONObject(w);
                    if (week == null) continue;
                    if (week.optBoolean("isCurrent", false)) {
                        try {
                            week.put("percent", overallWeekPercent);
                        } catch (JSONException ignored) {}
                    }
                    totalWeekPct += week.optInt("percent", 0);
                    countedWeeks++;
                }
                if (countedWeeks > 0) {
                    try {
                        monthlyStats.put("monthlyScore", Math.round((float) totalWeekPct / countedWeeks));
                    } catch (JSONException ignored) {}
                }
            }
        }

        // commit() synchronously so RemoteViewsFactory immediately reads updated values
        prefs.edit()
                .putString(KEY_TODAY_TASKS, tasks.toString())
                .putString(KEY_PENDING_TOGGLES, pending.toString())
                .putString(KEY_MONTHLY_STATS, monthlyStats.toString())
                .commit();

        return true;
    }
}
