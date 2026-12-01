import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

import { safeNextPath } from "../lib/safe-redirect.ts";
import {
  gstinCheckChar,
  normalizeBusiness,
  normalizeGst,
  normalizePersonal,
  stateFromGstin,
  validateBusiness,
  validateGst,
  validatePersonal,
} from "../lib/profile-fields.ts";
import {
  AVATAR_MAX_BYTES,
  AVATAR_TYPES,
  DOCUMENT_MAX_BYTES,
  DOCUMENT_TYPES,
  avatarPathFromPublicUrl,
  buildAvatarPath,
  buildDocumentPath,
  isOwnAvatarUrl,
  sanitizeFileName,
  validateFile,
} from "../lib/storage.ts";
import { deleteAccount, type DeletionDeps } from "../lib/account-deletion.ts";

// ---- 1. safeNextPath open-redirect protection ----
test("safeNextPath allows valid relative paths and query strings", () => {
  assert.equal(safeNextPath("/settings"), "/settings");
  assert.equal(safeNextPath("/ledger/INV-0412?tab=details"), "/ledger/INV-0412?tab=details");
});

test("safeNextPath blocks protocol-relative and dot-normalized open redirects", () => {
  assert.equal(safeNextPath("//evil.com"), "/dashboard");
  assert.equal(safeNextPath("/.///evil.com"), "/dashboard");
  assert.equal(safeNextPath("/..///evil.com"), "/dashboard");
  assert.equal(safeNextPath("/./\\evil.com"), "/dashboard");
  assert.equal(safeNextPath("https://evil.com"), "/dashboard");
  assert.equal(safeNextPath("/\tevil.com"), "/dashboard");
});

// ---- 2. profile-fields GSTIN / PAN / Personal validation ----
test("validateGst accepts valid GSTIN + matching PAN and rejects mismatches", () => {
  const prefix14 = "27AAPFU0939F1Z";
  const validGstin = prefix14 + gstinCheckChar(prefix14);
  assert.deepEqual(
    validateGst({ gstin: validGstin, pan: "AAPFU0939F", registration_number: "U72900MH2020PTC" }),
    {}
  );
  assert.equal(stateFromGstin(validGstin), "Maharashtra");

  const mismatch = validateGst({ gstin: validGstin, pan: "BBPFU0939F", registration_number: "" });
  assert.ok(mismatch.pan);

  const badCheck = validateGst({
    gstin: prefix14 + (validGstin[14] === "0" ? "1" : "0"),
    pan: "",
    registration_number: "",
  });
  assert.ok(badCheck.gstin);
});

test("validatePersonal and validateBusiness enforce limits and required fields", () => {
  assert.deepEqual(validatePersonal({ full_name: "  Riya   Kapoor ", phone: "+91 98300 00000" }), {});
  assert.ok(validatePersonal({ full_name: "A", phone: "123" }).phone);
  assert.ok(validateBusiness({ name: "   ", business_type: "", address: "" }).name);
  assert.deepEqual(
    normalizeBusiness({ name: "  Sharma   Textiles ", business_type: "  ", address: " Kolkata " }),
    { name: "Sharma Textiles", business_type: null, address: "Kolkata" }
  );
  assert.deepEqual(
    normalizePersonal({ full_name: " ", phone: " " }),
    { full_name: null, phone: null }
  );
  assert.deepEqual(
    normalizeGst({ gstin: " 27aapfu0939f1zv ", pan: "", registration_number: "  " }),
    { gstin: "27AAPFU0939F1ZV", pan: null, registration_number: null }
  );
});

// ---- 3. storage helpers ----
test("storage helpers validate files, sanitize names, and verify avatar ownership", () => {
  assert.equal(
    validateFile({ name: "inv.pdf", type: "application/pdf", size: 1024 }, DOCUMENT_TYPES, DOCUMENT_MAX_BYTES),
    null
  );
  assert.ok(
    validateFile({ name: "big.png", type: "image/png", size: AVATAR_MAX_BYTES + 1 }, AVATAR_TYPES, AVATAR_MAX_BYTES)
  );
  assert.equal(sanitizeFileName("../../my weird (invoice) #1.PDF"), "my_weird_invoice_1.pdf");
  assert.equal(buildDocumentPath("biz-1", "inv 1.pdf", 1700000000), "biz-1/1700000000-inv_1.pdf");
  assert.equal(buildAvatarPath("usr-1", "image/webp", 1700000000), "usr-1/1700000000.webp");
  assert.equal(
    avatarPathFromPublicUrl("https://xyz.supabase.co/storage/v1/object/public/avatars/usr-1/123.png?v=1"),
    "usr-1/123.png"
  );
  assert.equal(
    isOwnAvatarUrl("https://xyz.supabase.co/storage/v1/object/public/avatars/usr-1/123.png", "https://xyz.supabase.co"),
    true
  );
  assert.equal(isOwnAvatarUrl("https://evil.com/a.png", "https://xyz.supabase.co"), false);
});

// ---- 4. account-deletion ordering and guards ----
test("deleteAccount blocks owner with other team members and deletes in strict order for sole owner", async () => {
  const calls: string[] = [];
  const makeDeps = (overrides: Partial<DeletionDeps> = {}): DeletionDeps => ({
    async getProfile() {
      calls.push("getProfile");
      return { data: { business_id: "biz-1", role: "owner" }, error: null };
    },
    async countOtherMembers() {
      calls.push("countOtherMembers");
      return { data: 0, error: null };
    },
    async removeBusinessFiles() {
      calls.push("removeBusinessFiles");
      return { error: null };
    },
    async deleteBusiness() {
      calls.push("deleteBusiness");
      return { error: null };
    },
    async removeUserFiles() {
      calls.push("removeUserFiles");
      return { error: null };
    },
    async deleteUser() {
      calls.push("deleteUser");
      return { error: null };
    },
    ...overrides,
  });

  const blocked = await deleteAccount(
    "u-1",
    makeDeps({
      async countOtherMembers() {
        return { data: 2, error: null };
      },
    })
  );
  assert.equal(blocked.ok, false);

  calls.length = 0;
  const ok = await deleteAccount("u-1", makeDeps());
  assert.equal(ok.ok, true);
  assert.deepEqual(calls, [
    "getProfile",
    "countOtherMembers",
    "removeBusinessFiles",
    "deleteBusiness",
    "removeUserFiles",
    "deleteUser",
  ]);
});

// ---- 5. prototypes/app.html animateView runtime check ----
test("prototypes/app.html animateView runs without ReferenceError", () => {
  const htmlPath = path.resolve(import.meta.dirname, "../../../prototypes/app.html");
  const html = fs.readFileSync(htmlPath, "utf8");
  const scripts = [...html.matchAll(/<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi)]
    .filter((m) => !m[0].toLowerCase().includes(" src="))
    .map((m) => m[1]);
  assert.ok(scripts.length > 0, "expected inline script in prototypes/app.html");

  const noopEl = (): Record<string, unknown> => ({
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    style: { setProperty() {} },
    dataset: { view: "dashboard" },
    children: [],
    files: [],
    textContent: "",
    innerHTML: "",
    value: "",
    addEventListener() {},
    getBoundingClientRect: () => ({ left: 0, width: 100 }),
    parentElement: { getBoundingClientRect: () => ({ left: 0, width: 500 }) },
    querySelector: () => noopEl(),
    querySelectorAll: () => [],
    closest: () => null,
    appendChild() {},
    scrollTo() {},
    focus() {},
  });

  const sandbox: Record<string, unknown> = {
    window: {
      addEventListener() {},
      matchMedia: () => ({ matches: false }),
      VANTA: undefined,
    },
    document: {
      documentElement: { setAttribute() {}, removeAttribute() {} },
      getElementById: () => noopEl(),
      querySelector: () => noopEl(),
      querySelectorAll: () => [],
      createElement: () => noopEl(),
    },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    gsap: { set() {}, to() {}, fromTo() {}, from() {}, quickTo: () => () => {} },
    setInterval: () => 0,
    setTimeout: () => 0,
    requestAnimationFrame: () => 0,
    Math,
    Date,
    console,
  };
  vm.createContext(sandbox);
  for (const s of scripts) {
    vm.runInContext(s, sandbox);
  }
  const animateView = sandbox.animateView as ((v: unknown) => void) | undefined;
  assert.equal(typeof animateView, "function");
  assert.doesNotThrow(() => animateView!(noopEl()));
});

// ---- 6. apps/web configuration & regression checks ----
test("apps/web has an ESLint config and dark-mode / UI structural fixes", () => {
  const webRoot = path.resolve(import.meta.dirname, "..");
  const hasEslintConfig =
    fs.existsSync(path.join(webRoot, "eslint.config.mjs")) ||
    fs.existsSync(path.join(webRoot, "eslint.config.js")) ||
    fs.existsSync(path.join(webRoot, ".eslintrc.json"));
  assert.equal(hasEslintConfig, true, "missing ESLint config in apps/web");

  const tailwindCfg = fs.readFileSync(path.join(webRoot, "tailwind.config.ts"), "utf8");
  assert.ok(
    tailwindCfg.includes("prefers-color-scheme: dark") || tailwindCfg.includes("variant"),
    "tailwind darkMode must support system dark mode"
  );

  const ledgerSrc = fs.readFileSync(path.join(webRoot, "app/(dashboard)/ledger/page.tsx"), "utf8");
  assert.equal(ledgerSrc.includes("#FFFDF6"), false, "ledger/page.tsx should not hardcode light background hex");

  const crewSrc = fs.readFileSync(path.join(webRoot, "app/(dashboard)/crew/page.tsx"), "utf8");
  assert.ok(crewSrc.includes("h-full"), "crew/page.tsx bar columns need explicit h-full so percentage heights render");

  const middlewareSrc = fs.readFileSync(path.join(webRoot, "middleware.ts"), "utf8");
  assert.ok(middlewareSrc.includes("url.search ="), "middleware redirectTo must clear stale query string");
  assert.ok(middlewareSrc.includes("prevCookies"), "middleware setAll must preserve prior cookies");

  const landingSrc = fs.readFileSync(path.join(webRoot, "app/(marketing)/page.tsx"), "utf8");
  assert.ok(landingSrc.includes("gsap.context") && landingSrc.includes("ctx.revert()"), "landing page must revert gsap.context on unmount");

  const profileSrc = fs.readFileSync(path.join(webRoot, "app/(dashboard)/profile/page.tsx"), "utf8");
  assert.ok(profileSrc.includes('id="documents"'), "profile page must expose #documents anchor for Upload invoice link");
});
