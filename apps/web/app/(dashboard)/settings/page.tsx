"use client";

import { useEffect, useRef, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import gsap from "gsap";
import { applyTheme, getStoredTheme, type ThemeChoice } from "@/lib/theme";
import { signOutAction, deleteAccountAction } from "./actions";

function glassStyle(borderTint?: string): CSSProperties {
  return {
    background: "color-mix(in srgb, var(--surface) 50%, transparent)",
    backdropFilter: "blur(20px) saturate(1.4)",
    WebkitBackdropFilter: "blur(20px) saturate(1.4)",
    borderColor: borderTint ?? "color-mix(in srgb, var(--line) 55%, transparent)",
  };
}

function SectionCard({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="glass-card mb-6 overflow-hidden rounded-[22px] border shadow-sm" style={glassStyle()}>
      <div className="border-b border-line/50 px-7 py-5">
        <div className="mb-[3px] text-[11px] font-semibold uppercase tracking-wider text-ink-soft">
          {eyebrow}
        </div>
        <h2 className="font-serif text-[17px] font-medium">{title}</h2>
      </div>
      <div className="px-7 py-6">{children}</div>
    </div>
  );
}

function Switch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
        checked ? "bg-amber" : "bg-surface-2"
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-bg shadow transition-transform ${
          checked ? "translate-x-[22px]" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

function SettingRow({ title, desc, control }: { title: string; desc: string; control: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line/60 py-4 last:border-b-0 first:pt-0">
      <div>
        <div className="text-[13.5px] font-medium">{title}</div>
        <div className="mt-0.5 text-xs text-ink-soft">{desc}</div>
      </div>
      {control}
    </div>
  );
}

function ConfirmModal({
  open,
  title,
  desc,
  confirmLabel,
  danger,
  requireText,
  error,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  desc: string;
  confirmLabel: string;
  danger?: boolean;
  requireText?: string;
  error?: string | null;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const [typed, setTyped] = useState("");
  useEffect(() => {
    if (!open) setTyped("");
  }, [open]);
  if (!open) return null;
  const canConfirm = !requireText || typed === requireText;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-6">
      <div className="w-full max-w-[400px] rounded-2xl border border-line bg-surface p-7 shadow-lg">
        <h3 className="font-serif text-lg font-medium">{title}</h3>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink-soft">{desc}</p>
        {requireText && (
          <input
            type="text"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={`Type ${requireText} to confirm`}
            className="mt-4 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-red"
          />
        )}
        {error && (
          <p className="mt-4 rounded-lg bg-red-soft px-3.5 py-2.5 text-[12.5px] leading-relaxed text-red">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-full bg-surface-2 px-4 py-2 text-[13px] font-medium disabled:cursor-not-allowed disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={!canConfirm || busy}
            className={`rounded-full px-4 py-2 text-[13px] font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-40 ${
              danger ? "bg-red" : "bg-ink !text-bg"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

const THEME_OPTIONS: { key: ThemeChoice; label: string; bars: [string, string] }[] = [
  { key: "light", label: "Light", bars: ["#F3EEDD", "#FFFDF6"] },
  { key: "dark", label: "Dark", bars: ["#07090A", "#101312"] },
  { key: "system", label: "System", bars: ["#F3EEDD", "#07090A"] },
];

const TEAM = [
  { initials: "SD", name: "Subhomoy Das", role: "Owner" },
  { initials: "RK", name: "Riya Kapoor", role: "Accountant" },
];

const SETTINGS_KEY = "lc-settings";

type LocalSettings = {
  approveBeforeSend: boolean;
  whatsAppNumber: string;
  voiceLanguage: string;
  dailyBrief: boolean;
  urgentAlerts: boolean;
  weeklyDigest: boolean;
};

const DEFAULT_SETTINGS: LocalSettings = {
  approveBeforeSend: true,
  whatsAppNumber: "+91 98XXX-XXXXX",
  voiceLanguage: "English",
  dailyBrief: true,
  urgentAlerts: true,
  weeklyDigest: false,
};

export default function SettingsPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState<ThemeChoice>("system");
  const [settings, setSettings] = useState<LocalSettings>(DEFAULT_SETTINGS);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isSigningOut, startSignOutTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    setTheme(getStoredTheme());
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LocalSettings>;
        setSettings({
          approveBeforeSend:
            typeof parsed.approveBeforeSend === "boolean"
              ? parsed.approveBeforeSend
              : DEFAULT_SETTINGS.approveBeforeSend,
          whatsAppNumber:
            typeof parsed.whatsAppNumber === "string"
              ? parsed.whatsAppNumber
              : DEFAULT_SETTINGS.whatsAppNumber,
          voiceLanguage:
            typeof parsed.voiceLanguage === "string"
              ? parsed.voiceLanguage
              : DEFAULT_SETTINGS.voiceLanguage,
          dailyBrief:
            typeof parsed.dailyBrief === "boolean"
              ? parsed.dailyBrief
              : DEFAULT_SETTINGS.dailyBrief,
          urgentAlerts:
            typeof parsed.urgentAlerts === "boolean"
              ? parsed.urgentAlerts
              : DEFAULT_SETTINGS.urgentAlerts,
          weeklyDigest:
            typeof parsed.weeklyDigest === "boolean"
              ? parsed.weeklyDigest
              : DEFAULT_SETTINGS.weeklyDigest,
        });
      }
    } catch {
      // Ignore malformed or unavailable localStorage
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = gsap.context(() => {
      const cards = rootRef.current?.querySelectorAll(".glass-card");
      if (cards && cards.length) {
        gsap.fromTo(
          cards,
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: reduceMotion ? 0 : 0.55,
            stagger: reduceMotion ? 0 : 0.1,
            ease: "power3.out",
          }
        );
      }
    }, rootRef);
    return () => ctx.revert();
  }, []);

  function updateSetting<K extends keyof LocalSettings>(key: K, value: LocalSettings[K]) {
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // localStorage unavailable — setting still updates in memory
      }
      return next;
    });
  }

  function chooseTheme(choice: ThemeChoice) {
    applyTheme(choice, true);
    setTheme(choice);
  }

  function handleLogout() {
    setLogoutError(null);
    startSignOutTransition(async () => {
      try {
        await signOutAction();
      } catch (err) {
        const digest = (err as { digest?: string } | null)?.digest;
        if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) {
          throw err;
        }
        setLogoutError(
          err instanceof Error ? err.message : "Could not log out. Please try again."
        );
      }
    });
  }

  function handleDeleteAccount() {
    setDeleteError(null);
    // The modal stays open until the server finishes. On success the server
    // redirects to /login; on failure it returns a message shown in the modal.
    startDeleteTransition(async () => {
      const result = await deleteAccountAction();
      if (result?.error) setDeleteError(result.error);
    });
  }

  return (
    <div ref={rootRef} className="relative">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div
          className="absolute -left-16 -top-20 h-72 w-72 rounded-full opacity-20 blur-[90px]"
          style={{ background: "var(--amber)", animation: "rupeeDrift 16s ease-in-out infinite" }}
        />
        <div
          className="absolute -bottom-24 -right-10 h-72 w-72 rounded-full opacity-15 blur-[90px]"
          style={{ background: "var(--green)", animation: "rupeeDrift 20s ease-in-out infinite reverse" }}
        />
      </div>

      <h1 className="font-serif text-[26px] font-medium dark:text-white dark:[text-shadow:0_0_30px_rgba(240,176,74,0.25)]">
        Settings
      </h1>
      <p className="mb-7 text-sm text-ink-soft">
        Everything about how LedgerCrew runs for your business.
      </p>

      <SectionCard eyebrow="Appearance" title="Theme">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {THEME_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => chooseTheme(opt.key)}
              className={`rounded-2xl border-2 p-3 text-left transition ${
                theme === opt.key ? "border-amber" : "border-line"
              }`}
            >
              <div className="mb-2.5 flex h-12 overflow-hidden rounded-lg">
                <div className="flex-1" style={{ background: opt.bars[0] }} />
                <div className="flex-1" style={{ background: opt.bars[1] }} />
              </div>
              <div className="text-[13px] font-medium">{opt.label}</div>
            </button>
          ))}
        </div>
      </SectionCard>

      <SectionCard eyebrow="Automation" title="How the crew acts on your behalf">
        <SettingRow
          title="Approve before send"
          desc="Collections drafts wait for your sign-off instead of sending automatically."
          control={
            <Switch
              checked={settings.approveBeforeSend}
              onChange={(v) => updateSetting("approveBeforeSend", v)}
            />
          }
        />
        <div className="border-b border-line/60 py-4">
          <label className="mb-1.5 block text-[13.5px] font-medium">WhatsApp intake number</label>
          <input
            type="text"
            value={settings.whatsAppNumber}
            onChange={(e) => updateSetting("whatsAppNumber", e.target.value)}
            className="w-full max-w-xs rounded-lg border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-amber"
          />
        </div>
        <div className="pt-4">
          <label className="mb-1.5 block text-[13.5px] font-medium">Voice &amp; language</label>
          <select
            value={settings.voiceLanguage}
            onChange={(e) => updateSetting("voiceLanguage", e.target.value)}
            className="w-full max-w-xs rounded-lg border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-amber"
          >
            <option>English</option>
            <option>Hindi</option>
            <option>Bengali</option>
            <option>Tamil</option>
          </select>
        </div>
      </SectionCard>

      <SectionCard eyebrow="Notifications" title="What you hear about, and how">
        <SettingRow
          title="Daily business brief"
          desc="A two-line email summary each morning."
          control={
            <Switch
              checked={settings.dailyBrief}
              onChange={(v) => updateSetting("dailyBrief", v)}
            />
          }
        />
        <SettingRow
          title="Urgent flags on WhatsApp"
          desc="Compliance issues and overdue escalations, sent immediately."
          control={
            <Switch
              checked={settings.urgentAlerts}
              onChange={(v) => updateSetting("urgentAlerts", v)}
            />
          }
        />
        <SettingRow
          title="Weekly digest"
          desc="A longer roundup every Monday."
          control={
            <Switch
              checked={settings.weeklyDigest}
              onChange={(v) => updateSetting("weeklyDigest", v)}
            />
          }
        />
      </SectionCard>

      <SectionCard eyebrow="Team" title="Who has access">
        <div className="flex flex-col gap-3">
          {TEAM.map((m) => (
            <div key={m.name} className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-2 font-serif text-[13px]">
                {m.initials}
              </div>
              <div className="flex-1">
                <div className="text-[13.5px] font-medium">{m.name}</div>
                <div className="text-xs text-ink-soft">{m.role}</div>
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setInviteOpen((v) => !v)}
          className="mt-4 rounded-full border border-line px-4 py-2 text-[13px] font-medium transition hover:border-amber"
        >
          + Invite team member
        </button>
        {inviteOpen && (
          <p className="mt-3 rounded-lg border border-line bg-surface-2/60 px-3.5 py-2.5 text-xs text-ink-soft">
            Team invites aren&apos;t enabled yet — only your Owner and Accountant accounts currently have access.
          </p>
        )}
      </SectionCard>

      <div
        className="glass-card overflow-hidden rounded-[22px] border shadow-sm"
        style={glassStyle("color-mix(in srgb, var(--red) 45%, transparent)")}
      >
        <div className="border-b px-7 py-5" style={{ borderColor: "color-mix(in srgb, var(--red) 25%, transparent)" }}>
          <div className="mb-[3px] text-[11px] font-semibold uppercase tracking-wider text-red">
            Danger zone
          </div>
          <h2 className="font-serif text-[17px] font-medium">Account</h2>
        </div>
        <div className="flex flex-col gap-3 px-7 py-6 sm:flex-row">
          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            className="rounded-full border border-line px-5 py-2.5 text-[13.5px] font-medium transition hover:border-amber"
          >
            Log out
          </button>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="rounded-full bg-red px-5 py-2.5 text-[13.5px] font-medium text-white"
          >
            Delete account
          </button>
        </div>
      </div>

      <ConfirmModal
        open={logoutOpen}
        title="Log out of LedgerCrew?"
        desc="You'll need to sign in again to get back to your dashboard."
        confirmLabel={isSigningOut ? "Logging out…" : "Log out"}
        error={logoutError}
        busy={isSigningOut}
        onConfirm={handleLogout}
        onCancel={() => {
          setLogoutOpen(false);
          setLogoutError(null);
        }}
      />
      <ConfirmModal
        open={deleteOpen}
        title="Delete your account?"
        desc="This permanently removes your business, invoices, and all agent history. This cannot be undone."
        confirmLabel={isDeleting ? "Deleting…" : "Delete permanently"}
        danger
        requireText="DELETE"
        error={deleteError}
        busy={isDeleting}
        onConfirm={handleDeleteAccount}
        onCancel={() => {
          setDeleteOpen(false);
          setDeleteError(null);
        }}
      />
    </div>
  );
}
