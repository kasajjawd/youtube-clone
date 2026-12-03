"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ArrowLeft, Check, Loader2, Lock, Mail, Play, ShieldCheck } from "lucide-react";

const AVATAR_COLORS = [
  "bg-emerald-600",
  "bg-red-600",
  "bg-blue-600",
  "bg-purple-600",
  "bg-amber-600",
];

type Step = "register" | "signin" | "verify";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [step, setStep] = useState<Step>("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [bio, setBio] = useState("");
  const [color, setColor] = useState("bg-emerald-600");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [devCode, setDevCode] = useState("");
  const [busy, setBusy] = useState(false);

  const remember = (user: unknown) => {
    localStorage.setItem("jewtube_session_user", JSON.stringify(user));
    window.dispatchEvent(new Event("jewtube-storage-update"));
    router.push("/account");
  };

  useEffect(() => {
    // Email links look like /login?verify=you@example.com&code=123456
    const verifyEmail = searchParams.get("verify");
    const verifyCode = searchParams.get("code");
    if (verifyEmail) {
      setEmail(verifyEmail);
      setStep("verify");
      if (verifyCode) setCode(verifyCode.replace(/\D/g, "").slice(0, 6));
    }
  }, [searchParams]);

  const enterVerify = (targetEmail: string, message?: string) => {
    setEmail(targetEmail);
    setStep("verify");
    setError("");
    setNotice(message || `We sent a 6-digit code to ${targetEmail}.`);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");

    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("Passwords do not match.");

    const emailClean = email.trim().toLowerCase();
    const cleanName = name.trim() || emailClean.split("@")[0];
    const rawHandle = handle.trim() || cleanName.toLowerCase().replace(/\s+/g, "");
    const formattedHandle = rawHandle.startsWith("@") ? rawHandle : `@${rawHandle}`;

    setBusy(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "register",
          email: emailClean,
          password,
          name: cleanName,
          handle: formattedHandle,
          bio,
          color,
        }),
      });
      const data = await res.json();
      if (data.devCode) {
        setDevCode(data.devCode);
        setCode(data.devCode);
      }
      if (data.user) {
        remember(data.user);
        return;
      }
      if (data.needsVerification) {
        enterVerify(emailClean, data.message || data.error);
        if (data.devCode) setNotice("Dev mode: email delivery is off, so the code is shown below.");
        return;
      }
      setError(data.error || "Could not create the account.");
    } catch {
      setError("Network error while creating the account.");
    } finally {
      setBusy(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "signin", email: email.trim().toLowerCase(), password }),
      });
      const data = await res.json();
      if (data.needsVerification) {
        enterVerify(email.trim().toLowerCase(), data.error);
        if (data.devCode) {
          setDevCode(data.devCode);
          setCode(data.devCode);
        }
        return;
      }
      if (!res.ok || data.error) {
        setError(data.error || "Could not sign in.");
        return;
      }
      remember(data.user);
    } catch {
      setError("Network error while signing in.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          email: email.trim().toLowerCase(),
          code: code.replace(/\D/g, ""),
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setError(data.error || "Could not verify that code.");
        return;
      }
      remember(data.user);
    } catch {
      setError("Network error while verifying.");
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "resend", email: email.trim().toLowerCase() }),
      });
      const data = await res.json();
      if (data.needsVerification) {
        if (data.devCode) {
          setDevCode(data.devCode);
          setCode(data.devCode);
          setNotice("Dev mode: email delivery is off, so the code is shown below.");
        } else {
          setNotice(data.message || "New code sent. Check your inbox.");
        }
        if (data.error) setError(data.error);
        return;
      }
      setError(data.error || "Could not resend the code.");
    } catch {
      setError("Network error while resending.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-6 bg-zinc-900 border border-zinc-800 rounded-2xl p-6 sm:p-8">
      <div className="flex items-center gap-2 mb-6">
        <span className="bg-emerald-600 p-2 rounded-xl">
          <Play className="w-5 h-5 fill-white text-white" />
        </span>
        <h1 className="text-xl font-bold">
          {step === "register" && "Create JewTube Account"}
          {step === "signin" && "Sign In to JewTube"}
          {step === "verify" && "Verify Your Email"}
        </h1>
      </div>

      {error && (
        <div className="bg-red-950/70 border border-red-700 text-red-200 text-xs rounded-xl p-3 mb-4">
          {error}
        </div>
      )}
      {notice && !error && (
        <div className="bg-emerald-950/60 border border-emerald-800 text-emerald-200 text-xs rounded-xl p-3 mb-4">
          {notice}
        </div>
      )}

      {step === "verify" ? (
        <form onSubmit={handleVerify} className="space-y-4">
          <div className="flex items-start gap-3 text-sm text-zinc-300 bg-zinc-950 border border-zinc-800 rounded-xl p-3.5">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <p>
              Enter the code we emailed to <span className="font-semibold text-white">{email}</span>.
              It expires in 15 minutes.
            </p>
          </div>

          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="6-digit code"
            className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-3 text-center text-lg tracking-[0.4em] font-semibold"
          />

          {devCode && (
            <p className="text-[11px] text-amber-300 bg-amber-950/40 border border-amber-800/60 rounded-xl p-2.5">
              Dev mode: your code is <span className="font-mono font-bold">{devCode}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={busy || code.length !== 6}
            className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl text-sm flex items-center justify-center gap-2"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            Verify &amp; Continue
          </button>

          <div className="flex items-center justify-between text-xs pt-1">
            <button
              type="button"
              onClick={() => {
                setStep("signin");
                setError("");
                setNotice("");
              }}
              className="text-zinc-400 hover:text-white inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
            </button>
            <button
              type="button"
              onClick={handleResend}
              disabled={busy}
              className="text-emerald-400 hover:underline disabled:opacity-50"
            >
              Resend code
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={step === "register" ? handleRegister : handleSignIn} className="space-y-4">
          {step === "register" && (
            <>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Display Name"
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="@handle"
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </>
          )}

          <div className="relative">
            <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address"
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl pl-10 pr-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="relative">
            <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl pl-10 pr-3.5 py-2.5 text-sm"
            />
          </div>

          {step === "register" && (
            <>
              <input
                type="password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Confirm Password"
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Channel Bio"
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <div className="flex gap-2">
                {AVATAR_COLORS.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setColor(c)}
                    className={`w-8 h-8 rounded-full ${c} flex items-center justify-center`}
                  >
                    {color === c && <Check className="w-4 h-4 text-white" />}
                  </button>
                ))}
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-sm flex items-center justify-center gap-2"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {step === "register" ? "Create Account" : "Sign In"}
          </button>
        </form>
      )}

      {step !== "verify" && (
        <div className="mt-5 pt-4 border-t border-zinc-800 text-center">
          <button
            onClick={() => {
              setStep(step === "register" ? "signin" : "register");
              setError("");
              setNotice("");
            }}
            className="text-xs text-emerald-400 hover:underline"
          >
            {step === "register"
              ? "Already have an account? Sign in"
              : "Need an account? Create one"}
          </button>
        </div>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="max-w-md mx-auto mt-6 text-sm text-zinc-400">Loading...</div>}>
      <LoginContent />
    </Suspense>
  );
}
