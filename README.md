# Day Ledger: setup guide

## 1. Put it on GitHub
1. Create a free account at github.com, then click New repository. Name it `dayledger`, leave it Public, and click Create.
2. Click "uploading an existing file", drag in EVERYTHING from this folder (index.html, sw.js, manifest.webmanifest, the fonts and icons folders), and click Commit changes.

## 2. Link Netlify to GitHub (auto-updates)
1. Sign up at netlify.com with your GitHub account.
2. Add new site, then Import an existing project, then GitHub, then pick `dayledger`.
3. Leave the build command empty and set Publish directory to `/`. Click Deploy.
4. You get a link like https://something.netlify.app. Open it in Chrome on your phone to test.
   Tip: Site configuration > Change site name to make the link nicer. Pick it once and keep it, because your data belongs to this address.

## 3. Make the APK
1. Go to pwabuilder.com and paste your Netlify link.
2. Click Package for stores, then Android, and keep the defaults. Choose "Other Android / sideload" if it asks for a store.
3. Download the zip. Inside is a signed .apk (keep the signing key file safe, you need it for future rebuilds).
4. Copy the .apk to your phone, open it, and allow "install unknown apps" when asked.

## 4. Updating later
Edit/replace the changed files on GitHub (Add file > Upload files, or open a file and click the pencil), then Commit.
Netlify redeploys in about a minute. Open the app with internet, then reopen it once, and you have the new version.
If an update seems stuck, change `dl-v1` to `dl-v2` in sw.js.
No APK rebuild is needed.

## Your data
Stored on the phone only. Use Save backup (bottom of the app) now and then.
Uninstalling the app or clearing its data erases it..
