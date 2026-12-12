import { NextResponse, type NextRequest } from "next/server";
import { checkPassword } from "@/lib/auth";
import { createToken, SESSION_COOKIE } from "@/lib/session-token";

export async function POST(request: NextRequest) {
  let password = "";
  try {
    const body = (await request.json()) as { password?: string };
    password = body.password ?? "";
  } catch {
    /* boş gövde */
  }
  if (!password || !checkPassword(password)) {
    return NextResponse.json({ error: "Şifre hatalı." }, { status: 401 });
  }
  const token = await createToken();
  const isHttps =
    request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
