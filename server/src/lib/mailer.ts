import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const hasSmtp = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);

const transporter = hasSmtp
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE === 'true',
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    })
  : null;

export async function sendOtpEmail(params: {
  to: string;
  code: string;
  context: 'user_reset' | 'admin_reset';
}): Promise<void> {
  const portalUrl = params.context === 'admin_reset' ? env.ADMIN_URL : env.FRONTEND_URL;
  const subject = 'Mingle Verification Code';
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;background:#1A050E;color:#ffffff;border-radius:16px;border:1px solid #FF1469;">
      <h2 style="margin:0 0 8px;color:#FFE36B;">Mingle Security Verification</h2>
      <p style="font-size:14px;color:#D9C9D0;line-height:1.5;">
        Use the 6-digit verification code below to reset your password on
        <a href="${portalUrl}" style="color:#FF4D97;">${portalUrl}</a>.
      </p>
      <div style="margin:20px 0;padding:16px;text-align:center;background:#2E071D;border-radius:12px;border:1px solid #FFC928;">
        <span style="font-size:28px;font-weight:800;letter-spacing:8px;color:#FFE36B;">${params.code}</span>
      </div>
      <p style="font-size:12px;color:#9E8892;">This code expires in 10 minutes. If you did not request this, ignore this email.</p>
    </div>
  `;

  if (!transporter) {
    throw new Error('Email delivery service (SMTP) is not configured on the server.');
  }

  await transporter.sendMail({
    from: env.SMTP_FROM,
    to: params.to,
    subject,
    html,
  });
}
