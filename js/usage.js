'use strict';

let usageDraft = null;
let autoUsage = false;
let autoUsageBusy = false;
let lastUsageSync = 0;
let usageNotice = '';

function cleanTrack(raw) {
  if (!plainObject(raw) || !validId(raw.device) || !Array.isArray(raw.intervals) || raw.intervals.length > 15000) return null;
  const intervals = [];
  for (const item of raw.intervals) {
    if (!plainObject(item) || !Number.isFinite(item.start) || !Number.isFinite(item.end)
      || item.start < 0 || item.end > 1440 || item.start >= item.end
      || !Number.isInteger(item.seconds) || item.seconds < 1 || item.seconds > 90000
      || typeof item.app !== 'string') return null;
    intervals.push({start:item.start,end:item.end,seconds:item.seconds,app:item.app.slice(0,100)});
  }
  return {device:raw.device,label:String(raw.label || 'Android device').slice(0,80),
    zone:String(raw.zone || '').slice(0,80),intervals};
}

function usageTracks(date) {
  const devices = new Map(drive.tracks.get(date));
  if (usageDraft?.date === date) devices.set(usageDraft.track.device, usageDraft.track);
  return [...devices.values()].filter(track => track.intervals.length);
}

function usageDuration(seconds) {
  return seconds < 60 ? seconds + 's' : dur(Math.round(seconds / 60)).trim();
}

function usageLanes(date) {
  return usageTracks(date).map(track => {
    const label = track.label + (usageDraft?.track === track ? ' · preview' : '');
    return `<div class="usage-lane"><span>${esc(label)}${track.zone?' · '+esc(track.zone):''}</span>
      <div class="strip usage-strip" aria-hidden="true">${track.intervals.map(item =>
        `<i style="left:${item.start / 14.4}%;width:${(item.end - item.start) / 14.4}%"></i>`).join('')}</div></div>`;
  }).join('');
}

function usageHistory(date) {
  return usageTracks(date).flatMap(track => track.intervals.map(item => ({
    start: item.start, html: `<div class="row usage-row"><span class="dot"></span>
      <div class="m"><b>${esc(item.app)}</b>
      <small>Phone usage · ${esc(track.label)} · ${fmtT(Math.floor(item.start))} – ${fmtT(Math.floor(item.end))}</small></div>
      <div class="d">${usageDuration(item.seconds)}</div></div>`
  })));
}

function phoneCard(date) {
  const saved = phone[date], preview = usageDraft?.date === date ? usageDraft.track : null;
  const tracks = usageTracks(date);
  if (!android && !saved && !tracks.length) return '';
  const label = preview ? 'Preview only. Save to include these app sessions in your Drive timeline.' : usageNotice;
  return `<div class="card"><h2>Phone usage</h2>
    ${android?`<div class="frow phone-controls">
      <button class="btn" data-usage="preview">Preview this day</button>
      <button class="btn" data-usage="settings">Usage Access</button>
      ${preview?.intervals.length?'<button class="btn pri" data-usage="save">Save to Drive</button>':''}</div>
      <label class="usage-toggle"><input type="checkbox" id="auto-usage" ${autoUsage?'checked':''}>
        Sync today and yesterday while the app is open</label>`:''}
    <div class="msg" id="usage-status" aria-live="polite">${esc(label)}</div>
    ${tracks.map(track=>`<div class="msg">${esc(track.label)} · ${usageDuration(track.intervals.reduce((n,item)=>n+item.seconds,0))}</div>`).join('')}
    ${saved&&!tracks.length?`<div class="msg">Earlier usage total: ${dur(pTot(date))}</div>
      ${saved.apps.map(app=>`<div class="row"><div class="m"><b>${esc(app.n)}</b></div><div class="d">${dur(app.m)}</div></div>`).join('')}`:''}
    </div>`;
}

async function usageAction(action) {
  const date = key(cur);
  const status = $('usage-status');
  try {
    if (action === 'settings') { await nativeCall('usageSettings'); return; }
    if (action === 'preview') {
      status.textContent = 'Reading Android usage…';
      const track = cleanTrack(await nativeCall('usage',{date}));
      if (!track) throw new Error('Android returned invalid usage data.');
      if (key(cur) !== date || view !== 'day') return;
      usageDraft = track.intervals.length ? {date,track} : null;
      usageNotice = usageDraft ? '' : 'Android returned no app sessions for this date.';
      render();
    } else if (action === 'save' && usageDraft?.date === date) {
      await commitDrive({type:'usage-track',date,track:usageDraft.track});
      usageDraft = null;
      usageNotice = 'Phone sessions saved to Drive.';
      render();
    }
  } catch (error) { if ($('usage-status')) $('usage-status').textContent = error.message; }
}

async function setAutoUsage(enabled) {
  autoUsage = enabled && !!android && drive.ready && !!drive.token;
  usageNotice = autoUsage ? 'Auto-sync is on for this session.' :
    (enabled ? 'Connect Google Drive before turning on usage sync.' : 'Auto-sync is off.');
  lastUsageSync = 0;
  render();
  await autoSyncUsage();
}

async function autoSyncUsage() {
  if (!autoUsage || !drive.ready || !drive.token || drive.busy || autoUsageBusy || document.hidden
      || Date.now() - lastUsageSync < 600000) return;
  autoUsageBusy = true;
  lastUsageSync = Date.now();
  const today = new Date(), yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  try {
    for (const date of [key(yesterday),key(today)]) {
      if (!autoUsage || document.hidden || drive.busy) break;
      const track = cleanTrack(await nativeCall('usage',{date}));
      if (!autoUsage || document.hidden || drive.busy) break;
      if (!track?.intervals.length) continue;
      if (JSON.stringify(track) === JSON.stringify(drive.tracks.get(date)?.get(track.device))) continue;
      await commitDrive({type:'usage-track',date,track});
      usageNotice = 'Phone sessions saved to Drive.';
      render();
    }
  } catch (error) {
    usageNotice = error.message;
    if ($('usage-status')) $('usage-status').textContent = usageNotice;
    if (/Usage Access/.test(error.message)) { autoUsage = false; render(); }
  } finally { autoUsageBusy = false; }
}

document.addEventListener('change', event => {
  if (event.target.id === 'auto-usage') void setAutoUsage(event.target.checked);
});
