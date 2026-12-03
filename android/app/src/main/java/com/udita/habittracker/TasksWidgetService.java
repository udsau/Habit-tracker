package com.udita.habittracker;

import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Paint;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;

import org.json.JSONArray;
import org.json.JSONObject;

public class TasksWidgetService extends RemoteViewsService {

    @Override
    public RemoteViewsFactory onGetViewFactory(Intent intent) {
        return new TasksRemoteViewsFactory(this.getApplicationContext());
    }

    private static class TasksRemoteViewsFactory implements RemoteViewsFactory {
        private final Context context;
        private JSONArray tasks = new JSONArray();
        private WidgetPrefs.ThemeColors themeColors;
        private Bitmap checkedBitmap;
        private Bitmap uncheckedBitmap;

        TasksRemoteViewsFactory(Context context) {
            this.context = context;
        }

        private void reloadState() {
            tasks = WidgetPrefs.getTodayTasks(context);
            themeColors = WidgetPrefs.getThemeColors(context);
            float density = context.getResources().getDisplayMetrics().density;
            checkedBitmap = WidgetPrefs.createCheckboxBitmap(density, true, themeColors);
            uncheckedBitmap = WidgetPrefs.createCheckboxBitmap(density, false, themeColors);
        }

        @Override
        public void onCreate() {
            reloadState();
        }

        @Override
        public void onDataSetChanged() {
            reloadState();
        }

        @Override
        public void onDestroy() {
            tasks = new JSONArray();
            checkedBitmap = null;
            uncheckedBitmap = null;
        }

        @Override
        public int getCount() {
            return tasks.length();
        }

        @Override
        public RemoteViews getViewAt(int position) {
            RemoteViews rv = new RemoteViews(context.getPackageName(), R.layout.widget_task_item);
            JSONObject task = tasks.optJSONObject(position);
            if (task == null) return rv;

            if (themeColors == null || checkedBitmap == null || uncheckedBitmap == null) {
                reloadState();
            }

            String habitId = task.optString("id", "");
            String name = task.optString("name", "Habit");
            boolean completed = task.optBoolean("completed", false);
            int completedCount = task.optInt("completedCount", 0);
            int goal = Math.max(1, task.optInt("goal", 7));

            rv.setInt(R.id.task_row_bg_fill, "setColorFilter", themeColors.rowBg);
            rv.setInt(R.id.task_row_bg_stroke, "setColorFilter", themeColors.rowBorder);

            rv.setTextViewText(R.id.task_name, name);
            rv.setTextViewText(R.id.task_progress, completedCount + "/" + goal);
            rv.setTextColor(R.id.task_progress, themeColors.muted);
            rv.setImageViewBitmap(R.id.task_checkbox, completed ? checkedBitmap : uncheckedBitmap);

            if (completed) {
                rv.setTextColor(R.id.task_name, themeColors.muted);
                rv.setInt(R.id.task_name, "setPaintFlags",
                        Paint.STRIKE_THRU_TEXT_FLAG | Paint.ANTI_ALIAS_FLAG);
            } else {
                rv.setTextColor(R.id.task_name, themeColors.text);
                rv.setInt(R.id.task_name, "setPaintFlags", Paint.ANTI_ALIAS_FLAG);
            }

            Intent fillInIntent = new Intent();
            fillInIntent.putExtra(TasksWidgetProvider.EXTRA_HABIT_ID, habitId);
            rv.setOnClickFillInIntent(R.id.task_item_root, fillInIntent);

            return rv;
        }

        @Override
        public RemoteViews getLoadingView() {
            return null;
        }

        @Override
        public int getViewTypeCount() {
            return 1;
        }

        @Override
        public long getItemId(int position) {
            JSONObject task = tasks.optJSONObject(position);
            if (task != null) {
                try {
                    return Long.parseLong(task.optString("id", String.valueOf(position)));
                } catch (NumberFormatException ignored) {}
            }
            return position;
        }

        @Override
        public boolean hasStableIds() {
            return true;
        }
    }
}
