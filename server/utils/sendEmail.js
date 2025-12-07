// utils/sendEmail.js
import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'jishnurk2002@gmail.com',
    pass: 'iwll xfpl oayz ekaz'
  }
});

export default async function sendEmail({ to, subject, html }) {
  await transporter.sendMail({
    from: '"C-Tracker Alerts" <jishnurk2002@gmail.com>',
    to,
    subject,
    html
  });
}
