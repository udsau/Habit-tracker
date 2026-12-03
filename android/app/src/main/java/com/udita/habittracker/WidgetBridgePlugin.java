package com.udita.habittracker;

import android.content.Context;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        notifyListeners("appResume", new JSObject());
    }

    @PluginMethod
    public void syncWidgetData(PluginCall call) {
        Context context = getContext();

        JSArray tasksArr = call.getArray("todayTasks");
        String tasksJson = tasksArr != null ? tasksArr.toString() : call.getString("todayTasks", "[]");

        String todayLabel = call.getString("todayLabel", "");
        String todayDateISO = call.getString("todayDateISO", "");
        String todayDayKey = call.getString("todayDayKey", "");

        JSObject monthlyObj = call.getObject("monthlyStats");
        String monthlyJson = monthlyObj != null ? monthlyObj.toString() : call.getString("monthlyStats", "{}");

        String themeSurface = call.getString("themeSurface", null);
        String themePrimary = call.getString("themePrimary", null);
        String themePrimarySoft = call.getString("themePrimarySoft", null);
        String themeText = call.getString("themeText", null);
        String themeMuted = call.getString("themeMuted", null);
        String themeBorder = call.getString("themeBorder", null);
        String themeBg = call.getString("themeBg", null);

        WidgetPrefs.saveSyncedData(
                context,
                tasksJson,
                todayLabel,
                todayDateISO,
                todayDayKey,
                monthlyJson,
                themeSurface,
                themePrimary,
                themePrimarySoft,
                themeText,
                themeMuted,
                themeBorder,
                themeBg
        );

        TasksWidgetProvider.refreshAllWidgets(context);
        MonthlyGraphWidgetProvider.refreshAllWidgets(context);

        call.resolve();
    }

    @PluginMethod
    public void syncTheme(PluginCall call) {
        Context context = getContext();

        WidgetPrefs.saveThemeColors(
                context,
                call.getString("themeSurface", null),
                call.getString("themePrimary", null),
                call.getString("themePrimarySoft", null),
                call.getString("themeText", null),
                call.getString("themeMuted", null),
                call.getString("themeBorder", null),
                call.getString("themeBg", null)
        );

        TasksWidgetProvider.refreshAllWidgets(context);
        MonthlyGraphWidgetProvider.refreshAllWidgets(context);

        call.resolve();
    }

    @PluginMethod
    public void getPendingToggles(PluginCall call) {
        JSONArray toggles = WidgetPrefs.getPendingToggles(getContext());
        JSObject ret = new JSObject();
        try {
            ret.put("toggles", new JSArray(toggles.toString()));
        } catch (JSONException e) {
            ret.put("toggles", new JSArray());
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void consumePendingToggles(PluginCall call) {
        JSONArray toggles = WidgetPrefs.consumePendingToggles(getContext());
        JSObject ret = new JSObject();
        try {
            ret.put("toggles", new JSArray(toggles.toString()));
        } catch (JSONException e) {
            ret.put("toggles", new JSArray());
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void clearPendingToggles(PluginCall call) {
        WidgetPrefs.clearPendingToggles(getContext());
        call.resolve();
    }
}
