import nodemailer from 'nodemailer';

let transporter = null;

export const emailEnabled = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

function getTransporter() {
  if (transporter || !emailEnabled()) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_SERVICE } = process.env;
  const auth = { user: SMTP_USER, pass: SMTP_PASS };
  // pool: reuse one SMTP connection instead of logging in again for every email.
  const pool = { pool: true, maxConnections: 3 };

  transporter = nodemailer.createTransport(
    SMTP_HOST
      ? { ...pool, host: SMTP_HOST, port: Number(SMTP_PORT) || 587, secure: Number(SMTP_PORT) === 465, auth }
      : { ...pool, service: SMTP_SERVICE || 'gmail', auth }
  );
  return transporter;
}

// Sends an email. If SMTP is not configured it only logs, so the app still works in development.
// Never throws: a failed email must not break an SOS request.
export default async function sendEmail({ to, subject, html }) {
  const t = getTransporter();
  if (!t) {
    console.log(`📧 [email disabled] To: ${to} | Subject: ${subject}`);
    return false;
  }
  try {
    await t.sendMail({
      from: process.env.SMTP_FROM || `"C-Tracker Alerts" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
    });
    return true;
  } catch (err) {
    console.error(`📧 Failed to email ${to}:`, err.message);
    return false;
  }
}
