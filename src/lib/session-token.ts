import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "arsiv_oturum";
const DEV_FALLBACK = "gelistirme-icin-varsayilan-anahtar";

export function sessionKey(): Uint8Array {
  return new TextEncoder().encode(process.env.AUTH_SECRET || DEV_FALLBACK);
}

export async function createToken(): Promise<string> {
  return await new SignJWT({ u: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(sessionKey());
}

export async function verifyToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  try {
    await jwtVerify(token, sessionKey());
    return true;
  } catch {
    return false;
  }
}
