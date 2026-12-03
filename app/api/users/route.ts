import { NextRequest, NextResponse } from "next/server";
import {
  checkCode,
  checkPassword,
  createUser,
  findUser,
  hashCode,
  listUsers,
  makeVerificationCode,
  normalizeEmail,
  normalizeHandle,
  persistentStorage,
  storageMode,
  toDirectory,
  toPublic,
  updateUser,
} from "@/lib/users";
import { devVerificationAllowed, emailProvider, sendVerificationEmail } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CODE_TTL_MS = 15 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 6;
// Email verification is off by default. Set REQUIRE_EMAIL_VERIFICATION=1 once a
// mailer (Resend or SMTP) is configured to turn the code flow back on.
const REQUIRE_VERIFICATION = process.env.REQUIRE_EMAIL_VERIFICATION === "1";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COLOR_RE = /^bg-[a-z]+-600$/;

function baseUrl(req: NextRequest): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (envUrl) return envUrl.replace(/\/+$/, "");
  const origin = req.headers.get("origin");
  if (origin) return origin;
  const host = req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") || "https";
  return host ? `${proto}://${host}` : "http://localhost:3000";
}

async function issueCode(email: string) {
  const code = makeVerificationCode();
  await updateUser(email, {
    verification: {
      codeHash: hashCode(email, code),
      expiresAt: Date.now() + CODE_TTL_MS,
      sentAt: Date.now(),
      attempts: 0,
    },
  });
  return code;
}

export async function GET() {
  try {
    const users = await listUsers();
    const publicUsers = users
      .filter((u) => u.verified)
      .sort((a, b) => (a.joinedAt < b.joinedAt ? 1 : -1))
      .map(toDirectory);
    return NextResponse.json({
      users: publicUsers,
      count: publicUsers.length,
      storage: storageMode,
      persistent: persistentStorage,
    });
  } catch {
    return NextResponse.json(
      { users: [], count: 0, error: "Could not read the user directory." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const action = String(body?.action || "").toLowerCase();
  const email = normalizeEmail(String(body?.email || ""));
  const password = String(body?.password || "");

  if (!EMAIL_RE.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  try {
    if (action === "register") {
      const name = String(body?.name || "").trim().slice(0, 60);
      const handle = normalizeHandle(String(body?.handle || ""));
      const bio = String(body?.bio || "").trim().slice(0, 200);
      const color = COLOR_RE.test(String(body?.color || "")) ? String(body.color) : "bg-emerald-600";

      if (password.length < 8) {
        return NextResponse.json(
          { error: "Password must be at least 8 characters." },
          { status: 400 }
        );
      }
      if (password.length > 200) {
        return NextResponse.json({ error: "Password is too long." }, { status: 400 });
      }
      if (!name) {
        return NextResponse.json({ error: "Enter a display name." }, { status: 400 });
      }
      if (!handle || handle.length < 3) {
        return NextResponse.json(
          { error: "Handle must be at least 2 characters (letters, numbers, . _ -)." },
          { status: 400 }
        );
      }

      const existing = await findUser(email);
      if (existing) {
        if (!existing.verified) {
          return NextResponse.json(
            {
              error: "That email is already registered but not verified. Enter the code or resend it.",
              needsVerification: true,
              email,
            },
            { status: 409 }
          );
        }
        return NextResponse.json(
          { error: "An account with that email already exists. Sign in instead." },
          { status: 409 }
        );
      }

      if (!persistentStorage && process.env.VERCEL) {
        return NextResponse.json(
          {
            error:
              "Account storage is not configured. Connect Vercel KV / Upstash Redis so accounts persist.",
            code: "STORAGE_NOT_CONFIGURED",
          },
          { status: 503 }
        );
      }
      if (REQUIRE_VERIFICATION && !emailProvider && !devVerificationAllowed) {
        return NextResponse.json(
          {
            error:
              "Email delivery is not configured on this server, so accounts cannot be verified. Add RESEND_API_KEY or SMTP settings.",
            code: "EMAIL_NOT_CONFIGURED",
          },
          { status: 503 }
        );
      }

      const user = await createUser({ email, password, name, handle, bio, color });

      if (!REQUIRE_VERIFICATION) {
        const activated = await updateUser(email, { verified: true, verification: undefined });
        return NextResponse.json({
          user: toPublic(activated || user),
          message: "Account created.",
        });
      }

      const code = await issueCode(email);

      if (!emailProvider) {
        // Local/dev only (guarded above): no mailer available, hand the code
        // back to the browser so the flow can be tested end to end.
        return NextResponse.json({
          needsVerification: true,
          email,
          delivery: "dev",
          devCode: code,
          message: "Email delivery is off in dev mode — use the code below.",
        });
      }

      const verifyUrl = `${baseUrl(req)}/login?verify=${encodeURIComponent(email)}&code=${code}`;

      try {
        const sent = await sendVerificationEmail({ to: email, name, code, verifyUrl });
        return NextResponse.json({
          needsVerification: true,
          email,
          delivery: sent.provider,
          message: `Verification code sent to ${email}.`,
        });
      } catch (err: any) {
        // Account exists but the email did not go out. Let the UI move to the
        // verify step so the user can retry with "Resend".
        return NextResponse.json(
          {
            needsVerification: true,
            email,
            error:
              err?.message === "EMAIL_NOT_CONFIGURED"
                ? "Email delivery is not configured."
                : "The account was created but the verification email could not be sent. Try resending.",
          },
          { status: 502 }
        );
      }
    }

    if (action === "verify") {
      const code = String(body?.code || "").replace(/\D/g, "").slice(0, 6);
      const user = await findUser(email);
      if (!user) {
        return NextResponse.json({ error: "No account for that email." }, { status: 404 });
      }
      if (user.verified) {
        return NextResponse.json({ user: toPublic(user), alreadyVerified: true });
      }
      if (!user.verification) {
        return NextResponse.json(
          { error: "No pending code. Request a new one.", code: "NO_CODE" },
          { status: 400 }
        );
      }
      if (code.length !== 6) {
        return NextResponse.json({ error: "Enter the 6-digit code." }, { status: 400 });
      }
      if (Date.now() > user.verification.expiresAt) {
        return NextResponse.json(
          { error: "That code expired. Request a new one.", code: "EXPIRED" },
          { status: 410 }
        );
      }
      if (user.verification.attempts >= MAX_ATTEMPTS) {
        return NextResponse.json(
          { error: "Too many attempts. Request a new code.", code: "TOO_MANY" },
          { status: 429 }
        );
      }
      if (!checkCode(email, code, user.verification.codeHash)) {
        await updateUser(email, {
          verification: {
            ...user.verification,
            attempts: user.verification.attempts + 1,
          },
        });
        return NextResponse.json(
          { error: "That code is not correct." },
          { status: 400 }
        );
      }

      const updated = await updateUser(email, { verified: true, verification: undefined });
      return NextResponse.json({ user: toPublic(updated!) });
    }

    if (action === "resend") {
      const user = await findUser(email);
      if (!user) {
        return NextResponse.json({ error: "No account for that email." }, { status: 404 });
      }
      if (user.verified) {
        return NextResponse.json({ user: toPublic(user), alreadyVerified: true });
      }
      const sentAt = user.verification?.sentAt || 0;
      const wait = RESEND_COOLDOWN_MS - (Date.now() - sentAt);
      if (wait > 0) {
        return NextResponse.json(
          {
            error: `Wait ${Math.ceil(wait / 1000)}s before requesting another code.`,
            retryAfter: Math.ceil(wait / 1000),
          },
          { status: 429 }
        );
      }

      const code = await issueCode(email);

      if (!emailProvider) {
        return NextResponse.json({
          needsVerification: true,
          email,
          delivery: "dev",
          devCode: code,
          message: "Email delivery is off in dev mode — use the code below.",
        });
      }

      const verifyUrl = `${baseUrl(req)}/login?verify=${encodeURIComponent(email)}&code=${code}`;
      try {
        const sent = await sendVerificationEmail({ to: email, name: user.name, code, verifyUrl });
        return NextResponse.json({
          needsVerification: true,
          email,
          delivery: sent.provider,
          message: `New code sent to ${email}.`,
        });
      } catch {
        return NextResponse.json(
          {
            needsVerification: true,
            email,
            error: "Could not send the email. Try again shortly.",
          },
          { status: 502 }
        );
      }
    }

    if (action === "signin") {
      const user = await findUser(email);
      if (!user || !checkPassword(password, user.passwordHash)) {
        return NextResponse.json({ error: "Wrong email or password." }, { status: 401 });
      }
      if (!user.verified) {
        if (!REQUIRE_VERIFICATION) {
          const activated = await updateUser(email, { verified: true, verification: undefined });
          return NextResponse.json({ user: toPublic(activated || user) });
        }
        let devCode: string | undefined;
        const sentAt = user.verification?.sentAt || 0;
        if (Date.now() - sentAt > RESEND_COOLDOWN_MS) {
          const code = await issueCode(email);
          if (!emailProvider) {
            devCode = code;
          } else {
            try {
              await sendVerificationEmail({
                to: email,
                name: user.name,
                code,
                verifyUrl: `${baseUrl(req)}/login?verify=${encodeURIComponent(email)}&code=${code}`,
              });
            } catch {
              // fall through to the verify step; user can resend
            }
          }
        }
        return NextResponse.json(
          {
            error: "Verify your email before signing in.",
            needsVerification: true,
            email,
            ...(devCode ? { devCode } : {}),
          },
          { status: 403 }
        );
      }
      return NextResponse.json({ user: toPublic(user) });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err: any) {
    if (err?.message === "EMAIL_TAKEN") {
      return NextResponse.json({ error: "That email is already registered." }, { status: 409 });
    }
    if (err?.message === "HANDLE_TAKEN") {
      return NextResponse.json({ error: "That handle is already taken." }, { status: 409 });
    }
    return NextResponse.json({ error: "Something went wrong. Try again." }, { status: 500 });
  }
}
