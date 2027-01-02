package io.github.jonstarkvi.daydial;

import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.util.Base64;
import java.io.ByteArrayOutputStream;
import android.os.Process;
import android.provider.Settings;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;

@CapacitorPlugin(name = "Usage")
public class UsagePlugin extends Plugin {
  @PluginMethod
  public void hasAccess(PluginCall call) {
    AppOpsManager ops = (AppOpsManager) getContext().getSystemService(Context.APP_OPS_SERVICE);
    int mode = ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), getContext().getPackageName());
    call.resolve(new JSObject().put("granted", mode == AppOpsManager.MODE_ALLOWED));
  }

  @PluginMethod
  public void openSettings(PluginCall call) {
    getActivity().startActivity(new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS));
    call.resolve();
  }

  @PluginMethod
  public void getSessions(PluginCall call) {
    LocalDate day = LocalDate.parse(call.getString("date"));
    long from = day.atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli();
    long to = Math.min(day.plusDays(1).atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli(), System.currentTimeMillis());
    UsageStatsManager usm = (UsageStatsManager) getContext().getSystemService(Context.USAGE_STATS_SERVICE);
    UsageEvents events = usm.queryEvents(from, to);
    UsageEvents.Event e = new UsageEvents.Event();
    HashMap<String, Long> open = new HashMap<>();
    JSArray out = new JSArray();
    JSObject icons = new JSObject();
    while (events.hasNextEvent()) {
      events.getNextEvent(e);
      String pkg = e.getPackageName();
      // 1 = moved to foreground, 2 = moved to background
      if (e.getEventType() == 1) open.putIfAbsent(pkg, e.getTimeStamp());
      else if (e.getEventType() == 2 && open.containsKey(pkg)) add(out, icons, pkg, open.remove(pkg), e.getTimeStamp(), from);
    }
    for (String pkg : open.keySet()) add(out, icons, pkg, open.get(pkg), to, from);
    call.resolve(new JSObject().put("sessions", out).put("icons", icons));
  }

  // Keeps launchable apps only and skips glances under one minute.
  private void add(JSArray out, JSObject icons, String pkg, long start, long end, long dayStart) {
    PackageManager pm = getContext().getPackageManager();
    if (end - start < 60000 || pkg.equals(getContext().getPackageName()) || pm.getLaunchIntentForPackage(pkg) == null) return;
    try {
      String label = pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString();
      if (!icons.has(label)) icons.put(label, icon(pm.getApplicationIcon(pkg)));
      out.put(new JSObject().put("a", label).put("s", (start - dayStart) / 60000).put("e", (end - dayStart) / 60000));
    } catch (PackageManager.NameNotFoundException ignored) { }
  }

  // The app's own launcher icon as a small PNG.
  private String icon(Drawable d) {
    Bitmap b = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888);
    d.setBounds(0, 0, 96, 96);
    d.draw(new Canvas(b));
    ByteArrayOutputStream bytes = new ByteArrayOutputStream();
    b.compress(Bitmap.CompressFormat.PNG, 100, bytes);
    return "data:image/png;base64," + Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP);
  }
}