# Day Ledger

This static website is the shared UI for desktop and mobile browsers and for the Android app, which opens https://dayplanner365.pages.dev/ directly.

## Connect both clients to the same Drive

Keep the website's existing Web OAuth client, its authorized production origin, and the Drive API in the same Google Cloud project. Register an Android OAuth client for `com.dayledger.android` and the exact APK signing certificate's SHA-1 in that project. Browser sign-in uses Google Identity Services. A reload reuses the current tab’s unexpired Drive grant from sessionStorage and checks the Drive account before reading data. Disconnect clears the grant. An expired or revoked grant needs a new user interaction. The Android app uses Google Play services and passes its short-lived access token to the top-level Day Ledger page. Both clients request `drive.appdata` and read and write the same hidden Drive journal.

Sign in with the same Google account on each device. **Refresh from Drive** pulls changes on demand. Connected clients also refresh when active. Saved changes require an internet connection. Drive keeps older versions in an append-only journal and the app marks deletions there. Local storage holds preferences, plus any existing data created by an older version. New activity data is held in memory until it is saved to Drive.

## Migration

The shared app reads the existing `dayledger.json` Drive snapshot as a baseline. New writes use the shared journal. If older data is only in a browser, connect the intended Google account and choose **Settings → Review entries from this browser**, then confirm **Import into Google Drive**. You can also import a Day Ledger JSON backup. Legacy duplicate IDs, invalid rows and deleted entries are skipped. Keep the old local data or backup until you verify recovery from another device.

The new `sw.js` retires the old cache-first worker. Refresh a tab or reopen an installed older PWA after the update if it still shows the old screens. Deploy the entire folder together.

## Android app usage

Grant Android Usage Access once and connect Google Drive. On opening the app, Day Ledger checks today and the previous two days and saves changed phone sessions automatically. **Sync this day** checks an older selected date when Android still has those events. Version 0.4 also attempts to reconnect silently to the same Drive account. If Google requires sign-in, reconnect in Settings.

Tap an activity row to edit it. Tap the Focus and Phone line to inspect its phone sessions. The thin strip shows app groups with at least two minutes of actual usage. Repeat opens within two minutes are grouped per app and device. Focus subtracts all measured phone time, including brief opens. Accepting a suggested gap creates an editable Other entry rounded to minutes. When manual blocks overlap, the earlier start gets shared minutes in reports, with entry ID breaking ties. Each activity also shows the unique phone time within its start and end times. Those overlays do not change the duration of manually logged activity, and overlapping reports from multiple phones count once in the combined total. Android retains its own foreground history while Day Ledger is closed. The app reads it when you return, so split-screen usage and Android's retention limits can produce differences from Digital Wellbeing. Saved sessions are available on other devices through the same Drive account.

Voice entry uses Android's on-device English recognition on compatible Android 12+ devices. Speak both times and an existing category, review the draft and tap **Add entry**.

## Verify before release

Connect the same Google account on Android and in a separate browser profile. Save on Android, refresh in the browser, then edit in the browser and refresh in Android. Verify a phone session inside a Class block stays visible without changing class totals. Test a device with permissions denied, an offline save, and migration from a local-data browser. OAuth registration must use a stable production signing key for a public release.
