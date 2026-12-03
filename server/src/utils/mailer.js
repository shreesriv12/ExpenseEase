import nodemailer from "nodemailer";

let transporter = null;
if (process.env.SMTP_HOST) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });
}

export async function sendMail({ to, subject, text }) {
  if (!transporter) {
    console.log(`[mail] to=${to} subject="${subject}"\n${text}`);
    return false;
  }
  await transporter.sendMail({
    from: process.env.MAIL_FROM || "ExpenseEase <no-reply@expenseease.local>",
    to,
    subject,
    text,
  });
  return true;
}
