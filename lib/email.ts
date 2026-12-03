// Server-only transactional email. Supports Resend (HTTP API) and plain SMTP
// (nodemailer). Configure one of them with the env vars in .env; the register
// route refuses to create accounts if neither is available, unless
// ALLOW_DEV_VERIFICATION=1 is set for local testing.

const RESEND_KEY = process.env.RESEND_API_KEY || "";
const FROM = process.env.EMAIL_FROM || "JewTube <onboarding@resend.dev>";
const SMTP_HOST = process.env.SMTP_HOST || "";
const SMTP_PORT = Number(process.env.SMTP_PORT || 465);
const SMTP_USER = process.env.SMTP_USER || "";
const SMTP_PASS = process.env.SMTP_PASS || "";

export type EmailProvider = "resend" | "smtp";

export const emailProvider: EmailProvider | null = RESEND_KEY
  ? "resend"
  : SMTP_HOST && SMTP_USER && SMTP_PASS
  ? "smtp"
  : null;

export const devVerificationAllowed =
  process.env.ALLOW_DEV_VERIFICATION === "1" || process.env.NODE_ENV !== "production";

interface VerificationEmail {
  to: string;
  name: string;
  code: string;
  verifyUrl: string;
}

function render({ name, code, verifyUrl }: VerificationEmail) {
  const text = [
    `Hi ${name},`,
    "",
    "Confirm your email to finish creating your JewTube account.",
    "",
    `Your verification code: ${code}`,
    "",
    `Or open this link: ${verifyUrl}`,
    "",
    "The code expires in 15 minutes. If you did not sign up, ignore this email.",
  ].join("\n");

  const html = `<!doctype html>
<html><body style="margin:0;background:#0f0f0f;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#e5e5e5">
  <div style="max-width:480px;margin:0 auto;padding:32px 24px">
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:24px">
      <span style="display:inline-flex;width:36px;height:36px;border-radius:10px;background:#059669;align-items:center;justify-content:center;color:#fff;font-weight:700">▶</span>
      <span style="font-size:20px;font-weight:700;color:#fff">JewTube</span>
    </div>
    <h1 style="font-size:20px;margin:0 0 8px;color:#fff">Verify your email</h1>
    <p style="font-size:14px;line-height:1.6;color:#a3a3a3;margin:0 0 20px">
      Hi ${escapeHtml(name)}, use the code below to finish creating your account.
    </p>
    <div style="background:#17201c;border:1px solid #065f46;border-radius:14px;padding:18px;text-align:center;margin-bottom:20px">
      <div style="font-size:30px;letter-spacing:8px;font-weight:700;color:#34d399">${code}</div>
      <div style="font-size:12px;color:#9ca3af;margin-top:6px">expires in 15 minutes</div>
    </div>
    <a href="${verifyUrl}" style="display:block;text-align:center;background:#059669;color:#fff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 18px;border-radius:999px">Verify email</a>
    <p style="font-size:12px;line-height:1.6;color:#6b7280;margin:20px 0 0">
      If the button does not work, paste this link into your browser:<br>
      <span style="color:#34d399;word-break:break-all">${escapeHtml(verifyUrl)}</span>
    </p>
  </div>
</body></html>`;

  return { text, html };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendVerificationEmail(
  args: VerificationEmail
): Promise<{ provider: EmailProvider }> {
  if (!emailProvider) throw new Error("EMAIL_NOT_CONFIGURED");

  const { text, html } = render(args);
  const subject = `Your JewTube verification code: ${args.code}`;

  if (emailProvider === "resend") {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM,
        to: [args.to],
        subject,
        text,
        html,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(`RESEND_${res.status}: ${detail.slice(0, 200)}`);
    }
    return { provider: "resend" };
  }

  const nodemailer = (await import("nodemailer")).default;
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  await transporter.sendMail({ from: FROM, to: args.to, subject, text, html });
  return { provider: "smtp" };
}
