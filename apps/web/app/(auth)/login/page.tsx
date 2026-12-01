"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { signInAction, signUpAction } from "./actions";
import { initialAuthState } from "./auth-state";
import { safeNextPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/client";

function GoogleIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 18 18" className="shrink-0">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
      />
    </svg>
  );
}

const CREW_INITIALS = ["In", "Co", "Cl", "Gu", "Ca"];
const WAVE_TEXT = "Welcome back, boss.";
const SUB_TEXT = "Your crew kept working while you were away.";
const FLOAT_POSITIONS = [
  { top: "14%", left: "12%", delay: "0s", initial: "In" },
  { top: "22%", left: "82%", delay: "1.2s", initial: "Co" },
  { top: "70%", left: "16%", delay: "2.1s", initial: "Cl" },
  { top: "68%", left: "84%", delay: "0.6s", initial: "Gu" },
  { top: "48%", left: "6%", delay: "1.7s", initial: "Ca" },
];

const SUPABASE_CONFIGURED = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

function AuthForm({
  mode,
  nextPath,
}: {
  mode: "signin" | "signup";
  nextPath: string;
}) {
  const [state, formAction, isPending] = useActionState(
    mode === "signin" ? signInAction : signUpAction,
    initialAuthState
  );

  return (
    <form action={formAction}>
      <input type="hidden" name="next" value={nextPath} />
      <div className="mb-4">
        <label htmlFor="email" className="mb-1.5 block text-xs text-ink-soft">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          placeholder="you@business.com"
          className="w-full rounded-[10px] border border-line bg-bg px-3.5 py-3 text-[13.5px] text-ink outline-none transition focus:border-amber"
        />
      </div>
      <div className="mb-4">
        <label htmlFor="password" className="mb-1.5 block text-xs text-ink-soft">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          placeholder="••••••••"
          className="w-full rounded-[10px] border border-line bg-bg px-3.5 py-3 text-[13.5px] text-ink outline-none transition focus:border-amber"
        />
      </div>

      {state.status !== "idle" && state.message && (
        <p
          className={`mb-4 rounded-lg px-3.5 py-2.5 text-[12.5px] ${
            state.status === "error"
              ? "bg-red-soft text-red"
              : "bg-green-soft text-green"
          }`}
        >
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="mt-1.5 w-full rounded-full bg-ink py-3.5 text-[13.5px] font-medium text-bg disabled:opacity-60"
      >
        {isPending
          ? mode === "signin"
            ? "Signing in…"
            : "Creating account…"
          : mode === "signin"
            ? "Sign in"
            : "Create account"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [nextPath, setNextPath] = useState("/dashboard");
  const [oauthNotice, setOauthNotice] = useState<string | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);

  const cardRef = useRef<HTMLDivElement>(null);
  const vantaRef = useRef<HTMLDivElement>(null);
  const waveRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const brandRef = useRef<HTMLDivElement>(null);

  function handleOAuthStub(provider: string) {
    setOauthNotice(`${provider} sign-in is coming soon — use email for now.`);
  }

  async function handleGoogleSignIn() {
    setOauthNotice(null);
    if (!SUPABASE_CONFIGURED) {
      setOauthNotice("Not connected to Supabase yet — add your keys to .env.local first.");
      return;
    }
    setGoogleBusy(true);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
      },
    });
    // On success the browser is already on its way to Google, so there is
    // nothing more to do here — only a failure to START sign-in comes back.
    if (error) {
      setGoogleBusy(false);
      setOauthNotice("We couldn't start Google sign-in. Please try again, or use email.");
    }
  }

  // The callback sends people back here with ?error=... if Google sign-in
  // didn't finish. Only known codes are shown, never arbitrary text.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setNextPath(safeNextPath(params.get("next")));
    const code = params.get("error");
    if (code === "oauth_denied") setOauthNotice("Google sign-in was cancelled.");
    else if (code === "oauth_failed")
      setOauthNotice("Google sign-in didn't complete. Please try again.");
  }, []);

  useEffect(() => {
    const card = cardRef.current;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let vantaEffect: any = null;
    let cancelled = false;
    const timers = new Set<ReturnType<typeof setTimeout>>();

    function schedule(fn: () => void, delayMs: number) {
      const id = setTimeout(() => {
        timers.delete(id);
        fn();
      }, delayMs);
      timers.add(id);
    }

    // ---- typed brand name, then the wave headline, then the typewriter subtitle ----
    function startWave() {
      if (!waveRef.current) return;
      waveRef.current.innerHTML = "";
      WAVE_TEXT.split("").forEach((ch, i) => {
        const span = document.createElement("span");
        span.textContent = ch === " " ? "\u00A0" : ch;
        span.style.display = "inline-block";
        span.style.animation = reduceMotion ? "none" : "wave 2.6s ease-in-out infinite";
        span.style.animationDelay = `${i * 0.045}s`;
        waveRef.current!.appendChild(span);
      });
    }

    function typeSub() {
      if (!subRef.current) return;
      if (reduceMotion) {
        subRef.current.textContent = SUB_TEXT;
        return;
      }
      let i = 0;
      const tick = () => {
        if (cancelled || !subRef.current) return;
        subRef.current.textContent = SUB_TEXT.slice(0, i);
        i++;
        if (i <= SUB_TEXT.length) schedule(tick, 32);
      };
      schedule(tick, 150);
    }

    function typeBrand() {
      if (!brandRef.current) return;
      const main = "LedgerCrew";
      const tag = " AI";
      if (reduceMotion) {
        brandRef.current.innerHTML = `${main}<span class="text-amber">${tag}</span>`;
        startWave();
        typeSub();
        return;
      }
      let i = 0;
      const typeMain = () => {
        if (cancelled || !brandRef.current) return;
        brandRef.current.textContent = main.slice(0, i);
        i++;
        if (i <= main.length) {
          schedule(typeMain, 60);
        } else {
          i = 0;
          schedule(typeTag, 150);
        }
      };
      const typeTag = () => {
        if (cancelled || !brandRef.current) return;
        brandRef.current.innerHTML = `${main}<span class="text-amber">${tag.slice(0, i)}</span>`;
        i++;
        if (i <= tag.length) {
          schedule(typeTag, 60);
        } else {
          startWave();
          typeSub();
        }
      };
      schedule(typeMain, 300);
    }
    typeBrand();

    // ---- card tilt + spotlight follow the mouse ----
    let rotX: ((v: number) => void) | null = null;
    let rotY: ((v: number) => void) | null = null;
    function handleMouseMove(e: MouseEvent) {
      if (!card || !rotX || !rotY) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      rotY((px - 0.5) * 14);
      rotX((0.5 - py) * 14);
      card.style.setProperty("--mx", `${px * 100}%`);
      card.style.setProperty("--my", `${py * 100}%`);
    }
    function handleMouseLeave() {
      rotX?.(0);
      rotY?.(0);
    }

    if (!reduceMotion && card) {
      card.style.transformStyle = "preserve-3d";
      rotX = gsap.quickTo(card, "rotationX", { duration: 0.5, ease: "power3.out" });
      rotY = gsap.quickTo(card, "rotationY", { duration: 0.5, ease: "power3.out" });
      card.addEventListener("mousemove", handleMouseMove);
      card.addEventListener("mouseleave", handleMouseLeave);
    }

    // ---- Vanta HALO glowing background ----
    async function initVanta() {
      if (reduceMotion || !vantaRef.current) return;
      try {
        const THREE = await import("three");
        const HALO = (await import("vanta/dist/vanta.halo.min")).default;
        if (cancelled || !vantaRef.current) return;
        vantaEffect = HALO({
          el: vantaRef.current,
          THREE,
          mouseControls: true,
          touchControls: true,
          gyroControls: false,
          minHeight: 200,
          minWidth: 200,
          baseColor: 0xdf9e3d,
          backgroundColor: 0x0c1210,
          amplitudeFactor: 2.0,
          size: 1.6,
          xOffset: 0.1,
        });
      } catch {
        // WebGL may be unavailable in headless or restricted environments.
      }
    }
    initVanta();

    return () => {
      cancelled = true;
      timers.forEach((id) => clearTimeout(id));
      timers.clear();
      card?.removeEventListener("mousemove", handleMouseMove);
      card?.removeEventListener("mouseleave", handleMouseLeave);
      if (vantaEffect) {
        vantaEffect.renderer?.dispose?.();
        vantaEffect.bufferTarget?.dispose?.();
        vantaEffect.bufferFeedback?.dispose?.();
        vantaEffect.destroy?.();
      }
    };
  }, []);

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-bg px-6 py-12">
      <div ref={vantaRef} className="pointer-events-none absolute inset-0 z-0" />

      {FLOAT_POSITIONS.map((f) => (
        <div
          key={f.initial}
          className="login-float absolute z-[1] flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface font-serif text-sm text-ink-soft shadow-sm"
          style={{ top: f.top, left: f.left, animation: `floatyGlow 6s ease-in-out infinite`, animationDelay: f.delay }}
        >
          {f.initial}
        </div>
      ))}

      <div
        ref={cardRef}
        className="login-card relative z-[2] w-full max-w-[400px] overflow-hidden rounded-[22px] border border-line bg-surface p-10 shadow-sm"
      >
        <div
          ref={brandRef}
          className="mb-6 min-h-[17px] text-[13.5px] font-medium uppercase tracking-wider text-ink-soft"
        />

        <h1 ref={waveRef} className="login-wave mb-1.5 font-serif text-[27px] font-medium tracking-tight" />
        <p ref={subRef} className="mb-7 min-h-[20px] text-[13.5px] text-ink-soft" />

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={googleBusy}
          className="mb-2.5 flex w-full items-center justify-center gap-2 rounded-full border border-[#dadce0] bg-white py-3 text-[13.5px] font-medium text-[#3c4043] transition hover:shadow-md disabled:opacity-60"
        >
          <GoogleIcon />
          {googleBusy ? "Opening Google…" : "Continue with Google"}
        </button>
        <button
          type="button"
          onClick={() => handleOAuthStub("WhatsApp")}
          className="flex w-full items-center justify-center gap-2 rounded-full border border-line bg-surface py-3 text-[13.5px] font-medium text-ink transition hover:border-green"
        >
          💬 Continue with WhatsApp
        </button>

        {oauthNotice && (
          <p className="mt-2.5 text-center text-xs text-ink-soft">{oauthNotice}</p>
        )}

        <div className="my-5 flex items-center gap-3 text-[11.5px] text-ink-soft">
          <span className="h-px flex-1 bg-line" />
          {mode === "signin" ? "or sign in with email" : "or create an account"}
          <span className="h-px flex-1 bg-line" />
        </div>

        <AuthForm key={mode} mode={mode} nextPath={nextPath} />

        <button
          type="button"
          onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
          className="mt-4 w-full text-center text-xs text-ink-soft transition hover:text-ink"
        >
          {mode === "signin"
            ? "New to LedgerCrew? Create an account"
            : "Already have an account? Sign in"}
        </button>

        <div className="mt-6 flex justify-center">
          {CREW_INITIALS.map((initial) => (
            <div
              key={initial}
              className="-ml-2 flex h-[26px] w-[26px] items-center justify-center rounded-lg border-2 border-surface bg-surface-2 font-mono text-[10.5px] text-ink-soft"
            >
              {initial}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
