package com.udita.habittracker;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

public class TasksWidgetProvider extends AppWidgetProvider {

    public static final String ACTION_TOGGLE_TASK = "com.udita.habittracker.ACTION_TOGGLE_TASK";
    public static final String EXTRA_HABIT_ID = "habitId";

    public static void refreshAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName component = new ComponentName(context, TasksWidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(component);
        if (ids != null && ids.length > 0) {
            manager.notifyAppWidgetViewDataChanged(ids, R.id.tasks_list);
            Intent updateIntent = new Intent(context, TasksWidgetProvider.class);
            updateIntent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
            updateIntent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
            context.sendBroadcast(updateIntent);
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);

        if (ACTION_TOGGLE_TASK.equals(intent.getAction())) {
            String habitId = intent.getStringExtra(EXTRA_HABIT_ID);
            if (WidgetPrefs.toggleTaskInWidget(context, habitId)) {
                AppWidgetManager manager = AppWidgetManager.getInstance(context);
                int[] ids = manager.getAppWidgetIds(new ComponentName(context, TasksWidgetProvider.class));
                if (ids != null && ids.length > 0) {
                    manager.notifyAppWidgetViewDataChanged(ids, R.id.tasks_list);
                    onUpdate(context, manager, ids);
                }
                MonthlyGraphWidgetProvider.refreshAllWidgets(context);
            }
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        JSONArray tasks = WidgetPrefs.getTodayTasks(context);
        int totalCount = tasks.length();
        int doneCount = 0;
        for (int i = 0; i < totalCount; i++) {
            JSONObject obj = tasks.optJSONObject(i);
            if (obj != null && obj.optBoolean("completed", false)) {
                doneCount++;
            }
        }
        String todayLabel = WidgetPrefs.getTodayLabel(context);
        WidgetPrefs.ThemeColors colors = WidgetPrefs.getThemeColors(context);

        for (int appWidgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_tasks);
            views.setInt(R.id.widget_tasks_bg_fill, "setColorFilter", colors.surface);
            views.setInt(R.id.widget_tasks_bg_stroke, "setColorFilter", colors.border);
            views.setInt(R.id.widget_tasks_count_bg_fill, "setColorFilter", colors.pillBg);
            views.setInt(R.id.widget_tasks_count_bg_stroke, "setColorFilter", colors.pillBorder);

            views.setTextColor(R.id.widget_tasks_title, colors.text);
            views.setTextColor(R.id.widget_tasks_date, colors.muted);
            views.setTextColor(R.id.widget_tasks_count, colors.pillText);
            views.setTextColor(R.id.empty_view, colors.muted);

            views.setTextViewText(R.id.widget_tasks_date, todayLabel);
            views.setTextViewText(R.id.widget_tasks_count, doneCount + "/" + totalCount);

            // Header click opens the main app
            Intent openAppIntent = new Intent(context, MainActivity.class);
            openAppIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent openAppPendingIntent = PendingIntent.getActivity(
                    context,
                    0,
                    openAppIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            views.setOnClickPendingIntent(R.id.widget_tasks_header, openAppPendingIntent);

            // Bind RemoteViewsService for scrollable ListView
            Intent serviceIntent = new Intent(context, TasksWidgetService.class);
            serviceIntent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId);
            serviceIntent.setData(Uri.parse(serviceIntent.toUri(Intent.URI_INTENT_SCHEME)));
            views.setRemoteAdapter(R.id.tasks_list, serviceIntent);
            views.setEmptyView(R.id.tasks_list, R.id.empty_view);

            // Row click template (FLAG_MUTABLE required on Android 12+ so fillInIntent extras survive)
            Intent toggleIntent = new Intent(context, TasksWidgetProvider.class);
            toggleIntent.setAction(ACTION_TOGGLE_TASK);
            int mutableFlags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                mutableFlags |= PendingIntent.FLAG_MUTABLE;
            }
            PendingIntent togglePendingIntent = PendingIntent.getBroadcast(
                    context,
                    appWidgetId,
                    toggleIntent,
                    mutableFlags
            );
            views.setPendingIntentTemplate(R.id.tasks_list, togglePendingIntent);

            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
    }
}
