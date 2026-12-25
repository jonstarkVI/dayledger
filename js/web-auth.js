'use strict';

const websiteClientId = '705191553124-2spvapdr0aei22u7pr25bt7dgnk8ks0j.apps.googleusercontent.com';
const websiteDriveScope = 'https://www.googleapis.com/auth/drive.appdata';
let googleScript = null;

function preloadGoogle() {
  if (window.DayLedgerNative || window.google?.accounts?.oauth2 || googleScript) return;
  googleScript = document.createElement('script');
  googleScript.src = 'https://accounts.google.com/gsi/client';
  googleScript.async = true;
  googleScript.onerror = () => { googleScript.remove(); googleScript = null; };
  document.head.append(googleScript);
}

// Keep a Google grant across reloads of this tab only. Never cache Drive records here.
const webSessionKey = 'dl_drive_session';
function storeWebSession(session) {
  try {
    if (session) sessionStorage.setItem(webSessionKey, JSON.stringify(session));
    else sessionStorage.removeItem(webSessionKey);
  } catch { /* Browsers that block storage can still sign in for this page. */ }
}

function webSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(webSessionKey));
    if (!session) return null;
    if (typeof session.owner === 'string' && session.owner &&
        typeof session.token === 'string' && session.token &&
        Number.isFinite(session.expiresAt) && session.expiresAt > Date.now()) return session;
  } catch { /* Ignore malformed or unavailable tab storage. */ }
  storeWebSession(null);
  return null;
}

function websiteToken() {
  const oauth = window.google?.accounts?.oauth2;
  if (!oauth) {
    preloadGoogle();
    return Promise.reject(new Error('Google sign-in is loading. Try Connect again in a moment.'));
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Google sign-in timed out. Try again.')), 90000);
    try {
      oauth.initTokenClient({
        client_id: websiteClientId,
        scope: websiteDriveScope,
        callback(response) {
          clearTimeout(timer);
          if (!response.access_token || !oauth.hasGrantedAllScopes(response, websiteDriveScope)) {
            reject(new Error('Google Drive access was not granted.'));
          } else {
            const lifetime = Number(response.expires_in);
            resolve({token:response.access_token, expiresAt:Date.now() + lifetime*1000});
          }
        },
        error_callback(error) {
          clearTimeout(timer);
          reject(new Error(error.type === 'popup_failed_to_open' ?
            'Allow the Google sign-in pop-up and try again.' : 'Google sign-in was closed or interrupted.'));
        }
      }).requestAccessToken({prompt: 'select_account'});
    } catch (error) {
      clearTimeout(timer);
      reject(new Error('Could not open Google sign-in.'));
    }
  });
}
