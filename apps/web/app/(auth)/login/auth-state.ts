// Plain module (NOT a "use server" file) so it can hold a constant.
// A "use server" file may only export async functions; anything else exported
// from one arrives as `undefined` in the browser.

export type AuthState = {
  status: "idle" | "error" | "info";
  message: string | null;
};

export const initialAuthState: AuthState = { status: "idle", message: null };
