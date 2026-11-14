import { isOnline, timeAgo } from './format';

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 5) return { text: 'Good night', emoji: '🌙' };
  if (h < 12) return { text: 'Good morning', emoji: '☀️' };
  if (h < 17) return { text: 'Good afternoon', emoji: '🌤️' };
  if (h < 21) return { text: 'Good evening', emoji: '🌇' };
  return { text: 'Good night', emoji: '🌙' };
}

export const firstName = (name = '') => name.trim().split(/\s+/)[0] || name;

// Each person gets a stable, friendly colour based on their name.
const AVATAR_COLORS = ['#6c5ce7', '#00b894', '#e17055', '#0984e3', '#e84393', '#fdab3d', '#00a8a8'];
export function avatarColor(name = '') {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

// Guess a cute emoji for a place from its name.
const PLACE_EMOJI = [
  [/home|house|ghar/i, '🏠'],
  [/school|college|class/i, '🏫'],
  [/tuition|coaching|library|study/i, '📚'],
  [/park|garden|playground|ground/i, '🌳'],
  [/grand|nani|dadi|nana|dada|relative/i, '👵'],
  [/friend/i, '🧑‍🤝‍🧑'],
  [/sport|gym|pool|swim|football|cricket/i, '⚽'],
  [/music|dance|art/i, '🎨'],
  [/hospital|clinic|doctor/i, '🏥'],
  [/mall|shop|market/i, '🛍️'],
];
export function placeEmoji(name = '') {
  return PLACE_EMOJI.find(([rx]) => rx.test(name))?.[1] || '📍';
}

// Friendly one-line status for a child card.
export function childStatus(child) {
  const loc = child.user.lastLocation;
  if (child.status === 'pending') return { tone: 'muted', icon: '⏳', text: 'Waiting for them to accept' };
  if (child.hasPanic) return { tone: 'danger', icon: '🚨', text: 'Needs help right now!' };
  if (!loc?.updatedAt) return { tone: 'muted', icon: '📵', text: 'Hasn’t shared a location yet' };
  const zone = child.zonesInside?.[0];
  if (!isOnline(loc)) return { tone: 'warn', icon: '😴', text: `Offline · last seen ${timeAgo(loc.updatedAt)}` };
  if (zone) return { tone: 'good', icon: placeEmoji(zone), text: `At ${zone} · ${timeAgo(loc.updatedAt)}` };
  return { tone: 'good', icon: '🚶', text: `Out and about · ${timeAgo(loc.updatedAt)}` };
}

export const CHECKIN_PRESETS = [
  { emoji: '👍', text: 'I’m OK' },
  { emoji: '🏫', text: 'Reached school' },
  { emoji: '🏠', text: 'Reached home' },
  { emoji: '📚', text: 'At tuition' },
  { emoji: '⏰', text: 'Running a bit late' },
  { emoji: '🚌', text: 'On my way home' },
];
