"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { safeNext } from "@/lib/redirect";
import { buildEmailRedirectTo } from "@/lib/auth/emailRedirect";

const RESEND_COOLDOWN = 30;

export default function VerifyForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";
  const next  = safeNext(searchParams.get("next"));

  const [code, setCode]         = useState(["", "", "", "", "", ""]);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [cooldown, setCooldown] = useState(0);
  const inputs  = useRef<(HTMLInputElement | null)[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  function startCooldown() {
    setCooldown(RESEND_COOLDOWN);
    timerRef.current = setInterval(() => {
      setCooldown((c) => {
        if (c <= 1) { clearInterval(timerRef.current!); return 0; }
        return c - 1;
      });
    }, 1000);
  }

  function handleDigit(index: number, value: string) {
    if (!/^\d?$/.test(value)) return;
    const next = [...code];
    next[index] = value;
    setCode(next);
    if (value && index < 5) inputs.current[index + 1]?.focus();
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted.length === 6) {
      setCode(pasted.split(""));
      inputs.current[5]?.focus();
    }
  }

  const submitCode = useCallback(async (otp: string) => {
    if (otp.length < 6) return;

    setError("");
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({ email, token: otp, type: "email" });

    if (error) {
      setError(error.message);
      setLoading(false);
      setCode(["", "", "", "", "", ""]);
      inputs.current[0]?.focus();
      return;
    }

    // After successful OTP, attempt beta redemption if cookie is present
    const betaCode = document.cookie
      .split("; ")
      .find((row) => row.startsWith("pending_beta_code="))
      ?.split("=")[1];

    if (betaCode) {
      await fetch("/api/beta/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: betaCode }),
      });
      // Clear the cookie regardless of result — don't retry
      document.cookie = "pending_beta_code=; Max-Age=0; path=/";
    }

    // Free Beta Mode: show the one-time welcome screen instead of `next`
    const welcomeCheck = await fetch("/api/auth/welcome-check").catch(() => null);
    const { showWelcome } = welcomeCheck?.ok ? await welcomeCheck.json() : { showWelcome: false };

    const welcomeTarget = next !== "/dashboard/pipeline"
      ? `/auth/welcome?next=${encodeURIComponent(next)}`
      : "/auth/welcome";
    router.push(showWelcome ? welcomeTarget : next);
  }, [email, next, router]);

  function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    void submitCode(code.join(""));
  }

  async function handleResend() {
    if (cooldown > 0 || !email) return;
    setError("");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: buildEmailRedirectTo(window.location.origin, next),
      },
    });
    if (error) {
      setError(error.message);
      return;
    }
    startCooldown();
  }

  const fullCode = code.join("");

  // Auto-submit once all six digits are present (typed or pasted) — no extra tap.
  // The guard ref stops re-fires while a verify is in flight; clearing the code
  // after an error resets it so the next full entry submits again.
  const autoSubmittedRef = useRef(false);
  useEffect(() => {
    if (fullCode.length === 6 && !loading && !autoSubmittedRef.current) {
      autoSubmittedRef.current = true;
      void submitCode(fullCode);
    } else if (fullCode.length < 6) {
      autoSubmittedRef.current = false;
    }
  }, [fullCode, loading, submitCode]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "var(--ds-bg-soft)" }}>
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Image src="/logo.png" alt="BrokerFlow" width={48} height={48} className="mx-auto mb-4 rounded-2xl" priority />
          <h1 className="text-2xl font-bold" style={{ color: "var(--ds-text-heading)" }}>Check your email</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--ds-text-subtle)" }}>
            We sent a 6-digit code to{" "}
            <span className="font-medium" style={{ color: "var(--ds-text-body)" }}>{email}</span>
          </p>
        </div>

        <form
          onSubmit={handleVerify}
          className="rounded-2xl p-6 space-y-5"
          style={{ background: "var(--ds-bg)", border: "1px solid var(--ds-border)" }}
        >
          <div className="flex gap-2 justify-center" onPaste={handlePaste}>
            {code.map((digit, i) => (
              <input
                key={i}
                ref={(el) => { inputs.current[i] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleDigit(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                className={`w-11 h-14 text-center text-xl font-bold rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--ds-brand)] focus:border-transparent transition-colors ${
                  digit ? "border-[var(--ds-brand-medium)] bg-[var(--ds-brand-softer)]" : ""
                }`}
                style={{
                  border: `1px solid ${digit ? "var(--ds-brand-medium)" : "var(--ds-border)"}`,
                  color: "var(--ds-text-heading)",
                }}
              />
            ))}
          </div>

          {error && (
            <p className="text-sm rounded-xl px-3 py-2 text-center" style={{ color: "var(--ds-danger)", background: "var(--ds-danger-bg)" }}>{error}</p>
          )}

          <button
            type="submit"
            disabled={loading || fullCode.length < 6}
            className="w-full text-white rounded-xl py-3 text-sm font-semibold min-h-[44px] pointer-fine:hover:opacity-90 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            style={{ background: "var(--ds-brand)" }}
          >
            {loading ? "Verifying…" : "Verify & Continue"}
          </button>

          <div className="text-center">
            <button
              type="button"
              onClick={handleResend}
              disabled={cooldown > 0}
              className="text-sm pointer-fine:hover:underline disabled:no-underline transition-colors min-h-[44px] px-2"
              style={{ color: cooldown > 0 ? "var(--ds-text-subtle)" : "var(--ds-brand)" }}
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </form>

        <button
          onClick={() => router.push("/auth/otp")}
          className="mt-4 w-full text-center text-sm min-h-[44px] pointer-fine:hover:opacity-80 transition-colors"
          style={{ color: "var(--ds-text-subtle)" }}
        >
          ← Use a different email
        </button>
      </div>
    </div>
  );
}
