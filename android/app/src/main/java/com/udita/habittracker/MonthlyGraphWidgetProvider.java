package com.udita.habittracker;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.DashPathEffect;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.os.Bundle;
import android.util.DisplayMetrics;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

public class MonthlyGraphWidgetProvider extends AppWidgetProvider {

    public static void refreshAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName component = new ComponentName(context, MonthlyGraphWidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(component);
        if (ids != null && ids.length > 0) {
            Intent updateIntent = new Intent(context, MonthlyGraphWidgetProvider.class);
            updateIntent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
            updateIntent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
            context.sendBroadcast(updateIntent);
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            Bundle options = appWidgetManager.getAppWidgetOptions(appWidgetId);
            updateSingleWidget(context, appWidgetManager, appWidgetId, options);
        }
    }

    @Override
    public void onAppWidgetOptionsChanged(
            Context context,
            AppWidgetManager appWidgetManager,
            int appWidgetId,
            Bundle newOptions
    ) {
        super.onAppWidgetOptionsChanged(context, appWidgetManager, appWidgetId, newOptions);
        updateSingleWidget(context, appWidgetManager, appWidgetId, newOptions);
    }

    private static void updateSingleWidget(
            Context context,
            AppWidgetManager appWidgetManager,
            int appWidgetId,
            Bundle options
    ) {
        JSONObject stats = WidgetPrefs.getMonthlyStats(context);
        String monthLabel = stats.optString("monthLabel", "This Month");
        int monthlyScore = stats.optInt("monthlyScore", 0);
        JSONArray weeks = stats.optJSONArray("weeks");
        if (weeks == null) weeks = new JSONArray();

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_monthly_graph);
        WidgetPrefs.ThemeColors colors = WidgetPrefs.getThemeColors(context);

        views.setInt(R.id.widget_monthly_bg_fill, "setColorFilter", colors.surface);
        views.setInt(R.id.widget_monthly_bg_stroke, "setColorFilter", colors.border);
        views.setInt(R.id.widget_monthly_score_bg_fill, "setColorFilter", colors.pillBg);
        views.setInt(R.id.widget_monthly_score_bg_stroke, "setColorFilter", colors.pillBorder);

        views.setTextColor(R.id.widget_monthly_title, colors.text);
        views.setTextColor(R.id.widget_monthly_label, colors.muted);
        views.setTextColor(R.id.widget_monthly_score, colors.pillText);

        views.setTextViewText(R.id.widget_monthly_label, monthLabel);
        views.setTextViewText(R.id.widget_monthly_score, monthlyScore + "%");

        // Match exact portrait vs landscape launcher cell bounds so text & bars never stretch
        DisplayMetrics dm = context.getResources().getDisplayMetrics();
        float density = dm.density;
        boolean isPortrait = context.getResources().getConfiguration().orientation
                != Configuration.ORIENTATION_LANDSCAPE;

        int widgetWidthDp = 280;
        int widgetHeightDp = 120;
        if (options != null) {
            if (isPortrait) {
                widgetWidthDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 280);
                widgetHeightDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 120);
            } else {
                widgetWidthDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, 320);
                widgetHeightDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 110);
            }
        }

        // Subtract card padding (28dp horizontal, 28dp vertical) + header (~46dp)
        int chartWidthDp = Math.max(180, widgetWidthDp - 28);
        int chartHeightDp = Math.max(70, widgetHeightDp - 74);

        int bmpW = Math.min(2048, Math.max(320, Math.round(chartWidthDp * density)));
        int bmpH = Math.min(2048, Math.max(140, Math.round(chartHeightDp * density)));

        Bitmap chartBitmap = renderMonthlyChartBitmap(bmpW, bmpH, density, weeks, colors);
        views.setImageViewBitmap(R.id.monthly_graph_image, chartBitmap);

        Intent openAppIntent = new Intent(context, MainActivity.class);
        openAppIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pendingIntent = PendingIntent.getActivity(
                context,
                100 + appWidgetId,
                openAppIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_monthly_root, pendingIntent);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }

    private static Bitmap renderMonthlyChartBitmap(
            int width,
            int height,
            float density,
            JSONArray weeks,
            WidgetPrefs.ThemeColors colors
    ) {
        Bitmap bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);

        Paint baselinePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        baselinePaint.setColor(WidgetPrefs.blendColors(colors.surface, colors.text, 0.24f));
        baselinePaint.setStrokeWidth(Math.max(1f, density));

        Paint dashedGridPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        dashedGridPaint.setColor(WidgetPrefs.blendColors(colors.surface, colors.text, 0.14f));
        dashedGridPaint.setStrokeWidth(Math.max(1f, density));
        dashedGridPaint.setPathEffect(new DashPathEffect(new float[]{4f * density, 4f * density}, 0f));

        Paint axisTextPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        axisTextPaint.setColor(colors.muted);
        axisTextPaint.setTextSize(10f * density);
        axisTextPaint.setTextAlign(Paint.Align.RIGHT);

        Paint weekTextPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        weekTextPaint.setColor(colors.muted);
        weekTextPaint.setTextSize(11f * density);
        weekTextPaint.setTextAlign(Paint.Align.CENTER);

        Paint valueTextPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        valueTextPaint.setColor(colors.primary);
        valueTextPaint.setTextSize(10.5f * density);
        valueTextPaint.setFakeBoldText(true);
        valueTextPaint.setTextAlign(Paint.Align.CENTER);

        Paint barPaint = new Paint(Paint.ANTI_ALIAS_FLAG);

        float padLeft = 36f * density;
        float padRight = 10f * density;
        float padTop = 16f * density;
        float padBottom = 22f * density;

        float chartLeft = padLeft;
        float chartRight = width - padRight;
        float chartTop = padTop;
        float chartBottom = height - padBottom;
        float chartHeight = Math.max(30f, chartBottom - chartTop);

        // Draw 0% solid baseline + 50% and 100% dashed gridlines
        int[] levels = {0, 50, 100};
        for (int lvl : levels) {
            float y = chartBottom - (lvl / 100f) * chartHeight;
            canvas.drawLine(chartLeft, y, chartRight, y, lvl == 0 ? baselinePaint : dashedGridPaint);
            canvas.drawText(lvl + "%", chartLeft - 6f * density, y + 3.5f * density, axisTextPaint);
        }

        int dataCount = weeks.length();
        if (dataCount == 0) {
            Paint emptyPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            emptyPaint.setColor(colors.muted);
            emptyPaint.setTextSize(12f * density);
            emptyPaint.setTextAlign(Paint.Align.CENTER);
            canvas.drawText("Open Habit Tracker to sync stats", (chartLeft + chartRight) / 2f,
                    (chartTop + chartBottom) / 2f, emptyPaint);
            return bitmap;
        }

        // Show at least 4 weekly columns cleanly with no grey background tracks
        int totalSlots = Math.max(4, dataCount);
        float chartWidth = Math.max(60f, chartRight - chartLeft);
        float slotWidth = chartWidth / totalSlots;
        float barWidth = Math.min(34f * density, slotWidth * 0.50f);
        float radius = Math.min(7f * density, barWidth / 2f);
        int pastBarColor = WidgetPrefs.blendColors(colors.primary, colors.primarySoft, 0.28f);

        for (int i = 0; i < totalSlots; i++) {
            float centerX = chartLeft + slotWidth * (i + 0.5f);
            float left = centerX - barWidth / 2f;
            float right = centerX + barWidth / 2f;

            if (i < dataCount) {
                JSONObject w = weeks.optJSONObject(i);
                int percent = w != null ? Math.max(0, Math.min(100, w.optInt("percent", 0))) : 0;
                boolean isCurrent = w != null && w.optBoolean("isCurrent", false);
                String rawLabel = w != null ? w.optString("weekLabel", "W" + (i + 1)) : "W" + (i + 1);
                String shortLabel = rawLabel.replace("Week ", "W");

                if (percent > 0) {
                    float barH = Math.max(radius, (percent / 100f) * chartHeight);
                    float top = chartBottom - barH;
                    barPaint.setColor(isCurrent ? colors.primary : pastBarColor);
                    RectF barRect = new RectF(left, top, right, chartBottom);
                    canvas.drawPath(topRoundedRectPath(barRect, radius), barPaint);

                    canvas.drawText(percent + "%", centerX, Math.max(10f * density, top - 4f * density), valueTextPaint);
                }

                canvas.drawText(shortLabel, centerX, height - 5f * density, weekTextPaint);
            } else {
                // Zero/upcoming week: label only below baseline, no bar or track
                canvas.drawText("W" + (i + 1), centerX, height - 5f * density, weekTextPaint);
            }
        }

        return bitmap;
    }

    private static Path topRoundedRectPath(RectF rect, float radius) {
        Path path = new Path();
        float[] radii = new float[]{
                radius, radius,
                radius, radius,
                0f, 0f,
                0f, 0f
        };
        path.addRoundRect(rect, radii, Path.Direction.CW);
        return path;
    }
}
