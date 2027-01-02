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
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;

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
    // Start a little before midnight so an app already open then is not lost.
    UsageEvents events = usm.queryEvents(from - 3 * 3600000L, to);
    UsageEvents.Event e = new UsageEvents.Event();
    HashMap<String, Long> open = new HashMap<>();
    HashMap<String, HashSet<String>> screens = new HashMap<>();
    HashMap<String, ArrayList<long[]>> used = new HashMap<>();
    while (events.hasNextEvent()) {
      events.getNextEvent(e);
      String pkg = e.getPackageName();
      int type = e.getEventType();
      if (type == 1) { // a screen of the app came to the front
        screens.computeIfAbsent(pkg, k -> new HashSet<>()).add(String.valueOf(e.getClassName()));
        open.putIfAbsent(pkg, e.getTimeStamp());
      } else if ((type == 2 || type == 23) && open.containsKey(pkg)) { // paused or stopped
        HashSet<String> set = screens.get(pkg);
        set.remove(String.valueOf(e.getClassName()));
        if (set.isEmpty()) close(used, pkg, open.remove(pkg), e.getTimeStamp(), from);
      } else if (type == 16 || type == 26) { // screen off or shutdown ends everything
        for (String p : open.keySet()) close(used, p, open.get(p), e.getTimeStamp(), from);
        open.clear();
        screens.clear();
      }
    }
    for (String pkg : open.keySet()) close(used, pkg, open.get(pkg), to, from);
    for (String pkg : used.keySet()) {
      ArrayList<long[]> list = used.get(pkg);
      long[] cur = list.get(0);
      for (int i = 1; i < list.size(); i++) {
        long[] next = list.get(i);
        if (next[0] - cur[1] < 60000) cur[1] = next[1]; // join quick switches
        else { add(out, icons, pkg, cur[0], cur[1], from); cur = next; }
      }
      add(out, icons, pkg, cur[0], cur[1], from);
    }
    call.resolve(new JSObject().put("sessions", out).put("icons", icons));
  }

  private void close(HashMap<String, ArrayList<long[]>> used, String pkg, long start, long end, long dayStart) {
    if (end > dayStart) used.computeIfAbsent(pkg, k -> new ArrayList<>()).add(new long[] { Math.max(start, dayStart), end });
  }

  // Keeps launchable apps only and skips flashes under five seconds.
  private void add(JSArray out, JSObject icons, String pkg, long start, long end, long dayStart) {
    PackageManager pm = getContext().getPackageManager();
    if (end - start < 5000 || pkg.equals(getContext().getPackageName()) || pm.getLaunchIntentForPackage(pkg) == null) return;
    try {
      String label = pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString();
      if (!icons.has(label)) icons.put(label, icon(pm.getApplicationIcon(pkg)));
      out.put(new JSObject().put("a", label).put("s", (start - dayStart) / 60000.0).put("e", (end - dayStart) / 60000.0));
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