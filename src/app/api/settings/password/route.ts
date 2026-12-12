import { NextResponse, type NextRequest } from "next/server";
import { checkPassword, hasSession, setPassword } from "@/lib/auth";

export async function POST(request: NextRequest) {
  if (!(await hasSession())) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  let current = "";
  let next = "";
  try {
    const body = (await request.json()) as { current?: string; next?: string };
    current = body.current ?? "";
    next = body.next ?? "";
  } catch {
    /* boş gövde */
  }
  if (!checkPassword(current)) return NextResponse.json({ error: "Mevcut şifre hatalı." }, { status: 400 });
  if (next.length < 6) return NextResponse.json({ error: "Yeni şifre en az 6 karakter olmalı." }, { status: 400 });
  setPassword(next);
  return NextResponse.json({ ok: true });
}
