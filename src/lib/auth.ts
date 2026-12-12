import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSetting, setSetting } from "./db";
import { SESSION_COOKIE, verifyToken } from "./session-token";

const DEFAULT_PASSWORD = "123456Aa";

/** İlk çalıştırmada şifre hash'ini env'den (ya da varsayılandan) tohumlar. */
export function ensurePassword(): void {
  if (!getSetting("password_hash")) {
    const initial = process.env.APP_PASSWORD || DEFAULT_PASSWORD;
    setSetting("password_hash", bcrypt.hashSync(initial, 10));
  }
}

export function checkPassword(password: string): boolean {
  ensurePassword();
  const hash = getSetting("password_hash");
  return !!hash && bcrypt.compareSync(password, hash);
}

export function setPassword(password: string): void {
  setSetting("password_hash", bcrypt.hashSync(password, 10));
}

export async function hasSession(): Promise<boolean> {
  const store = await cookies();
  return verifyToken(store.get(SESSION_COOKIE)?.value);
}

export async function requireSession(): Promise<void> {
  if (!(await hasSession())) redirect("/login");
}
