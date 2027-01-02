import nodemailer from 'nodemailer';

export interface AuthEmailPayload {
  to: string;
  code: string;
  purpose: 'password_reset' | 'verify_email';
  studentName?: string;
}

export interface EmailDeliveryResult {
  delivered: boolean;
  provider?: 'resend' | 'smtp';
  reason?: 'not_configured' | 'send_failed';
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getEnvValue(env: Record<string, string | undefined>, key: string): string {
  return (env[key] || process.env[key] || '').trim();
}

export function isEmailConfigured(env: Record<string, string | undefined> = process.env): boolean {
  const resendKey = getEnvValue(env, 'RESEND_API_KEY');
  if (resendKey) return true;
  const smtpUser = getEnvValue(env, 'SMTP_USER');
  const smtpPass = getEnvValue(env, 'SMTP_PASS');
  const smtpHost = getEnvValue(env, 'SMTP_HOST');
  return Boolean((smtpHost && smtpUser && smtpPass) || (smtpUser && smtpPass));
}

function buildEmailContent(payload: AuthEmailPayload): { subject: string; text: string; html: string } {
  const isReset = payload.purpose === 'password_reset';
  const greetingName = escapeHtml((payload.studentName || 'Student').slice(0, 80));
  const safeCode = escapeHtml(payload.code);
  const subject = isReset
    ? 'Your NeoNova password reset code'
    : 'Verify your NeoNova email address';
  const heading = isReset ? 'Reset your password' : 'Verify your email';
  const intro = isReset
    ? 'Use the 6-digit code below to set a new password for your NeoNova account.'
    : 'Use the 6-digit code below to verify your NeoNova email address.';
  const expiryNote = isReset
    ? 'This code expires in 15 minutes. If you did not request a password reset, you can safely ignore this email.'
    : 'This code expires in 60 minutes. If you did not create a NeoNova account, you can safely ignore this email.';

  const text = [
    `Hi ${payload.studentName || 'Student'},`,
    '',
    intro,
    '',
    `Verification code: ${payload.code}`,
    '',
    expiryNote,
    '',
    '— NeoNova Study Studio'
  ].join('\n');

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background-color:#edf2ec;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1a2e2b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;margin:0 auto;background-color:#fbfaf5;border:1px solid #c8d8ce;border-radius:16px;overflow:hidden;">
      <tr>
        <td style="padding:28px 28px 20px;text-align:center;">
          <div style="font-family:Georgia,serif;font-size:24px;font-weight:700;color:#17312c;margin-bottom:6px;">NeoNova</div>
          <div style="font-size:12px;color:#546d67;letter-spacing:0.04em;text-transform:uppercase;margin-bottom:20px;">Study Studio</div>
          <h1 style="font-family:Georgia,serif;font-size:20px;font-weight:700;color:#17312c;margin:0 0 12px;">${heading}</h1>
          <p style="font-size:14px;line-height:1.55;color:#2e4843;margin:0 0 18px;">Hi ${greetingName}, ${intro}</p>
          <div style="display:inline-block;padding:14px 28px;border-radius:12px;background-color:#e7f0ea;border:1px solid #c4d6cb;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:28px;font-weight:700;letter-spacing:0.24em;color:#1f6f63;">
            ${safeCode}
          </div>
          <p style="font-size:12px;line-height:1.5;color:#5a746e;margin:20px 0 0;">${expiryNote}</p>
        </td>
      </tr>
      <tr>
        <td style="padding:14px 28px;background-color:#f3f6f1;border-top:1px solid #dce5de;text-align:center;font-size:11px;color:#68817b;">
          Sent by NeoNova Study Studio. Please do not share this code with anyone.
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}

/**
 * Delivers one-time auth codes via Resend (HTTPS API) or SMTP (nodemailer).
 * Never logs or exposes the raw OTP code in errors or responses.
 */
export async function sendAuthEmail(
  payload: AuthEmailPayload,
  env: Record<string, string | undefined> = process.env
): Promise<EmailDeliveryResult> {
  const { subject, text, html } = buildEmailContent(payload);
  const defaultFrom = getEnvValue(env, 'EMAIL_FROM');

  // 1. Prefer Resend HTTP API when configured
  const resendApiKey = getEnvValue(env, 'RESEND_API_KEY');
  if (resendApiKey) {
    try {
      const from = defaultFrom || 'NeoNova Study Studio <onboarding@resend.dev>';
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from,
          to: [payload.to],
          subject,
          text,
          html
        })
      });

      if (!res.ok) {
        console.warn(`[EMAIL] Resend delivery failed with status ${res.status} for ${payload.purpose}`);
        return { delivered: false, provider: 'resend', reason: 'send_failed' };
      }
      return { delivered: true, provider: 'resend' };
    } catch {
      console.warn(`[EMAIL] Resend delivery request failed for ${payload.purpose}`);
      return { delivered: false, provider: 'resend', reason: 'send_failed' };
    }
  }

  // 2. Fallback to SMTP via nodemailer (supports Gmail App Passwords or custom SMTP)
  const smtpUser = getEnvValue(env, 'SMTP_USER');
  const smtpPass = getEnvValue(env, 'SMTP_PASS');
  if (smtpUser && smtpPass) {
    const smtpHost = getEnvValue(env, 'SMTP_HOST') || 'smtp.gmail.com';
    const smtpPort = Number(getEnvValue(env, 'SMTP_PORT')) || 465;
    const smtpSecureRaw = getEnvValue(env, 'SMTP_SECURE').toLowerCase();
    const secure = smtpSecureRaw ? smtpSecureRaw === 'true' : smtpPort === 465;
    const from = defaultFrom || `NeoNova Study Studio <${smtpUser}>`;

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure,
        auth: { user: smtpUser, pass: smtpPass }
      });

      await transporter.sendMail({
        from,
        to: payload.to,
        subject,
        text,
        html
      });
      return { delivered: true, provider: 'smtp' };
    } catch {
      console.warn(`[EMAIL] SMTP delivery failed for ${payload.purpose}`);
      return { delivered: false, provider: 'smtp', reason: 'send_failed' };
    }
  }

  console.warn(
    `[EMAIL] Skipped ${payload.purpose} email because neither RESEND_API_KEY nor SMTP_USER/SMTP_PASS is configured.`
  );
  return { delivered: false, reason: 'not_configured' };
}
