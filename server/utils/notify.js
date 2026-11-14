import sendEmail from './sendEmail.js';
import TrustedContact from '../models/TrustedContact.js';
import { acceptedParents } from './access.js';
import { mapsLink } from './geo.js';
import { escapeHtml } from './validate.js';

const layout = (title, color, body) => `
  <div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #eee;border-radius:10px;overflow:hidden">
    <div style="background:${color};color:#fff;padding:16px 20px;font-size:18px;font-weight:600">${title}</div>
    <div style="padding:20px;color:#222;line-height:1.5">${body}
      <p style="color:#888;font-size:12px;margin-top:24px">Sent by C-Tracker · ${new Date().toLocaleString()}</p>
    </div>
  </div>`;

// Emails linked parents + emergency contacts about an SOS.
export async function notifyPanic(user, { latitude, longitude, message }) {
  const parents = await acceptedParents(user._id);
  const contacts = await TrustedContact.find({ user: user._id });
  const recipients = [...new Set([...parents.map((p) => p.email), ...contacts.map((c) => c.email)])];

  const html = layout('🚨 SOS Alert', '#dc3545', `
    <p><strong>${escapeHtml(user.name)}</strong> has triggered an <strong style="color:#dc3545">SOS alert</strong> and may need help.</p>
    ${message ? `<p><em>"${escapeHtml(message)}"</em></p>` : ''}
    ${latitude != null
      ? `<p>📍 <a href="${mapsLink(latitude, longitude)}">View location on Google Maps</a></p>`
      : '<p>Their location was not available.</p>'}
    <p>Please check on them immediately.</p>`);

  const results = await Promise.all(
    recipients.map((to) => sendEmail({ to, subject: `🚨 SOS from ${user.name}`, html }))
  );
  return { recipients: recipients.length, sent: results.filter(Boolean).length };
}

// A friendly "I'm OK / reached school" message to linked parents only.
export async function notifyCheckin(user, { latitude, longitude, message }) {
  const parents = await acceptedParents(user._id);
  const html = layout('👍 Check-in', '#6c5ce7', `
    <p><strong>${escapeHtml(user.name)}</strong> checked in: <strong>${escapeHtml(message)}</strong></p>
    ${latitude != null ? `<p>📍 <a href="${mapsLink(latitude, longitude)}">See where</a></p>` : ''}`);
  const results = await Promise.all(
    parents.map((p) => sendEmail({ to: p.email, subject: `${user.name}: ${message}`, html }))
  );
  return results.filter(Boolean).length;
}

export function notifyGeofence(parent, child, fence, type, { latitude, longitude }) {
  const left = type === 'geofence_exit';
  const html = layout(left ? '⚠️ Left safe zone' : '✅ Entered safe zone', left ? '#fd7e14' : '#198754', `
    <p><strong>${escapeHtml(child.name)}</strong> has ${left ? 'left' : 'entered'} the safe zone
    <strong>${escapeHtml(fence.name)}</strong>.</p>
    <p>📍 <a href="${mapsLink(latitude, longitude)}">View current location</a></p>`);
  return sendEmail({
    to: parent.email,
    subject: `${child.name} ${left ? 'left' : 'entered'} ${fence.name}`,
    html,
  });
}
