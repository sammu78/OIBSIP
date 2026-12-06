import nodemailer from 'nodemailer';

const emailAuditLog = [];

function createTransporter() {
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return {
      mode: 'smtp',
      transporter: nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT || 587) === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      }),
    };
  }

  return {
    mode: 'dev-preview',
    transporter: nodemailer.createTransport({ jsonTransport: true }),
  };
}

export async function sendEmail({ to, subject, html, text }) {
  const { mode, transporter } = createTransporter();
  const from = process.env.EMAIL_FROM || 'PizzaCraft Kitchen <no-reply@pizzacraft.local>';

  const info = await transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
  });

  const record = {
    id: info.messageId || String(Date.now()),
    to,
    subject,
    text,
    mode,
    sentAt: new Date().toISOString(),
  };

  emailAuditLog.unshift(record);
  if (emailAuditLog.length > 25) {
    emailAuditLog.pop();
  }

  console.log(`[Email:${mode}] To=${to} | Subject="${subject}"`);
  return record;
}

export function getEmailAuditLog() {
  return emailAuditLog;
}
