# Day Ledger

This static website is the shared web UI for desktop and mobile browsers and for the live Android WebView. The Android v0.2 app opens the production address at https://dayplanner365.pages.dev/.

## Connect both clients to the same Drive

Keep the website's existing Web OAuth client, its authorized production origin, and the Drive API in the same Google Cloud project. Register an Android OAuth client for `com.dayledger.android` and the exact APK signing certificate's SHA-1 in that project. Browser sign-in uses Google Identity Services. The Android app uses Google Play services and passes its short-lived access token to the top-level Day Ledger page. Both clients request `drive.appdata` and read and write the same hidden Drive journal.

Sign in with the same Google account on each device. **Refresh from Drive** pulls changes on demand. Connected clients also refresh when active. Saved changes require an internet connection. Drive keeps older versions in an append-only journal and the app marks deletions there. Local storage holds preferences, plus any existing data created by an older version. New activity data is held in memory until it is saved to Drive.

## Migration

The shared app reads the existing `dayledger.json` Drive snapshot as a baseline. New writes use the shared journal. If older data is only in a browser, connect the intended Google account and choose **Settings → Review entries from this browser**, then confirm **Import into Google Drive**. You can also import a Day Ledger JSON backup. Legacy duplicate IDs, invalid rows and deleted entries are skipped. Keep the old local data or backup until you verify recovery from another device.

The new `sw.js` retires the old cache-first worker. Refresh a tab or reopen an installed older PWA after the update if it still shows the old screens. Deploy the entire folder together.

## Android app usage

Grant Android Usage Access, then tap **Preview this day**. Actual app sessions appear in a separate device lane and in chronological History alongside activity entries. For example, phone use during a four-hour class does not shorten the class or inflate its totals. Tap **Save to Drive**, or opt in to sync today and yesterday while the app is open. Android captures foreground events itself while other apps are in use. Day Ledger reads the events Android still retains when you return. There is no Day Ledger background recorder, and split-screen, device history retention and some system activity can differ from Digital Wellbeing. A browser or second device can display saved phone sessions from Drive.

Voice entry uses Android's on-device English recognition on compatible Android 12+ devices. Speak both times and an existing category, review the draft and tap **Add entry**.

## Verify before release

Connect the same Google account on Android and in a separate browser profile. Save on Android, refresh in the browser, then edit in the browser and refresh in Android. Verify a phone session inside a Class block stays visible without changing class totals. Test a device with permissions denied, an offline save, and migration from a local-data browser. OAuth registration must use a stable production signing key for a public release.
