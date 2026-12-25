'use strict';

function spokenTime(value, isEnd) {
  const text = value.trim().toLowerCase().replace(/[.]/g, '');
  if (text === 'midnight') return {minutes: isEnd ? 1440 : 0, explicit: true};
  if (text === 'noon') return {minutes: 720, explicit: true};
  const words = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
  const normalized = text.replace(/^[a-z]+/, word => words.includes(word) ? String(words.indexOf(word)) : word)
    .replace(/\b(quarter|half)\b/g, word => word === 'quarter' ? '15' : '30');
  const match = /^(\d{1,2})(?:[:\s](\d{2}))?\s*(a\s*m|p\s*m)?$/.exec(normalized);
  if (!match) return null;
  const hours = Number(match[1]), minutes = Number(match[2] || 0);
  if (minutes >= 60) return null;
  if (match[3]) {
    if (hours < 1 || hours > 12) return null;
    return {minutes: (hours % 12 + (match[3][0] === 'p' ? 12 : 0)) * 60 + minutes, explicit: true};
  }
  if (hours === 24 && isEnd && minutes === 0) return {minutes: 1440, explicit: true};
  if (hours > 23) return null;
  return {minutes: hours * 60 + minutes, explicit: hours === 0 || hours > 12 || /^0\d$/.test(match[1])};
}

function voiceDraft(transcript, categories) {
  const input = transcript.trim().replace(/[,;]\s*/g, ' ').replace(/\s+/g, ' ').replace(/[.!?]$/, '');
  const match = /^(?:(.*?)\s+)?from\s+(.+?)\s+(?:to|until)\s+(.+?)(?=\s+(?:category|notes?|for)\s+|$)(.*)$/i.exec(input);
  if (!match) throw new Error('Say “From 9 AM to 10 AM, category Study, note maths revision.”');
  const start = spokenTime(match[2], false), end = spokenTime(match[3], true);
  if (!start?.explicit || !end?.explicit) throw new Error('Include AM or PM for each time, or use 24-hour times.');
  if (end.minutes <= start.minutes) {
    if (end.minutes === 0 && start.minutes > 0) end.minutes = 1440;
    else throw new Error('Use an end time after the start. Split overnight entries at midnight.');
  }
  const [rawCategory, ...note] = match[4].trim().split(/\bnotes?\s+/i);
  let name = rawCategory.replace(/^(?:category|for)\s+/i, '').trim()
    || (match[1] || '').replace(/^(?:log|add|record)\s+/i, '').trim();
  if (/^(log|add|record)$/i.test(name)) name = '';
  const category = categories.find(item => item.toLowerCase() === name.toLowerCase());
  if (!category) throw new Error('Say an existing category, for example “category Study.”');
  return {start: start.minutes, end: end.minutes, category, note: note.join('note ').trim().slice(0, 120)};
}

async function fillFromVoice(button) {
  const status = $('voice-status');
  button.disabled = true;
  status.textContent = 'Listening…';
  try {
    const transcript = await nativeCall('speech');
    if (!button.isConnected) return;
    status.textContent = 'Heard: ' + transcript;
    const draft = voiceDraft(transcript, CN);
    $('fs').value = hm(draft.start);
    $('fe').value = hm(draft.end);
    $('fc').value = draft.category;
    $('fn').value = draft.note;
    document.querySelectorAll('.chip[data-c]').forEach(chip => chip.classList.toggle('on', chip.dataset.c === draft.category));
    paintTimes();
    status.textContent += ' · Review the fields and tap Add entry or Save changes.';
  } catch (error) {
    if (button.isConnected) status.textContent = (status.textContent.startsWith('Heard: ') ? status.textContent + ' · ' : '') + error.message;
  } finally { button.disabled = false; }
}
